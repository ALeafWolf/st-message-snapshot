// 单楼存图：截的是渲染完的 .mes_block，regex、卡脚本插的面板、酒馆助手 iframe、折叠块开合都按屏幕上的样子进图。
import { snapdom } from "./lib/snapdom.mjs";
import { collectObstacles, planSlices, TEXT_INSET } from "./slices.js";
import { chooseFragments, renderFragments, wholeChoice } from "./fragments.js";
import { mountReadingCamera } from "./reading.js";

const MODULE = "messageSnapshot";
const DEFAULTS = { format: "jpeg", scale: 2, quality: 90, background: "theme" };
const FORMATS = {
    jpeg: { label: "JPEG", mime: "image/jpeg", ext: "jpg", lossy: true, alpha: false },
    webp: { label: "WebP", mime: "image/webp", ext: "webp", lossy: true, alpha: true },
    png: { label: "PNG", mime: "image/png", ext: "png", lossy: false, alpha: true },
};
const SCALES = [1, 1.5, 2, 3];
const PAD = 16;
const WIDTH_KEY = "messageSnapshot.layoutWidth";
const PHONE_WIDTH = 420;
const PAGE_RATIO = 2.5; // 阅读长度随排版宽度变化，与清晰度无关

// 楼层上的界面零件，不算内容。其余凡是屏幕上看得见的都截。
const CHROME = [
    ".ch_name", ".mes_buttons", ".mes_edit_buttons", ".mes_timer", ".tokenCounterDisplay", ".mesIDDisplay",
    ".swipe_left", ".swipe_right", ".swipes-counter", ".mes_bias", ".mes_reasoning_actions",
];

// 单张画布上限：iOS / Safari 约 1677 万像素（超了 toBlob 静默给空图），桌面浏览器单边 32767。
// 安卓 WebView 的上限随机型变、查不到，先按下面的数试，画出来发现底部是空的就对半降（见 sideCap）。
// 一张放不下的长楼按行缝切成几张；找不到安全切点（比上限还高的整块）时才降清晰度。
const SAFARI = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent)
    || /iP(hone|ad|od)/.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const ANDROID = /android/i.test(navigator.userAgent);
const MAX_AREA = SAFARI ? 16_000_000 : ANDROID ? 32_000_000 : 120_000_000;
const MAX_SIDE = SAFARI || ANDROID ? 16_000 : 32_000;
const MIN_SIDE = 2_000;
const CAP_KEY = "messageSnapshot.sideCap";
// 屏幕像素密度也算进倍率（手机上 1 个 CSS 像素是 2–3 个屏幕像素），但不超过这个数：再高只是文件变大。
const MAX_DENSITY = 3;
// 原图总像素不超过这个数才留在内存里（换格式、质量、底色时不用重画）；再大就每次重画，省内存。
const KEEP_PIXELS = 40_000_000;

