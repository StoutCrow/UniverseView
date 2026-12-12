import { creatorFieldsFor, quickAddFrontmatter, type CreatorField, type CreatorSection, type QuickAdd } from "./quickadd";
import { linkTarget } from "../index/reader";
import { asText } from "../index/text";
import type { EntityType } from "../types";

/**
 * One list of fields for every kind of note, read by the Quick creator, the New note window's help and the
 * inspector's edit form alike, so a field added here shows up in each.
 *
 * The built-in fields are `CREATOR_FIELDS` (quickadd.ts); the property each one writes is whatever
 * `quickAddFrontmatter` writes for it, worked out here, so the two can never disagree. Fields of your own
 * are added with `registerFields` (per type, or per kind of a type) and write their own property.
 */
export interface FieldDef extends Omit<CreatorField, "key"> {
	/** The creator's key (a QuickAdd key) for a built-in field; the property name for one of your own. */
	key: string;
	/** The property it is written in. */
	prop: string;
	/** What it means, behind a "?" beside it. */
	help?: string;
	/** A field of your own: its value is written as it is, under `prop`. */
	custom?: boolean;
}

/** A field of your own: its property, its label and how it is asked. */
export interface CustomField {
	prop: string;
	label: string;
	input: CreatorField["input"];
	section: CreatorSection;
	types?: EntityType[];
	options?: [string, string][];
	hint?: string;
	help?: string;
}

/** What each question means, by its label (a label reads the same wherever it is asked). */
export const FIELD_HELP: Record<string, string> = {
	"Date": "When it happened. A day, a month or just a year all work, and `c. 1240` or `1240..1245` for a guess or a span. Read in the calendar of the world the note goes in.",
	"End date": "Fill this in to make the event a span (a war, a siege, a reign) instead of a single day.",
	"End": "Fill this in to make the event a span (a war, a siege, a reign) instead of a single day.",
	"Starts at": "Where it began. With an end place too, the map can draw the journey between them.",
	"Ends at": "Where it finished.",
	"Led by": "Who led it. Their notes list it too.",
	"People": "Everyone who took part. They get the event on their own timeline.",
	"Who": "Everyone who took part. They get the event on their own timeline.",
	"Places": "Where it happened. These show as pins on the map.",
	"Where": "Where it happened. These show as pins on the map.",
	"Societies": "The societies it involved or belongs to: houses, faiths, peoples and others.",
	"Repeats": "For an event that comes round again: yearly, monthly, every 4 years, every other week, every full moon (or every new moon of a moon you name). The calendar shows it each time; its End is the last time.",
	"Lasts": "How long it runs each time it comes round, such as 3 days or 2 weeks. Leave it empty for a single day.",
	"Importance": "Higher importance stays visible when you filter the timeline down. Most events are a 3.",
	"Born": "Birth date, written as `born`. The family tree and ages are worked out from it.",
	"Died": "Death date, written as `died`. Leave it empty for someone living or unknown. Where a house keeps a dead folder, a death date offers the move.",
	"Gender": "Optional. Only used to colour cards and word family ties; leave it empty to skip.",
	"Parents": "Their parents' notes. This puts them in the family tree and files them inside their house's folder.",
	"Partners": "Spouses and partners. Click the pencil on one afterwards to say what kind, when, and how it ended.",
	"Lives at": "Where they live: a place note. The map shows them there.",
	"Colour": "The colour on timelines, cards and maps. Leave it alone and the note keeps its default.",
	"Logo": "An image from your vault, shown on the organisation chart, map pins and cards.",
	"Kind": "What sort of thing it is, in your own words (a city, a battle, a sword). Written as `kind`, or as a tag where your vault marks kinds with tags.",
	"Founded": "When it began. Before this day it isn't drawn on the map or listed on the timeline.",
	"Ended": "When it ended. Empty means it still stands. Its land and members are read as gone after this day.",
	"Abandoned": "When it was left or destroyed. Empty means it still stands.",
	"Descends from": "The societies it came out of: a branch, an offshoot or a successor. Lineage draws the line between them.",
	"Holy places": "Places sacred to it. They show on the map with the faith's colour.",
	"Faith": "The faiths they follow, as links to faith notes.",
	"Organisation": "The organisations they belong to, as links to their notes.",
	"Culture": "The peoples or cultures it belongs to, as links to their notes.",
	"Tags": "The note's tags. Type and kind tags are written the way your vault writes them.",
	"Icon": "A lucide icon name or an emoji, for map pins and cards.",
	"Calendar": "The calendar its dates are read in. Empty uses the one its folder uses.",
	"Add a relationship": "A tie to another note (friend, rival, employer…), written in this note and shown on both.",
	"Add a property": "Any other property, written as it is. To ask it of every note of this type, add it as a field of your own below.",
	"Made": "When it was made. Its journey on the map starts here.",
	"Lost or destroyed": "When it was lost or destroyed. Empty means it still exists.",
	"Held by": "Who held it: people or societies. Open the note later to give each holder dates.",
	"Kept at": "Where it was kept: place notes. The journey follows these.",
	"Found in": "Where it lives. A place's map popup lists its creatures, including those in places inside it.",
	"Kept or feared by": "The societies that keep, hunt or fear it.",
	"Part of": "The bigger region (for a region) or the war or larger event (for an event) this belongs to. One only.",
	"Lies in": "The place or land it sits inside. Also decides which folder the note is filed in.",
	"Located in": "The place or land it sits inside. Also decides which folder the note is filed in.",
	"Map": "Real-world coordinates go on the world map. Choose one of your own image maps to place it on that instead.",
	"Image": "An image in your vault. The map is drawn on it.",
	"Map image": "An image in your vault. The map is drawn on it.",
	"Also called": "Other names it goes by. A link written with any of them finds this note.",
	"Summary": "One line shown on cards, hover cards and in the inspector.",
	"Occupation": "What they do or did. Shown on cards.",
	"Number": "A regnal number or generation (II, 3rd), shown after the name.",
	"Nicknames": "Names others use (the Bold). They also find the note.",
	"Born at": "Where they were born: a place note.",
	"Died at": "Where they died: a place note.",
	"Children": "Their children. Usually enough to write the parents on the child instead.",
	"Caused by": "The events that led to this one. The timeline draws arrows between them.",
	"Led to": "The events that followed from this one.",
	"Population": "How many live there, as a number.",
	"Terrain": "Mountains, forest, marsh… it slows journeys across it.",
	"Picture": "An image in your vault, shown on cards.",
	"Portrait": "An image in your vault, shown on cards and in the family tree.",
	"Independent?": "Whether it rules itself as a country of its own. Independent ones are drawn as ruled land on the map; the others as a people's area.",
	"Lifespan (years)": "About how long they live.",
	"Adult at (years)": "When they come of age.",
};

