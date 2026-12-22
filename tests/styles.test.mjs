import assert from "node:assert/strict";
import test from "node:test";
import { activeMaskTerms, buildMaskRegex, renameAliasKey, visibleAliases } from "../styles.js";

test("English masking is case-insensitive with whole-word boundary and preserves full-name matching", () => {
    const rx = buildMaskRegex(["Talia", "Galatea"]);
    assert.ok(rx);
    assert.equal(
        "Hello Talia, talia, TALIA, Talia's tea, Galatea and Italia or Talian!".replace(rx, "[M]"),
        "Hello [M], [M], [M], [M]'s tea, [M] and Italia or Talian!",
    );

    const fullRx = buildMaskRegex(["Talia Tang"]);
    assert.equal(
        "Talia Tang met Talia and Tang yesterday.".replace(fullRx, "[M]"),
        "[M] met Talia and Tang yesterday.",
    );
});

test("CJK nicknames match as substrings and longest terms win first", () => {
    const terms = activeMaskTerms("Talia", [
        { id: "1", text: "塔塔", scope: "global", charKey: "" },
        { id: "2", text: "小塔塔", scope: "char", charKey: "char:shen.png", charLabel: "沈玘言" },
        { id: "3", text: "Galatea", scope: "char", charKey: "char:shen.png", charLabel: "沈玘言" },
        { id: "4", text: "Gala", scope: "char", charKey: "char:shen.png", charLabel: "沈玘言" },
        { id: "5", text: "OtherNick", scope: "char", charKey: "char:other.png", charLabel: "Other" },
    ], "char:shen.png");
    assert.deepEqual(terms, ["Galatea", "Talia", "Gala", "小塔塔", "塔塔"]);

    const rx = buildMaskRegex(terms);
    assert.equal(
        "沈玘言唤你小塔塔，又叫了一声塔塔和Galatea，没有提到OtherNick。".replace(rx, "[M]"),
        "沈玘言唤你[M]，又叫了一声[M]和[M]，没有提到OtherNick。",
    );
});

test("per-character aliases follow a renamed character and leave the others alone", () => {
    const aliases = [
        { id: "g1", text: "塔塔", scope: "global", charKey: "" },
        { id: "c1", text: "Galatea", scope: "char", charKey: "char:shen.png", charLabel: "沈玘言" },
        { id: "c2", text: "Tang", scope: "char", charKey: "char:other.png", charLabel: "Other" },
    ];
    const moved = renameAliasKey(aliases, "char:shen.png", "char:shen1.png");
    assert.deepEqual(visibleAliases(moved, "char:shen1.png").map((a) => a.text), ["塔塔", "Galatea"]);
    assert.deepEqual(visibleAliases(moved, "char:shen.png").map((a) => a.text), ["塔塔"]);
    assert.deepEqual(visibleAliases(moved, "char:other.png").map((a) => a.text), ["塔塔", "Tang"]);
});

test("per-character aliases stay isolated from other characters while global aliases apply everywhere", () => {
    const aliases = [
        { id: "g1", text: "塔塔", scope: "global", charKey: "" },
        { id: "c1", text: "Galatea", scope: "char", charKey: "char:shen.png", charLabel: "沈玘言" },
    ];
    assert.deepEqual(visibleAliases(aliases, "char:shen.png").map((a) => a.text), ["塔塔", "Galatea"]);
    assert.deepEqual(visibleAliases(aliases, "char:raymond.png").map((a) => a.text), ["塔塔"]);
});