// 界面文字独立于酒馆字典，避免同名条目被酒馆已有的译法覆盖。
const STRINGS = {
    en: {
        saveAsImage: "Save as image",
        format: "Format",
        scale: "Scale",
        layoutWidth: "Layout width",
        phone: "Phone",
        original: "Original",
        reflow: "Text reflows. Panels may look different.",
        quality: "Quality",
        background: "Background",
        bgTheme: "Theme",
        bgWallpaper: "Wallpaper",
        bgTransparent: "Transparent",
        bgTransparentAlphaOnly: "Transparent (PNG / WebP only)",
        generating: "Generating…",
        failed: "Failed to generate",
        save: "Save image",
        close: "Close",
        preview: "Preview",
        proof: "Export proof",
        options: "Options",
        collapse: "Collapse",
        autoSplit: "Auto split",
        readingMode: "Select in chat",
        readingHelp: "Tap the message text to show checkboxes; tap again to hide.",
        hideDock: "Hide bottom quick bar",
        hideDockHelp: "When hidden, open this page from the camera button inside the menu next to the edit icon.",
        zip: "Save ZIP",
        saveAll: "Save all",
        pickSave: "Save selected",
        pickTitle: "Select images to save",
        pickCount: "{count} / {total} selected",
        selectAll: "Select all",
        clear: "Clear",
        back: "Back",
        saveOrder: "Save order: {numbers}",
        orderSeparator: ", ",
        pickEmpty: "Select at least one image",
        saveSelected: "Save in order ({count})",
        saving: "Saving {current} / {total}…",
        autoSplitOff: "Auto split off",
        imageNumber: "Image {number}",
        scaleClamped: "Image exceeds the browser's canvas limit; scale lowered to {scale}×",
        pieces: "{count} images",
        widthPx: "{width}px wide",
        total: "{size} total",
        split: "Numbered in reading order",
        unsafe: "No safe break found. Select fewer paragraphs or omit the oversized panel.",
        capLowered: "This browser cut off tall images; each image is now limited to {px}px",
        maybeCut: "The bottom of an image may be incomplete",
        noWallpaper: "No usable wallpaper found; using the theme background",
        wallpaperLoadFailed: "Failed to load the wallpaper",
        noEncoder: "This browser can't export {format}; using {fallback}",
        canvasTooBig: "The image is too large for the browser to generate",
        noteSeparator: "; ",
    },
    "zh-cn": {
        saveAsImage: "存为图片",
        format: "格式",
        scale: "清晰度",
        layoutWidth: "排版宽度",
        phone: "手机",
        original: "原宽",
        reflow: "已按新宽度排版，复杂面板可能与原楼不同。",
        quality: "质量",
        background: "底色",
        bgTheme: "主题",
        bgWallpaper: "壁纸",
        bgTransparent: "透明",
        bgTransparentAlphaOnly: "透明（仅 PNG / WebP）",
        generating: "生成中…",
        failed: "生成失败",
        save: "保存图片",
        close: "关闭",
        preview: "预览",
        proof: "导出校样",
        options: "功能和参数",
        collapse: "收起",
        autoSplit: "自动分图",
        readingMode: "边读边选",
        readingHelp: "单击正文部分，左侧出现勾选框，再次单击隐藏",
        hideDock: "隐藏下方菜单便捷按钮",
        hideDockHelp: "关闭后可在小铅笔左侧按钮中点击相机按钮唤出页面",
        zip: "打包 ZIP",
        saveAll: "全部保存",
        pickSave: "逐张存",
        pickTitle: "选择要保存的图片",
        pickCount: "已选 {count} / {total} 张",
        selectAll: "全选",
        clear: "清空",
        back: "返回",
        saveOrder: "保存顺序：{numbers}",
        orderSeparator: "、",
        pickEmpty: "请至少选择 1 张图片",
        saveSelected: "按序保存（{count} 张）",
        saving: "保存中 {current} / {total}…",
        autoSplitOff: "自动分图已关闭",
        imageNumber: "第 {number} 张",
        scaleClamped: "长图超过浏览器画布上限，清晰度已降到 {scale}×",
        pieces: "共 {count} 张",
        widthPx: "宽 {width}px",
        total: "合计 {size}",
        split: "按阅读顺序编号",
        unsafe: "找不到安全的分图位置，请减少选段或单独截取超长面板。",
        capLowered: "这个浏览器画不全太高的图，每张已限制在 {px}px 以内",
        maybeCut: "图片底部可能没画全",
        noWallpaper: "没找到能用的壁纸，已改用主题底色",
        wallpaperLoadFailed: "壁纸加载失败",
        noEncoder: "这个浏览器导不出 {format}，已改用 {fallback}",
        canvasTooBig: "画布太大，浏览器没能生成图片",
        noteSeparator: "；",
    },
    "zh-tw": {
        saveAsImage: "存為圖片",
        format: "格式",
        scale: "清晰度",
        layoutWidth: "排版寬度",
        phone: "手機",
        original: "原寬",
        reflow: "已按新寬度排版，複雜面板可能與原樓不同。",
        quality: "品質",
        background: "底色",
        bgTheme: "主題",
        bgWallpaper: "桌布",
        bgTransparent: "透明",
        bgTransparentAlphaOnly: "透明（僅 PNG / WebP）",
        generating: "產生中…",
        failed: "產生失敗",
        save: "儲存圖片",
        close: "關閉",
        preview: "預覽",
        proof: "匯出校樣",
        options: "功能與參數",
        collapse: "收起",
        autoSplit: "自動分圖",
        readingMode: "邊讀邊選",
        readingHelp: "單擊正文部分，左側出現勾選框，再次單擊隱藏",
        hideDock: "隱藏下方選單便捷按鈕",
        hideDockHelp: "關閉後可在小鉛筆左側按鈕中點擊相機按鈕喚出頁面",
        zip: "打包 ZIP",
        saveAll: "全部儲存",
        pickSave: "逐張存",
        pickTitle: "選擇要儲存的圖片",
        pickCount: "已選 {count} / {total} 張",
        selectAll: "全選",
        clear: "清空",
        back: "返回",
        saveOrder: "儲存順序：{numbers}",
        orderSeparator: "、",
        pickEmpty: "請至少選擇 1 張圖片",
        saveSelected: "依序儲存（{count} 張）",
        saving: "儲存中 {current} / {total}…",
        autoSplitOff: "自動分圖已關閉",
        imageNumber: "第 {number} 張",
        scaleClamped: "長圖超過瀏覽器畫布上限，清晰度已降到 {scale}×",
        pieces: "共 {count} 張",
        widthPx: "寬 {width}px",
        total: "合計 {size}",
        split: "依閱讀順序編號",
        unsafe: "找不到安全的分圖位置，請減少選段或單獨擷取超長面板。",
        capLowered: "這個瀏覽器畫不全太高的圖，每張已限制在 {px}px 以內",
        maybeCut: "圖片底部可能沒畫全",
        noWallpaper: "找不到可用的桌布，已改用主題底色",
        wallpaperLoadFailed: "桌布載入失敗",
        noEncoder: "這個瀏覽器匯不出 {format}，已改用 {fallback}",
        canvasTooBig: "畫布太大，瀏覽器沒能產生圖片",
        noteSeparator: "；",
    },
};

/** 酒馆界面语言 → 字典。繁体：zh-tw / zh-hk / zh-hant；其余中文走简体；别的语言都用英文。 */
function pickStrings() {
    const locale = String(SillyTavern.getContext().getCurrentLocale?.() || navigator.language || "en").toLowerCase();
    if (!locale.startsWith("zh")) return STRINGS.en;
    return /tw|hk|mo|hant/.test(locale) ? STRINGS["zh-tw"] : STRINGS["zh-cn"];
}
const LANG = pickStrings();
const locale = LANG === STRINGS.en ? "en" : LANG === STRINGS["zh-tw"] ? "tw" : "cn";

/** 取文字并填 {占位}。 */
const tr = (key, vars = {}) => (LANG[key] ?? STRINGS.en[key]).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

// 酒馆把 <q> 的默认引号去掉了（::before/::after 的 content 是 ""），snapdom 不复制空 content，
// 克隆里浏览器默认的 open-quote 又冒出来 →「“"If …"”」。在克隆里压回去。
const quoteFix = {
    name: "st-q-quotes",
    afterClone(context) {
        const style = document.createElement("style");
        style.textContent = "q::before,q::after{content:none!important}";
        context.clone.prepend(style);
    },
};

// 从 Inkscape 等编辑器导出的内联 SVG 常带 <sodipodi:namedview>、inkscape:label="…" 这类带前缀的元数据。
// HTML 解析器把前缀当成名字的一部分，不报错；snapdom 把克隆序列化成 SVG（XML）后前缀没有声明，
// Firefox 整张图解码失败（Invalid encoded image data）。这些只是编辑器信息、不参与渲染，在克隆里删掉。
const XML_OK = new Set(["http://www.w3.org/2000/svg", "http://www.w3.org/1999/xhtml", "http://www.w3.org/1998/Math/MathML"]);
const unboundPrefixFix = {
    name: "st-unbound-xml-prefix",
    afterClone(context) {
        const root = context.clone;
        if (!root?.querySelectorAll) return;
        for (const el of [...root.querySelectorAll("*")]) {
            if (!root.contains(el)) continue; // 祖先已被删
            if (el.localName.includes(":") && XML_OK.has(el.namespaceURI)) { el.remove(); continue; }
            for (const a of [...el.attributes]) {
                if (!a.namespaceURI && a.name.includes(":")) el.removeAttribute(a.name);
            }
        }
    },
};

