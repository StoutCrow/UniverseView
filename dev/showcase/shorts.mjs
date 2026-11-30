// Vertical shorts (1080 x 1920, 9:16) for YouTube Shorts and TikTok, cut from the recorded clips.
//   node dev/showcase/shorts.mjs [name-filter]
// Each short: the clip cropped to what matters, a title band above it, timed captions below it,
// and a three-second end card. Brand type (Segoe UI), paper and ink, one accent. No sound: add
// music in the app you post from. Output: dev/showcase/out/shorts/<name>.mp4 (git-ignored).
// Needs the clips in raw/clips/ (record.mjs) and ffmpeg on the PATH (or FFMPEG).
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const CLIPS = join(HERE, "raw", "clips");
const OUT = join(HERE, "out", "shorts");
const LOGO = resolve(HERE, "../../docs/brand/logo.png");
const FFMPEG = process.env.FFMPEG || "ffmpeg";
const W = 1080, H = 1920, FPS = 30, END = 3;
const INK = "0x14120f", PAPER = "0xf1eee6", MUTED = "0x6b665c", ACCENT = "0x5b3fe0";
const BLACK = "C\\:/Windows/Fonts/seguibl.ttf", BOLD = "C\\:/Windows/Fonts/segoeuib.ttf", REGULAR = "C\\:/Windows/Fonts/segoeui.ttf";

// crop: the part of the 1920 x 1200 clip to show, scaled to the full width.
// notes: captions under the clip, each until the next (times in the clip's seconds).
const SHORTS = [
	{
		name: "timeline-zoom", clip: "timeline-zoom",
		kicker: "Timeline", title: "From centuries\nto single days",
		crop: { x: 280, y: 0, w: 1280, h: 1200 },
		notes: [
			{ at: 0.3, text: "Scroll to zoom.\nEvery row stays where it is." },
			{ at: 5.5, text: "Drag to move\nalong the years." },
			{ at: 11, text: "Switch to Lineage:\nthe same years, as houses." },
		],
	},
	{
		name: "family-tree-styles", clip: "family-styles",
		kicker: "Family tree", title: "One tree,\nany card style",
		crop: { x: 840, y: 60, w: 1080, h: 860 },
		notes: [
			{ at: 0.3, text: "Henry VIII's family,\nfrom his notes." },
			{ at: 3, text: "Pick a card style\nin Options." },
			{ at: 8, text: "The tree redraws\nto fit each one." },
		],
	},
	{
		name: "map-play", clip: "map-play",
		kicker: "Map", title: "Play history\non the map",
		crop: { x: 280, y: 0, w: 1280, h: 1200 },
		notes: [
			{ at: 0.3, text: "Tudor England,\nfrom ordinary notes." },
			{ at: 2.5, text: "Press play: places, battles\nand journeys appear by date." },
		],
	},
];

const esc = (p) => p.replace(/\\/g, "/").replace(/:/g, "\\:");
function textFile(dir, name, text) {
	const p = join(dir, name);
	writeFileSync(p, text, "utf8");
	return esc(p);
}

