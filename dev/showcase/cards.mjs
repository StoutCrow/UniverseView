// Renders cards.html into pictures: node dev/showcase/cards.mjs [card…]   (no names: all of them)
// Cards (JPEG at 2x) go to docs/media/; logo files (transparent PNG, plus SVG) and banners to docs/brand/.
// UV_CDP_PORT gives it a browser of its own beside another render.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ensureBrowser, connect, sleep } from "./cdp.mjs";

// name: [file under docs/, width, height, { png, scale }]
const CARDS = {
	hero: ["media/hero.jpg", 1280, 640], // README top and GitHub social preview (kept under 1 MB)
	release: ["media/5.0/release.jpg", 1280, 640],
	trailer: ["media/5.0/thumb-trailer.jpg", 1280, 720], // YouTube thumbnails
	tour: ["media/5.0/thumb-tour.jpg", 1280, 720],
	square: ["media/5.0/square.jpg", 1080, 1080],
	"logo": ["brand/logo.png", 512, 512, { png: true }], // 1024 px at 2x
	"logo-ink": ["brand/logo-ink.png", 512, 512, { png: true }],
	"logo-paper": ["brand/logo-paper.png", 512, 512, { png: true }],
	avatar: ["brand/avatar.png", 400, 400, { png: true }], // 800 px, profile pictures (shown in a circle)
	"lockup": ["brand/lockup.png", 1200, 300, { png: true }],
	"lockup-dark": ["brand/lockup-dark.png", 1200, 300, { png: true }],
	"yt-banner": ["brand/youtube-banner.jpg", 2560, 1440, { scale: 1 }], // YouTube asks for 2560 x 1440, under 6 MB
	"x-header": ["brand/x-header.jpg", 1500, 500],
};
const page = pathToFileURL(fileURLToPath(new URL("./cards.html", import.meta.url))).href;
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CARDS);

// The mark as SVG files, from the same path the plugin draws (logo.js), in the brand's colours.
const path = readFileSync(new URL("./logo.js", import.meta.url), "utf8").match(/`([^`]+)`/)[1];
for (const [name, colour] of [["logo", "#7c5cff"], ["logo-ink", "#14120f"], ["logo-paper", "#f1eee6"]]) {
	const out = new URL(`../../docs/brand/${name}.svg`, import.meta.url);
	mkdirSync(new URL(".", out), { recursive: true });
	writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" color="${colour}">${path}</svg>\n`);
}

await ensureBrowser();
const c = await connect();
for (const name of wanted) {
	const [file, width, height, opt = {}] = CARDS[name];
	await c.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: opt.scale ?? 2, mobile: false });
	await c.send("Emulation.setDefaultBackgroundColorOverride", opt.png ? { color: { r: 0, g: 0, b: 0, a: 0 } } : {});
	await c.send("Page.navigate", { url: `${page}?card=${name}` });
	await sleep(500);
	await c.evaluate(`Promise.all([...document.images].map((i) => i.decode())).then(() => document.fonts.ready).then(() => 1)`);
	const shot = await c.send("Page.captureScreenshot", opt.png ? { format: "png" } : { format: "jpeg", quality: 86 });
	const out = new URL(`../../docs/${file}`, import.meta.url);
	mkdirSync(new URL(".", out), { recursive: true });
	const bytes = Buffer.from(shot.data, "base64");
	writeFileSync(out, bytes);
	console.log(`saved docs/${file}`, Math.round(bytes.length / 1024), "KB");
}
c.close();
