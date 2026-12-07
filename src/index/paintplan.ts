/**
 * Painting lands over time (map painter, spec 6): which lands a stroke touches and what it may change.
 * Pure: keys, rings and days only, no Obsidian.
 */
import { buildArcs, neighbours } from "./arcs";
import { inRing, type P2 } from "./geometry";
import { landAt } from "./mapmaking";

/** One painted area of a land on the map. */
export interface PaintArea { key: string; ring: P2[] }

/** Every land a round brush touches: at its centre, round two rings inside it, and any small land wholly under it. */
export function landsUnderBrush(areas: PaintArea[], centre: P2, radius: number): string[] {
	const out = new Set<string>();
	const add = (p: P2) => {
		const k = landAt(p, areas);
		if (k) out.add(k);
	};
	add(centre);
	for (const r of [radius, radius / 2]) for (let i = 0; i < 8; i++) add([centre[0] + r * Math.cos((i * Math.PI) / 4), centre[1] + r * Math.sin((i * Math.PI) / 4)]);
	for (const a of areas) if (a.ring.every((q) => Math.hypot(q[0] - centre[0], q[1] - centre[1]) <= radius)) out.add(a.key);
	return [...out];
}

/** The middle of an area, for asking whether a loop went round it. */
const middle = (ring: P2[]): P2 => [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];

/** Lands whose middle a drawn loop goes round. */
export function landsInLasso(areas: PaintArea[], loop: P2[]): string[] {
	if (loop.length < 3) return [];
	return [...new Set(areas.filter((a) => inRing(middle(a.ring), loop)).map((a) => a.key))];
}

/** Bucket: the land clicked and every land joined to it by a shared border that has the same holder. */
export function bucketLands(areas: PaintArea[], start: string, holderOf: (key: string) => string | undefined): string[] {
	const ids = areas.map((a, i) => ({ id: String(i), ring: a.ring }));
	const topo = buildArcs(ids);
	const holder = holderOf(start);
	const seen = new Set<string>([start]);
	const queue = areas.map((a, i) => (a.key === start ? String(i) : "")).filter(Boolean);
	const visited = new Set(queue);
	while (queue.length) {
		for (const id of neighbours(topo, queue.pop()!)) {
			const key = areas[Number(id)].key;
			if (visited.has(id) || holderOf(key) !== holder) continue;
			visited.add(id);
			queue.push(id);
			seen.add(key);
		}
	}
	return [...seen];
}

export interface PaintInput {
	/** Lands the stroke touched. */
	lands: string[];
	/** Who they are given to; undefined means no one. */
	to?: string;
	/** The day painted at; undefined means no date. */
	day?: number;
	/** Who a land answers to now (at that day). */
	holderOf: (key: string) => string | undefined;
	/** Whether any event moves this land on some date. */
	hasHistory: (key: string) => boolean;
}

export interface PaintPlan {
	lands: string[];
	/** Lands the new holder sits under (or is): giving them to it would make a circle. */
	circular: string[];
	/** With no date, a land with a dated history can't be repainted: its latest change would still win. */
	dated: string[];
}

export function planPaint(i: PaintInput): PaintPlan {
	// The new holder and everything above it.
	const above = new Set<string>();
	for (let k = i.to; k && !above.has(k); k = i.holderOf(k)) above.add(k);
	const out: PaintPlan = { lands: [], circular: [], dated: [] };
	for (const land of new Set(i.lands)) {
		if (land === i.to) continue;
		if (above.has(land)) out.circular.push(land);
		else if (i.day === undefined && i.hasHistory(land)) out.dated.push(land);
		else if (i.holderOf(land) !== i.to) out.lands.push(land);
	}
	return out;
}
