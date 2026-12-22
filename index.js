// 单楼存图：截的是渲染完的 .mes_block，regex、卡脚本插的面板、酒馆助手 iframe、折叠块开合都按屏幕上的样子进图。
import { snapdom } from "./lib/snapdom.mjs";
import { collectObstacles, planSlices, TEXT_INSET } from "./slices.js";
import { chooseFragments, renderFragments, symmetrizeHorizontalSpace, wholeChoice } from "./fragments.js";
import { mountReadingCamera } from "./reading.js";
import {
    TEMPLATES,
    MASK_STYLES,
    getTemplate,
    getMaskStyle,
    templateImageUrl,
    normalizeAliases,
    visibleAliases,
    renameAliasKey,
    activeMaskTerms,
    buildMaskRegex,
    mountMaskSlots,
    collectMaskRects,
    drawCanvasMask,
    createMaskPreviewCanvas,
    resolveMaskPalette,
    applyChromaTemplateMask,
    recolorChromaLayer,
    applyTemplateTheme,
    isPlainProse,
    markPanels,
} from "./styles.js";

const MODULE = "messageSnapshot";
const DEFAULTS = {
    format: "jpeg",
    scale: 2,
    quality: 90,
    background: "theme",
    template: "indigo",
    header: true,
    maskEnabled: false,
    maskStyle: "blur",
    maskAliases: [],
};
const FORMATS = {
    jpeg: { label: "JPEG", mime: "image/jpeg", ext: "jpg", lossy: true, alpha: false },
    webp: { label: "WebP", mime: "image/webp", ext: "webp", lossy: true, alpha: true },
    png: { label: "PNG", mime: "image/png", ext: "png", lossy: false, alpha: true },
};
const SCALES = [1, 1.5, 2, 3];
const PAD = 24;
const HEADER_TOP = 68; // 顶部精装书眉安全区（CSS 像素），完整避开手机灵动岛与水滴屏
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
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const SAFARI = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent) || IOS;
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
        bgTemplate: "Templates",
        templatePick: "Backdrop template",
        templatePreviewHint: "Paper preview · rendering text…",
        templateLoadFailed: "Failed to load template backdrop",
        generating: "Generating…",
        failed: "Failed to generate",
        save: "Save image",
        close: "Close",
        preview: "Preview",
        proof: "Export proof",
        options: "Options",
        collapse: "Collapse",
        autoSplit: "Auto split",
        header: "Top running head",
        maskToggle: "Mask user name",
        maskStyle: "Mask style",
        maskAuto: "Current persona: {name} (auto)",
        maskAutoNone: "No active persona name detected",
        maskAliases: "Other terms to mask",
        maskPlaceholder: "Enter user nickname or other terms",
        maskScopeChar: "This character",
        maskScopeGlobal: "Global",
        maskSave: "Save",
        maskUpdate: "Update",
        maskCancel: "Cancel",
        maskEdit: "Edit",
        maskDelete: "Delete",
        maskEmpty: "No custom aliases saved yet",
        maskScopeCharTag: "Only {name}",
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
        iosMultiDownloadBlocked: "This iOS browser blocks multi-file downloads; open in Safari or long-press each preview image to save to Photos.",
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
        bgTemplate: "模版",
        templatePick: "内置模版",
        templatePreviewHint: "底纸即时预览 · 稍候自动套用正文",
        templateLoadFailed: "模版底图加载失败",
        generating: "生成中…",
        failed: "生成失败",
        save: "保存图片",
        close: "关闭",
        preview: "预览",
        proof: "导出校样",
        options: "功能和参数",
        collapse: "收起",
        autoSplit: "自动分图",
        header: "顶部书眉留白",
        maskToggle: "名字打码",
        maskStyle: "马赛克样式",
        maskAuto: "当前人设：{name}（自动）",
        maskAutoNone: "未检测到当前人设名",
        maskAliases: "其他需打码内容",
        maskPlaceholder: "输入user小名/其他称呼",
        maskScopeChar: "仅当前角色",
        maskScopeGlobal: "全局",
        maskSave: "保存",
        maskUpdate: "保存修改",
        maskCancel: "取消",
        maskEdit: "修改",
        maskDelete: "删除",
        maskEmpty: "暂无自定义称呼",
        maskScopeCharTag: "仅 {name}",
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
        iosMultiDownloadBlocked: "当前 iOS 浏览器不支持系统批量存相册，建议用 Safari 打开，或直接长按预览图逐张存相册。",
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
        bgTemplate: "範本",
        templatePick: "內建範本",
        templatePreviewHint: "底紙即時預覽 · 稍候自動套用正文",
        templateLoadFailed: "範本底圖載入失敗",
        generating: "產生中…",
        failed: "產生失敗",
        save: "儲存圖片",
        close: "關閉",
        preview: "預覽",
        proof: "匯出校樣",
        options: "功能與參數",
        collapse: "收起",
        autoSplit: "自動分圖",
        header: "頂部書眉留白",
        maskToggle: "名字打碼",
        maskStyle: "馬賽克樣式",
        maskAuto: "目前人設：{name}（自動）",
        maskAutoNone: "未偵測到目前人設名",
        maskAliases: "其他需打碼內容",
        maskPlaceholder: "輸入user小名/其他稱呼",
        maskScopeChar: "僅目前角色",
        maskScopeGlobal: "全域",
        maskSave: "儲存",
        maskUpdate: "儲存修改",
        maskCancel: "取消",
        maskEdit: "修改",
        maskDelete: "刪除",
        maskEmpty: "暫無自訂稱呼",
        maskScopeCharTag: "僅 {name}",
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
        iosMultiDownloadBlocked: "目前 iOS 瀏覽器不支援系統批次存相簿，建議用 Safari 開啟，或直接長按預覽圖逐張存相簿。",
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
const langKey = LANG === STRINGS.en ? "en" : LANG === STRINGS["zh-tw"] ? "zh-tw" : "zh-cn";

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

