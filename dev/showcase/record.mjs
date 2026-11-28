// Live clips: records the running plugin while a script drives it with real mouse and keyboard
// input, so what the video shows is the plugin itself moving, not a mock-up.
//   node dev/showcase/record.mjs [name-filter]      (needs the harness, as shoot.mjs does)
// Each clip lands in dev/showcase/raw/clips/<name>/ as numbered JPEG frames plus frames.json
// (each frame's time in seconds). A drawn pointer follows the mouse so viewers can see the clicks.
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { ensureBrowser, connect, sleep } from "./cdp.mjs";
import { CLIPS } from "./clips.mjs";
import { prelude } from "./shoot.mjs";

const HARNESS = process.env.UV_HARNESS ?? "http://localhost:5178/";
const only = process.argv[2];

await ensureBrowser();
const c = await connect();
await c.send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false });

// The pointer drawn on the page: an arrow that follows mouse events and dips when pressed.
const POINTER = `(() => {
	if (document.getElementById("uv-pointer")) return;
	const p = document.createElement("div");
	p.id = "uv-pointer";
	p.style.cssText = "position:fixed;left:0;top:0;width:26px;height:26px;z-index:2147483647;pointer-events:none;transition:transform 60ms linear;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))";
	const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("width", "26"); svg.setAttribute("height", "26");
	const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
	path.setAttribute("d", "M3 2l7 19 2.6-7.6L20 11z"); path.setAttribute("fill", "#1d1b22"); path.setAttribute("stroke", "#fff"); path.setAttribute("stroke-width", "1.6"); path.setAttribute("stroke-linejoin", "round");
	svg.append(path); p.append(svg); document.body.append(p);
	let x = -50, y = -50, s = 1;
	const put = () => (p.style.transform = "translate(" + (x - 3) + "px," + (y - 2) + "px) scale(" + s + ")");
	addEventListener("mousemove", (e) => { x = e.clientX; y = e.clientY; put(); }, true);
	addEventListener("mousedown", () => { s = 0.82; put(); }, true);
	addEventListener("mouseup", () => { s = 1; put(); }, true);
	put();
})()`;

let events = [], clipStart = 0;
const log = (k) => clipStart && events.push({ t: +((Date.now() - clipStart) / 1000).toFixed(3), k });

/** Real input through the DevTools protocol, moved and typed at a human pace. */
function actions() {
	let mx = 720, my = 450;
	// Clicks and key presses are logged with their time, so the video can put a sound on each one.
	const mouse = (type, x, y, extra = {}) => { if (type === "mousePressed") log("click"); return c.send("Input.dispatchMouseEvent", { type, x, y, button: "left", ...extra }); };
	const a = {
		wait: (ms) => sleep(ms),
		js: (code) => c.evaluate(`(async () => { ${code} })()`),
		/** Where an element is: a CSS selector, or text to find (exact, visible, innermost). */
		where: async (target) => {
			const r = await c.evaluate(`(() => {
				const t = ${JSON.stringify(target)};
				let el = null;
				// On top at its own centre, so hidden views behind the open one are skipped.
				const onTop = (e) => { const b = e.getBoundingClientRect(); const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return b.width > 0 && !!hit && (e.contains(hit) || hit.contains(e)); };
				try { el = [...document.querySelectorAll(t)].find(onTop); } catch {}
				if (!el) el = [...document.querySelectorAll("body *")].filter((e) => e.textContent.trim() === t && onTop(e)).sort((a, b) => a.childElementCount - b.childElementCount)[0];
				if (!el) return null;
				const b = el.getBoundingClientRect();
				return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
			})()`);
			if (!r) throw new Error("Not found: " + target);
			return r;
		},
		move: async (x, y, ms = 650) => {
			const steps = Math.max(8, Math.round(ms / 16));
			const sx = mx, sy = my;
			for (let i = 1; i <= steps; i++) {
				const k = i / steps, e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
				mx = sx + (x - sx) * e; my = sy + (y - sy) * e;
				await mouse("mouseMoved", mx, my, { button: "none" });
				await sleep(ms / steps);
			}
		},
		/** Puts the pointer somewhere at once (nothing is hovered on the way), for a clip that should start there. */
		jump: async (target) => { const p = await a.where(target); mx = p.x; my = p.y; await mouse("mouseMoved", mx, my, { button: "none" }); },
		moveTo: async (target, ms) => { const p = await a.where(target); await a.move(p.x, p.y, ms); return p; },
		click: async (target, ms) => {
			if (target) await a.moveTo(target, ms);
			await sleep(120);
			await mouse("mousePressed", mx, my, { clickCount: 1 });
			await sleep(90);
			await mouse("mouseReleased", mx, my, { clickCount: 1 });
			await sleep(250);
		},
		drag: async (x, y, ms = 900) => {
			await mouse("mousePressed", mx, my, { clickCount: 1 });
			const steps = Math.round(ms / 16), sx = mx, sy = my;
			for (let i = 1; i <= steps; i++) { mx = sx + (x - sx) * i / steps; my = sy + (y - sy) * i / steps; await mouse("mouseMoved", mx, my, { buttons: 1 }); await sleep(16); }
			await mouse("mouseReleased", mx, my, { clickCount: 1 });
		},
		wheel: async (dy, times = 6, gap = 90, extra = {}) => {
			for (let i = 0; i < times; i++) { await c.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: mx, y: my, deltaX: 0, deltaY: dy, ...extra }); await sleep(gap); }
		},
		type: async (text, cps = 13) => {
			for (const ch of text) { log("key"); await c.send("Input.insertText", { text: ch }); await sleep(1000 / cps * (ch === " " ? 1.3 : 1)); }
		},
		key: async (key, code = key, keyCode = 0) => {
			await c.send("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode: keyCode });
			await c.send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: keyCode });
		},
		/** Chooses an option in a <select>, as a person picking from the list would end up with. */
		choose: async (target, value) => {
			// The pointer goes to the dropdown that offers this value (target is kept for reading the script).
			const at = await c.evaluate(`(() => { const s = [...document.querySelectorAll("select")].sort((a, b) => b.checkVisibility() - a.checkVisibility()).find((e) => [...e.options].some((o) => o.value === ${JSON.stringify(value)} || o.text === ${JSON.stringify(value)})); const b = s.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`);
			// A native list opens outside the page, so the pointer rests on it and the choice is set as the list would set it.
			await a.move(at.x, at.y);
			await sleep(350);
			await c.evaluate(`(() => { const s = [...document.querySelectorAll("select")].sort((a, b) => b.checkVisibility() - a.checkVisibility()).find((e) => [...e.options].some((o) => o.value === ${JSON.stringify(value)} || o.text === ${JSON.stringify(value)})); const o = [...s.options].find((o) => o.value === ${JSON.stringify(value)} || o.text === ${JSON.stringify(value)}); s.value = o.value; s.dispatchEvent(new Event("change", { bubbles: true })); })()`);
			await sleep(300);
		},
	};
	return a;
}

