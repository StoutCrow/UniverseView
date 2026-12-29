/**
 * Pure Azgaar Fantasy Map Generator (FMG) full JSON importer.
 * Zero external or Obsidian dependencies so it stays 100% unit-testable.
 */

export type ImportedNoteType = "place" | "group" | "culture" | "faith";

export interface ImportedNoteDraft {
	folder: string;
	title: string;
	type: ImportedNoteType;
	frontmatter: Record<string, unknown>;
	body: string;
}

export interface AzgaarInfo {
	version?: string;
	description?: string;
	exportedAt?: string;
	mapName?: string;
	seed?: string;
	width?: number;
	height?: number;
}

export interface AzgaarState {
	i?: number;
	name?: string;
	fullName?: string;
	form?: string;
	formName?: string;
	type?: string;
	color?: string;
	culture?: number;
	capital?: number;
	pole?: [number, number];
	area?: number;
	burgs?: number;
	rural?: number;
	urban?: number;
	removed?: boolean;
}

export interface AzgaarProvince {
	i?: number;
	name?: string;
	fullName?: string;
	formName?: string;
	state?: number;
	burg?: number;
	color?: string;
	pole?: [number, number];
	area?: number;
	rural?: number;
	urban?: number;
	removed?: boolean;
}

export interface AzgaarBurg {
	i?: number;
	name?: string;
	x?: number;
	y?: number;
	state?: number;
	province?: number;
	culture?: number;
	population?: number;
	capital?: number | boolean;
	port?: number | boolean;
	citadel?: number | boolean;
	walls?: number | boolean;
	plaza?: number | boolean;
	temple?: number | boolean;
	shanty?: number | boolean;
	type?: string;
	removed?: boolean;
}

export interface AzgaarCulture {
	i?: number;
	name?: string;
	color?: string;
	type?: string;
	code?: string;
	origins?: Array<number | null>;
	removed?: boolean;
}

export interface AzgaarReligion {
	i?: number;
	name?: string;
	color?: string;
	type?: string;
	form?: string;
	culture?: number;
	deity?: string | null;
	code?: string;
	origins?: Array<number | null>;
	removed?: boolean;
}

export interface AzgaarPack {
	states?: Array<AzgaarState | number | null | undefined>;
	provinces?: Array<AzgaarProvince | number | null | undefined>;
	burgs?: Array<AzgaarBurg | number | null | undefined>;
	cultures?: Array<AzgaarCulture | number | null | undefined>;
	religions?: Array<AzgaarReligion | number | null | undefined>;
}

export interface AzgaarExport {
	info?: AzgaarInfo;
	pack?: AzgaarPack;
}

export interface AzgaarImportResult {
	mapName: string;
	width: number;
	height: number;
	notes: ImportedNoteDraft[];
	skipped: number;
}

export type AzgaarParseResult =
	| { ok: true; data: AzgaarImportResult }
	| { ok: false; error: string };

