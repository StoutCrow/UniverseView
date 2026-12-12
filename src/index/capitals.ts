import type { ChronDate, Entity, Ref } from "../types";
import { asNames } from "./lineage";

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
 * The groups whose `capital:` or `seat:` names this place, so the place knows whose capital it is. Read from the group's own
 * properties: nothing is added to its `places`, so capital history and what the realm lies under stay as they were. An
 * event's `capital:` is a move (`moves-capital`), not a capital, and is not counted. No property on a place names the realm
 * it is capital of, so this only reads the realm's side.
 */
export function capitalOf<T extends Pick<Entity, "type" | "props" | "capitals">>(place: Pick<Entity, "key" | "name">, groups: T[]): T[] {
	const isIt = (link: string) => {
		const n = link.split("#")[0].trim();
		return n === place.key || `${n}.md` === place.key || n.split("/").pop()!.toLowerCase() === place.name.toLowerCase();
	};
	// The index's read rows also catch dated forms ("[[London]] (1530 – )", or a row with from and to).
	return groups.filter((g) => g.type === "culture" && (g.capitals?.some((c) => c.ref.key === place.key) || [...asNames(g.props.capital), ...asNames(g.props.seat)].some(isIt)));
}

/** A group's `capital:` and `seat:` rows from its frontmatter, capital first, for `readTimedRefs`. Read on groups only: an event's are a move. */
export function capitalEntries(fm: Record<string, unknown>): { alias: string; value: unknown }[] {
	return ["capital", "seat"].flatMap((k) => (fm[k] === undefined || fm[k] === null || fm[k] === "" ? [] : [{ alias: k, value: fm[k] }]));
}

/**
 * A realm's seats for its capital history: its own `capital:` and `seat:` first (dated when written so), then its other places.
 * Each place once, except that dated rows all stand and replace an undated row of the same place, so a capital written as both
 * `capital:` and `seat:` is not doubled and keeps its dates.
 */
export function realmSeats(capitals: { ref: Ref; from?: ChronDate; to?: ChronDate }[], places: Ref[]): SeatIn[] {
	const all: SeatIn[] = [...capitals.map((c) => ({ place: c.ref, from: c.from, to: c.to })), ...places.map((place) => ({ place }))];
	const dated = new Set(all.filter((s) => s.from || s.to).map((s) => s.place.key));
	const seen = new Set<string>();
	return all.filter((s) => {
		if (s.from || s.to) return true;
		if (dated.has(s.place.key) || seen.has(s.place.key)) return false;
		seen.add(s.place.key);
		return true;
	});
}

/** The part of an event that says whether the court moved. */
export interface MoveLike {
	name: string;
	category?: string;
	/** `moves-capital:` (also `capital:` or `seat:`) on the event: where the capital went. The primary signal. */
	movesCapital?: Ref;
	endPlace?: Ref;
	places: Ref[];
}

/**
 * Whether an event moved a capital, and where to. The written `moves-capital:` wins. Only when it is missing do the event's name or
 * kind count: "capital", "seat" or "relocate" (and the setting pack's own word for a capital, `word`), then the destination is the
 * event's end place or last place.
 */
export function capitalMove(ev: MoveLike, word?: string): { to: Ref; how: "written" | "name" } | undefined {
	if (ev.movesCapital) return { to: ev.movesCapital, how: "written" };
	const extra = word?.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	const pattern = new RegExp(`\\b(capital|seat|relocat\\w*${extra ? `|${extra}` : ""})\\b`, "i");
	const to = ev.endPlace ?? ev.places[ev.places.length - 1];
	return to && pattern.test(`${ev.category ?? ""} ${ev.name}`) ? { to, how: "name" } : undefined;
}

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