for (const clip of CLIPS.filter((x) => !only || (only.startsWith("=") ? only.slice(1).split(",").includes(x.name) : x.name.includes(only)))) {
	await c.send("Page.navigate", { url: HARNESS });
	await sleep(400);
	await c.evaluate(`localStorage.clear(); location.reload(); 1`).catch(() => {});
	await sleep(800);
	for (let i = 0; i < 40; i++) {
		if (await c.evaluate(`!!window.universeview && document.querySelectorAll(".nav-btn").length > 3`).catch(() => false)) break;
		await sleep(250);
	}
	await sleep(500);
	await c.evaluate(prelude(clip));
	await c.evaluate(POINTER);
	// UV_PROBE=1 logs, for each animation frame, what the family tree and its panel look like, and prints the changes (to find flicker).
	if (process.env.UV_PROBE) await c.evaluate(`(() => { window.__log = []; window.__mut = {}; new MutationObserver((rs) => { for (const m of rs) { const k = m.type + " " + (m.target.className?.baseVal ?? m.target.className ?? m.target.nodeName) + (m.attributeName ? " [" + m.attributeName + "]" : "") + (m.addedNodes.length ? " +" + [...m.addedNodes].map((n) => n.className ?? n.nodeName).join(",").slice(0, 40) : ""); window.__mut[k] = (window.__mut[k] ?? 0) + 1; } }).observe(document.querySelector("#main"), { childList: true, subtree: true, attributes: true }); const vis = (s) => [...document.querySelectorAll(s)].filter((e) => e.checkVisibility()); const t0 = performance.now(); (function loop() { const g = vis("#main svg").map((s) => s.querySelector("g[transform]")).find((g) => g && g.querySelector(".universeview-family-cards, .universeview-family-edges")); window.__log.push(((performance.now() - t0) / 1000).toFixed(2) + " " + (g?.getAttribute("transform") ?? "").replace(/(\\.\\d)\\d+/g, "$1") + " svg=" + (() => { const s = g?.ownerSVGElement; if (!s) return ""; const r = s.getBoundingClientRect(), p = s.parentElement.getBoundingClientRect(); return Math.round(r.width) + "x" + Math.round(r.height) + " parent=" + s.parentElement.className.split(" ").slice(0, 2).join(".") + ":" + Math.round(p.width) + "x" + Math.round(p.height) + " scrollH=" + s.parentElement.scrollHeight; })() + " panel=" + vis(".uv-options select").length + " cards=" + vis("#main .universeview-card").length + " at=" + (document.querySelector("#uv-pointer")?.style.transform ?? "")); requestAnimationFrame(loop); })(); })()`);
	await sleep(clip.settle ?? 1200);

	const dir = new URL(`./raw/clips/${process.env.UV_THEME ? process.env.UV_THEME + "--" : ""}${clip.name}/`, import.meta.url);
	rmSync(dir, { recursive: true, force: true });
	mkdirSync(dir, { recursive: true });
	const frames = [];
	let t0 = null;
	c.on("Page.screencastFrame", (p) => {
		void c.send("Page.screencastFrameAck", { sessionId: p.sessionId });
		const t = p.metadata.timestamp;
		t0 ??= t;
		const f = String(frames.length).padStart(4, "0") + ".jpg";
		frames.push({ f, t: +(t - t0).toFixed(3) });
		writeFileSync(new URL(f, dir), Buffer.from(p.data, "base64"));
	});
	await c.send("Page.startScreencast", { format: "jpeg", quality: 84, maxWidth: 1920, maxHeight: 1200, everyNthFrame: 1 });
	const start = Date.now();
	events = []; clipStart = start;
	await sleep(400);
	await clip.run(actions());
	await sleep(clip.tail ?? 1200);
	await c.send("Page.stopScreencast");
	c.off("Page.screencastFrame");
	if (process.env.UV_PROBE) { console.log(await c.evaluate("Object.entries(window.__mut).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => n + \"x \" + k).join(\"\\n\")")); const log = await c.evaluate("window.__log"); let last = ""; for (const l of log) { const k = l.slice(l.indexOf(" ") + 1).replace(/ at=.*/, ""); if (k !== last) console.log(l); last = k; } }
	const duration = (Date.now() - start) / 1000;
	frames.sort((a, b) => a.t - b.t); // screencast frames can arrive slightly out of order
	writeFileSync(new URL("frames.json", dir), JSON.stringify({ duration, events, frames }));
	console.log("clip", clip.name, frames.length, "frames", duration.toFixed(1), "s");
}
c.close();
