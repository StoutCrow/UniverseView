import type { ChronDate } from "../types";
import type { Calendar } from "../dates/calendars";
import { formatDate, formatSpan, yearsBetween } from "../dates/parser";

/** The same date said to the year; a guess stays a guess ("c. 1491") and a range stays a range. */
const toYear = (d?: ChronDate): ChronDate | undefined => (d && (d.precision === "day" || d.precision === "month") ? { ...d, precision: "year" } : d);

/** A span in years, for the line under a name ("1491 – 1547"); one that starts and ends in the same year says it once. */
export function yearSpan(from: ChronDate | undefined, to: ChronDate | undefined, cal: Calendar): string {
	const a = toYear(from);
	const b = toYear(to);
	const one = formatDate(a, cal);
	return a && b && one === formatDate(b, cal) ? one : formatSpan(a, b, cal);
}

/** Whole years from a start to its end (or to today), counted one way wherever a length or an age is said. */
export function wholeYears(start: ChronDate, end: ChronDate | number, cal: Calendar): number {
	return Math.max(0, yearsBetween(start.start, typeof end === "number" ? end : end.start, cal));
}

/** People in the order they were born; those with no date keep their order, last. */
export function byBirth<T extends { start?: ChronDate }>(list: T[]): T[] {
	return list
		.map((x, i) => ({ x, i }))
		.sort((a, b) => (a.x.start?.start ?? Infinity) - (b.x.start?.start ?? Infinity) || a.i - b.i)
		.map(({ x }) => x);
}