const PLUGINS = [quoteFix, unboundPrefixFix];

/** 选段重排时单独截一个媒体元素（图片、SVG、表格、iframe），补丁和整楼截取一样。 */
const snapMedia = (el, k) => snapdom(el, { scale: k, dpr: 1, embedFonts: true, plugins: PLUGINS });

const ctx = () => SillyTavern.getContext();

function settings() {
    const all = ctx().extensionSettings;
    const saved = all[MODULE];
    all[MODULE] = Object.fromEntries(Object.entries(DEFAULTS).map(([key, value]) => [key, saved?.[key] ?? value]));
    return all[MODULE];
}

function saveSettings(patch) {
    Object.assign(settings(), patch);
    ctx().saveSettingsDebounced();
}

/** 单张图的边长上限。画出来发现被截断过的浏览器会记住一个更小的数。 */
function sideCap() {
    let learned = 0;
    try { learned = Number(localStorage.getItem(CAP_KEY)) || 0; } catch { /* 存储不可用 */ }
    return learned >= MIN_SIDE ? Math.min(learned, MAX_SIDE) : MAX_SIDE;
}

function lowerSideCap(px) {
    try { localStorage.setItem(CAP_KEY, String(px)); } catch { /* 存储不可用 */ }
}

/** 所选清晰度在这块屏幕上想要的倍率：× 屏幕像素密度，封顶 MAX_DENSITY（所选更高就按所选）。 */
function wantedDensity(wanted) {
    return Math.min(wanted * (window.devicePixelRatio || 1), Math.max(wanted, MAX_DENSITY));
}

/** 图上每个 CSS 像素实际占几个像素：想要的倍率，但不让宽度超限。 */
function density(width, wanted) {
    const k = wantedDensity(wanted);
    const limit = sideCap() / (width + PAD * 2);
    return k <= limit ? k : Math.floor(limit * 10) / 10;
}

/** 一张图最多放多高的正文（CSS 像素），边距另算。 */
function sliceHeight(width, k) {
    const px = Math.min(sideCap(), MAX_AREA / ((width + PAD * 2) * k));
    return Math.max(200, Math.floor(px / k) - PAD * 2);
}

const isClear = (color) => !color || color === "transparent" || color === "rgba(0, 0, 0, 0)";

/** 楼层祖先的底色，从外到内。body 的底色在壁纸下面（画布传播），壁纸模式要单独垫。 */
function ancestorFills(block, includeBody) {
    const layers = [];
    for (let el = block.parentElement; el && el !== document.documentElement; el = el.parentElement) {
        if (el === document.body && !includeBody) break;
        const bg = getComputedStyle(el).backgroundColor;
        if (!isClear(bg)) layers.unshift(bg);
    }
    return layers;
}

/** 主题底色：不画壁纸，用主题遮罩色兜底。 */
function themeLayers(block) {
    const tint = getComputedStyle(document.body).getPropertyValue("--SmartThemeBlurTintColor").trim();
    return ["#000", ...(tint ? [tint] : []), ...ancestorFills(block, true)];
}

function fill(g, layers) {
    for (const color of layers) {
        g.fillStyle = color;
        g.fillRect(0, 0, g.canvas.width, g.canvas.height);
    }
}

/** 屏幕上的壁纸：聊天专属背景 #bg_custom 优先，其次 #bg1；图片或视频当前帧。 */
function wallpaperSource() {
    for (const el of document.querySelectorAll("#bg_custom, #bg1")) {
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) continue;
        const video = el.querySelector("video");
        if (video?.videoWidth) return { cs, media: video };
        const m = /url\("?(.+?)"?\)/.exec(cs.backgroundImage);
        if (m) return { cs, url: m[1] };
    }
    return null;
}

const wallpaperCache = new Map(); // url → 已解码的 Image
function loadImage(url) {
    if (!wallpaperCache.has(url)) {
        wallpaperCache.set(url, new Promise((ok, bad) => {
            const img = new Image();
            img.onload = () => ok(img);
            img.onerror = () => { wallpaperCache.delete(url); bad(new Error(tr("wallpaperLoadFailed"))); };
            img.src = url;
        }));
    }
    return wallpaperCache.get(url);
}

/** background-position 的一个分量 → 0..1；px 之类没法按长图换算的取居中。 */
const positionFraction = (v) => (v?.endsWith("%") ? parseFloat(v) / 100 : 0.5);

/** 按 background-size / position 把壁纸铺满整张图，带上壁纸元素自己的 filter（酒馆默认 blur）。 */
async function drawWallpaper(g, scale) {
    const src = wallpaperSource();
    if (!src) return false;
    const media = src.media || await loadImage(src.url);
    const iw = media.videoWidth || media.naturalWidth;
    const ih = media.videoHeight || media.naturalHeight;
    if (!iw || !ih) return false;
    const filter = src.cs.filter === "none" ? "none" : src.cs.filter.replace(/(-?[\d.]+)px/g, (_, n) => `${n * scale}px`);
    // 模糊会把画布外的透明吸进来，边上发暗；四周多铺出两倍半径。
    const over = 2 * Math.max(0, ...[...filter.matchAll(/blur\(([\d.]+)px\)/g)].map((m) => Number(m[1])));
    const w = g.canvas.width + over * 2;
    const h = g.canvas.height + over * 2;
    const k = src.cs.backgroundSize === "contain" ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih);
    const [px, py] = src.cs.backgroundPosition.split(" ");
    g.save();
    g.filter = filter; // Safari 旧版不认 ctx.filter，退化成不模糊
    g.drawImage(media, (w - iw * k) * positionFraction(px) - over, (h - ih * k) * positionFraction(py ?? px) - over, iw * k, ih * k);
    g.restore();
    return true;
}

/** 截图期间把界面零件在页面上也藏起来：量行缝要和克隆里的排版一致（克隆里它们被删掉了）。 */
function hideChrome(block) {
    const saved = [...block.querySelectorAll(CHROME.join(","))].map((el) => {
        const entry = [el, el.style.getPropertyValue("display"), el.style.getPropertyPriority("display")];
        el.style.setProperty("display", "none", "important");
        return entry;
    });
    return () => {
        for (const [el, value, priority] of saved) {
            if (value) el.style.setProperty("display", value, priority);
            else el.style.removeProperty("display");
        }
    };
}

