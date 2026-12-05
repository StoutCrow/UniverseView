/**
 * How sure a note is inside the story: `canon:` on any note (an event, a place, a concept, a person).
 * Canon is the default and is not shown; the others say how far to trust it. Pure, so it is testable.
 */
import { asText } from "./text";

export type CanonId = "canon" | "draft" | "rumour" | "questionable" | "legend";

export const CANON_LEVELS: { id: CanonId; label: string; desc: string; icon: string; words: string[] }[] = [
	{ id: "canon", label: "Canon", desc: "Settled: this is what happened.", icon: "check", words: ["canon", "canonical", "settled", "true"] },
	{ id: "draft", label: "Draft", desc: "Still being worked out; may change.", icon: "pencil", words: ["draft", "wip", "tentative", "planned"] },
	{ id: "rumour", label: "Rumour", desc: "Said by some in the story, not known to be true.", icon: "message-circle", words: ["rumour", "rumor", "hearsay", "gossip"] },
	{ id: "questionable", label: "Questionable", desc: "Sources disagree or doubt it.", icon: "help-circle", words: ["questionable", "disputed", "doubtful", "uncertain", "contested"] },
	{ id: "legend", label: "Legend", desc: "Told as history, but a tale.", icon: "scroll", words: ["legend", "myth", "legendary", "folklore"] },
];

/** The level a note's `canon:` names; undefined when it has none or is plain canon. Words are matched loosely. */
export function canonOf(value: unknown): (typeof CANON_LEVELS)[number] | undefined {
	const w = asText(Array.isArray(value) ? value[0] : value).trim().toLowerCase();
	if (!w) return undefined;
	const hit = CANON_LEVELS.find((l) => l.words.includes(w));
	return hit && hit.id !== "canon" ? hit : undefined;
}