/**
 * How sure/legitimate a note is inside the story: `canon:` on any note (an event, a place, a concept, a person).
 * Canon is the default and is not shown; the others say how far to trust it. Pure, so it is testable.
 */
import { meetsImportance } from "./importance";
import { asText } from "./text";

export type CanonId = "canon" | "draft" | "rumour" | "questionable" | "legend" | "propaganda";

export interface CanonLevel {
	id: CanonId;
	label: string;
	desc: string;
	icon: string;
	words: string[];
	/** Numeric certainty weight (5 = settled canon, 0 = draft) for filtering & History reader. */
	weight: number;
}

export const CANON_LEVELS: CanonLevel[] = [
	{ id: "canon", label: "Canon", desc: "Settled: this is what happened.", icon: "check", words: ["canon", "canonical", "settled", "confirmed", "true", "fact"], weight: 5 },
	{ id: "questionable", label: "Disputed", desc: "Sources disagree or doubt it.", icon: "help-circle", words: ["questionable", "disputed", "doubtful", "uncertain", "contested", "debated"], weight: 3 },
	{ id: "rumour", label: "Rumour", desc: "Said by some in the story, not known to be true.", icon: "message-circle", words: ["rumour", "rumor", "hearsay", "gossip", "alleged"], weight: 2 },
	{ id: "legend", label: "Legend", desc: "Told as history, but a tale or myth.", icon: "scroll", words: ["legend", "myth", "legendary", "folklore", "mythic"], weight: 1 },
	{ id: "propaganda", label: "Propaganda", desc: "Official spin or biased account pushed by a side.", icon: "megaphone", words: ["propaganda", "bias", "biased", "spin", "official", "official story"], weight: 1 },
	{ id: "draft", label: "Draft", desc: "Still being worked out; may change.", icon: "pencil", words: ["draft", "wip", "tentative", "planned"], weight: 0 },
];

/** The level a note's `canon:` names; undefined when it has none or is plain canon. Words are matched loosely. */
export function canonOf(value: unknown): CanonLevel | undefined {
	const w = asText(Array.isArray(value) ? value[0] : value).trim().toLowerCase();
	if (!w) return undefined;
	const hit = CANON_LEVELS.find((l) => l.words.includes(w));
	return hit && hit.id !== "canon" ? hit : undefined;
}

/** Always returns the full CanonLevel (defaults to `"canon"` when unset or settled). */
export function legitimacyOf(value: unknown): CanonLevel {
	return canonOf(value) ?? CANON_LEVELS[0];
}

/** Whether a legitimacy level meets a minimum certainty weight (default 0 shows all). */
export function meetsLegitimacy(id: CanonId | undefined, minWeight: number): boolean {
	if (minWeight <= 0) return true;
	const level = CANON_LEVELS.find((l) => l.id === (id ?? "canon")) ?? CANON_LEVELS[0];
	return level.weight >= minWeight;
}

/**
 * Resolve an entity's effective legitimacy level for an optional viewpoint name.
 * If a `perspectives:` row matching `viewpointName` sets `canon`, that overrides the note's base `canon:`.
 */
export function effectiveLegitimacy(
	props: Record<string, unknown> | undefined,
	viewpointName?: string,
): CanonLevel {
	if (viewpointName && props?.perspectives) {
		const target = viewpointName.trim().toLowerCase();
		const rows = Array.isArray(props.perspectives) ? props.perspectives : [props.perspectives];
		for (const r of rows) {
			if (!r || typeof r !== "object") continue;
			const o = r as Record<string, unknown>;
			const by = asText(o.by ?? o.group ?? o.who).replace(/^\s*!?\[\[|\]\]\s*$/g, "").split("|")[0].trim().toLowerCase();
			if (by === target && o.canon !== undefined) {
				const raw = asText(Array.isArray(o.canon) ? o.canon[0] : o.canon).trim().toLowerCase();
				const hit = CANON_LEVELS.find((l) => l.words.includes(raw));
				if (hit) return hit;
			}
		}
	}
	return legitimacyOf(props?.canon);
}
export const LEGITIMACY_CHOICES: [string, string][] = [["0", "Everything"], ["1", "Not drafts"], ["3", "Canon and disputed"], ["5", "Canon only"]];
export const IMPORTANCE_CHOICES: [string, string][] = [["0", "Everything"], ["3", "3 and up"], ["4", "4 and up"], ["5", "Key notes only"]];

/** Whether a note clears a view's filters; `by` is the viewer, whose own verdict on the note counts. */
export function clearsBar(
	e: { importance: number; props: Record<string, unknown> },
	o: { minImportance?: number; minLegitimacy?: number; by?: string },
): boolean {
	return (!o.minImportance || meetsImportance(e, o.minImportance))
		&& (!o.minLegitimacy || meetsLegitimacy(effectiveLegitimacy(e.props, o.by).id, o.minLegitimacy));
}
