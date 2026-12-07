/**
 * Wars on the time strip and making peace (time design, step 4): the days a war changes the map, and what a peace
 * writes for each land still occupied: kept (it changes hands) or given back (the occupation just ends).
 * Pure: names and days only, no Obsidian.
 */
import type { ChangeRow } from "./borderchange";

/** The days to tick for a war: each battle, and each occupation's first day and the day after its last. */
export function warTicks(battles: { start?: { start: number } }[], occupations: { firstDay?: number; lastDay?: number }[]): number[] {
	const out = new Set<number>();
	for (const b of battles) if (b.start) out.add(b.start.start);
	for (const o of occupations) {
		if (o.firstDay !== undefined) out.add(o.firstDay);
		if (o.lastDay !== undefined) out.add(o.lastDay + 1);
	}
	return [...out].sort((a, b) => a - b);
}

/** One land still occupied on the day of the peace, by note names. `holder` is who held it of record. */
export interface Running { land: string; by: string; event: string; holder?: string }
export type PeaceChoice = "keep" | "give";

/** The occupier keeps what it holds when it won; otherwise the land goes back. */
export function peaceDefault(o: Running, winners: string[]): PeaceChoice {
	return winners.some((w) => w.toLowerCase() === o.by.toLowerCase()) ? "keep" : "give";
}

export interface PeacePlan {
	/** Lands that change hands, for the peace's `transfers:`. */
	rows: ChangeRow[];
	/** Occupations to end, by the note that records them: the lands. */
	ends: Map<string, string[]>;
}

/** What the peace writes: every running occupation ends; the kept ones also change hands to their occupier. */
export function peacePlan(running: Running[], choice: (o: Running) => PeaceChoice): PeacePlan {
	const rows: ChangeRow[] = [];
	const ends = new Map<string, string[]>();
	const seen = new Set<string>();
	for (const o of running) {
		ends.set(o.event, [...new Set([...(ends.get(o.event) ?? []), o.land])]);
		const k = o.land.toLowerCase();
		if (choice(o) !== "keep" || seen.has(k) || o.holder?.toLowerCase() === o.by.toLowerCase()) continue;
		seen.add(k);
		rows.push({ land: o.land, ...(o.holder ? { from: o.holder } : {}), to: o.by });
	}
	return { rows, ends };
}
