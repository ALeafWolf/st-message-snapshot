// A picker for rendered content. No editor, chat events, or changes to the live message.
const labels = {
    cn: {
        title: "选择截图内容",
        hint: "点击段落可多选。只截几句时，划选文字后点「加入选区」。",
        add: "加入选区",
        clear: "清空",
        full: "整楼截图",
        generate: "生成图片",
        count: "已选 % 处",
        back: "重新选段",
        returnLabel: "返回",
        close: "关闭",
        image: "图片",
        embedded: "嵌入内容",
        empty: "没有可单选的内容，可直接截整楼。",
        stale: "楼层内容已变化，请重新选择。",
        pick: "选段",
    },
    tw: {
        title: "選擇截圖內容",
        hint: "點擊段落可多選。只截幾句時，選取文字後點「加入選區」。",
        add: "加入選區",
        clear: "清空",
        full: "整樓截圖",
        generate: "產生圖片",
        count: "已選 % 處",
        back: "重新選段",
        returnLabel: "返回",
        close: "關閉",
        image: "圖片",
        embedded: "嵌入內容",
        empty: "沒有可單選的內容，可直接截整樓。",
        stale: "樓層內容已變更，請重新選擇。",
        pick: "選段",
    },
    en: {
        title: "Choose excerpts",
        hint: "Tap paragraphs to select them, or highlight text and tap “Add selection”.",
        add: "Add selection",
        clear: "Clear",
        full: "Full message",
        generate: "Generate",
        count: "% selected",
        back: "Reselect",
        returnLabel: "Back",
        close: "Close",
        image: "Image",
        embedded: "Embedded content",
        empty: "No excerpts available. Use Full message.",
        stale: "Message changed. Please reselect.",
        pick: "Excerpts",
    },
};

const media = "img,svg,video,canvas,iframe,hr,table,math,object,embed";
const skip = "script,style,template,noscript,textarea,select,input,button,[data-capture=exclude]";

// Split at rendered block boundaries and explicit breaks, not at inline formatting.
function readRows(block, chrome, words) {
    const rows = [];
    const excluded = [...chrome, skip].join(",");
    let current;
    function visit(node, owner) {
        if (node.nodeType === Node.TEXT_NODE) {
            const style = getComputedStyle(node.parentElement);
            if (style.visibility !== "visible") return;
            const range = document.createRange();
            range.selectNodeContents(node);
            if (!range.getBoundingClientRect().height) return;
            const pre = /pre|break-spaces/.test(style.whiteSpace);
            // Card HTML is often indented. Collapse that source whitespace the way the page does,
            // so the picker and a reflowed copy do not show stray newlines and indents.
            const lines = pre ? node.data.split("\n") : [node.data.replace(/[\t\n\r\f ]+/g, " ")];
            let offset = 0;
            for (const [i, text] of lines.entries()) {
                if (i) { offset += lines[i - 1].length + 1; current = null; }
                if (!text) continue;
                if (!current) {
                    current = { owner, text: "", runs: [] };
                    rows.push(current);
                }
                current.runs.push({ source: node.parentElement, node, offset, text, start: current.text.length });
                current.text += text;
            }
            return;
        }
        if (node.nodeType !== Node.ELEMENT_NODE || node.matches(excluded)) return;
        const style = getComputedStyle(node);
        if (style.display === "none" || style.opacity === "0" || style.contentVisibility === "hidden") return;
        if (node.tagName === "BR") { current = null; return; }
        if (node.matches(media)) {
            if (style.visibility !== "visible" || !node.getBoundingClientRect().height) return;
            const label = node.matches("img,svg,canvas") ? words.image : words.embedded;
            rows.push({ media: node, text: node.getAttribute("alt") || node.getAttribute("title") || label });
            current = null;
            return;
        }
        const boundary = !style.display.startsWith("inline") && style.display !== "contents";
        if (boundary) current = null;
        if (node.tagName === "DETAILS" && !node.open) {
            const summary = node.querySelector(":scope > summary");
            if (summary) visit(summary, node);
        } else {
            for (const child of node.childNodes) visit(child, boundary ? node : owner);
        }
        if (boundary) current = null;
    }
    visit(block, block);
    return rows.filter(row => row.media || row.text.trim());
}

// Share the picker's paragraph boundaries, including explicit breaks and inline quotes.
// Ignore panels, the reasoning area and controls. The full picker still includes media.
export function readingRows(body, chrome, locale) {
    const result = [];
    for (const row of readRows(body, chrome, labels[locale])) {
        if (!row.runs || row.owner.closest("details,summary,pre,.custom-center-wrap,[role=toolbar],[role=button]")) continue;
        if (row.owner !== body && !row.owner.matches("p,blockquote,li,h1,h2,h3,h4,h5,h6,div,section,article")) continue;
        const run = row.runs.find(r => r.text.trim());
        if (!run) continue;
        const range = document.createRange();
        // run.text may be whitespace-collapsed; offsets must index the live node.
        const start = run.offset + run.node.data.slice(run.offset).search(/\S/);
        range.setStart(run.node, start);
        range.setEnd(run.node, start + 1);
        const rect = range.getBoundingClientRect();
        if (!rect.height) continue;
        result.push({ row, node:run.node, start, rect });
    }
    return result;
}

