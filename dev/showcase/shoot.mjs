// Screenshots of the browser harness for the showcase: node dev/showcase/shoot.mjs [name-filter]
// Needs the harness running (preview "harness", port 5178). Pictures go to dev/showcase/raw/ at 2x.
// The harness's own nav is hidden, so each picture shows UniverseView alone, as in an Obsidian tab.
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ensureBrowser, connect, sleep } from "./cdp.mjs";
import { SHOTS } from "./shots.mjs";

/** The script that sets the harness up for a shot or a clip, then runs its `js`. */
export const prelude = (shot, theme = process.env.UV_THEME) => `(async () => {
	document.getElementById("nav").style.display = "none";
	window.VAULT_NAME = "Tudors";
	universeview.manifest.version = ${JSON.stringify(process.env.UV_VERSION ?? "5.0.0")};
	document.querySelectorAll(".modal-container").forEach((m) => m.remove());
	if (${!!shot.dark}) { document.body.classList.remove("theme-light"); document.body.classList.add("theme-dark"); }
	const pick = (name) => universeview.index.findByName(name)?.key;
	const wait = (ms) => new Promise((r) => setTimeout(r, ms));
	${theme ? `universeview.settings.theme = ${JSON.stringify(theme)}; await universeview.saveSettings(); await wait(500);` : ""}
	// A right sidebar with its own leaf, so the inspector sits beside the view as in Obsidian.
	const side = () => {
		const box = document.createElement("div");
		box.id = "uv-side";
		box.style.cssText = "width:430px;flex-shrink:0;overflow:auto;position:relative;border-left:1px solid var(--background-modifier-border);background:var(--background-secondary)";
		document.getElementById("main").after(box);
		const ws = app.workspace, main = ws.getLeaf(), leaf = new main.constructor(app, box), mainOf = ws.getLeavesOfType;
		ws.getRightLeaf = () => leaf;
		ws.getLeavesOfType = (t) => [...mainOf(t), ...(leaf.view?.getViewType() === t ? [leaf] : [])];
	};
	${shot.js}
})()`;

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
	const W = 1440, H = 900;
	// UV_HARNESS points at another harness, such as one built from a release tag.
	const HARNESS = process.env.UV_HARNESS ?? "http://localhost:5178/";
	const only = process.argv[2];
	// UV_THEME shoots in that theme, into raw/<theme>/, so the default pictures are never overwritten.
	const out = new URL(process.env.UV_THEME ? `./raw/${process.env.UV_THEME}/` : "./raw/", import.meta.url);
	mkdirSync(out, { recursive: true });

	await ensureBrowser();
	const c = await connect();
	await c.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 2, mobile: false });

	for (const shot of SHOTS.filter((s) => !only || (only.startsWith("=") ? only.slice(1).split(",").includes(s.name) : s.name.includes(only)))) {
		// A fresh page per shot, so modals, menus and themes from the last one never leak in.
		await c.send("Page.navigate", { url: HARNESS });
		await sleep(400);
		await c.evaluate(`localStorage.clear(); location.reload(); 1`).catch(() => {});
		await sleep(800);
		for (let i = 0; i < 40; i++) {
			if (await c.evaluate(`!!window.universeview && document.querySelectorAll(".nav-btn").length > 3`).catch(() => false)) break;
			await sleep(250);
		}
		await sleep(500);
		await c.evaluate(prelude(shot));
		await sleep(shot.wait ?? 1500);
		const png = await c.send("Page.captureScreenshot", { format: "png" });
		writeFileSync(new URL(shot.name + ".png", out), Buffer.from(png.data, "base64"));
		console.log("saved", shot.name);
	}
	c.close();
}
