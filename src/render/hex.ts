/** A grid of pointy-top hexes over a picture map: the geometry, with no Leaflet, so it is testable. Units are pixels. */

type Pt = [number, number];

/** Rows of hexes `w` wide sit this far apart. */
const rise = (w: number) => (w * Math.sqrt(3)) / 2;

/** The six corners of every hex needed to cover a picture, or nothing when there would be more than `most` of them. */
export function hexCells(width: number, height: number, w: number, most = 8000): Pt[][] {
	if (!(w > 0) || (width / w + 2) * (height / rise(w) + 2) > most) return [];
	const side = w / Math.sqrt(3);
	const out: Pt[][] = [];
	for (let row = 0; row * rise(w) < height + side; row++) {
		const y = row * rise(w);
		for (let x = row % 2 ? w / 2 : 0; x < width + w / 2; x += w) {
			out.push([[x, y - side], [x + w / 2, y - side / 2], [x + w / 2, y + side / 2], [x, y + side], [x - w / 2, y + side / 2], [x - w / 2, y - side / 2]]);
		}
	}
	return out;
}

/** The hex a point is in, as axial coordinates. */
function hexAt([x, y]: Pt, w: number): Pt {
	const r = y / rise(w);
	const q = x / w - r / 2;
	// Rounded in cube coordinates, where the three add up to nothing.
	let a = Math.round(q);
	let b = Math.round(r);
	const c = Math.round(-q - r);
	const [da, db, dc] = [Math.abs(a - q), Math.abs(b - r), Math.abs(c + q + r)];
	if (da > db && da > dc) a = -b - c;
	else if (db > dc) b = -a - c;
	return [a, b];
}

/** How many hexes a path crosses into, corner by corner of the path. */
export function hexSteps(path: Pt[], w: number): number {
	let n = 0;
	for (let i = 1; i < path.length; i++) {
		const [a, b] = [hexAt(path[i - 1], w), hexAt(path[i], w)];
		const [q, r] = [b[0] - a[0], b[1] - a[1]];
		n += (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;
	}
	return n;
}