export function readingChoice(rows, locale) {
    const words = labels[locale];
    return {
        parts:true, back:words.back, stale:words.stale,
        rows: rows.map(row => ({ ...row, picks:[[0,row.text.length]] })),
    };
}

function merge(ranges) {
    const out = [];
    for (const [a,b] of ranges.sort((x,y) => x[0]-y[0])) {
        const prev = out.at(-1);
        if (prev && a <= prev[1]) prev[1] = Math.max(prev[1], b);
        else if (b > a) out.push([a,b]);
    }
    return out;
}

// The whole message without opening the picker. Rows are still read, because a width
// change reflows them; the preview's back button then opens the picker as "Excerpts".
export function wholeChoice(block, chrome, locale) {
    const words = labels[locale];
    const rows = readRows(block, chrome, words);
    for (const row of rows) row.picks = [];
    return { rows, parts:false, scroll:0, back:words.pick, stale:words.stale };
}

export function chooseFragments(block, chrome, locale, previous) {
    const words = labels[locale];
    const { title, hint, add, clear, full, generate, count, back, returnLabel, close } = words;
    const rows = readRows(block, chrome, words);
    const same = previous && previous.rows.length === rows.length &&
        rows.every((row,i) => previous.rows[i].text === row.text && previous.rows[i].media === row.media);
    for (const [i,row] of rows.entries()) row.picks = same ? [...previous.rows[i].picks] : [];
    const overlay = document.createElement("div");
    overlay.className = "mss-overlay";
    overlay.innerHTML = `
      <div class="mss-dialog mss-picker" role="dialog" aria-modal="true" aria-labelledby="mss-heading">
        <div class="mss-pick-head"><strong id="mss-heading">${title}</strong>
          <button type="button" data-act="close" aria-label="${close}">×</button></div>
        <div class="mss-pick-tip">${rows.length ? hint : words.empty}</div>
        <div class="mss-pick-list" tabindex="0"></div>
        <div class="mss-pick-tools">
          <span aria-live="polite"></span>
          <button type="button" data-act="clear">${clear}</button>
          <button type="button" data-act="add">${add}</button>
        </div>
        <div class="mss-pick-footer">
          <button type="button" data-act="back">${returnLabel}</button>
          <button type="button" data-act="full">${full}</button>
          <button type="button" data-act="generate">${generate}</button>
        </div>
      </div>`;
    const find = sel => overlay.querySelector(sel);
    const list = find(".mss-pick-list");
    const action = name => find('[data-act="'+name+'"]');
    const priorFocus = document.activeElement;
    const views = rows.map((row,i) => {
        const item = document.createElement("div");
        item.className = "mss-pick-row";
        const check = document.createElement("input");
        check.type = "checkbox";
        const body = document.createElement("span");
        body.id = "mss-excerpt-"+i;
        check.setAttribute("aria-labelledby",body.id);
        if (row.media) {
            item.classList.add("mss-pick-media");
            if (row.media.tagName === "IMG" && row.media.complete && row.media.naturalWidth) {
                const thumb = document.createElement("canvas");
                thumb.width = thumb.height = 72;
                thumb.getContext("2d").drawImage(row.media,0,0,72,72);
                item.append(thumb);
            }
        }
        item.prepend(check);
        item.append(body);
        list.append(item);
        function toggle() {
            row.picks = row.picks.length ? [] : [[0,row.text.length]];
            repaint(i);
            resetRange();
        }
        check.onchange = toggle;
        item.onclick = e => {
            if (e.target !== check && !selectedRange()) toggle();
        };
        return { item,check,body };
    });
    let pending = [];
    function repaint(i) {
        const { text,picks } = rows[i];
        const { item,check,body } = views[i];
        check.checked = !!picks.length;
        check.indeterminate = check.checked && !(picks.length === 1 && picks[0][0] === 0 && picks[0][1] === text.length);
        item.classList.toggle("mss-picked", check.checked);
        body.replaceChildren();
        let pos = 0;
        for (const [a,b] of picks) {
            const mark = document.createElement("mark");
            mark.textContent = text.slice(a,b);
            body.append(text.slice(pos,a),mark);
            pos = b;
        }
        body.append(text.slice(pos));
    }
    function sync() {
        const n = rows.reduce((sum,row) => sum + row.picks.length,0);
        find(".mss-pick-tools span").textContent = count.replace("%",n);
        action("clear").disabled = !n && !pending.length;
        action("generate").disabled = !n && !pending.length;
        action("add").disabled = !pending.length;
    }
    function selectedRange() {
        const sel = window.getSelection();
        return sel?.rangeCount && !sel.isCollapsed && list.contains(sel.anchorNode) && list.contains(sel.focusNode)
            ? sel.getRangeAt(0) : null;
    }
    function track() {
        const range = selectedRange();
        pending = [];
        if (range) views.forEach(({body},i) => {
            if (rows[i].media || !range.intersectsNode(body)) return;
            const part = document.createRange();
            part.selectNodeContents(body);
            if (body.contains(range.startContainer)) part.setStart(range.startContainer,range.startOffset);
            if (body.contains(range.endContainer)) part.setEnd(range.endContainer,range.endOffset);
            const text = part.toString();
            if (!text.trim()) return;
            const before = document.createRange();
            before.selectNodeContents(body);
            before.setEnd(part.startContainer,part.startOffset);
            const start = before.toString().length;
            pending.push([i,start,start+text.length]);
        });
        sync();
    }
    function resetRange() {
        if (selectedRange()) window.getSelection().removeAllRanges();
        pending = [];
        sync();
    }
    function commit() {
        for (const [i,a,b] of pending) {
            rows[i].picks = merge([...rows[i].picks,[a,b]]);
            repaint(i);
        }
        resetRange();
    }
    rows.forEach((_,i) => repaint(i));
    sync();
    document.body.append(overlay);
    list.focus({preventScroll:true});
    if (same) list.scrollTop = previous.scroll;
    return new Promise(resolve => {
        function finish(value) {
            document.removeEventListener("selectionchange",track);
            document.removeEventListener("keydown",key,true);
            overlay.remove();
            priorFocus?.focus?.({preventScroll:true});
            resolve(value);
        }
        function key(e) {
            if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finish(null); }
            if (e.key === "Tab") {
                const tabs = [...overlay.querySelectorAll("button:enabled,input,[tabindex='0']")];
                if (e.shiftKey && document.activeElement === tabs[0]) {e.preventDefault(); tabs.at(-1).focus();}
                if (!e.shiftKey && document.activeElement === tabs.at(-1)) {e.preventDefault(); tabs[0].focus();}
            }
        }
        document.addEventListener("keydown",key,true);
        document.addEventListener("selectionchange",track);
        // Keep the native text selection while the user presses the action button.
        overlay.addEventListener("pointerdown", e => {
            if (e.target.closest("[data-act=add],[data-act=generate]") && selectedRange()) {
                track();
                e.preventDefault();
            }
        });
        overlay.onclick = e => {
            const act = e.target.closest("[data-act]")?.dataset.act;
            if (e.target === overlay || act === "close") return finish(null);
            if (act === "back") return finish({ returnToPreview:true });
            if (act === "clear") {
                rows.forEach((row,i) => {row.picks = []; repaint(i);});
                resetRange();
            }
            if (act === "add") commit();
            if (act !== "full" && act !== "generate") return;
            if (act === "generate") {
                commit();
                if (!rows.some(row=>row.picks.length)) return;
            }
            finish({ rows, parts:act === "generate", scroll:list.scrollTop, back, stale:words.stale });
        };
    });
}


