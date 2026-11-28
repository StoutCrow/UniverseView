// Renders hero.html to docs/media/hero.jpg (1280 x 640 at 2x): the README's top picture and GitHub's social preview.
// node dev/showcase/hero.mjs   (UV_CDP_PORT gives it a browser of its own beside another render)
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { ensureBrowser, connect, sleep } from "./cdp.mjs";

await ensureBrowser();
const c = await connect();
await c.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 640, deviceScaleFactor: 2, mobile: false });
await c.send("Page.navigate", { url: pathToFileURL(new URL("./hero.html", import.meta.url).pathname.slice(1)).href });
await sleep(500);
await c.evaluate(`Promise.all([...document.images].map((i) => i.decode())).then(() => document.fonts.ready).then(() => 1)`);
// GitHub takes a social preview under 1 MB.
const shot = await c.send("Page.captureScreenshot", { format: "jpeg", quality: 86 });
const out = new URL("../../docs/media/hero.jpg", import.meta.url);
writeFileSync(out, Buffer.from(shot.data, "base64"));
console.log("saved docs/media/hero.jpg", Math.round(Buffer.from(shot.data, "base64").length / 1024), "KB");
c.close();
