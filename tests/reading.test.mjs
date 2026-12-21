import assert from "node:assert/strict";
import test from "node:test";
import { readingBrowser } from "./reading-browser.mjs";

// Set CHROME_BIN for a nonstandard browser path. MSS_CHROME_NO_SANDBOX=1 supports
// running the local fixture inside an environment that already isolates Chromium.
const fixture = `<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/style.css">
<style>
    body {
        --SmartThemeBlurTintColor: #141a28;
        --SmartThemeBodyColor: #e6e9f2;
        --SmartThemeQuoteColor: #c6d3ec;
        --SmartThemeBorderColor: #eee;
        margin:0; font:16px/1.5 sans-serif; background:#121726; color:#e6e9f2;
    }
    #chat, #form_sheld, #composer { width:min(100%, 540px); }
    #chat { height:365px; overflow:auto; }
    #chat > .mes { position:relative; padding:10px 24px 12px 42px; }
    .mes_snapshot { width:24px; height:24px; }
    #send_form, .auto-rewrite-buttons { display:flex; min-height:32px; }
    #form_sheld button { width:80px; height:68px; min-width:60px; min-height:54px; padding:20px; }
    #form_sheld button i { font-size:36px; line-height:2; }
    p { margin:0 0 14px; }
</style>
<div id="chat">
    <div class="mes" id="old" mesid="0"><div class="mes_block"><div class="mes_text"><p>Older reply</p></div></div></div>
    <div class="mes" id="latest" mesid="1">
        <div class="mes_block">
            <div class="extraMesButtons"></div>
            <div class="mes_text">
                <p id="first">Selected first paragraph.</p>
                <p id="second">Unselected second paragraph.</p>
            </div>
        </div>
    </div>
</div>
<div id="form_sheld">
    <form id="send_form"><div id="nonQRFormItems"><div id="leftSendForm"></div></div></form>
</div>
<script>
    const $ = selector => document.querySelector(selector);
    const params = new URLSearchParams(location.search);
    const settingKey = "mss-test-extension-settings";
    if (params.get("mode") === "enabled") localStorage.setItem("messageSnapshot.reading", "1");
    if (params.get("mode") === "default") {
        localStorage.removeItem("messageSnapshot.reading");
        localStorage.removeItem("messageSnapshot.hideDock");
        sessionStorage.removeItem(settingKey);
    }
    if (params.get("rewrite")) {
        $("#send_form").insertAdjacentHTML("beforeend", '<div class="auto-rewrite-actions"><div class="auto-rewrite-row"><div class="auto-rewrite-buttons"></div></div></div>');
    }
    if (params.get("composer") === "fallback") $("#form_sheld").id = "composer";
    if (params.get("composer") === "nested") {
        const wrapper = document.createElement("div");
        $("#form_sheld").append(wrapper);
        wrapper.append($("#send_form"));
    }
    if (params.get("chat") === "absent") {
        $("#chat").id = "messages";
        $(".extraMesButtons").innerHTML = '<button type="button" class="mes_snapshot"></button>';
    }
    if (params.get("long")) {
        for (let i = 1; i <= 100; i++) {
            const paragraph = document.createElement("p");
            paragraph.textContent = "Paragraph " + i + ". The gallery presents the images in their original reading order.";
            $("#latest .mes_text").append(paragraph);
        }
    }
    if (params.get("legacy")) sessionStorage.setItem(settingKey, JSON.stringify({messageSnapshot:{pickFirst:true}}));
    window.context = {
        extensionSettings:JSON.parse(sessionStorage.getItem(settingKey) || "{}"),
        getCurrentLocale:() => params.get("locale") || "en",
        saveSettingsDebounced() { sessionStorage.setItem(settingKey, JSON.stringify(this.extensionSettings)); },
    };
    window.SillyTavern = { getContext:() => window.context };
    window.downloads = [];
    const filesByUrl = new Map();
    const createObjectURL = URL.createObjectURL.bind(URL);
    const revokeObjectURL = URL.revokeObjectURL.bind(URL);
    URL.createObjectURL = blob => {
        const url = createObjectURL(blob);
        if (blob instanceof File) filesByUrl.set(url, blob);
        return url;
    };
    URL.revokeObjectURL = url => {
        filesByUrl.delete(url);
        revokeObjectURL(url);
    };
    const anchorClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
        if (!this.download) return anchorClick.call(this);
        const file = filesByUrl.get(this.href);
        downloads.push({ name:this.download, type:file?.type, lastModified:file?.lastModified,
            time:performance.now(), progress:$('.mss-pick-save-confirm, .mss-save')?.textContent,
            pickerProgress:$('.mss-pick-save-confirm')?.textContent });
    };
    window.rendered = [];
    new MutationObserver(records => {
        for (const { addedNodes } of records) for (const element of addedNodes) {
            if (element.shadowRoot && element.inert) rendered.push(element.shadowRoot.querySelector("div").textContent);
        }
    }).observe(document.body, { childList:true });
    function point(selector) {
        const rect = $(selector).getBoundingClientRect();
        return { x:Math.round(rect.left + rect.width / 2),
            y:Math.round(selector === "#chat" ? rect.bottom - 15 : rect.top + rect.height / 2) };
    }
    function tap(selector, { from = selector, down = {}, click = {}, between } = {}) {
        const target = $(selector);
        const opts = { bubbles:true, composed:true, button:0, detail:1, clientX:100, clientY:50 };
        $(from).dispatchEvent(new PointerEvent("pointerdown", { ...opts, isPrimary:true, ...down }));
        between?.();
        target.dispatchEvent(new MouseEvent("click", { ...opts, ...click }));
    }
</script>
<script type="module">
    import "/index.js";
    window.ready = true;
</script>`;

