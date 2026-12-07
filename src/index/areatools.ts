/** Small changes to one area's outline. Pure: map units in and out. */
import type { P2 } from "./geometry";

const near = (a: P2, b: P2) => Math.abs(a[0] - b[0]) < 0.05 && Math.abs(a[1] - b[1]) < 0.05;

/** Corners rounded off (one pass of corner cutting), except those in `shared`: a border with a neighbour stays put. */
export function smoothRing(ring: P2[], shared: P2[] = []): P2[] {
	if (ring.length < 3) return ring;
	return ring.flatMap((p, i): P2[] => {
		if (shared.some((q) => near(p, q))) return [p];
		const at = (q: P2): P2 => [p[0] + (q[0] - p[0]) / 4, p[1] + (q[1] - p[1]) / 4];
		return [at(ring[(i - 1 + ring.length) % ring.length]), at(ring[(i + 1) % ring.length])];
	});
}

export const moveRing = (ring: P2[], dx: number, dy: number): P2[] => ring.map(([x, y]) => [x + dx, y + dy]);
