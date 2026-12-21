/**
 * One toolbar layout for every view: fixed slots, left to right, so the same control sits in the same spot
 * in every view. Pure (no Obsidian), so the order and the keys are tested in node.
 */

export type Slot = "mode" | "subject" | "time" | "tools" | "options" | "history" | "zoom" | "create" | "more";

/** Left to right; a spacer sits between `time` and `tools`. */
export const SLOT_ORDER: Slot[] = ["mode", "subject", "time", "tools", "options", "history", "zoom", "create", "more"];

export type SlotAction = "create" | "search" | "tools" | "options" | "fit";

const KEYS: Record<string, SlotAction> = { n: "create", "/": "search", t: "tools", o: "options", f: "fit" };

/** The toolbar action a key starts: never while typing, while a modal is open, or with a modifier held. */
export function slotKey(key: string, mods: { ctrl: boolean; shift: boolean; alt: boolean; meta: boolean }, typing: boolean, modalOpen: boolean): SlotAction | undefined {
	if (typing || modalOpen || mods.ctrl || mods.shift || mods.alt || mods.meta) return undefined;
	return KEYS[key.toLowerCase()];
}

/** One entry in a view's Tools menu: an action id, run through the plugin's actions. */
export interface ToolItem {
	id: string;
	name: string;
	icon: string;
	group: string;
}

let provider: ((viewType: string) => ToolItem[]) | undefined;

/** Set once by the plugin: which tools each view lists. */
export function setToolsProvider(fn: (viewType: string) => ToolItem[]): void {
	provider = fn;
}

/** A view's tools, the ones that fit it first; empty until a provider is set. */
export function toolsForView(viewType: string): ToolItem[] {
	return provider?.(viewType) ?? [];
}

/** The same group order in every view's Tools menu; a group not named here comes after, in the order it first appears. */
export const TOOL_GROUP_ORDER = ["make", "design", "ask", "check", "tidy", "share"];

/** Tools in groups in that fixed order, each headed by its capitalised name. */
export function groupTools(items: ToolItem[]): [string, ToolItem[]][] {
	const groups = new Map<string, ToolItem[]>();
	for (const t of items) {
		const list = groups.get(t.group);
		if (list) list.push(t);
		else groups.set(t.group, [t]);
	}
	const rank = (g: string) => (TOOL_GROUP_ORDER.includes(g) ? TOOL_GROUP_ORDER.indexOf(g) : TOOL_GROUP_ORDER.length);
	return [...groups].sort((a, b) => rank(a[0]) - rank(b[0])).map(([g, list]) => [g.charAt(0).toUpperCase() + g.slice(1), list]);
}