/**
 * Place, region or ruled land: one plain line each, for the kind choice and its "?". `ruled` is the world's
 * own word for a ruled land (from settingWords), so a modern world reads Country.
 */
export function landKinds(ruled: string): { place: string; region: string; ruled: string; all: string } {
	const place = "A place is one spot on the map: a city, a fort, a forest, a tavern. Pick it for anything you would mark with a pin.";
	const region = "A region is an area of land drawn on the map, part of a larger land or of the geography (an island, a valley). It can hold places.";
	const own = `A ${ruled.toLowerCase()} is a society that rules land: it holds territory, has ranks and rulers over time, and its land is drawn as areas.`;
	return { place, region, ruled: own, all: `${place} ${region} ${own}` };
}

// ---- Fields of your own --------------------------------------------------------------------------

const extra = new Map<string, CustomField[]>();

/** Adds fields to a type, or to one kind of it ("culture", "house"). A field with the same property replaces the older one. */
export function registerFields(type: EntityType, fields: CustomField[], kind?: string) {
	const at = kind ? `${type}/${kind.toLowerCase()}` : type;
	const kept = (extra.get(at) ?? []).filter((f) => !fields.some((n) => n.prop === f.prop));
	extra.set(at, [...kept, ...fields]);
}

/** Forgets every field of your own (before reading them again). */
export function clearCustomFields() {
	extra.clear();
}

const INPUTS: CreatorField["input"][] = ["date", "text", "links", "link", "words", "image", "color", "number"];

/** The boxes a field of your own can have, with their names. */
export const CUSTOM_INPUTS: [CreatorField["input"], string][] = [["text", "Text"], ["number", "Number"], ["date", "Date"], ["words", "Words, separated by commas"], ["link", "A link to a note"], ["links", "Links to notes"], ["image", "A picture"], ["color", "A colour"]];

/** One field of your own as a settings row: `type` is the type, or `type/kind`. */
export interface CustomFieldRow { type: string; prop: string; label: string; input: string }

/** The setting's lines as rows, kinds kept (`culture/house`). */
export const customFieldRows = (text: string): CustomFieldRow[] => parseCustomFields(text).map((c) => ({ type: c.kind ? `${c.type}/${c.kind}` : c.type, prop: c.field.prop, label: c.field.label, input: c.field.input }));

/** Rows back to the setting's lines; rows without a property are dropped, a missing label is the property. */
export const customFieldText = (rows: CustomFieldRow[]): string =>
	rows.filter((r) => r.prop.trim()).map((r) => `${r.type || "person"}: ${r.prop.trim()} = ${r.label.trim() || r.prop.trim()} (${r.input || "text"})`).join("\n");

