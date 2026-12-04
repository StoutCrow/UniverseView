// Lists the keys each language still lacks, and the coverage per language.
// Usage: node dev/i18n-report.mjs [fr|es|de] [--keys]   (no build needed: it reads the .ts files as text)
import { readFileSync } from "node:fs";

const dir = new URL("../src/i18n/", import.meta.url);
const keysOf = (name) => new Set([...readFileSync(new URL(name + ".ts", dir), "utf8").matchAll(/^\t"([^"]+)":/gm)].map((m) => m[1]));
const en = [...keysOf("en")];

// NOT_YET prefixes, read from index.ts so the script and the test agree.
const index = readFileSync(new URL("index.ts", dir), "utf8");
const notYet = {};
for (const m of index.matchAll(/^\t(\w+): \[([^\]]*)\],?$/gm)) notYet[m[1]] = [...m[2].matchAll(/"([^"]+)"/g)].map((x) => x[1]);

const args = process.argv.slice(2);
const langs = args.filter((a) => !a.startsWith("--"));
const list = langs.length ? langs : ["fr", "es", "de"];
for (const lang of list) {
	const have = keysOf(lang);
	const lacking = en.filter((k) => !have.has(k));
	const allowed = lacking.filter((k) => (notYet[lang] ?? []).some((p) => k.startsWith(p)));
	const missing = lacking.filter((k) => !allowed.includes(k));
	const extra = [...have].filter((k) => !en.includes(k));
	const done = en.length - lacking.length;
	console.log(`${lang}: ${done}/${en.length} translated (${((100 * done) / en.length).toFixed(1)}%), ${allowed.length} not yet (allowed), ${missing.length} missing (a mistake), ${extra.length} unknown keys`);
	if (args.includes("--keys")) {
		for (const k of lacking) console.log(`  ${allowed.includes(k) ? "not yet" : "MISSING"}  ${k}`);
		for (const k of extra) console.log(`  UNKNOWN  ${k}`);
	}
}

// Dashboard tabs and modules need a "hub.<id>" key (HubView falls back to English names without one).
const hub = readFileSync(new URL("../views/HubView.ts", dir), "utf8");
const enKeys = new Set(en);
const ids = [...hub.matchAll(/\{ id: "([\w-]+)", name: "/g)].map((m) => m[1]);
const noKey = ids.filter((id) => !enKeys.has(`hub.${id}`));
if (noKey.length) console.log(`dashboard ids without a hub.* key: ${noKey.join(", ")}`);
