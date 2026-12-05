// The facts the making-of video shows, read from git, the CHANGELOG, the source and the tests, so a later version only
// re-runs this: node dev/showcase/making-of-data.mjs  ->  dev/showcase/out/making-of-data.js (window.MAKING).
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, "..", "..");
const git = (...a) => {
	const r = spawnSync("git", a, { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 });
	if (r.status) throw new Error(r.stderr);
	return r.stdout.trim();
};

// Versions: the tags, oldest first, bare (1.1.0 ... 5.1.3).
const versions = git("for-each-ref", "refs/tags", "--sort=creatordate", "--format=%(refname:short)|%(creatordate:short)")
	.split("\n").filter((l) => /^\d+\.\d+\.\d+\|/.test(l)).map((l) => { const [v, date] = l.split("|"); return { v, date }; });

// Commits per day.
const days = {};
for (const d of git("log", "--format=%ad", "--date=short").split("\n")) days[d] = (days[d] ?? 0) + 1;
const perDay = Object.entries(days).sort(([a], [b]) => a.localeCompare(b));

// Who wrote it: the Co-Authored-By trailers. Two 3.0.0 commits say Opus 5.5 but were written by Sonnet 5.5 (memory
// "honest-model-attribution"), so they are moved across here; keep this true if more are found.
const MISLABELLED_OPUS = 2;
const models = {};
for (const m of git("log", "--format=%b").matchAll(/Co-Authored-By: Claude ([A-Za-z]+ [\d.]+)/g)) models[m[1]] = (models[m[1]] ?? 0) + 1;
if (models["Opus 5.5"]) { models["Opus 5.5"] -= MISLABELLED_OPUS; models["Sonnet 5.5"] = (models["Sonnet 5.5"] ?? 0) + MISLABELLED_OPUS; }

// Size of the code: TypeScript and CSS under src/.
const files = git("ls-files", "src").split("\n");
const lines = files.filter((f) => /\.(ts|css)$/.test(f)).reduce((n, f) => n + readFileSync(join(root, f), "utf8").split("\n").length, 0);
let added = 0;
for (const m of git("log", "--shortstat", "--format=").matchAll(/(\d+) insertion/g)) added += +m[1];

// Tests: the last run's count, or the asserts in the file when none has run.
let tests = 0;
try {
	const r = spawnSync(process.execPath, [join(root, "dev", "out", "tests.js")], { cwd: root, encoding: "utf8" });
	tests = +(/(\d+) passed/.exec(r.stdout)?.[1] ?? 0);
} catch { /* not built */ }

// A real piece of the code to scroll past: the start of historyOf, which draws a nation's marks.
const src = readFileSync(join(root, "src", "render", "history.ts"), "utf8").split("\n");
const at = src.findIndex((l) => l.startsWith("export function historyOf"));
const code = src.slice(at - 1, at + 14).map((l) => l.replace(/\t/g, "  "));

// The functions the tests import, for the test run to scroll past (real names, not made up).
const tested = [...new Set([...readFileSync(join(root, "dev", "tests.ts"), "utf8").matchAll(/^import \{([^}]+)\} from "\.\.\/src/gm)]
	.flatMap((m) => m[1].split(",").map((s) => s.replace(/^\s*type\s+/, "").trim())).filter((s) => /^[a-z]\w+$/.test(s)))];

// The CHANGELOG's version headings, newest first, so the count includes versions folded into another release.
const changelog = [...readFileSync(join(root, "CHANGELOG.md"), "utf8").matchAll(/^## (\d+\.\d+\.\d+)/gm)].map((m) => m[1]);

const MAKING = {
	versions, perDay, models, files: files.length, lines, added, tests, code, tested,
	changelogVersions: changelog.length,
	commits: +git("rev-list", "--count", "HEAD"),
	first: versions[0], last: versions.at(-1),
};
mkdirSync(join(here, "out"), { recursive: true });
writeFileSync(join(here, "out", "making-of-data.js"), `window.MAKING = ${JSON.stringify(MAKING, null, 1)};\n`);
console.log(`${versions.length} versions, ${MAKING.commits} commits, ${lines} lines, ${tests} tests,`, models);

// Self-check: the numbers the video leans on must be there.
if (!versions.length || !MAKING.commits || !lines || !code.length) throw new Error("making-of data incomplete");