/** Reads the fields of your own from their setting, in place of those read before. */
export function loadCustomFields(text: string) {
	clearCustomFields();
	for (const c of parseCustomFields(text)) registerFields(c.type, [c.field], c.kind);
}

/** A property name for a label: "Coat colour" → coat-colour. */
export const propName = (label: string) => label.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");

/** The setting with one more field for a type (one with the same property on that type is replaced). */
export function addCustomFieldLine(text: string, type: EntityType, prop: string, label: string, input: CreatorField["input"]): string {
	const kept = text.split(/\r?\n/).filter((l) => l.trim() && !parseCustomFields(l).some((c) => c.type === type && !c.kind && c.field.prop === prop));
	return [...kept, `${type}: ${prop} = ${label} (${input})`].join("\n");
}

const isLink = (x: unknown) => typeof x === "string" && /^\s*\[\[[^\]]+\]\]\s*$/.test(x);
function guessInput(vs: unknown[]): CreatorField["input"] {
	if (vs.every((v) => typeof v === "number")) return "number";
	if (vs.every((v) => Array.isArray(v))) return vs.every((v) => (v as unknown[]).every(isLink)) ? "links" : "words";
	if (vs.every(isLink)) return "link";
	if (vs.every((v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v))) return "color";
	return "text";
}

/**
 * Properties that several notes of a type use and that no field asks: offered as fields of your own, with
 * a box guessed from their values. `known` says which properties something already reads.
 */
export function suggestFields(notes: Record<string, unknown>[], known: (prop: string) => boolean, min = 3): { prop: string; label: string; input: CreatorField["input"]; count: number }[] {
	const seen = new Map<string, { count: number; values: unknown[] }>();
	for (const fm of notes) {
		for (const [k, v] of Object.entries(fm)) {
			if (v === null || v === undefined || v === "" || known(k.toLowerCase())) continue;
			// Structured values (territories, dated rows) are not one box.
			if ((typeof v === "object" && !Array.isArray(v)) || (Array.isArray(v) && v.some((x) => x !== null && typeof x === "object"))) continue;
			const s = seen.get(k) ?? { count: 0, values: [] };
			s.count++;
			if (s.values.length < 6) s.values.push(v);
			seen.set(k, s);
		}
	}
	const label = (prop: string) => {
		const s = prop.replace(/[-_]+/g, " ").trim();
		return s.charAt(0).toUpperCase() + s.slice(1);
	};
	return [...seen].filter(([, s]) => s.count >= min).sort((a, b) => b[1].count - a[1].count).slice(0, 8).map(([prop, s]) => ({ prop, label: label(prop), input: guessInput(s.values), count: s.count }));
}
const TYPES: EntityType[] = ["event", "person", "culture", "place", "map", "object"];

/**
 * Fields of your own, one per line: `type: property = Label (input)`, or `type/kind: …` for one kind only.
 * The input is one of date, text, number, words, link, links, image, color (text when left out).
 * "person: title = Title" · "place/city: walls = Walls (text)" · "object: owner = Owner (link)".
 */
export function parseCustomFields(text: string): { type: EntityType; kind?: string; field: CustomField }[] {
	const out: { type: EntityType; kind?: string; field: CustomField }[] = [];
	for (const line of text.split(/\r?\n/)) {
		const m = /^\s*(\w+)(?:\/([\w -]+?))?\s*:\s*([\w-]+)\s*=\s*(.+?)(?:\s*\((\w+)\))?\s*$/.exec(line);
		if (!m || line.trim().startsWith("#")) continue;
		const type = m[1].toLowerCase() as EntityType;
		const input = (m[5]?.toLowerCase() ?? "text") as CreatorField["input"];
		if (!TYPES.includes(type) || !INPUTS.includes(input)) continue;
		const section: CreatorSection = input === "link" || input === "links" ? "ties" : input === "date" ? "when" : input === "image" || input === "color" ? "look" : "identity";
		out.push({ type, kind: m[2]?.trim().toLowerCase() || undefined, field: { prop: m[3], label: m[4].trim(), input, section } });
	}
	return out;
}

// ---- The fields of a type ----------------------------------------------------------------------------

export const emptyQuick = (type: EntityType): QuickAdd => ({ name: "", type, places: [], participants: [], cultures: [], parents: [], leaders: [], tags: [], unknown: [] });

/** The New note window's own name for a field (its prefills, essentials and placement use these): `born` for a person's date. */
const WINDOW_KEYS: Partial<Record<EntityType, Record<string, string>>> = {
	event: { leaders: "leads" },
	person: { date: "born", end: "died" },
	culture: { date: "founded", end: "dissolved", places: "societyPlaces", cultures: "parentCultures" },
	place: { date: "founded", end: "dissolved", places: "locatedIn" },
	object: { date: "made", end: "destroyed" },
};
export const windowKey = (type: EntityType, key: string): string => WINDOW_KEYS[type]?.[key] ?? key;

