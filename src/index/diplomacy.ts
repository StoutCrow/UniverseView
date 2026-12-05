/**
 * How one group stands with each other group, over time (5.2, ideas G2 and G3): allied, at war, rivals or at peace, worked out from
 * the dated ties the index already holds (written `allies:`/`enemies:`/`rivals:` rows and the ones deduced from event `sides:`,
 * `alliance:` and wars). The newest statement that still applies wins; a war that ended with nothing after it is "peace".
 * An opinion is only the tie's own `label` ("wary of"), shown as text: no numbers, no scores. Pure: keys and universal days only.
 */
import { relTone } from "./relkinds";

export type RelState = "allied" | "war" | "rivals" | "peace";

export interface RelTie {
	other: string;
	kind: string;
	from?: number;
	to?: number;
	/** The tie's own short phrase ("wary of", "owes a debt to"). */
	label?: string;
	/** Key of the note it was worked out from, for a deduced tie. */
	source?: string;
}

/** One change of standing with one other group: `day` is undefined when it holds from the beginning. */
export interface RelChange {
	day?: number;
	state: RelState;
	phrase?: string;
	source?: string;
}

/** Which state a tie's kind says, if any. */
export function stateOfKind(kind: string): RelState | undefined {
	const k = kind.toLowerCase();
	if (/peace|truce|treaty|armistice|ceasefire/.test(k)) return "peace";
	if (/\bwar|enem|foe|hostil/.test(k)) return "war";
	if (/rival|feud|oppos/.test(k)) return "rivals";
	return relTone(kind) === "ally" ? "allied" : undefined;
}

const RANK: Record<RelState, number> = { war: 0, peace: 1, allied: 2, rivals: 3 };

/** The standing on `day` (-Infinity for the beginning) from the ties with one group, and the tie that says so. */
function stand(ties: (RelTie & { state: RelState })[], day: number): RelChange | undefined {
	const live = ties.filter((t) => (t.from ?? -Infinity) <= day && (t.to ?? Infinity) >= day);
	live.sort((a, b) => (b.from ?? -Infinity) - (a.from ?? -Infinity) || RANK[a.state] - RANK[b.state]);
	const top = live[0];
	if (top) return { state: top.state, phrase: top.label || undefined, source: top.source };
	// Nothing holds now, but a war ended before: the two are at peace.
	const wars = ties.filter((t) => t.state === "war" && t.to !== undefined && t.to < day);
	return wars.length ? { state: "peace", source: wars.sort((a, b) => b.to! - a.to!)[0].source } : undefined;
}

/** Each other group's changes of standing, oldest first. */
export function relationTimeline(ties: RelTie[]): Map<string, RelChange[]> {
	const by = new Map<string, (RelTie & { state: RelState })[]>();
	for (const t of ties) {
		const state = stateOfKind(t.kind);
		if (state) by.set(t.other, [...(by.get(t.other) ?? []), { ...t, state }]);
	}
	const out = new Map<string, RelChange[]>();
	for (const [other, list] of by) {
		const days = [-Infinity, ...new Set(list.flatMap((t) => [t.from, t.to === undefined ? undefined : t.to + 1]).filter((d): d is number => d !== undefined))].sort((a, b) => a - b);
		const changes: RelChange[] = [];
		for (const d of days) {
			const s = stand(list, d);
			const last = changes[changes.length - 1];
			if (!s || (last && last.state === s.state && last.phrase === s.phrase)) continue;
			changes.push({ ...s, day: d === -Infinity ? undefined : d });
		}
		if (changes.length) out.set(other, changes);
	}
	return out;
}

/** Where each other group stands on `day` (the whole timeline's last change at or before it). Groups with no standing then are left out. */
export function relationsAt(ties: RelTie[], day: number | undefined): { other: string; now: RelChange; changes: RelChange[] }[] {
	const out: { other: string; now: RelChange; changes: RelChange[] }[] = [];
	for (const [other, changes] of relationTimeline(ties)) {
		const upto = day === undefined ? changes : changes.filter((c) => c.day === undefined || c.day <= day);
		const now = upto[upto.length - 1];
		if (now) out.push({ other, now, changes });
	}
	return out.sort((a, b) => RANK[a.now.state] - RANK[b.now.state]);
}
