// Builds a tour (tours/<tour>.js) from raw/ screenshots, raw/clips/ and scenes.js:
//   node dev/showcase/render.mjs pictures <tour>  -> docs/media/<tour>/NN-name.jpg (annotated, 3200 x 1680)
//   node dev/showcase/render.mjs video <tour>     -> dev/showcase/out/universeview-<tour>.mp4, plus the script
//   node dev/showcase/render.mjs script <tour>    -> dev/showcase/voiceover-<tour>.md and docs/media/<tour>/subtitles.srt
// Serves this folder on port 5190 for the headless browser; needs no harness.
import { createServer } from "node:http";
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, renameSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { ensureBrowser, connect, sleep } from "./cdp.mjs";
import { unfragment } from "./unfragment.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
const TOUR = process.argv[3] ?? "full";
const media = join(here, "..", "..", "docs", "media", TOUR);
const outDir = join(here, "out");
mkdirSync(media, { recursive: true });
mkdirSync(outDir, { recursive: true });
// Each recording goes in its own take folder (out/<tour>/<date>/), so a re-do never overwrites the one being narrated.
const arg = (name) => (process.argv.indexOf(name) > 0 ? process.argv[process.argv.indexOf(name) + 1] : null);
const TAKE = arg("--take") ?? new Date().toISOString().slice(0, 10);
const tourDir = join(outDir, TOUR);
const takeDir = join(tourDir, TAKE);
/** The newest recording of a section: newest take folder first, then the older files loose in out/<tour>/. */
function latest(file, ext = ".mp4") {
	const takes = existsSync(tourDir) ? readdirSync(tourDir, { withFileTypes: true }).filter((d) => d.isDirectory() && /^\d{4}-\d{2}-\d{2}/.test(d.name)).map((d) => d.name).sort().reverse() : [];
	return [...takes.map((t) => join(tourDir, t, file + ext)), join(tourDir, file + ext)].find((p) => existsSync(p)) ?? null;
}
/** ffmpeg from FFMPEG, else the PATH (the repository must not name anyone's folders). */
function ffmpeg() {
	const bin = process.env.FFMPEG || "ffmpeg";
	if (spawnSync(bin, ["-version"]).error) throw new Error("ffmpeg not found: put it on the PATH or set FFMPEG to its full path.");
	return bin;
}
/** Length in seconds, and whether there is a sound track, read from `ffmpeg -i`. */
function probe(file) {
	const err = spawnSync(ffmpeg(), ["-hide_banner", "-i", file], { encoding: "utf8" }).stderr;
	const m = /Duration: (\d+):(\d+):(\d+\.\d+)/.exec(err);
	return { seconds: m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : 0, audio: /Audio:/.test(err) };
}
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".css": "text/css" };
const server = createServer((req, res) => {
	const path = normalize(join(here, decodeURIComponent(new URL(req.url, "http://x").pathname)));
	if (!path.startsWith(here) || !existsSync(path)) return res.writeHead(404).end();
	res.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream" }).end(readFileSync(path));
}).listen(5190);

await ensureBrowser();
const c = await connect();
const until = async (js, ms = 20000) => {
	for (let t = 0; t < ms; t += 200) {
		if (await c.evaluate(js).catch(() => false)) return;
		await sleep(200);
	}
	throw new Error("Timed out waiting for " + js);
};

if (process.argv[2] === "pictures") {
	await c.send("Emulation.setDeviceMetricsOverride", { width: 1600, height: 840, deviceScaleFactor: 2, mobile: false });
	for (let i = 0; ; i++) {
		await c.send("Page.navigate", { url: `http://localhost:5190/annotate.html?tour=${encodeURIComponent(TOUR)}&n=${i}` });
		await sleep(300);
		await until(`document.body?.dataset.ready`);
		const file = await c.evaluate(`document.body.dataset.ready === "1" && window.SHOT.file`);
		if (!file) break;
		const shot = await c.send("Page.captureScreenshot", { format: "jpeg", quality: 88 });
		writeFileSync(join(media, file + ".jpg"), Buffer.from(shot.data, "base64"));
		console.log("saved", TOUR + "/" + file);
	}
}

