// Builds a tour (tours/<tour>.js) from raw/ screenshots, raw/clips/ and scenes.js:
//   node dev/showcase/render.mjs pictures <tour>  -> docs/media/<tour>/NN-name.jpg (annotated, 3200 x 1680)
//   node dev/showcase/render.mjs video <tour>     -> dev/showcase/out/universeview-<tour>.mp4, plus the script
//   node dev/showcase/render.mjs script <tour>    -> dev/showcase/voiceover-<tour>.md and docs/media/<tour>/subtitles.srt
// Serves this folder on port 5190 (or UV_HTTP_PORT) for the headless browser; needs no harness. To run beside another
// render, set UV_HTTP_PORT and UV_CDP_PORT (cdp.mjs) to free ports: each run then has its own server and browser.
import { createServer } from "node:http";
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, renameSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { buildSync } from "esbuild";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { ensureBrowser, connect, sleep } from "./cdp.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
const TOUR = process.argv[3] ?? "full";
const media = join(here, "..", "..", "docs", "media", TOUR);
const outDir = join(here, "out");
mkdirSync(media, { recursive: true });
mkdirSync(outDir, { recursive: true });
// Each recording goes in its own take folder (out/<tour>/<date>/), so a re-do never overwrites the one being narrated.
const arg = (name) => (process.argv.indexOf(name) > 0 ? process.argv[process.argv.indexOf(name) + 1] : null);
let PROMPT_SECTIONS = []; // the lines of each section, set by writeScript
const linesFile = (s, sec) => `window.LINES = window.LINES || {};\nwindow.LINES[${JSON.stringify(s.file)}] = ${JSON.stringify(sec)};\n`;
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
/** Integrated loudness in LUFS (EBU R128), so levels can be set with one plain gain. */
function loudness(file) {
	const err = spawnSync(ffmpeg(), ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128", "-f", "null", "-"], { encoding: "utf8" }).stderr;
	const m = [...err.matchAll(/^\s+I:\s+(-?[\d.]+) LUFS/gm)].pop();
	if (!m) throw new Error("could not measure the loudness of " + file);
	return +m[1];
}
/** Length in seconds, and whether there is a sound track, read from `ffmpeg -i`. */
function probe(file) {
	const err = spawnSync(ffmpeg(), ["-hide_banner", "-i", file], { encoding: "utf8" }).stderr;
	const m = /Duration: (\d+):(\d+):(\d+\.\d+)/.exec(err);
	return { seconds: m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : 0, audio: /Audio:/.test(err) };
}
// The plugin's own sound voices and pad (src/ui/soundvoices.ts), bundled for the video page as UVSound, so the
// videos play exactly what the plugin plays. Built fresh each run, so it never goes stale.
buildSync({ entryPoints: [join(here, "..", "..", "src", "ui", "soundvoices.ts")], bundle: true, format: "iife", globalName: "UVSound", outfile: join(outDir, "soundvoices.js"), logLevel: "error" });
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".css": "text/css" };
const HTTP = +(process.env.UV_HTTP_PORT || 5190);
const server = createServer((req, res) => {
	const path = normalize(join(here, decodeURIComponent(new URL(req.url, "http://x").pathname)));
	if (!path.startsWith(here) || !existsSync(path)) return res.writeHead(404).end();
	// no-store: the headless browser keeps its profile between runs, and must never draw from an old copy of a page.
	res.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream", "cache-control": "no-store" }).end(readFileSync(path));
}).listen(HTTP);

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
		await c.send("Page.navigate", { url: `http://localhost:${HTTP}/annotate.html?tour=${encodeURIComponent(TOUR)}&n=${i}` });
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
	await c.send("Page.navigate", { url: `http://localhost:${HTTP}/video.html?record&tour=${encodeURIComponent(TOUR)}` });
	await sleep(500);
	await until(`window.videoState === "ready"`);
	const sectionList = await c.evaluate(`window.SECTIONS`);
	writeScript(await c.evaluate(`window.SUBTITLES`), await c.evaluate(`TOTAL`), sectionList);
	// `script` on its own: give each section's newest recording the lines that match the tour now (the pictures are unchanged).
	if (process.argv[2] === "script") for (const [i, s] of sectionList.entries()) { const p = latest(s.file); if (p) writeFileSync(join(p, "..", s.file + ".lines.js"), linesFile(s, PROMPT_SECTIONS[i])); }
}

