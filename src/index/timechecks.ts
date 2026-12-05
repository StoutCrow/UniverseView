/**
 * Time checks: what the dates say about each other over time. Pure, no Obsidian. They add to `validate()`'s list
 * (same `Issue`, shown in the same window under "Time checks"); what it already finds (end before start, a child born
 * before a parent, a person at an event or in a group outside their life) is not repeated here.
 */
import type { ChronDate, Entity } from "../types";
import type { EntityIndex } from "./EntityIndex";
import type { Issue, Severity } from "./validate";
import { aliveAt, atText, LIFE, YEAR_DAYS } from "../dates/at";

export interface TimeCtx {
	fmt: (c: ChronDate) => string;
	parse: (v: unknown, calendar: string) => ChronDate | undefined;
	/** Every written value of an event's date, one per alias (`date:`, `start:`, `when:`). */
	dateValues: (e: Entity) => unknown[];
}

type Idx = Pick<EntityIndex, "entities" | "get">;

const stamp = (day: number): ChronDate => ({ start: day, end: day, precision: "day", approx: false, calendar: "", raw: "" });
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export function timeChecks(index: Idx, ctx: TimeCtx): Issue[] {
	const out: Issue[] = [];
	const push = (e: Entity, severity: Severity, message: string) => out.push({ key: e.key, name: e.name, severity, message, group: "time" });
	const leaned = new Map<string, number>();
	const lean = (k: string) => leaned.set(k, (leaned.get(k) ?? 0) + 1);
	const holds = new Set<string>();

	for (const e of index.entities.values()) {
		for (const r of [...(e.parents ?? []), ...(e.participants ?? [])]) lean(r.key);
		const spans = (e.holders ?? []).filter((h) => h.from).sort((a, b) => a.from!.start - b.from!.start);
		for (const h of e.holders ?? []) {
			lean(h.ref.key);
			holds.add(h.ref.key);
			const p = index.get(h.ref.key);
			if (p?.type !== "person" || !h.from) continue;
			if (aliveAt(p, h.from.start) === "no") push(e, "warning", `${p.name} holds ${e.name} from ${ctx.fmt(h.from)}, but ${lowerFirst(atText(p, h.from.start, ctx.fmt))}`);
			else if (h.to && p.end && !p.end.approx && h.to.start > p.end.end + YEAR_DAYS) push(e, "info", `${p.name} holds ${e.name} until ${ctx.fmt(h.to)}, but died ${ctx.fmt(p.end)}`);
		}
		// A stretch with nobody holding it: one span ends, the next begins more than a year later.
		let until: ChronDate | undefined;
		for (const h of spans) {
			if (until && h.from!.start - until.end > YEAR_DAYS) push(e, "info", `Vacant ${ctx.fmt(until)} to ${ctx.fmt(h.from!)}`);
			if (!h.to) break;
			if (!until || h.to.end > until.end) until = h.to;
		}
		// An event whose own date lines disagree.
		if (e.type === "event") {
			const dates = ctx.dateValues(e).map((v) => ctx.parse(v, e.calendar)).filter((d): d is ChronDate => !!d);
			for (let i = 1; i < dates.length; i++) {
				if (dates[i].start > dates[0].end || dates[i].end < dates[0].start) {
					push(e, "warning", `Two dates that disagree: ${ctx.fmt(dates[0])} and ${ctx.fmt(dates[i])}`);
					break;
				}
			}
		}
	}
	// People with no dates whom other notes lean on (holding a title, a parent, at an event).
	for (const e of index.entities.values()) {
		if (e.type !== "person" || e.start || e.end) continue;
		const n = leaned.get(e.key) ?? 0;
		if (holds.has(e.key) || n >= 3) push(e, "info", `Has no dates, but ${n} note${n === 1 ? "" : "s"} lean on ${holds.has(e.key) ? "them (holds a title)" : "them"}`);
	}
	return out;
}

/** A person's lifetime in days: birth to death, or to the usual lifespan when no death is written. */
function lifeOf(e: Entity): { from: number; to: number; open: boolean } | undefined {
	if (!e.start) return undefined;
	return e.end ? { from: e.start.start, to: e.end.end, open: false } : { from: e.start.start, to: e.start.start + LIFE.typical * YEAR_DAYS, open: true };
}

/** Who could have met: when both were alive, and the places and events they share. A plain sentence. */
export function couldHaveMet(index: Pick<EntityIndex, "get" | "events">, a: Entity, b: Entity, fmt: (c: ChronDate) => string): string {
	const la = lifeOf(a), lb = lifeOf(b);
	if (!la || !lb) return `Can't tell: ${!la ? a.name : b.name} has no birth date.`;
	const from = Math.max(la.from, lb.from), to = Math.min(la.to, lb.to);
	if (to < from) return `Never alive at the same time: ${la.to < lb.from ? `${a.name} was gone by ${fmt(stamp(la.to))}` : `${b.name} was gone by ${fmt(stamp(lb.to))}`}, before the other was born.`;
	const places = (e: Entity) => new Map([...e.residences.map((r) => r.ref), ...(e.birthPlace ? [e.birthPlace] : []), ...(e.deathPlace ? [e.deathPlace] : []), ...index.events(e.key).flatMap((ev) => ev.places)].filter((r) => r.resolved).map((r) => [r.key, r.name]));
	const pb = places(b);
	const shared = [...places(a)].filter(([k]) => pb.has(k)).map(([, n]) => n);
	const evB = new Set(index.events(b.key).map((x) => x.key));
	const both = index.events(a.key).filter((x) => evB.has(x.key)).map((x) => x.name);
	const guess = la.open || lb.open ? "about " : "";
	return `Both alive ${guess}${fmt(stamp(from))} to ${fmt(stamp(to))}. ${shared.length ? `Shared places: ${shared.join(", ")}.` : "No shared place written."}${both.length ? ` Both at: ${both.join(", ")}.` : ""}`;
}