const SAMPLE: Record<CreatorField["input"], string | string[]> = { date: "1", text: "x", links: ["X"], link: "X", choice: "x", words: ["x"], image: "x.png", color: "#123456", number: "5", map: "M", position: "1, 2" };

/** The property a built-in field is written in: what the creator's writer writes when only that field is filled. */
export function writtenProp(type: EntityType, f: CreatorField): string | undefined {
	const sample = f.input === "choice" ? (f.options?.find(([v]) => v)?.[0] ?? "x") : SAMPLE[f.input];
	const fm = quickAddFrontmatter({ ...emptyQuick(type), [f.key]: sample });
	// Nicknames are written twice (as nicknames and among the aliases): the field's own property is the first.
	return Object.keys(fm).find((k) => k !== "aliases" || f.key === "aliases");
}

const custom = (f: CustomField): FieldDef => ({ ...f, key: f.prop, custom: true, help: f.help });

/** Every field of a type (and kind), built-in first, then your own: one list for the creator and the inspector. */
export function fieldsFor(type: EntityType, kind?: string): FieldDef[] {
	const own = [...(extra.get(type) ?? []), ...(kind ? extra.get(`${type}/${kind.toLowerCase()}`) ?? [] : [])];
	const built = creatorFieldsFor(type, kind).map((f): FieldDef => ({ ...f, prop: writtenProp(type, f) ?? f.key, help: FIELD_HELP[f.label] }));
	return [...built.filter((f) => !own.some((o) => o.prop === f.prop)), ...own.map(custom)];
}


// ---- Reading and writing a value -------------------------------------------------------------------------

/** A property's value in the shape a field's box works with: a list for words and links, text for the rest. */
export function readValue(f: Pick<FieldDef, "input">, raw: unknown): string | string[] {
	const list = ([] as unknown[]).concat(raw ?? []);
	if (f.input === "links") return list.map((x) => linkTarget(x) ?? asText(x).trim()).filter(Boolean);
	if (f.input === "words") return list.map((x) => asText(x).trim()).filter(Boolean);
	if (raw === undefined || raw === null) return "";
	if (f.input === "link" || f.input === "image") return linkTarget(list[0]) ?? asText(list[0]).trim();
	if (Array.isArray(raw)) return raw.map(asText).join(", ");
	return asText(raw);
}

const link = (n: string) => `[[${n.replace(/^!?\[\[|\]\]$/g, "")}]]`;

/** What a field's value is written as; undefined removes the property. Built-in fields go through the creator's own writer. */
export function writeValue(type: EntityType, f: FieldDef, v: string | string[]): unknown {
	if (!f.custom) {
		const q = emptyQuick(type);
		// A one-link box over a list (a place's `places`, written as located-in) holds a list of one.
		const value = Array.isArray(q[f.key as keyof QuickAdd]) && !Array.isArray(v) ? [v].filter((x) => x.trim()) : v;
		return quickAddFrontmatter({ ...q, [f.key]: value })[f.prop];
	}
	const list = (Array.isArray(v) ? v : v.split(",")).map((x) => x.trim()).filter(Boolean);
	const one = (Array.isArray(v) ? v[0] ?? "" : v).trim();
	switch (f.input) {
		case "links": return list.length ? list.map(link) : undefined;
		case "words": return list.length ? list : undefined;
		case "link":
		case "image": return one ? link(one) : undefined;
		case "number": return one && Number.isFinite(Number(one.replace(/[,_\s]/g, ""))) ? Number(one.replace(/[,_\s]/g, "")) : undefined;
		default: return one || undefined;
	}
}

/**
 * The property a field edits on a note: the spelling the note already uses (`birth:` for born, through the
 * field aliases), else the field's own. The inspector and the Library both use it, so they edit the same key.
 */
export function noteKeyOf(fm: Record<string, unknown>, prop: string, aliases: Record<string, readonly string[]>): string {
	const lower = new Map(Object.keys(fm).map((k) => [k.toLowerCase(), k]));
	const has = (names: readonly string[]) => names.map((n) => lower.get(n.toLowerCase())).find((k): k is string => !!k);
	const names = Object.keys(aliases);
	const field = names.find((n) => aliases[n][0] === prop) ?? names.find((n) => !["cultures", "relations", "relatedCultures"].includes(n) && aliases[n].includes(prop));
	return has(field ? aliases[field] : [prop, prop.replace(/-/g, "_")]) ?? prop;
}