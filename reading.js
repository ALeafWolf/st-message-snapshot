import { readingRows, readingChoice } from "./fragments.js";

const strings = {
    cn: ["选择截图内容", "截图", "段", "勾选截图段落", "正文已更新，请重新勾选。", "清空截图勾选", "全选整楼"],
    tw: ["選擇截圖內容", "截圖", "段", "勾選截圖段落", "正文已更新，請重新勾選。", "清空截圖勾選", "全選整樓"],
    en: ["Choose excerpts", "Capture", "selected", "Select paragraph", "The message changed. Please select again.", "Clear screenshot selections", "Select all paragraphs"],
};

const hints = {
    cn: "点击主楼正文部分可直接勾选需要截图的段落",
    tw: "點擊主樓正文部分可直接勾選需要截圖的段落",
    en: "Tap the latest reply text to toggle paragraph checkboxes",
};

const READING_KEY = "messageSnapshot.reading";
const HIDE_DOCK_KEY = "messageSnapshot.hideDock";
const EDITOR = ".edit_textarea, .mes_edit_textarea";
const INTERACTIVE = [
    ".mss-reading-layer, .mss-reading-dock",
    "a, button, input, textarea, select, option, label, summary, video, audio, iframe, object, embed, canvas, img",
    '[contenteditable="true"], [contenteditable=""]',
    '[role="button"], [role="checkbox"], [role="switch"], [role="menuitem"], [role="tab"], [role="link"], [role="slider"]',
    "[onclick], .interactable, .menu_button",
    ".mes_buttons, .extraMesButtons, .mes_edit_buttons, .ch_name, .avatar, .swipe_left, .swipe_right, .swipes-counter",
    ".mes_reasoning_header, .mes_reasoning_actions, .mes_timer, .tokenCounterDisplay, .mesIDDisplay, .mes_img, .mes_img_container",
].join(", ");

function popupOpen() {
    if (document.querySelector(".mss-overlay")) return true;
    return [...document.querySelectorAll(".popup, .dialogue_popup")].some(popup => {
        if (popup.matches("dialog:not([open])")) return false;
        if (popup.checkVisibility) return popup.checkVisibility({ checkOpacity:true, checkVisibilityCSS:true });
        const { visibility, opacity } = getComputedStyle(popup);
        return visibility === "visible" && opacity !== "0" && popup.getClientRects().length > 0;
    });
}

const hasSelection = () => Boolean(document.getSelection()?.toString());
const moved = (event, tap) => Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 8;

