import { boxOf, inRing, labelSpot, ringArea, type Box, type P2 } from "./geometry";

/** Where a relation line starts and ends, and how it bends: pure helpers for the map's lines between realms (Diplomacy and War modes). */

/** A point inside a ring even when it is concave: the middle of the widest stretch along a few horizontal cuts. */
export function insidePoint(ring: P2[]): P2 {
	const box = boxOf(ring);
	let best: { p: P2; w: number } | undefined;
	for (const f of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.1, 0.9]) {
		const y = box.y0 + (box.y1 - box.y0) * f;
		const xs: number[] = [];
		for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
			const [xi, yi] = ring[i];
			const [xj, yj] = ring[j];
			if (yi > y !== yj > y) xs.push(xi + ((y - yi) / (yj - yi)) * (xj - xi));
		}
		xs.sort((a, b) => a - b);
		for (let k = 0; k + 1 < xs.length; k += 2) {
			const w = xs[k + 1] - xs[k];
			if (!best || w > best.w) best = { p: [(xs[k] + xs[k + 1]) / 2, y], w };
		}
	}
	return best?.p ?? ring[0];
}

/** The point a realm's line is anchored at when it has no seat: deep inside its largest piece of land, never in the sea between pieces. */
export function anchorIn(rings: P2[][]): P2 | undefined {
	let big: P2[] | undefined;
	let area = -1;
	for (const r of rings) {
		if (r.length < 3) continue;
		const a = ringArea(r);
		if (a > area) {
			area = a;
			big = r;
		}
	}
	if (!big) return undefined;
	const p = labelSpot(big).p;
	return inRing(p, big) ? p : insidePoint(big);
}

/** Whether a point is on any of these pieces of land. */
export function onLand(p: P2, rings: P2[][]): boolean {
	return rings.some((r) => inRing(p, r));
}

/** The seat when it lies on the realm's land, else a point inside its largest piece. */
export function pickAnchor(seat: P2 | undefined, rings: P2[][]): P2 | undefined {
	return seat && onLand(seat, rings) ? seat : anchorIn(rings);
}

/** A gentle curve from a to b: a quadratic bend of `bend` times the length, to the left of a to b when positive. */
export function curveBetween(a: P2, b: P2, bend: number, steps = 20): P2[] {
	const mx = (a[0] + b[0]) / 2;
	const my = (a[1] + b[1]) / 2;
	const c: P2 = [mx - (b[1] - a[1]) * bend, my + (b[0] - a[0]) * bend];
	const out: P2[] = [];
	for (let i = 0; i <= steps; i++) {
		const t = i / steps;
		const u = 1 - t;
		out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
	}
	return out;
}

const BENDS = [0.12, -0.12, 0.24, -0.24, 0.36, -0.36, 0.48, -0.48];

/**
 * How much each line bends. A line that would run on top of an earlier one (about the same middle and direction, or the same
 * start heading the same way) takes the next bend in the order 0.12, -0.12, 0.24…, so parallel pairs part.
 */
export function spreadBends(lines: { a: P2; b: P2 }[]): number[] {
	const out: number[] = [];
	const ang = (l: { a: P2; b: P2 }) => Math.atan2(l.b[1] - l.a[1], l.b[0] - l.a[0]);
	for (let i = 0; i < lines.length; i++) {
		const l = lines[i];
		const len = Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]) || 1e-9;
		const taken = new Set<number>();
		for (let j = 0; j < i; j++) {
			const o = lines[j];
			const along = Math.abs(Math.sin(ang(l) - ang(o))) < 0.25;
			const olen = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]) || 1e-9;
			const mid = Math.hypot((l.a[0] + l.b[0] - o.a[0] - o.b[0]) / 2, (l.a[1] + l.b[1] - o.a[1] - o.b[1]) / 2);
			const same = (p: P2, q: P2) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-9;
			const shares = same(l.a, o.a) || same(l.a, o.b) || same(l.b, o.a) || same(l.b, o.b);
			if (along && (mid < Math.max(len, olen) * 0.2 || shares)) taken.add(out[j]);
		}
		out.push(BENDS.find((b) => !taken.has(b)) ?? BENDS[BENDS.length - 1]);
	}
	return out;
}

/** The part of a line from where it first leaves the land (the rings) on; the whole line when it never does or never starts on it. */
export function leaveLand(pts: P2[], rings: P2[][]): P2[] {
	if (pts.length < 2 || !onLand(pts[0], rings)) return pts;
	let i = 1;
	while (i < pts.length && onLand(pts[i], rings)) i++;
	if (i >= pts.length) return pts;
	let lo = pts[i - 1];
	let hi = pts[i];
	for (let k = 0; k < 10; k++) {
		const m: P2 = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2];
		if (onLand(m, rings)) lo = m;
		else hi = m;
	}
	return [hi, ...pts.slice(i)];
}

/** A line shortened at both ends to where it leaves the two realms' land; kept whole when nothing would be left of it. */
export function shortenToEdges(pts: P2[], from: P2[][], to: P2[][]): P2[] {
	const a = leaveLand(pts, from);
	const b = leaveLand([...a].reverse(), to).reverse();
	return b.length >= 2 && Math.hypot(b[b.length - 1][0] - b[0][0], b[b.length - 1][1] - b[0][1]) > 0 ? b : pts;
}

/** The first stretch of a line that stays inside the box (the line stops at the map's edge). */
export function stopAtBox(pts: P2[], box: Box): P2[] {
	const inside = (p: P2) => p[0] >= box.x0 && p[0] <= box.x1 && p[1] >= box.y0 && p[1] <= box.y1;
	const out: P2[] = [];
	for (let i = 0; i < pts.length; i++) {
		if (inside(pts[i])) {
			out.push(pts[i]);
			continue;
		}
		const p = out[out.length - 1];
		if (p) {
			const q = pts[i];
			let t = 1;
			for (const [k, lo, hi] of [[0, box.x0, box.x1], [1, box.y0, box.y1]] as const) {
				if (q[k] < lo) t = Math.min(t, (lo - p[k]) / (q[k] - p[k]));
				else if (q[k] > hi) t = Math.min(t, (hi - p[k]) / (q[k] - p[k]));
			}
			out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
		}
		break;
	}
	return out;
}
