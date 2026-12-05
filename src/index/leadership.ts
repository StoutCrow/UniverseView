import type { ChronDate, Entity, Ref } from "../types";
import { HOLDER_KINDS } from "./realms";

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
		out.push({ kind: "led", ref: s.ref, from: s.from, to: s.to, now: at !== undefined && start <= at && at <= end });
	});
	return out;
}