/** snapdom 写进 SVG 的 viewBox（CSS 像素）：可截区域以它为准。读不出来给空数组。 */
function viewBox(dataUrl) {
    try {
        // <svg …> 在最前面，全是 ASCII；只解开头一小段，免得切在多字节字符中间。
        const head = decodeURIComponent(dataUrl.slice(0, 600).replace(/%[0-9A-Fa-f]?$/, ""));
        const tag = head.match(/<svg\b[^>]*>/i)?.[0] || "";
        return (/\bviewBox="([^"]+)"/i.exec(tag)?.[1] || "").trim().split(/[\s,]+/).map(Number);
    } catch {
        return [];
    }
}

/** 克隆一次：之后每一张都从这份克隆里按区域取，不重新克隆。 */
async function capture(block, k) {
    await document.fonts?.ready;
    const restore = hideChrome(block);
    try {
        // 两份行位置：整行框（首选，切口碰不到字）和上下各让 15% 的（后备，紧行距的中文长段也找得到缝）。
        const obstacles = collectObstacles(block);
        const loose = collectObstacles(block, TEXT_INSET);
        const shot = await snapdom(block, {
            scale: k, dpr: 1, embedFonts: true, exclude: CHROME, excludeMode: "remove", plugins: PLUGINS,
        });
        const box = viewBox(shot.url);
        const view = box.length === 4 && box.every(Number.isFinite)
            ? { x: box[0], y: box[1], width: box[2], height: box[3] }
            : { x: 0, y: 0, width: block.offsetWidth, height: block.offsetHeight };
        // snapdom may extend the viewBox above the element to include overflow.
        for (const span of [...obstacles, ...loose]) {
            span.top -= view.y;
            span.bottom -= view.y;
        }
        return { shot, view, obstacles, loose, kept: new Map(), slicedFor: "" };
    } finally {
        restore();
    }
}

/** 取第 i 张的原图（透明底）。 */
async function sliceCanvas(cap, slices, i) {
    if (cap.kept.has(i)) return cap.kept.get(i);
    if (slices.length === 1) return cap.shot.toCanvas();
    const { top, bottom } = slices[i];
    return cap.shot.toCanvas({ crop: { x: cap.view.x, y: cap.view.y + top, width: cap.view.width, height: bottom - top } });
}

/**
 * 浏览器画不动太高的图时不报错，只是底部留空。这里拿量好的行位置去对：
 * 这张图靠下的几行字所在的位置如果全是透明的，就是没画全。楼层自己有底色时判不出来，按画全了算。
 */
function looksTruncated(canvas, slice, obstacles, k) {
    const floor = slice.top + (slice.bottom - slice.top) * 0.6;
    const lines = obstacles.filter((o) => o.top >= floor && o.bottom <= slice.bottom).slice(-5);
    if (!lines.length) return false;
    const g = canvas.getContext("2d", { willReadFrequently: true });
    for (const line of lines) {
        const y = Math.floor((line.top - slice.top) * k);
        const h = Math.min(canvas.height - y, Math.max(1, Math.ceil((line.bottom - line.top) * k)));
        if (h < 1) continue;
        const data = g.getImageData(0, y, canvas.width, h).data;
        for (let i = 3; i < data.length; i += 4) if (data[i] > 8) return false;
    }
    return true;
}

async function compose(raw, block, scale, background) {
    const pad = Math.round(PAD * scale);
    const canvas = document.createElement("canvas");
    canvas.width = raw.width + pad * 2;
    canvas.height = raw.height + pad * 2;
    const g = canvas.getContext("2d");
    let note = "";
    if (background === "wallpaper") {
        fill(g, ["#000", getComputedStyle(document.body).backgroundColor]);
        const drawn = await drawWallpaper(g, scale).catch((err) => {
            console.warn("[message-snapshot]", err);
            return false;
        });
        if (drawn) {
            fill(g, ancestorFills(block, false));
        } else {
            note = tr("noWallpaper");
            fill(g, themeLayers(block));
        }
    } else if (background === "theme") {
        fill(g, themeLayers(block));
    }
    g.drawImage(raw, pad, pad);
    return { canvas, note };
}

const toBlob = (canvas, mime, quality) => new Promise((ok) => canvas.toBlob(ok, mime, quality));

/** 浏览器不会编码的格式（Safari 的 WebP）toBlob 会悄悄给 PNG，这里认出来换掉。 */
async function encode(canvas, format, quality) {
    const f = FORMATS[format];
    const blob = await toBlob(canvas, f.mime, f.lossy ? quality / 100 : undefined);
    if (blob && blob.type === f.mime) return { blob, format, note: "" };
    const fallback = f.alpha ? "png" : "jpeg";
    const again = await toBlob(canvas, FORMATS[fallback].mime, quality / 100);
    if (!again) throw new Error(tr("canvasTooBig"));
    return { blob: again, format: fallback, note: tr("noEncoder", { format: f.label, fallback: FORMATS[fallback].label }) };
}

