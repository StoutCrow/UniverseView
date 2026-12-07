/**
 * The days on which anything in a world changes: something starts (a life, a border, a holder, a
 * name, an occupation…) or stops. Between two of them every view of the world looks the same, so
 * moving the time slider within one stretch needn't redraw anything.
 */

/** Every `{ start, end }` date found in the items (dates nest in borders, holders, names, links…): its first day and the day after its last. */
export function timeBoundaries(items: unknown[]): number[] {
	const out = new Set<number>();
	const seen = new WeakSet<object>();
	const walk = (v: unknown, depth: number) => {
		if (!v || typeof v !== "object" || depth > 6 || seen.has(v)) return;
		seen.add(v);
		if (Array.isArray(v)) {
			for (const x of v) walk(x, depth + 1);
			return;
		}
		const o = v as Record<string, unknown>;
		if (typeof o.start === "number" && typeof o.end === "number") {
			out.add(o.start);
			out.add(o.end + 1);
		}
		// A change on one day (a renaming, a transfer).
		if (typeof o.day === "number") out.add(o.day);
		for (const [k, x] of Object.entries(o)) {
			// The note's file (its folder, the vault…) and its raw properties hold no dates of their own.
			if (k === "file" || k === "props" || k === "parent" || k === "vault") continue;
			if (x && typeof x === "object") walk(x, depth + 1);
		}
	};
	for (const item of items) walk(item, 0);
	return [...out].sort((a, b) => a - b);
}

/** What `mapChangeDays` reads of a note. */
export interface MapDated {
	type: string;
	territories: unknown[];
	cultures?: unknown[];
	start?: { start: number };
	transfers?: unknown[];
}

/**
 * The days on which the map's lands can look different (spec 5.2 §4.3): any date on a place, a
 * group or a note with borders (borders, holders, names, ties, its own life), the dates of
 * people's houses, cultures and faiths (a land can wear its ruler's), and the day of every
 * transfer. Other events, and people's own lives, don't change the lands, so a step of the time
 * slider across them redraws everything but the territories and the ranking.
 */
export function mapChangeDays(items: MapDated[]): number[] {
	const lands: unknown[] = [];
	const extra = new Set<number>();
	for (const e of items) {
		if (e.type === "place" || e.type === "culture" || e.territories.length) lands.push(e);
		else if (e.type === "person") lands.push(e.cultures ?? []);
		if (e.transfers?.length && e.start) extra.add(e.start.start);
	}
	const out = new Set([...timeBoundaries(lands), ...extra]);
	return [...out].sort((a, b) => a - b);
}

/** Which stretch a day falls in (-1 for all time): two days in one stretch show the same world. */
export function timeStep(bounds: number[], at: number | undefined): number {
	if (at === undefined) return -1;
	let lo = 0;
	let hi = bounds.length;
	while (lo < hi) {
		const mid = (lo + hi) >> 1;
		if (bounds[mid] <= at) lo = mid + 1;
		else hi = mid;
	}
	return lo;
}

/** The change after (`dir` 1) or before (-1) a day, in sorted days; with no day, the first or the last. */
export function nextChange(days: number[], at: number | undefined, dir: 1 | -1): number | undefined {
	if (at === undefined) return dir > 0 ? days[0] : days[days.length - 1];
	return dir > 0 ? days[timeStep(days, at)] : days[timeStep(days, at - 1) - 1];
}
