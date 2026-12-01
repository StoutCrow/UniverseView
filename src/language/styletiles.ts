import type { NamingStyle } from "./style";

/** FMG's fantasy lists (by Dopu); every other list, Levantine among them, is a real-world one. */
export const FANTASY_LISTS = new Set(["Elven", "Dark Elven", "Dwarven", "Goblin", "Orc", "Giant", "Draconic", "Arachnid", "Serpents"]);

/** The name lists by position, split into real-world and fantasy sounds. */
export function splitBases(names: string[]): { real: [number, string][]; fantasy: [number, string][] } {
	const real: [number, string][] = [];
	const fantasy: [number, string][] = [];
	names.forEach((n, k) => (FANTASY_LISTS.has(n) ? fantasy : real).push([k, n]));
	return { real, fantasy };
}

/** A style as the id its tile carries, and back (an invented language takes the seed given). */
export const styleId = (s: NamingStyle | null): string => (!s ? "" : s.kind === "invented" ? "invented" : `list:${s.base}`);
export function styleFromId(id: string, seed: number): NamingStyle | null {
	if (id === "invented") return { kind: "invented", seed };
	const m = /^list:(\d+)$/.exec(id);
	return m ? { kind: "list", base: Number(m[1]) } : null;
}