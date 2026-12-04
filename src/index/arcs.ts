// Shared arcs (spec 5.2 §4.5): every border between two lands as one line, kept once.
//
// Derived from the rings the notes store (the `territory:` format does not change): each ring is cut
// where the lands on its far side change, and each run of points that two rings share becomes one arc
// that both use (one forwards, one backwards). A land's ring is its arcs joined end to end, so anything
// done to an arc (roughening it, dragging it) changes both lands alike: they can't gap or overlap there.
//
// Pure, and doesn't change its input. Brief 6 (painting) edits borders through `ringOf` and `editArcs`.

import type { P2 } from "./geometry";

/** One ring's use of an arc: `reversed` when it runs against the arc's stored order. */
export interface ArcUse {
	ring: string;
	reversed: boolean;
}

/**
 * A run of border. Open arcs run from one junction to the next, both ends included; a closed arc is a
 * whole ring that meets no other (an island), its first point not repeated at the end.
 * Two users running opposite ways are neighbours across it; the same way, one lies inside the other
 * along it (a barony in its county's corner). One user: nothing else drawn there (a coast, or a
 * border whose neighbour doesn't share its corners).
 */
export interface Arc {
	id: number;
	points: P2[];
	closed: boolean;
	uses: ArcUse[];
	/** The vertices it starts and ends on (the same for a closed arc), for joining arcs into lines. */
	from: number;
	to: number;
}

export interface Topology {
	arcs: Arc[];
	/** Each ring as its arcs in order (in the ring's own direction). */
	rings: Map<string, { arc: number; reversed: boolean }[]>;
}

/**
 * The shared arcs of these rings. Corners closer than `eps` count as one (keep it tiny: a larger one
 * moves fills away from the corners Reshape edits), and a corner lying on another ring's edge (within
 * `eps`) cuts that edge, so a land meeting the middle of a neighbour's edge still shares the border.
 */
export function buildArcs(input: { id: string; ring: P2[] }[], eps = 1e-9): Topology {
	// 1. Corners as vertex numbers, those within eps of each other merged (a grid of eps-sized cells).
	const verts: P2[] = [];
	const cellOf = (v: number) => Math.floor(v / (eps || 1e-12));
	const snapGrid = new Map<string, number[]>();
	const vertexOf = (p: P2): number => {
		const cx = cellOf(p[0]);
		const cy = cellOf(p[1]);
		for (let i = cx - 1; i <= cx + 1; i++) {
			for (let j = cy - 1; j <= cy + 1; j++) {
				for (const v of snapGrid.get(`${i},${j}`) ?? []) if (Math.abs(verts[v][0] - p[0]) <= eps && Math.abs(verts[v][1] - p[1]) <= eps) return v;
			}
		}
		verts.push([p[0], p[1]]);
		const k = `${cx},${cy}`;
		const list = snapGrid.get(k);
		if (list) list.push(verts.length - 1);
		else snapGrid.set(k, [verts.length - 1]);
		return verts.length - 1;
	};
	const rings: { id: string; vs: number[] }[] = [];
	for (const { id, ring } of input) {
		let vs = ring.map(vertexOf).filter((v, i, a) => v !== a[(i - 1 + a.length) % a.length] || a.length === 1);
		if (vs.length < 3) continue;
		// One winding for all (positive area), so neighbours always run opposite ways along a shared arc.
		if (signedArea(vs.map((v) => verts[v])) < 0) vs = vs.reverse();
		rings.push({ id, vs });
	}

	// 2. A corner lying on another ring's edge is put into that edge.
	const bucket = edgeBucket(rings, verts);
	for (const r of rings) {
		const out: number[] = [];
		const n = r.vs.length;
		for (let i = 0; i < n; i++) {
			const a = r.vs[i];
			const b = r.vs[(i + 1) % n];
			out.push(a);
			const on: { v: number; t: number }[] = [];
			for (const v of bucket.near(verts[a], verts[b])) {
				if (v === a || v === b) continue;
				const t = onSegment(verts[v], verts[a], verts[b], eps);
				if (t !== null) on.push({ v, t });
			}
			on.sort((x, y) => x.t - y.t);
			for (const h of on) if (out[out.length - 1] !== h.v) out.push(h.v);
		}
		r.vs = out.filter((v, i, a) => v !== a[(i + 1) % a.length]);
	}

	// 3. Junctions: a vertex with more than two neighbours, or where the rings along the border change.
	const edgeKey = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);
	const owners = new Map<string, Set<string>>();
	const around = new Map<number, Set<number>>();
	for (const r of rings) {
		const n = r.vs.length;
		for (let i = 0; i < n; i++) {
			const a = r.vs[i];
			const b = r.vs[(i + 1) % n];
			const k = edgeKey(a, b);
			const o = owners.get(k);
			if (o) o.add(r.id);
			else owners.set(k, new Set([r.id]));
			for (const [x, y] of [[a, b], [b, a]]) {
				const s = around.get(x);
				if (s) s.add(y);
				else around.set(x, new Set([y]));
			}
		}
	}
	const junction = new Set<number>();
	for (const [v, s] of around) if (s.size > 2) junction.add(v);
	const sameSet = (x: Set<string>, y: Set<string>) => x.size === y.size && [...x].every((k) => y.has(k));
	for (const r of rings) {
		const n = r.vs.length;
		for (let i = 0; i < n; i++) {
			const prev = owners.get(edgeKey(r.vs[(i - 1 + n) % n], r.vs[i]))!;
			const next = owners.get(edgeKey(r.vs[i], r.vs[(i + 1) % n]))!;
			if (!sameSet(prev, next)) junction.add(r.vs[i]);
		}
	}

	// 4. Each ring cut at its junctions; runs that are the same (either way round) become one arc.
	const arcs: Arc[] = [];
	const byKey = new Map<string, number>();
	const out = new Map<string, { arc: number; reversed: boolean }[]>();
	const use = (r: { id: string }, run: number[], closed: boolean) => {
		const back = closed ? rotateMin([...run].reverse()) : [...run].reverse();
		const fwd = closed ? rotateMin(run) : run;
		const reversed = lessThan(back, fwd);
		const stored = reversed ? back : fwd;
		const key = (closed ? "c:" : "o:") + stored.join(",");
		let id = byKey.get(key);
		if (id === undefined) {
			id = arcs.length;
			byKey.set(key, id);
			arcs.push({ id, points: stored.map((v) => verts[v]), closed, uses: [], from: stored[0], to: closed ? stored[0] : stored[stored.length - 1] });
		}
		arcs[id].uses.push({ ring: r.id, reversed });
		out.get(r.id)!.push({ arc: id, reversed });
	};
	for (const r of rings) {
		out.set(r.id, []);
		const n = r.vs.length;
		const start = r.vs.findIndex((v) => junction.has(v));
		if (start < 0) {
			use(r, r.vs, true);
			continue;
		}
		let run = [r.vs[start]];
		for (let k = 1; k <= n; k++) {
			const v = r.vs[(start + k) % n];
			run.push(v);
			if (junction.has(v)) {
				use(r, run, false);
				run = [v];
			}
		}
	}
	return { arcs, rings: out };
}

