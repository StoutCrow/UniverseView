// Where every settings section lives: the tab, the page inside it, and the order of its sections. No Obsidian here, so it's testable.

export interface SettingsPage {
	id: string;
	label: string;
	/** Its sections by their (English) headings, in the order they show. */
	heads: string[];
}

/** The settings' pages. A heading no page names goes on the first. */
export const PAGES: SettingsPage[] = [
	{ id: "common", label: "General", heads: ["World setting", "General"] },
	{ id: "appearance", label: "Theme & colours", heads: ["Appearance", "Era themes"] },
	{ id: "surface", label: "Theme settings", heads: ["Selected theme", "Buttons, tabs and edges", "Icons and headings", "Fonts", "Roundness", "Surface and tactile", "Motion and density", "Sounds", "My themes"] },
	{ id: "views", label: "Views & panels", heads: ["Views", "Inspector", "Hover cards", "File explorer", "Icons"] },
	{ id: "notes", label: "Notes & families", heads: ["Recognising notes", "New notes", "Folder notes", "Writing and families", "Relationships"] },
	{ id: "time", label: "Time & calendars", heads: ["Calendars", "Timeline", "Changes over time"] },
	{ id: "maps", label: "Maps", heads: ["Maps", "Map look", "Kinds of place"] },
	{ id: "realms", label: "Realms & tiers", heads: ["Realms and tiers", "Territory styles", "Coats of arms and flags"] },
	{ id: "tools", label: "Map tools", heads: ["Drawing and snapping", "Fill", "Shaping borders"] },
	{ id: "about", label: "About", heads: ["About"] },
];

/** The dashboard's settings tabs and the pages each one shows, one under the other. */
export const SETTINGS_GROUPS: { id: string; pages: string[] }[] = [
	{ id: "common", pages: ["common"] },
	{ id: "look", pages: ["appearance", "surface", "views"] },
	{ id: "notes", pages: ["notes"] },
	{ id: "time", pages: ["time"] },
	{ id: "maps", pages: ["maps", "realms", "tools"] },
	{ id: "about", pages: ["about"] },
];

/** Sections open until folded; the others are folded until opened. */
const OPEN_AT_FIRST = ["World setting", "General", "Appearance", "Recognising notes", "Calendars", "Timeline", "Changes over time", "Maps", "About"];

export const opensAtFirst = (heading: string) => OPEN_AT_FIRST.includes(heading);

/** The page a section is on. */
export const pageOf = (heading: string): SettingsPage => PAGES.find((p) => p.heads.includes(heading)) ?? PAGES[0];

/** A page's sections among the headings there are, in order; the first page also takes any no page names. */
export function sectionsOf(page: SettingsPage, headings: string[]): string[] {
	const own = page.heads.filter((h) => headings.includes(h));
	return page === PAGES[0] ? [...own, ...headings.filter((h) => !PAGES.some((p) => p.heads.includes(h)))] : own;
}

/** Where a link into the settings leads: a page id ("maps") or a section's heading ("File explorer"). */
export function settingsTarget(to: string): { group: string; heading: string } {
	const page = PAGES.find((p) => p.id === to) ?? pageOf(to);
	const group = SETTINGS_GROUPS.find((g) => g.pages.includes(page.id)) ?? SETTINGS_GROUPS[0];
	return { group: group.id, heading: page.heads.includes(to) ? to : page.heads[0] };
}

/** A setting a world note can answer for itself, in place of the vault's. */
export type WorldOwn = "setting" | "words" | "tiers" | "look" | "tabs" | "calendar" | "today" | "succession" | "person" | "culture";

interface WorldLike {
	calendar?: string;
	today?: string;
	succession?: string;
	presets: { person?: string; culture?: string };
	prefs: { setting?: string; wordOverrides?: unknown; tierNames?: unknown; mapLook?: string; tabsOff?: string[] };
}

const OWN: Record<WorldOwn, (w: WorldLike) => unknown> = {
	setting: (w) => w.prefs.setting,
	words: (w) => w.prefs.wordOverrides,
	tiers: (w) => w.prefs.tierNames,
	look: (w) => w.prefs.mapLook,
	tabs: (w) => w.prefs.tabsOff,
	calendar: (w) => w.calendar,
	today: (w) => w.today,
	succession: (w) => w.succession,
	person: (w) => w.presets.person,
	culture: (w) => w.presets.culture,
};

/** How many worlds have their own value for a setting, so the vault's doesn't reach them. */
export const worldsWithOwn = (worlds: Iterable<WorldLike>, key: WorldOwn): number => [...worlds].filter((w) => OWN[key](w) !== undefined).length;
