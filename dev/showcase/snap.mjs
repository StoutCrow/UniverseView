// One step while working out a shot: node dev/showcase/snap.mjs <file.js> <out.png> [selector]
// Runs the script in the harness page (async; `return` a value to print it), waits, then saves
// a screenshot of the selector (default #main, so the harness's own nav is never in the picture).
import { readFileSync, writeFileSync } from "node:fs";
import { ensureBrowser, connect, sleep } from "./cdp.mjs";

const [file, out, selector = "#main"] = process.argv.slice(2);
await ensureBrowser();
const c = await connect();
if (file && file !== "-") {
	const js = readFileSync(file, "utf8");
	console.log(JSON.stringify(await c.evaluate(`(async () => { ${js} })()`)));
}
await sleep(600);
if (out) {
	const box = await c.evaluate(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`);
	const shot = await c.send("Page.captureScreenshot", { format: "png", clip: { ...box, scale: 1 }, captureBeyondViewport: false });
	writeFileSync(out, Buffer.from(shot.data, "base64"));
	console.log("saved", out, Math.round(box.width), "x", Math.round(box.height));
}
c.close();