/** 换上打码占位。iframe 会按内容重设自己的高度，等它排完再量。 */
async function maskText(el, regex) {
    if (!regex) return () => {};
    const restore = mountMaskSlots(el, regex);
    if (el.matches("iframe") || el.querySelector("iframe")) await new Promise((ok) => setTimeout(ok, 60));
    return restore;
}

/**
 * 选段重排时单独截一个媒体元素（图片、SVG、表格、iframe），补丁和整楼截取一样。
 * 打码块的位置按画布的比例记在 canvas.mssMasks 上，重排后由 collectMaskRects 换算。
 */
async function snapMedia(el, k, maskRegex = null) {
    const restore = await maskText(el, maskRegex);
    try {
        const { width } = el.getBoundingClientRect();
        const rects = maskRegex ? collectMaskRects(el) : [];
        const shot = await snapdom(el, { scale: k, dpr: 1, embedFonts: true, plugins: PLUGINS });
        const view = viewOf(shot, el);
        const canvas = await shot.toCanvas();
        canvas.mssMasks = rects.map(({ x, y, w, h }) => ({
            x: (x - view.x) / view.width, y: (y - view.y) / view.height, w: w / view.width, h: h / view.height,
        }));
        return { canvas, width };
    } finally {
        restore();
    }
}

const ctx = () => SillyTavern.getContext();

