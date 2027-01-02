/**
 * Every tool, listed under the type it is about: one list feeds each dashboard tab's Tools page and the Tools
 * menu in each view, so the two never disagree. Entries name action ids only (see `registerCommands` in main.ts).
 * Pure: no Obsidian import, so the node tests can read it.
 */

export type ToolGroup = "make" | "design" | "ask" | "check" | "tidy" | "share";

export interface ToolEntry {
	id: string;
	name: string;
	icon: string;
	group: ToolGroup;
	/** Shown only while this module is on ("heraldry": while coats of arms or flags are on). */
	module?: string;
	/** Views where it comes first in the Tools menu. */
	views?: string[];
}

export const GROUP_LABELS: Record<ToolGroup, string> = { make: "Make", design: "Design", ask: "Ask", check: "Check", tidy: "Tidy", share: "Share" };

const FAMILY = "chronicle-family";
const MAP = "chronicle-map";

export const TYPE_TOOLS: Record<"home" | "people" | "groups" | "places" | "time" | "library", ToolEntry[]> = {
	home: [
		{ id: "new-note", name: "New note", icon: "file-plus", group: "make" },
		{ id: "quick-add", name: "New note, or several from lines", icon: "zap", group: "make" },
		{ id: "world-settings", name: "World settings", icon: "globe", group: "make" },
		{ id: "history-reader", name: "History reader (chronicle)", icon: "scroll-text", group: "ask" },
		{ id: "completeness", name: "How complete is the world?", icon: "gauge", group: "check" },
	],
	people: [
		{ id: "new-person", name: "New person", icon: "user-plus", group: "make" },
		{ id: "add-relatives", name: "Add relatives", icon: "users-round", group: "make", views: [FAMILY] },
		{ id: "suggest-relationships", name: "Suggest relationships", icon: "link", group: "make" },
		{ id: "name-ideas", name: "Name ideas", icon: "pencil", group: "make" },
		{ id: "how-related", name: "How are two people related?", icon: "users", group: "ask", views: [FAMILY] },
		{ id: "who-knows", name: "Who knows what", icon: "eye", group: "ask" },
		{ id: "find-duplicates", name: "Find duplicates", icon: "copy", group: "check" },
	],
	groups: [
		{ id: "new-culture", name: "New society", icon: "crown", group: "make" },
		{ id: "open-heraldry", name: "Coats of arms and flags", icon: "shield", group: "design", module: "heraldry" },
		{ id: "heraldry-finish", name: "Heraldry finish (light and outline)", icon: "sun", group: "design", module: "heraldry" },
		{ id: "succession", name: "Line of succession", icon: "crown", group: "ask" },
		{ id: "export-emblems", name: "Export all arms and flags", icon: "download", group: "share", module: "heraldry" },
	],
	places: [
		{ id: "new-place", name: "New place", icon: "map-pin-plus", group: "make" },
		{ id: "new-map", name: "New map", icon: "map", group: "make" },
		{ id: "import-map-data", name: "Import map / Wikidata", icon: "map", group: "make" },
		{ id: "land-palette", name: "Land palette", icon: "palette", group: "design", module: MAP, views: [MAP] },
		{ id: "check-borders", name: "Check borders", icon: "shield-check", group: "check", module: MAP, views: [MAP] },
	],
	time: [
		{ id: "new-event", name: "New event", icon: "calendar-plus", group: "make" },
		{ id: "story-ideas", name: "Story ideas", icon: "lightbulb", group: "make" },
		{ id: "why-happened", name: "Why did this happen?", icon: "git-compare", group: "ask" },
		{ id: "convert-date", name: "Convert a date", icon: "arrow-left-right", group: "ask" },
		{ id: "check-continuity", name: "Story continuity", icon: "book-open-check", group: "check" },
		{ id: "continuity-report", name: "Continuity report", icon: "shield-alert", group: "check" },
	],
	library: [
		{ id: "check-data", name: "Check data", icon: "shield-check", group: "check" },
		{ id: "loose-ends", name: "Loose ends", icon: "unlink", group: "check" },
		{ id: "report-skipped-notes", name: "Skipped notes", icon: "file-x", group: "check" },
		{ id: "contradictions", name: "Text that disagrees", icon: "file-warning", group: "check" },
		{ id: "smart-reader", name: "Smart reader", icon: "scan-text", group: "check" },
		{ id: "tidy-tags", name: "Tidy tags and kinds", icon: "tags", group: "tidy" },
		{ id: "detect-types", name: "Detect types", icon: "wand-2", group: "tidy" },
		{ id: "tidy-into-folder-notes", name: "Move into folder notes", icon: "folder-tree", group: "tidy" },
		{ id: "undo-history", name: "Undo history", icon: "history", group: "tidy" },
		{ id: "rebuild-index", name: "Rebuild index", icon: "refresh-cw", group: "tidy" },
		{ id: "toggle-animations", name: "Animations on or off", icon: "sparkles", group: "share" },
		{ id: "preview-players", name: "Preview as players", icon: "eye", group: "share" },
		{ id: "player-export", name: "Export a player-safe copy", icon: "users", group: "share" },
		{ id: "website", name: "Export a website", icon: "globe", group: "share" },
		{ id: "world-book", name: "Export a world book", icon: "book", group: "share" },
		{ id: "export-gedcom", name: "Export GEDCOM", icon: "file-output", group: "share" },
		{ id: "import-gedcom", name: "Import GEDCOM", icon: "file-input", group: "share" },
	],
};

