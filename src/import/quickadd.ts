import { askedInCreator, relKind } from "../index/relkinds";
import { societySpec } from "../index/societies";
import { ROW_INFO, fitsRow, type GroupRow } from "../index/membership";
import { WHERE, type EntityType } from "../types";
import type { CreatePrefill } from "../ui/CreateEntityModal";

/**
 * Turns a one-line description into a note:
 * "Battle of Bosworth, SE 22, at Bosworth, Henry Tudor vs Anne Boleyn"
 * "Elizabeth Tudor, born SE 3, daughter of Henry Tudor and Anne Boleyn, #knight"
 * "Order of the Garter, founded SE 12, led by Henry Tudor"
 */
export interface QuickAdd {
	name: string;
	type: EntityType;
	date?: string;
	end?: string;
	places: string[];
	participants: string[];
	/** Groups of no particular kind (`cultures:`). The kinds below each have their own property. */
	cultures: string[];
	/** What a person or place belongs to, one question each (index/membership.ts); each is written in the property of the same name. */
	allegiance?: string[];
	family?: string[];
	/** The species ("Human"), above the culture ("Gondorian"). */
	race?: string[];
	culture?: string[];
	faith?: string[];
	organisations?: string[];
	parents: string[];
	leaders: string[];
	/** Where a person lives by default. */
	residences?: string[];
	/** Where a journey, march or voyage set out from and where it ended. */
	startPlace?: string;
	endPlace?: string;
	/** Other names it goes by (`aliases:`). */
	aliases?: string[];
	/** Where a person died. */
	deathPlace?: string;
	/** A regnal number or generation ("II", "3rd"). */
	number?: string;
	/** Names friends and enemies use ("the Bold"); they also find the note. */
	nicknames?: string[];
	partners?: string[];
	children?: string[];
	/** On an event: what led to it, and what it led to. */
	causes?: string[];
	effects?: string[];
	population?: string;
	/** On a society with several parents: what it takes from them (see INHERIT_OPTIONS). */
	inherits?: string[];
	/** On a species: how long it lives and when it comes of age, in years. */
	lifespan?: string;
	/** On a people, species, language or faith: "true" if it is independent (a country of its own), "false" if not; written as `sovereign:`. */
	sovereign?: string;
	adultAge?: string;
	terrain?: string;
	/** A colour for its pins, bars and cards ("#8844cc"). */
	color?: string;
	/** On a group: who it answers to (written as the `liege:` relationship). */
	liege?: string;
	/** A picture from the vault (its file name). */
	image?: string;
	tags: string[];
	kind?: string;
	summary?: string;
	gender?: string;
	occupation?: string;
	birthPlace?: string;
	/** The war an event was part of. */
	war?: string;
	importance?: string;
	/** Relationships by kind ("allies", "mentors"…), written as properties of that name. */
	relations?: Record<string, string[]>;
	/** A society's logo (an image file name). */
	logo?: string;
	/** A place's image map, and where it sits: x, y on that map, or lat, lng without one. */
	map?: string;
	position?: string;
	/** Parts that weren't understood (shown so the user can fix them). */
	unknown: string[];
}

export interface QuickAddContext {
	/** A known note with this name, and its type. */
	find(name: string): { name: string; type: EntityType } | undefined;
	isDate(text: string): boolean;
}