export function mountReadingCamera({ openSnapshot, chrome, locale }) {
    const chat = document.getElementById("chat");
    if (!chat) return;
    const [empty, capture, unit, label, stale, clearLabel, allLabel] = strings[locale];
    const camera = document.createElement("button");
    camera.type = "button";
    camera.className = "mss-reading-camera";
    camera.innerHTML = '<i class="fa-solid fa-camera" aria-hidden="true"></i>';
    const allButton = document.createElement("button");
    allButton.type = "button";
    allButton.className = "mss-reading-select-all";
    allButton.innerHTML = '<i class="fa-solid fa-check-double" aria-hidden="true"></i>';
    allButton.title = allLabel;
    allButton.setAttribute("aria-label", allLabel);
    allButton.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();
        if (!available()) return;
        positionMarks();
        for (const mark of marks) markValue(mark, true);
        refreshCount();
    });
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
    const hint = document.createElement("span");
    hint.className = "mss-reading-hint";
    hint.textContent = hints[locale];
    const separator = document.createElement("span");
    separator.className = "mss-reading-sep";
    separator.setAttribute("aria-hidden", "true");
    const bar = document.createElement("div");
    bar.className = "mss-reading-bar";
    bar.append(camera, allButton, clearButton, separator, hint);
    const dock = document.createElement("div");
    dock.className = "mss-reading-dock";
    dock.dataset.capture = "exclude";
    dock.append(bar);
    const layer = document.createElement("div");
    layer.className = "mss-reading-layer";
    layer.dataset.capture = "exclude";
    let mes, body, marks = [], layoutTimer;
    let enabled = false, dockHidden = false, visible = false, tap = null, session = 0;
    function setVisible(value) {
        visible = value;
        layer.inert = !value;
        layer.classList.toggle("mss-reading-hidden", !value);
        layer.setAttribute("aria-hidden", String(!value));
        if (value) positionMarks();
    }
    function resetVisibility() {
        session++;
        tap = null;
        setVisible(false);
    }
    setVisible(false);
    const selected = () => marks.filter(mark => mark.checked);
    const refreshCount = () => {
        const n = selected().length;
        clearButton.disabled = !n;
        allButton.setAttribute("aria-pressed", String(n > 0 && n === marks.length));
        allButton.setAttribute("aria-disabled", String(!marks.length));
        if (n) camera.dataset.count = String(n);
        else delete camera.dataset.count;
        camera.title = n ? [capture, n, unit].join(" ") : empty;
        camera.setAttribute("aria-label", camera.title);
    };
    refreshCount();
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
        // Masking swaps text nodes while it captures. Wait for the originals, or ticks on them are lost.
        if (body.querySelector('[data-mss-slot="1"]')) return schedule();
        const old = selected();
        const bounds = layer.getBoundingClientRect();
        const text = body.getBoundingClientRect();
        const ratio = bounds.width / parseFloat(getComputedStyle(layer).width) || 1;
        const style = getComputedStyle(body);
        const inset = (text.left - bounds.left) / ratio + parseFloat(style.paddingLeft);
        const tight = inset < 19;
        layer.dataset.tight = tight ? "1" : "0";
        const size = Math.max(14, Math.min(30, Math.floor(inset)));
        const x = tight ? Math.max(0, Math.floor((inset - size) / 2)) : Math.max(0, inset - size - 2);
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
        layoutTimer = setTimeout(positionMarks, 110);
    }
    const resize = new ResizeObserver(schedule);
    const content = new MutationObserver(schedule);
    const available = () => enabled && mes?.isConnected && body?.isConnected &&
        layer.isConnected && !mes.querySelector(EDITOR);
    function canToggle(event) {
        const { target } = event;
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
            !available() || (target !== chat && !mes.contains(target)) || popupOpen()) return false;
        for (const element of event.composedPath()) {
            if (!(element instanceof Element)) continue;
            if (element.matches(INTERACTIVE)) return false;
            if (element === mes || element === chat) break;
            if (!element.matches(".mes_block, .mes_text") &&
                (element.matches('[tabindex]:not([tabindex="-1"])') || getComputedStyle(element).cursor === "pointer")) return false;
        }
        return true;
    }
    document.addEventListener("pointerdown", event => {
        tap = null;
        if (event.isPrimary && canToggle(event)) {
            tap = { x:event.clientX, y:event.clientY, selected:hasSelection() };
        }
    }, true);
    function cancelDrag(event) {
        if (tap && moved(event, tap)) tap = null;
    }
    document.addEventListener("pointermove", cancelDrag, true);
    document.addEventListener("pointerup", cancelDrag, true);
    document.addEventListener("pointercancel", () => { tap = null; }, true);
    window.addEventListener("scroll", () => { tap = null; }, { capture:true, passive:true });
    document.addEventListener("click", event => {
        const start = tap;
        tap = null;
        if (!start || start.selected || moved(event, start) || event.detail > 1 ||
            hasSelection() || !canToggle(event)) return;
        // SillyTavern's "click to edit" listens for the same click and would open the editor over the checkboxes.
        if (event.target.closest?.(".mes_text, .mes_reasoning") &&
            globalThis.SillyTavern?.getContext().powerUserSettings?.click_to_edit) event.stopPropagation();
        setVisible(!visible);
    }, true);
    layer.addEventListener("click", event => {
        event.stopPropagation();
        if (!visible) return;
        const mark = marks.find(item => item.button === event.target);
        if (!mark) return;
        markValue(mark, !mark.checked);
        refreshCount();
    });
    camera.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();
        if (!available() || document.querySelector(".mss-overlay")) return;
        const picks = selected();
        // Nothing checked yet: this camera is for excerpts, so open the picker either way.
        if (!picks.length) {
            Promise.resolve(openSnapshot(mes, null, null, true)).catch(err => {
                console.error("[message-snapshot]", err);
                globalThis.toastr?.error(String(err?.message || err));
            });
            return;
        }
        // Re-read before exporting, including styles and order. Never reuse stale text.
        const rows = readingRows(body, chrome, locale)
            .filter(line => picks.some(mark => sameRow(mark, line))).map(line => line.row);
        if (rows.length !== picks.length) {
            positionMarks();
            return globalThis.toastr?.warning(stale);
        }
        const current = session;
        Promise.resolve(openSnapshot(mes, null, {
            choice:readingChoice(rows, locale),
            reveal() {
                if (current === session && available()) setVisible(true);
            },
            done() {
                if (current !== session) return;
                clear();
                setVisible(false);
            },
        })).catch(err => {
            console.error("[message-snapshot]", err);
            globalThis.toastr?.error(String(err?.message || err));
        });
    });

    window.addEventListener("resize", schedule);
    document.fonts?.addEventListener("loadingdone", schedule);

    function syncDock() {
        const sendForm = document.getElementById("send_form");
        const host = document.getElementById("form_sheld") || sendForm?.parentElement;
        if (dockHidden || !available() || !host) {
            dock.remove();
        } else if (sendForm?.parentElement === host) {
            if (dock.nextElementSibling !== sendForm) host.insertBefore(dock, sendForm);
        } else if (host.firstElementChild !== dock) {
            host.prepend(dock);
        }
    }

    function bind() {
        const next = [...chat.querySelectorAll(':scope > .mes[mesid]:not([is_user="true"]):not([is_system="true"])')].at(-1);
        const nextBody = next?.querySelector(".mes_block .mes_text");
        const editing = next?.querySelector(EDITOR);
        if (next !== mes || nextBody !== body || editing) resetVisibility();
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
        const sendForm = document.getElementById("send_form");
        const host = document.getElementById("form_sheld") || sendForm?.parentElement;
        if (host) {
            roots.observe(host, { childList:true, subtree:sendForm?.parentElement !== host });
            if (host.parentElement) roots.observe(host.parentElement, { childList:true });
        }
        if (!body || editing) {
            if (editing) clear();
            layer.remove();
            dock.remove();
            return;
        }
        if (layer.parentNode !== mes) {
            mes.append(layer);
            schedule();
        }
        syncDock();
    }
    // Only rebind when a message, composer or editor is mounted/replaced.
    const bindingNodes = "#form_sheld, #send_form, .mes_block, .mes_text, " + EDITOR;
    const roots = new MutationObserver(records => {
        for (const {target,addedNodes,removedNodes} of records) {
            if (target === layer) continue;
            if (target === chat || [...addedNodes,...removedNodes].some(el => el.nodeType === 1 &&
                (el.matches(bindingNodes) || el.querySelector(bindingNodes)))) {
                bind();
                break;
            }
        }
    });
    function setEnabled(value) {
        if (value) {
            roots.observe(chat, {childList:true, subtree:true});
            bind();
        } else {
            resetVisibility();
            clearTimeout(layoutTimer);
            roots.disconnect();
            resize.disconnect();
            content.disconnect();
            mes = body = null;
            marks = [];
            refreshCount();
            layer.replaceChildren();
            layer.remove();
            dock.remove();
        }
    }
    try {
        enabled = localStorage.getItem(READING_KEY) === "1";
        dockHidden = localStorage.getItem(HIDE_DOCK_KEY) === "1";
    } catch { /* session only */ }
    if (enabled) setEnabled(true);
    return {
        get enabled() { return enabled; },
        get dockHidden() { return dockHidden; },
        toggle(value) {
            enabled = value;
            setEnabled(value);
            try { localStorage.setItem(READING_KEY, value ? "1" : "0"); } catch { /* session only */ }
        },
        hideDock(value) {
            dockHidden = value;
            syncDock();
            try { localStorage.setItem(HIDE_DOCK_KEY, value ? "1" : "0"); } catch { /* session only */ }
        },
    };
}