/** Every id in the old Tools tab's five lists (Write, Ask, Check, Tidy, Share), so none is lost. */
export const OLD_TOOL_IDS: string[] = [
	"new-note", "quick-add", "story-ideas", "name-ideas", "suggest-relationships", "world-settings",
	"how-related", "succession", "who-knows", "why-happened", "convert-date",
	"check-data", "completeness", "loose-ends", "find-duplicates", "smart-reader", "contradictions", "check-continuity", "report-skipped-notes",
	"detect-types", "normalise-tags", "tag-scheme", "standardise-land-tags", "tidy-kinds-tags", "tidy-into-folder-notes", "undo-history", "rebuild-index",
	"website", "world-book", "export-gedcom", "import-gedcom",
];

/** The six areas, as the Tools menu in a view lists the ones it isn't about. */
export const AREAS: [keyof typeof TYPE_TOOLS, string, string][] = [["home", "Home", "layout-grid"], ["people", "People", "users"], ["groups", "Societies", "crown"], ["places", "Places", "map"], ["time", "Time", "calendar-range"], ["library", "Library", "folder-tree"]];

/** Every tool whose module is on, once each, in area order, with the name of its area: the one Tools tab. */
export function allTools(isOn: (module: string) => boolean): { tool: ToolEntry; area: string }[] {
	const seen = new Set<string>();
	return AREAS.flatMap(([section, area]) => toolsFor(section, isOn).map((tool) => ({ tool, area }))).filter(({ tool }) => !seen.has(tool.id) && !!seen.add(tool.id));
}

/** A type's tools whose module is on; those made for `viewType` first, the rest in list order. */
export function toolsFor(section: string, isOn: (module: string) => boolean, viewType?: string): ToolEntry[] {
	// Heraldry is always listed: opening it switches its optional modules on.
	const on = (m: string) => (m === "heraldry" ? true : isOn(m));
	const list = (TYPE_TOOLS[section as keyof typeof TYPE_TOOLS] ?? []).filter((t) => !t.module || on(t.module));
	if (!viewType) return list;
	return [...list.filter((t) => t.views?.includes(viewType)), ...list.filter((t) => !t.views?.includes(viewType))];
}

/** Big tabs in their saved order: ids no longer there (the old Tools tab) dropped, new ones added at the end. */
export function orderSections(order: string[] | undefined, ids: string[]): string[] {
	const saved = (order ?? []).filter((id, i, all) => ids.includes(id) && all.indexOf(id) === i);
	return [...saved, ...ids.filter((id) => !saved.includes(id))];
}
