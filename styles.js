// Built-in fine-art paper templates, two-tone dialogue styling, and instant Canvas-layer
// fixed-width user-name masking helpers.

export const TEMPLATES = [
    {
        id: "indigo",
        mode: "dark",
        file: "./assets/templates/indigo.webp",
        thumbPos: "88% 12%",
        anchorY: 0.15,
        swatch: ["#172134", "#3d5170"],
        fallbackBg: "#151d30",
        scrimCenter: "rgba(16, 23, 40, 0.16)",
        scrimEdge: "rgba(16, 23, 40, 0.03)",
        textColor: "#dbe4f4",
        quoteColor: "#ecd5b4",
        textShadow: "0 1px 4px rgba(10, 15, 28, 0.38)",
        headerRgb: [226, 232, 246],
        headerRuleRgb: [218, 226, 244],
        maskPalette: {
            base: [26, 36, 58],
            mid: [54, 70, 102],
            hi: [92, 112, 148],
            ink: [216, 226, 244],
            accent: [228, 206, 176],
            ring: "rgba(216, 226, 244, 0.18)",
        },
        labels: { en: "Indigo Moon", "zh-cn": "靛蓝月影", "zh-tw": "靛藍月影" },
    },
    {
        id: "obsidian",
        mode: "dark",
        file: "./assets/templates/obsidian.webp",
        thumbPos: "16% 14%",
        anchorY: 0.18,
        swatch: ["#141519", "#473b3d"],
        fallbackBg: "#121317",
        scrimCenter: "rgba(14, 14, 18, 0.16)",
        scrimEdge: "rgba(14, 14, 18, 0.03)",
        textColor: "#dfdcd8",
        quoteColor: "#e4bea8",
        textShadow: "0 1px 4px rgba(8, 8, 10, 0.45)",
        headerRgb: [224, 214, 204],
        headerRuleRgb: [188, 154, 148],
        maskPalette: {
            base: [26, 26, 30],
            mid: [52, 50, 52],
            hi: [84, 78, 76],
            ink: [214, 204, 196],
            accent: [218, 188, 172],
            ring: "rgba(214, 204, 196, 0.16)",
        },
        labels: { en: "Obsidian Shadow", "zh-cn": "暗脉玄影", "zh-tw": "暗脈玄影" },
    },
    {
        id: "plum",
        mode: "dark",
        file: "./assets/templates/plum.webp",
        thumbPos: "22% 94%",
        anchorY: 0.92,
        swatch: ["#261d26", "#6e5766"],
        fallbackBg: "#211922",
        scrimCenter: "rgba(28, 20, 30, 0.16)",
        scrimEdge: "rgba(28, 20, 30, 0.03)",
        textColor: "#ece2e6",
        quoteColor: "#f0c8d2",
        textShadow: "0 1px 4px rgba(20, 14, 22, 0.42)",
        headerRgb: [238, 218, 226],
        headerRuleRgb: [222, 190, 204],
        maskPalette: {
            base: [44, 33, 44],
            mid: [78, 60, 76],
            hi: [116, 92, 110],
            ink: [234, 216, 224],
            accent: [238, 198, 210],
            ring: "rgba(234, 216, 224, 0.18)",
        },
        labels: { en: "Smoked Plum", "zh-cn": "烟梅宣笺", "zh-tw": "煙梅宣箋" },
    },
    {
        id: "parchment",
        mode: "light",
        file: "./assets/templates/parchment.webp",
        thumbPos: "92% 10%",
        anchorY: 0.08,
        swatch: ["#f2ece0", "#9aa38e"],
        fallbackBg: "#f2ece0",
        scrimCenter: "rgba(246, 241, 231, 0.24)",
        scrimEdge: "rgba(246, 241, 231, 0.03)",
        textColor: "#332b24",
        quoteColor: "#7c4d32",
        textShadow: "none",
        headerRgb: [94, 78, 60],
        headerRuleRgb: [128, 108, 82],
        maskPalette: {
            base: [232, 223, 208],
            mid: [204, 191, 170],
            hi: [176, 160, 138],
            ink: [92, 74, 56],
            accent: [124, 96, 70],
            ring: "rgba(112, 92, 70, 0.18)",
        },
        labels: { en: "Cotton Flora", "zh-cn": "白茶棉笺", "zh-tw": "白茶棉箋" },
    },
    {
        id: "celadon",
        mode: "light",
        file: "./assets/templates/celadon.webp",
        thumbPos: "50% 94%",
        anchorY: 0.96,
        swatch: ["#edf2f1", "#9ab3b0"],
        fallbackBg: "#edf2f1",
        scrimCenter: "rgba(241, 246, 245, 0.12)",
        scrimEdge: "rgba(241, 246, 245, 0)",
        textColor: "#1f2b2d",
        quoteColor: "#366268",
        textShadow: "none",
        headerRgb: [54, 78, 80],
        headerRuleRgb: [72, 102, 104],
        maskPalette: {
            base: [223, 232, 230],
            mid: [190, 206, 204],
            hi: [158, 180, 178],
            ink: [56, 82, 84],
            accent: [72, 104, 106],
            ring: "rgba(56, 82, 84, 0.16)",
        },
        labels: { en: "Celadon Mist", "zh-cn": "雾凇青瓷", "zh-tw": "霧凇青瓷" },
    },
    {
        id: "linen",
        mode: "light",
        file: "./assets/templates/linen.webp",
        thumbPos: "18% 12%",
        anchorY: 0.16,
        swatch: ["#e6dccd", "#9f8c76"],
        fallbackBg: "#e6dccd",
        scrimCenter: "rgba(235, 226, 212, 0.18)",
        scrimEdge: "rgba(235, 226, 212, 0.02)",
        textColor: "#2f261e",
        quoteColor: "#784e32",
        textShadow: "none",
        headerRgb: [84, 66, 48],
        headerRuleRgb: [110, 88, 64],
        maskPalette: {
            base: [220, 209, 192],
            mid: [194, 178, 156],
            hi: [164, 146, 122],
            ink: [86, 68, 50],
            accent: [120, 88, 60],
            ring: "rgba(98, 78, 56, 0.18)",
        },
        labels: { en: "Sunlit Linen", "zh-cn": "午后亚麻", "zh-tw": "午後亞麻" },
    },
];

