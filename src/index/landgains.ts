/**
 * A nation's lands changing hands (5.3): "1476: gained Kent (conquest)". Pure: moves, and a way to ask who the top
 * nation of a land was on a day. A move inside one nation (a duchy to another duchy of the same kingdom) is no
 * change for that nation; a move out of it is a loss, a move into it a gain.
 */

/** One land named in an event's `transfers:`. */
export interface LandMove { day: number; land: string; event: string; reason?: string }

export interface NationChange {
	day: number;
	kind: "gained" | "lost";
	/** The land that moved. */
	land: string;
	/** The nation on the other side: where it came from (gained) or went (lost); undefined when no one. */
	other?: string;
	event: string;
	reason?: string;
}

/** Which nation tops a land: given a day, a lookup for every land (built once per day asked). */
export type TopAt = (day: number) => (land: string) => string | undefined;

/** Every nation's changes, earliest first. The lookup for a day is asked for once however many lands move that day. */
export function nationChanges(moves: LandMove[], topAt: TopAt): Map<string, NationChange[]> {
	const memo = new Map<number, (land: string) => string | undefined>();
	const lookup = (day: number) => {
		let f = memo.get(day);
		if (!f) memo.set(day, (f = topAt(day)));
		return f;
	};
	const out = new Map<string, NationChange[]>();
	const add = (nation: string, c: NationChange) => out.set(nation, [...(out.get(nation) ?? []), c]);
	// One land named twice on one day (two events, or twice in one) is one change.
	const seen = new Set<string>();
	for (const m of [...moves].sort((a, b) => a.day - b.day)) {
		const once = `${m.land}|${m.day}`;
		if (seen.has(once)) continue;
		seen.add(once);
		const before = lookup(m.day - 1)(m.land);
		const after = lookup(m.day)(m.land);
		if (before === after) continue;
		if (after) add(after, { day: m.day, kind: "gained", land: m.land, other: before, event: m.event, reason: m.reason });
		if (before) add(before, { day: m.day, kind: "lost", land: m.land, other: after, event: m.event, reason: m.reason });
	}
	return out;
}

/** "gained Kent (conquest)", "lost Kent to England". Names come from `nameOf`. */
export function describeChange(c: NationChange, nameOf: (key: string) => string): string {
	const land = nameOf(c.land);
	const why = c.reason ? ` (${c.reason})` : "";
	if (c.kind === "gained") return `gained ${land}${c.other ? ` from ${nameOf(c.other)}` : ""}${why}`;
	return `lost ${land}${c.other ? ` to ${nameOf(c.other)}` : ""}${why}`;
}
