/**
 * A world's setting: medieval (the built-in words), modern or futuristic. It only changes words,
 * defaults and suggestions; every property name (`liege:`, `house:`, `kind: castle`) reads the same
 * in all three, so a vault can switch at any time. No Obsidian here, so it's testable.
 */

export type WorldSetting = "medieval" | "modern" | "futuristic" | "plain";

export interface SettingWords {
	/** The relationship labels for `liege:` and `vassals:`, plural and one. */
	liege: string;
	vassals: string;
	liegeOne: string;
	vassalOne: string;
	/** What a family group is called, one and many, and its icon. */
	/** What a ruled country is called, one and many (the Realm kind of group). */
	realm: string;
	realms: string;
	house: string;
	houses: string;
	houseIcon: string;
	/** Which tier-name preset (TIER_NAME_PRESETS) and map look preset (BUILT_IN_PRESETS) fit. */
	tiers: string;
	mapLook: string;
	/** The calendar preset (CALENDAR_PRESETS) a fresh vault of this setting starts on; empty keeps the real calendar. */
	calendar: string;
	/** Examples shown in the new-note form, by type. */
	hints: Record<"person" | "event" | "culture" | "map" | "object" | "creature", string>;
	/** The fortified places offered in the kind-of-place picker. */
	defences: string[];
	/** How two groups stand, in the pack's words (the Relations card). */
	standing: Record<"allied" | "war" | "rivals" | "peace", string>;
	/** The verb for how long a ruler led ("Reigned 22 years"). */
	reigned: string;
	/** The word for a capital; an event named with it counts as moving one (the fallback when moves-capital: is missing). */
	capital: string;
	/** Why land changed hands, in the pack's words (the Change borders window). */
	reasons: Record<"conquest" | "treaty" | "marriage" | "inheritance" | "secession" | "other", string>;
}

const REASONS = { conquest: "Conquest", treaty: "Treaty", marriage: "Marriage", inheritance: "Inheritance", secession: "Secession", other: "Other" };

const STANDING = { allied: "Allied", war: "At war", rivals: "Rivals", peace: "At peace" };

export const WORLD_SETTINGS: [WorldSetting, string, string][] = [
	["medieval", "Medieval", "Kingdoms, duchies and counties; houses; castles and forts; a liege and vassals."],
	["modern", "Modern", "Countries, states and cities; families; bases and airports; a superior and subordinates; a clean political map."],
	["futuristic", "Futuristic", "Sectors, systems, planets and colonies; families; stations and spaceports; a superior and subordinates; a star-chart map."],
	["plain", "Plain story", "Any genre: families, groups and places, no ranks or territories. The territory tabs stay hidden until you switch them on."],
];

/** The kinds of event and place the guided windows offer, in the setting's words ("other" is always added). */
const GUIDED_KINDS: Record<WorldSetting, { event: string[]; place: string[] }> = {
	medieval: { event: ["war", "treaty", "marriage", "coronation", "death", "founding"], place: ["city", "town", "village", "castle", "region"] },
	modern: { event: ["war", "treaty", "marriage", "inauguration", "death", "founding"], place: ["city", "town", "village", "base", "region"] },
	futuristic: { event: ["war", "accord", "marriage", "inauguration", "death", "founding"], place: ["planet", "moon", "station", "colony", "system"] },
	plain: { event: ["falling-out", "wedding", "move", "birth", "death", "founding"], place: ["town", "house", "school", "park", "region"] },
};

/** Event kinds for the guided windows: this setting's words, then "other". */
export function guidedEventKinds(s: string | undefined): string[] {
	return [...(GUIDED_KINDS[s as WorldSetting] ?? GUIDED_KINDS.medieval).event, "other"];
}

/** Place kinds for the guided windows: this setting's words, then "other". */
export function guidedPlaceKinds(s: string | undefined): string[] {
	return [...(GUIDED_KINDS[s as WorldSetting] ?? GUIDED_KINDS.medieval).place, "other"];
}

/** The words a setting's overrides may rename (Settings, World setting), with what each is. */
export const WORD_OVERRIDES: [Exclude<keyof SettingWords, "hints" | "defences" | "standing" | "reigned" | "reasons">, string][] = [
	["house", "A family, one"], ["houses", "A family, many"], ["houseIcon", "Family icon"],
	["capital", "A capital, one"], ["realm", "A ruled country, one"], ["realms", "A ruled country, many"],
	["liege", "Superior (label)"], ["vassals", "Subordinates (label)"], ["liegeOne", "A superior, one"], ["vassalOne", "A subordinate, one"],
];

let overridesNow: Record<string, string> = {};
/** Uses a vault's own words over the setting's, everywhere; none = the setting's own. */
export function setWordOverrides(custom: Record<string, string> | undefined) {
	overridesNow = custom ?? {};
}