const PLACEHOLDER_NAMES = new Set([
	"neutrals",
	"neutral",
	"wildlands",
	"no religion",
	"no culture",
	"none",
	"unknown",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sanitizeTitle(raw: unknown): string {
	if (typeof raw !== "string") return "";
	return raw.replace(/[\\/:*?"<>|#^[\]]/g, "-").replace(/\s+/g, " ").trim();
}

function cleanText(raw: unknown): string | undefined {
	if (typeof raw !== "string") return undefined;
	const trimmed = raw.replace(/\s+/g, " ").trim();
	return trimmed || undefined;
}

function isPlaceholderEntry(entry: unknown): entry is never {
	if (!isRecord(entry)) return true;
	if (entry.removed === true) return true;
	if (entry.i === 0) return true;
	const title = sanitizeTitle(entry.name);
	if (!title) return true;
	return PLACEHOLDER_NAMES.has(title.toLowerCase());
}

function roundCoord(value: number): number {
	return Math.round(value * 100) / 100;
}

function readPointPair(value: unknown): [number, number] | undefined {
	if (!Array.isArray(value) || value.length < 2) return undefined;
	const list: unknown[] = value;
	const x = list[0];
	const y = list[1];
	if (typeof x !== "number" || typeof y !== "number") return undefined;
	if (!Number.isFinite(x) || !Number.isFinite(y)) return undefined;
	return [roundCoord(x), roundCoord(y)];
}

function readPointXY(x: unknown, y: unknown): [number, number] | undefined {
	if (typeof x !== "number" || typeof y !== "number") return undefined;
	if (!Number.isFinite(x) || !Number.isFinite(y)) return undefined;
	return [roundCoord(x), roundCoord(y)];
}

function safeColor(raw: unknown): string | undefined {
	const s = cleanText(raw);
	if (!s) return undefined;
	return /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(s) ? s : undefined;
}

function safePositiveNumber(raw: unknown): number | undefined {
	if (typeof raw !== "number" || !Number.isFinite(raw) || raw <= 0) return undefined;
	return Math.round(raw * 100) / 100;
}

function isTruthyFlag(raw: unknown): boolean {
	return raw === true || raw === 1;
}

function wikilink(title: string): string {
	return `[[${title}]]`;
}

interface IndexedEntry<T> {
	id: number;
	raw: T;
	baseTitle: string;
}

function collectValid<T extends { i?: number; name?: string; removed?: boolean }>(
	list: unknown,
): { items: IndexedEntry<T>[]; skipped: number } {
	if (!Array.isArray(list)) return { items: [], skipped: 0 };
	const items: IndexedEntry<T>[] = [];
	let skipped = 0;
	for (let idx = 0; idx < list.length; idx++) {
		const entry: unknown = list[idx];
		if (isPlaceholderEntry(entry)) {
			skipped++;
			continue;
		}
		const typed = entry as T;
		const id = typeof typed.i === "number" && Number.isFinite(typed.i) ? typed.i : idx;
		if (id === 0) {
			skipped++;
			continue;
		}
		const baseTitle = sanitizeTitle(typed.name);
		if (!baseTitle) {
			skipped++;
			continue;
		}
		items.push({ id, raw: typed, baseTitle });
	}
	return { items, skipped };
}

function allocateTitle(base: string, used: Set<string>, suffix?: string): string {
	let candidate = base;
	if (used.has(candidate.toLowerCase()) && suffix) {
		candidate = `${base} (${suffix})`;
	}
	let n = 2;
	while (used.has(candidate.toLowerCase())) {
		candidate = `${base} ${n++}`;
	}
	used.add(candidate.toLowerCase());
	return candidate;
}

function resolveOriginLinks(
	origins: unknown,
	selfId: number,
	titleById: Map<number, string>,
): string[] {
	if (!Array.isArray(origins)) return [];
	const links: string[] = [];
	const seen = new Set<string>();
	for (const originId of origins) {
		if (typeof originId !== "number" || originId <= 0 || originId === selfId) continue;
		const target = titleById.get(originId);
		if (target && !seen.has(target)) {
			seen.add(target);
			links.push(wikilink(target));
		}
	}
	return links;
}

function burgKind(burg: AzgaarBurg): string {
	if (isTruthyFlag(burg.capital)) return "city";
	const pop = typeof burg.population === "number" && Number.isFinite(burg.population) ? burg.population : 0;
	if (pop >= 10) return "city";
	if (pop >= 2) return "town";
	return "settlement";
}

function burgTraits(burg: AzgaarBurg): string[] {
	const traits: string[] = [];
	if (isTruthyFlag(burg.capital)) traits.push("capital");
	if (isTruthyFlag(burg.port)) traits.push("port");
	if (isTruthyFlag(burg.citadel)) traits.push("citadel");
	if (isTruthyFlag(burg.walls)) traits.push("walled");
	if (isTruthyFlag(burg.plaza)) traits.push("plaza");
	if (isTruthyFlag(burg.temple)) traits.push("temple");
	if (isTruthyFlag(burg.shanty)) traits.push("shanty");
	return traits;
}

/**
 * Converts a parsed Azgaar FMG full JSON export into UniverseView note drafts.
 */
export function importAzgaarMap(raw: unknown): AzgaarImportResult {
	const root = isRecord(raw) ? raw : {};
	const info = isRecord(root.info) ? root.info : {};
	const pack = isRecord(root.pack) ? root.pack : {};

	const mapName = sanitizeTitle(info.mapName) || "Azgaar Map";
	const width = typeof info.width === "number" && Number.isFinite(info.width) && info.width > 0 ? info.width : 0;
	const height = typeof info.height === "number" && Number.isFinite(info.height) && info.height > 0 ? info.height : 0;

	const states = collectValid<AzgaarState>(pack.states);
	const provinces = collectValid<AzgaarProvince>(pack.provinces);
	const burgs = collectValid<AzgaarBurg>(pack.burgs);
	const cultures = collectValid<AzgaarCulture>(pack.cultures);
	const religions = collectValid<AzgaarReligion>(pack.religions);

	const skipped = states.skipped + provinces.skipped + burgs.skipped + cultures.skipped + religions.skipped;

	// Allocate unique, collision-free titles before building cross-links.
	const usedTitles = new Set<string>();
	const stateTitles = new Map<number, string>();
	const provinceTitles = new Map<number, string>();
	const burgTitles = new Map<number, string>();
	const cultureTitles = new Map<number, string>();
	const religionTitles = new Map<number, string>();

	for (const s of states.items) {
		stateTitles.set(s.id, allocateTitle(s.baseTitle, usedTitles, "State"));
	}
	for (const p of provinces.items) {
		const stateTitle = typeof p.raw.state === "number" ? stateTitles.get(p.raw.state) : undefined;
		provinceTitles.set(p.id, allocateTitle(p.baseTitle, usedTitles, stateTitle ? `${stateTitle} Province` : "Province"));
	}
	for (const b of burgs.items) {
		const stateTitle = typeof b.raw.state === "number" ? stateTitles.get(b.raw.state) : undefined;
		burgTitles.set(b.id, allocateTitle(b.baseTitle, usedTitles, stateTitle));
	}
	for (const c of cultures.items) {
		cultureTitles.set(c.id, allocateTitle(c.baseTitle, usedTitles, "Culture"));
	}
	for (const r of religions.items) {
		religionTitles.set(r.id, allocateTitle(r.baseTitle, usedTitles, "Faith"));
	}

	const notes: ImportedNoteDraft[] = [];
	const mapLink = wikilink(mapName);

	// 1. States -> group notes
	for (const s of states.items) {
		const title = stateTitles.get(s.id)!;
		const fm: Record<string, unknown> = {
			type: "group",
			kind: "realm",
			map: mapLink,
		};
		const fullName = cleanText(s.raw.fullName);
		if (fullName && fullName !== title) fm.aliases = [fullName];
		const form = cleanText(s.raw.formName) ?? cleanText(s.raw.form);
		if (form) fm.form = form;
		const color = safeColor(s.raw.color);
		if (color) fm.color = color;
		const cultureTitle = typeof s.raw.culture === "number" ? cultureTitles.get(s.raw.culture) : undefined;
		if (cultureTitle) fm.culture = [wikilink(cultureTitle)];
		const capitalTitle = typeof s.raw.capital === "number" ? burgTitles.get(s.raw.capital) : undefined;
		if (capitalTitle) fm.capital = wikilink(capitalTitle);
		const pole = readPointPair(s.raw.pole);
		if (pole) {
			fm.coords = pole;
			fm.position = pole;
		}
		fm.tags = ["azgaar", "state"];

		const lines = [`# ${title}`];
		if (fullName && fullName !== title) lines.push("", `Full name: ${fullName}`);
		const details: string[] = [];
		if (form) details.push(`Government: ${form}`);
		if (cultureTitle) details.push(`Primary culture: ${wikilink(cultureTitle)}`);
		if (capitalTitle) details.push(`Capital: ${wikilink(capitalTitle)}`);
		if (details.length) lines.push("", details.join("  \n"));

		notes.push({ folder: "Societies/States", title, type: "group", frontmatter: fm, body: lines.join("\n") });
	}

	// 2. Provinces -> place notes
	for (const p of provinces.items) {
		const title = provinceTitles.get(p.id)!;
		const fm: Record<string, unknown> = {
			type: "place",
			kind: "province",
			map: mapLink,
		};
		const fullName = cleanText(p.raw.fullName);
		if (fullName && fullName !== title) fm.aliases = [fullName];
		const stateTitle = typeof p.raw.state === "number" ? stateTitles.get(p.raw.state) : undefined;
		if (stateTitle) {
			fm["located-in"] = wikilink(stateTitle);
			fm.allegiance = [wikilink(stateTitle)];
		}
		const capitalTitle = typeof p.raw.burg === "number" ? burgTitles.get(p.raw.burg) : undefined;
		if (capitalTitle) fm.capital = wikilink(capitalTitle);
		const color = safeColor(p.raw.color);
		if (color) fm.color = color;
		const pole = readPointPair(p.raw.pole);
		if (pole) {
			fm.coords = pole;
			fm.position = pole;
		}
		fm.tags = ["azgaar", "province"];

		const lines = [`# ${title}`];
		const details: string[] = [];
		if (fullName && fullName !== title) details.push(`Full name: ${fullName}`);
		if (stateTitle) details.push(`State: ${wikilink(stateTitle)}`);
		if (capitalTitle) details.push(`Provincial seat: ${wikilink(capitalTitle)}`);
		if (details.length) lines.push("", details.join("  \n"));

		notes.push({ folder: "Places/Provinces", title, type: "place", frontmatter: fm, body: lines.join("\n") });
	}

	// 3. Burgs -> place notes
	for (const b of burgs.items) {
		const title = burgTitles.get(b.id)!;
		const kind = burgKind(b.raw);
		const traits = burgTraits(b.raw);
		const fm: Record<string, unknown> = {
			type: "place",
			kind,
			map: mapLink,
		};
		const provinceTitle = typeof b.raw.province === "number" ? provinceTitles.get(b.raw.province) : undefined;
		const stateTitle = typeof b.raw.state === "number" ? stateTitles.get(b.raw.state) : undefined;
		if (provinceTitle) fm["located-in"] = wikilink(provinceTitle);
		else if (stateTitle) fm["located-in"] = wikilink(stateTitle);
		if (stateTitle) fm.allegiance = [wikilink(stateTitle)];

		const cultureTitle = typeof b.raw.culture === "number" ? cultureTitles.get(b.raw.culture) : undefined;
		if (cultureTitle) fm.culture = [wikilink(cultureTitle)];

		const coords = readPointXY(b.raw.x, b.raw.y);
		if (coords) {
			fm.coords = coords;
			fm.position = coords;
		}
		const pop = safePositiveNumber(b.raw.population);
		if (pop !== undefined) fm.population = pop;
		fm.tags = ["azgaar", "settlement", ...traits];

		const lines = [`# ${title}`];
		const details: string[] = [`Type: ${kind}`];
		if (stateTitle) details.push(`State: ${wikilink(stateTitle)}`);
		if (provinceTitle) details.push(`Province: ${wikilink(provinceTitle)}`);
		if (cultureTitle) details.push(`Culture: ${wikilink(cultureTitle)}`);
		if (pop !== undefined) details.push(`Population: ${pop}`);
		if (traits.length) details.push(`Features: ${traits.join(", ")}`);
		lines.push("", details.join("  \n"));

		notes.push({ folder: "Places/Settlements", title, type: "place", frontmatter: fm, body: lines.join("\n") });
	}

	// 4. Cultures -> culture notes
	for (const c of cultures.items) {
		const title = cultureTitles.get(c.id)!;
		const fm: Record<string, unknown> = {
			type: "culture",
			kind: "culture",
		};
		const color = safeColor(c.raw.color);
		if (color) fm.color = color;
		const cultureType = cleanText(c.raw.type);
		if (cultureType) fm["culture-type"] = cultureType;
		const origins = resolveOriginLinks(c.raw.origins, c.id, cultureTitles);
		if (origins.length) fm["parent-cultures"] = origins;
		fm.tags = ["azgaar", "culture"];

		const lines = [`# ${title}`];
		const details: string[] = [];
		if (cultureType) details.push(`Archetype: ${cultureType}`);
		if (origins.length) details.push(`Origins: ${origins.join(", ")}`);
		if (details.length) lines.push("", details.join("  \n"));

		notes.push({ folder: "Societies/Cultures", title, type: "culture", frontmatter: fm, body: lines.join("\n") });
	}

	// 5. Religions -> faith notes
	for (const r of religions.items) {
		const title = religionTitles.get(r.id)!;
		const fm: Record<string, unknown> = {
			type: "faith",
			kind: "faith",
		};
		const color = safeColor(r.raw.color);
		if (color) fm.color = color;
		const form = cleanText(r.raw.form);
		if (form) fm.form = form;
		const religionType = cleanText(r.raw.type);
		if (religionType) fm["religion-type"] = religionType;
		const deity = cleanText(r.raw.deity);
		if (deity) fm.deity = deity;
		const cultureTitle = typeof r.raw.culture === "number" ? cultureTitles.get(r.raw.culture) : undefined;
		if (cultureTitle) fm.culture = [wikilink(cultureTitle)];
		const origins = resolveOriginLinks(r.raw.origins, r.id, religionTitles);
		if (origins.length) fm["parent-cultures"] = origins;
		fm.tags = ["azgaar", "faith"];

		const lines = [`# ${title}`];
		const details: string[] = [];
		if (form) details.push(`Form: ${form}`);
		if (religionType) details.push(`Classification: ${religionType}`);
		if (deity) details.push(`Deity: ${deity}`);
		if (cultureTitle) details.push(`Associated culture: ${wikilink(cultureTitle)}`);
		if (origins.length) details.push(`Origins: ${origins.join(", ")}`);
		if (details.length) lines.push("", details.join("  \n"));

		notes.push({ folder: "Societies/Faiths", title, type: "faith", frontmatter: fm, body: lines.join("\n") });
	}

	return { mapName, width, height, notes, skipped };
}

/**
 * Safely parses an Azgaar FMG JSON string and converts it to note drafts.
 */
export function parseAzgaarJson(jsonText: string): AzgaarParseResult {
	if (typeof jsonText !== "string" || !jsonText.trim()) {
		return { ok: false, error: "Azgaar JSON input is empty." };
	}
	let parsed: unknown;
	try {
		parsed = JSON.parse(jsonText);
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);
		return { ok: false, error: `Invalid JSON: ${message}` };
	}
	if (!isRecord(parsed) || !isRecord(parsed.pack)) {
		return { ok: false, error: "Invalid Azgaar FMG export: expected a JSON object with a pack field." };
	}
	return { ok: true, data: importAzgaarMap(parsed) };
}
