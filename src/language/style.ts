/**
 * A naming style, as a note keeps it: `naming: Elven` (one of the name lists) or `naming: invented` with
 * `naming-seed: 4821` (a language of its own). Pure: reads properties and makes names.
 */
import { baseIndex, markovName, nameBases } from "./markov";
import { inventLanguage, inventName } from "./invented";

export type NamingStyle = { kind: "list"; base: number } | { kind: "invented"; seed: number };

export const NAMING_KEY = "naming";
export const SEED_KEY = "naming-seed";

/** The style a note's properties give, or null. */
export function readStyle(props: Record<string, unknown>): NamingStyle | null {
	const v = props[NAMING_KEY];
	if (typeof v !== "string" || !v.trim()) return null;
	if (v.trim().toLowerCase() === "invented") {
		const seed = Number(props[SEED_KEY]);
		return { kind: "invented", seed: Number.isFinite(seed) ? Math.trunc(seed) : 1 };
	}
	const base = baseIndex(v);
	return base < 0 ? null : { kind: "list", base };
}

/** The properties that keep a style (or remove it: `null`). */
export function styleProps(s: NamingStyle | null): Record<string, string | number | null> {
	if (!s) return { [NAMING_KEY]: null, [SEED_KEY]: null };
	return s.kind === "invented" ? { [NAMING_KEY]: "invented", [SEED_KEY]: s.seed } : { [NAMING_KEY]: nameBases()[s.base].name, [SEED_KEY]: null };
}

/** "Sounds like Elven", "An invented language (English-ish, 5 vowels)". */
export function styleLabel(s: NamingStyle): string {
	if (s.kind === "list") return `Sounds like ${nameBases()[s.base].name}`;
	const l = inventLanguage(s.seed);
	return `An invented language (${l.consonants.replace(/ \(.*\)$/, "")} sounds, ${l.vowels.toLowerCase()} vowels)`;
}

/** What a name is for, as the word part an invented language keeps for it. */
const MEANING: Record<string, string> = { person: "person", place: "city", culture: "land" };

/** `count` different names in a style; `kind` (person, place, culture) shapes an invented language's names. */
export function namesInStyle(s: NamingStyle, count: number, rand: () => number = Math.random, kind = ""): string[] {
	const out = new Set<string>();
	const lang = s.kind === "invented" ? inventLanguage(s.seed) : undefined;
	for (let tries = 0; out.size < count && tries < count * 20; tries++) {
		out.add(s.kind === "invented" ? inventName(lang!, rand, MEANING[kind] ?? "") : markovName(s.base, rand));
	}
	return [...out];
}

/** The name lists, as [index, name], real-world ones first (as FMG lists them), for pickers. */
export function styleChoices(): [number, string][] {
	return nameBases().map((b, i): [number, string] => [i, b.name]);
}