export const MASK_STYLES = [
    { id: "blur", labels: { en: "Frosted Blur", "zh-cn": "柔雾毛玻璃", "zh-tw": "柔霧毛玻璃" } },
    { id: "pixel", labels: { en: "Pixel Mosaic", "zh-cn": "细腻像素格", "zh-tw": "細膩像素格" } },
    { id: "star", labels: { en: "Starlight Veil", "zh-cn": "星尘微光带", "zh-tw": "星塵微光帶" } },
    { id: "brush", labels: { en: "Ink Brush", "zh-cn": "书页墨迹涂", "zh-tw": "書頁墨跡塗" } },
    { id: "block", labels: { en: "Editorial Bar", "zh-cn": "杂志机密条", "zh-tw": "雜誌機密條" } },
    { id: "symbol", labels: { en: "Literary Mark", "zh-cn": "文学符号替", "zh-tw": "文學符號替" } },
];

export function getTemplate(id) {
    return TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
}

export function getMaskStyle(id) {
    return MASK_STYLES.find((m) => m.id === id) || MASK_STYLES[0];
}

export function templateImageUrl(template, baseUrl = import.meta.url) {
    return new URL(template.file, baseUrl).href;
}

export function normalizeAliases(list) {
    if (!Array.isArray(list)) return [];
    const out = [];
    for (const item of list) {
        if (!item || typeof item !== "object") continue;
        const text = String(item.text || "").trim();
        if (!text) continue;
        const scope = item.scope === "global" ? "global" : "char";
        const charKey = scope === "char" ? String(item.charKey || "").trim() : "";
        if (scope === "char" && !charKey) continue;
        out.push({
            id: String(item.id || `a_${out.length}_${Date.now()}`),
            text,
            scope,
            charKey,
            charLabel: scope === "char" ? String(item.charLabel || "").trim() : "",
        });
    }
    return out;
}

export function visibleAliases(aliases, charKey) {
    return normalizeAliases(aliases).filter((item) => item.scope === "global" || (charKey && item.charKey === charKey));
}

/** SillyTavern renames the avatar file with the character; move that character's aliases to the new key. */
export function renameAliasKey(aliases, oldKey, newKey) {
    return normalizeAliases(aliases).map((item) => item.charKey === oldKey && item.scope === "char"
        ? { ...item, charKey: newKey }
        : item);
}

export function activeMaskTerms(userName, aliases, charKey) {
    const raw = [];
    const u = String(userName || "").trim();
    if (u) raw.push(u);
    for (const item of visibleAliases(aliases, charKey)) {
        raw.push(item.text);
    }
    const seen = new Set();
    const unique = [];
    for (const term of raw) {
        const key = term.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        unique.push(term);
    }
    return unique.sort((a, b) => b.length - a.length);
}

const ASCII_WORD = /[A-Za-z0-9_]/;
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Build a Unicode-safe masking RegExp:
 * - Latin/ASCII terms match case-insensitively with whole-word boundaries (so "Talia" matches
 *   "Talia", "TALIA", "talia", "Talia's" without touching "Italia" or "Talian").
 * - Multi-word full names (e.g. "Talia Tang") match as a single full phrase only.
 * - CJK / non-ASCII terms match directly as substrings.
 */
export function buildMaskRegex(terms) {
    const parts = [];
    for (const raw of terms || []) {
        const term = String(raw || "").trim();
        if (!term) continue;
        const chars = Array.from(term);
        const startBound = ASCII_WORD.test(chars[0]) ? "(?<![A-Za-z0-9_])" : "";
        const endBound = ASCII_WORD.test(chars[chars.length - 1]) ? "(?![A-Za-z0-9_])" : "";
        parts.push(`${startBound}${escapeRegex(term)}${endBound}`);
    }
    if (!parts.length) return null;
    return new RegExp(parts.join("|"), "giu");
}