const layer = "$('.mss-reading-layer')";
const hidden = layer + ".inert";
const count = "$('.mss-reading-camera').dataset.count";
const eraser = "$('.mss-reading-clear').disabled";
const check = ".mss-reading-check";
const imageReady = "$('.mss-preview img')?.complete && $('.mss-preview img').naturalWidth > 0 && !$('.mss-busy')";
const shown = selector => "Boolean($(" + JSON.stringify(selector) + ")?.checkVisibility({visibilityProperty:true}))";

test("Gallery Editorial and reading camera in Chromium", { timeout:90_000 }, async t => {
    const { load, click, run, until, point, send } = await readingBrowser(t, fixture);
    const show = async () => {
        await click("#first");
        assert.equal(await run(hidden), false);
        await until("document.elementFromPoint(...Object.values(point('" + check + "')))?.matches('" + check + "')");
    };
    const picker = async () => {
        await run("$('.mss-back').click()");
        await until("$('.mss-picker')");
    };
    const previewSwitches = "['.mss-reading-toggle', '.mss-hide-dock'].map(selector => $(selector).checked)";
    const escape = () => send("Input.dispatchKeyEvent", { type:"keyDown", key:"Escape", code:"Escape", windowsVirtualKeyCode:27 });
    const returnToPreview = async () => {
        await click(".mss-pick-footer [data-act=back]");
        await until(imageReady);
    };
    const parameter = (key, value) => '[data-option="' + key + '"][value="' + value + '"]';
    const refresh = async action => {
        await run("window.priorImage = $('.mss-preview img')");
        await action();
        await until(imageReady + " && priorImage !== $('.mss-preview img')");
    };

    await t.test("desktop dual columns, segmented controls and real output settings", async () => {
        await send("Emulation.setDeviceMetricsOverride", { width:1280, height:860, deviceScaleFactor:1, mobile:false });
        await load("default", { long:true, legacy:true });
        await click(".mes_snapshot");
        await until(imageReady);
        assert.deepEqual(await run(`[
            getComputedStyle($('.mss-dialog')).display, getComputedStyle($('.mss-panel')).width,
            $('.mss-stage').getBoundingClientRect().right === $('.mss-panel').getBoundingClientRect().left,
            Boolean($('.mss-panel .mss-save')), Boolean($('.mss-stage .mss-preview')),
            getComputedStyle($('.mss-dialog')).borderTopWidth,
            Boolean($('.mss-copy, .mss-share, .mss-pick-first, .mss-controls select, .mss-picker'))]`),
        ["grid", "292px", true, true, true, "0px", false]);
        const canvasBackground = "getComputedStyle($('.mss-preview')).backgroundImage";
        assert.match(await run(canvasBackground), /^radial-gradient/);
        assert.equal(await run("Object.hasOwn(context.extensionSettings.messageSnapshot, 'pickFirst')"), false);
        assert.equal(await run(shown(".mss-zip")), true);
        assert.match(await run("$('.mss-page figcaption').textContent"), /^01 \/ \d{2,}$/);
        assert.equal(await run(`{
            const page = $('.mss-page');
            page.querySelector('figcaption').getBoundingClientRect().bottom < page.querySelector('img').getBoundingClientRect().top;
        }`), true);
        assert.equal(await run("document.querySelectorAll('.mss-page').length > 1"), true);
        await refresh(() => click(".mss-auto-split"));
        assert.equal(await run("document.querySelectorAll('.mss-page').length"), 1);
        assert.equal(await run(shown(".mss-zip")), false);
        await refresh(() => click(parameter("scale", "1")));
        assert.equal(await run("$('.mss-preview img').naturalWidth"), await run("Number($('#mss-width-slider').value)"));

        const adjust = (selector, value) => run(`{
            const slider = $(${JSON.stringify(selector)});
            slider.value = ${value};
            slider.dispatchEvent(new Event('input', {bubbles:true}));
        }`);
        await refresh(() => adjust("#mss-quality-slider", 75));
        assert.equal(await run("$('.mss-quality output').value"), "75");
        assert.equal(await run("context.extensionSettings.messageSnapshot.quality"), 75);
        assert.equal(await run("Object.hasOwn(context.extensionSettings.messageSnapshot, 'pickFirst')"), false);
        await refresh(() => adjust("#mss-width-slider", 365));
        assert.equal(await run("$('.mss-preview img').naturalWidth"), 365);
        await refresh(() => click('[data-width="phone"]'));
        assert.equal(await run("$('.mss-preview img').naturalWidth"), 420);
        await refresh(() => click('[data-width="original"]'));
        assert.equal(await run("$('.mss-preview img').naturalWidth"), await run("$('#latest .mes_block').offsetWidth + 32"));

        const formatType = "filesByUrl.get($('.mss-preview img').src).type";
        assert.equal(await run("$(" + JSON.stringify(parameter("background", "transparent")) + ").disabled"), true);
        await refresh(() => click(parameter("format", "png")));
        assert.equal(await run(formatType), "image/png");
        assert.equal(await run(shown(".mss-quality")), false);
        await refresh(() => click(parameter("background", "transparent")));
        assert.equal(await run("$('.mss-preview').dataset.bg"), "transparent");
        assert.match(await run("getComputedStyle($('.mss-preview')).backgroundImage"), /conic-gradient/);
        assert.equal(await run(`(async () => {
            const bitmap = await createImageBitmap(filesByUrl.get($('.mss-preview img').src));
            const { width, height } = bitmap;
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 1;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(bitmap, width - 1, height - 1, 1, 1, 0, 0, 1, 1);
            bitmap.close();
            return ctx.getImageData(0, 0, 1, 1).data[3];
        })()`), 0);
        await refresh(() => click(parameter("format", "jpeg")));
        assert.equal(await run(formatType), "image/jpeg");
        assert.equal(await run("$('.mss-preview').dataset.bg"), "theme");
        assert.match(await run(canvasBackground), /^radial-gradient/);
        await refresh(() => click(parameter("format", "webp")));
        assert.equal(await run(formatType), "image/webp");
        assert.equal(await run("$('.mss-preview').dataset.bg"), "transparent");
        await refresh(() => click(parameter("background", "wallpaper")));
        assert.equal(await run("$('.mss-preview').dataset.bg"), "wallpaper");
        assert.match(await run(canvasBackground), /^radial-gradient/);
    });

    await t.test("the preview switches default off, persist independently and do not render again", async () => {
        await load("default", { legacy:true });
        assert.equal(await run("!$('.mss-reading-dock') && !" + layer), true);
        await click(".mes_snapshot");
        await until(imageReady);
        assert.deepEqual(await run(previewSwitches), [false, false]);
        assert.deepEqual(await run(`Array.from(document.querySelectorAll('.mss-controls input[role=switch]'), input =>
            [input.className, input.parentElement.textContent.trim()])`), [
            ["mss-auto-split", "Auto split"],
            ["mss-reading-toggle", "Select in chat"],
            ["mss-hide-dock", "Hide bottom quick bar"],
        ]);
        assert.equal(await run(`$('.mss-reading-toggle').parentElement.nextElementSibling === $('.mss-reading-help')
            && $('.mss-reading-help').nextElementSibling === $('.mss-hide-dock').parentElement`), true);
        assert.equal(await run("$('.mss-reading-help').textContent"), "Tap the message text to show checkboxes; tap again to hide.");
        await click(".mss-auto-split");
        await until(imageReady);
        await picker();
        assert.equal(await run("!$('.mss-picker :is(.mss-reading-toggle, .mss-hide-dock, .mss-pick-tools input)')"), true);
        await returnToPreview();
        assert.deepEqual(await run("[$('.mss-back').textContent.trim(), $('.mss-auto-split').checked]"), ["← Excerpts", false]);
        await run(`window.previewImage = $('.mss-preview img');
            window.previewChanges = 0;
            new MutationObserver(records => previewChanges += records.length).observe($('.mss-overlay'),
                {attributes:true, attributeFilter:['class']});
            new MutationObserver(records => previewChanges += records.length).observe($('.mss-preview'), {childList:true});`);
        await click(".mss-hide-dock");
        assert.equal(await run("localStorage.getItem('messageSnapshot.hideDock')"), "1");
        assert.equal(await run("localStorage.getItem('messageSnapshot.reading')"), null);
        await click(".mss-reading-toggle");
        assert.equal(await run("localStorage.getItem('messageSnapshot.reading')"), "1");
        assert.equal(await run(hidden), true);
        assert.equal(await run("!$('.mss-reading-dock')"), true);
        await click(".mss-hide-dock");
        assert.equal(await run("!!$('.mss-reading-dock')"), true);
        await click(".mss-hide-dock");
        assert.equal(await run("!$('.mss-reading-dock')"), true);
        assert.equal(await run(`new Promise(resolve => setTimeout(
            () => resolve(previewChanges === 0 && previewImage === $('.mss-preview img')), 250))`), true);
        await load("keep");
        assert.equal(await run(hidden), true);
        await click(".mes_snapshot");
        await until(imageReady);
        assert.deepEqual(await run(previewSwitches), [true, true]);
        assert.equal(await run("!$('.mss-reading-dock')"), true);
        await click(".mss-hide-dock");
        assert.equal(await run("localStorage.getItem('messageSnapshot.hideDock')"), "0");
        assert.equal(await run("!!$('.mss-reading-dock')"), true);
        await click(".mss-reading-toggle");
        assert.equal(await run("!$('.mss-reading-dock') && !" + layer), true);
        assert.equal(await run("localStorage.getItem('messageSnapshot.reading')"), "0");
        assert.equal(await run("localStorage.getItem('messageSnapshot.hideDock')"), "0");
    });

    await t.test("the dock is compact, centered above the composer and independent of chat scrolling", async () => {
        await load("enabled", { locale:"zh-cn", rewrite:true });
        const dock = "$('.mss-reading-dock')";
        assert.deepEqual(await run(`[${dock}.parentElement.id, ${dock}.nextElementSibling.id,
            ${dock}.dataset.capture, Boolean(${dock}.closest('#chat, #send_form, #leftSendForm, #nonQRFormItems, .auto-rewrite-actions')),
            Array.from($('.mss-reading-bar').children, child => child.className),
            $('.mss-reading-hint').textContent, getComputedStyle(${dock}).pointerEvents,
            getComputedStyle($('.mss-reading-bar')).pointerEvents]`), [
            "form_sheld", "send_form", "exclude", false,
            ["mss-reading-camera", "mss-reading-select-all", "mss-reading-clear", "mss-reading-sep", "mss-reading-hint"],
            "点击主楼正文部分可直接勾选需要截图的段落", "none", "auto",
        ]);
        assert.deepEqual(await run(`['.mss-reading-camera', '.mss-reading-select-all', '.mss-reading-clear'].map(selector => {
            const button = $(selector);
            const {width, height} = button.getBoundingClientRect();
            const {fontSize, lineHeight} = getComputedStyle(button.querySelector('i'));
            return [width, height, fontSize, lineHeight];
        })`), [[22, 22, "13px", "13px"], [22, 22, "13px", "13px"], [22, 22, "13px", "13px"]]);
        assert.deepEqual(await run(`['.mss-reading-dock', '.mss-reading-bar'].map(selector => {
            const style = getComputedStyle($(selector));
            return [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth];
        })`), Array.from({length:2}, () => ["0px", "0px", "0px", "0px"]));
        assert.equal(await run("$('.mss-reading-select-all').title"), "全选整楼");
        assert.equal(await run("getComputedStyle($('.mss-reading-clear')).cursor"), "default");
        assert.equal(await run(`{
            const bar = $('.mss-reading-bar').getBoundingClientRect();
            const host = $('#form_sheld').getBoundingClientRect();
            Math.abs(bar.left + bar.width / 2 - (host.left + host.width / 2)) < 1;
        }`), true);
        for (const state of [true, false]) {
            if (!state) await show();
            await click(".mss-reading-hint");
            await click(".mss-reading-dock");
            await run("tap('.mss-reading-dock'); tap('#first', { from:'.mss-reading-hint' })");
            assert.equal(await run(hidden), state);
        }
        await run("$('#latest').style.minHeight = '850px'");
        const dockRect = dock + ".getBoundingClientRect().toJSON()";
        const before = await run(dockRect);
        await run("$('#chat').scrollTop = 270");
        await until("$('#chat').scrollTop === 270");
        assert.deepEqual(await run(dockRect), before);
        await run("$('#send_form').replaceWith($('#send_form').cloneNode(true))");
        assert.equal(await run(`${dock}.nextElementSibling === $('#send_form')`), true);

        await load("enabled", { locale:"zh-tw", composer:"fallback" });
        assert.deepEqual(await run(`[${dock}.parentElement.id, ${dock}.nextElementSibling.id,
            $('.mss-reading-hint').textContent]`), ["composer", "send_form", "點擊主樓正文部分可直接勾選需要截圖的段落"]);
        await load("enabled", { composer:"nested" });
        assert.equal(await run(`${dock} === $('#form_sheld').firstElementChild`), true);
        assert.equal(await run("$('.mss-reading-hint').textContent"), "Tap the latest reply text to toggle paragraph checkboxes");
    });

    await t.test("select all synchronously marks the entire reply without showing the checkboxes", async () => {
        await load();
        await run(`$('#latest .mes_text').insertAdjacentHTML('beforeend', '<p>New third paragraph.</p>');
            $('.mss-reading-select-all').click();`);
        for (let attempt = 0; attempt < 2; attempt++) {
            assert.deepEqual(await run(`[${hidden}, ${count}, ${eraser},
                $('.mss-reading-select-all').getAttribute('aria-pressed')]`), [true, "3", false, "true"]);
            await click(".mss-reading-select-all");
        }
        await click(".mss-reading-camera");
        await until(imageReady);
        assert.match(await run("rendered[0]"), /^Selected first paragraph\.\s*Unselected second paragraph\.\s*New third paragraph\.$/);
        await click(".mss-panel .mss-close");
        assert.deepEqual(await run(`[${hidden}, ${count}, ${eraser}, $('.mss-reading-select-all').getAttribute('aria-pressed')]`),
            [true, null, true, "false"]);
    });

    await t.test("preview controls and the dock fit a narrow viewport, and the reading switches require chat", async () => {
        await send("Emulation.setDeviceMetricsOverride", { width:320, height:650, deviceScaleFactor:1, mobile:true });
        try {
            await load();
            assert.equal(await run(`{
                const bar = $('.mss-reading-bar').getBoundingClientRect();
                const hint = $('.mss-reading-hint').getBoundingClientRect();
                bar.left >= 0 && bar.right <= innerWidth && hint.height > 16;
            }`), true);
            await click(".mes_snapshot");
            await until(imageReady);
            assert.equal(await run(shown(".mss-panel")), false);
            await click(".mss-options");
            assert.equal(await run(`{
                const controls = $('.mss-controls');
                const bounds = controls.getBoundingClientRect();
                const labels = Array.from(controls.querySelectorAll('input[type=checkbox]'), input => input.parentElement.getBoundingClientRect());
                labels.every(label => label.left >= bounds.left && label.right <= bounds.right)
                    && labels[0].top < labels[2].top && $('.mss-reading-help').clientWidth > 0;
            }`), true);
        } finally {
            await send("Emulation.clearDeviceMetricsOverride");
        }
        await load("default", { chat:"absent" });
        await click(".mes_snapshot");
        await until(imageReady);
        assert.deepEqual(await run(`[${shown(".mss-reading-toggle")}, ${shown(".mss-hide-dock")},
            ${shown(".mss-auto-split")}, Boolean($('.mss-reading-dock'))]`), [false, false, true, false]);
    });

    await t.test("mobile preview opens and closes the shared options sheet and saves a single image", async () => {
        await send("Emulation.setDeviceMetricsOverride", { width:390, height:844, deviceScaleFactor:1, mobile:true });
        try {
            await load("default", { locale:"zh-cn" });
            await click(".mes_snapshot");
            await until(imageReady);
            assert.deepEqual(await run(`[$('.mss-options').textContent, $('.mss-summary').textContent,
                $('.mss-save').textContent, ${shown(".mss-panel")},
                ${shown(".mss-zip")}, ${shown(".mss-open-pick-save")}, Boolean($('.mss-copy, .mss-share'))]`),
            ["功能和参数", "JPEG · 2× · 356px · 自动分图", "保存图片", false, false, false, false]);
            assert.equal(await run("$('.mss-preview').clientHeight / $('.mss-dialog').clientHeight > .75"), true);
            await click(".mss-options");
            await until("getComputedStyle($('.mss-panel')).transform === 'none'");
            assert.deepEqual(await run(`[$('.mss-options-title').textContent, $('.mss-collapse').textContent,
                $('.mss-options').getAttribute('aria-expanded'), $('.mss-stage').inert, $('.mss-panel').inert]`),
            ["功能和参数", "收起", "true", true, false]);
            assert.equal(await run(`{
                const {top, bottom, height} = $('.mss-panel').getBoundingClientRect();
                top > innerHeight * .3 && bottom === innerHeight && height < innerHeight * .7;
            }`), true);
            await refresh(() => click(parameter("scale", "3")));
            assert.match(await run("$('.mss-summary').textContent"), /JPEG · 3× · 356px · 自动分图/);
            await click(".mss-collapse");
            await until("!(" + shown(".mss-panel") + ")");
            await click(".mss-options");
            await until("getComputedStyle($('.mss-panel')).transform === 'none'");
            for (const type of ["mousePressed", "mouseReleased"]) {
                await send("Input.dispatchMouseEvent", { type, x:180, y:110, button:"left", clickCount:1 });
            }
            await until("!(" + shown(".mss-panel") + ")");
            assert.equal(await run("$('.mss-options').getAttribute('aria-expanded')"), "false");
            await click(".mss-save");
            assert.deepEqual(await run("downloads.map(({name,type}) => [name,type])"), [["message #1.jpg", "image/jpeg"]]);
            assert.equal(await run("$('.mss-save').textContent"), "保存图片");
            await click(".mss-back");
            await until("$('.mss-picker')");
            assert.equal(await run(`{
                const picker = $('.mss-picker').getBoundingClientRect();
                const back = $('.mss-pick-footer [data-act=back]').getBoundingClientRect();
                picker.left >= 0 && picker.right <= innerWidth && back.bottom <= picker.bottom;
            }`), true);
            await returnToPreview();
            await load("default", { locale:"zh-tw" });
            await click(".mes_snapshot");
            await until(imageReady);
            assert.equal(await run("$('.mss-options').textContent"), "功能與參數");
            assert.equal(await run("$('.mss-reading-help').textContent"), "單擊正文部分，左側出現勾選框，再次單擊隱藏");
        } finally {
            await send("Emulation.clearDeviceMetricsOverride");
        }
    });

    await t.test("mobile saves selected thumbnails and the full batch in original order", async () => {
        await send("Emulation.setDeviceMetricsOverride", { width:390, height:844, deviceScaleFactor:1, mobile:true });
        try {
            await load("default", { locale:"zh-cn", long:true });
            await click(".mes_snapshot");
            await until(imageReady);
            const total = await run("document.querySelectorAll('.mss-page').length");
            assert.ok(total >= 5);
            assert.deepEqual(await run(`[$('.mss-save').textContent, $('.mss-open-pick-save').textContent,
                ${shown(".mss-zip")}, Boolean($('.mss-copy, .mss-share'))]`), ["全部保存", "逐张存", false, false]);
            await click(".mss-open-pick-save");
            const cardDetails = await run(`Array.from(document.querySelectorAll('.mss-save-card'), (card, index) => [
                card.querySelector('.mss-save-card-number').textContent, card.getAttribute('aria-pressed'),
                card.querySelector('img').src === document.querySelectorAll('.mss-page img')[index].src,
                getComputedStyle(card.querySelector('img')).objectPosition
            ])`);
            assert.deepEqual(cardDetails, Array.from({ length:total }, (_, i) => [String(i + 1), "true", true, "50% 0%"]));
            assert.equal(await run("getComputedStyle($('.mss-pick-save-grid')).gridTemplateColumns.split(' ').length"), 2);
            assert.equal(await run("$('.mss-pick-save-head h2').textContent"), "选择要保存的图片");
            assert.equal(await run("$('.mss-pick-save-count').textContent"), `已选 ${total} / ${total} 张`);

            for (const dismiss of [
                () => click(".mss-pick-save-back"), () => click(".mss-pick-save-close"), escape,
            ]) {
                await dismiss();
                assert.equal(await run("!$('.mss-pick-save') && " + imageReady), true);
                await click(".mss-open-pick-save");
            }
            await click('[data-save-pick="clear"]');
            assert.deepEqual(await run("[$('.mss-pick-save-order').textContent, $('.mss-pick-save-confirm').disabled]"),
                ["请至少选择 1 张图片", true]);
            await click('[data-save-pick="all"]');
            assert.equal(await run("document.querySelectorAll('.mss-save-card[aria-pressed=true]').length"), total);
            await click('[data-save-pick="clear"]');
            for (const index of [5, 1, 3]) {
                const selector = ".mss-save-card:nth-child(" + index + ")";
                await run("$( " + JSON.stringify(selector) + ").scrollIntoView({block:'nearest'})");
                await click(selector);
            }
            assert.deepEqual(await run("[$('.mss-pick-save-count').textContent, $('.mss-pick-save-order').textContent, $('.mss-pick-save-confirm').textContent]"),
                [`已选 3 / ${total} 张`, "保存顺序：1、3、5", "按序保存（3 张）"]);
            await click(".mss-pick-save-confirm");
            assert.equal(await run("$('.mss-pick-save-confirm').disabled && $('.mss-save').disabled"), true);
            assert.equal(await run("$('.mss-pick-save-confirm').click(); downloads.length"), 1);
            await until("downloads.length === 3 && !$('.mss-pick-save')");

            const indices = records => records.map(({name}) => Number(name.match(/-(\d+)\.\w+$/)[1]));
            const verifyInterval = records => {
                for (let i = 1; i < records.length; i++) assert.ok(records[i].time - records[i - 1].time >= 495);
            };
            const chosen = await run("downloads.slice()");
            assert.deepEqual(indices(chosen), [1, 3, 5]);
            assert.deepEqual(chosen.map(entry => entry.lastModified - chosen[0].lastModified), [0, 2000, 4000]);
            assert.deepEqual(chosen.map(entry => entry.pickerProgress), ["保存中 1 / 3…", "保存中 2 / 3…", "保存中 3 / 3…"]);
            verifyInterval(chosen);
            assert.equal(await run("!$('.mss-save').disabled && " + imageReady), true);

            await run("downloads.length = 0");
            await click(".mss-save");
            await until("downloads.length === " + total + " && !$('.mss-save').disabled");
            const all = await run("downloads.slice()");
            const order = Array.from({length:total}, (_, index) => index + 1);
            assert.deepEqual(indices(all), order);
            assert.deepEqual(all.map(entry => entry.lastModified - all[0].lastModified), order.map(i => (i - 1) * 1000));
            assert.deepEqual(all.map(entry => entry.progress), order.map(i => `保存中 ${i} / ${total}…`));
            verifyInterval(all);
            // The same preview switches output actions at the exact breakpoint.
            await send("Emulation.setDeviceMetricsOverride", { width:768, height:844, deviceScaleFactor:1, mobile:false });
            assert.equal(await run(shown(".mss-zip")), false);
            await send("Emulation.setDeviceMetricsOverride", { width:769, height:844, deviceScaleFactor:1, mobile:false });
            await until(shown(".mss-zip"));
            assert.equal(await run(shown(".mss-open-pick-save")), false);
        } finally {
            await send("Emulation.clearDeviceMetricsOverride");
        }
    });

    await t.test("Back discards temporary picker edits and restores excerpts, auto split and width", async () => {
        await load("default");
        await click(".mes_snapshot");
        await until(imageReady);
        await picker();
        assert.deepEqual(await run(`Array.from($('.mss-pick-footer').children, button => button.dataset.act)`),
            ["back", "full", "generate"]);
        assert.equal(await run("$('.mss-pick-footer button').textContent"), "Back");
        await run(`{
            const text = $('.mss-pick-row > span').firstChild;
            getSelection().setBaseAndExtent(text, 0, text, 8);
        }`);
        await until("!$('[data-act=add]').disabled");
        await click("[data-act=add]");
        await click("[data-act=generate]");
        await until(imageReady);
        assert.deepEqual(await run("rendered"), ["Selected"]);
        await click(".mss-auto-split");
        await until(imageReady);
        await click('[data-width="phone"]');
        await until(imageReady);
        const priorImage = await run("[$('.mss-preview img').naturalWidth, $('.mss-preview img').naturalHeight]");
        await picker();
        assert.equal(await run("$('.mss-pick-row mark').textContent"), "Selected");
        await click(".mss-pick-row:nth-child(1) input");
        await click(".mss-pick-row:nth-child(2) input");
        assert.deepEqual(await run("Array.from(document.querySelectorAll('.mss-pick-row mark'), mark => mark.textContent)"),
            ["Unselected second paragraph."]);
        await returnToPreview();
        assert.deepEqual(await run(`[$('.mss-back').textContent.trim(), $('.mss-auto-split').checked,
            $('#mss-width-slider').value, rendered.at(-1)]`), ["← Reselect", false, "420", "Selected"]);
        assert.deepEqual(await run("[$('.mss-preview img').naturalWidth, $('.mss-preview img').naturalHeight]"), priorImage);
        await picker();
        assert.deepEqual(await run("Array.from(document.querySelectorAll('.mss-pick-row input'), input => input.checked)"),
            [true, false]);
        assert.equal(await run("$('.mss-pick-row input').indeterminate"), true);
    });

    await t.test("Back opens the full preview from either camera and picker dismissals close it entirely", async () => {
        await load("default", { locale:"zh-cn" });
        await click(".mes_snapshot");
        await until(imageReady);
        const labels = await run(`['.mss-auto-split', '.mss-reading-toggle', '.mss-hide-dock'].map(selector =>
            $(selector).parentElement.textContent.trim())`);
        assert.deepEqual(labels, ["自动分图", "边读边选", "隐藏下方菜单便捷按钮"]);
        assert.equal(await run("$('.mss-reading-help').textContent"), "单击正文部分，左侧出现勾选框，再次单击隐藏");
        await click(".mss-reading-toggle");
        await click(".mss-panel .mss-close");
        for (const camera of [".mes_snapshot", ".mss-reading-camera"]) {
            await click(camera);
            if (camera === ".mes_snapshot") {
                await until(imageReady);
                assert.equal(await run("!$('.mss-picker')"), true);
                await picker();
            }
            await until("$('.mss-picker')");
            assert.equal(await run("$('.mss-pick-footer button').textContent"), "返回");
            await click(".mss-pick-row input");
            await returnToPreview();
            assert.deepEqual(await run("[$('.mss-back').textContent.trim(), $('.mss-auto-split').checked, rendered.length]"),
                ["← 选段", true, 0]);
            assert.deepEqual(await run(previewSwitches), [true, false]);
            await click(".mss-panel .mss-close");
        }
        for (const dismiss of [
            () => click(".mss-pick-head button"),
            escape,
            async () => {
                for (const type of ["mousePressed", "mouseReleased"]) {
                    await send("Input.dispatchMouseEvent", { type, x:2, y:2, button:"left", clickCount:1 });
                }
            },
        ]) {
            await click(".mss-reading-camera");
            await until("$('.mss-picker')");
            await dismiss();
            assert.equal(await run("!$('.mss-overlay')"), true);
        }
        await click(".mss-reading-camera");
        await until("$('.mss-picker')");
        await returnToPreview();
        await picker();
        await click(".mss-pick-head button");
        assert.equal(await run("!$('.mss-overlay')"), true);
    });

    await t.test("default hidden controls are inert, and desktop and touch taps toggle the latest reply", async () => {
        await load();
        await until("$('" + check + "')");
        assert.deepEqual(await run("["
            + hidden + ", " + layer + ".getAttribute('aria-hidden'), getComputedStyle(" + layer + ").opacity, "
            + "getComputedStyle($('" + check + "')).pointerEvents]"), [true, "true", "0", "none"]);
        assert.equal(await run("$('" + check + "').focus(); document.activeElement === $('" + check + "')"), false);
        assert.equal(await run("document.elementFromPoint(...Object.values(point('" + check + "')))?.matches('" + check + "')"), false);
        await click("#old p");
        assert.equal(await run(hidden), true);
        // Change geometry and tap in the same task, before a resize observer can run.
        assert.equal(await run("{ const oldTop = $('" + check + "').style.top; "
            + "$('#first').style.marginTop = '20px'; tap('#first'); $('" + check + "').style.top !== oldTop }"), true);
        assert.equal(await run(layer + ".getAttribute('aria-hidden')"), "false");
        await click("#chat");
        assert.equal(await run(hidden), true);
        await send("Emulation.setTouchEmulationEnabled", { enabled:true });
        try {
            for (const [selector, expected] of [["#first", false], ["#chat", true]]) {
                const location = await point(selector);
                await send("Input.dispatchTouchEvent", { type:"touchStart", touchPoints:[location] });
                await send("Input.dispatchTouchEvent", { type:"touchEnd", touchPoints:[] });
                await until(hidden + " === " + expected);
            }
        } finally {
            await send("Emulation.setTouchEmulationEnabled", { enabled:false });
        }
    });

    await t.test("only the selected excerpt reaches the preview, with reselect and close restoring visibility", async () => {
        await load();
        await show();
        await click(check);
        assert.deepEqual(await run("[" + hidden + ", " + count + ", " + eraser + "]"), [false, "1", false]);
        await click("#second");
        assert.deepEqual(await run("[" + hidden + ", " + count + ", " + eraser + "]"), [true, "1", false]);
        assert.equal(await run("$('" + check + "').getAttribute('aria-checked')"), "true");
        await click(".mss-reading-camera");
        await until(imageReady);
        assert.deepEqual(await run("rendered"), ["Selected first paragraph."]);
        await click(".mss-back");
        assert.deepEqual(await run("[" + hidden + ", " + count + ", Boolean($('.mss-overlay'))]"), [false, "1", false]);
        await click(".mss-reading-camera");
        await until(imageReady);
        await click(".mss-panel .mss-close");
        assert.deepEqual(await run("[" + hidden + ", " + count + ", " + eraser + ", Boolean($('.mss-overlay'))]"),
            [true, null, true, false]);
    });

    await t.test("interactive elements, gestures and open popups cannot toggle the layer", async () => {
        await load("enabled", { rewrite:true });
        await show();
        const controls = [
            '<a>link</a>', '<button>button</button>', '<img alt="image">', '<details><summary><span>fold</span></summary></details>',
            '<div style="cursor:pointer"><span>custom</span></div>', '<div tabindex="0"><span>focusable</span></div>',
            '<div role="switch"><span>switch</span></div>', '<div onclick=""><span>handler</span></div>',
            '<div class="mes_reasoning_header"><span>reasoning</span></div>', '<div contenteditable=""><span>editable</span></div>',
        ];
        for (const control of controls) {
            await run("{ $('#latest .mes_text').insertAdjacentHTML('beforeend', " + JSON.stringify(control) + "); "
                + "const node = $('#latest .mes_text').lastElementChild; node.id = 'control'; "
                + "tap(node.querySelector('span') ? '#control span' : '#control'); node.remove() }");
            assert.equal(await run(hidden), false, control);
        }
        await run("$('#first').insertAdjacentHTML('beforeend', '<button id=control>Button</button>'); "
            + "tap('#first', { from:'#control' }); $('#control').remove()");
        assert.equal(await run(hidden), false);
        for (const gesture of [
            "{ down:{button:2}, click:{button:2} }",
            ...["ctrlKey", "metaKey", "altKey", "shiftKey"].map(key => "{ click:{" + key + ":true} }"),
            "{ click:{detail:2} }", "{ click:{detail:3} }", "{ click:{clientX:109} }",
            "{ between:() => $('#first').dispatchEvent(new PointerEvent('pointermove', { bubbles:true, clientX:107, clientY:57 })) }",
            "{ between:() => $('#first').dispatchEvent(new PointerEvent('pointercancel', { bubbles:true })) }",
            "{ between:() => $('#chat').dispatchEvent(new Event('scroll')) }",
            "{ between:() => getSelection().selectAllChildren($('#second')) }",
        ]) {
            await run("tap('#first', " + gesture + "); getSelection().removeAllRanges()");
            assert.equal(await run(hidden), false, gesture);
        }
        await run("getSelection().selectAllChildren($('#second')); tap('#first', { between:() => getSelection().removeAllRanges() })");
        assert.equal(await run(hidden), false);
        await run("tap('.auto-rewrite-actions')");
        assert.equal(await run(hidden), false);
        for (const popup of ['<div class="mss-overlay"></div>', '<dialog class="popup" open></dialog>',
            '<div class="dialogue_popup"><p>Popup</p></div>']) {
            await run("document.body.insertAdjacentHTML('beforeend', " + JSON.stringify(popup) + "); "
                + "tap('#first'); document.body.lastElementChild.remove()");
            assert.equal(await run(hidden), false, popup);
        }
        await run("document.body.insertAdjacentHTML('beforeend', '<dialog class=popup></dialog>"
            + "<div class=dialogue_popup style=display:none>Closed</div><div style=opacity:0><div class=popup>Hidden</div></div>'); "
            + "tap('#first', { click:{clientX:108} })");
        assert.equal(await run(hidden), true);
    });

    await t.test("eraser preserves visibility and a new reply or editor resets it", async () => {
        await load();
        await show();
        await click(check);
        await click(".mss-reading-clear");
        assert.deepEqual(await run("[" + hidden + ", " + count + ", " + eraser + "]"), [false, null, true]);
        await click(check);
        await click("#second");
        await click(".mss-reading-clear");
        assert.deepEqual(await run("[" + hidden + ", " + count + ", " + eraser + "]"), [true, null, true]);
        await show();
        await click(check);
        await click(".mss-reading-camera");
        await until(imageReady);
        await run("$('#chat').insertAdjacentHTML('beforeend', '<div class=mes id=new mesid=2><div class=mes_block>"
            + "<div class=mes_text><div class=content><p>New reply</p></div></div></div></div>')");
        await until("$('#new > .mss-reading-layer')");
        await click(".mss-back");
        assert.deepEqual(await run("[" + hidden + ", " + count + "]"), [true, null]);
        await click("#new p");
        assert.equal(await run(hidden), false);
        await run("window.editLayer = " + layer + "; $('#new .content').insertAdjacentHTML('beforeend', '<textarea class=edit_textarea></textarea>')");
        await until("!$('.mss-reading-layer') && !$('.mss-reading-dock')");
        assert.equal(await run("editLayer.inert"), true);
        await run("tap('#new p'); $('.edit_textarea').remove()");
        await until("$('#new > .mss-reading-layer')");
        assert.equal(await run(hidden), true);
        assert.equal(await run("$('.mss-reading-dock').nextElementSibling.id"), "send_form");
        await run("$('#chat').replaceChildren()");
        await until("!$('.mss-reading-layer') && !$('.mss-reading-dock')");
    });

    await t.test("mobile transformed zero-height html keeps overlay full-screen and checkboxes on the left", async () => {
        await send("Emulation.setDeviceMetricsOverride", { width:390, height:844, deviceScaleFactor:1, mobile:true });
        try {
            await load("enabled", { locale:"zh-cn" });
            await run(`{
                document.documentElement.style.cssText = 'transform:translateZ(0);height:0;overflow:visible';
                document.body.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;margin:0';
                $('#latest').style.padding = '10px 26px 12px 16px';
            }`);
            await show();
            const geometry = await run(`(() => {
                const box = $('${check}').getBoundingClientRect();
                const text = $('#first').getBoundingClientRect();
                const mesRect = $('#latest').getBoundingClientRect();
                return {
                    tight: ${layer}.dataset.tight,
                    boxLeft: box.left,
                    boxRight: box.right,
                    textLeft: text.left,
                    mesLeft: mesRect.left,
                    mesMid: mesRect.left + mesRect.width / 2,
                };
            })()`);
            assert.equal(geometry.tight, "1");
            assert.equal(geometry.boxLeft < geometry.mesMid, true, "checkbox must stay on left side");
            assert.equal(geometry.boxLeft < geometry.textLeft, true, "checkbox must sit left of text");
            assert.equal(geometry.boxRight <= geometry.textLeft + 1, true, "checkbox must not overlap text");
            await click(check);
            assert.equal(await run(count), "1");
            await click(".mss-reading-camera");
            await until(imageReady);
            const overlayRect = await run(`(() => {
                const ov = $('.mss-overlay').getBoundingClientRect();
                const dlg = $('.mss-dialog').getBoundingClientRect();
                const closeBtn = $('.mss-stage .mss-close').getBoundingClientRect();
                const sizeText = $('.mss-size').getBoundingClientRect();
                return {
                    ovW: ov.width, ovH: ov.height,
                    dlgW: dlg.width, dlgH: dlg.height, dlgTop: dlg.top,
                    closeTop: closeBtn.top, closeW: closeBtn.width, closeH: closeBtn.height,
                    sizeTop: sizeText.top,
                    hideDockHelp: $('#mss-hide-dock-help')?.textContent,
                    z: Number(getComputedStyle($('.mss-overlay')).zIndex),
                };
            })()`);
            assert.equal(overlayRect.hideDockHelp, "关闭后可在小铅笔左侧按钮中点击相机按钮唤出页面");
            assert.equal(overlayRect.ovW >= 380 && overlayRect.ovH >= 800, true, JSON.stringify(overlayRect));
            assert.equal(overlayRect.dlgW >= 380 && overlayRect.dlgH >= 740, true, JSON.stringify(overlayRect));
            assert.equal(overlayRect.dlgTop >= 60, true, "dialog must clear top notch/island zone: " + JSON.stringify(overlayRect));
            assert.equal(overlayRect.closeTop >= 60 && overlayRect.sizeTop >= 60, true, "top bar must clear notch/island: " + JSON.stringify(overlayRect));
            assert.equal(overlayRect.closeW >= 36 && overlayRect.closeH >= 36, true, JSON.stringify(overlayRect));
            assert.equal(overlayRect.z >= 100050, true);
            await click(".mss-stage .mss-close");
            assert.equal(await run("!$('.mss-overlay')"), true);
            // Tapping the top safe-area scrim above the rounded sheet also closes the modal.
            await click(".mss-reading-camera");
            await until("$('.mss-dialog')");
            for (const type of ["mousePressed", "mouseReleased"]) {
                await send("Input.dispatchMouseEvent", { type, x:195, y:24, button:"left", clickCount:1 });
            }
            assert.equal(await run("!$('.mss-overlay')"), true);
        } finally {
            await send("Emulation.setDeviceMetricsOverride", { width:1280, height:860, deviceScaleFactor:1, mobile:false });
        }
    });
});
