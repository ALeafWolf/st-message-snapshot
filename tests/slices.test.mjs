import test from "node:test";
import assert from "node:assert/strict";
import { planSlices } from "../slices.js";

const lines = Array.from({ length: 100 }, (_, i) => ({ top: i * 24, bottom: i * 24 + 18 }));

test("reading length is optional and independent of the canvas limit", () => {
    const whole = [{ top: 0, bottom: 2400 }];
    assert.deepEqual(planSlices(2400, 3000, lines), whole);
    assert.deepEqual(planSlices(2400, 3000, lines, Infinity), whole);
    assert.ok(planSlices(2400, 3000, lines, 600).length > 1);
    assert.ok(planSlices(2400, 1000, lines, Infinity).length > 1);
});

test("slices cover every row exactly once and cuts stay in gaps", () => {
    for (const limit of [300, 480, 721, 3200]) {
        for (const target of [200, 600, Infinity]) {
            const pages = planSlices(2400, limit, lines, target);
            let end = 0;
            for (const { top, bottom } of pages) {
                assert.equal(top, end);
                assert.ok(bottom > top && bottom - top <= limit);
                assert.ok(!lines.some(line => line.top <= bottom && bottom <= line.bottom));
                end = bottom;
            }
            assert.equal(end, 2400);
        }
    }
});

test("prefer paragraph breaks near a balanced split", () => {
    const paragraphs = lines.filter((_, i) => i !== 48);
    assert.equal(planSlices(2400, 2000, paragraphs, 1200)[0].bottom, 1161);
});

test("an indivisible panel may exceed the target but never the hard limit", () => {
    const panel = [{ top: 0, bottom: 1200 }];
    assert.deepEqual(planSlices(1200, 1500, panel, 500), panel);
    assert.equal(planSlices(1200, 1000, panel, 500), null);
    const narrowGap = [{ top: 0, bottom: 590.75 }, { top: 591, bottom: 1200 }];
    assert.equal(planSlices(1200, 800, narrowGap, 600), null);
});

test("tight lines only split with the inset fallback", () => {
    // 22px line boxes every 20px: full boxes overlap and merge into one block.
    const merged = [{ top: 0, bottom: 2002 }];
    assert.equal(planSlices(2002, 1000, merged, 600), null);
    const inset = Array.from({ length: 100 }, (_, i) => ({ top: i * 20 + 3.3, bottom: i * 20 + 18.7 }));
    const pages = planSlices(2002, 1000, inset, 600);
    assert.ok(pages.length > 1);
    for (const { bottom } of pages.slice(0, -1)) {
        assert.ok(!inset.some(line => line.top <= bottom && bottom <= line.bottom));
    }
});
