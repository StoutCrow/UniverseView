// Shoots and records what a tour needs in each chapter's theme (the chapter's `theme` in tours/<tour>.js):
//   node dev/showcase/themed.mjs <tour> [theme-filter]      (needs the harness, as shoot.mjs does)
// Stills go to raw/<theme>/, clips to raw/clips/<theme>--<name>/. Scenes about the looks themselves (OWN_LOOK
// in tour.js) are not shot again. Run it again for one theme after a fix: only that theme's scenes are redone.
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { runInThisContext } from "node:vm";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const TOUR = process.argv[2] ?? "full";
const only = process.argv[3];

// scenes.js, tour.js and the tour itself are plain browser scripts that fill `window`.
globalThis.window = globalThis;
globalThis.THEMED = true;
for (const f of ["scenes.js", "tour.js", `tours/${TOUR}.js`]) runInThisContext(readFileSync(here + f, "utf8"), { filename: f });

const needs = new Map(); // theme -> { shots: Set, clips: Set }
for (const p of resolveTour(globalThis.TOUR)) {
	if (!p.look || (only && p.look !== only)) continue;
	const n = needs.get(p.look) ?? { shots: new Set(), clips: new Set() };
	if (p.kind === "shot") n.shots.add(p.shot.slice(p.look.length + 1));
	if (p.kind === "clip") n.clips.add(p.clip.slice(p.look.length + 2));
	needs.set(p.look, n);
}

for (const [theme, n] of needs) {
	const env = { ...process.env, UV_THEME: theme };
	if (n.shots.size) {
		console.log(`${theme}: ${n.shots.size} stills`);
		const r = spawnSync(process.execPath, [here + "shoot.mjs", "=" + [...n.shots].join(",")], { env, stdio: "inherit" });
		if (r.status) process.exit(r.status);
	}
	if (n.clips.size) {
		console.log(`${theme}: ${n.clips.size} clips`);
		const r = spawnSync(process.execPath, [here + "record.mjs", "=" + [...n.clips].join(",")], { env, stdio: "inherit" });
		if (r.status) process.exit(r.status);
	}
}
