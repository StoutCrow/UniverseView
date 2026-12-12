import type { ChronDate, Entity, Ref } from "../types";
import { YEAR_DAYS } from "../dates/at";
import { HOLDER_KINDS } from "./realms";
import { capitalOf } from "./capitals";

/**
 * Who led a group, realm or place, and when (5.2, "Leadership over time"). Worked out from what the note already says: its
 * `holders:` rows, else its dated holder, ruler or leader ties. A stretch with nobody in it shows as a gap.
 */
export interface Term {
	/** A leader's term, or a gap with nobody leading. */
	kind: "led" | "vacant";
	/** The leader (not for a gap). */
	ref?: Ref;
	/** For a term: when it began and ended as written. For a gap: the end of the one before and the start of the one after. */
	from?: ChronDate;
	to?: ChronDate;
	/** True when the story clock's day falls in it. */
	now?: boolean;
	/** Whole years the term lasted, when it began and ended (written, or when the next one began); not for under a year. */
	years?: number;
}

const NEG = Number.NEGATIVE_INFINITY;

/** The ordered chain of leaders, oldest first, with gaps; `at` (a universal day) marks the term, or gap, it falls in. */
export function leadershipChain(e: Pick<Entity, "holders" | "relations">, at?: number): Term[] {
	const spans = e.holders?.length
		? e.holders.map((h) => ({ ref: h.ref, from: h.from, to: h.to }))
		: e.relations.filter((r) => HOLDER_KINDS.includes(r.kind ?? "")).map((r) => ({ ref: r.ref, from: r.from, to: r.to }));
	const sorted = spans.map((s, i) => ({ ...s, i })).sort((a, b) => (a.from?.start ?? NEG) - (b.from?.start ?? NEG) || a.i - b.i);
	const out: Term[] = [];
	let reach = NEG;
	let reachDate: ChronDate | undefined;
	sorted.forEach((s, i) => {
		const start = s.from?.start ?? NEG;
		if (out.length && reach !== Infinity && s.from && start > reach + 1) {
			out.push({ kind: "vacant", from: reachDate, to: s.from, now: at !== undefined && at > reach && at < start });
		}
		// Left open, a term runs until the next one starts (a last one runs on).
		const next = sorted.slice(i + 1).find((n) => n.from);
		const end = s.to ? s.to.end : next ? next.from!.start - 1 : Infinity;
		if (end > reach) { reach = end; reachDate = s.to; }
		const years = s.from && end !== Infinity ? Math.round((end + 1 - s.from.start) / YEAR_DAYS) : 0;
		out.push({ kind: "led", ref: s.ref, from: s.from, to: s.to, now: at !== undefined && start <= at && at <= end, years: years >= 1 ? years : undefined });
	});
	return out;
}

/**
 * A place with no leader of its own is led through a group that has it as its seat or capital (or that it belongs to): the
 * first of those groups with a leadership chain. Undefined when none has one.
 */
export function ledVia<T extends Pick<Entity, "key" | "type" | "props" | "holders" | "relations" | "places">>(e: Pick<Entity, "key" | "name" | "cultures">, groups: T[]): T | undefined {
	const tied = new Set(e.cultures.map((c) => c.ref.key));
	const capital = new Set(capitalOf(e, groups).map((g) => g.key));
	const near = groups.filter((g) => g.key !== e.key && (tied.has(g.key) || capital.has(g.key) || g.places.some((r) => r.key === e.key)));
	return near.find((g) => leadershipChain(g).length > 0);
}
