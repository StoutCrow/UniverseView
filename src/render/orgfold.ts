/** Layout rules for big groups on the organisation chart. Pure, so they are tested without a screen. */

/** More leaf branches than this under one group are laid out in a grid instead of one long row. */
export const WRAP_AFTER = 8;
/** The widest grid: a row of this many cards is about what one screen holds when zoomed out. */
const MAX_COLUMNS = 6;

/**
 * How many columns a block of `count` leaf cards gets. Always even, so the line down the middle runs
 * through the gap between two columns and never over a card.
 */
export function wrapColumns(count: number): number {
	const even = 2 * Math.round(Math.sqrt(Math.max(1, count)) / 2);
	return Math.min(MAX_COLUMNS, Math.max(2, even));
}

/**
 * Splits a group's branches into the ones that go in the grid (leaves, only when there are more than
 * `after` of them) and the ones that keep their place in the row with their own sub-branches below.
 */
export function wrapSplit<T>(kids: readonly T[], isLeaf: (kid: T) => boolean, after = WRAP_AFTER): { block: T[]; row: T[] } {
	const leaves = kids.filter(isLeaf);
	if (leaves.length <= after) return { block: [], row: [...kids] };
	const inBlock = new Set<T>(leaves);
	return { block: leaves, row: kids.filter((k) => !inBlock.has(k)) };
}

/** Where the `i`th card of a grid with `cols` columns goes. */
export function gridCell(i: number, cols: number): { col: number; row: number } {
	return { col: i % cols, row: Math.floor(i / cols) };
}

/** The tie that only repeats a line the tree already draws: a liege and its vassal drawn as parent and child. */
export function repeatsTree(tie: { a: string; b: string; tone: string }, parentOf: ReadonlyMap<string, string>): boolean {
	return tie.tone === "rank" && (parentOf.get(tie.b) === tie.a || parentOf.get(tie.a) === tie.b);
}
