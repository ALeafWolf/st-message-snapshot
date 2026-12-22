import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

// Run the extension with the real DOM, pointer events and canvas, using only Node built-ins.
export async function readingBrowser(t, fixture) {
    const assets = new Set([
        "index.js", "reading.js", "fragments.js", "slices.js", "styles.js", "style.css", "lib/snapdom.mjs",
        "assets/templates/indigo.webp", "assets/templates/obsidian.webp", "assets/templates/plum.webp",
        "assets/templates/parchment.webp", "assets/templates/celadon.webp", "assets/templates/linen.webp",
    ]);
    const mimeFor = (name) => name.endsWith(".css") ? "text/css" : name.endsWith(".webp") ? "image/webp" : "text/javascript";
    const server = createServer(async (req, res) => {
        const name = req.url.split("?")[0].slice(1);
        if (!name) {
            res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(fixture);
        } else if (assets.has(name)) {
            const content = await readFile(new URL("../" + name, import.meta.url));
            res.writeHead(200, { "Content-Type": mimeFor(name) }).end(content);
        } else {
            res.writeHead(404).end();
        }
    });
    server.listen(0, "127.0.0.1");
    t.after(() => new Promise(done => server.close(done)));
    await once(server, "listening");

    const chrome = process.env.CHROME_BIN || [
        "C:/Program Files/Google/Chrome/Application/chrome.exe",
        "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
    ].find(existsSync);
    if (!chrome) throw new Error("Set CHROME_BIN to a Chrome or Chromium executable to run the reading tests.");
    const temp = resolve(tmpdir());
    const profile = await mkdtemp(join(temp, "mss-reading-"));
    const browser = spawn(chrome, [
        "--headless", "--window-size=1280,860", "--disable-gpu", "--disable-background-networking",
        "--no-first-run", "--remote-debugging-pipe",
        ...(process.env.MSS_CHROME_NO_SANDBOX === "1" ? ["--no-sandbox"] : []),
        "--user-data-dir=" + profile, "about:blank",
    ], { stdio:["ignore", "ignore", "pipe", "pipe", "pipe"], windowsHide:true });
    t.after(async () => {
        if (browser.pid && browser.exitCode === null && browser.signalCode === null) {
            const exited = once(browser, "exit");
            browser.kill();
            await exited;
        }
        if (dirname(resolve(profile)) === temp) {
            await rm(profile, { recursive:true, force:true, maxRetries:10, retryDelay:100 });
        }
    });

    const pending = new Map();
    let buffer = "", stderr = "", id = 0, sessionId, browserError;
    const rejectPending = error => {
        browserError = error;
        for (const request of pending.values()) request.reject(error);
        pending.clear();
    };
    browser.stderr.on("data", chunk => { stderr = (stderr + chunk).slice(-2500); });
    browser.on("error", rejectPending);
    browser.on("exit", code => rejectPending(new Error("Chromium exited (" + code + "): " + stderr)));
    browser.stdio[3].on("error", rejectPending);
    browser.stdio[4].setEncoding("utf8");
    browser.stdio[4].on("data", chunk => {
        buffer += chunk;
        for (let end; (end = buffer.indexOf("\0")) !== -1;) {
            const msg = JSON.parse(buffer.slice(0, end));
            buffer = buffer.slice(end + 1);
            const request = pending.get(msg.id);
            if (!request) continue;
            pending.delete(msg.id);
            if (msg.error) request.reject(new Error(msg.error.message));
            else request.resolve(msg.result);
        }
    });
    const send = (method, params = {}) => new Promise((resolve, reject) => {
        if (browserError) return reject(browserError);
        const message = { id:++id, method, params, sessionId };
        const timeout = setTimeout(() => rejectPending(new Error(method + " timed out: " + stderr)), 8000);
        pending.set(id, {
            resolve(result) { clearTimeout(timeout); resolve(result); },
            reject(error) { clearTimeout(timeout); reject(error); },
        });
        browser.stdio[3].write(JSON.stringify(message) + "\0");
    });
    const { targetInfos } = await send("Target.getTargets");
    ({ sessionId } = await send("Target.attachToTarget", {
        targetId:targetInfos.find(target => target.type === "page").targetId, flatten:true,
    }));
    const run = async expression => {
        const { result, exceptionDetails } = await send("Runtime.evaluate", {
            expression, returnByValue:true, awaitPromise:true,
        });
        if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
        return result.value;
    };
    const until = async expression => {
        for (let i = 0; i < 240; i++) {
            if (await run(expression)) return;
            await delay(25);
        }
        throw new Error("Timed out waiting for " + expression);
    };
    const point = selector => run("point(" + JSON.stringify(selector) + ")");
    const click = async selector => {
        const position = await point(selector);
        for (const type of ["mousePressed", "mouseReleased"]) {
            await send("Input.dispatchMouseEvent", { ...position, type, button:"left", clickCount:1 });
        }
    };
    let page = 0;
    const load = async (mode = "enabled", options = {}) => {
        const query = new URLSearchParams({ mode, ...options, page:++page });
        const url = "http://127.0.0.1:" + server.address().port + "/?" + query;
        await send("Page.navigate", { url });
        await until("location.href === " + JSON.stringify(url) + " && window.ready === true");
    };
    return { send, run, until, point, click, load };
}