function make(s) {
	const dir = join(OUT, "tmp", s.name);
	mkdirSync(dir, { recursive: true });
	const src = join(CLIPS, s.clip);
	const meta = JSON.parse(readFileSync(join(src, "frames.json"), "utf8"));
	const frames = meta.frames;
	const clipDur = meta.duration;
	// Concat list: each frame held until the next one's time; the last until the clip's end.
	let list = "";
	frames.forEach((f, i) => {
		const next = i + 1 < frames.length ? frames[i + 1].t : clipDur;
		list += `file '${join(src, f.f).replace(/\\/g, "/")}'\nduration ${(next - f.t).toFixed(4)}\n`;
	});
	list += `file '${join(src, frames.at(-1).f).replace(/\\/g, "/")}'\n`;
	const listFile = join(dir, "frames.txt");
	writeFileSync(listFile, list);

	const total = clipDur + END;
	const ch = Math.round((s.crop.h * W) / s.crop.w / 2) * 2;
	// Title, then caption, then the clip: TikTok and Shorts cover the bottom ~450 px and the right edge.
	const capY = 420;
	const cy = 610;
	const card = `gte(t,${clipDur.toFixed(3)})`;

	const f = [];
	f.push(`[0:v]fps=${FPS},crop=${s.crop.w}:${s.crop.h}:${s.crop.x}:${s.crop.y},scale=${W}:${ch}:flags=lanczos,setsar=1[clip]`);
	f.push(`color=c=${PAPER}:s=${W}x${H}:r=${FPS}:d=${total.toFixed(3)}[bg]`);
	f.push(`[bg][clip]overlay=0:${cy}:eof_action=repeat[v0]`);
	let v = "v0", n = 0;
	const add = (filter) => { const o = `v${++n}`; f.push(`[${v}]${filter}[${o}]`); v = o; };
	add(`drawbox=x=0:y=${cy - 1}:w=${W}:h=1:color=0xd9d4c7:t=fill`);
	add(`drawbox=x=0:y=${cy + ch}:w=${W}:h=1:color=0xd9d4c7:t=fill`);
	add(`drawtext=fontfile='${BOLD}':textfile='${textFile(dir, "kicker.txt", s.kicker)}':fontsize=40:fontcolor=${ACCENT}:x=72:y=96`);
	add(`drawtext=fontfile='${BLACK}':textfile='${textFile(dir, "title.txt", s.title)}':fontsize=84:line_spacing=6:fontcolor=${INK}:x=72:y=150`);
	s.notes.forEach((note, i) => {
		const end = i + 1 < s.notes.length ? s.notes[i + 1].at : clipDur;
		add(`drawtext=fontfile='${REGULAR}':textfile='${textFile(dir, `note${i}.txt`, note.text)}':fontsize=54:line_spacing=10:fontcolor=${INK}:x=72:y=${capY}:enable='between(t,${note.at},${end.toFixed(3)})'`);
	});
	add(`drawtext=fontfile='${REGULAR}':text='UniverseView for Obsidian':fontsize=36:fontcolor=${MUTED}:x=72:y=${H - 140}:enable='lt(t,${clipDur.toFixed(3)})'`);
	// End card.
	f.push(`color=c=${PAPER}:s=${W}x${H}:r=${FPS}:d=${total.toFixed(3)}[paper]`);
	f.push(`[1:v]scale=360:360,format=rgba[logo]`);
	f.push(`[paper][logo]overlay=(W-w)/2:520[endcard]`);
	f.push(`[${v}][endcard]overlay=0:0:enable='${card}'[e0]`);
	v = "e0";
	const centre = (file, text, size, colour, y, font = BOLD) =>
		add(`drawtext=fontfile='${font}':textfile='${textFile(dir, file, text)}':fontsize=${size}:fontcolor=${colour}:x=(w-text_w)/2:y=${y}:enable='${card}'`);
	centre("end1.txt", "UniverseView", 96, INK, 940, BLACK);
	centre("end2.txt", "Free plugin for Obsidian", 52, INK, 1080, REGULAR);
	centre("end3.txt", "Coded by Claude, Anthropic's AI", 44, MUTED, 1170, REGULAR);
	centre("end4.txt", "github.com/StoutCrow/universe-view", 44, ACCENT, 1290, REGULAR);
	f.push(`[${v}]format=yuv420p[out]`);

	const graph = join(dir, "graph.txt");
	writeFileSync(graph, f.join(";\n"));
	const out = join(OUT, `${s.name}.mp4`);
	const r = spawnSync(FFMPEG, [
		"-y", "-hide_banner", "-loglevel", "error",
		"-f", "concat", "-safe", "0", "-i", listFile,
		"-loop", "1", "-i", LOGO,
		"-/filter_complex", graph, "-map", "[out]",
		"-t", total.toFixed(3), "-r", String(FPS),
		"-c:v", "libx264", "-preset", "slow", "-crf", "20", "-movflags", "+faststart",
		out,
	], { stdio: "inherit" });
	if (r.status !== 0) throw new Error(`ffmpeg failed for ${s.name}`);
	console.log(`${out}  ${total.toFixed(1)} s`);
}

const filter = process.argv[2] ?? "";
for (const s of SHORTS) if (s.name.includes(filter)) make(s);
