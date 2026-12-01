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

/** Tools in groups, in the order each group first appears, each headed by its capitalised name. */
export function groupTools(items: ToolItem[]): [string, ToolItem[]][] {
	const groups = new Map<string, ToolItem[]>();
	for (const t of items) {
		const list = groups.get(t.group);
		if (list) list.push(t);
		else groups.set(t.group, [t]);
	}
	return [...groups].map(([g, list]) => [g.charAt(0).toUpperCase() + g.slice(1), list]);
}
