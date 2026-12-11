import type { EntityType } from "../types";

/** The property that says which emblem stands for a note in small (`arms`, `flag` or `logo`). */
export const EMBLEM_CHOICE_KEY = "shown-emblem";
export type EmblemChoice = "arms" | "flag" | "logo";
/** Where a logo picture may be written, the first one a note has being kept (the index reads them all). */
export const LOGO_KEYS = ["logo", "sigil", "crest", "emblem"];

/**
 * The order a note's emblems are tried in: the one `shown-emblem:` names first, then by kind of note (a place's flag;
 * a ruled land's flag before its arms; anyone else's arms before a flag). A logo is tried only when named.
 */
export function emblemOrder(choice: unknown, type: EntityType, ruled: boolean): EmblemChoice[] {
	const auto: EmblemChoice[] = type === "place" ? ["flag"] : ruled ? ["flag", "arms"] : ["arms", "flag"];
	const c = typeof choice === "string" ? choice.trim().toLowerCase() : "";
	return c === "arms" || c === "flag" || c === "logo" ? [c, ...auto.filter((x) => x !== c)] : auto;
}
