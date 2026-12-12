// Per-version figures for docs/timeline.html, read from git tags.
// node dev/history-figures.mjs [--head X.Y.Z]   (--head counts an untagged HEAD as version X.Y.Z)
// Rewrites the "versions" list in docs/data/history.json and leaves the rest as it is.
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const FILE = "docs/data/history.json";
const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1 << 28 });
const headAt = process.argv.indexOf("--head");
const tags = git("tag", "--sort=creatordate").split("\n").filter((t) => /^\d+\.\d+\.\d+$/.test(t));
const refs = tags.map((t) => [t, t]);
if (headAt > 0 && !tags.includes(process.argv[headAt + 1])) refs.push([process.argv[headAt + 1], "HEAD"]);

const lines = (ref, files) => {
	let n = 0;
	for (let i = 0; i < files.length; i += 200) {
		const chunk = files.slice(i, i + 200).map((f) => `${ref}:${f}`);
		const out = execFileSync("git", ["cat-file", "--batch"], { input: chunk.join("\n") + "\n", maxBuffer: 1 << 28 }).toString("utf8");
		n += out.split("\n").length - 2 * chunk.length;
	}
	return n;
};

const versions = [];
let prev = null;
for (const [v, ref] of refs) {
	const date = git("log", "-1", "--format=%cs", ref).trim();
	const commits = Number(git("rev-list", "--count", prev ? `${prev}..${ref}` : ref).trim());
	const files = git("ls-tree", "-r", "--name-only", ref).split("\n").filter(Boolean);
	const src = files.filter((f) => f.startsWith("src/"));
	const ts = lines(ref, src.filter((f) => f.endsWith(".ts") && !f.includes("armoria")));
	const css = lines(ref, src.filter((f) => f.endsWith(".css")));
	let checks = 0;
	for (const f of files.filter((f) => /(^|\/)tests?\.ts$|\.test\.ts$/.test(f))) checks += (git("show", `${ref}:${f}`).match(/\beq\(/g) ?? []).length;
	versions.push([v, date, commits, ts, css, src.length, Math.max(0, checks - (checks ? 1 : 0))]);
	prev = ref;
}

const data = JSON.parse(fs.readFileSync(FILE, "utf8"));
data.versions = versions;
let s = JSON.stringify(data, null, 2);
s = s.replace(/\[\n\s+("[\d.]+",)\n\s+("[\d-]+",)\n\s+(\d+,)\n\s+(\d+,)\n\s+(\d+,)\n\s+(\d+,)\n\s+(\d+)\n\s+\]/g, "[$1 $2 $3 $4 $5 $6 $7]");
s = s.replace(/\[\n\s+("(?:[^"\\]|\\.)*",)\n\s+("(?:[^"\\]|\\.)*")\n\s+\]/g, "[$1 $2]");
fs.writeFileSync(FILE, s + "\n");
console.log(`${versions.length} versions written to ${FILE}`);
