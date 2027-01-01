/** What else was going on while something happened. Pure, so it is testable. */
import type { Entity } from "../types";

const YEAR = 365.25;

export interface Meanwhile {
	key: string;
	name: string;
	day: number;
	what: "event" | "born" | "died";
	importance: number;
}

/** Events, births and deaths within a year either side of a note's dates, the weightiest first, then by date. */
export function meanwhile(all: Entity[], subject: Entity, limit = 25): Meanwhile[] {
	if (!subject.start) return [];
	const a = subject.start.start - YEAR;
	const b = (subject.end?.end ?? subject.start.end) + YEAR;
	const out: Meanwhile[] = [];
	const push = (e: Entity, day: number, what: Meanwhile["what"]) => out.push({ key: e.key, name: e.name, day, what, importance: e.importance });
	for (const e of all) {
		if (e.key === subject.key) continue;
		if (e.type === "event" && e.start) {
			if (e.start.start <= b && (e.end?.end ?? e.start.end) >= a) push(e, e.start.start, "event");
		} else if (e.type === "person") {
			if (e.start && e.start.start >= a && e.start.start <= b) push(e, e.start.start, "born");
			if (e.end && e.end.start >= a && e.end.start <= b) push(e, e.end.start, "died");
		}
	}
	return out.sort((x, y) => y.importance - x.importance || x.day - y.day).slice(0, limit).sort((x, y) => x.day - y.day);
}
