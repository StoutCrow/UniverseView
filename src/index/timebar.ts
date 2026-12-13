/**
 * What the time bar draws, apart from drawing it: how many things start in each stretch (the bars behind the slider),
 * which years label its scale, and whether a note lies in the past, the present or the future of the story clock.
 * Pure: no Obsidian import, so the node tests can read it.
 */
import type { When } from "../dates/at";

/** How many of the days fall in each of `n` equal stretches of [from, to]; days outside it are not counted. */
export function heatBins(days: number[], from: number, to: number, n: number): number[] {
	const bins = new Array<number>(n).fill(0);
	if (!(to > from)) return bins;
	for (const d of days) if (d >= from && d <= to) bins[Math.min(n - 1, Math.floor(((d - from) / (to - from)) * n))]++;
	return bins;
}

/** Bar heights from 0 to 1, tallest = 1. The square root keeps one busy year from flattening the quiet ones to nothing. */
export function barHeights(bins: number[]): number[] {
	const top = Math.max(0, ...bins);
	return bins.map((n) => (top > 0 && n > 0 ? Math.max(0.12, Math.sqrt(n / top)) : 0));
}

const STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000];

/** The smallest round number of years between labels that gives no more than `max` of them over `years`. */
export function niceStep(years: number, max: number): number {
	return STEPS.find((s) => years / s <= max) ?? STEPS[STEPS.length - 1];
}

/** Where a calendar's eras begin (its own year numbers), and whether years before the first count backwards, like BCE. */
export interface EraRuler {
	starts: number[];
	back: boolean;
}

/**
 * Labelled years along a bar: where an era begins, and round ones (every decade, 50 or 100 years…) counted from that
 * era's first year, so a bar reads 1000 C.E., not 1001. `yearOf` and `dayOf` come from the calendar; a calendar whose
 * years are not numbers (`yearOf` gives undefined) gets no scale.
 */
export function scaleTicks(from: number, to: number, yearOf: (day: number) => number | undefined, dayOf: (year: number) => number | undefined, max = 6, eras: EraRuler = { starts: [], back: false }): { day: number; year: number }[] {
	const a = yearOf(from);
	const b = yearOf(to);
	if (a === undefined || b === undefined || !(b > a)) return [];
	const step = niceStep(b - a, max);
	const starts = [...eras.starts].sort((x, y) => x - y);
	const first = starts[0];
	// Before the first era: plain numbers, or counted back from it.
	const round: number[] = [];
	const top = first === undefined ? b : Math.min(b, first - 1);
	if (first !== undefined && eras.back) for (let n = Math.ceil((first - top) / step) * step; first - n >= a; n += step) round.push(first - n);
	else for (let y = Math.ceil(a / step) * step; y <= top; y += step) round.push(y);
	starts.forEach((s, i) => {
		const end = Math.min(b, (starts[i + 1] ?? Infinity) - 1);
		for (let n = Math.max(1, Math.ceil((a - s + 1) / step)) * step; s - 1 + n <= end; n += step) round.push(s - 1 + n);
	});
	// Era beginnings are placed first; a round year too near one already there is left out.
	const out: { day: number; year: number }[] = [];
	const gap = ((b - a) / max) * 0.7;
	const put = (year: number, atStart: boolean) => {
		let day = dayOf(year);
		if (day === undefined) return;
		if (atStart && day < from && year === a) day = from;
		if (day >= from && day <= to && out.every((t) => Math.abs(t.year - year) >= gap)) out.push({ day, year });
	};
	for (const s of starts) if (s >= a && s <= b) put(s, true);
	for (const y of round) put(y, false);
	return out.sort((x, y) => x.year - y.year);
}

export type Phase = "past" | "now" | "future" | "unsure";

/** Where a note lies on the story clock, given its answer for that day (`spanAt` or `aliveAt`) and the day it starts, if it has one. */
export function phaseOf(when: When, start: number | undefined, day: number): Phase {
	if (when === "yes") return "now";
	if (when === "maybe") return "unsure";
	return start !== undefined && day < start ? "future" : "past";
}