const EVENT_WORDS = /\b(battle|siege|war|treaty|coronation|founding|foundation|death|birth|marriage|wedding|fall|sack|rebellion|revolt|council|massacre|raid|discovery|election|uprising|invasion|duel|accord|pact|plague|festival|voyage|expedition|crowning|burning|flood|eruption)\b/i;
const CULTURE_WORDS = /^(house|order|kingdom|empire|guild|clan|church|tribe|company|league|republic|realm|dynasty|faith|cult|brotherhood|sisterhood|council of|federation|commonwealth|corporation|agency|ministry|department of|party|fleet)\b/i;
const PLACE_WORDS = /\b(city|town|village|keep|castle|fort|fortress|tower|abbey|temple|port|harbou?r|bridge|forest|wood|mountain|river|lake|island|isle|valley|pass|hold|citadel|station|spaceport|airport|base|colony|outpost|habitat|planet|moon)\b/i;
const OBJECT_WORDS = /\b(sword|blade|dagger|spear|axe|bow|shield|crown|ring|amulet|staff|wand|relic|artefact|artifact|tome|grimoire|scroll|chalice|grail|throne|banner|armou?r|helm|gem|jewel|talisman|orb|key|ship|vessel|probe|satellite|device)\b/i;
const CREATURE_WORDS = /\b(dragon|wyrm|wolf|beast|monster|giant|troll|ogre|goblin|griffin|phoenix|hound|serpent|spirit|ghost|horse|bear|eagle|raven|drake|kraken|alien|android|robot)\b/i;
const TYPE_PREFIX = /^(event|person|character|culture|group|faction|place|location|map|object|item|artefact|artifact|relic|creature|beast|monster|animal)\s*:\s*/i;
const TYPE_OF: Record<string, EntityType> = {
	event: "event", person: "person", character: "person", culture: "culture", group: "culture", faction: "culture", place: "place", location: "place", map: "map",
	object: "object", item: "object", artefact: "object", artifact: "object", relic: "object", creature: "person", beast: "person", monster: "person", animal: "person",
};

const names = (s: string) => s.split(/\s*(?:,|\band\b|&|\+)\s*/i).map((x) => x.replace(/^\[\[|\]\]$/g, "").trim()).filter(Boolean);