/**
 * A ring rebuilt from its arcs: as stored, or with each arc's points from `pointsOf` (roughened, or
 * dragged by an edit). Without `pointsOf` it is the input ring (up to where it starts, its winding and
 * any corners added where a neighbour's corner met its edge).
 */
export function ringOf(topo: Topology, id: string, pointsOf: (arc: Arc) => P2[] = (a) => a.points): P2[] {
	const uses = topo.rings.get(id);
	if (!uses) return [];
	const out: P2[] = [];
	for (const u of uses) {
		const arc = topo.arcs[u.arc];
		const pts = pointsOf(arc);
		const run = u.reversed ? [...pts].reverse() : pts;
		// An open arc's last point is the next arc's first.
		for (let i = 0; i < (arc.closed ? run.length : run.length - 1); i++) out.push(run[i]);
	}
	return out;
}

/** Every ring that changes when these arcs take new points, rebuilt: moving a border moves both lands. */
export function editArcs(topo: Topology, changed: Map<number, P2[]>): Map<string, P2[]> {
	const touched = new Set<string>();
	for (const id of changed.keys()) for (const u of topo.arcs[id]?.uses ?? []) touched.add(u.ring);
	const out = new Map<string, P2[]>();
	for (const r of touched) out.set(r, ringOf(topo, r, (a) => changed.get(a.id) ?? a.points));
	return out;
}

/** The rings sharing a border with this one. */
export function neighbours(topo: Topology, id: string): Set<string> {
	const out = new Set<string>();
	for (const u of topo.rings.get(id) ?? []) for (const o of topo.arcs[u.arc].uses) if (o.ring !== id) out.add(o.ring);
	return out;
}

/** The arcs two rings share. */
export function arcsBetween(topo: Topology, a: string, b: string): Arc[] {
	return (topo.rings.get(a) ?? []).map((u) => topo.arcs[u.arc]).filter((arc, i, all) => all.indexOf(arc) === i && arc.uses.some((u) => u.ring === b));
}

/**
 * Arcs grouped by a class (realm edge, land edge, coast…: `classOf` decides; undefined leaves an arc
 * out), each class's arcs joined end to end into as few lines as possible. A line that comes back to
 * where it started repeats its first point at the end.
 */
