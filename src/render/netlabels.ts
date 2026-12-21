/** Where the names go on the Connections graph: pure, in screen pixels, so it can be tested without a browser. */

export type LabelSide = "below" | "above" | "right" | "left";

export interface LabelNode {
	key: string;
	/** Centre on screen, and the dot's radius there. */
	x: number;
	y: number;
	r: number;
	/** Wider label text, in pixels. */
	w: number;
	/** The bigger, the sooner it gets a name when room is short. */
	priority: number;
	/** Always gets a name (the picked note, the one under the pointer, the focus), even over others. */
	must?: boolean;
	/** Has no name unless it must: left out of the contest. */
	quiet?: boolean;
}

const SIDES: LabelSide[] = ["below", "above", "right", "left"];
const GAP = 3;

interface Box { x0: number; y0: number; x1: number; y1: number }

function boxFor(n: LabelNode, side: LabelSide, h: number): Box {
	switch (side) {
		case "below": return { x0: n.x - n.w / 2, x1: n.x + n.w / 2, y0: n.y + n.r + GAP, y1: n.y + n.r + GAP + h };
		case "above": return { x0: n.x - n.w / 2, x1: n.x + n.w / 2, y0: n.y - n.r - GAP - h, y1: n.y - n.r - GAP };
		case "right": return { x0: n.x + n.r + GAP, x1: n.x + n.r + GAP + n.w, y0: n.y - h / 2, y1: n.y + h / 2 };
		default: return { x0: n.x - n.r - GAP - n.w, x1: n.x - n.r - GAP, y0: n.y - h / 2, y1: n.y + h / 2 };
	}
}

const overlap = (a: Box, b: Box, pad: number) => a.x0 < b.x1 + pad && b.x0 < a.x1 + pad && a.y0 < b.y1 + pad && b.y0 < a.y1 + pad;

/** Whether a dot (circle) touches a box. */
function dotHits(n: { x: number; y: number; r: number }, b: Box): boolean {
	const cx = Math.max(b.x0, Math.min(n.x, b.x1));
	const cy = Math.max(b.y0, Math.min(n.y, b.y1));
	return (n.x - cx) ** 2 + (n.y - cy) ** 2 < n.r * n.r;
}

/**
 * Chooses which nodes get a name and on which side, best first: a name is kept only where its box touches no other
 * name and no dot. Names that must show are placed first and kept even when nothing is free (below, over the rest).
 * Returns key → side for the nodes that get a name.
 */
export function placeLabels(nodes: LabelNode[], h = 14, pad = 2): Map<string, LabelSide> {
	const out = new Map<string, LabelSide>();
	// A grid of the boxes and dots, so a thousand nodes do not mean a million comparisons.
	const cell = 80;
	const grid = new Map<string, Box[]>();
	const cellsOf = (b: Box) => {
		const keys: string[] = [];
		for (let cx = Math.floor((b.x0 - pad) / cell); cx <= Math.floor((b.x1 + pad) / cell); cx++) for (let cy = Math.floor((b.y0 - pad) / cell); cy <= Math.floor((b.y1 + pad) / cell); cy++) keys.push(`${cx},${cy}`);
		return keys;
	};
	const add = (b: Box) => {
		for (const k of cellsOf(b)) {
			const l = grid.get(k);
			if (l) l.push(b);
			else grid.set(k, [b]);
		}
	};
	const free = (b: Box) => {
		for (const k of cellsOf(b)) for (const o of grid.get(k) ?? []) if (overlap(b, o, pad)) return false;
		return true;
	};
	// Dots first: a name never sits on one (its own is outside by construction).
	const dotGrid = new Map<string, LabelNode[]>();
	for (const n of nodes) {
		const k = `${Math.floor(n.x / cell)},${Math.floor(n.y / cell)}`;
		const l = dotGrid.get(k);
		if (l) l.push(n);
		else dotGrid.set(k, [n]);
	}
	const dotFree = (b: Box, self: LabelNode) => {
		for (let cx = Math.floor((b.x0 - 40) / cell); cx <= Math.floor((b.x1 + 40) / cell); cx++) for (let cy = Math.floor((b.y0 - 40) / cell); cy <= Math.floor((b.y1 + 40) / cell); cy++) for (const d of dotGrid.get(`${cx},${cy}`) ?? []) if (d !== self && dotHits({ x: d.x, y: d.y, r: d.r + 1 }, b)) return false;
		return true;
	};
	const order = nodes.filter((n) => !n.quiet || n.must).sort((a, b) => Number(!!b.must) - Number(!!a.must) || b.priority - a.priority);
	for (const n of order) {
		let chose: LabelSide | undefined;
		for (const side of SIDES) {
			const b = boxFor(n, side, h);
			if (free(b) && dotFree(b, n)) {
				chose = side;
				add(b);
				break;
			}
		}
		if (!chose && n.must) {
			chose = "below";
			add(boxFor(n, "below", h));
		}
		if (chose) out.set(n.key, chose);
	}
	return out;
}

/** Where the text sits against its dot (the dot is at 0,0; the baseline is the y). */
export function labelAnchor(side: LabelSide, r: number, h = 14): { x: number; y: number; anchor: "start" | "middle" | "end" } {
	const base = h - 3;
	switch (side) {
		case "below": return { x: 0, y: r + GAP + base, anchor: "middle" };
		case "above": return { x: 0, y: -(r + GAP + 3), anchor: "middle" };
		case "right": return { x: r + GAP, y: h / 2 - 3, anchor: "start" };
		default: return { x: -(r + GAP), y: h / 2 - 3, anchor: "end" };
	}
}

/** A name that fits a label: long ones are cut with an ellipsis (the whole name is in the hover card). */
export function shortName(name: string, max = 26): string {
	return name.length <= max ? name : `${name.slice(0, max - 1).trimEnd()}…`;
}

/** Pixels a name takes at the label's size (an estimate: close enough to keep names apart). */
export function nameWidth(text: string, fontPx = 11): number {
	return Math.ceil(text.length * fontPx * 0.56) + 4;
}

/** How much a note earns a name: well-tied notes, societies and important notes first. */
export function labelPriority(degree: number, isCulture: boolean, importance: number): number {
	return degree + (isCulture ? 6 : 0) + importance * 0.5;
}
