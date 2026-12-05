import type { ChronDate } from "../types";
import { changeSentence, type Change } from "./changes";
import type { CapitalTerm } from "./capitals";
import type { Term } from "./leadership";

/**
 * The timeline of a land or realm: capital moves, rulers and changes (`changes.ts`) in date order, each pointing at the note it
 * came from. Undated things are left out (they have no place in an order). Pure: the caller gives the words.
 */
export interface TimelineItem {
	day: number;
	kind: "capital" | "ruler" | "change";
	/** The note to open. */
	key: string;
	name: string;
	/** What happened, in the pack's words. */
	text: string;
}
export interface TimelineWords {
	/** The word for a capital ("Capital", "Seat"). */
	capital: string;
	/** A ruler's title for this term, when known. */
	title: (t: Term) => string | undefined;
	name: (key: string) => string;
}

const ORDER = { capital: 0, ruler: 1, change: 2 };

export function timelineOf(i: { capitals: CapitalTerm[]; chain: Term[]; changes: Change[]; fallback: string; self: string }, w: TimelineWords): TimelineItem[] {
	const out: TimelineItem[] = [];
	const day = (d?: ChronDate) => d?.start;
	for (const c of i.capitals) {
		const d = day(c.from);
		if (d !== undefined) out.push({ day: d, kind: "capital", key: c.place.key, name: c.place.name, text: c.moved ? `Moved ${w.capital.toLowerCase()} to ${c.place.name}` : `${w.capital}: ${c.place.name}` });
	}
	for (const t of i.chain) {
		const d = day(t.from);
		if (t.kind === "led" && t.ref && d !== undefined) out.push({ day: d, kind: "ruler", key: t.ref.key, name: t.ref.name, text: w.title(t) ?? i.fallback });
	}
	for (const c of i.changes) {
		if (c.day === undefined) continue;
		const key = c.event ?? c.others[0] ?? i.self;
		out.push({ day: c.day, kind: "change", key, name: w.name(key), text: changeSentence(c, w.name) });
	}
	return out.map((x, n) => ({ x, n })).sort((a, b) => a.x.day - b.x.day || ORDER[a.x.kind] - ORDER[b.x.kind] || a.n - b.n).map((v) => v.x);
}
