/**
 * Pure Wikidata SPARQL JSON results importer.
 * Zero external or Obsidian dependencies so it stays 100% unit-testable.
 */
import type { ImportedNoteDraft, ImportedNoteType } from "./azgaar";

export type { ImportedNoteDraft } from "./azgaar";

export type WikidataNoteType = "person" | "place" | "group" | "event";

export interface WikidataImportResult {
	notes: ImportedNoteDraft[];
	skipped: number;
}

export type WikidataParseResult =
	| { ok: true; data: WikidataImportResult }
	| { ok: false; error: string };

const WIKIDATA_QID_TYPES: Record<string, WikidataNoteType> = {
	// People
	Q5: "person",
	Q95074: "person",
	Q15632617: "person",
	Q178885: "person",
	Q215627: "person",
	// Places
	Q515: "place",
	Q3957: "place",
	Q532: "place",
	Q486972: "place",
	Q6256: "place",
	Q3624078: "place",
	Q82794: "place",
	Q2221906: "place",
	Q17334923: "place",
	Q41176: "place",
	Q23413: "place",
	Q570116: "place",
	Q8502: "place",
	Q4022: "place",
	Q23442: "place",
	Q1549591: "place",
	Q1637706: "place",
	Q5119: "place",
	Q35657: "place",
	Q10864048: "place",
	Q1799794: "place",
	Q56061: "place",
	// Groups (for example House of Tudor or Realm of England)
	Q43229: "group",
	Q4830453: "group",
	Q7278: "group",
	Q16334295: "group",
	Q3024240: "group",
	Q7275: "group",
	Q41710: "group",
	Q9174: "group",
	Q171541: "group",
	Q2004569: "group",
	Q8436: "group",
	Q164950: "group",
	Q176799: "group",
	Q37726: "group",
	Q44613: "group",
	Q3918: "group",
	Q12973014: "group",
	Q215380: "group",
	// Events
	Q1190554: "event",
	Q198: "event",
	Q178561: "event",
	Q13418847: "event",
	Q131569: "event",
	Q188055: "event",
	Q10931: "event",
	Q1656682: "event",
	Q3001412: "event",
	Q8465: "event",
	Q3839081: "event",
	Q15275719: "event",
	Q11514315: "event",
};

const PERSON_KEYWORDS = [
	"person",
	"human",
	"character",
	"monarch",
	"king",
	"queen",
	"prince",
	"princess",
	"duke",
	"duchess",
	"earl",
	"lord",
	"emperor",
	"empress",
	"sultan",
	"pharaoh",
	"pope",
	"bishop",
	"saint",
	"writer",
	"author",
	"poet",
	"painter",
	"composer",
	"scientist",
	"philosopher",
	"politician",
	"statesman",
	"soldier",
	"general",
	"knight",
	"explorer",
	"actor",
	"ruler",
	"noble",
	"deity",
	"god",
	"goddess",
	"creature",
];

const EVENT_KEYWORDS = [
	"event",
	"battle",
	"war",
	"siege",
	"conflict",
	"rebellion",
	"revolution",
	"treaty",
	"coronation",
	"election",
	"disaster",
	"earthquake",
	"expedition",
	"voyage",
	"congress",
	"festival",
	"ceremony",
	"incident",
	"occurrence",
	"period",
	"era",
	"campaign",
	"crusade",
	"conquest",
	"massacre",
	"assassination",
	"uprising",
	"crisis",
];

const GROUP_KEYWORDS = [
	"group",
	"organization",
	"organisation",
	"house",
	"dynasty",
	"family",
	"clan",
	"tribe",
	"nation",
	"kingdom",
	"empire",
	"republic",
	"realm",
	"polity",
	"government",
	"faction",
	"party",
	"guild",
	"order",
	"society",
	"company",
	"corporation",
	"religion",
	"faith",
	"denomination",
	"culture",
	"ethnic",
	"army",
	"regiment",
	"fleet",
	"military",
	"university",
	"institution",
	"association",
	"council",
	"team",
	"band",
];

