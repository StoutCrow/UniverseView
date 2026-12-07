/**
 * Era themes: named periods, each with a look, followed by the story clock. Pure, so it can be tested.
 * A period lasts until the next one begins; before the first, or with no date chosen, your own theme shows.
 */
export function periodAt<T extends { day?: number }>(day: number | undefined, periods: T[]): T | undefined {
	let best: T | undefined;
	if (day === undefined) return undefined;
	for (const p of periods) if (p.day !== undefined && p.day <= day && (best === undefined || p.day >= best.day!)) best = p;
	return best;
}