// Reflow only the selected text in an isolated, temporary surface. Never mount copied
// message HTML, event handlers or live frames. Reuse the extension's normal capture pipeline.
const typography = [
    "color","font-family","font-size","font-style","font-weight","font-stretch","font-variant",
    "line-height","letter-spacing","word-spacing","text-transform","text-align","text-shadow",
    "text-decoration","direction","white-space","tab-size","word-break","overflow-wrap",
];
function copyStyle(from, to, properties) {
    const css = getComputedStyle(from);
    for (const prop of properties) to.style.setProperty(prop,css.getPropertyValue(prop));
    // Keep Chromium's SVG defaults from forcing inline text to black.
    to.style.webkitTextFillColor = css.color;
}
const boxStyle = ["background-color","padding","border-top","border-left","border-bottom","border-right","border-radius"];
const isClearColor = (color) => !color || color === "transparent" || color === "rgba(0, 0, 0, 0)";

/**
 * Normalize asymmetrical horizontal padding (and optional margin) introduced by SillyTavern's
 * swipe-button reservation so exported text sits strictly centered inside the snapshot frame.
 * Returns a restore function for live DOM elements.
 */
export function symmetrizeHorizontalSpace(source, target = source, { includeMargin = false } = {}) {
    const cs = getComputedStyle(source);
    const saved = [];
    const setProp = (prop, value) => {
        saved.push([prop, target.style.getPropertyValue(prop), target.style.getPropertyPriority(prop)]);
        target.style.setProperty(prop, value, "important");
    };
    const pl = parseFloat(cs.paddingLeft) || 0;
    const pr = parseFloat(cs.paddingRight) || 0;
    const hasBox = !isClearColor(cs.backgroundColor)
        || (parseFloat(cs.borderLeftWidth) || 0) > 0
        || (parseFloat(cs.borderRightWidth) || 0) > 0;
    if (!hasBox) {
        if (pl > 0 || pr > 0) {
            setProp("padding-left", "0px");
            setProp("padding-right", "0px");
        }
    } else if (Math.abs(pl - pr) > 0.5) {
        const pad = `${Math.round((pl + pr) / 2)}px`;
        setProp("padding-left", pad);
        setProp("padding-right", pad);
    }
    if (includeMargin) {
        const ml = parseFloat(cs.marginLeft) || 0;
        const mr = parseFloat(cs.marginRight) || 0;
        if (Math.abs(ml - mr) > 0.5) {
            const margin = hasBox ? `${Math.round((ml + mr) / 2)}px` : "0px";
            setProp("margin-left", margin);
            setProp("margin-right", margin);
        }
    }
    return () => {
        for (const [prop, value, priority] of saved) {
            if (value) target.style.setProperty(prop, value, priority);
            else target.style.removeProperty(prop);
        }
    };
}

