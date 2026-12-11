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

/**
 * Labelled years along a bar: round ones (every decade, 50 or 100 years…), each with its day. `yearOf` and `dayOf` come
 * from the calendar; a calendar whose years are not numbers (`yearOf` gives undefined) gets no scale.
 */
export function scaleTicks(from: number, to: number, yearOf: (day: number) => number | undefined, dayOf: (year: number) => number | undefined, max = 6): { day: number; year: number }[] {
	const a = yearOf(from);
	const b = yearOf(to);
	if (a === undefined || b === undefined || !(b > a)) return [];
	const step = niceStep(b - a, max);
	const out: { day: number; year: number }[] = [];
	for (let y = Math.ceil(a / step) * step; y <= b; y += step) {
		const day = dayOf(y);
		if (day !== undefined && day >= from && day <= to) out.push({ day, year: y });
	}
	return out;
}

export type Phase = "past" | "now" | "future" | "unsure";

/** Where a note lies on the story clock, given its answer for that day (`spanAt` or `aliveAt`) and the day it starts, if it has one. */
export function phaseOf(when: When, start: number | undefined, day: number): Phase {
	if (when === "yes") return "now";
	if (when === "maybe") return "unsure";
	return start !== undefined && day < start ? "future" : "past";
}
