/** "1 place", "9 places". */
export function countWord(n: number, one: string, many: string): string {
	return `${n} ${n === 1 ? one : many}`;
}

/**
 * The headline counts as words, in one order: people, events, places, societies; then what the
 * societies are (realms, houses and so on), which add up to the societies figure.
 */
export function describeCounts(c: { people: number; events: number; places: number; societies: number }, kinds: { one: string; many: string; n: number }[]): { main: string[]; kinds: string[] } {
	return {
		main: [countWord(c.people, "person", "people"), countWord(c.events, "event", "events"), countWord(c.places, "place", "places"), countWord(c.societies, "society", "societies")],
		kinds: kinds.filter((k) => k.n > 0).map((k) => countWord(k.n, k.one, k.many)),
	};
}
