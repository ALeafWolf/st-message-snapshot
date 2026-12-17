// 长楼分张：量出正文里每一行字、每张图的上下边界，切点只落在它们之间的空隙里。
// 这里只算坐标，不碰画布；坐标都是相对楼层顶边的 CSS 像素。

/** 不能从中间切开的整块内容。 */
const SOLID = "img, svg, canvas, video, picture, hr, input, textarea, select, button, object, embed";

/** 字形的墨迹只占行框中间一段；后备切法上下各让出这么多。 */
export const TEXT_INSET = 0.15;

/**
 * 收集 root 里所有「切不得」的纵向区间。
 * @param {Element} root 楼层
 * @param {number} [inset] 文字行框上下各让出的比例。0 ＝ 整个行框，切口一定碰不到字；
 *   TEXT_INSET ＝ 只算墨迹那一段：中文字体的行框常比行距还高，相邻行互相贴着、重叠，
 *   不让的话整段并成一块、找不到缝。调用方先按 0 切，切不开再用让出的这份。
 * @returns {{top:number,bottom:number}[]} 合并、排好序的区间
 */
export function collectObstacles(root, inset = 0) {
    const origin = root.getBoundingClientRect();
    const spans = [];
    gather(root, origin.left, origin.top, 1, spans, inset);
    const height = origin.height;
    const clipped = spans
        .map((s) => ({ top: Math.max(0, s.top), bottom: Math.min(height, s.bottom) }))
        .filter((s) => s.bottom - s.top > 0.5)
        .sort((a, b) => a.top - b.top);
    const merged = [];
    for (const s of clipped) {
        const last = merged[merged.length - 1];
        if (last && s.top <= last.bottom) last.bottom = Math.max(last.bottom, s.bottom);
        else merged.push({ ...s });
    }
    return merged;
}

/** dx/dy：这份文档的视口原点在楼层坐标里的位置（iframe 里的坐标要先换算出来）；zoom：iframe 被缩放的倍数。 */
function gather(root, dx, dy, zoom, out, inset) {
    const doc = root.ownerDocument;
    const view = doc.defaultView;
    if (!view) return;
    const push = (rect, cut = 0) => {
        if (!rect.width || !rect.height) return;
        const pad = rect.height * cut;
        out.push({ top: (rect.top + pad) * zoom - dy, bottom: (rect.bottom - pad) * zoom - dy });
    };

    const walker = doc.createTreeWalker(root, 4 /* SHOW_TEXT */);
    const range = doc.createRange();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!/\S/.test(node.nodeValue)) continue;
        const style = node.parentElement && view.getComputedStyle(node.parentElement);
        if (!style || style.visibility === "hidden") continue;
        range.selectNodeContents(node);
        for (const rect of range.getClientRects()) push(rect, inset);
    }

    for (const el of root.querySelectorAll(SOLID)) push(el.getBoundingClientRect());

    for (const frame of root.querySelectorAll("iframe")) {
        const rect = frame.getBoundingClientRect();
        let inner = null;
        try { inner = frame.contentDocument; } catch { /* 跨域 */ }
        if (!inner?.body) { push(rect); continue; }
        // iframe 内的坐标以它自己的视口为原点；外面套了 transform: scale 时按比例换算。
        const k = frame.offsetWidth ? rect.width / frame.offsetWidth : 1;
        const left = rect.left + frame.clientLeft * k;
        const top = rect.top + frame.clientTop * k;
        gather(inner.body, dx - left * zoom, dy - top * zoom, zoom * k, out, inset);
    }
}

/**
 * 阅读长度为软目标，分界线必须落在完整行框之间，整块内容可单独超长。
 * 硬件上限内没有安全切点时返回 null，由调用方降低倍率重试。
 */
export function planSlices(height, maxHeight, obstacles, readingHeight = maxHeight) {
    const target = Math.min(maxHeight, readingHeight);
    if (height <= target) return [{ top: 0, bottom: height }];
    const gaps = [];
    for (let i = 0; i + 1 < obstacles.length; i++) {
        const top = obstacles[i].bottom;
        const bottom = obstacles[i + 1].top;
        const mid = Math.round((top + bottom) / 2);
        if (top < mid && mid < bottom) gaps.push({ mid, size: bottom - top });
    }
    const slices = [];
    let start = 0;
    let cursor = 0;
    while (height - start > target) {
        const remaining = height - start;
        const ideal = remaining / Math.ceil(remaining / target);
        const limit = Math.min(maxHeight, ideal * 1.18);
        while (cursor < gaps.length && gaps[cursor].mid <= start) cursor++;
        let cut = 0;
        let best = -Infinity;
        for (let i = cursor; i < gaps.length; i++) {
            const { mid, size } = gaps[i];
            const span = mid - start;
            if (span > limit) break;
            // 优先段间空白，避免末张只剩一行。
            if (remaining <= maxHeight && remaining - span < target * 0.25) break;
            const score = Math.min(size * 4, ideal * 0.18) - Math.abs(span - ideal);
            if (score > best) { best = score; cut = mid; }
        }
        if (!cut) {
            const next = gaps[cursor]?.mid;
            if (remaining <= maxHeight && (!next || height - next < target * 0.25)) break;
            if (!next || next - start > maxHeight) return null;
            cut = next;
        }
        slices.push({ top: start, bottom: cut });
        start = cut;
    }
    slices.push({ top: start, bottom: height });
    return slices;
}
