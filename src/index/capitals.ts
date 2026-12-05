import type { ChronDate, Ref } from "../types";

/**
 * A realm's capital over time (5.2, "Histories"). Worked out from what the notes already say: its `seat:` places, events that
 * moved the seat, events that put a land in its hands, and, when nothing else is dated, where each ruler lived while ruling.
 * Pure: no Obsidian, so it is testable. Nothing is written to a note.
 */
export interface SeatIn {
	place: Ref;
	from?: ChronDate;
	to?: ChronDate;
}
export interface CapitalIn {
	/** The realm's own seat places, in the order written (dated when the note dates them). */
	seats: SeatIn[];
	/** Where each ruler lived while ruling. */
	holderSeats: SeatIn[];
	/** Events that moved the seat: when, which event, and where to. */
	moves: { date: ChronDate; event: Ref; to: Ref }[];
	/** Events in which the realm gained or lost a land (`gained`: it came to the realm). */
	transfers: { date: ChronDate; event: Ref; land: Ref; gained: boolean }[];
}
export interface CapitalTerm {
	place: Ref;
	from?: ChronDate;
	to?: ChronDate;
	/** What the date was read from. */
	why: "written" | "event" | "transfer" | "ruler";
	event?: Ref;
	/** True for every capital after the first: the court moved here. */
	moved: boolean;
	/** True when the story clock's day falls in it. */
	now?: boolean;
}

const NEG = Number.NEGATIVE_INFINITY;

/**
 * The dated list of capitals, oldest first. A dated move, or a dated seat, is an arrival. An undated seat is the first
 * capital (unless a dated move names it as a destination); only the first undated seat counts. Ruler homes are used only when
 * nothing else says anything.
 */
export function capitalHistory(i: CapitalIn, at?: number): CapitalTerm[] {
	type Arrival = Omit<CapitalTerm, "moved" | "now">;
	const arrivals: Arrival[] = i.moves.map((m) => ({ place: m.to, from: m.date, why: "event", event: m.event }));
	const named = new Set(arrivals.map((a) => a.place.key));
	for (const s of i.seats) if (s.from) arrivals.push({ place: s.place, from: s.from, to: s.to, why: "written" });
	const first = i.seats.find((s) => !s.from && !named.has(s.place.key));
	if (first) {
		const got = i.transfers.find((t) => t.gained && t.land.key === first.place.key);
		arrivals.push(got ? { place: first.place, from: got.date, to: first.to, why: "transfer", event: got.event } : { place: first.place, to: first.to, why: "written" });
	}
	if (!arrivals.length) for (const h of i.holderSeats) arrivals.push({ place: h.place, from: h.from, to: h.to, why: "ruler" });

	const sorted = arrivals.map((a, n) => ({ a, n })).sort((x, y) => (x.a.from?.start ?? NEG) - (y.a.from?.start ?? NEG) || x.n - y.n).map((x) => x.a);
	const list: Arrival[] = [];
	for (const a of sorted) {
		const last = list[list.length - 1];
		if (last && last.place.key === a.place.key) last.to = a.to ?? last.to;
		else list.push({ ...a });
	}
	return list.map((a, n) => {
		const next = list[n + 1];
		const to = a.to ?? next?.from;
		const end = a.to ? a.to.end : next?.from ? next.from.start - 1 : Infinity;
		const now = at !== undefined && (a.from?.start ?? NEG) <= at && at <= end;
		return { ...a, to, moved: n > 0, now };
	});
}