if (process.argv[2] === "video") {
	// Each section is its own file: `--part <n>` (or a name) re-renders just that one. Every frame is drawn from its time
	// alone (jpeg(t) in video.html) and piped to ffmpeg, as the trailer is, so a busy PC can never make it stall or jump.
	const sections = await c.evaluate(`window.SECTIONS`);
	const want = arg("--part");
	const dir = takeDir;
	mkdirSync(dir, { recursive: true });
	const { spawn } = await import("node:child_process");
	for (const [i, s] of sections.entries()) {
		// A number picks the section by position only ("0" must not match every file name); anything else matches the name.
		if (want !== null && (/^\d+$/.test(want) ? String(i) !== want : !s.file.includes(want))) continue;
		await c.send("Page.navigate", { url: `http://localhost:${HTTP}/video.html?record&tour=${encodeURIComponent(TOUR)}` });
		await sleep(500);
		await until(`window.videoState === "ready"`);
		const out = join(dir, s.file + ".mp4");
		// Sections start and end on the tour's own frame grid, so their sound (cut the same way in renderSound) meets exactly at the joins.
		const first = Math.round(s.start * 30), frames = Math.round(s.end * 30) - first;
		console.log(`rendering ${s.file} (${(s.end - s.start).toFixed(1)} s, ${frames} frames)`);
		const ff = spawn(ffmpeg(), ["-y", "-hide_banner", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", "30", "-i", "pipe:0",
			"-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-r", "30", "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] });
		const done = new Promise((ok) => ff.on("close", ok));
		for (let f = 0; f < frames; f++) {
			const jpg = Buffer.from(await c.evaluate(`jpeg(${((first + f) / 30).toFixed(4)})`), "base64");
			if (!ff.stdin.write(jpg)) await new Promise((ok) => ff.stdin.once("drain", ok));
		}
		ff.stdin.end();
		if (await done) throw new Error("ffmpeg could not encode " + s.file);
		console.log("saved", out);
		const misses = await c.evaluate(`window.FRAME_MISSES`);
		if (misses.length) console.log(`WARNING ${s.file}: ${misses.length} clip frame(s) would not load and show the frame before: ${misses.slice(0, 5).join(", ")}`);
		// The lines this recording was timed with, kept beside it, so the prompter follows the video it plays even if the tour changes later.
		writeFileSync(join(dir, s.file + ".lines.js"), linesFile(s, PROMPT_SECTIONS[i]));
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
	if (!(await c.evaluate(`window.padInstruments`))) console.log(`WARNING ${s.file}: no recorded instruments (run node dev/showcase/samples.mjs); the music is the synth pad alone`);
	const grab = async (name) => {
		const size = await c.evaluate(`window.${name}.length`);
		let b64 = "";
		for (let at = 0; at < size; at += 4_000_000) b64 += await c.evaluate(`window.${name}.slice(${at}, ${at + 4_000_000})`);
		return Buffer.from(b64, "base64");
	};
	mkdirSync(takeDir, { recursive: true });
	const sfx = join(takeDir, s.file + ".sfx.wav"), music = join(takeDir, s.file + ".music.wav");
	const out = join(takeDir, s.file + ".mp4"), tmp = join(takeDir, s.file + ".tmp.mp4");
	writeFileSync(sfx, await grab("soundBase64"));
	writeFileSync(music, await grab("padBase64"));
	// The effects and the pad are mixed as they are: each was levelled on its own (effects at -9 dB, pad at about -23 dB).
	const r = spawnSync(ffmpeg(), ["-y", "-hide_banner", "-loglevel", "error", "-i", src, "-i", sfx, "-i", music, "-filter_complex", "[1:a][2:a]amix=inputs=2:normalize=0:duration=longest[a]", "-map", "0:v:0", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest", tmp], { encoding: "utf8" });
	if (r.status) throw new Error(r.stderr);
	renameSync(tmp, out);
	console.log("sound", s.file, cues, "cues + pad ->", out);
}
if (process.argv[2] === "sound") {
	await c.send("Page.navigate", { url: `http://localhost:${HTTP}/video.html?record&tour=${encodeURIComponent(TOUR)}` });
	await sleep(500);
	await until(`window.videoState === "ready"`);
	const want = arg("--part");
	for (const [i, s] of (await c.evaluate(`window.SECTIONS`)).entries()) {
		if (want !== null && (/^\d+$/.test(want) ? String(i) !== want : !s.file.includes(want))) continue;
		await addSound(i, s);
	}
}

// Puts your narration into each section: node render.mjs voice <tour> [--part n]
// Narration files go in dev/showcase/out/<tour>/voice/ named like the section (00-intro.wav, 02-time.mp3, ...; wav, mp3, m4a or flac).
// The voice is levelled for speech, and the effects and the pad dip under it while you speak. Result: <section>.narrated.mp4 in this take's folder.
if (process.argv[2] === "voice") {
	await c.send("Page.navigate", { url: `http://localhost:${HTTP}/video.html?record&tour=${encodeURIComponent(TOUR)}` });
	await sleep(500);
	await until(`window.videoState === "ready"`);
	const want = arg("--part");
	mkdirSync(join(tourDir, "voice"), { recursive: true });
	for (const [i, s] of (await c.evaluate(`window.SECTIONS`)).entries()) {
		if (want !== null && (/^\d+$/.test(want) ? String(i) !== want : !s.file.includes(want))) continue;
		const say = ["wav", "mp3", "m4a", "flac"].map((e) => join(tourDir, "voice", `${s.file}.${e}`)).find((p) => existsSync(p));
		const video = latest(s.file);
		if (!say || !video) { console.log(say ? "no video yet for" : "no narration yet for", s.file); continue; }
		const stems = video.replace(/\.mp4$/, "");
		if (!existsSync(stems + ".sfx.wav")) throw new Error(`${s.file}: no sound stems beside ${video}; run "sound" first`);
		const seconds = probe(video).seconds;
		mkdirSync(takeDir, { recursive: true });
		const out = join(takeDir, s.file + ".narrated.mp4");
		// One fixed gain to bring the voice to -17 LUFS, and a limiter that only catches the loudest peaks. loudnorm was
		// used here before: in one pass it rides the level up and down like a compressor and flattens the voice.
		const gain = (-17 - loudness(say)).toFixed(1);
		const filter = `[1:a]volume=${gain}dB,alimiter=limit=0.84:attack=3:release=60:level=0,aformat=sample_rates=44100:channel_layouts=mono,asplit=3[v][vs][vs2];` +
			"[2:a][vs]sidechaincompress=threshold=0.02:ratio=6:attack=30:release=500[fx];[3:a][vs2]sidechaincompress=threshold=0.02:ratio=10:attack=30:release=700[pad];" +
			"[fx][pad]amix=inputs=2:normalize=0[bed];[v][bed]amix=inputs=2:normalize=0:duration=longest[a]";
		const r = spawnSync(ffmpeg(), ["-y", "-hide_banner", "-loglevel", "error", "-i", video, "-i", say, "-i", stems + ".sfx.wav", "-i", stems + ".music.wav", "-filter_complex", filter, "-map", "0:v:0", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-t", String(seconds), out], { encoding: "utf8" });
		if (r.status) throw new Error(r.stderr);
		console.log("narrated", s.file, "->", out);
	}
}

// The trailer: node render.mjs trailer. Every frame of trailer.html is drawn from its time alone and piped to ffmpeg with the
// music it makes, so it is animated, not recorded: out/trailer/universeview-<version>-trailer.mp4. `--stills 3 12 31` saves single frames to check.
if (process.argv[2] === "trailer") {
	await c.send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
	// --page trailer-5.1.html renders another trailer, into its own folder (out/trailer-5.1/), so the 5.0 one is never overwritten.
	const page = arg("--page") ?? "trailer.html";
	await c.send("Page.navigate", { url: `http://localhost:${HTTP}/${page}` });
	await sleep(500);
	await until(`window.ready === true`, 60000);
	const dir = join(outDir, page.replace(/\.html$/, ""));
	mkdirSync(dir, { recursive: true });
	const stills = process.argv.indexOf("--stills");
	if (stills > 0) {
		for (const t of process.argv.slice(stills + 1)) writeFileSync(join(process.env.STILLS ?? dir, `trailer-${t}.jpg`), Buffer.from(await c.evaluate(`jpeg(${+t})`), "base64"));
		console.log("saved", process.argv.length - stills - 1, "stills");
	} else {
		// --mix music or --mix sfx saves only that stem (trailer-stem-<mix>.wav, not normalised) and makes no video.
		const mix = arg("--mix") ?? "all";
		await c.evaluate(`renderAudio(${JSON.stringify(mix)})`);
		const wavSize = await c.evaluate(`window.audioBase64.length`);
		let wav = "";
		for (let at = 0; at < wavSize; at += 4_000_000) wav += await c.evaluate(`window.audioBase64.slice(${at}, ${at + 4_000_000})`);
		const wavFile = join(dir, mix === "all" ? "trailer-music.wav" : `trailer-stem-${mix}.wav`);
		writeFileSync(wavFile, Buffer.from(wav, "base64"));
		if (mix !== "all") { console.log("stem ->", wavFile); process.exit(0); }
		// A page can name its own file (making-of.html does); a trailer is named from its version.
		const out = join(dir, await c.evaluate(`window.TRAILER_FILE ?? \`universeview-\${window.TRAILER_VERSION ?? "5.0"}-trailer.mp4\``));
		const { spawn } = await import("node:child_process");
		const ff = spawn(ffmpeg(), ["-y", "-hide_banner", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", "30", "-i", "pipe:0", "-i", wavFile,
			"-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p", "-r", "30", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] });
		const done = new Promise((ok) => ff.on("close", ok));
		const frames = 45 * 30;
		for (let i = 0; i < frames; i++) {
			const jpg = Buffer.from(await c.evaluate(`jpeg(${(i / 30).toFixed(4)})`), "base64");
			if (!ff.stdin.write(jpg)) await new Promise((ok) => ff.stdin.once("drain", ok));
			if (i % 150 === 0) console.log("frame", i, "of", frames);
		}
		ff.stdin.end();
		await done;
		console.log("trailer ->", out);
	}
}

// A YouTube upload kit: node render.mjs youtube <tour> [--narrated]
// Writes out/<tour>/youtube/: the video (the newest joined cut, remuxed with the index first so it starts playing at once),
// a 1280 x 720 thumbnail, captions, and youtube.md with a title, description, tags and chapters to paste. Nothing is uploaded.
if (process.argv[2] === "youtube") {
	await c.send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
	await c.send("Page.navigate", { url: `http://localhost:${HTTP}/video.html?record&tour=${encodeURIComponent(TOUR)}` });
	await sleep(500);
	await until(`window.videoState === "ready"`);
	// A finished cut (levelled for upload) wins over the plain join when a take has one: UniverseView-<version>-showcase.mp4.
	const name = `universeview-${TOUR}${process.argv.includes("--narrated") ? "-narrated" : ""}.mp4`;
	const takes = readdirSync(tourDir, { withFileTypes: true }).filter((e) => e.isDirectory() && /^\d{4}-\d{2}-\d{2}/.test(e.name)).map((e) => e.name).sort().reverse();
	const finished = takes.map((t) => readdirSync(join(tourDir, t)).find((f) => /^UniverseView-.*-showcase\.mp4$/.test(f)) && join(tourDir, t, readdirSync(join(tourDir, t)).find((f) => /^UniverseView-.*-showcase\.mp4$/.test(f)))).find(Boolean);
	const src = finished ?? takes.map((t) => join(tourDir, t, name)).find((p) => existsSync(p));
	if (!src) throw new Error(`No ${name} yet: run "join ${TOUR}${process.argv.includes("--narrated") ? " --narrated" : ""}" first.`);
	const out = join(tourDir, "youtube");
	mkdirSync(out, { recursive: true });
	const version = await c.evaluate(`TOUR.version`), title = await c.evaluate(`TOUR.title`), tagline = await c.evaluate(`TOUR.tagline`);
	const video = join(out, `universeview-${version}.mp4`);
	const m = spawnSync(ffmpeg(), ["-y", "-hide_banner", "-loglevel", "error", "-i", src, "-c", "copy", "-movflags", "+faststart", video], { encoding: "utf8" });
	if (m.status) throw new Error(m.stderr);
	// The thumbnail: the intro card, at YouTube's size.
	await c.evaluate(`frame(5); 1`);
	await sleep(800);
	await c.evaluate(`frame(5); 1`);
	const png = await c.send("Page.captureScreenshot", { format: "png" });
	const big = join(out, "thumbnail-source.png");
	writeFileSync(big, Buffer.from(png.data, "base64"));
	const th = spawnSync(ffmpeg(), ["-y", "-hide_banner", "-loglevel", "error", "-i", big, "-vf", "scale=1280:720", "-q:v", "3", join(out, "thumbnail.jpg")], { encoding: "utf8" });
	if (th.status) throw new Error(th.stderr);
	rmSync(big);
	// Captions from the tour's own lines; chapters from the real length of each section (YouTube wants each at least 10 s, from 0:00).
	if (existsSync(join(media, "subtitles.srt"))) writeFileSync(join(out, "captions.srt"), readFileSync(join(media, "subtitles.srt")));
	const secs = await c.evaluate(`window.SECTIONS`);
	let at = 0;
	const marks = secs.map((s) => { const len = probe(latest(s.file, process.argv.includes("--narrated") && latest(s.file, ".narrated.mp4") ? ".narrated.mp4" : ".mp4")).seconds; const m = { name: s.name, at, len }; at += len; return m; });
	const stamp = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
	const chapters = marks.filter((x) => x.name !== "intro" && x.name !== "end").map((x, i) => `${stamp(i === 0 ? 0 : x.at)} ${x.name}`);
	const md = `# YouTube upload: ${title}

Files in this folder: \`universeview-${version}.mp4\` (${stamp(at)} long), \`thumbnail.jpg\` (1280 x 720), \`captions.srt\`.
Nothing here is uploaded: do that yourself in YouTube Studio.

## Title

${title}: ${tagline}

## Description (paste as it is)

${title}, a plugin for Obsidian that turns your notes into timelines, family trees, maps and more.
${tagline}.

Everything in this video is the real plugin, recorded live on the example vault (the Tudors).

Chapters:
${chapters.join("\n")}

Get it: install with the BRAT plugin, or from the latest release on GitHub:
https://github.com/StoutCrow/UniverseView
Guide: https://stoutcrow.github.io/UniverseView/

UniverseView is coded entirely by Claude, Anthropic's AI, directed by Oli_G.${process.argv.includes("--narrated") ? " Narrated by Oli_G." : ""} This video, its sound effects and the scripts that make it were made by Claude (Opus 5.5 and Sonnet 5.5). The sound effects and the synth chords are made by the plugin itself, with Web Audio; the strings and piano are recorded instruments from the Versilian Community Sample Library (VCSL) and Versilian Studios Chamber Orchestra 2 Community Edition (VSCO 2 CE), both CC0.
Map tiles: OpenStreetMap contributors.

## Tags

obsidian, obsidian plugin, timeline, family tree, worldbuilding, map, knowledge base, note taking, ${version}

## Settings in YouTube Studio

- Audience: not made for kids. Category: Education (or Science and Technology).
- Thumbnail: upload \`thumbnail.jpg\`.
- Subtitles: upload \`captions.srt\` only if your narration follows the script; the captions are the script's lines, not what you actually say. YouTube can make its own captions from your voice instead.
- Visibility: leave it Private or Unlisted until you have watched it all the way through.
`;
	writeFileSync(join(out, "youtube.md"), md);
	console.log("youtube kit ->", out, stamp(at));
}

// Joins the newest recording of every section into one video: node render.mjs join <tour>
// (re-encoded, because separate recordings rarely join cleanly by copying).
if (process.argv[2] === "join") {
	await c.send("Page.navigate", { url: `http://localhost:${HTTP}/video.html?record&tour=${encodeURIComponent(TOUR)}` });
	await sleep(500);
	await until(`window.videoState === "ready"`);
	// --narrated joins each section's narrated cut where there is one (and its plain cut where there is not).
	const sections = await c.evaluate(`window.SECTIONS`);
	const files = sections.map((s) => (process.argv.includes("--narrated") && latest(s.file, ".narrated.mp4")) || latest(s.file));
	if (files.includes(null)) throw new Error("A section has no recording yet: " + files.map((f, i) => (f ? "" : i)).join(" "));
	const sound = files.every((f) => probe(f).audio);
	// Each section's sound is cut (or padded) to exactly its frames, at 1470 samples a frame (44.1 kHz, 30 fps):
	// the music runs on across sections, so the joins meet sample for sample instead of a few milliseconds apart.
	const samples = (s) => (Math.round(s.end * 30) - Math.round(s.start * 30)) * 1470;
	const audio = sound ? files.map((_, i) => `[${i}:a:0]aresample=44100,apad=whole_len=${samples(sections[i])},atrim=end_sample=${samples(sections[i])},asetpts=PTS-STARTPTS[a${i}];`).join("") : "";
	const filter = audio + files.map((_, i) => `[${i}:v:0]` + (sound ? `[a${i}]` : "")).join("") + `concat=n=${files.length}:v=1:a=${sound ? 1 : 0}[v]` + (sound ? "[a]" : "");
	const out = join(takeDir, `universeview-${TOUR}${process.argv.includes("--narrated") ? "-narrated" : ""}.mp4`);
	mkdirSync(takeDir, { recursive: true });
	const r = spawnSync(ffmpeg(), ["-y", "-hide_banner", "-loglevel", "error", ...files.flatMap((f) => ["-i", f]), "-filter_complex", filter, "-map", "[v]", ...(sound ? ["-map", "[a]"] : []), "-r", "30", "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", ...(sound ? ["-c:a", "aac", "-b:a", "320k"] : []), out], { encoding: "utf8" });
	if (r.status) throw new Error(r.stderr);
	console.log("joined", files.length, "sections ->", out, sound ? "(with sound)" : "(no sound)");
}

// Checks a tour before and after recording: node render.mjs check <tour>
//  - every live clip: frames that change and change back (flicker), and frames out of time order;
//  - every recorded section: its length against the timeline's (a gap means held or dropped frames);
//  - the tour's length against its budget, if it has one.
if (process.argv[2] === "check") {
	await c.send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
	await c.send("Page.navigate", { url: `http://localhost:${HTTP}/video.html?record&tour=${encodeURIComponent(TOUR)}` });
	await sleep(500);
	await until(`window.videoState === "ready"`);
	let bad = 0;
	const fallbacks = await c.evaluate(`window.FALLBACKS`);
	if (fallbacks.length) console.log(`NOT YET SHOT IN THEIR THEME (shown in the default look): ${fallbacks.join(", ")}`);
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
	await c.send("Page.navigate", { url: `http://localhost:${HTTP}/video.html?record&tour=${encodeURIComponent(TOUR)}` });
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
	await c.send("Page.navigate", { url: `http://localhost:${HTTP}/contact.html?names=${process.argv[3]}` });
	await sleep(300);
	await until(`document.body?.dataset.ready === "1"`);
	const png = await c.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
	writeFileSync(process.argv[4], Buffer.from(png.data, "base64"));
}

if (["video", "script", "sound", "voice", "join", "check"].includes(process.argv[2])) {
	await c.send("Page.navigate", { url: `http://localhost:${HTTP}/video.html?record&tour=${encodeURIComponent(TOUR)}` });
	await sleep(500);
	await until(`window.videoState === "ready"`);
	indexVideos(await c.evaluate(`window.SECTIONS`));
}
c.close();
server.close();
process.exit(0); // an open browser connection would otherwise keep this process (and its port) alive

/** Tells the prompter which recording is the newest of each section (out/<tour>/videos.js), so it never plays an old take. */
function indexVideos(sections) {
	const map = {};
	for (const s of sections) { const p = latest(s.file); if (p) map[s.file] = p.slice(tourDir.length + 1).replace(/\\/g, "/"); }
	writeFileSync(join(tourDir, "videos.js"), `// Made by render.mjs: the newest recording of each section.\nwindow.VIDEOS = ${JSON.stringify(map, null, 1)};\n`);
}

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
	PROMPT_SECTIONS = prompt;
	writeFileSync(join(dir, "script.js"), `// Made by render.mjs from the tour's timeline: what to say in each section, and when.\nwindow.PROMPT = ${JSON.stringify({ tour: TOUR, sections: prompt }, null, 1)};\n`);
	console.log("script", mmss(total), sections.length, "sections", timeline.length, "lines");
}