if (process.argv[2] === "video" || process.argv[2] === "script") {
	await c.send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
	await c.send("Page.navigate", { url: `http://localhost:5190/video.html?record&tour=${encodeURIComponent(TOUR)}` });
	await sleep(500);
	await until(`window.videoState === "ready"`);
	writeScript(await c.evaluate(`window.SUBTITLES`), await c.evaluate(`TOTAL`), await c.evaluate(`window.SECTIONS`));
}

if (process.argv[2] === "video") {
	// Each section is its own file, recorded in real time: `--part <n>` (or a name) re-records just that one.
	const sections = await c.evaluate(`window.SECTIONS`);
	const want = arg("--part");
	const dir = takeDir;
	mkdirSync(dir, { recursive: true });
	for (const [i, s] of sections.entries()) {
		// A number picks the section by position only ("0" must not match every file name); anything else matches the name.
		if (want !== null && (/^\d+$/.test(want) ? String(i) !== want : !s.file.includes(want))) continue;
		await c.send("Page.navigate", { url: `http://localhost:5190/video.html?record&tour=${encodeURIComponent(TOUR)}` });
		await sleep(500);
		await until(`window.videoState === "ready"`);
		const kind = await c.evaluate(`record(${i})`);
		console.log(`recording ${s.file} (${(s.end - s.start).toFixed(1)} s)`);
		await until(`window.videoState === "done"`, 15 * 60 * 1000);
		// Read the finished file in pieces (one CDP message per piece keeps each one small).
		const size = await c.evaluate(`window.videoBase64.length`);
		let b64 = "";
		for (let at = 0; at < size; at += 4_000_000) b64 += await c.evaluate(`window.videoBase64.slice(${at}, ${at + 4_000_000})`);
		const out = join(dir, s.file + (kind.includes("mp4") ? ".mp4" : ".webm"));
		writeFileSync(out, unfragment(Buffer.from(b64, "base64")));
		console.log("saved", out, Math.round(b64.length * 0.75 / 1024), "KB");
		if (!process.argv.includes("--no-sound")) await addSound(i, s);
	}
}
/**
 * Mixes a section's sound effects into its video: the track is saved beside it as <section>.sfx.wav (so the
 * narrator can lower or mute it in an editor) and muxed in. The source video is never changed: the result
 * goes in this take's folder.
 */
