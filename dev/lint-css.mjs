// Obsidian's review warns about CSS that eslint can't see. Add a rule here when the review finds a new one.
// Run by dev/install.ps1 and `npm run lint`; exits 1 on any hit.
import { readdirSync, readFileSync } from "fs";

const RULES = [
	[/:has\(/, "':has' is slow (broad selector invalidation): set a class from the TypeScript instead"],
	[/(?<![-\w])(column-gap|column-count|column-width|columns|column-rule[\w-]*)\s*:/, "multicolumn is partly unsupported in Obsidian: use 'gap: <row> <column>'"],
	[/!important/, "no !important: use a separate rule with ':not(#uv-strong)' appended"],
];

let bad = 0;
for (const f of readdirSync("src").filter((n) => n.endsWith(".css"))) {
	readFileSync(`src/${f}`, "utf8").split("\n").forEach((line, i) => {
		const code = line.replace(/\/\*.*?\*\//g, "");
		for (const [re, why] of RULES) if (re.test(code)) { console.log(`src/${f}:${i + 1}: ${why}`); bad++; }
	});
}
console.log(bad ? `${bad} CSS lint problem(s)` : "CSS lint clean");
process.exit(bad ? 1 : 0);
