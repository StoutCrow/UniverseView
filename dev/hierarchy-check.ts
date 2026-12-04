/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Migration check for "where things sit" (spec 12.3): reads each vault the way the plugin does, builds the realm
 * tree with the old rule (dev/hierarchy-old.ts) and the new one (src/index/realms.ts), and lists every land whose
 * parent changes, with both parents and the source that won, plus every change to the rank table.
 *
 * Run: `node dev/build-hierarchy-check.mjs <output file> [vault…]`. With no vaults it reads example-vault, every
 * path in dev/vaults.local.txt and dev/out/gen-vault (looked for here and in the main checkout).
 * The output names notes from the vaults: keep it out of the repository.
 */
import * as fs from "fs";
import * as path from "path";
import YAML from "yaml";
import { Events, TFile, TFolder } from "obsidian";
import { EntityIndex } from "../src/index/EntityIndex";
import { CalendarRegistry } from "../src/dates/calendars";
import { isHouse as isHouseOf } from "../src/render/houses";
import { DEFAULT_SETTINGS } from "../src/settings";
import { DEFAULT_REGION_WORDS, chainOf, realmTree, tierWords, tierWordsWith, underConflicts, type RealmTree } from "../src/index/realms";
import { PLACE_ORDER } from "../src/index/placepath";
import * as old from "./hierarchy-old";
import type { Entity } from "../src/types";

const OLD_PLACE_ORDER: string[][] = [
	["galaxy", "nebula", "system"],
	["star", "planet"],
	["moon", "station", "asteroid"],
	["continent", "archipelago"],
	["empire"],
	["kingdom", "country", "nation", "republic", "realm"],
	["state", "province", "duchy", "principality", "march"],
	["county", "barony"],
	["metropolis", "city", "colony", "town"],
	["village", "hamlet", "settlement", "outpost", "district"],
	["castle", "fort", "temple", "campus", "stadium", "airport", "spaceport", "base", "factory", "office", "building", "landmark", "monument", "ruin"],
	["tower", "room"],
];

