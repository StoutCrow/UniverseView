// Renders cards.html into pictures (at 2x, JPEG): node dev/showcase/cards.mjs [card…]
//   hero    -> docs/media/hero.jpg           README top and GitHub social preview (1280 x 640, kept under 1 MB)
//   release -> docs/media/5.0/release.jpg    the 5.0 release (1280 x 640)
//   trailer -> docs/media/5.0/thumb-trailer.jpg, tour -> docs/media/5.0/thumb-tour.jpg   YouTube thumbnails (1280 x 720)
//   square  -> docs/media/5.0/square.jpg     posts (1080 x 1080)
// UV_CDP_PORT gives it a browser of its own beside another render.
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ensureBrowser, connect, sleep } from "./cdp.mjs";

const CARDS = {
	hero: ["hero.jpg", 1280, 640],
	release: ["5.0/release.jpg", 1280, 640],
	trailer: ["5.0/thumb-trailer.jpg", 1280, 720],
	tour: ["5.0/thumb-tour.jpg", 1280, 720],
	square: ["5.0/square.jpg", 1080, 1080],
};
const page = pathToFileURL(fileURLToPath(new URL("./cards.html", import.meta.url))).href;
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CARDS);

await ensureBrowser();
const c = await connect();
for (const name of wanted) {
	const [file, width, height] = CARDS[name];
	await c.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: false });
	await c.send("Page.navigate", { url: `${page}?card=${name}` });
	await sleep(500);
	await c.evaluate(`Promise.all([...document.images].map((i) => i.decode())).then(() => document.fonts.ready).then(() => 1)`);
	const shot = await c.send("Page.captureScreenshot", { format: "jpeg", quality: 86 });
	const out = new URL(`../../docs/media/${file}`, import.meta.url);
	mkdirSync(new URL(".", out), { recursive: true });
	const bytes = Buffer.from(shot.data, "base64");
	writeFileSync(out, bytes);
	console.log(`saved docs/media/${file}`, Math.round(bytes.length / 1024), "KB");
}
c.close();