export function parseQuickAdd(text: string, ctx: QuickAddContext): QuickAdd {
	const out: QuickAdd = { name: "", type: "event", places: [], participants: [], cultures: [], parents: [], leaders: [], residences: [], tags: [], unknown: [] };
	// Commas inside [[links]] aren't separators.
	const parts = text.split(/,(?![^[]*\]\])/).map((s) => s.trim()).filter(Boolean);
	if (!parts.length) return out;
	let first = parts.shift()!;
	let explicitType: EntityType | undefined;
	const prefix = first.match(TYPE_PREFIX);
	if (prefix) {
		explicitType = TYPE_OF[prefix[1].toLowerCase()];
		// "creature: Wyvern" is a person of the creature kind.
		if (/^(creature|beast|monster|animal)$/i.test(prefix[1])) out.kind = prefix[1].toLowerCase();
		first = first.slice(prefix[0].length);
	}
	// Tags written in the name part.
	first = first.replace(/\s#([\w/-]+)/g, (_, t: string) => {
		out.tags.push(t);
		return "";
	}).trim();
	out.name = first.replace(/^\[\[|\]\]$/g, "");
	let personHints = 0;

	const sortName = (n: string) => {
		const known = ctx.find(n);
		if (known?.type === "culture") out.cultures.push(known.name);
		else if (known?.type === "place") out.places.push(known.name);
		else out.participants.push(known?.name ?? n);
	};

	for (const raw of parts) {
		const p = raw.trim();
		let m: RegExpMatchArray | null;
		if (p.startsWith("#")) out.tags.push(...p.split(/\s+/).map((t) => t.replace(/^#/, "")).filter(Boolean));
		else if ((m = p.match(/^(?:kind|type)\s*:\s*(.+)$/i))) {
			const v = m[1].trim().toLowerCase();
			if (TYPE_OF[v]) explicitType = TYPE_OF[v];
			else out.kind = v;
		} else if ((m = p.match(/^(?:summary|about|note)\s*:\s*(.+)$/i))) out.summary = m[1].trim();
		else if ((m = p.match(/^(?:aka|a\.k\.a\.?|also called|also known as|known as|alias)\s*:?\s+(.+)$/i))) (out.aliases ??= []).push(m[1].replace(/^\[\[|\]\]$/g, "").trim());
		else if ((m = p.match(/^(?:born|b\.)\s+(.+)$/i))) {
			out.date = m[1].trim();
			personHints += 2;
		} else if ((m = p.match(/^(?:died|d\.)\s+(.+)$/i))) {
			out.end = m[1].trim();
			personHints += 2;
		} else if ((m = p.match(/^(?:founded|established|formed)\s+(.+)$/i))) {
			out.date = m[1].trim();
			if (!explicitType) explicitType = PLACE_WORDS.test(out.name) ? "place" : "culture";
		} else if ((m = p.match(/^(?:dissolved|fell|ended|until|to)\s+(.+)$/i)) && ctx.isDate(m[1])) out.end = m[1].trim();
		else if ((m = p.match(/^(?:son|daughter|child|heir)\s+of\s+(.+)$/i))) {
			out.parents.push(...names(m[1]).map((n) => ctx.find(n)?.name ?? n));
			personHints += 2;
		} else if ((m = p.match(/^(?:led|ruled|headed|founded)\s+by\s+(.+)$/i))) {
			out.leaders.push(...names(m[1]).map((n) => ctx.find(n)?.name ?? n));
			if (!explicitType) explicitType = "culture";
		} else if ((m = p.match(/^(?:member|knight|servant|citizen)s?\s+of\s+(.+)$/i))) out.cultures.push(...names(m[1]).map((n) => ctx.find(n)?.name ?? n));
		else if ((m = p.match(/^(?:of|from)\s+(.+)$/i)) && !ctx.isDate(m[1])) {
			// "of House Whitmore": a group; "from Los Angeles County": a place.
			for (const n of names(m[1])) {
				const known = ctx.find(n);
				if (known?.type === "place") out.places.push(known.name);
				else out.cultures.push(known?.name ?? n);
			}
		} else if ((m = p.match(/^(?:found|seen|lives?|living|dwells?|dwelling|kept|held|stored|hidden)\s+(?:in|at|on|near)\s+(.+)$/i))) {
			// "found in Wales" (a creature), "kept at the Tower" (an object): where it is.
			out.places.push(...names(m[1]).map((n) => ctx.find(n)?.name ?? n));
		} else if ((m = p.match(/^(?:at|in|near|on|outside|inside|within)\s+(.+)$/i))) {
			if (ctx.isDate(m[1])) out.date ??= m[1].trim();
			else out.places.push(...names(m[1]).map((n) => ctx.find(n)?.name ?? n));
		} else if (/\b(?:vs\.?|versus|against)\b/i.test(p)) {
			for (const side of p.split(/\s+(?:vs\.?|versus|against)\s+/i)) names(side).forEach(sortName);
		} else if ((m = p.match(/^(?:with|by|featuring|between)\s+(.+)$/i))) names(m[1]).forEach(sortName);
		else if ((m = p.match(/^(?:for|under)\s+(.+)$/i))) out.cultures.push(...names(m[1]).map((n) => ctx.find(n)?.name ?? n));
		else if (ctx.isDate(p)) {
			if (!out.date) out.date = p;
			else out.end ??= p;
		} else if (ctx.find(p)) sortName(p);
		else out.unknown.push(p);
	}

	// "Battle of Bosworth": a known place after "of" is where it happened.
	const of = out.name.match(/\b(?:of|at)\s+(.+)$/i);
	if (of && ctx.find(of[1])?.type === "place" && !out.places.includes(ctx.find(of[1])!.name)) out.places.push(ctx.find(of[1])!.name);

	if (explicitType) out.type = explicitType;
	else if (personHints >= 2 && !EVENT_WORDS.test(out.name)) out.type = "person";
	else if (CULTURE_WORDS.test(out.name)) out.type = "culture";
	else if (EVENT_WORDS.test(out.name) || out.participants.length || out.date) out.type = "event";
	else if (PLACE_WORDS.test(out.name)) out.type = "place";
	else if (OBJECT_WORDS.test(out.name)) out.type = "object";
	else if (CREATURE_WORDS.test(out.name)) {
		out.type = "person";
		out.kind ??= "creature";
	}
	return out;
}

/** One thing the Quick creator asks. `key` is the fact it fills in. */
export interface CreatorField {
	key: keyof QuickAdd;
	label: string;
	/** words: a few short names, separated by commas. image: a file from the vault. color: a colour or none. */
	input: "date" | "text" | "links" | "link" | "choice" | "words" | "image" | "color" | "number" | "map" | "position";
	/** What a link can point at. */
	types?: EntityType[];
	options?: [string, string][];
	/** The part of the form it sits in. */
	section: CreatorSection;
	/** Takes the whole row, even where the form has several columns. */
	wide?: boolean;
	/** A hint inside the empty box. */
	hint?: string;
	/** For a group-membership field: the kind of society it takes (realm, house…). */
	row?: GroupRow;
}

/** What a successor can take from the societies it descends from: each is a key in `inherits:`. Add an option only when something reads it. */
export const INHERIT_OPTIONS: { key: string; label: (n: number) => string; hint: string }[] = [
	{ key: "lands", label: (n) => `Inherits ${n === 2 ? "both societies'" : `all ${n} societies'`} lands`, hint: "Their territory on the map passes to it from its founding date." },
	{ key: "vassals", label: (n) => `Inherits ${n === 2 ? "both societies'" : `all ${n} societies'`} subordinates`, hint: "Whoever answered to them now answers to it." },
];

/** The membership questions, in the order they are asked. `key` is a QuickAdd list and the property it is written in. */
export type MemberKey = "allegiance" | "family" | "race" | "culture" | "faith" | "organisations";
const MEMBER_ROWS: { key: MemberKey; row: GroupRow; label: string; placeLabel?: string }[] = [
	{ key: "allegiance", row: "realm", label: ROW_INFO.realm.label, placeLabel: "Ruled by" },
	{ key: "family", row: "house", label: ROW_INFO.house.label },
	{ key: "race", row: "race", label: ROW_INFO.race.label },
	{ key: "culture", row: "culture", label: ROW_INFO.culture.label, placeLabel: "People" },
	{ key: "faith", row: "faith", label: "Faith" },
	{ key: "organisations", row: "organisation", label: "Organisations" },
];
export const memberFields = (place = false): CreatorField[] =>
	MEMBER_ROWS.filter((m) => !place || m.placeLabel).map((m) => ({ key: m.key, label: (place && m.placeLabel) || m.label, input: "links", types: ["culture"], section: "ties", row: m.row }));

/** The property a kind of society is written in; none for kinds the creator has no field for. */
export function memberKeyOf(row: GroupRow | undefined): MemberKey | undefined {
	return MEMBER_ROWS.find((m) => m.row === row)?.key;
}

/** Whether a society of this kind can be offered in a membership field. */
export function fitsMember(field: GroupRow, kind: GroupRow): boolean {
	return fitsRow(field, kind);
}

/** Every group a note names, whichever property it sits in. */
export const groupsOf = (q: QuickAdd): string[] => [...q.cultures, ...(q.allegiance ?? []), ...(q.family ?? []), ...(q.race ?? []), ...(q.culture ?? []), ...(q.faith ?? []), ...(q.organisations ?? [])];

const IMPORTANCE: [string, string][] = [["", "Normal"], ["5", "Key event"], ["4", "Major"], ["2", "Minor"], ["1", "Footnote"]];
const GENDER: [string, string][] = [["", "Not set"], ["female", "Female"], ["male", "Male"], ["other", "Other"]];

/** The parts of the creator's form, in order, with their headings. */
export type CreatorSection = "identity" | "when" | "ties" | "look";
export const CREATOR_SECTIONS: [CreatorSection, string][] = [["identity", "Identity"], ["when", "Dates and places"], ["ties", "Family and ties"], ["look", "Look and links"]];

const aliases: CreatorField = { key: "aliases", label: "Also called", input: "words", hint: "Other names", section: "identity" };
const summary: CreatorField = { key: "summary", label: "Summary", input: "text", wide: true, section: "identity" };
const picture = (label = "Picture"): CreatorField => ({ key: "image", label, input: "image", section: "look" });
const colour: CreatorField = { key: "color", label: "Colour", input: "color", section: "look" };

/** Everything worth knowing when making each kind of note, by section, most useful first. */
export const CREATOR_FIELDS: Record<EntityType, CreatorField[]> = {
	event: [
		{ key: "kind", label: "Kind", input: "text", section: "identity" },
		{ key: "importance", label: "Importance", input: "choice", options: IMPORTANCE, section: "identity" },
		aliases,
		summary,
		{ key: "date", label: "Date", input: "date", section: "when" },
		{ key: "end", label: "End", input: "date", section: "when" },
		{ key: "places", label: "Where", input: "links", types: WHERE, section: "when" },
		{ key: "startPlace", label: "Starts at", input: "link", types: WHERE, section: "when" },
		{ key: "endPlace", label: "Ends at", input: "link", types: WHERE, section: "when" },
		{ key: "leaders", label: "Led by", input: "links", types: ["person"], section: "ties" },
		{ key: "participants", label: "Who", input: "links", types: ["person"], section: "ties" },
		{ key: "cultures", label: "Societies", input: "links", types: ["culture"], section: "ties" },
		{ key: "war", label: "Part of", input: "link", types: ["event"], section: "ties" },
		{ key: "causes", label: "Caused by", input: "links", types: ["event"], section: "ties" },
		{ key: "effects", label: "Led to", input: "links", types: ["event"], section: "ties" },
		picture(),
		colour,
	],
	person: [
		{ key: "kind", label: "Kind", input: "text", hint: "Human, dragon, android…", section: "identity" },
		{ key: "gender", label: "Gender", input: "choice", options: GENDER, section: "identity" },
		{ key: "occupation", label: "Occupation", input: "text", section: "identity" },
		{ key: "number", label: "Number", input: "text", hint: "II, 3rd…", section: "identity" },
		{ key: "nicknames", label: "Nicknames", input: "words", hint: "The Bold, Red…", section: "identity" },
		aliases,
		summary,
		{ key: "date", label: "Born", input: "date", section: "when" },
		{ key: "end", label: "Died", input: "date", section: "when" },
		{ key: "birthPlace", label: "Born at", input: "link", types: WHERE, section: "when" },
		{ key: "deathPlace", label: "Died at", input: "link", types: WHERE, section: "when" },
		{ key: "residences", label: "Lives at", input: "links", types: WHERE, section: "when" },
		{ key: "parents", label: "Parents", input: "links", types: ["person"], section: "ties" },
		{ key: "partners", label: "Partners", input: "links", types: ["person"], section: "ties" },
		{ key: "children", label: "Children", input: "links", types: ["person"], section: "ties" },
		...memberFields(),
		picture("Portrait"),
		colour,
	],
	culture: [
		aliases,
		summary,
		{ key: "date", label: "Founded", input: "date", section: "when" },
		{ key: "end", label: "Dissolved", input: "date", section: "when" },
		{ key: "places", label: "Seat", input: "links", types: ["place"], section: "when" },
		{ key: "leaders", label: "Led by", input: "links", types: ["person"], section: "ties" },
		{ key: "liege", label: "Liege", input: "link", types: ["culture"], section: "ties" },
		{ key: "cultures", label: "Descends from", input: "links", types: ["culture"], section: "ties" },
		{ key: "logo", label: "Logo", input: "image", section: "look" },
		picture(),
		colour,
	],
	place: [
		{ key: "kind", label: "Kind", input: "text", section: "identity" },
		{ key: "population", label: "Population", input: "number", section: "identity" },
		{ key: "sovereign", label: "Independent?", input: "choice", options: [["true", "Independent"], ["false", "Part of something larger"]], section: "identity" },
		{ key: "terrain", label: "Terrain", input: "text", hint: "Mountains, marsh…", section: "identity" },
		aliases,
		summary,
		{ key: "date", label: "Founded", input: "date", section: "when" },
		{ key: "end", label: "Abandoned", input: "date", section: "when" },
		{ key: "places", label: "Located in", input: "link", types: ["place"], section: "when" },
		{ key: "map", label: "Map", input: "map", section: "when" },
		{ key: "position", label: "Coordinates", input: "position", section: "when" },
		...memberFields(true),
		picture(),
		colour,
	],
	map: [summary, picture("Map image")],
	object: [
		{ key: "kind", label: "Kind", input: "text", section: "identity" },
		aliases,
		summary,
		{ key: "date", label: "Made", input: "date", section: "when" },
		{ key: "end", label: "Lost or destroyed", input: "date", section: "when" },
		{ key: "places", label: "Kept at", input: "links", types: WHERE, section: "when" },
		{ key: "cultures", label: "Held by", input: "links", types: ["person", "culture"], section: "ties" },
		picture(),
		colour,
	],
};

/** What each type's own fields already write; a relationship of the same name would clash with them. */
const TIES_COVERED: Partial<Record<EntityType, string[]>> = {
	person: ["parents", "partners", "children", "residences", "cultures"],
	culture: ["leader", "liege", "parent-cultures", "places"],
};

/**
 * The relationships the creator offers for a note: the vault's (or world's) preset kinds, only those
 * that suit the society's kind, and none its own fields already write.
 */
export function creatorTieKinds(type: EntityType, presets: string[], fits?: string[]): string[] {
	const covered = new Set((TIES_COVERED[type] ?? []).map((k) => relKind(k)?.key ?? k));
	return presets.filter((k) => askedInCreator(k) && !covered.has(relKind(k)?.key ?? k) && (!fits || fits.includes(relKind(k)?.key ?? k)));
}

/** The questions for one kind of note; a society's own kind (language, house, faith…) words them, and drops the ones that do not apply (a language has no ruler). */
export function creatorFieldsFor(type: EntityType, kind?: string): CreatorField[] {
	const base = CREATOR_FIELDS[type];
	if (type !== "culture") return base;
	const s = societySpec(kind);
	// A species says how long it lives; a culture says which species it sits within (Human → Gondorian).
	const own: CreatorField[] = kind === "race"
		? [{ key: "lifespan", label: "Lifespan (years)", input: "number", hint: "80", section: "identity" }, { key: "adultAge", label: "Adult at (years)", input: "number", hint: "16", section: "identity" }]
		: kind === "culture" || kind === "nationality"
			? [{ key: "race", label: ROW_INFO.race.label, input: "links", types: ["culture"], section: "ties", row: "race" }]
			: [];
	return [...base, ...own].flatMap((f): CreatorField[] => {
		switch (f.key) {
			case "date": return [{ ...f, label: s.dates[0] }];
			case "end": return [{ ...f, label: s.dates[1] }];
			case "leaders": return s.leader ? [{ ...f, label: s.leader }] : [];
			case "liege": return s.liege ? [f] : [];
			case "sovereign": return kind && ["race", "culture", "nationality", "language", "faith"].includes(kind) ? [f] : [];
			case "cultures": return [{ ...f, label: s.parent }];
			case "places": return [{ ...f, label: s.places }];
			default: return [f];
		}
	});
}

/** A parsed line with what was set by hand in the form on top of it. */
export function withFields(q: QuickAdd, fields: Partial<Record<keyof QuickAdd, string | string[]>>): QuickAdd {
	return { ...q, ...fields } as QuickAdd;
}

/** Removes properties with nothing in them (blank, null, an empty list), so a note keeps only what was written. */
export function dropEmptyProperties(front: Record<string, unknown>) {
	for (const k of Object.keys(front)) {
		const v = front[k];
		if (v === null || v === undefined || (typeof v === "string" && !v.trim()) || (Array.isArray(v) && !v.some((x) => x !== null && x !== undefined && String(x).trim() !== ""))) delete front[k];
	}
}

/** The properties a parsed quick-add line becomes. */
export function quickAddFrontmatter(q: QuickAdd, link = (n: string) => `[[${n}]]`): Record<string, unknown> {
	const fm: Record<string, unknown> = {};
	const list = (xs: string[]) => [...new Set(xs)].map(link);
	const members = () => {
		for (const m of MEMBER_ROWS) if (q[m.key]?.length) fm[m.key] = list(q[m.key]!);
	};
	if (q.kind) fm.kind = q.kind;
	switch (q.type) {
		case "event":
			if (q.date) fm.date = q.date;
			if (q.end) fm.end = q.end;
			if (q.startPlace) fm["start-place"] = link(q.startPlace);
			if (q.endPlace) fm["end-place"] = link(q.endPlace);
			if (q.leaders.length) fm.lead = list(q.leaders);
			if (q.participants.length) fm.participants = list(q.participants);
			if (q.places.length) fm.places = list(q.places);
			if (q.cultures.length) fm.cultures = list(q.cultures);
			if (q.war) fm.war = link(q.war);
			if (q.importance) fm.importance = Number(q.importance);
			if (q.causes?.length) fm["caused-by"] = list(q.causes);
			if (q.effects?.length) fm["led-to"] = list(q.effects);
			break;
		case "person":
			if (q.date) fm.born = q.date;
			if (q.end) fm.died = q.end;
			if (q.gender) fm.gender = q.gender;
			if (q.occupation) fm.occupation = q.occupation;
			if (q.number?.trim()) fm.number = q.number.trim();
			if (q.nicknames?.length) fm.nickname = [...new Set(q.nicknames.map((a) => a.trim()).filter(Boolean))];
			if (q.birthPlace) fm.birthplace = link(q.birthPlace);
			if (q.deathPlace) fm.deathplace = link(q.deathPlace);
			if (q.residences?.length) fm.residences = list(q.residences);
			if (q.partners?.length) fm.partners = list(q.partners);
			if (q.children?.length) fm.children = list(q.children);
			if (q.parents.length) fm.parents = list(q.parents);
			if (q.cultures.length) fm.cultures = list(q.cultures);
			members();
			if (q.places.length) fm.places = list(q.places);
			break;
		case "culture":
			if (q.date) fm.founded = q.date;
			if (q.end) fm.dissolved = q.end;
			if (q.places.length) fm.places = list(q.places);
			if (q.leaders.length) fm.leader = list(q.leaders);
			if (q.liege) fm.liege = link(q.liege);
			if (q.cultures.length) fm["parent-cultures"] = list(q.cultures);
			if (q.logo?.trim()) fm.logo = link(q.logo.trim().replace(/^!?\[\[|\]\]$/g, ""));
			if (q.race?.length) fm.race = list(q.race);
			if (q.sovereign === "true" || q.sovereign === "false") fm.sovereign = q.sovereign === "true";
			if (q.inherits?.length && q.cultures.length >= 2) fm.inherits = q.inherits;
			for (const [key, v] of [["lifespan", q.lifespan], ["adult-age", q.adultAge]] as const) if (v && Number.isFinite(Number(v)) && Number(v) > 0) fm[key] = Number(v);
			break;
		case "place": {
			if (q.date) fm.founded = q.date;
			if (q.end) fm.dissolved = q.end;
			if (q.places.length) fm["located-in"] = link(q.places[0]);
			if (q.cultures.length) fm.cultures = list(q.cultures);
			members();
			if (q.population && Number.isFinite(Number(q.population.replace(/[,_\s]/g, "")))) fm.population = Number(q.population.replace(/[,_\s]/g, ""));
			if (q.terrain) fm.terrain = q.terrain.trim().toLowerCase();
			// On an image map: x, y there; without one: lat, lng on the world map.
			const pair = (q.position ?? "").split(/[,;\s]+/).filter(Boolean).map(Number);
			const at = pair.length === 2 && pair.every((n) => Number.isFinite(n)) ? pair : undefined;
			if (q.map) fm.map = link(q.map);
			if (at) fm[q.map ? "position" : "coordinates"] = at;
			break;
		}
		case "object":
			if (q.date) fm.made = q.date;
			if (q.end) fm.destroyed = q.end;
			if (q.cultures.length) fm.cultures = list(q.cultures);
			if (q.places.length) fm.places = list(q.places);
			break;
	}
	// Relationships: filled ones only, and never over a property the form already wrote.
	if (q.type === "person" || q.type === "culture") {
		for (const [k, v] of Object.entries(q.relations ?? {})) {
			const vs = v.map((x) => x.trim()).filter(Boolean);
			if (vs.length && !Object.keys(fm).some((have) => (relKind(have)?.key ?? have) === (relKind(k)?.key ?? k))) fm[k] = list(vs);
		}
	}
	// What every note can have.
	const names = [...(q.aliases ?? []), ...(q.type === "person" ? q.nicknames ?? [] : [])].map((a) => a.trim()).filter(Boolean);
	if (names.length) fm.aliases = [...new Set(names)];
	if (q.color) fm.color = q.color;
	if (q.image) fm.image = link(q.image.replace(/^!?\[\[|\]\]$/g, ""));
	if (q.summary) fm.summary = q.summary;
	if (q.tags.length) fm.tags = [...new Set(q.tags)];
	return fm;
}

/**
 * The few fields the New note window shows first, by the window's own keys (the saved property names:
 * `born`, `parents`, `locatedIn`…). "name" is always first and "kind" is the kind row or box. The rest of
 * the type's fields are folded under *More about it*, never removed.
 */
export function essentialFields(type: EntityType, kind?: string): string[] {
	switch (type) {
		case "person": return ["name", "born", "died", "parents", "birthPlace", "allegiance", "family", "race", "culture"];
		case "event": return ["name", "date", "places", "war", "participants"];
		case "culture": return ["name", "kind", "founded", ...(societySpec(kind === "nationality" ? "culture" : kind).leader ? ["leaders"] : []), "societyPlaces"];
		case "place": return ["name", "kind", "locatedIn", "map", "position"];
		case "object": return ["name", "kind", "cultures", "places"];
		case "map": return ["name", "image"];
	}
}

/**
 * One note per line. A line starting "all:" (or "each:", "every:") is added to every other line, so
 * a line "all: child of Henry VII" under two names makes two children.
 */
export function splitBatch(text: string): string[] {
	const ls = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
	const shared = ls.filter((l) => /^(all|each|every)\s*:/i.test(l)).map((l) => l.replace(/^\w+\s*:\s*/, ""));
	return ls.filter((l) => !/^(all|each|every)\s*:/i.test(l)).map((l) => [l, ...shared].join(", "));
}

/** Everything the creator holds, in the full window's own keys, so nothing is lost on the way. */
export function fullWindowPrefill(q: QuickAdd, kind?: string): CreatePrefill {
	const KINDS = ["realm", "house", "region", "language", "faith", "organisation"] as const;
	const groupKind = kind === "culture" ? "nationality" : KINDS.find((k) => k === kind);
	const [from, to] = ({ event: ["date", "end"], person: ["born", "died"], culture: ["founded", "dissolved"], object: ["made", "destroyed"] } as Record<string, [string, string]>)[q.type] ?? [];
	const dates: Record<string, string> = {};
	if (from && q.date) dates[from] = q.date;
	if (to && q.end) dates[to] = q.end;
	const extra: Record<string, string> = {};
	const put = (k: string, v: string | string[] | undefined) => {
		const s = Array.isArray(v) ? v.join(", ") : v;
		if (s?.trim()) extra[k] = s;
	};
	put("gender", q.gender);
	put("occupation", q.occupation);
	put("number", q.number);
	put("nicknames", q.nicknames);
	put("aliases", q.aliases);
	put("summary", q.summary);
	put("population", q.population);
	put("terrain", q.terrain);
	put("image", q.image);
	put("color", q.color);
	put("logo", q.logo);
	put("map", q.map);
	put("position", q.position);
	if (q.type === "object" || q.type === "person") put("kind", q.kind);
	const lists: Record<string, string[]> = {};
	const add = (k: string, v: string | string[] | undefined) => {
		const vs = (Array.isArray(v) ? v : v ? [v] : []).filter((x) => x.trim());
		if (vs.length) lists[k] = vs;
	};
	add("places", q.places);
	add("participants", q.participants);
	add("parents", q.parents);
	add("partners", q.partners);
	add("children", q.children);
	add("residences", q.residences);
	add("birthPlace", q.birthPlace);
	add("deathPlace", q.deathPlace);
	add("startPlace", q.startPlace);
	add("endPlace", q.endPlace);
	add("leads", q.leaders);
	add("leaders", q.leaders);
	add("liege", q.liege);
	add("war", q.war);
	add("causes", q.causes);
	add("effects", q.effects);
	if (q.type === "culture") {
		add("parentCultures", q.cultures);
		add("societyPlaces", q.places);
	} else {
		add("cultures", q.cultures);
		for (const m of MEMBER_ROWS) add(m.key, q[m.key]);
	}
	if (q.type === "place") add("locatedIn", q.places.slice(0, 1));
	for (const [k, v] of Object.entries(q.relations ?? {})) add(`rel:${k}`, v);
	return {
		type: q.type,
		groupKind,
		name: q.name,
		date: q.date,
		places: q.places,
		participants: q.participants,
		parents: q.parents,
		cultures: q.type === "culture" ? undefined : q.cultures,
		parentCultures: q.type === "culture" ? q.cultures : undefined,
		dates,
		extra,
		lists,
		importance: q.importance ? Number(q.importance) : undefined,
	};
}