export function linesByClass(topo: Topology, classOf: (arc: Arc) => string | undefined, pointsOf: (arc: Arc) => P2[] = (a) => a.points): Map<string, P2[][]> {
	const groups = new Map<string, Arc[]>();
	for (const a of topo.arcs) {
		const c = classOf(a);
		if (c === undefined) continue;
		const g = groups.get(c);
		if (g) g.push(a);
		else groups.set(c, [a]);
	}
	const out = new Map<string, P2[][]>();
	for (const [c, list] of groups) {
		const lines: P2[][] = [];
		const ends = new Map<number, Arc[]>();
		for (const a of list) {
			if (a.closed) continue;
			for (const v of [a.from, a.to]) {
				const l = ends.get(v);
				if (l) l.push(a);
				else ends.set(v, [a]);
			}
		}
		const done = new Set<number>();
		// Walks on from an end through every arc of the class meeting it there, as long as only one does.
		const walk = (first: Arc, from: number) => {
			let pts = forward(first, from, pointsOf);
			done.add(first.id);
			let at = first.from === from ? first.to : first.from;
			for (;;) {
				const next = (ends.get(at) ?? []).filter((a) => !done.has(a.id));
				if (next.length !== 1 || (ends.get(at) ?? []).length !== 2) break;
				const a = next[0];
				done.add(a.id);
				pts = pts.concat(forward(a, at, pointsOf).slice(1));
				at = a.from === at ? a.to : a.from;
			}
			lines.push(pts);
		};
		// Lines with ends first (starting where an end isn't shared by exactly two arcs), then loops.
		for (const a of list) {
			if (a.closed || done.has(a.id)) continue;
			if ((ends.get(a.from) ?? []).length !== 2) walk(a, a.from);
			else if ((ends.get(a.to) ?? []).length !== 2) walk(a, a.to);
		}
		for (const a of list) {
			if (done.has(a.id)) continue;
			if (a.closed) {
				done.add(a.id);
				const p = pointsOf(a);
				lines.push([...p, p[0]]);
			} else walk(a, a.from);
		}
		out.set(c, lines);
	}
	return out;
}

/** An arc's points starting from vertex `from`. */
function forward(a: Arc, from: number, pointsOf: (arc: Arc) => P2[]): P2[] {
	const p = pointsOf(a);
	return a.from === from ? p : [...p].reverse();
}

function signedArea(ring: P2[]): number {
	let s = 0;
	for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) s += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
	return s / 2;
}

/** How far along a→b the point p lies (strictly between, within eps of the line), else null. */
function onSegment(p: P2, a: P2, b: P2, eps: number): number | null {
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	const len2 = dx * dx + dy * dy;
	if (!len2) return null;
	const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2;
	if (t <= 0 || t >= 1) return null;
	const ex = a[0] + t * dx - p[0];
	const ey = a[1] + t * dy - p[1];
	return ex * ex + ey * ey <= eps * eps ? t : null;
}

/** A grid of all corners, sized to the average edge, to find the corners near an edge quickly. */
function edgeBucket(rings: { vs: number[] }[], verts: P2[]) {
	let total = 0;
	let count = 0;
	for (const r of rings) {
		for (let i = 0; i < r.vs.length; i++) {
			const a = verts[r.vs[i]];
			const b = verts[r.vs[(i + 1) % r.vs.length]];
			total += Math.hypot(b[0] - a[0], b[1] - a[1]);
			count++;
		}
	}
	const size = total / Math.max(1, count) || 1;
	const grid = new Map<string, number[]>();
	const used = new Set<number>();
	for (const r of rings) for (const v of r.vs) used.add(v);
	for (const v of used) {
		const k = `${Math.floor(verts[v][0] / size)},${Math.floor(verts[v][1] / size)}`;
		const l = grid.get(k);
		if (l) l.push(v);
		else grid.set(k, [v]);
	}
	return {
		*near(a: P2, b: P2): Generator<number> {
			const x0 = Math.floor(Math.min(a[0], b[0]) / size);
			const x1 = Math.floor(Math.max(a[0], b[0]) / size);
			const y0 = Math.floor(Math.min(a[1], b[1]) / size);
			const y1 = Math.floor(Math.max(a[1], b[1]) / size);
			// A very long edge across a fine grid: look at every corner instead of every cell.
			if ((x1 - x0 + 1) * (y1 - y0 + 1) > used.size) {
				yield* used;
				return;
			}
			for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) yield* grid.get(`${i},${j}`) ?? [];
		},
	};
}

/** A closed run started at its smallest vertex, so the same loop always reads the same. */
function rotateMin(run: number[]): number[] {
	let m = 0;
	for (let i = 1; i < run.length; i++) if (run[i] < run[m]) m = i;
	return [...run.slice(m), ...run.slice(0, m)];
}

function lessThan(a: number[], b: number[]): boolean {
	for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] < b[i];
	return a.length < b.length;
}
