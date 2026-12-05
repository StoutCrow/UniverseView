// Counts medieval words inside string literals, per file in src/. `node dev/word-sweep.mjs --write` records the baseline
// (dev/word-baseline.json); the node tests fail when any file has more than its baseline, so the count only goes down.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
const WORDS = /\b(realms?|lieges?|vass?als?|kingdoms?|duch(y|ies)|counties|county|baron(y|ies)?|castles?|fiefs?|feudal)\b/i;
const SKIP = /(^|\/)(i18n|armoria|language)\//;
function* walk(dir) { for (const d of readdirSync(dir, { withFileTypes: true })) { const p = join(dir, d.name); if (d.isDirectory()) yield* walk(p); else if (p.endsWith(".ts")) yield p; } }
export function sweep(root = "src") {
	const out = {};
	for (const f of walk(root)) {
		const rel = relative(root, f).replace(/\\/g, "/");
		if (SKIP.test(rel)) continue;
		let n = 0;
		for (const line of readFileSync(f, "utf8").split(/\r?\n/)) { if (/^\s*(\/\/|\*|\/\*)/.test(line)) continue; for (const m of line.matchAll(/(["'`])((?:\\.|(?!\1).)*)\1/g)) if (WORDS.test(m[2]) && /\s|^[A-Z]/.test(m[2])) { n++; break; } }
		if (n) out[rel] = n;
	}
	return out;
}
if (process.argv[1].endsWith("word-sweep.mjs")) {
	const now = sweep();
	if (process.argv.includes("--write")) { writeFileSync("dev/word-baseline.json", JSON.stringify(now, null, "\t") + "\n"); console.log("baseline written", Object.keys(now).length, "files", Object.values(now).reduce((a, b) => a + b, 0), "lines"); }
	else console.log(JSON.stringify(now, null, 1));
}
