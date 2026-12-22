/** Small sums behind the Statistics page. Pure: no Obsidian, so they are tested in node. */
import type { ChronDate } from "../types";
import { LIFE, YEAR_DAYS } from "../dates/at";
import { splitSpan } from "./text";

/** Days, both ends included. */
export interface DayRange {
	from: number;
	to: number;
}

/** Whether a life overlaps the years looked at. With years chosen, someone with no birth date can't be placed in them. */
export function livesIn(p: { start?: ChronDate; end?: ChronDate }, range?: DayRange): boolean {
	if (!range) return true;
	if (!p.start) return false;
	return p.start.start <= range.to && (p.end?.end ?? p.start.start + LIFE.typical * YEAR_DAYS) >= range.from;
}

/** The stretches where a series is above zero, each with the zero on either side, so a group draws no line where it has nobody. */
export function aliveRuns(values: number[]): [number, number][] {
	const runs: [number, number][] = [];
	values.forEach((v, i) => {
		if (!v) return;
		const last = runs[runs.length - 1];
		const to = Math.min(values.length - 1, i + 1);
		if (last && i <= last[1]) last[1] = to;
		else runs.push([Math.max(0, i - 1), to]);
	});
	return runs;
}

/** "1480 to 1600" or "1480 – 1600" (or one year) as days; undefined when a date can't be read. */
export function readYears(text: string, parse: (v: string) => ChronDate | null): DayRange | undefined {
	const [a, b] = splitSpan(text.replace(/\s+to\s+/i, " – "));
	const from = parse(a);
	const to = b ? parse(b) : from;
	if (!from || !to || to.end < from.start) return undefined;
	return { from: from.start, to: to.end };
}
