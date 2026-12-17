import { readingRows, readingChoice } from "./fragments.js";

const strings = {
    cn: ["选择截图内容", "截图", "段", "勾选截图段落", "正文已更新，请重新勾选。", "清空截图勾选"],
    tw: ["選擇截圖內容", "截圖", "段", "勾選截圖段落", "正文已更新，請重新勾選。", "清空截圖勾選"],
    en: ["Choose excerpts", "Capture", "selected", "Select paragraph", "The message changed. Please select again.", "Clear screenshot selections"],
};

const READING_KEY = "messageSnapshot.reading";

export function mountReadingCamera({ openSnapshot, chrome, locale }) {
    const chat = document.getElementById("chat");
    if (!chat) return;
    const [empty, capture, unit, label, stale, clearLabel] = strings[locale];
    const camera = document.createElement("button");
    camera.type = "button";
    camera.className = "mss-reading-camera";
    camera.innerHTML = '<i class="fa-solid fa-camera" aria-hidden="true"></i>';
    const clearButton = document.createElement("button");
    clearButton.type = "button";
    clearButton.className = "mss-reading-clear";
    clearButton.innerHTML = '<i class="fa-solid fa-eraser" aria-hidden="true"></i>';
    clearButton.title = clearLabel;
    clearButton.setAttribute("aria-label", clearLabel);
    clearButton.disabled = true;
    clearButton.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();
        clear();
    });
    const layer = document.createElement("div");
    layer.className = "mss-reading-layer";
    layer.dataset.capture = "exclude";
    let mes, body, bar, marks = [], layoutTimer, frame, lift = 0;
    const selected = () => marks.filter(mark => mark.checked);
    const refreshCount = () => {
        const n = selected().length;
        clearButton.disabled = !n;
        if (n) camera.dataset.count = String(n);
        else delete camera.dataset.count;
        camera.title = n ? [capture, n, unit].join(" ") : empty;
        camera.setAttribute("aria-label", camera.title);
    };
    function markValue(mark, value) {
        mark.checked = value;
        mark.button.setAttribute("aria-checked", String(value));
    }
    function clear() {
        for (const mark of selected()) markValue(mark, false);
        refreshCount();
    }
    function sameRow(mark, line) {
        return mark.node === line.node && mark.start === line.start && mark.row.text === line.row.text;
    }

    // The layer is a sibling of .mes_block. It cannot change line wrapping,
    // message HTML, the editor's source or the captured content.
    function positionMarks() {
        if (!body?.isConnected || !layer.isConnected || !layer.offsetWidth) return;
        const old = selected();
        const bounds = layer.getBoundingClientRect();
        const text = body.getBoundingClientRect();
        const ratio = bounds.width / parseFloat(getComputedStyle(layer).width) || 1;
        const style = getComputedStyle(body);
        const inset = (text.left - bounds.left) / ratio + parseFloat(style.paddingLeft);
        const end = (bounds.right - text.right) / ratio + parseFloat(style.paddingRight);
        const right = inset < 19 && end > inset;
        const space = right ? end : inset;
        const size = Math.max(14, Math.min(30, Math.floor(space)));
        const x = right ? layer.offsetWidth - Math.max(space, size) : Math.max(0, inset - size - 2);
        const items = [];
        let bottom = -Infinity;
        for (const line of readingRows(body, chrome, locale)) {
            const y = (line.rect.top + line.rect.height / 2 - bounds.top) / ratio;
            if (y < 0 || y > layer.offsetHeight || y < bottom) continue;
            const height = Math.min(30, Math.max(18, line.rect.height / ratio + 3));
            bottom = y + height / 2;
            items.push({ ...line, y, height });
        }
        if (items.length === marks.length && items.every((item,i) => {
            const prior = marks[i];
            return sameRow(prior, item) && prior.y === item.y && prior.height === item.height &&
                prior.x === x && prior.size === size;
        })) return;
        const fragment = document.createDocumentFragment();
        for (const [i, item] of items.entries()) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "mss-reading-check";
            button.setAttribute("role", "checkbox");
            button.setAttribute("aria-label", label + " " + (i + 1));
            button.title = label + " " + (i + 1);
            Object.assign(button.style, {
                top: item.y + "px", left:x + "px", width:size + "px", height:item.height + "px",
            });
            item.button = button;
            item.x = x;
            item.size = size;
            markValue(item, old.some(prev => sameRow(prev, item)));
            fragment.append(button);
        }
        marks = items;
        layer.replaceChildren(fragment);
        refreshCount();
    }

    function schedule() {
        clearTimeout(layoutTimer);
        layoutTimer = setTimeout(() => { positionMarks(); follow(); }, 110);
    }
    const resize = new ResizeObserver(schedule);
    const content = new MutationObserver(schedule);
    layer.addEventListener("click", event => {
        event.stopPropagation();
        const mark = marks.find(item => item.button === event.target);
        if (!mark) return;
        markValue(mark, !mark.checked);
        refreshCount();
    });
    camera.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();
        if (!mes?.isConnected || !body?.isConnected || document.querySelector(".mss-overlay")) return;
        const picks = selected();
        // Nothing checked yet: this camera is for excerpts, so open the picker either way.
        if (!picks.length) return openSnapshot(mes, null, null, true);
        // Re-read before exporting, including styles and order. Never reuse stale text.
        const rows = readingRows(body, chrome, locale)
            .filter(line => picks.some(mark => sameRow(mark, line))).map(line => line.row);
        if (rows.length !== picks.length) {
            positionMarks();
            return globalThis.toastr?.warning(stale);
        }
        openSnapshot(mes, null, { choice:readingChoice(rows, locale), clear });
    });

    // Some versions of Auto Rewrite put the same row at the end of the reply
    // instead of above #send_form. Lift just that footer while reading a long reply.
    function pin() {
        frame = 0;
        if (!bar?.isConnected || bar.parentElement !== mes) return;
        const viewport = chat.getBoundingClientRect();
        const rect = bar.getBoundingClientRect();
        const base = rect.bottom - lift;
        const next = Math.min(0, Math.max(mes.getBoundingClientRect().top + rect.height, viewport.bottom - 10) - base);
        if (Math.abs(next - lift) < .5) return;
        lift = next;
        if (next) bar.style.setProperty("--mss-lift", next + "px");
        else bar.style.removeProperty("--mss-lift");
    }
    const follow = () => {
        if (bar && bar.parentElement === mes && !frame) frame = requestAnimationFrame(pin);
    };
    chat.addEventListener("scroll", follow, { passive:true });
    window.addEventListener("resize", () => { schedule(); follow(); });
    document.fonts?.addEventListener("loadingdone", schedule);

    function bind() {
        const rewrite = document.querySelector("#send_form .auto-rewrite-actions, #chat > .mes > .auto-rewrite-actions");
        const buttons = rewrite?.querySelector(".auto-rewrite-row .auto-rewrite-buttons");
        const slot = buttons || document.querySelector("#send_form #leftSendForm");
        const nextBar = buttons ? rewrite : slot;
        const next = slot && (nextBar.closest(".mes") ||
            [...chat.querySelectorAll(':scope > .mes[mesid]:not([is_user="true"]):not([is_system="true"])')].at(-1));
        const nextBody = next?.querySelector(".mes_block .mes_text");
        const editing = next?.querySelector(".edit_textarea, .mes_edit_textarea");
        if (nextBar !== bar) {
            bar?.style.removeProperty("--mss-lift");
            lift = 0;
            bar = nextBar;
            camera.classList.toggle("auto-rewrite-icon-button", !!buttons);
            clearButton.classList.toggle("auto-rewrite-icon-button", !!buttons);
        }
        if (next !== mes || nextBody !== body) {
            resize.disconnect();
            content.disconnect();
            layer.remove();
            layer.replaceChildren();
            marks = [];
            refreshCount();
            mes = next;
            body = nextBody;
            if (body) {
                resize.observe(mes);
                resize.observe(body);
                resize.observe(chat);
                content.observe(body, {subtree:true, childList:true, characterData:true, attributes:true,
                    attributeFilter:["open","hidden","class","style"]});
            }
        }
        if (!body || !slot || editing) {
            if (editing) clear();
            layer.remove();
            camera.remove();
            clearButton.remove();
            return;
        }
        if (camera.parentNode !== slot || camera.nextElementSibling !== clearButton) slot.append(camera, clearButton);
        if (layer.parentNode !== mes) {
            mes.append(layer);
            schedule();
        }
        follow();
    }
    // Only rebind when a message, toolbar or editor is mounted/replaced.
    const roots = new MutationObserver(records => {
        for (const {target,addedNodes,removedNodes} of records) {
            if (target === layer || target === camera || body?.contains(target) && target !== body) continue;
            if (target === chat || [...addedNodes,...removedNodes].some(el => el.nodeType === 1 &&
                (el.matches("#leftSendForm,.auto-rewrite-actions,.auto-rewrite-row,.auto-rewrite-buttons,.mes_block,.mes_text,.edit_textarea,.mes_edit_textarea") ||
                el.querySelector("#leftSendForm,.auto-rewrite-actions,.mes_text,.edit_textarea,.mes_edit_textarea")))) {
                bind();
                break;
            }
        }
    });
    function setEnabled(enabled) {
        if (enabled) {
            roots.observe(chat, {childList:true, subtree:true});
            const form = document.querySelector("#form_sheld") || document.querySelector("#send_form");
            if (form) roots.observe(form, {childList:true, subtree:true});
            bind();
        } else {
            roots.disconnect();
            resize.disconnect();
            content.disconnect();
            bar?.style.removeProperty("--mss-lift");
            bar = mes = body = null;
            lift = 0;
            marks = [];
            refreshCount();
            layer.replaceChildren();
            layer.remove();
            camera.remove();
            clearButton.remove();
        }
    }
    let enabled = false;
    try { enabled = localStorage.getItem(READING_KEY) === "1"; } catch { /* session only */ }
    if (enabled) setEnabled(true);
    return {
        get enabled() { return enabled; },
        toggle(value) {
            enabled = value;
            setEnabled(value);
            try { localStorage.setItem(READING_KEY, value ? "1" : "0"); } catch { /* session only */ }
        },
    };
}