function settings() {
    const all = ctx().extensionSettings;
    const saved = all[MODULE];
    const next = Object.fromEntries(Object.entries(DEFAULTS).map(([key, value]) => [key, saved?.[key] ?? value]));
    if (!["theme", "wallpaper", "template"].includes(next.background)) next.background = "theme";
    next.template = getTemplate(next.template).id;
    next.maskStyle = getMaskStyle(next.maskStyle).id;
    next.maskEnabled = Boolean(next.maskEnabled);
    next.maskAliases = normalizeAliases(next.maskAliases);
    all[MODULE] = next;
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

/** 一张图最多放多高的正文（CSS 像素），边距与书眉另算。 */
function sliceHeight(width, k, topPad = PAD) {
    const px = Math.min(sideCap(), MAX_AREA / ((width + PAD * 2) * k));
    return Math.max(200, Math.floor(px / k) - topPad - PAD);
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

/** 绘制内置艺术底图模版（居中 cover 铺满 + 极轻微中央阅读柔光层）。 */
async function drawTemplateBackdrop(g, template) {
    fill(g, [template.fallbackBg]);
    const url = templateImageUrl(template);
    const img = await loadImage(url).catch((err) => {
        console.warn("[message-snapshot]", err);
        return null;
    });
    if (img && img.naturalWidth && img.naturalHeight) {
        const w = g.canvas.width;
        const h = g.canvas.height;
        const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
        const dw = img.naturalWidth * k;
        const dh = img.naturalHeight * k;
        const ay = typeof template.anchorY === "number" ? template.anchorY : 0.5;
        g.drawImage(img, (w - dw) / 2, (h - dh) * ay, dw, dh);
    }
    if (template.scrimCenter) {
        const cx = g.canvas.width / 2;
        const cy = g.canvas.height * 0.48;
        const radius = Math.max(g.canvas.width, g.canvas.height) * 0.56;
        const grad = g.createRadialGradient(cx, cy, 0, cx, cy, radius);
        grad.addColorStop(0, template.scrimCenter);
        grad.addColorStop(1, template.scrimEdge || "rgba(0, 0, 0, 0)");
        g.fillStyle = grad;
        g.fillRect(0, 0, g.canvas.width, g.canvas.height);
    }
    return Boolean(img);
}

/** 截图期间把界面零件在页面上也藏起来，并归平楼层左右不对称内边距，保证量行缝与成图严格居中一致。 */
function hideChrome(block) {
    const saved = [...block.querySelectorAll(CHROME.join(","))].map((el) => {
        const entry = [el, el.style.getPropertyValue("display"), el.style.getPropertyPriority("display")];
        el.style.setProperty("display", "none", "important");
        return entry;
    });
    const restores = [symmetrizeHorizontalSpace(block, block, { includeMargin: false })];
    for (const el of block.querySelectorAll(".mes_text")) {
        restores.push(symmetrizeHorizontalSpace(el, el, { includeMargin: true }));
    }
    return () => {
        for (const restore of restores) restore();
        for (const [el, value, priority] of saved) {
            if (value) el.style.setProperty("display", value, priority);
            else el.style.removeProperty("display");
        }
    };
}

/** 解析正文墨色、字体与对称内缩，使顶部书眉自适应深浅主题并与正文左右边缘对齐。 */
function readHeaderStyle(block) {
    const textEl = block.querySelector(".mes_text, [data-mss-text]") || block;
    const cs = getComputedStyle(textEl);
    const m = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(cs.color || "");
    const rgb = m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [220, 228, 246];
    const blockCs = getComputedStyle(block);
    let innerInset = (parseFloat(blockCs.paddingLeft) || 0) + (parseFloat(blockCs.borderLeftWidth) || 0);
    if (textEl !== block) {
        innerInset += (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.borderLeftWidth) || 0);
    }
    return {
        rgb,
        fontFamily: cs.fontFamily || "",
        innerInset: Math.max(0, Math.min(48, Math.round(innerInset))),
    };
}

function speakerName(mes) {
    const id = mes?.getAttribute("mesid");
    const raw = ctx().chat?.[id]?.name
        || mes?.querySelector(".name_text")?.textContent
        || ctx().name2
        || "";
    return String(raw).trim();
}

function currentUserName() {
    return String(ctx().name1 || "").trim();
}

function currentCharacter(mes) {
    const c = ctx();
    const charObj = c.characters?.[c.characterId];
    const avatar = charObj?.avatar;
    const fallbackName = speakerName(mes);
    const label = String(charObj?.name || c.name2 || fallbackName || "").trim();
    const key = avatar
        ? `char:${avatar}`
        : c.groupId
            ? `group:${c.groupId}`
            : label
                ? `name:${label}`
                : "";
    return { key, label };
}

function measureTracked(g, text, tracking) {
    const chars = Array.from(text);
    if (!chars.length) return 0;
    let total = 0;
    for (const ch of chars) total += g.measureText(ch).width;
    return total + tracking * Math.max(0, chars.length - 1);
}

function drawTracked(g, text, x, y, tracking, align = "left") {
    const chars = Array.from(text);
    if (!chars.length) return;
    let cursor = align === "right" ? x - measureTracked(g, text, tracking) : x;
    g.textAlign = "left";
    for (const ch of chars) {
        g.fillText(ch, cursor, y);
        cursor += g.measureText(ch).width + tracking;
    }
}

function truncateTracked(g, text, maxWidth, tracking) {
    if (!text || maxWidth <= 0) return "";
    if (measureTracked(g, text, tracking) <= maxWidth) return text;
    const chars = Array.from(text);
    const ellipsis = "…";
    while (chars.length > 1) {
        chars.pop();
        const candidate = chars.join("") + ellipsis;
        if (measureTracked(g, candidate, tracking) <= maxWidth) return candidate;
    }
    return "";
}

/** 方向 A · 精装书眉：顶部安全留白区 + 角色名（左）+ 淡页码（右，多张时显示）+ 两端渐隐 1px 发丝线。 */
function drawRunningHead(g, { scale, padX, name, pageIndex, totalPages, style }) {
    const [r, gCh, b] = style?.rgb || [220, 228, 246];
    const [rr, rg, rb] = style?.ruleRgb || [r, gCh, b];
    const insetX = padX + Math.round((style?.innerInset || 0) * scale);
    const leftX = insetX;
    const rightX = g.canvas.width - insetX;
    const contentWidth = rightX - leftX;
    if (contentWidth <= 0) return;

    const isCont = pageIndex > 0;
    const baseSerif = '"Noto Serif SC", "Songti SC", "STSong", Georgia, serif';
    const nameFont = style?.fontFamily ? `${style.fontFamily}, ${baseSerif}` : baseSerif;
    const pageFont = `Georgia, "Times New Roman", ${nameFont}`;
    const baselineY = 43 * scale;
    const ruleY = Math.round(53 * scale);

    g.save();
    g.textBaseline = "alphabetic";

    let pageWidth = 0;
    if (totalPages > 1) {
        const digits = Math.max(2, String(totalPages).length);
        const pageText = `${String(pageIndex + 1).padStart(digits, "0")} / ${String(totalPages).padStart(digits, "0")}`;
        const pageSize = 11 * scale;
        const pageTracking = 0.15 * pageSize;
        g.font = `400 ${pageSize}px ${pageFont}`;
        g.fillStyle = `rgba(${r}, ${gCh}, ${b}, ${style?.isLight ? 0.52 : 0.44})`;
        pageWidth = measureTracked(g, pageText, pageTracking);
        drawTracked(g, pageText, rightX, baselineY, pageTracking, "right");
    }

    if (name) {
        const nameSize = (isCont ? 11 : 12) * scale;
        const nameTracking = 0.22 * nameSize;
        g.font = `400 ${nameSize}px ${nameFont}`;
        g.fillStyle = `rgba(${r}, ${gCh}, ${b}, ${isCont ? (style?.isLight ? 0.46 : 0.38) : (style?.isLight ? 0.76 : 0.68)})`;
        const maxNameWidth = contentWidth - (pageWidth ? pageWidth + 16 * scale : 0);
        const displayName = truncateTracked(g, name, maxNameWidth, nameTracking);
        if (displayName) drawTracked(g, displayName, leftX, baselineY, nameTracking, "left");
    }

    const grad = g.createLinearGradient(leftX, ruleY, rightX, ruleY);
    if (isCont) {
        grad.addColorStop(0, `rgba(${rr}, ${rg}, ${rb}, 0)`);
        grad.addColorStop(0.22, `rgba(${rr}, ${rg}, ${rb}, ${style?.isLight ? 0.20 : 0.16})`);
        grad.addColorStop(0.78, `rgba(${rr}, ${rg}, ${rb}, ${style?.isLight ? 0.20 : 0.16})`);
        grad.addColorStop(1, `rgba(${rr}, ${rg}, ${rb}, 0)`);
    } else {
        grad.addColorStop(0, `rgba(${rr}, ${rg}, ${rb}, 0.02)`);
        grad.addColorStop(0.16, `rgba(${rr}, ${rg}, ${rb}, ${style?.isLight ? 0.32 : 0.28})`);
        grad.addColorStop(0.84, `rgba(${rr}, ${rg}, ${rb}, ${style?.isLight ? 0.32 : 0.28})`);
        grad.addColorStop(1, `rgba(${rr}, ${rg}, ${rb}, 0.02)`);
    }
    const ruleHeight = Math.max(1, Math.round(scale * 0.65));
    g.fillStyle = grad;
    g.fillRect(leftX, ruleY, contentWidth, ruleHeight);
    g.restore();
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

/** 截到的区域（CSS 像素）；读不出 viewBox 时按元素自己的尺寸算。 */
function viewOf(shot, el) {
    const box = viewBox(shot.url);
    return box.length === 4 && box.every(Number.isFinite)
        ? { x: box[0], y: box[1], width: box[2], height: box[3] }
        : { x: 0, y: 0, width: el.offsetWidth || el.clientWidth, height: el.offsetHeight || el.clientHeight };
}

/** 克隆一次：之后每一张都从这份克隆里按区域取，不重新克隆。 */
async function capture(block, k, variant = {}) {
    await document.fonts?.ready;
    const restore = hideChrome(block);
    const restoreMasks = await maskText(block, variant.maskRegex);
    let panels = null;
    try {
        // 两份行位置：整行框（首选，切口碰不到字）和上下各让 15% 的（后备，紧行距的中文长段也找得到缝）。
        const headerStyle = readHeaderStyle(block);
        const obstacles = collectObstacles(block);
        const loose = collectObstacles(block, TEXT_INSET);
        const maskRects = variant.maskRegex ? collectMaskRects(block) : [];
        const plugins = [...PLUGINS];
        if (variant.chromaTemplate) {
            plugins.push({
                name: "st-template-chroma",
                afterClone(context) { applyChromaTemplateMask(context.clone); },
            });
        } else if (variant.template) {
            const tpl = variant.template;
            panels = markPanels(block);
            plugins.push({
                name: "st-template-theme",
                afterClone(context) { applyTemplateTheme(context.clone, tpl, panels.css); },
            });
        }
        const shot = await snapdom(block, {
            scale: k, dpr: 1, embedFonts: true, exclude: CHROME, excludeMode: "remove", plugins,
        });
        const view = viewOf(shot, block);
        // snapdom may extend the viewBox above the element to include overflow.
        for (const span of [...obstacles, ...loose]) {
            span.top -= view.y;
            span.bottom -= view.y;
        }
        for (const rect of maskRects) {
            rect.x -= view.x;
            rect.y -= view.y;
        }
        return { shot, view, obstacles, loose, maskRects, headerStyle, kept: new Map(), slicedFor: "" };
    } finally {
        panels?.restore();
        restoreMasks();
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

async function compose(raw, block, scale, background, header = null, template = null, masks = null) {
    const padX = Math.round(PAD * scale);
    const padBottom = Math.round(PAD * scale);
    const padTop = Math.round((header?.enabled ? HEADER_TOP : PAD) * scale);
    const canvas = document.createElement("canvas");
    canvas.width = raw.width + padX * 2;
    canvas.height = raw.height + padTop + padBottom;
    const g = canvas.getContext("2d");
    let note = "";
    if (background === "template" && template) {
        const ok = await drawTemplateBackdrop(g, template);
        if (!ok) note = tr("templateLoadFailed");
    } else if (background === "wallpaper") {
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
    } else {
        fill(g, themeLayers(block));
    }
    if (background === "template" && template && raw._mssChroma) {
        const tinted = recolorChromaLayer(raw, template);
        g.save();
        if (template.mode === "dark") {
            g.shadowColor = "rgba(8, 10, 18, 0.40)";
            g.shadowBlur = Math.max(1, 3 * scale);
            g.shadowOffsetY = Math.max(0.5, 0.8 * scale);
        }
        g.drawImage(tinted, padX, padTop);
        g.restore();
        tinted.width = 0;
    } else {
        g.drawImage(raw, padX, padTop);
    }
    if (masks?.rects?.length) {
        const { rects, sliceTop, sliceBottom, styleId, palette } = masks;
        for (const m of rects) {
            if (m.y + m.h <= sliceTop || m.y >= sliceBottom) continue;
            drawCanvasMask(g, {
                x: padX + m.x * scale,
                y: padTop + (m.y - sliceTop) * scale,
                w: m.w * scale,
                h: m.h * scale,
            }, styleId, palette);
        }
    }
    if (header?.enabled) {
        const baseStyle = header.style || {};
        const headStyle = background === "template" && template
            ? {
                ...baseStyle,
                rgb: template.headerRgb,
                ruleRgb: template.headerRuleRgb,
                isLight: template.mode === "light",
            }
            : baseStyle;
        drawRunningHead(g, {
            scale,
            padX,
            name: header.name,
            pageIndex: header.pageIndex,
            totalPages: header.totalPages,
            style: headStyle,
        });
    }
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
function fileName(mes, ext, part = 0, count = 1, maskRegex = null) {
    const id = mes.getAttribute("mesid");
    const raw = ctx().chat?.[id]?.name || ctx().name2 || "message";
    // 打码时文件名也不能带出名字。
    const name = maskRegex ? raw.replace(maskRegex, "User") : raw;
    const suffix = count > 1 ? `-${String(part).padStart(Math.max(2, String(count).length), "0")}` : "";
    return `${name} #${id}${suffix}.${ext}`.replace(/[\\/:*?"<>|]/g, "_");
}

function isIOS() {
    return /iP(hone|ad|od)/.test(navigator.userAgent)
        || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

/**
 * iOS Safari / Chrome iOS / PWA 支持 Web Share Level 2：
 * 仅传 { files }（不带 title/text）时，系统底部菜单直接出现「存储图像 / 存储 N 张图像」，
 * 一键按序全部写入 iPhone 相册，彻底绕开 Safari 下载弹窗覆盖丢图（1~4 被 5 顶掉）的问题。
 */
function canShareImagesOnIOS(files) {
    if (!isIOS() || !files.length || typeof navigator.share !== "function") return false;
    if (typeof navigator.canShare !== "function") return true;
    try {
        return navigator.canShare({ files });
    } catch {
        return false;
    }
}

function download(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

const effectiveBackground = (s) => (s.background === "wallpaper" || s.background === "template" ? s.background : "theme");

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
    const backgrounds = [["theme", tr("bgTheme")], ["wallpaper", tr("bgWallpaper")], ["template", tr("bgTemplate")]];
    const close = `<button type="button" class="mss-close mss-round" aria-label="${tr("close")}">×</button>`;
    const templateButtons = TEMPLATES.map((t) => {
        const url = templateImageUrl(t);
        return `
        <button type="button" class="mss-template-chip" data-template="${t.id}" data-mode="${t.mode}" aria-pressed="false"
            style="background-color:${t.fallbackBg};background-image:url('${url}');background-position:${t.thumbPos || "center"}">
            <span class="mss-template-chip-label">${t.labels[langKey] || t.labels.en}</span>
        </button>`;
    }).join("");
    const maskStyleButtons = MASK_STYLES.map((m) => `
        <button type="button" class="mss-mask-style-btn" data-mask-style="${m.id}" aria-pressed="false">
            <span class="mss-mask-demo" aria-hidden="true"></span>
            <span class="mss-mask-style-label">${m.labels[langKey] || m.labels.en}</span>
        </button>`).join("");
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
      <div class="mss-field mss-template-field" hidden>
        <span id="mss-label-template">${tr("templatePick")}</span>
        <div class="mss-template-preview-card" aria-hidden="true">
          <div class="mss-template-preview-head"><span class="mss-template-preview-name"></span><span class="mss-template-preview-page">01 / 02</span></div>
          <div class="mss-template-preview-rule"></div>
        </div>
        <div class="mss-template-grid" role="group" aria-labelledby="mss-label-template">${templateButtons}</div>
      </div>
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
        ${switchRow("mss-header-toggle", "header")}
        ${switchRow("mss-mask-toggle", "maskToggle")}
        <div class="mss-mask-box" hidden>
          <div class="mss-mask-auto"></div>
          <div class="mss-field">
            <span id="mss-label-mask-style">${tr("maskStyle")}</span>
            <div class="mss-mask-styles" role="group" aria-labelledby="mss-label-mask-style">${maskStyleButtons}</div>
          </div>
          <div class="mss-field">
            <span>${tr("maskAliases")}</span>
            <div class="mss-alias-form">
              <input type="text" class="mss-alias-input" maxlength="60" placeholder="${tr("maskPlaceholder")}" aria-label="${tr("maskAliases")}">
              <div class="mss-alias-form-row">
                <div class="mss-segments mss-alias-scope" role="group" aria-label="${tr("maskAliases")}">
                  <button type="button" data-alias-scope="char" aria-pressed="true">${tr("maskScopeChar")}</button>
                  <button type="button" data-alias-scope="global" aria-pressed="false">${tr("maskScopeGlobal")}</button>
                </div>
                <button type="button" class="mss-alias-submit">${tr("maskSave")}</button>
                <button type="button" class="mss-alias-cancel" hidden>${tr("maskCancel")}</button>
              </div>
            </div>
            <div class="mss-alias-list"></div>
          </div>
        </div>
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
    const headerToggle = $(".mss-header-toggle");
    headerToggle.checked = Boolean(settings().header);
    headerToggle.onchange = () => {
        saveSettings({ header: headerToggle.checked });
        queueRender(0, { silent: true });
    };
    const charInfo = currentCharacter(mes);
    const maskToggle = $(".mss-mask-toggle");
    const maskBox = $(".mss-mask-box");
    const aliasInput = $(".mss-alias-input");
    const aliasSubmit = $(".mss-alias-submit");
    const aliasCancel = $(".mss-alias-cancel");
    const aliasListEl = $(".mss-alias-list");
    let aliasScope = charInfo.key ? "char" : "global";
    let editingAliasId = null;

    function syncAliasForm() {
        const canChar = Boolean(charInfo.key);
        if (!canChar && aliasScope === "char") aliasScope = "global";
        const charBtn = $('[data-alias-scope="char"]');
        const globalBtn = $('[data-alias-scope="global"]');
        charBtn.disabled = !canChar;
        charBtn.setAttribute("aria-pressed", String(aliasScope === "char"));
        globalBtn.setAttribute("aria-pressed", String(aliasScope === "global"));
        aliasSubmit.textContent = tr(editingAliasId ? "maskUpdate" : "maskSave");
        aliasCancel.hidden = !editingAliasId;
    }

    function resetAliasForm() {
        editingAliasId = null;
        aliasInput.value = "";
        aliasScope = charInfo.key ? "char" : "global";
        syncAliasForm();
    }

    function renderAliasList(s = settings()) {
        const uName = currentUserName();
        $(".mss-mask-auto").textContent = uName ? tr("maskAuto", { name: uName }) : tr("maskAutoNone");
        const items = visibleAliases(s.maskAliases, charInfo.key);
        aliasListEl.replaceChildren();
        if (!items.length) {
            const empty = document.createElement("p");
            empty.className = "mss-alias-empty";
            empty.textContent = tr("maskEmpty");
            aliasListEl.append(empty);
            return;
        }
        for (const item of items) {
            const row = document.createElement("div");
            row.className = "mss-alias-item";
            if (item.id === editingAliasId) row.dataset.editing = "1";
            const text = document.createElement("span");
            text.className = "mss-alias-text";
            text.textContent = item.text;
            const tag = document.createElement("span");
            tag.className = "mss-alias-tag";
            tag.textContent = item.scope === "global"
                ? tr("maskScopeGlobal")
                : tr("maskScopeCharTag", { name: charInfo.label || item.charLabel || tr("maskScopeChar") });
            const actions = document.createElement("div");
            actions.className = "mss-alias-item-actions";
            const editBtn = document.createElement("button");
            editBtn.type = "button";
            editBtn.dataset.aliasEdit = item.id;
            editBtn.textContent = tr("maskEdit");
            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.dataset.aliasDel = item.id;
            delBtn.textContent = tr("maskDelete");
            actions.append(editBtn, delBtn);
            row.append(text, tag, actions);
            aliasListEl.append(row);
        }
    }

    function commitAliasForm() {
        const text = aliasInput.value.trim();
        if (!text) {
            aliasInput.focus({ preventScroll: true });
            return;
        }
        const scope = aliasScope === "char" && charInfo.key ? "char" : "global";
        const current = [...settings().maskAliases];
        if (editingAliasId) {
            const idx = current.findIndex((item) => item.id === editingAliasId);
            if (idx >= 0) {
                current[idx] = {
                    ...current[idx],
                    text,
                    scope,
                    charKey: scope === "char" ? charInfo.key : "",
                    charLabel: scope === "char" ? charInfo.label : "",
                };
            }
        } else {
            const dup = current.find((item) =>
                item.text.toLowerCase() === text.toLowerCase()
                && item.scope === scope
                && (scope === "global" || item.charKey === charInfo.key));
            if (!dup) {
                current.push({
                    id: `a_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                    text,
                    scope,
                    charKey: scope === "char" ? charInfo.key : "",
                    charLabel: scope === "char" ? charInfo.label : "",
                });
            }
        }
        saveSettings({ maskAliases: current });
        resetAliasForm();
        renderAliasList();
        queueRender(0);
    }

    maskToggle.checked = Boolean(settings().maskEnabled);
    maskToggle.onchange = () => {
        saveSettings({ maskEnabled: maskToggle.checked });
        syncControls();
        if (maskToggle.checked) requestAnimationFrame(() => maskBox.scrollIntoView({ block: "nearest" }));
        queueRender(0);
    };
    aliasInput.addEventListener("keydown", (event) => {
        // 输入法用回车上屏时不提交；Safari 的这次按键只能靠 keyCode 229 认。
        if (event.key === "Enter" && !event.isComposing && event.keyCode !== 229) {
            event.preventDefault();
            event.stopPropagation();
            commitAliasForm();
        }
    });
    syncAliasForm();

    const readingToggle = $(".mss-reading-toggle");
    $(".mss-reading-options").hidden = !reading;
    readingToggle.checked = reading?.enabled ?? false;
    readingToggle.onchange = () => reading?.toggle(readingToggle.checked);
    const hideDock = $(".mss-hide-dock");
    hideDock.checked = reading?.dockHidden ?? false;
    hideDock.onchange = () => reading?.hideDock(hideDock.checked);

    const captures = new Map(); // 按宽度与样式变体缓存少量克隆（最多 4 组），回切模版免重抓
    const preloadTemplates = () => {
        for (const t of TEMPLATES) loadImage(templateImageUrl(t)).catch(() => {});
    };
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

    let lastMaskPreviewSig = "";

    function syncTemplatePreviewCard(tpl) {
        const card = $(".mss-template-preview-card");
        if (!card || !tpl) return;
        const [r, g, b] = tpl.headerRgb;
        const [rr, rg, rb] = tpl.headerRuleRgb;
        card.dataset.mode = tpl.mode;
        card.style.backgroundColor = tpl.fallbackBg;
        card.style.backgroundImage = `radial-gradient(ellipse 84% 76% at 50% 48%, ${tpl.scrimCenter} 0%, ${tpl.scrimEdge} 100%), url("${templateImageUrl(tpl)}")`;
        card.style.backgroundPosition = `center, ${tpl.thumbPos || "center"}`;
        card.style.color = `rgba(${r}, ${g}, ${b}, ${tpl.mode === "light" ? 0.78 : 0.76})`;
        $(".mss-template-preview-name").textContent = tpl.labels[langKey] || tpl.labels.en;
        $(".mss-template-preview-page").style.color = `rgba(${r}, ${g}, ${b}, ${tpl.mode === "light" ? 0.50 : 0.44})`;
        $(".mss-template-preview-rule").style.background = `linear-gradient(90deg, rgba(${rr},${rg},${rb},0.03) 0%, rgba(${rr},${rg},${rb},${tpl.mode === "light" ? 0.34 : 0.30}) 18%, rgba(${rr},${rg},${rb},${tpl.mode === "light" ? 0.34 : 0.30}) 82%, rgba(${rr},${rg},${rb},0.03) 100%)`;
    }

    /** 切换内置模版时，立即在主预览框里以 0ms 切换空白底纸预览，免等慢速生图即可直观挑纸。 */
    function showBlankTemplateStage(tpl) {
        if (!tpl) return;
        const [r, g, b] = tpl.headerRgb;
        const [rr, rg, rb] = tpl.headerRuleRgb;
        const cardW = Math.min(layout || natural, 440);
        const aspectH = Math.round(cardW * 1.55);
        const sheet = document.createElement("div");
        sheet.className = "mss-paper-preview";
        sheet.dataset.template = tpl.id;
        sheet.dataset.mode = tpl.mode;
        sheet.style.width = `${cardW}px`;
        sheet.style.height = `${aspectH}px`;
        sheet.style.backgroundColor = tpl.fallbackBg;
        sheet.style.backgroundImage = `radial-gradient(ellipse 84% 76% at 50% 48%, ${tpl.scrimCenter} 0%, ${tpl.scrimEdge} 100%), url("${templateImageUrl(tpl)}")`;
        sheet.style.backgroundPosition = `center, ${tpl.thumbPos || "center"}`;

        const head = document.createElement("div");
        head.className = "mss-paper-preview-head";
        const nameSpan = document.createElement("span");
        nameSpan.textContent = speakerName(mes) || (tpl.labels[langKey] || tpl.labels.en);
        nameSpan.style.color = `rgba(${r}, ${g}, ${b}, ${tpl.mode === "light" ? 0.76 : 0.72})`;
        const pageSpan = document.createElement("span");
        pageSpan.textContent = tpl.labels[langKey] || tpl.labels.en;
        pageSpan.style.color = `rgba(${r}, ${g}, ${b}, ${tpl.mode === "light" ? 0.50 : 0.46})`;
        const rule = document.createElement("div");
        rule.className = "mss-paper-preview-rule";
        rule.style.background = `linear-gradient(90deg, rgba(${rr},${rg},${rb},0.03) 0%, rgba(${rr},${rg},${rb},${tpl.mode === "light" ? 0.34 : 0.30}) 18%, rgba(${rr},${rg},${rb},${tpl.mode === "light" ? 0.34 : 0.30}) 82%, rgba(${rr},${rg},${rb},0.03) 100%)`;
        head.append(nameSpan, pageSpan);

        const hint = document.createElement("div");
        hint.className = "mss-paper-preview-hint";
        hint.textContent = tr("templatePreviewHint");
        hint.style.color = `rgba(${r}, ${g}, ${b}, ${tpl.mode === "light" ? 0.56 : 0.52})`;

        sheet.append(head, rule, hint);
        preview.dataset.bg = "template";
        preview.replaceChildren(sheet);
    }

    function syncMaskPreviews(s) {
        const bg = effectiveBackground(s);
        const palette = resolveMaskPalette(block, bg, s.template);
        const sig = `${bg}|${bg === "template" ? s.template : palette.bgHex}|${palette.mode}`;
        if (lastMaskPreviewSig === sig) return;
        lastMaskPreviewSig = sig;
        for (const btn of panel.querySelectorAll(".mss-mask-style-btn")) {
            const box = btn.querySelector(".mss-mask-demo");
            if (!box) continue;
            box.dataset.tone = palette.mode;
            box.style.backgroundColor = palette.bgHex;
            box.replaceChildren(createMaskPreviewCanvas(document, btn.dataset.maskStyle, palette));
        }
    }

    const syncControls = () => {
        const s = settings();
        $(".mss-quality").hidden = !FORMATS[s.format].lossy;
        quality.value = s.quality;
        $(".mss-quality output").value = s.quality;
        showRangeFill(quality);
        const bg = effectiveBackground(s);
        const current = { ...s, background: bg };
        for (const button of panel.querySelectorAll("[data-option]")) {
            button.setAttribute("aria-pressed", String(button.value === String(current[button.dataset.option])));
        }
        $(".mss-template-field").hidden = bg !== "template";
        if (bg === "template") {
            preloadTemplates();
            syncTemplatePreviewCard(getTemplate(s.template));
        }
        for (const button of panel.querySelectorAll("[data-template]")) {
            button.setAttribute("aria-pressed", String(button.dataset.template === s.template));
        }
        headerToggle.checked = Boolean(s.header);
        maskToggle.checked = Boolean(s.maskEnabled);
        maskBox.hidden = !s.maskEnabled;
        for (const button of panel.querySelectorAll("[data-mask-style]")) {
            button.setAttribute("aria-pressed", String(button.dataset.maskStyle === s.maskStyle));
        }
        if (s.maskEnabled) syncMaskPreviews(s);
        renderAliasList(s);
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
            const files = batch.map((item) => item.file);
            if (canShareImagesOnIOS(files)) {
                try {
                    // 必须在点击事件的同步执行栈内立刻调用，且只传 { files } 保留 iOS 原生「存储 N 张图像」入口。
                    await navigator.share({ files });
                    return;
                } catch (err) {
                    if (err?.name === "AbortError") return;
                    console.warn("[message-snapshot] iOS share sheet failed; falling back", err);
                }
            }
            if (isIOS() && batch.length > 1) {
                globalThis.toastr?.info(tr("iosMultiDownloadBlocked"));
            }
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

    const maskTermsFor = (s = settings()) =>
        s.maskEnabled ? activeMaskTerms(currentUserName(), s.maskAliases, charInfo.key) : [];

    /** 只有纯文字能走「色度」截取；重排时表格等媒体是先画好的画布，也不行。 */
    const canUseChroma = () => !choice.rows.some((row) => row.media && (!choice.parts || row.picks.length))
        && isPlainProse(block, CHROME);

    /** 按当前设置出全部分张。发现浏览器没画全就降单张上限重来，最多降到 MIN_SIDE。 */
    async function produce(s, notes) {
        const width = layout ? layout - PAD * 2 : block.offsetWidth;
        const reflow = width !== block.offsetWidth;
        const bg = effectiveBackground(s);
        const template = bg === "template" ? getTemplate(s.template) : null;
        const chromaTemplate = Boolean(template && canUseChroma());
        const maskTerms = maskTermsFor(s);
        const maskRegex = maskTerms.length ? buildMaskRegex(maskTerms) : null;
        const maskPalette = maskRegex ? resolveMaskPalette(block, bg, s.template) : null;
        const variant = {
            template: chromaTemplate ? null : template,
            chromaTemplate,
            maskRegex,
        };
        // 纯文字消息切模版用单份色度通道缓存（"chroma"），6 套深浅底纸与 6 种马赛克统统零重抓、Canvas 秒切！
        const variantKey = JSON.stringify([
            chromaTemplate ? "chroma" : (template?.id || ""),
            maskTerms,
        ]);
        if (cachedWidth !== width) {
            captures.clear();
            cachedWidth = width;
        }
        if (!choice.parts && reflow) notes.reflow = tr("reflow");
        const topPad = s.header ? HEADER_TOP : PAD;
        const readingHeight = autoSplit.checked
            ? Math.floor((width + PAD * 2) * PAGE_RATIO) - topPad - PAD
            : Infinity;
        const captureTarget = (el, scale) => capture(el, scale, variant);
        const captureMedia = (el, scale) => snapMedia(el, scale, maskRegex);
        let maxScale = Infinity;
        for (;;) {
            if (!overlay.isConnected || pending || renderTimer) return null;
            const k = Math.min(maxScale, density(width, Number(s.scale)));
            const cacheKey = `${k}|${variantKey}`;
            if (!captures.has(cacheKey)) {
                if (captures.size >= 4) {
                    const oldest = captures.keys().next().value;
                    captures.delete(oldest);
                }
                const cap = choice.parts || reflow
                    ? await renderFragments(block, choice, k, captureTarget, captureMedia, width)
                    : await captureTarget(block, k);
                captures.set(cacheKey, cap);
            }
            const cap = captures.get(cacheKey);
            const maxHeight = sliceHeight(cap.view.width, k, topPad);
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
            const rawSpeaker = speakerName(mes);
            const headerName = maskRegex && rawSpeaker
                ? rawSpeaker.replace(maskRegex, "✦ ✦ ✦")
                : rawSpeaker;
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
                raw._mssChroma = chromaTemplate;
                const composed = await compose(raw, block, k, bg, {
                    enabled: Boolean(s.header),
                    name: headerName,
                    pageIndex: i,
                    totalPages: slices.length,
                    style: cap.headerStyle,
                }, template, maskRegex ? {
                    rects: cap.maskRects,
                    sliceTop: slices[i].top,
                    sliceBottom: slices[i].bottom,
                    styleId: s.maskStyle,
                    palette: maskPalette,
                } : null);
                if (composed.note) notes.wallpaper = composed.note;
                const encoded = await encode(composed.canvas, s.format, s.quality);
                if (encoded.note) notes.encoder = encoded.note;
                const ext = FORMATS[encoded.format].ext;
                const file = new File([encoded.blob], fileName(mes, ext, i + 1, slices.length, maskRegex), {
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
        // 缓存命中（如切换马赛克样式、开关书眉）只需 ~15ms，延迟 140ms 再变暗避免界面闪烁割裂。
        const busyTimer = setTimeout(() => {
            if (busy && overlay.isConnected) overlay.classList.add("mss-busy");
        }, 140);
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
            clearTimeout(busyTimer);
            busy = false;
            if (!renderTimer) overlay.classList.remove("mss-busy");
            syncActions();
            if (pending) { pending = false; render(); }
        }
    }

    function hasCachedTemplate(s = settings()) {
        const width = layout ? layout - PAD * 2 : block.offsetWidth;
        if (cachedWidth !== width) return false;
        const maskTerms = maskTermsFor(s);
        const k = density(width, Number(s.scale));
        const variantKey = JSON.stringify([
            canUseChroma() ? "chroma" : s.template,
            maskTerms,
        ]);
        return captures.has(`${k}|${variantKey}`);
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

    function queueRender(delay, { silent = false } = {}) {
        clearTimeout(renderTimer);
        pending = false;
        if (!silent) {
            overlay.classList.add("mss-busy");
            $(".mss-size").textContent = tr("generating");
        }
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
            if (key === "background" && option.value === "template") {
                requestAnimationFrame(() => $(".mss-template-field").scrollIntoView({ block: "nearest" }));
                if (hasCachedTemplate()) return queueRender(0, { silent: true });
                showBlankTemplateStage(getTemplate(settings().template));
                return queueRender(120);
            }
            return queueRender(0, { silent: key === "background" || key === "format" });
        }
        const tplBtn = e.target.closest("[data-template]");
        if (tplBtn && tplBtn.getAttribute("aria-pressed") !== "true") {
            saveSettings({ template: tplBtn.dataset.template });
            syncControls();
            if (hasCachedTemplate()) return queueRender(0, { silent: true });
            showBlankTemplateStage(getTemplate(settings().template));
            return queueRender(220);
        }
        const maskBtn = e.target.closest("[data-mask-style]");
        if (maskBtn && maskBtn.getAttribute("aria-pressed") !== "true") {
            saveSettings({ maskStyle: maskBtn.dataset.maskStyle });
            syncControls();
            return queueRender(0, { silent: true });
        }
        const scopeBtn = e.target.closest("[data-alias-scope]");
        if (scopeBtn && !scopeBtn.disabled) {
            aliasScope = scopeBtn.dataset.aliasScope;
            syncAliasForm();
            return;
        }
        if (e.target.closest(".mss-alias-submit")) {
            commitAliasForm();
            return;
        }
        if (e.target.closest(".mss-alias-cancel")) {
            resetAliasForm();
            renderAliasList();
            return;
        }
        const editAliasBtn = e.target.closest("[data-alias-edit]");
        if (editAliasBtn) {
            const item = settings().maskAliases.find((a) => a.id === editAliasBtn.dataset.aliasEdit);
            if (item) {
                editingAliasId = item.id;
                aliasInput.value = item.text;
                aliasScope = item.scope === "global" ? "global" : "char";
                syncAliasForm();
                renderAliasList();
                aliasInput.focus({ preventScroll: true });
            }
            return;
        }
        const delAliasBtn = e.target.closest("[data-alias-del]");
        if (delAliasBtn) {
            const id = delAliasBtn.dataset.aliasDel;
            const next = settings().maskAliases.filter((a) => a.id !== id);
            if (editingAliasId === id) resetAliasForm();
            saveSettings({ maskAliases: next });
            renderAliasList();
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
                download(blob, fileName(mes, "zip", 0, 1, buildMaskRegex(maskTermsFor())));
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

/** 角色改名会换头像文件名，「仅当前角色」的称呼要跟着换键，否则改名后就不打码了。 */
function followRenames() {
    const { eventSource, eventTypes, event_types } = ctx();
    const renamed = (eventTypes ?? event_types)?.CHARACTER_RENAMED;
    if (!eventSource?.on || !renamed) return;
    eventSource.on(renamed, (oldAvatar, newAvatar) => {
        saveSettings({ maskAliases: renameAliasKey(settings().maskAliases, `char:${oldAvatar}`, `char:${newAvatar}`) });
    });
}

addButtons();
followRenames();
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