const PLACE_KEYWORDS = [
	"place",
	"location",
	"city",
	"town",
	"village",
	"settlement",
	"capital",
	"municipality",
	"commune",
	"borough",
	"parish",
	"county",
	"province",
	"region",
	"territory",
	"continent",
	"island",
	"country",
	"sovereign state",
	"castle",
	"palace",
	"fort",
	"fortress",
	"tower",
	"cathedral",
	"abbey",
	"building",
	"landmark",
	"monument",
	"site",
	"mountain",
	"river",
	"lake",
	"sea",
	"ocean",
	"valley",
	"forest",
	"park",
	"street",
	"square",
	"bridge",
	"port",
	"harbor",
	"harbour",
	"station",
	"museum",
	"geographic",
];

const FOLDER_BY_TYPE: Record<WikidataNoteType, string> = {
	person: "People",
	place: "Places",
	group: "Societies",
	event: "Events",
};

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cleanText(raw: unknown): string | undefined {
	if (typeof raw !== "string") return undefined;
	const trimmed = raw.replace(/\s+/g, " ").trim();
	return trimmed || undefined;
}

function sanitizeTitle(raw: unknown): string {
	const cleaned = cleanText(raw);
	if (!cleaned) return "";
	return cleaned.replace(/[\\/:*?"<>|#^[\]]/g, "-").replace(/\s+/g, " ").trim();
}

function wikilink(title: string): string {
	return `[[${title}]]`;
}

function readBindingValue(binding: Record<string, unknown>, ...keys: string[]): string | undefined {
	for (const key of keys) {
		const raw = binding[key];
		if (typeof raw === "string") {
			const cleaned = cleanText(raw);
			if (cleaned) return cleaned;
			continue;
		}
		if (isRecord(raw)) {
			const cleaned = cleanText(raw.value);
			if (cleaned) return cleaned;
		}
	}
	return undefined;
}

function extractQid(raw: string | undefined): string | undefined {
	if (!raw) return undefined;
	const match = raw.match(/\b(Q\d+)\b/i);
	return match ? match[1].toUpperCase() : undefined;
}

function matchesKeyword(text: string, keywords: string[]): boolean {
	for (const keyword of keywords) {
		const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		const re = new RegExp(`\\b${escaped}\\b`, "i");
		if (re.test(text)) return true;
	}
	return false;
}

function classifyTypeHint(hint: string | undefined): WikidataNoteType | undefined {
	if (!hint) return undefined;
	const lower = hint.toLowerCase();
	if (lower === "person" || lower === "place" || lower === "group" || lower === "event") {
		return lower;
	}

	const qid = extractQid(hint);
	if (qid && WIKIDATA_QID_TYPES[qid]) {
		return WIKIDATA_QID_TYPES[qid];
	}

	// Check specific compound or unambiguous keywords before broader ones.
	if (matchesKeyword(lower, PERSON_KEYWORDS)) return "person";
	if (matchesKeyword(lower, EVENT_KEYWORDS)) return "event";
	if (matchesKeyword(lower, GROUP_KEYWORDS)) return "group";
	if (matchesKeyword(lower, PLACE_KEYWORDS)) return "place";
	return undefined;
}

function inferNoteType(
	typeHint: string | undefined,
	instanceHint: string | undefined,
	hasBornOrDied: boolean,
	hasStartOrEnd: boolean,
	hasCoords: boolean,
): WikidataNoteType {
	const fromType = classifyTypeHint(typeHint);
	if (fromType) return fromType;

	const fromInstance = classifyTypeHint(instanceHint);
	if (fromInstance) return fromInstance;

	if (hasBornOrDied) return "person";
	if (hasCoords && !hasStartOrEnd) return "place";
	if (hasStartOrEnd) return "event";
	return "place";
}

function normalizeWikidataDate(raw: string | undefined): string | undefined {
	const cleaned = cleanText(raw);
	if (!cleaned) return undefined;

	// XSD dateTime or ISO date, optionally signed (for example -0044-03-15T00:00:00Z).
	const isoMatch = cleaned.match(/^([+-])?(\d{1,6})(?:-(\d{2})(?:-(\d{2}))?)?(?:T.*)?$/);
	if (isoMatch) {
		const sign = isoMatch[1];
		const rawYear = isoMatch[2];
		const month = isoMatch[3];
		const day = isoMatch[4];
		const isBce = sign === "-";
		const yearPart = isBce ? String(Number(rawYear)) : rawYear;
		let datePart = yearPart;
		if (month) {
			datePart += `-${month}`;
			if (day) datePart += `-${day}`;
		}
		return isBce ? `${datePart} BCE` : datePart;
	}

	return cleaned;
}

function roundCoord(value: number): number {
	return Math.round(value * 1_000_000) / 1_000_000;
}

/**
 * Parses GeoSPARQL WKT `Point(lon lat)` into UniverseView `[lat, lon]` order.
 */
function parseWktPoint(raw: string | undefined): [number, number] | undefined {
	const cleaned = cleanText(raw);
	if (!cleaned) return undefined;

	const wktMatch = cleaned.match(/point\s*\(\s*([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)\s*\)/i);
	if (!wktMatch) return undefined;

	const lon = Number(wktMatch[1]);
	const lat = Number(wktMatch[2]);
	if (!Number.isFinite(lon) || !Number.isFinite(lat)) return undefined;
	if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return undefined;

	return [roundCoord(lat), roundCoord(lon)];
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

function buildFrontmatter(
	noteType: WikidataNoteType,
	kindLabel: string | undefined,
	description: string | undefined,
	startDate: string | undefined,
	endDate: string | undefined,
	placeTitle: string | undefined,
	parentTitle: string | undefined,
	coords: [number, number] | undefined,
	qid: string | undefined,
	itemUri: string | undefined,
): Record<string, unknown> {
	const fm: Record<string, unknown> = {
		type: noteType,
	};

	if (kindLabel && kindLabel.toLowerCase() !== noteType) {
		fm.kind = kindLabel;
	}

	switch (noteType) {
		case "person":
			if (startDate) fm.born = startDate;
			if (endDate) fm.died = endDate;
			if (placeTitle) fm.places = [wikilink(placeTitle)];
			if (parentTitle) fm.parents = [wikilink(parentTitle)];
			break;
		case "place":
			if (startDate) fm.founded = startDate;
			if (endDate) fm.dissolved = endDate;
			if (parentTitle) fm["located-in"] = wikilink(parentTitle);
			else if (placeTitle) fm["located-in"] = wikilink(placeTitle);
			break;
		case "group":
			if (startDate) fm.founded = startDate;
			if (endDate) fm.dissolved = endDate;
			if (placeTitle) fm.places = [wikilink(placeTitle)];
			if (parentTitle) fm["parent-cultures"] = [wikilink(parentTitle)];
			break;
		case "event":
			if (startDate) fm.date = startDate;
			if (endDate) fm.end = endDate;
			if (placeTitle) fm.places = [wikilink(placeTitle)];
			if (parentTitle) fm["part-of"] = wikilink(parentTitle);
			break;
	}

	if (coords) fm.coordinates = coords;
	if (description) fm.summary = description;
	if (qid) fm.wikidata = qid;
	else if (itemUri) fm["wikidata-uri"] = itemUri;
	fm.tags = ["wikidata", noteType];

	return fm;
}

function buildBody(
	title: string,
	noteType: WikidataNoteType,
	kindLabel: string | undefined,
	description: string | undefined,
	startDate: string | undefined,
	endDate: string | undefined,
	placeTitle: string | undefined,
	parentTitle: string | undefined,
	coords: [number, number] | undefined,
	qid: string | undefined,
): string {
	const lines = [`# ${title}`];
	if (description) lines.push("", description);

	const details: string[] = [];
	details.push(`Type: ${kindLabel || noteType}`);
	if (startDate) {
		const startLabel = noteType === "person" ? "Born" : noteType === "event" ? "Date" : "Founded";
		details.push(`${startLabel}: ${startDate}`);
	}
	if (endDate) {
		const endLabel = noteType === "person" ? "Died" : noteType === "event" ? "End" : "Dissolved";
		details.push(`${endLabel}: ${endDate}`);
	}
	if (placeTitle) details.push(`Place: ${wikilink(placeTitle)}`);
	if (parentTitle) {
		const parentLabel = noteType === "person" ? "Parent" : noteType === "place" ? "Located in" : "Part of";
		details.push(`${parentLabel}: ${wikilink(parentTitle)}`);
	}
	if (coords) details.push(`Coordinates: ${coords[0]}, ${coords[1]}`);
	if (qid) details.push(`Wikidata: ${qid}`);

	if (details.length) lines.push("", details.join("  \n"));
	return lines.join("\n");
}

/**
 * Converts a parsed Wikidata SPARQL JSON results payload into UniverseView note drafts.
 */
export function importWikidataBindings(raw: unknown): WikidataImportResult {
	if (!isRecord(raw) || !isRecord(raw.results) || !Array.isArray(raw.results.bindings)) {
		return { notes: [], skipped: 0 };
	}

	const bindings: unknown[] = raw.results.bindings;
	const notes: ImportedNoteDraft[] = [];
	const usedTitles = new Set<string>();
	let skipped = 0;

	for (const entry of bindings) {
		if (!isRecord(entry)) {
			skipped++;
			continue;
		}

		const rawLabel = readBindingValue(entry, "itemLabel", "label", "name", "title");
		const baseTitle = sanitizeTitle(rawLabel);
		if (!baseTitle) {
			skipped++;
			continue;
		}

		const itemRaw = readBindingValue(entry, "item", "entity", "subject");
		const qid = extractQid(itemRaw);
		const itemUri = itemRaw && /^https?:\/\//i.test(itemRaw) ? itemRaw : undefined;

		const description = readBindingValue(entry, "description", "itemDescription", "summary");
		const typeLabel = readBindingValue(entry, "typeLabel", "instanceOfLabel", "classLabel");
		const instanceOf = readBindingValue(entry, "instanceOf", "type");

		const rawBorn = readBindingValue(entry, "born", "birthDate");
		const rawDied = readBindingValue(entry, "died", "deathDate");
		const rawStart = readBindingValue(entry, "start", "date", "founded", "inception");
		const rawEnd = readBindingValue(entry, "end", "endDate", "dissolved");

		const startDate = normalizeWikidataDate(rawBorn ?? rawStart);
		const endDate = normalizeWikidataDate(rawDied ?? rawEnd);

		const coordsRaw = readBindingValue(entry, "coords", "coord", "coordinates", "location");
		const coords = parseWktPoint(coordsRaw);

		const noteType = inferNoteType(
			typeLabel,
			instanceOf,
			Boolean(rawBorn || rawDied),
			Boolean(rawStart || rawEnd),
			Boolean(coords),
		);

		const title = allocateTitle(baseTitle, usedTitles, qid);
		const rawPlace = readBindingValue(entry, "placeLabel", "locationLabel");
		const rawParent = readBindingValue(entry, "parentLabel", "countryLabel", "partOfLabel");

		const placeTitle = rawPlace ? sanitizeTitle(rawPlace) || undefined : undefined;
		const parentTitle = rawParent ? sanitizeTitle(rawParent) || undefined : undefined;
		const kindLabel = typeLabel && !extractQid(typeLabel) ? typeLabel : undefined;

		const frontmatter = buildFrontmatter(
			noteType,
			kindLabel,
			description,
			startDate,
			endDate,
			placeTitle && placeTitle !== title ? placeTitle : undefined,
			parentTitle && parentTitle !== title ? parentTitle : undefined,
			coords,
			qid,
			itemUri,
		);

		const body = buildBody(
			title,
			noteType,
			kindLabel,
			description,
			startDate,
			endDate,
			placeTitle && placeTitle !== title ? placeTitle : undefined,
			parentTitle && parentTitle !== title ? parentTitle : undefined,
			coords,
			qid,
		);

		notes.push({
			folder: FOLDER_BY_TYPE[noteType],
			title,
			// ImportedNoteDraft in azgaar.ts uses ImportedNoteType; preserve the inferred Wikidata type at runtime.
			type: noteType as unknown as ImportedNoteType,
			frontmatter,
			body,
		});
	}

	return { notes, skipped };
}

/**
 * Safely parses a Wikidata SPARQL JSON results string and converts it to note drafts.
 */
export function parseWikidataJson(jsonText: string): WikidataParseResult {
	if (typeof jsonText !== "string" || !jsonText.trim()) {
		return { ok: false, error: "Wikidata SPARQL JSON input is empty." };
	}
	let parsed: unknown;
	try {
		parsed = JSON.parse(jsonText);
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);
		return { ok: false, error: `Invalid JSON: ${message}` };
	}
	if (!isRecord(parsed) || !isRecord(parsed.results) || !Array.isArray(parsed.results.bindings)) {
		return {
			ok: false,
			error: "Invalid Wikidata SPARQL JSON: expected an object with a results.bindings array.",
		};
	}
	return { ok: true, data: importWikidataBindings(parsed) };
}
