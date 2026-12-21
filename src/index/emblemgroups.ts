/** Heraldry page helpers that need no Obsidian: the order of its groups and its name filter. */

const FIRST = ["realm", "house"];

/** The kinds the vault's own words name come first, realms then houses, then the rest by name. */
export function sortGroupKeys(keys: string[], named: (k: string) => boolean): string[] {
	const rank = (k: string) => FIRST.indexOf(k) + 1 || 9;
	return [...keys].sort((a, b) => Number(!named(a)) - Number(!named(b)) || rank(a) - rank(b) || a.localeCompare(b));
}

/** Whether a name answers the page's filter: every word typed appears in it, in any order, ignoring case. */
export function nameMatches(name: string, query: string): boolean {
	const words = query.toLowerCase().split(/\s+/).filter(Boolean);
	const low = name.toLowerCase();
	return words.every((w) => low.includes(w));
}