export async function renderFragments(block, choice, k, capture, snapMedia, width = block.offsetWidth) {
    const host = document.createElement("div");
    host.style.cssText = "position:fixed;top:0;left:-100000px;width:0;height:0;overflow:hidden;pointer-events:none";
    host.setAttribute("aria-hidden","true");
    host.inert = true;
    const page = document.createElement("div");
    host.attachShadow({mode:"open"}).append(page);
    const reflow = width !== block.offsetWidth;
    // At a new width, let nowrap spans and pre blocks wrap, but keep each element's own
    // whitespace handling: forcing pre-wrap everywhere would print source newlines and indents.
    const copy = (from, to, properties) => {
        copyStyle(from,to,properties);
        if (!reflow) return;
        const ws = to.style.whiteSpace;
        if (ws === "nowrap") to.style.whiteSpace = "normal";
        else if (ws === "pre") to.style.whiteSpace = "pre-wrap";
    };
    copy(block,page,[...typography,...boxStyle]);
    symmetrizeHorizontalSpace(block, page, { includeMargin: false });
    Object.assign(page.style, { boxSizing:"border-box",width:width+"px",display:"flow-root",overflowWrap:"anywhere" });
    if (reflow) {
        const wrap = document.createElement("style");
        wrap.textContent = "div,span{overflow-wrap:anywhere!important;min-width:0!important}";
        host.shadowRoot.prepend(wrap);
    }
    const groups = new Map([[block,page]]);
    function parent(node) {
        if (groups.has(node)) return groups.get(node);
        if (!node || !block.contains(node)) throw new Error(choice.stale);
        const el = document.createElement("div");
        copy(node,el,[...typography,...boxStyle,"margin"]);
        if (node.matches?.(".mes_text")) {
            el.dataset.mssText = "1";
            symmetrizeHorizontalSpace(node, el, { includeMargin: true });
        }
        parent(node.parentElement).append(el);
        groups.set(node,el);
        return el;
    }
    for (const row of choice.rows) {
        const {media,runs,owner} = row;
        // A reflowed full message must not overwrite the user's partial selection.
        const picks = choice.parts ? row.picks : [[0,row.text.length]];
        if (!picks.length) continue;
        if (media) {
            if (!block.contains(media)) throw new Error(choice.stale);
            const image = await (await snapMedia(media,k)).toCanvas();
            image.style.cssText = "display:block;max-width:100%;height:auto;margin:0 auto";
            image.style.width = media.getBoundingClientRect().width+"px";
            parent(media.parentElement).append(image);
            continue;
        }
        const box = parent(owner);
        for (const [a,b] of picks) {
            const line = document.createElement("div");
            line.style.webkitTextFillColor = "inherit";
            line.style.overflowWrap = "anywhere";
            line.style.textIndent = getComputedStyle(owner).textIndent;
            if (owner.closest?.("q")) line.dataset.mssQuote = "1";
            for (const {source,text,start} of runs) {
                const slice = text.slice(Math.max(0,a-start),Math.max(0,b-start));
                if (!slice) continue;
                if (!block.contains(source)) throw new Error(choice.stale);
                if (source === owner) { line.append(slice); continue; }
                const span = document.createElement("span");
                copy(source,span,[...typography,...boxStyle,"vertical-align"]);
                if (source.closest?.("q")) span.dataset.mssQuote = "1";
                span.textContent = slice;
                line.append(span);
            }
            box.append(line);
        }
    }
    document.body.append(host);
    try {
        if (!page.offsetHeight) throw new Error(choice.stale);
        return await capture(page,k);
    } finally {
        host.remove();
    }
}
