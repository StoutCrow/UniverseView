/**
 * Map modes, the pure part: the legend of a mode (one row per colour, with its count), click-to-isolate on that legend,
 * and the "why is this land held like this at this date" line for the tooltip. No Obsidian; keys and universal days only.
 * The words of a mode come from the active setting pack through the caller (`paintModes()`), never from here.
 */
import { changeSentence, type Change } from "./changes";

export interface LegendRow { id: string; label: string; color: string; count: number }

/** The legend rows of a mode: biggest group first, then by name; the "none of these" group (id "") always last. */
export function legendRows(groups: Map<string, { label: string; color: string; lands: { size: number } }>): LegendRow[] {
	return [...groups].map(([id, g]) => ({ id, label: g.label, color: g.color, count: g.lands.size }))
		.sort((a, b) => (a.id === "" ? 1 : b.id === "" ? -1 : b.count - a.count || a.label.localeCompare(b.label)));
}

/** A click on a legend swatch: isolate that group, or clear the isolation when it is already the isolated one. */
export function isolate(current: string | undefined, id: string): string | undefined {
	return current === id ? undefined : id;
}

/** Whether a land (with these group ids) fades out while a group is isolated. Lands of no group carry the id "". */
export function isDimmed(isolated: string | undefined, ids: string[]): boolean {
	return isolated !== undefined && !(ids.length ? ids : [""]).includes(isolated);
}

/** The last change to a group on or before `at` (any date when `at` is unset); undated changes are skipped. */
export function lastChange(changes: Change[] | undefined, at: number | undefined): Change | undefined {
	let best: Change | undefined;
	for (const c of changes ?? []) if (c.day !== undefined && (at === undefined || c.day <= at) && (!best || c.day >= best.day!)) best = c;
	return best;
}

/** "Conquered by X, 1066" and the key of the event it was read from (for a link), or nothing when no change is known. */
export function whyHeld(changes: Change[] | undefined, at: number | undefined, name: (key: string) => string, dateText: (day: number, event?: string) => string): { text: string; event?: string } | undefined {
	const c = lastChange(changes, at);
	if (!c) return undefined;
	const when = dateText(c.day!, c.event);
	return { text: [changeSentence(c, name), when].filter(Boolean).join(", "), event: c.event };
}

/** One entry for each name (ignoring case), the first kept: the Paint list names a realm once, not once for its place note and again for its society note. */
export function oneEach<T>(items: T[], nameOf: (item: T) => string): T[] {
	const seen = new Set<string>();
	return items.filter((x) => {
		const k = nameOf(x).trim().toLowerCase();
		if (seen.has(k)) return false;
		seen.add(k);
		return true;
	});
}
