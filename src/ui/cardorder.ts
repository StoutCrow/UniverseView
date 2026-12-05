/**
 * The order of the inspector's cards, the same for every kind of note: identity (the header, always first), what is
 * true at the story clock's date, the story and what changed, who led it and its history, relations, connections,
 * then notes. A card names its phase with `data-uv-phase`; the rest are placed by their heading. The wording guide
 * documents the sequence. Pure: no DOM.
 */
export const CARD_PHASES = ["at", "story", "led", "relations", "connections", "notes"] as const;
export type CardPhase = (typeof CARD_PHASES)[number];

const BY_HEADING: [CardPhase, RegExp][] = [
	["at", /^(Held by|Where were they\?|Where they were|Diplomacy|Occupied by)\b/],
	["story", /^(Story|What changed|What happened|Caused by|Led to|Part of|Battles|Lands changing hands|Lands occupied)\b/],
	["led", /^(Led by|Holders over time|Capital history|Timeline of this)\b/],
	["connections", /^(Relationships|Knows about|Events)\b/],
];

/** Which phase a card with this heading belongs to; any heading not listed is a relation (family, members, places, lands). */
export function cardPhase(heading: string, named?: string): CardPhase {
	if (named && (CARD_PHASES as readonly string[]).includes(named)) return named as CardPhase;
	const h = heading.trim();
	return BY_HEADING.find(([, re]) => re.test(h))?.[0] ?? "relations";
}

/** Cards in phase order; cards in the same phase keep the order they were built in. */
export function orderCards<T>(cards: T[], phaseOf: (c: T) => CardPhase): T[] {
	return cards.map((c, i) => ({ c, i, p: CARD_PHASES.indexOf(phaseOf(c)) })).sort((a, b) => a.p - b.p || a.i - b.i).map((x) => x.c);
}