/** 「角色名 #楼号.jpg」；分张时加补零的序号（-01、-02…），按文件名排序就是阅读顺序，散落在下载目录里也认得出是哪一楼。 */
function fileName(mes, ext, part = 0, count = 1) {
    const id = mes.getAttribute("mesid");
    const name = ctx().chat?.[id]?.name || ctx().name2 || "message";
    const suffix = count > 1 ? `-${String(part).padStart(Math.max(2, String(count).length), "0")}` : "";
    return `${name} #${id}${suffix}.${ext}`.replace(/[\\/:*?"<>|]/g, "_");
}

function download(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

/** JPEG 没有透明通道，选了透明也只能用主题底色；设置里仍记着透明，切回 PNG / WebP 时恢复。 */
const effectiveBackground = (s) => (s.background === "transparent" && !FORMATS[s.format].alpha ? "theme" : s.background);

const kb = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`);

function segments(key, pairs) {
    return `<div class="mss-field">
        <span id="mss-label-${key}">${tr(key)}</span>
        <div class="mss-segments" role="group" aria-labelledby="mss-label-${key}">
            ${pairs.map(([value, label]) =>
                `<button type="button" data-option="${key}" value="${value}">${label}</button>`).join("")}
        </div>
    </div>`;
}

function switchRow(name, label, description = "") {
    return `<label class="mss-switch-row"><span>${tr(label)}</span>
        <input type="checkbox" role="switch" class="${name}" ${description}></label>`;
}

function dialogHtml(choice) {
    const backgrounds = [["theme", tr("bgTheme")], ["wallpaper", tr("bgWallpaper")], ["transparent", tr("bgTransparent")]];
    const close = `<button type="button" class="mss-close mss-round" aria-label="${tr("close")}">×</button>`;
    return `
<div class="mss-dialog" role="dialog" aria-modal="true" aria-label="${tr("saveAsImage")}">
  <section class="mss-stage" aria-label="${tr("preview")}">
    <span class="mss-preview-label">${tr("preview")}</span>
    <span class="mss-size" role="status">${tr("generating")}</span>
    <button type="button" class="mss-back"><span aria-hidden="true">←</span> ${choice.back}</button>
    ${close}
    <div class="mss-preview" tabindex="0" aria-label="${tr("preview")}"></div>
    <span class="mss-note" hidden></span>
  </section>
  <button type="button" class="mss-sheet-scrim" aria-label="${tr("collapse")}" tabindex="-1" hidden></button>
  <section class="mss-panel" id="mss-export-panel" aria-label="${tr("proof")}">
    <header class="mss-panel-head">
      <h2 class="mss-proof-title">${tr("proof")}</h2>${close}
      <h2 class="mss-options-title">${tr("options")}</h2>
      <button type="button" class="mss-collapse">${tr("collapse")}</button>
    </header>
    <div class="mss-controls">
      ${segments("format", Object.entries(FORMATS).map(([key, format]) => [key, format.label]))}
      ${segments("scale", SCALES.map(n => [n, `${n}×`]))}
      ${segments("background", backgrounds)}
      <div class="mss-field mss-quality">
        <label for="mss-quality-slider">${tr("quality")} <output for="mss-quality-slider"></output></label>
        <input type="range" id="mss-quality-slider" min="50" max="100" step="5">
      </div>
      <div class="mss-field mss-width">
        <label for="mss-width-slider">${tr("layoutWidth")} <output for="mss-width-slider"></output></label>
        <input type="range" id="mss-width-slider" step="1">
        <div class="mss-width-pills">
          <button type="button" data-width="phone">${tr("phone")}</button>
          <button type="button" data-width="original">${tr("original")}</button>
        </div>
      </div>
      <div class="mss-switches">
        ${switchRow("mss-auto-split", "autoSplit")}
        <div class="mss-reading-options">
          ${switchRow("mss-reading-toggle", "readingMode", 'aria-describedby="mss-reading-help"')}
          <p id="mss-reading-help" class="mss-reading-help">${tr("readingHelp")}</p>
          ${switchRow("mss-hide-dock", "hideDock", 'aria-describedby="mss-hide-dock-help"')}
          <p id="mss-hide-dock-help" class="mss-reading-help">${tr("hideDockHelp")}</p>
        </div>
      </div>
    </div>
  </section>
  <footer class="mss-export-footer">
    <div class="mss-summary-row">
      <span class="mss-summary"></span>
      <button type="button" class="mss-options" aria-controls="mss-export-panel" aria-expanded="false">${tr("options")}</button>
    </div>
    <div class="mss-actions">
      <button type="button" class="mss-save mss-primary" disabled>${tr("save")}</button>
      <button type="button" class="mss-open-pick-save" hidden>${tr("pickSave")}</button>
      <button type="button" class="mss-zip" hidden>${tr("zip")}</button>
    </div>
  </footer>
</div>`;
}

/**
 * @param previous 从预览回到选段时带回上次的选择
 * @param inline 边读边选：已勾好的段落，跳过选段窗口
 * @param pick 由便捷条或预览显式进入选段窗口
 */
async function openSnapshot(mes, previous = null, inline = null, pick = false) {
    const block = mes?.querySelector(".mes_block");
    if (!block || document.querySelector(".mss-overlay")) return;
    const selection = inline?.choice
        ?? (pick ? await chooseFragments(block, CHROME, locale, previous) : wholeChoice(block, CHROME, locale));
    if (!selection || !block.isConnected) return;
    const choice = selection.returnToPreview ? previous ?? wholeChoice(block, CHROME, locale) : selection;

    const overlay = document.createElement("div");
    overlay.className = "mss-overlay";
    const priorFocus = document.activeElement;
    overlay.innerHTML = dialogHtml(choice);
    document.body.append(overlay);
    const $ = (sel) => overlay.querySelector(sel);
    const stage = $(".mss-stage");
    const panel = $(".mss-panel");
    const footer = $(".mss-export-footer");
    const dialog = $(".mss-dialog");
    const preview = $(".mss-preview");
    const narrow = matchMedia("(max-width: 768px)");
    const autoSplit = $(".mss-auto-split");
    autoSplit.checked = previous?.autoSplit ?? true;
    autoSplit.onchange = () => {
        showSummary();
        queueRender(0);
    };
    const readingToggle = $(".mss-reading-toggle");
    $(".mss-reading-options").hidden = !reading;
    readingToggle.checked = reading?.enabled ?? false;
    readingToggle.onchange = () => reading?.toggle(readingToggle.checked);
    const hideDock = $(".mss-hide-dock");
    hideDock.checked = reading?.dockHidden ?? false;
    hideDock.onchange = () => reading?.hideDock(hideDock.checked);

    const captures = new Map(); // 仅缓存当前宽度的克隆，避免拖动滑杆时积累画布
    const slider = $("#mss-width-slider");
    const widthBar = $(".mss-width");
    const phone = $('[data-width="phone"]');
    const original = $('[data-width="original"]');
    widthBar.hidden = !choice.rows.length;
    const natural = block.offsetWidth + PAD * 2;
    slider.min = Math.min(320, natural);
    slider.max = Math.max(720, natural);
    let layout = 0; // 0 跟随楼层，其他值为包含外边距的 CSS 宽度
    let cachedWidth;
    try {
        const saved = Number(localStorage.getItem(WIDTH_KEY));
        // 整楼截图总从原宽开始（所见即所得）；记住的宽度只给选段用，免得点过一次「手机阅读」后整楼都被悄悄重排。
        if (choice.parts && !widthBar.hidden && Number.isInteger(saved) && saved >= 320 && saved <= Number(slider.max)) layout = saved;
    } catch { /* 存储不可用时仅在当前窗口生效 */ }
    if (selection.returnToPreview && previous) layout = previous.layout;
    function showWidth() {
        slider.value = layout || natural;
        $(".mss-width output").value = slider.value + " px";
        showRangeFill(slider);
        phone.setAttribute("aria-pressed", String(layout === PHONE_WIDTH));
        original.setAttribute("aria-pressed", String(!layout));
    }
    function setWidth(value) {
        if (layout === value) return;
        layout = value;
        showWidth();
        showSummary();
        try {
            if (layout) localStorage.setItem(WIDTH_KEY, String(layout));
            else localStorage.removeItem(WIDTH_KEY);
        } catch { /* 保留本次选择 */ }
        queueRender(180);
    }
    showWidth();
    slider.oninput = () => setWidth(slider.valueAsNumber === natural ? 0 : slider.valueAsNumber);
    phone.onclick = () => setWidth(PHONE_WIDTH);
    original.onclick = () => setWidth(0);
    const quality = $("#mss-quality-slider");
    const saveButton = $(".mss-save");
    const zipButton = $(".mss-zip");
    const openPickerButton = $(".mss-open-pick-save");
    const optionsButton = $(".mss-options");
    const scrim = $(".mss-sheet-scrim");
    let results = [];
    let busy = false;
    let pending = false;
    let generated = false;
    let saving = false;
    let sheetOpen = false;
    let picker = null;
    let renderTimer = 0;

    function showRangeFill(input) {
        const span = Number(input.max) - Number(input.min);
        const fill = span > 0 ? (input.valueAsNumber - Number(input.min)) / span : 0;
        input.style.setProperty("--mss-fill", `${Math.max(0, Math.min(1, fill)) * 100}%`);
    }

    function showSummary(s = settings()) {
        $(".mss-summary").textContent = [
            FORMATS[s.format].label, `${s.scale}×`, `${layout || natural}px`,
            tr(autoSplit.checked ? "autoSplit" : "autoSplitOff"),
        ].join(" · ");
    }

    const syncControls = () => {
        const s = settings();
        $(".mss-quality").hidden = !FORMATS[s.format].lossy;
        quality.value = s.quality;
        $(".mss-quality output").value = s.quality;
        showRangeFill(quality);
        const current = { ...s, background: effectiveBackground(s) };
        for (const button of panel.querySelectorAll("[data-option]")) {
            button.setAttribute("aria-pressed", String(button.value === String(current[button.dataset.option])));
        }
        const transparent = $('[data-option="background"][value="transparent"]');
        transparent.disabled = !FORMATS[s.format].alpha;
        transparent.title = tr(transparent.disabled ? "bgTransparentAlphaOnly" : "bgTransparent");
        showSummary(s);
    };

    const release = (list) => { for (const r of list) URL.revokeObjectURL(r.url); };

    function syncActions() {
        const multiple = results.length > 1;
        saveButton.disabled = zipButton.disabled = openPickerButton.disabled = !results.length || busy || !!renderTimer || saving;
        zipButton.hidden = narrow.matches || !multiple;
        openPickerButton.hidden = !narrow.matches || !multiple;
        if (!saving) saveButton.textContent = tr(narrow.matches && multiple ? "saveAll" : "save");
    }

    function syncLayers() {
        panel.inert = !!picker || (narrow.matches && !sheetOpen);
        stage.inert = footer.inert = !!picker || sheetOpen;
        $(".mss-controls").inert = saving;
    }

    function setSheet(open, focus = true) {
        sheetOpen = open;
        dialog.classList.toggle("mss-sheet-open", open);
        optionsButton.setAttribute("aria-expanded", String(open));
        scrim.hidden = !open;
        syncLayers();
        if (focus) (open ? $(".mss-collapse") : optionsButton).focus({ preventScroll: true });
    }

    function closePicker() {
        picker.remove();
        picker = null;
        syncLayers();
        const target = openPickerButton.disabled || openPickerButton.hidden ? $(".mss-back") : openPickerButton;
        target.focus({ preventScroll: true });
    }

    function openSavePicker() {
        const batch = results;
        const picked = new Set(batch.keys());
        picker = document.createElement("section");
        picker.className = "mss-pick-save";
        picker.setAttribute("role", "dialog");
        picker.setAttribute("aria-modal", "true");
        picker.setAttribute("aria-labelledby", "mss-pick-save-title");
        picker.innerHTML = `
          <header class="mss-pick-save-head">
            <h2 id="mss-pick-save-title">${tr("pickTitle")}</h2>
            <button type="button" class="mss-round mss-pick-save-close" aria-label="${tr("close")}">×</button>
            <span class="mss-pick-save-count" role="status"></span>
            <div class="mss-pick-save-tools">
              <button type="button" data-save-pick="all">${tr("selectAll")}</button>
              <button type="button" data-save-pick="clear">${tr("clear")}</button>
            </div>
          </header>
          <div class="mss-pick-save-grid" role="group" aria-labelledby="mss-pick-save-title"></div>
          <footer class="mss-pick-save-foot">
            <p class="mss-pick-save-order"></p>
            <div class="mss-pick-save-actions">
              <button type="button" class="mss-pick-save-back">${tr("back")}</button>
              <button type="button" class="mss-pick-save-confirm mss-primary"></button>
            </div>
          </footer>`;
        const surface = picker;
        const grid = surface.querySelector(".mss-pick-save-grid");
        const confirm = surface.querySelector(".mss-pick-save-confirm");
        const cards = batch.map((r, index) => {
            const card = document.createElement("button");
            card.type = "button";
            card.className = "mss-save-card";
            card.setAttribute("aria-label", tr("imageNumber", { number: index + 1 }));
            card.innerHTML = '<img alt="" loading="lazy"><span class="mss-save-card-number" aria-hidden="true"></span><span class="mss-save-card-check" aria-hidden="true"></span>';
            card.querySelector("img").src = r.url;
            card.querySelector(".mss-save-card-number").textContent = index + 1;
            card.onclick = () => {
                if (picked.has(index)) picked.delete(index);
                else picked.add(index);
                update();
            };
            return card;
        });
        grid.append(...cards);
        function update() {
            const order = cards.flatMap((card, index) => {
                const checked = picked.has(index);
                card.setAttribute("aria-pressed", String(checked));
                return checked ? [index + 1] : [];
            });
            surface.querySelector(".mss-pick-save-count").textContent = tr("pickCount", { count: order.length, total: batch.length });
            surface.querySelector(".mss-pick-save-order").textContent = order.length
                ? tr("saveOrder", { numbers: order.join(tr("orderSeparator")) }) : tr("pickEmpty");
            confirm.disabled = !order.length;
            confirm.textContent = tr("saveSelected", { count: order.length });
        }
        surface.querySelector('[data-save-pick="all"]').onclick = () => {
            for (const index of batch.keys()) picked.add(index);
            update();
        };
        surface.querySelector('[data-save-pick="clear"]').onclick = () => { picked.clear(); update(); };
        const dismiss = surface.querySelector(".mss-pick-save-close");
        dismiss.onclick = surface.querySelector(".mss-pick-save-back").onclick = closePicker;
        confirm.onclick = async () => {
            if (saving || !picked.size) return;
            grid.inert = surface.querySelector(".mss-pick-save-tools").inert = confirm.disabled = true;
            try {
                await saveInOrder(batch.filter((_, index) => picked.has(index)), confirm);
            } finally {
                if (picker === surface) closePicker();
            }
        };
        dialog.append(surface);
        update();
        syncLayers();
        dismiss.focus({ preventScroll: true });
    }

    async function saveInOrder(batch, button) {
        saving = true;
        syncActions();
        syncLayers();
        try {
            for (const [index, { file }] of batch.entries()) {
                if (index) await new Promise(resolve => setTimeout(resolve, 500));
                button.textContent = tr("saving", { current: index + 1, total: batch.length });
                download(file, file.name);
            }
        } catch (error) {
            globalThis.toastr?.error(String(error?.message || error));
        } finally {
            saving = false;
            syncLayers();
            syncActions();
        }
    }

    /** 按当前设置出全部分张。发现浏览器没画全就降单张上限重来，最多降到 MIN_SIDE。 */
    async function produce(s, notes) {
        const width = layout ? layout - PAD * 2 : block.offsetWidth;
        const reflow = width !== block.offsetWidth;
        if (cachedWidth !== width) {
            captures.clear();
            cachedWidth = width;
        }
        if (!choice.parts && reflow) notes.reflow = tr("reflow");
        const readingHeight = autoSplit.checked ? Math.floor((width + PAD * 2) * PAGE_RATIO) - PAD * 2 : Infinity;
        let maxScale = Infinity;
        for (;;) {
            if (!overlay.isConnected || pending || renderTimer) return null;
            const k = Math.min(maxScale, density(width, Number(s.scale)));
            if (!captures.has(k)) {
                const cap = choice.parts || reflow
                    ? await renderFragments(block, choice, k, capture, snapMedia, width)
                    : await capture(block, k);
                captures.set(k, cap);
            }
            const cap = captures.get(k);
            const maxHeight = sliceHeight(cap.view.width, k);
            // 整行框切不开（长段落行框互相贴着）先改用让出 15% 的行位置，再不行才降倍率。
            const slices = planSlices(cap.view.height, maxHeight, cap.obstacles, readingHeight)
                ?? planSlices(cap.view.height, maxHeight, cap.loose, readingHeight);
            if (!slices) {
                if (k <= 0.5) throw new Error(tr("unsafe"));
                maxScale = Math.max(0.5, Math.floor(k * 7.5) / 10);
                continue;
            }
            const boundaries = slices.map(slice => slice.bottom).join(",");
            if (cap.slicedFor !== boundaries) { cap.kept.clear(); cap.slicedFor = boundaries; }
            const keep = cap.view.width * cap.view.height * k * k <= KEEP_PIXELS;
            const made = [];
            const baseTime = Date.now();
            let retry = false;
            for (let i = 0; i < slices.length; i++) {
                if (!overlay.isConnected || pending || renderTimer) return null;
                if (slices.length > 1) $(".mss-size").textContent = tr("generating") + " " + (i + 1) + "/" + slices.length;
                const raw = await sliceCanvas(cap, slices, i);
                if (!cap.kept.has(i) && looksTruncated(raw, slices[i], cap.obstacles, k)) {
                    if (raw.height > MIN_SIDE) {
                        const px = Math.max(MIN_SIDE, Math.floor(raw.height / 2));
                        console.warn(`[message-snapshot] ${raw.width}×${raw.height} came out blank at the bottom; limiting images to ${px}px`);
                        lowerSideCap(px);
                        notes.cap = tr("capLowered", { px });
                        retry = true;
                        break;
                    }
                    notes.cut = tr("maybeCut");
                }
                if (keep) cap.kept.set(i, raw);
                const composed = await compose(raw, block, k, effectiveBackground(s));
                if (composed.note) notes.wallpaper = composed.note;
                const encoded = await encode(composed.canvas, s.format, s.quality);
                if (encoded.note) notes.encoder = encoded.note;
                const ext = FORMATS[encoded.format].ext;
                const file = new File([encoded.blob], fileName(mes, ext, i + 1, slices.length), {
                    type: encoded.blob.type, lastModified: baseTime + i * 1000,
                });
                made.push({
                    format: encoded.format, file,
                    width: composed.canvas.width, height: composed.canvas.height,
                });
                composed.canvas.width = 0;
                if (!keep) raw.width = 0;
            }
            if (!retry) return { made, k, slices };
            cap.kept.clear();
        }
    }

    async function render() {
        if (busy) { pending = true; return; }
        busy = true;
        overlay.classList.add("mss-busy");
        try {
            const s = settings();
            const notes = {};
            const output = await produce(s, notes);
            if (!output || !overlay.isConnected || pending || renderTimer) return;
            const { made, k, slices } = output;
            release(results);
            results = made;
            preview.dataset.bg = effectiveBackground(s);
            const digits = Math.max(2, String(made.length).length);
            preview.replaceChildren(...made.map((r, index) => {
                const page = document.createElement("figure");
                page.className = "mss-page";
                page.style.width = `${r.width / k}px`;
                if (made.length > 1) {
                    const number = document.createElement("figcaption");
                    number.textContent = `${String(index + 1).padStart(digits, "0")} / ${String(made.length).padStart(digits, "0")}`;
                    page.append(number);
                }
                const img = document.createElement("img");
                img.alt = img.title = r.file.name;
                img.width = r.width;
                img.height = r.height;
                img.src = r.url = URL.createObjectURL(r.file);
                page.append(img);
                return page;
            }));
            const label = FORMATS[made[0].format].label;
            const bytes = made.reduce((sum, r) => sum + r.file.size, 0);
            $(".mss-size").textContent = made.length === 1
                ? `${made[0].width}×${made[0].height} · ${label} · ${kb(bytes)}`
                : [tr("pieces", { count: made.length }), tr("widthPx", { width: made[0].width }), label, tr("total", { size: kb(bytes) })].join(" · ");
            const list = [];
            if (k < wantedDensity(Number(s.scale))) {
                list.push(tr("scaleClamped", { scale: Math.round(k / (window.devicePixelRatio || 1) * 10) / 10 }));
            }
            if (slices.length > 1) list.push(tr("split"));
            list.push(...Object.values(notes));
            showNote(list.join(tr("noteSeparator")));
            generated = true;
        } catch (err) {
            console.error("[message-snapshot]", err);
            release(results);
            results = [];
            preview.replaceChildren();
            $(".mss-size").textContent = tr("failed");
            showNote(String(err?.message || err));
        } finally {
            busy = false;
            if (!renderTimer) overlay.classList.remove("mss-busy");
            syncActions();
            if (pending) { pending = false; render(); }
        }
    }

    function showNote(text) {
        const note = $(".mss-note");
        note.textContent = text;
        note.hidden = !text;
    }

    function close(reselect = false) {
        clearTimeout(renderTimer);
        pending = false;
        if (inline && !reselect && generated) inline.done?.();
        release(results);
        results = [];
        captures.clear();
        overlay.remove();
        document.removeEventListener("keydown", onKey, true);
        if (narrow.removeEventListener) narrow.removeEventListener("change", onViewport);
        else narrow.removeListener?.(onViewport);
        priorFocus?.focus({ preventScroll: true });
    }
    function onKey(event) {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        if (event.repeat) return;
        if (picker) closePicker();
        else if (sheetOpen) setSheet(false);
        else close();
    }
    function onViewport() {
        if (narrow.matches) panel.after(footer);
        else panel.append(footer);
        if (!narrow.matches && picker) closePicker();
        if (!narrow.matches && sheetOpen) setSheet(false, false);
        syncLayers();
        syncActions();
    }
    document.addEventListener("keydown", onKey, true);
    if (narrow.addEventListener) narrow.addEventListener("change", onViewport);
    else narrow.addListener?.(onViewport);

    function queueRender(delay) {
        clearTimeout(renderTimer);
        pending = false;
        overlay.classList.add("mss-busy");
        $(".mss-size").textContent = tr("generating");
        renderTimer = setTimeout(() => { renderTimer = 0; render(); }, delay);
        syncActions();
    }
    quality.oninput = () => {
        saveSettings({ quality: quality.valueAsNumber });
        syncControls();
        queueRender(200);
    };

    overlay.addEventListener("click", async (e) => {
        if (e.target.closest(".mss-pick-save")) return;
        if (e.target === overlay || e.target.closest(".mss-close")) return close();
        if (e.target.closest(".mss-options")) return setSheet(true);
        if (e.target.closest(".mss-collapse, .mss-sheet-scrim")) return setSheet(false);
        const option = e.target.closest("[data-option]");
        if (option && !option.disabled && option.getAttribute("aria-pressed") !== "true") {
            const key = option.dataset.option;
            saveSettings({ [key]: key === "scale" ? Number(option.value) : option.value });
            syncControls();
            return queueRender(0);
        }
        if (e.target.closest(".mss-back") && !saving) {
            close(true);
            if (inline) return inline.reveal?.();
            return openSnapshot(mes, { ...choice, autoSplit: autoSplit.checked, layout }, null, true);
        }
        if (!results.length || busy || renderTimer || saving) return;
        if (e.target.closest(".mss-open-pick-save") && !openPickerButton.hidden) {
            openSavePicker();
        } else if (e.target.closest(".mss-save")) {
            await saveInOrder(results, saveButton);
        } else if (e.target.closest(".mss-zip") && !zipButton.hidden) {
            const batch = results;
            saving = true;
            syncActions();
            syncLayers();
            try {
                if (!window.JSZip) await import("../../../../lib/jszip.min.js");
                const zip = new window.JSZip();
                for (const r of batch) zip.file(r.file.name, r.file);
                const blob = await zip.generateAsync({ type: "blob", compression: "STORE" });
                download(blob, fileName(mes, "zip"));
            } catch (err) {
                globalThis.toastr?.error(String(err?.message || err));
            } finally {
                saving = false;
                syncLayers();
                syncActions();
            }
        }
    });

    syncControls();
    onViewport();
    $(".mss-back").focus({ preventScroll: true });
    render();
}

const BUTTON = `<div title="${tr("saveAsImage")}" class="mes_button mes_snapshot fa-solid fa-camera interactable" tabindex="0" role="button"></div>`;

/** 模板里加一次，之后新渲染的楼层自带；已经在页面上的楼层补上。 */
function addButtons() {
    for (const box of document.querySelectorAll("#message_template .extraMesButtons, #chat .mes .extraMesButtons")) {
        if (!box.querySelector(".mes_snapshot")) box.insertAdjacentHTML("afterbegin", BUTTON);
    }
}

addButtons();
const reading = mountReadingCamera({ openSnapshot, chrome: CHROME, locale });
document.addEventListener("click", (e) => {
    const button = e.target.closest?.(".mes_snapshot");
    if (button) openSnapshot(button.closest(".mes"));
});
document.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList?.contains("mes_snapshot")) {
        e.preventDefault();
        openSnapshot(e.target.closest(".mes"));
    }
});