/** A vault in memory, enough of Obsidian's app for the index to read it. */
function loadVault(dir: string): any {
	const files = new Map<string, TFile>();
	const caches = new Map<string, any>();
	const folders = new Map<string, TFolder>();
	const folderFor = (p: string): TFolder => {
		const d = p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "/";
		let f = folders.get(d);
		if (!f) {
			f = new TFolder();
			f.path = d;
			f.name = d.split("/").pop() ?? "";
			folders.set(d, f);
			if (d !== "/") {
				const up = folderFor(d);
				f.parent = up;
				up.children.push(f);
			}
		}
		return f;
	};
	const walk = (d: string) => {
		for (const e of fs.readdirSync(d, { withFileTypes: true })) {
			if (e.name.startsWith(".")) continue;
			const full = path.join(d, e.name);
			if (e.isDirectory()) walk(full);
			else if (e.name.endsWith(".md")) {
				const rel = path.relative(dir, full).split(path.sep).join("/");
				const text = fs.readFileSync(full, "utf8");
				const f = new TFile();
				f.path = rel;
				f.name = e.name;
				f.extension = "md";
				f.basename = e.name.replace(/\.md$/, "");
				f.parent = folderFor(rel);
				f.parent.children.push(f);
				f.stat = { ctime: 0, mtime: 0, size: text.length };
				files.set(rel, f);
				const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
				let frontmatter: any;
				try {
					frontmatter = m ? (YAML.parse(m[1], { uniqueKeys: false, logLevel: "silent" }) ?? {}) : undefined;
				} catch {
					frontmatter = {};
				}
				const body = m ? text.slice(m[0].length) : text;
				caches.set(rel, { frontmatter, tags: [...body.matchAll(/(^|\s)#([\w/-]+)/g)].map((x) => ({ tag: "#" + x[2] })) });
			}
		}
	};
	walk(dir);
	const metadataCache: any = new Events();
	metadataCache.getFileCache = (f: TFile) => caches.get(f.path) ?? null;
	metadataCache.fileToLinktext = (f: TFile) => f.basename;
	const byBase = new Map<string, TFile>();
	for (const f of files.values()) if (!byBase.has(f.basename.toLowerCase())) byBase.set(f.basename.toLowerCase(), f);
	metadataCache.getFirstLinkpathDest = (link: string) => {
		const l = link.replace(/\.md$/, "").toLowerCase();
		return files.get(l + ".md") ?? [...files.values()].find((f) => f.path.replace(/\.md$/, "").toLowerCase() === l) ?? byBase.get(l.split("/").pop()!) ?? null;
	};
	const vault: any = new Events();
	vault.getMarkdownFiles = () => [...files.values()];
	vault.getFiles = () => [...files.values()];
	vault.getAllLoadedFiles = () => [...folders.values(), ...files.values()];
	vault.getAbstractFileByPath = (p: string) => files.get(p) ?? folders.get(p) ?? null;
	vault.getRoot = () => folderFor("x");
	return { vault, metadataCache, workspace: new Events(), plugins: { plugins: {} }, internalPlugins: { plugins: {} } };
}

function settingsOf(dir: string): any {
	const data = path.join(dir, ".obsidian/plugins/universe-view/data.json");
	let saved: any = {};
	try {
		saved = JSON.parse(fs.readFileSync(data, "utf8"));
	} catch {
		saved = {};
	}
	return { ...structuredClone(DEFAULT_SETTINGS), ...saved };
}

function checkVault(dir: string, out: string[]): { lands: number; changed: number; buckets: Record<string, number>; dated: number; conflicts: number } {
	const app = loadVault(dir);
	const settings = settingsOf(dir);
	const calendars = new CalendarRegistry(settings.calendars, settings.defaultCalendar);
	const index = new EntityIndex(app, () => settings, calendars);
	index.rebuild();
	const isHouse = (c: Entity) => isHouseOf({ index } as never, c);
	const words = tierWordsWith(settings.tierWords ?? "");
	const regions = { ...DEFAULT_REGION_WORDS, ...tierWords(settings.regionWords ?? "") };
	const now: RealmTree = realmTree(index, isHouse, undefined, words, regions);
	const before = old.realmTree(index, isHouse, undefined, words, regions);
	const name = (k?: string) => (k ? (index.get(k)?.name ?? k) : "(none: on top)");
	const buckets: Record<string, number> = {};
	const rows: string[] = [];
	for (const [key, n] of now.nodes) {
		const was = before.nodes.get(key)?.under;
		if (was === n.under) continue;
		const bucket = !was ? "gained a parent" : !n.under ? "lost its parent" : chainOf(now, was).includes(n.under) || chainOf(before, was).includes(n.under) ? "moved up (new parent is above the old one)" : chainOf(now, n.under).includes(was) ? "moved down (new parent is below the old one)" : "moved across";
		buckets[bucket] = (buckets[bucket] ?? 0) + 1;
		rows.push(`  ${name(key)}: ${name(was)} -> ${name(n.under)}   [${n.source ?? "none"}; ${bucket}]`);
	}
	// On the time slider: the day before and the day of every transfer, each land listed once (at its first difference).
	const days = [...new Set(index.all().filter((e) => e.transfers?.length && e.start).map((e) => e.start!.start))].sort((a, b) => a - b);
	const dated = new Map<string, string>();
	for (const d of days.flatMap((x) => [x - 1, x])) {
		const a = old.realmTree(index, isHouse, d, words, regions);
		const b = realmTree(index, isHouse, d, words, regions);
		for (const [key, n] of b.nodes) {
			const was = a.nodes.get(key)?.under;
			if (was !== n.under && !dated.has(key)) dated.set(key, `  ${name(key)} on day ${d}: ${name(was)} -> ${name(n.under)}   [${n.source ?? "none"}]`);
		}
	}
	const conflicts = underConflicts(now);
	out.push(`## ${dir}`, `${now.nodes.size} lands; ${rows.length} change parent with no date; ${dated.size} differ on the time slider; ${conflicts.length} conflicts.`, ...Object.entries(buckets).map(([b, c]) => `  ${c} ${b}`), "", ...rows.sort(), "", "On the time slider:", ...[...dated.values()].sort(), "", "Conflicts:", ...conflicts.map((c) => `  ${name(c.key)}: ${name(c.under)} (${c.source}) / ${name(c.other)} (${c.otherSource})`).sort(), "");
	return { lands: now.nodes.size, changed: rows.length, buckets, dated: dated.size, conflicts: conflicts.length };
}

/** The rank table: every word whose tier, region level or place order changed, and every pair the place chain now judges differently. */
function rankChanges(out: string[]): number {
	const changes: string[] = [];
	const cmp = (label: string, a: Record<string, number>, b: Record<string, number>) => {
		for (const w of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[w] !== b[w]) changes.push(`  ${label} ${w}: ${a[w] ?? "-"} -> ${b[w] ?? "-"}`);
	};
	const level = (order: string[][]) => Object.fromEntries(order.flatMap((l, i) => l.map((w) => [w, i])));
	cmp("tier", old.DEFAULT_TIER_WORDS, tierWordsWith(""));
	cmp("region", old.DEFAULT_REGION_WORDS, DEFAULT_REGION_WORDS);
	cmp("place", level(OLD_PLACE_ORDER), level(PLACE_ORDER));
	// Where the two realm columns and the place order disagree on what fits inside what (kept as they were: listed for a decision).
	const tier = tierWordsWith("");
	const place = level(PLACE_ORDER);
	const disagree: string[] = [];
	const ws = Object.keys(tier).filter((w) => place[w] !== undefined);
	for (const a of ws) for (const b of ws) if (tier[a] < tier[b] && place[a] > place[b]) disagree.push(`  ${a} (tier ${tier[a]}, place ${place[a]}) vs ${b} (tier ${tier[b]}, place ${place[b]})`);
	out.push("## Rank table", `${changes.length} words changed.`, ...changes, "", `${disagree.length} pairs where the realm tier and the place order disagree (unchanged, for a decision):`, ...disagree, "");
	return changes.length;
}

const [outFile, ...given] = process.argv.slice(2);
if (!outFile) throw new Error("Usage: node dev/build-hierarchy-check.mjs <output file> [vault…]");
const main = path.resolve(__dirname, "../../../../..");
const firstFile = (rel: string) => [path.resolve(rel), path.join(main, rel)].find((p) => fs.existsSync(p));
const vaults = [...new Set(given.length
	? given
	: [path.resolve("example-vault"), ...(firstFile("dev/vaults.local.txt") ? fs.readFileSync(firstFile("dev/vaults.local.txt")!, "utf8").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#")) : []), ...(firstFile("dev/out/gen-vault") ? [firstFile("dev/out/gen-vault")!] : [])].map((v) => path.resolve(v)))];
const out: string[] = [`Hierarchy check, ${new Date().toISOString()}`, ""];
const summary: string[] = ["## Summary"];
for (const v of vaults) {
	if (!fs.existsSync(v)) {
		summary.push(`  ${v}: not found`);
		continue;
	}
	const r = checkVault(v, out);
	summary.push(`  ${v}: ${r.changed} of ${r.lands} lands change parent with no date (${Object.entries(r.buckets).map(([b, c]) => `${c} ${b}`).join(", ") || "none"}); ${r.dated} differ on the time slider; ${r.conflicts} conflicts`);
}
summary.push(`  rank table: ${rankChanges(out)} words changed`);
fs.writeFileSync(outFile, [...summary, "", ...out].join("\n"));
console.log(`Wrote ${outFile}`);
