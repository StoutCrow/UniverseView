/**
 * "Is it true on this day?" in one place (time spec 2.4, 2.5). Pure: no Obsidian. A note with no dates is "yes" on every day.
 * `existsAt`/`activeAt` keep their results; only new code asks for the full yes / no / maybe.
 */
import type { ChronDate } from "../types";

export type When = "yes" | "no" | "maybe";
export const YEAR_DAYS = 365.25;
/** How loose "c." is, in days either side (5 years). A vault setting later. */
export const DEFAULT_FUZZ = Math.round(5 * YEAR_DAYS);
/** People with no death date: yes to `typical` years from birth, maybe to `max`, then no. A note's `max-age:` replaces `max`. */
export const LIFE = { typical: 80, max: 110 };

/** Has the start happened by day `d`? */
function started(from: ChronDate | undefined, d: number, fuzz: number): When {
	if (!from) return "yes";
	if (from.qualifier === "before") return d < from.start ? "maybe" : "yes";
	if (from.qualifier === "after") return d < from.end ? "no" : "maybe";
	if (from.approx) return d < from.start - fuzz ? "no" : d <= from.end ? "maybe" : "yes";
	if (from.start === from.end) return d < from.start ? "no" : "yes";
	return d < from.start ? "no" : d <= from.end ? "maybe" : "yes";
}

/** Has the end not happened yet by day `d`? ("yes" = still going.) */
function notEnded(to: ChronDate | undefined, d: number, fuzz: number): When {
	if (!to || to.openEnded) return "yes";
	if (to.qualifier === "before") return d < to.start ? "maybe" : "no";
	if (to.qualifier === "after") return d <= to.end ? "yes" : "maybe";
	if (to.approx) return d < to.start - fuzz ? "yes" : d <= to.end + fuzz ? "maybe" : "no";
	if (to.start === to.end) return d <= to.end ? "yes" : "no";
	return d < to.start ? "yes" : d <= to.end ? "maybe" : "no";
}

/** Was something that began at `from` and ended at `to` going on at day `d`? */
export function spanAt(from: ChronDate | undefined, to: ChronDate | undefined, d: number, fuzz = DEFAULT_FUZZ): When {
	const a = started(from, d, fuzz), b = notEnded(to, d, fuzz);
	return a === "no" || b === "no" ? "no" : a === "yes" && b === "yes" ? "yes" : "maybe";
}

/** A person at a day: their birth and death, then the lifetime rule when no death is written (or it is open ended). */
export function aliveAt(e: { start?: ChronDate; end?: ChronDate; maxAge?: number }, d: number, life = LIFE, fuzz = DEFAULT_FUZZ): When {
	const base = spanAt(e.start, e.end, d, fuzz);
	if (base === "no" || !e.start || (e.end && !e.end.openEnded)) return base;
	if (e.end?.openEnded && d <= e.end.end) return base;
	const max = e.maxAge ?? life.max;
	if (d > e.start.start + max * YEAR_DAYS) return "no";
	if (d > e.start.end + life.typical * YEAR_DAYS) return "maybe";
	return base;
}

export interface AgeAt { min: number; max: number; text: string }
/** Age in whole years at a day, from the whole range the birth date allows. Never a false exact age. */
export function ageAt(e: { start?: ChronDate }, d: number): AgeAt | undefined {
	const b = e.start;
	if (!b || d < b.start) return undefined;
	// Whole years, counted so the birthday itself is a year on (a year of 365 days is short of 365.25 by up to ¾ day).
	const years = (days: number) => Math.floor((days + 0.75) / YEAR_DAYS);
	const min = years(d - b.end), max = years(d - b.start);
	const lo = Math.max(0, min);
	if (b.qualifier === "before") return { min: lo, max: Infinity, text: `at least ${lo}` };
	if (b.qualifier === "after") return { min: 0, max, text: `at most ${max}` };
	if (b.approx) return { min: lo, max, text: `about ${Math.round((lo + max) / 2)}` };
	if (lo === max) return { min: lo, max, text: `${lo}` };
	return { min: lo, max, text: `${lo} or ${max}` };
}

/** One line for the inspector at the story clock's date (time spec 2.6): "Alive, age 29", "Not born yet (born 1491)", "Ended 1547, 12 years before". */
export function atText(e: { type: string; start?: ChronDate; end?: ChronDate; maxAge?: number }, d: number, dateText: (c: ChronDate) => string): string {
	const person = e.type === "person";
	const when = person ? aliveAt(e, d) : spanAt(e.start, e.end, d);
	if (when !== "no") {
		const age = person ? ageAt(e, d) : undefined;
		const word = person ? (when === "yes" ? "Alive" : "Possibly alive") : when === "yes" ? "Exists" : "May exist";
		return age ? `${word}, age ${age.text}` : word;
	}
	if (e.start && d < e.start.start) return `${person ? "Not born yet" : "Not here yet"} (${person ? "born" : "from"} ${dateText(e.start)})`;
	const years = e.end ? Math.max(1, Math.round((d - e.end.end) / YEAR_DAYS)) : 0;
	const word = person ? "Died" : "Ended";
	return e.end ? `${word} ${dateText(e.end)}, ${years} year${years === 1 ? "" : "s"} before` : person ? "Probably dead" : "Ended";
}
