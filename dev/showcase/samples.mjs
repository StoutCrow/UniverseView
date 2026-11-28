// Fetches the instrument samples the trailer's music plays: node dev/showcase/samples.mjs
// All of them are CC0 (public domain, no credit needed): the Versilian Community Sample Library (sgossner/VCSL) and the
// VSCO 2 Community Edition (sgossner/VSCO-2-CE). Only the notes and hits listed below are fetched (about 180 MB of WAV),
// into dev/showcase/samples/<instrument>/ (git-ignored), with samples/index.json listing each file and its note.
// Files already there are skipped, so it can be run again safely.
import { mkdirSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = join(here, "samples");

/** What to fetch: an instrument name, its repository, and a pattern its file paths must match (group 1 is the note, if it has one). */
const PICK = [
	["piano", "VCSL", /Grand Piano, Steinway B\/NoSus\/JHPiano_NoSus_Close_((?:A|C|D#|F#)[1-6])_vl3_rr1\.wav$/],
	["vibes", "VCSL", /Vibraphone\/Soft Mallets\/Vibes_soft_([A-G]#?\d)_v2_rr1_Main\.wav$/],
	["violins", "VSCO-2-CE", /Strings\/Violin Section\/susVib\/VlnEns_susVib_([A-G]#?\d)_v1\.wav$/],
	["cellos", "VSCO-2-CE", /Strings\/Cello Section\/susvib\/susvib_([A-G]#?\d)_v1_1\.wav$/],
	["cello-spic", "VSCO-2-CE", /Strings\/Cello Section\/spic\/spic_([A-G]#?\d)_v2_RR1\.wav$/],
	["snare", "VCSL", /Snare Drum, Modern 1\/Snare2_(HitSN_v5_rr[12]|HitSN_v7_rr1|rollSN_v4_rr1|stick_v1_rr1)_Mid\.wav$/],
	["hat", "VCSL", /Hi-Hat Cymbal\/HiHat_(HitC_v2_rr[12]|HitC_v3_rr1|HitO_rr1)_Mid\.wav$/],
	["clap", "VCSL", /Struck Idiophones\/Claps\/Clap_(rr[123])\.wav$/],
	["tom", "VCSL", /Tom 1\/(?:Stick|Mallet)\/TomH_(HitS_v3_rr1|HitS_v4_rr1|HitM_v3_rr1)_Mid\.wav$/],
	["cymbal", "VCSL", /Suspended Cymbal 1\/susCymb1_(cresc_2s|cresc_4s|hit_f1)\.wav$/],
];

const api = async (url) => {
	const r = await fetch(url, { headers: { "User-Agent": "universeview-showcase", Accept: "application/vnd.github+json" } });
	if (!r.ok) throw new Error(`${url}: ${r.status}`);
	return r.json();
};

const index = {};
let bytes = 0;
for (const repo of [...new Set(PICK.map((p) => p[1]))]) {
	const branch = (await api(`https://api.github.com/repos/sgossner/${repo}`)).default_branch;
	const tree = await api(`https://api.github.com/repos/sgossner/${repo}/git/trees/${branch}?recursive=1`);
	for (const [name, from, re] of PICK.filter((p) => p[1] === repo)) {
		const files = tree.tree.filter((f) => f.type === "blob" && re.test(f.path));
		if (!files.length) throw new Error(`${name}: nothing matched in ${repo}`);
		mkdirSync(join(out, name), { recursive: true });
		index[name] = [];
		for (const f of files) {
			const base = f.path.split("/").pop(), dest = join(out, name, base);
			index[name].push({ file: `${name}/${base}`, key: re.exec(f.path)[1] });
			if (existsSync(dest)) continue;
			const url = `https://raw.githubusercontent.com/sgossner/${from}/${branch}/${f.path.split("/").map(encodeURIComponent).join("/")}`;
			const r = await fetch(url);
			if (!r.ok) throw new Error(`${url}: ${r.status}`);
			const buf = Buffer.from(await r.arrayBuffer());
			writeFileSync(dest, buf);
			bytes += buf.length;
		}
		console.log(`${name}: ${files.length} files`);
	}
}
writeFileSync(join(out, "index.json"), JSON.stringify(index, null, "\t"));
console.log(`fetched ${(bytes / 1e6).toFixed(0)} MB -> ${out}`);
