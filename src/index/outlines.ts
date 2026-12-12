/**
 * Outlines over time (time design, step 2): with the story clock set, an edit of a land's outline is written
 * from that day. An outline that began earlier is forked (it ends there, a copy starts there and takes the edit);
 * a delete ends it. Pure: rows and days only, no Obsidian.
 */

/** The date edits are written from: the day, the words it is written in, and the day before in words. */
export interface Pen { day: number; text: string; before?: string }

/** What an edit of one dated area does. */
export type PenStep = "edit" | "fork" | "delete" | "end";

/**
 * With no pen, or on an outline that starts on the pen's own day, the edit changes it in place (or deletes it).
 * An outline that began before keeps its past: it is forked (or ended).
 */
export function penStep(area: { fromDay?: number; fromText?: string }, pen: Pen | undefined, deleting: boolean): PenStep {
	const same = !pen || area.fromDay === pen.day || (area.fromText !== undefined && area.fromText.trim() === pen.text.trim());
	if (deleting) return same ? "delete" : "end";
	return same ? "edit" : "fork";
}

/**
 * Applies a step to a written list of areas: returns the new list and the row the edit goes into (-1 when none).
 * A fork ends the old row at the pen's text and adds a copy from it, which keeps the old row's end.
 */
export function applyPen<T extends Record<string, unknown>>(list: T[], at: number, step: PenStep, text: string): { list: T[]; at: number } {
	const out = [...list];
	if (at < 0 || at >= out.length) return { list: out, at: -1 };
	if (step === "delete") {
		out.splice(at, 1);
		return { list: out, at: -1 };
	}
	if (step === "end") {
		out[at] = { ...out[at], to: text };
		return { list: out, at: -1 };
	}
	if (step === "fork") {
		const copy = { ...out[at], from: text } as T;
		out[at] = { ...out[at], to: text };
		out.push(copy);
		return { list: out, at: out.length - 1 };
	}
	return { list: out, at };
}

interface DatedArea {
	map: string;
	from?: { start: number; end: number };
	to?: { start: number; end: number };
	fromText?: string;
	toText?: string;
}

/**
 * Handovers: an outline whose end is written as another outline's start (same map, same words) stops the day
 * before that one begins, so "to: 1803" and "from: 1803" never draw both during 1803. Changes the areas in place.
 */
export function settleHandovers<T extends DatedArea>(areas: T[]): T[] {
	for (const t of areas) {
		if (!t.to || !t.toText) continue;
		const next = areas.find((s) => s !== t && s.map === t.map && s.from && s.fromText?.trim() === t.toText!.trim());
		if (!next?.from || next.from.start > t.to.end) continue;
		const end = next.from.start - 1;
		t.to = { ...t.to, start: Math.min(t.to.start, end), end };
	}
	return areas;
}

/**
 * The area a tool should work on after the map changed: the picked one while it still shows, else the land's
 * last one that does (a dated edit ends the old outline and adds the new one last), else none.
 */
export function liveArea(areas: { n: number; shown: boolean }[], n: number): number | undefined {
	if (areas.some((a) => a.n === n && a.shown)) return n;
	return areas.filter((a) => a.shown).pop()?.n;
}

/**
 * Where an area stands on a day. "before": not drawn yet. "live": drawn. "ended": its `to:` is past (hidden after,
 * still in history). An area with no dates is always live. Ended is not deleted: a deleted area has no row at all.
 */
export type AreaState = "before" | "live" | "ended";
export function areaState(t: { from?: { start: number }; to?: { end: number } }, day: number | undefined): AreaState {
	if (day === undefined) return "live";
	if (t.from && t.from.start > day) return "before";
	if (t.to && t.to.end < day) return "ended";
	return "live";
}

/** The words for one area's dates in the area list: "always", "from 1400", "until 1500", "1400 – 1500". */
export function areaSpanWords(fromText?: string, toText?: string): string {
	if (fromText && toText) return `${fromText} – ${toText}`;
	if (fromText) return `from ${fromText}`;
	if (toText) return `until ${toText}`;
	return "always";
}

/**
 * Whether an area is ended by day: it has an end, and nothing of the same land and map replaces it (a changed
 * outline starts the day an old one stops, so that is a change, not an end).
 */
export function endedNotReplaced(areas: { from?: { start: number }; to?: { end: number } }[], i: number): boolean {
	const t = areas[i];
	if (!t.to) return false;
	return !areas.some((s, j) => j !== i && s.from && s.from.start <= t.to!.end + 1 && (!s.to || s.to.end > t.to!.end));
}

/**
 * New borders from `from` on, or only until `until`: the area ends at `from`, `next` holds the new shape, and with
 * `until` the old shape comes back then (`back`), unless the area had already ended by that time.
 */
export function changedBorders<T extends Record<string, unknown>>(area: T, from: string, until?: string, ranPast = true): { kept: T; next: T; back?: T } {
	const kept = { ...area, to: from };
	const next = { ...area, from };
	if (!until) return { kept, next };
	return { kept, next: { ...next, to: until }, back: ranPast ? { ...area, from: until } : undefined };
}

/** Whether a dated area is drawn on a day (no day: always). */
export function areaAt(t: { from?: { start: number }; to?: { end: number } }, day: number | undefined): boolean {
	if (day === undefined) return true;
	return !(t.from && t.from.start > day) && !(t.to && t.to.end < day);
}