const MEDIEVAL: SettingWords = {
	liege: "Liege", vassals: "Vassals", liegeOne: "liege", vassalOne: "vassal", realm: "Realm", realms: "Realms",
	house: "House", houses: "Houses", houseIcon: "castle", capital: "Capital",
	tiers: "medieval", mapLook: "standard", calendar: "",
	hints: { person: "Knight, merchant, deity…", event: "Battle, treaty, birth…", culture: "Realm, house, culture, faith, organisation…", map: "World, region, city plan…", object: "Sword, crown, relic, book…", creature: "Dragon, wolf, species…" },
	defences: ["castle", "fort"], standing: STANDING, reigned: "Reigned", reasons: REASONS,
};

const LATER = { realm: "Country", realms: "Countries", liege: "Superior", vassals: "Subordinates", liegeOne: "superior", vassalOne: "subordinate", house: "Family", houses: "Families", houseIcon: "users", capital: "Capital" };

const WORDS: Record<WorldSetting, SettingWords> = {
	medieval: MEDIEVAL,
	modern: {
		...LATER, tiers: "modern", mapLook: "clean-political", calendar: "",
		hints: { person: "Senator, engineer, spy…", event: "Election, treaty, crash…", culture: "Country, family, culture, religion, company…", map: "World, country, city plan…", object: "Vehicle, weapon, document, artwork…", creature: "Animal, breed, species…" },
		defences: ["base", "fort"], standing: STANDING, reigned: "Served", reasons: { ...REASONS, conquest: "Annexation", secession: "Independence" },
	},
	plain: {
		...LATER, realm: "Group", realms: "Groups", tiers: "neutral", mapLook: "clean-political", calendar: "",
		hints: { person: "Friend, rival, mentor…", event: "Wedding, move, meeting…", culture: "Family, group, culture, faith, club…", map: "World, town, house plan…", object: "Letter, car, heirloom, book…", creature: "Pet, animal, species…" },
		defences: ["fort"], standing: STANDING, reigned: "Served", reasons: { ...REASONS, conquest: "Taken", treaty: "Agreement", secession: "Split" },
	},
	futuristic: {
		...LATER, realm: "Polity", realms: "Polities", tiers: "galactic", mapLook: "star-chart", calendar: "star-calendar",
		hints: { person: "Captain, pilot, android…", event: "Landing, accord, uprising…", culture: "Federation, family, culture, faith, corporation…", map: "Galaxy, star system, station plan…", object: "Ship, device, relic, weapon…", creature: "Alien species, animal, android model…" },
		defences: ["base", "outpost"], standing: STANDING, reigned: "Served", reasons: { ...REASONS, treaty: "Accord", marriage: "Union", inheritance: "Succession" },
	},
};

let settingNow: string | undefined;
/** Remembers the vault's setting, so views can name themselves by it without the plugin at hand. */
export function setWorldSettingNow(s: string | undefined) {
	settingNow = s;
}
/** What the vault calls realms (Companies, Kingdoms…), or undefined while it is the plain "Realms". */
export function realmsWord(): string | undefined {
	const w = settingWords(settingNow).realms;
	return w.toLowerCase() === "realms" ? undefined : w;
}

/** The setting's own words, without the vault's overrides; anything unknown is medieval. */
export function builtInWords(s: string | undefined): SettingWords {
	return WORDS[s as WorldSetting] ?? MEDIEVAL;
}

/** The words for a setting with the vault's overrides on top; anything unknown is medieval. */
export function settingWords(s: string | undefined): SettingWords {
	const w = builtInWords(s);
	const own = Object.entries(overridesNow).filter(([k, v]) => k in w && typeof v === "string" && v.trim());
	return own.length ? { ...w, ...Object.fromEntries(own.map(([k, v]) => [k, v.trim()])) } : w;
}

/** Kinds of place that only a world past the middle ages has. */
export const FUTURE_KINDS = new Set(["planet", "moon", "star", "station", "spaceport", "colony", "habitat", "asteroid", "galaxy", "nebula", "system", "star system", "solar system", "starship", "ship"]);
export const MODERN_KINDS = new Set(["airport", "base", "factory", "office", "campus", "stadium", "suburb", "highway", "railway", "power plant", "skyscraper", "mall"]);

/**
 * The setting a vault's places point to, or undefined when they don't clearly point anywhere:
 * three or more space kinds make it futuristic, three or more modern ones modern.
 */
export function guessSetting(kinds: Iterable<string | undefined>): WorldSetting | undefined {
	let future = 0, modern = 0;
	for (const k of kinds) {
		const kind = (k ?? "").toLowerCase().replace(/[_-]+/g, " ").trim();
		if (FUTURE_KINDS.has(kind)) future++;
		else if (MODERN_KINDS.has(kind)) modern++;
	}
	if (future >= 3) return "futuristic";
	if (modern >= 3) return "modern";
	return undefined;
}
