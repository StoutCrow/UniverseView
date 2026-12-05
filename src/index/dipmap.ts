/**
 * The Diplomacy and War map modes, the pure part (5.2): which standing a land has with a picked group on a day, and which side of a war
 * each group is on. Worked out from `diplomacy.ts`; no colours of the setting, no words (the caller brings those). Keys and days only.
 */
import type { Arc } from "./arcs";
import { relationsAt, type RelChange, type RelState, type RelTie } from "./diplomacy";

/** The part of a relation row this file reads (an `Entity` relation fits). */
export interface RelLike {
	ref: { key: string };
	kind?: string;
	from?: { start: number };
	to?: { end: number };
	label?: string;
	source?: string;
}

/** One tint per standing, and one per side of a war. */
export const STANDING_COLORS: Record<RelState, string> = { allied: "#4f9d69", war: "#c0504d", rivals: "#d08a3c", peace: "#5b8fb9" };
export const SIDE_COLORS = ["#c0504d", "#4a78b5"] as const;

/** A group's ties to other groups, as the standings read them. */
export function groupTies(rels: RelLike[] | undefined, isGroup: (key: string) => boolean): RelTie[] {
	return (rels ?? []).filter((r) => isGroup(r.ref.key)).map((r) => ({ other: r.ref.key, kind: r.kind ?? "", from: r.from?.start, to: r.to?.end, label: r.label, source: r.source }));
}

/** Where every other group stands with `subject` on `day`. */
export function standingMap(rels: RelLike[] | undefined, isGroup: (key: string) => boolean, day: number | undefined): Map<string, RelChange> {
	return new Map(relationsAt(groupTies(rels, isGroup), day).map((r) => [r.other, r.now]));
}

/** The key and every title above it, nearest first (`under` gives the title directly above). */
export function ancestry(key: string, under: (key: string) => string | undefined): string[] {
	const out: string[] = [];
	for (let k: string | undefined = key; k && !out.includes(k); k = under(k)) out.push(k);
	return out;
}

export interface LandStanding {
	/** A standing, "self" for the picked group's own land, "" for a land with none. */
	id: RelState | "self" | "";
	change?: RelChange;
	other?: string;
}

/** A land's standing with `subject`: the first of its keys (itself, then the titles above) that is the subject or has a standing. */
export function landStanding(subject: string, keys: string[], stand: Map<string, RelChange>): LandStanding {
	for (const k of keys) {
		if (k === subject) return { id: "self", other: k };
		const change = stand.get(k);
		if (change) return { id: change.state, change, other: k };
	}
	return { id: "" };
}

/**
 * Each group at war on `day`, on one of two sides: a group's enemies sit on the other side from it (the first group seen picks side 0;
 * an odd ring of wars keeps the first answer). `lead` is the group with the most wars on each side, to name it.
 */
export function warSides(groups: Map<string, RelLike[] | undefined>, isGroup: (key: string) => boolean, day: number | undefined): { side: Map<string, 0 | 1>; lead: [string | undefined, string | undefined] } {
	const adj = new Map<string, Set<string>>();
	const link = (a: string, b: string) => adj.set(a, (adj.get(a) ?? new Set()).add(b));
	for (const [g, rels] of groups) {
		for (const r of relationsAt(groupTies(rels, isGroup), day)) if (r.now.state === "war" && r.other !== g) {
			link(g, r.other);
			link(r.other, g);
		}
	}
	const side = new Map<string, 0 | 1>();
	for (const start of [...adj.keys()].sort()) {
		if (side.has(start)) continue;
		side.set(start, 0);
		const queue = [start];
		while (queue.length) {
			const g = queue.shift()!;
			for (const o of [...(adj.get(g) ?? [])].sort()) if (!side.has(o)) {
				side.set(o, side.get(g) === 0 ? 1 : 0);
				queue.push(o);
			}
		}
	}
	const lead: [string | undefined, string | undefined] = [undefined, undefined];
	for (const s of [0, 1] as const) {
		const on = [...side].filter(([, v]) => v === s).map(([k]) => k).sort((a, b) => (adj.get(b)?.size ?? 0) - (adj.get(a)?.size ?? 0) || a.localeCompare(b));
		lead[s] = on[0];
	}
	return { side, lead };
}

/** The side of a land: the first of its keys (itself, then the titles above) that is at war. */
export function landSide(keys: string[], side: Map<string, 0 | 1>): { side: 0 | 1; group: string } | undefined {
	for (const k of keys) {
		const s = side.get(k);
		if (s !== undefined) return { side: s, group: k };
	}
	return undefined;
}

/** One thin line between two groups (by key, a before b) on a day: how they stand. */
export interface RelLine {
	a: string;
	b: string;
	state: "allied" | "war" | "rivals";
}
const LINE_RANK = { war: 0, rivals: 1, allied: 2 };

/**
 * Every pair of groups that is allied, at war or rivals on `day`, once each (war beats rivals beats allied when the two sides disagree).
 * `groups` is each group's ties (the index's `relationsOf`, both directions); peace draws nothing.
 */
export function relationLines(groups: Iterable<[string, RelLike[] | undefined]>, isGroup: (key: string) => boolean, day: number | undefined): RelLine[] {
	const best = new Map<string, RelLine>();
	for (const [g, rels] of groups) {
		if (!isGroup(g)) continue;
		for (const r of relationsAt(groupTies(rels, isGroup), day)) {
			const state = r.now.state;
			if (state === "peace" || r.other === g) continue;
			const [a, b] = g < r.other ? [g, r.other] : [r.other, g];
			const k = `${a}|${b}`;
			const cur = best.get(k);
			if (!cur || LINE_RANK[state] < LINE_RANK[cur.state]) best.set(k, { a, b, state });
		}
	}
	return [...best.values()].sort((x, y) => LINE_RANK[x.state] - LINE_RANK[y.state] || x.a.localeCompare(y.a) || x.b.localeCompare(y.b));
}

/** Whether a border arc runs between two lands on opposite sides of a war (`sideOf` reads a ring id such as `note#1`). */
export function isFrontArc(arc: Arc, sideOf: (ring: string) => 0 | 1 | undefined): boolean {
	if (arc.uses.length !== 2 || arc.uses[0].reversed === arc.uses[1].reversed) return false;
	const a = sideOf(arc.uses[0].ring);
	const b = sideOf(arc.uses[1].ring);
	return a !== undefined && b !== undefined && a !== b;
}