function parseRgb(str) {
    const m = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(str || "");
    return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

function mixRgb(a, b, t) {
    return [
        Math.round(a[0] + (b[0] - a[0]) * t),
        Math.round(a[1] + (b[1] - a[1]) * t),
        Math.round(a[2] + (b[2] - a[2]) * t),
    ];
}

const rgbStr = (rgb, a = 1) => a >= 1 ? `rgb(${rgb[0]},${rgb[1]},${rgb[2]})` : `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;

/**
 * Resolve a harmonious mask color palette tailored to the active template OR dynamically
 * derived from the live SillyTavern theme's real background and prose colors.
 */
export function resolveMaskPalette(block, background, templateId) {
    if (background === "template") {
        const tpl = getTemplate(templateId);
        return { mode: tpl.mode, bgHex: tpl.fallbackBg, ...tpl.maskPalette };
    }
    const textEl = block?.querySelector?.(".mes_text") || block;
    const ink = parseRgb(textEl ? getComputedStyle(textEl).color : "") || [220, 226, 240];
    let bg = null;
    for (let el = block; el && el !== document.documentElement; el = el.parentElement) {
        const c = getComputedStyle(el).backgroundColor;
        const parsed = parseRgb(c);
        const alpha = /rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)/.exec(c);
        if (parsed && (!alpha || Number(alpha[1]) > 0.15)) { bg = parsed; break; }
    }
    if (!bg) {
        const tint = getComputedStyle(document.body).getPropertyValue("--SmartThemeBlurTintColor").trim();
        bg = parseRgb(tint) || parseRgb(getComputedStyle(document.body).backgroundColor) || [24, 30, 44];
    }
    const lum = 0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2];
    const mode = lum >= 140 ? "light" : "dark";
    const quoteCss = getComputedStyle(document.body).getPropertyValue("--SmartThemeQuoteColor").trim();
    const accent = parseRgb(quoteCss) || mixRgb(ink, bg, 0.15);
    const base = mixRgb(bg, ink, mode === "light" ? 0.08 : 0.09);
    const mid = mixRgb(bg, ink, mode === "light" ? 0.18 : 0.20);
    const hi = mixRgb(bg, ink, mode === "light" ? 0.30 : 0.32);
    return {
        mode,
        bgHex: rgbStr(bg),
        base,
        mid,
        hi,
        ink: mixRgb(ink, bg, 0.12),
        accent,
        ring: rgbStr(ink, mode === "light" ? 0.18 : 0.16),
    };
}

export function detectSurfaceTone(block, background, templateId) {
    return resolveMaskPalette(block, background, templateId).mode;
}

const MASK_SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "TEXTAREA", "INPUT", "SELECT", "OPTION"]);
const SVG_NS = "http://www.w3.org/2000/svg";
const SVG_MASK_TEXT = "✦ ✦ ✦";

/** Same-origin iframes in root (or root itself): snapdom captures their documents, so masking must reach them. */
function innerFrames(root) {
    const frames = [...root.querySelectorAll("iframe")];
    if (root.matches?.("iframe")) frames.unshift(root);
    return frames.flatMap((frame) => {
        try {
            const body = frame.contentDocument?.body;
            return body ? [{ frame, body }] : [];
        } catch {
            return []; // Cross-origin: snapdom cannot read it either.
        }
    });
}

/**
 * Temporarily replace matched text spans with invisible fixed-width placeholder boxes
 * (`[data-mss-slot="1"]`) so snapdom leaves transparent windows of uniform width,
 * allowing instant ~10ms Canvas-layer mask rendering without re-running snapdom.
 * Same-origin iframes are covered too. SVG text cannot hold HTML, so names there become plain symbols.
 * Returns a restore() function that restores the exact original Text nodes cleanly.
 */
export function mountMaskSlots(root, regex) {
    if (!root || !regex) return () => {};
    const doc = root.ownerDocument || document;
    const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const targets = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.nodeValue || !node.nodeValue.trim()) continue;
        let skip = false;
        for (let el = node.parentElement; el && el !== root; el = el.parentElement) {
            if (MASK_SKIP_TAGS.has(el.tagName) || el.dataset?.mssSlot === "1") {
                skip = true;
                break;
            }
        }
        if (skip) continue;
        regex.lastIndex = 0;
        if (regex.test(node.nodeValue)) targets.push(node);
    }
    const undos = [];
    const svgUndos = [];
    for (const node of targets) {
        const parent = node.parentNode;
        if (!parent) continue;
        const text = node.nodeValue;
        if (parent.namespaceURI === SVG_NS) {
            node.nodeValue = text.replace(regex, SVG_MASK_TEXT);
            svgUndos.push([node, text]);
            continue;
        }
        const inserted = [];
        const frag = doc.createDocumentFragment();
        regex.lastIndex = 0;
        let last = 0;
        let m;
        while ((m = regex.exec(text)) !== null) {
            if (m.index > last) {
                const tn = doc.createTextNode(text.slice(last, m.index));
                inserted.push(tn);
                frag.append(tn);
            }
            const slot = doc.createElement("span");
            slot.dataset.mssSlot = "1";
            slot.style.cssText = "display:inline-block;width:3.8em;height:1.18em;vertical-align:-0.18em;margin:0 0.14em;visibility:hidden;box-sizing:border-box;text-indent:0;line-height:1;";
            inserted.push(slot);
            frag.append(slot);
            last = m.index + m[0].length;
            if (!m[0].length) regex.lastIndex++;
        }
        if (last < text.length) {
            const tn = doc.createTextNode(text.slice(last));
            inserted.push(tn);
            frag.append(tn);
        }
        parent.replaceChild(frag, node);
        undos.push({ parent, node, inserted });
    }
    const frames = innerFrames(root).map(({ body }) => mountMaskSlots(body, regex));
    return () => {
        for (const restore of frames) restore();
        for (const [node, text] of svgUndos) node.nodeValue = text;
        for (let i = undos.length - 1; i >= 0; i--) {
            const { parent, node, inserted } = undos[i];
            if (!inserted.length || inserted[0].parentNode !== parent) continue;
            parent.insertBefore(node, inserted[0]);
            for (const el of inserted) {
                if (el.parentNode === parent) parent.removeChild(el);
            }
        }
    };
}

/** Visible part of el in its own viewport, clipped by scrolling ancestors below root. Null when nothing shows. */
function visibleRect(el, root, styled = el) {
    const doc = el.ownerDocument;
    const view = doc.defaultView;
    if (!view || (el.checkVisibility && !el.checkVisibility({ checkOpacity: true }))) return null;
    if (view.getComputedStyle(styled).visibility !== "visible") return null;
    let { left, top, right, bottom } = el.getBoundingClientRect();
    if (el !== root) {
        // The body and html overflow of a frame belongs to its viewport; the frame's own rect clips that.
        for (let p = el.parentElement; p && p !== root && p !== doc.body && p !== doc.documentElement; p = p.parentElement) {
            const cs = view.getComputedStyle(p);
            if (cs.display === "inline" || cs.display === "contents") continue;
            const clipX = cs.overflowX !== "visible";
            const clipY = cs.overflowY !== "visible";
            if (!clipX && !clipY) continue;
            const box = p.getBoundingClientRect();
            const kx = p.offsetWidth ? box.width / p.offsetWidth : 1;
            const ky = p.offsetHeight ? box.height / p.offsetHeight : 1;
            if (clipX) {
                left = Math.max(left, box.left + p.clientLeft * kx);
                right = Math.min(right, box.left + (p.clientLeft + p.clientWidth) * kx);
            }
            if (clipY) {
                top = Math.max(top, box.top + p.clientTop * ky);
                bottom = Math.min(bottom, box.top + (p.clientTop + p.clientHeight) * ky);
            }
        }
    }
    return right - left > 0.5 && bottom - top > 0.5 ? { left, top, right, bottom } : null;
}

/** Mask boxes under root, in the viewport coordinates of root's document. */
function slotRects(root) {
    const out = [];
    for (const slot of root.querySelectorAll('[data-mss-slot="1"]')) {
        const r = visibleRect(slot, root, slot.parentElement);
        if (r) out.push(r);
    }
    // Media drawn ahead of a reflowed page carries its boxes as fractions of the canvas.
    for (const canvas of root.querySelectorAll("canvas")) {
        if (!canvas.mssMasks?.length) continue;
        const box = canvas.getBoundingClientRect();
        for (const m of canvas.mssMasks) {
            const left = box.left + m.x * box.width;
            const top = box.top + m.y * box.height;
            out.push({ left, top, right: left + m.w * box.width, bottom: top + m.h * box.height });
        }
    }
    for (const { frame, body } of innerFrames(root)) {
        const clip = visibleRect(frame, root);
        if (!clip) continue;
        const box = frame.getBoundingClientRect();
        const k = frame.offsetWidth ? box.width / frame.offsetWidth : 1;
        const dx = box.left + frame.clientLeft * k;
        const dy = box.top + frame.clientTop * k;
        for (const r of slotRects(body)) {
            const left = Math.max(clip.left, dx + r.left * k);
            const top = Math.max(clip.top, dy + r.top * k);
            const right = Math.min(clip.right, dx + r.right * k);
            const bottom = Math.min(clip.bottom, dy + r.bottom * k);
            if (right - left > 0.5 && bottom - top > 0.5) out.push({ left, top, right, bottom });
        }
    }
    return out;
}

/** Measure the visible part of every mask slot relative to block's top-left corner in CSS pixels. */
export function collectMaskRects(block) {
    const origin = block.getBoundingClientRect();
    return slotRects(block).map((r) => ({
        x: r.left - origin.left, y: r.top - origin.top, w: r.right - r.left, h: r.bottom - r.top,
    }));
}

function roundRectPath(g, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + rad, y);
    g.arcTo(x + w, y, x + w, y + h, rad);
    g.arcTo(x + w, y + h, x, y + h, rad);
    g.arcTo(x, y + h, x, y, rad);
    g.arcTo(x, y, x + w, y, rad);
    g.closePath();
}

function drawFourPointStar(g, cx, cy, outerR, innerR) {
    g.beginPath();
    g.moveTo(cx, cy - outerR);
    g.quadraticCurveTo(cx + innerR, cy - innerR, cx + outerR, cy);
    g.quadraticCurveTo(cx + innerR, cy + innerR, cx, cy + outerR);
    g.quadraticCurveTo(cx - innerR, cy + innerR, cx - outerR, cy);
    g.quadraticCurveTo(cx - innerR, cy - innerR, cx, cy - outerR);
    g.closePath();
}

/**
 * Paint a single fixed-width mosaic mask directly onto Canvas 2D at exact retina scale.
 * Completely independent of snapdom so switching any of the 6 styles executes in ~10ms.
 */
export function drawCanvasMask(g, { x, y, w, h }, styleId, palette) {
    const id = getMaskStyle(styleId).id;
    const isLight = palette.mode === "light";
    const strokeW = Math.max(1, h * 0.048);

    g.save();
    if (id === "blur") {
        const r = h * 0.24;
        roundRectPath(g, x, y, w, h, r);
        g.fillStyle = rgbStr(palette.mid, isLight ? 0.42 : 0.48);
        g.fill();
        g.save();
        g.clip();
        const blurPx = Math.max(2, h * 0.18);
        const blobs = [
            [0.14, 0.34, 0.18, 0.34],
            [0.34, 0.28, 0.23, 0.42],
            [0.60, 0.34, 0.15, 0.34],
            [0.76, 0.30, 0.15, 0.38],
        ];
        if ("filter" in g) g.filter = `blur(${blurPx}px)`;
        g.fillStyle = rgbStr(palette.ink, isLight ? 0.44 : 0.48);
        for (const [bx, by, bw, bh] of blobs) {
            roundRectPath(g, x + w * bx, y + h * by, w * bw, h * bh, h * 0.18);
            g.fill();
        }
        g.restore();
        roundRectPath(g, x + strokeW / 2, y + strokeW / 2, w - strokeW, h - strokeW, r);
        g.strokeStyle = palette.ring;
        g.lineWidth = strokeW;
        g.stroke();
        g.restore();
        return;
    }

    if (id === "pixel") {
        const r = h * 0.18;
        roundRectPath(g, x, y, w, h, r);
        g.save();
        g.clip();
        const cols = 8;
        const rows = 3;
        const tones = [
            palette.base,
            mixRgb(palette.base, palette.mid, 0.45),
            palette.mid,
            mixRgb(palette.mid, palette.hi, 0.5),
            palette.hi,
        ];
        // Deterministic organic mosaic shade table matching the approved design board
        const pattern = [
            2, 0, 4, 1, 1, 3, 2, 0,
            1, 4, 2, 3, 0, 4, 1, 2,
            2, 1, 3, 0, 4, 1, 2, 3,
        ];
        const cw = w / cols;
        const ch = h / rows;
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                g.fillStyle = rgbStr(tones[pattern[row * cols + col]]);
                g.fillRect(
                    Math.floor(x + col * cw),
                    Math.floor(y + row * ch),
                    Math.ceil(cw) + 1,
                    Math.ceil(ch) + 1,
                );
            }
        }
        g.restore();
        roundRectPath(g, x + strokeW / 2, y + strokeW / 2, w - strokeW, h - strokeW, r);
        g.strokeStyle = palette.ring;
        g.lineWidth = strokeW;
        g.stroke();
        g.restore();
        return;
    }

    if (id === "star") {
        const r = h / 2;
        const grad = g.createLinearGradient(x, y, x + w, y);
        grad.addColorStop(0, rgbStr(palette.mid, isLight ? 0.32 : 0.42));
        grad.addColorStop(0.5, rgbStr(palette.hi, isLight ? 0.46 : 0.56));
        grad.addColorStop(1, rgbStr(palette.mid, isLight ? 0.32 : 0.42));
        roundRectPath(g, x, y, w, h, r);
        g.fillStyle = grad;
        g.fill();
        roundRectPath(g, x + strokeW / 2, y + strokeW / 2, w - strokeW, h - strokeW, r);
        g.strokeStyle = rgbStr(palette.accent, isLight ? 0.32 : 0.28);
        g.lineWidth = strokeW;
        g.stroke();

        const cy = y + h / 2;
        const starR = h * 0.24;
        g.fillStyle = rgbStr(palette.accent, isLight ? 0.86 : 0.90);
        drawFourPointStar(g, x + w * 0.29, cy, starR, starR * 0.24);
        g.fill();

        g.beginPath();
        g.arc(x + w * 0.50, cy, Math.max(1, h * 0.072), 0, Math.PI * 2);
        g.fillStyle = rgbStr(palette.accent, isLight ? 0.65 : 0.72);
        g.fill();

        const dR = h * 0.19;
        const dx = x + w * 0.71;
        g.beginPath();
        g.moveTo(dx, cy - dR);
        g.lineTo(dx + dR * 0.9, cy);
        g.lineTo(dx, cy + dR);
        g.lineTo(dx - dR * 0.9, cy);
        g.closePath();
        g.strokeStyle = rgbStr(palette.accent, isLight ? 0.82 : 0.88);
        g.lineWidth = Math.max(1, h * 0.055);
        g.stroke();
        g.restore();
        return;
    }

    if (id === "brush") {
        const sx = w / 64;
        const sy = h / 20;
        g.translate(x, y);
        g.scale(sx, sy);
        g.beginPath();
        g.moveTo(3, 11.2);
        g.bezierCurveTo(14, 6.5, 44, 5.8, 60.5, 9.2);
        g.bezierCurveTo(62.2, 9.5, 62, 13.2, 59.8, 14);
        g.bezierCurveTo(44.5, 16.4, 18.2, 16, 4.2, 14.4);
        g.bezierCurveTo(1.6, 14, 1.4, 11.8, 3, 11.2);
        g.closePath();
        g.fillStyle = rgbStr(palette.mid, isLight ? 0.68 : 0.72);
        g.fill();

        g.beginPath();
        g.moveTo(6, 9.8);
        g.bezierCurveTo(20, 7.8, 42, 7.6, 57.5, 10.4);
        g.bezierCurveTo(58.8, 10.6, 58.6, 12.4, 57, 12.8);
        g.bezierCurveTo(41, 14.4, 21, 14, 6.5, 12.6);
        g.bezierCurveTo(4.8, 12.4, 4.7, 10, 6, 9.8);
        g.closePath();
        g.fillStyle = rgbStr(palette.hi, isLight ? 0.62 : 0.68);
        g.fill();
        g.restore();
        return;
    }

    if (id === "block") {
        const r = h * 0.18;
        const grad = g.createLinearGradient(x, y, x, y + h);
        grad.addColorStop(0, rgbStr(palette.hi, isLight ? 0.72 : 0.68));
        grad.addColorStop(1, rgbStr(palette.mid, isLight ? 0.76 : 0.74));
        roundRectPath(g, x, y, w, h, r);
        g.fillStyle = grad;
        g.fill();
        roundRectPath(g, x + strokeW / 2, y + strokeW / 2, w - strokeW, h - strokeW, r);
        g.strokeStyle = palette.ring;
        g.lineWidth = strokeW;
        g.stroke();
        g.restore();
        return;
    }

    // id === "symbol"
    const r = h * 0.24;
    roundRectPath(g, x, y, w, h, r);
    g.fillStyle = rgbStr(palette.mid, isLight ? 0.34 : 0.38);
    g.fill();

    const ink = rgbStr(palette.ink, isLight ? 0.80 : 0.82);
    const bStroke = Math.max(1, h * 0.058);
    g.strokeStyle = ink;
    g.lineWidth = bStroke;
    g.lineCap = "round";
    g.lineJoin = "round";

    const bx1 = x + w * 0.13;
    const bx2 = x + w * 0.87;
    const bw = w * 0.08;
    const by1 = y + h * 0.23;
    const by2 = y + h * 0.77;
    // Left bracket
    g.beginPath();
    g.moveTo(bx1 + bw, by1);
    g.lineTo(bx1, by1);
    g.lineTo(bx1, by2);
    g.lineTo(bx1 + bw, by2);
    g.stroke();
    // Right bracket
    g.beginPath();
    g.moveTo(bx2 - bw, by1);
    g.lineTo(bx2, by1);
    g.lineTo(bx2, by2);
    g.lineTo(bx2 - bw, by2);
    g.stroke();

    const cy = y + h / 2;
    const sr = h * 0.20;
    g.fillStyle = ink;
    drawFourPointStar(g, x + w * 0.39, cy, sr, sr * 0.24);
    g.fill();
    drawFourPointStar(g, x + w * 0.61, cy, sr, sr * 0.24);
    g.fill();
    g.restore();
}

/**
 * Render a crisp miniature Canvas specimen inside the UI's 6 mosaic style selector buttons
 * using the exact same drawCanvasMask() renderer & harmonized palette as final exports.
 */
export function createMaskPreviewCanvas(doc, styleId, palette) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = 58;
    const cssH = 18;
    const canvas = doc.createElement("canvas");
    canvas.className = "mss-mask";
    canvas.dataset.mssMask = styleId;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    canvas.style.display = "block";
    const g = canvas.getContext("2d");
    drawCanvasMask(g, { x: 0, y: 0, w: canvas.width, h: canvas.height }, styleId, palette);
    return canvas;
}

const QUOTE_OPEN = { "“": "”", "「": "」", "『": "』" };

/**
 * Tag plain-text quoted dialogue spans (even when split across inline [data-mss-slot] mask
 * placeholders!) so two-tone dialogue coloring works reliably whether or not SillyTavern
 * wrapped quotes in <q>.
 */
function tagPlainDialogue(root) {
    const doc = root.ownerDocument || document;
    const isQuoteAncestor = (el) => {
        for (let cur = el; cur && cur !== root; cur = cur.parentElement) {
            if (cur.namespaceURI === SVG_NS || MASK_SKIP_TAGS.has(cur.tagName) || cur.tagName === "Q" || cur.dataset?.mssQuote === "1" || cur.dataset?.mssSlot === "1") {
                return true;
            }
        }
        return false;
    };
    // Process each direct text-containing container so quote state tracks cleanly across inline mask slots
    const containers = new Set();
    const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.nodeValue || !/[“”「」『』]/.test(node.nodeValue)) continue;
        if (isQuoteAncestor(node.parentElement)) continue;
        if (node.parentElement) containers.add(node.parentElement);
    }
    for (const container of containers) {
        let closing = "";
        const nodes = [...container.childNodes];
        for (const child of nodes) {
            if (child.nodeType !== Node.TEXT_NODE) continue;
            const text = child.nodeValue || "";
            if (!text) continue;
            if (!closing && !/[“「『]/.test(text)) continue;
            const frag = doc.createDocumentFragment();
            let i = 0;
            let buf = "";
            let changed = false;
            const flush = (quoted) => {
                if (!buf) return;
                if (quoted) {
                    const span = doc.createElement("span");
                    span.dataset.mssQuote = "1";
                    span.textContent = buf;
                    frag.append(span);
                    changed = true;
                } else {
                    frag.append(doc.createTextNode(buf));
                }
                buf = "";
            };
            while (i < text.length) {
                const ch = text[i];
                if (!closing) {
                    if (QUOTE_OPEN[ch]) {
                        flush(false);
                        closing = QUOTE_OPEN[ch];
                        buf += ch;
                    } else {
                        buf += ch;
                    }
                } else {
                    buf += ch;
                    if (ch === closing) {
                        flush(true);
                        closing = "";
                    }
                }
                i++;
            }
            flush(Boolean(closing));
            if (changed) container.replaceChild(frag, child);
        }
    }
}

function colorAlpha(color) {
    if (!color || color === "transparent") return 0;
    const m = /^rgba\(.*,\s*([\d.]+)\)$/.exec(color) || /\/\s*([\d.]+)(%?)\s*\)$/.exec(color);
    return m ? Number(m[1]) / (m[2] ? 100 : 1) : 1;
}

/** Strongest opacity among the background layers of a computed style, 0 to 1. */
function backgroundAlpha(cs) {
    const image = cs.backgroundImage || "none";
    if (image.includes("url(")) return 1;
    const stops = image.match(/(?:rgba?|hsla?|color|oklch|oklab|lab|lch)\([^()]*\)/g) || [];
    return Math.max(colorAlpha(cs.backgroundColor), ...stops.map(colorAlpha));
}

const PROSE_ROOT = ".mes_text, [data-mss-text]";
const PAINTED = "img, svg, canvas, video, picture, iframe, object, embed, input, textarea, select, button, progress, meter";
const EMOJI = /\p{Emoji_Presentation}|\p{Regional_Indicator}|\uFE0F/u;
const PANEL_ALPHA = 0.5;

/**
 * The chroma path recolors every pixel as text, so it only suits messages made of nothing but text.
 * Backgrounds, shadows, media, controls and color emoji need the applyTemplateTheme() path.
 * chrome: selectors that are never exported.
 */
export function isPlainProse(block, chrome = []) {
    const skipped = chrome.join(",");
    const hasEmoji = (el) => [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && EMOJI.test(n.nodeValue));
    if (hasEmoji(block)) return false;
    for (const el of block.querySelectorAll("*")) {
        if (!el.getClientRects().length || (skipped && el.closest(skipped))) continue;
        if (el.matches(PAINTED) || hasEmoji(el)) return false;
        if (!el.matches(PROSE_ROOT)) {
            const cs = getComputedStyle(el);
            if (backgroundAlpha(cs) > 0 || cs.boxShadow !== "none") return false;
        }
        for (const pseudo of ["::before", "::after"]) {
            const cs = getComputedStyle(el, pseudo);
            if (cs.content === "none" || cs.content === "normal") continue;
            if (backgroundAlpha(cs) > 0 || cs.boxShadow !== "none" || cs.content.includes("url(") || EMOJI.test(cs.content)) return false;
        }
    }
    return true;
}

/**
 * Mark elements that bring their own solid background, so a template leaves the text on them alone.
 * The css resets the inherited template color at each panel's edge.
 */
export function markPanels(root) {
    const marked = [];
    let css = "";
    for (const el of root.querySelectorAll("*")) {
        if (el.namespaceURI === SVG_NS || el.matches(PROSE_ROOT)) continue;
        const cs = getComputedStyle(el);
        if (backgroundAlpha(cs) < PANEL_ALPHA) continue;
        marked.push(el);
        el.dataset.mssPanel = String(marked.length);
        const textFill = cs.webkitTextFillColor;
        css += `[data-mss-panel="${marked.length}"] {
            color: ${cs.color} !important;
            -webkit-text-fill-color: ${!textFill || textFill === cs.color ? "currentcolor" : textFill} !important;
            text-shadow: ${cs.textShadow} !important;
        }`;
    }
    return { css, restore() { for (const el of marked) delete el.dataset.mssPanel; } };
}

/**
 * Parse a #rrggbb hex string into [r, g, b].
 */
function hexToRgb(hex) {
    const clean = String(hex || "").replace("#", "");
    if (clean.length !== 6) return [220, 226, 240];
    return [
        parseInt(clean.slice(0, 2), 16),
        parseInt(clean.slice(2, 4), 16),
        parseInt(clean.slice(4, 6), 16),
    ];
}

/**
 * Prepare a single chroma-encoded clone where narrative prose is pure blue (#0000ff) and
 * quoted dialogue (<q>, plain “...”/「...」, blockquote) is pure red (#ff0000), allowing
 * recolorChromaLayer() to switch between ALL 6 dark & light templates in ~6ms on Canvas 2D
 * with zero snapdom re-captures and bit-exact anti-aliasing.
 */
export function applyChromaTemplateMask(root) {
    if (!root) return;
    tagPlainDialogue(root);
    const doc = root.ownerDocument || document;
    const style = doc.createElement("style");
    style.textContent = `
        :where(*, *::before, *::after) {
            color: #0000ff !important;
            -webkit-text-fill-color: #0000ff !important;
            text-shadow: none !important;
            border-color: #0000ff !important;
        }
        q, q *, [data-mss-quote="1"], [data-mss-quote="1"] *, blockquote, blockquote * {
            color: #ff0000 !important;
            -webkit-text-fill-color: #ff0000 !important;
            border-color: #ff0000 !important;
        }
    `;
    root.prepend(style);
    root.style.setProperty("background", "transparent", "important");
    root.style.setProperty("background-color", "transparent", "important");
    root.style.setProperty("box-shadow", "none", "important");
    for (const el of root.querySelectorAll(".mes_text, [data-mss-text]")) {
        el.style.setProperty("background", "transparent", "important");
        el.style.setProperty("background-color", "transparent", "important");
    }
}

/**
 * Recolor a chroma-encoded transparent text canvas (blue = narration, red = dialogue) into any
 * template's exact two-tone prose/dialogue palette in ~5-10ms while preserving exact alpha.
 */
export function recolorChromaLayer(raw, template) {
    const canvas = document.createElement("canvas");
    canvas.width = raw.width;
    canvas.height = raw.height;
    const g = canvas.getContext("2d", { willReadFrequently: true });
    g.drawImage(raw, 0, 0);
    const img = g.getImageData(0, 0, canvas.width, canvas.height);
    const d = img.data;
    const [tr, tg, tb] = hexToRgb(template.textColor);
    const [qr, qg, qb] = hexToRgb(template.quoteColor);
    const dr = qr - tr;
    const dg = qg - tg;
    const db = qb - tb;
    for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] === 0) continue;
        const r = d[i];
        const b = d[i + 2];
        const sum = r + b;
        if (sum === 0) {
            d[i] = tr;
            d[i + 1] = tg;
            d[i + 2] = tb;
        } else if (r === 0) {
            d[i] = tr;
            d[i + 1] = tg;
            d[i + 2] = tb;
        } else if (b === 0) {
            d[i] = qr;
            d[i + 1] = qg;
            d[i + 2] = qb;
        } else {
            const wq = r / sum;
            d[i] = (tr + dr * wq + 0.5) | 0;
            d[i + 1] = (tg + dg * wq + 0.5) | 0;
            d[i + 2] = (tb + db * wq + 0.5) | 0;
        }
    }
    g.putImageData(img, 0, 0);
    return canvas;
}

/**
 * Remap prose and dialogue colors cleanly inside a snapdom clone when rendering on a
 * built-in paper template (used when isPlainProse() is false). Panels marked by markPanels()
 * keep their own colors; pass its css as panelCss.
 */
export function applyTemplateTheme(root, template, panelCss = "") {
    if (!root || !template) return;
    tagPlainDialogue(root);
    const doc = root.ownerDocument || document;
    const style = doc.createElement("style");
    style.textContent = `
        :where(*:not([data-mss-panel], [data-mss-panel] *)) {
            color: ${template.textColor} !important;
            -webkit-text-fill-color: ${template.textColor} !important;
            text-shadow: ${template.textShadow} !important;
        }
        :is(q, q *, [data-mss-quote="1"], [data-mss-quote="1"] *, blockquote, blockquote *):not([data-mss-panel], [data-mss-panel] *) {
            color: ${template.quoteColor} !important;
            -webkit-text-fill-color: ${template.quoteColor} !important;
        }
        ${panelCss}
    `;
    root.prepend(style);
    root.style.setProperty("background", "transparent", "important");
    root.style.setProperty("background-color", "transparent", "important");
    root.style.setProperty("box-shadow", "none", "important");
    for (const el of root.querySelectorAll(".mes_text, [data-mss-text]")) {
        el.style.setProperty("background", "transparent", "important");
        el.style.setProperty("background-color", "transparent", "important");
    }
}
