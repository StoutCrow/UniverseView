/**
 * The picked land's lanes under the map (time design, step 5): what it belonged to, its outlines and its
 * occupations, as bars along time. Pure: names and days only, no Obsidian.
 */
import { ROW_FORMATS } from "./periods";

/** One bar: a name over a stretch of days (an open side runs off that edge). */
export interface Bar { label: string; from?: number; to?: number; /** The note that says so (an event). */ source?: string }

/**
 * What a land belonged to, from who held it before any change and each change of hands after (oldest first).
 * Each bar runs until the next change. No holder reads as `none`.
 */
export function belongsBars(initial: string | undefined, changes: { day: number; to?: string; event: string }[], none = "None"): Bar[] {
	const list = [...changes].sort((a, b) => a.day - b.day);
	const out: Bar[] = [];
	if (initial || !list.length) out.push({ label: initial ?? none, to: list[0] ? list[0].day - 1 : undefined });
	list.forEach((c, i) => out.push({ label: c.to ?? none, from: c.day, to: list[i + 1] ? list[i + 1].day - 1 : undefined, source: c.event }));
	// Two changes on one day: only the last stands.
	return out.filter((b) => b.from === undefined || b.to === undefined || b.to >= b.from);
}

/** An event's `occupied:` with one land's start or end moved; undefined when the row isn't there. */
export function setOccupiedEnd(existing: unknown, land: string, end: "from" | "to", text: string): unknown {
	const fmt = ROW_FORMATS.occupied;
	const rows = fmt.read(existing);
	const i = rows.findIndex((r) => r.land.toLowerCase() === land.toLowerCase());
	if (i < 0) return undefined;
	rows[i] = { ...rows[i], [end]: text };
	return fmt.write(rows);
}
