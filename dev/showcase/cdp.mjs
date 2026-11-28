// Drives a headless Edge over the Chrome DevTools Protocol (Node 22's built-in WebSocket; no packages).
// Used by the showcase scripts to take screenshots of the browser harness and to record the video.
import { spawn } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

export const PORT = +(process.env.UV_CDP_PORT || 9333); // another port starts a browser of its own

/** The newest Edge (or Chrome) found on this PC. */
export function browserPath() {
	if (process.env.UV_BROWSER) return process.env.UV_BROWSER;
	const core = "C:\\Program Files (x86)\\Microsoft\\EdgeCore";
	const fixed = [
		"C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
		"C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
	];
	if (existsSync(core)) {
		const v = readdirSync(core).filter((d) => existsSync(join(core, d, "msedge.exe"))).sort().pop();
		if (v) fixed.unshift(join(core, v, "msedge.exe"));
	}
	const found = fixed.find((p) => existsSync(p));
	if (!found) throw new Error("No Edge or Chrome found: set UV_BROWSER to a Chromium executable.");
	return found;
}

/** Starts a headless browser if none is listening on PORT yet. */
export async function ensureBrowser({ width = 1600, height = 1000, scale = 2 } = {}) {
	if (await targets().catch(() => null)) return;
	const profile = join(tmpdir(), PORT === 9333 ? "uv-showcase-profile" : `uv-showcase-profile-${PORT}`);
	spawn(browserPath(), [
		"--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
		`--window-size=${width},${height}`, `--force-device-scale-factor=${scale}`,
		"--hide-scrollbars", "--mute-audio", "--no-first-run", "about:blank",
	], { detached: true, stdio: "ignore" }).unref();
	for (let i = 0; i < 50; i++) {
		await new Promise((r) => setTimeout(r, 200));
		if (await targets().catch(() => null)) return;
	}
	throw new Error("The browser did not start.");
}

async function targets() {
	const r = await fetch(`http://127.0.0.1:${PORT}/json`);
	return r.json();
}

/** Connects to the first page and returns a small client: send(method, params), evaluate(js). */
export async function connect() {
	const pages = (await targets()).filter((t) => t.type === "page");
	const page = pages.find((t) => t.url.startsWith("http://localhost")) ?? pages.find((t) => !t.url.startsWith("edge:")) ?? pages[0];
	const ws = new WebSocket(page.webSocketDebuggerUrl);
	await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
	let id = 0;
	const waiting = new Map();
	const listeners = new Map();
	ws.onmessage = (m) => {
		const msg = JSON.parse(m.data);
		if (msg.method) for (const fn of listeners.get(msg.method) ?? []) fn(msg.params);
		const w = waiting.get(msg.id);
		if (!w) return;
		waiting.delete(msg.id);
		if (msg.error) w.fail(new Error(msg.error.message));
		else w.ok(msg.result);
	};
	const send = (method, params = {}) => new Promise((ok, fail) => {
		waiting.set(++id, { ok, fail });
		ws.send(JSON.stringify({ id, method, params }));
	});
	const evaluate = async (expression) => {
		const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
		if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
		return r.result.value;
	};
	const on = (method, fn) => listeners.set(method, [...(listeners.get(method) ?? []), fn]);
	const off = (method) => listeners.delete(method);
	return { send, evaluate, on, off, close: () => ws.close() };
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
