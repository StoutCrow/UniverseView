/**
 * Era themes: named periods, each with a look, followed by the story clock. Pure, so it can be tested.
 * A period lasts until it ends (`end`) or the next one begins; before the first, or with no date chosen, your
 * own theme shows. Where periods overlap (an age inside an age), the one begun last wins.
 */
export function periodAt<T extends { day?: number; end?: number }>(day: number | undefined, periods: T[]): T | undefined {
	let best: T | undefined;
	if (day === undefined) return undefined;
	for (const p of periods) {
		if (p.day === undefined || p.day > day || (p.end !== undefined && day > p.end)) continue;
		if (best === undefined || p.day >= best.day!) best = p;
	}
	return best;
}
