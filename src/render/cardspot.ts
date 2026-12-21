/** Where a hover card goes so it doesn't cover the thing it describes (no screen needed, so it can be tested). */

export interface SpotBox {
	left: number;
	right: number;
	top: number;
	bottom: number;
}

export interface Spot {
	left: number;
	top: number;
	placement: "right" | "left" | "below" | "above";
}

/**
 * Beside the item, on whichever side has the room, with its top at the item's. Undefined when neither
 * side can hold the card (a narrow screen), and the card goes above or below instead.
 */
export function cardBeside(r: SpotBox, cw: number, ch: number, vw: number, vh: number, gap = 10): Spot | undefined {
	const edge = 8;
	const rightRoom = vw - r.right - gap - edge;
	const leftRoom = r.left - gap - edge;
	if (rightRoom < cw && leftRoom < cw) return undefined;
	const right = rightRoom >= cw && rightRoom >= leftRoom;
	const top = Math.max(edge, Math.min(r.top - 8, vh - ch - edge));
	return right ? { left: r.right + gap, top, placement: "right" } : { left: r.left - gap - cw, top, placement: "left" };
}

/** Above or below the item, whichever side has more room (below on a tie), so the lanes it sits in stay in view. */
export function cardAboveOrBelow(r: SpotBox, cw: number, ch: number, vw: number, vh: number, gap = 10): Spot {
	const edge = 8;
	const below = vh - r.bottom - gap - edge;
	const above = r.top - gap - edge;
	const placement = below >= ch || below >= above ? "below" : "above";
	const top = placement === "below" ? r.bottom + gap : r.top - gap - ch;
	const left = Math.max(edge, Math.min(r.left + Math.min(r.right - r.left, 40) / 2 - 24, vw - cw - edge));
	return { left, top: Math.max(edge, Math.min(top, vh - ch - edge)), placement };
}
