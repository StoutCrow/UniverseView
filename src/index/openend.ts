/** Where a span with no end stops being drawn. No Obsidian here, so it's testable. */

import { LIFE } from "../dates/at";
import type { Entity } from "../types";

const YEAR = 365.25;

/**
 * The day a span with no end is drawn to: the current date for things still going (written open, a group with
 * no end, a person born within a lifetime of it), or a lifetime past birth for "1888 [" and "max age: 750".
 * Undefined: draw as before (a dot). `today` is the world's current date, if it has one.
 */
export function openEnd(e: Entity, today: number | undefined, toToday: boolean): number | undefined {
	if (e.end || !e.start) return undefined;
	const born = e.start.start;
	// "1888 [": lived at least to then; drawn on to a lifetime past birth (or today, if sooner), fading.
	if (e.endAtLeast !== undefined) {
		const to = Math.max(e.endAtLeast, born + (e.maxAge ?? LIFE.max) * YEAR);
		return today === undefined ? to : Math.max(Math.min(to, today), e.endAtLeast);
	}
	// "max age: 750" with no death: lived up to that long; drawn to then (or today, if sooner), fading.
	if (e.type === "person" && e.maxAge !== undefined) {
		const to = born + e.maxAge * YEAR;
		if (today === undefined) return to;
		return today > born ? Math.min(to, today) : undefined;
	}
	if (!toToday || today === undefined || today <= born) return undefined;
	const still = e.openEnd || e.type === "culture" || (e.type === "person" && today - born < LIFE.max * YEAR) || (e.type === "place" && !!e.start);
	return still ? today : undefined;
}