async function addSound(i, s) {
	const src = latest(s.file);
	if (!src) return console.log("no video yet for", s.file);
	const cues = await c.evaluate(`renderSound(${i})`);
	const size = await c.evaluate(`window.soundBase64.length`);
	let b64 = "";
	for (let at = 0; at < size; at += 4_000_000) b64 += await c.evaluate(`window.soundBase64.slice(${at}, ${at + 4_000_000})`);
	mkdirSync(takeDir, { recursive: true });
	const wav = join(takeDir, s.file + ".sfx.wav"), out = join(takeDir, s.file + ".mp4"), tmp = join(takeDir, s.file + ".tmp.mp4");
	writeFileSync(wav, Buffer.from(b64, "base64"));
	const r = spawnSync(ffmpeg(), ["-y", "-hide_banner", "-loglevel", "error", "-i", src, "-i", wav, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest", tmp], { encoding: "utf8" });
	if (r.status) throw new Error(r.stderr);
	renameSync(tmp, out);
	console.log("sound", s.file, cues, "cues ->", out);
}
if (process.argv[2] === "sound") {
	await c.send("Page.navigate", { url: `http://localhost:5190/video.html?record&tour=${encodeURIComponent(TOUR)}` });
	await sleep(500);
	await until(`window.videoState === "ready"`);
	const want = arg("--part");
	for (const [i, s] of (await c.evaluate(`window.SECTIONS`)).entries()) {
		if (want !== null && (/^\d+$/.test(want) ? String(i) !== want : !s.file.includes(want))) continue;
		await addSound(i, s);
	}
}

// Joins the newest recording of every section into one video: node render.mjs join <tour>
// (re-encoded, because separate recordings rarely join cleanly by copying).
if (process.argv[2] === "join") {
	await c.send("Page.navigate", { url: `http://localhost:5190/video.html?record&tour=${encodeURIComponent(TOUR)}` });
	await sleep(500);
	await until(`window.videoState === "ready"`);
	const files = (await c.evaluate(`window.SECTIONS`)).map((s) => latest(s.file));
	if (files.includes(null)) throw new Error("A section has no recording yet: " + files.map((f, i) => (f ? "" : i)).join(" "));
	const sound = files.every((f) => probe(f).audio);
	const filter = files.map((_, i) => `[${i}:v:0]` + (sound ? `[${i}:a:0]` : "")).join("") + `concat=n=${files.length}:v=1:a=${sound ? 1 : 0}[v]` + (sound ? "[a]" : "");
	const out = join(takeDir, `universeview-${TOUR}.mp4`);
	mkdirSync(takeDir, { recursive: true });
	const r = spawnSync(ffmpeg(), ["-y", "-hide_banner", "-loglevel", "error", ...files.flatMap((f) => ["-i", f]), "-filter_complex", filter, "-map", "[v]", ...(sound ? ["-map", "[a]"] : []), "-r", "30", "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", ...(sound ? ["-c:a", "aac"] : []), out], { encoding: "utf8" });
	if (r.status) throw new Error(r.stderr);
	console.log("joined", files.length, "sections ->", out, sound ? "(with sound)" : "(no sound)");
}

// Checks a tour before and after recording: node render.mjs check <tour>
//  - every live clip: frames that change and change back (flicker), and frames out of time order;
//  - every recorded section: its length against the timeline's (a gap means held or dropped frames);
//  - the tour's length against its budget, if it has one.
if (process.argv[2] === "check") {
	await c.send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
	await c.send("Page.navigate", { url: `http://localhost:5190/video.html?record&tour=${encodeURIComponent(TOUR)}` });
	await sleep(500);
	await until(`window.videoState === "ready"`);
	let bad = 0;
	const total = await c.evaluate(`TOTAL`);
	const budget = await c.evaluate(`window.TOUR.budget ?? 0`);
	if (budget && total > budget) { console.log(`LONG: ${total.toFixed(0)} s, budget ${budget} s`); bad++; }
	for (const r of await c.evaluate(`checkClips()`)) {
		console.log(`clip ${r.clip}: ${r.frames} frames, ${r.unordered} out of order, ${r.flicker} flicker${r.at.length ? " at " + r.at.join(", ") + " s" : ""}`);
		if (r.flicker) bad++; // out-of-order frames are sorted when the video loads them, so they only matter if they flicker
	}
	for (const s of await c.evaluate(`window.SECTIONS`)) {
		const f = latest(s.file);
		if (!f) { console.log(`${s.file}: not recorded`); continue; }
		const p = probe(f), want = s.end - s.start;
		const gap = p.seconds - want;
		console.log(`${s.file}: ${p.seconds.toFixed(1)} s (timeline ${want.toFixed(1)} s)${Math.abs(gap) > 0.8 ? "  <- OFF BY " + gap.toFixed(1) + " s" : ""}${p.audio ? "  sound" : ""}  ${f.includes(TAKE) ? "" : "[older take]"}`);
		if (Math.abs(gap) > 0.8) bad++;
	}
	console.log(bad ? `${bad} problem(s)` : "all fine");
}

// Stills of the video at given seconds, for checking: node render.mjs stills <tour> 2 9 15 -> <scratch>/still-<t>.png
if (process.argv[2] === "stills") {
	await c.send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
	await c.send("Page.navigate", { url: `http://localhost:5190/video.html?record&tour=${encodeURIComponent(TOUR)}` });
	await sleep(500);
	await until(`window.videoState === "ready"`);
	console.log("length", await c.evaluate(`TOTAL`), "s");
	for (const t of process.argv.slice(4)) {
		await c.evaluate(`frame(${t}); 1`);
		await sleep(1500);
		await c.evaluate(`frame(${t}); 1`);
		const png = await c.send("Page.captureScreenshot", { format: "png" });
		writeFileSync(join(process.env.STILLS ?? media, `still-${t}.png`), Buffer.from(png.data, "base64"));
	}
}

// A contact sheet of raw shots, for checking: node render.mjs contact a,b,c <out.png>
if (process.argv[2] === "contact") {
	await c.send("Emulation.setDeviceMetricsOverride", { width: 2000, height: 1300, deviceScaleFactor: 1, mobile: false });
	await c.send("Page.navigate", { url: `http://localhost:5190/contact.html?names=${process.argv[3]}` });
	await sleep(300);
	await until(`document.body?.dataset.ready === "1"`);
	const png = await c.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
	writeFileSync(process.argv[4], Buffer.from(png.data, "base64"));
}

c.close();
server.close();

/**
 * Subtitles and a voice-over script, both from the video's own timeline, so they always match it:
 * docs/media/<tour>/subtitles.srt for the whole tour, out/<tour>/<section>.srt beside each section's video
 * (timed from that section's start), and dev/showcase/voiceover-<tour>.md, grouped by section.
 */
function writeScript(timeline, total, sections) {
	const stamp = (s, sep) => {
		const ms = Math.max(0, Math.round(s * 1000));
		const p = (n, w = 2) => String(n).padStart(w, "0");
		return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)}${sep}${p(ms % 1000, 3)}`;
	};
	const srt = (lines, from = 0) => lines.map((x, i) => `${i + 1}\n${stamp(x.start - from, ",")} --> ${stamp(x.end - from, ",")}\n${x.say}\n`).join("\n");
	writeFileSync(join(media, "subtitles.srt"), srt(timeline));
	const dir = tourDir;
	mkdirSync(takeDir, { recursive: true });
	const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
	let md = `# Voice-over script: ${TOUR}\n\nThe tour lasts ${mmss(total)} in ${sections.length} sections, each its own video in \`dev/showcase/out/${TOUR}/\`.\nTimes are from the start of each section's video. Each line shows when its caption is on screen and how long it stays.\nThe captions are paced at about 180 words a minute; say them in your own words if you like. Each section has its subtitles beside its video.\n`;
	for (const s of sections) {
		const lines = timeline.filter((x) => x.start >= s.start - 0.01 && x.start < s.end - 0.01);
		writeFileSync(join(takeDir, s.file + ".srt"), srt(lines, s.start));
		md += `\n## ${s.file} (${mmss(s.end - s.start)})\n\n`;
		let title = "";
		for (const x of lines) {
			if (x.title !== title && x.title !== s.name) { md += `\n**${x.title}**\n\n`; title = x.title; }
			md += `- **${mmss(x.start - s.start)}** (${(x.end - x.start).toFixed(1)} s): ${x.say}\n`;
		}
	}
	writeFileSync(join(here, `voiceover-${TOUR}.md`), md);
	// The same lines for the prompter (prompter.html), as a script it can load straight from disk.
	const prompt = sections.map((s) => ({
		file: s.file, name: s.name, duration: +(s.end - s.start).toFixed(2),
		lines: timeline.filter((x) => x.start >= s.start - 0.01 && x.start < s.end - 0.01).map((x) => ({ start: +(x.start - s.start).toFixed(2), end: +(x.end - s.start).toFixed(2), title: x.title, say: x.say })),
	}));
	writeFileSync(join(dir, "script.js"), `// Made by render.mjs from the tour's timeline: what to say in each section, and when.\nwindow.PROMPT = ${JSON.stringify({ tour: TOUR, sections: prompt }, null, 1)};\n`);
	console.log("script", mmss(total), sections.length, "sections", timeline.length, "lines");
}