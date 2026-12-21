// Pure layout helpers for the family tree and the lineage's labels: no DOM, so they are tested in dev/tests.ts.

/** A name short enough for a label on a band: what comes before the first comma ("Sir Roger Vane, 3rd Earl" → "Sir Roger Vane"), then at most `max` characters. */
export function shortName(name: string, max = 24): string {
	const head = name.split(",")[0].trim() || name;
	return head.length <= max ? head : head.slice(0, max - 1).trimEnd() + "…";
}

export interface CoupleSpan {
	key: number;
	/** Left edge of the card on the left, and of the card on the right. */
	ax: number;
	bx: number;
	/** The row the couple stands in (cards on one row share it). */
	row: number;
}

/**
 * Where each couple's link goes. A partner right beside their spouse is joined in the gap between the two cards
 * (level -1). One with other cards between them (a third or fourth marriage) is joined by a bracket under the
 * cards; brackets that share ground sit one below the other (levels 0, 1, 2…), the shorter one nearest the cards,
 * so no link runs behind a neighbour's card.
 */
export function coupleLevels(couples: CoupleSpan[], cardW: number, gapMax: number): Map<number, number> {
	const out = new Map<number, number>();
	const byRow = new Map<number, CoupleSpan[]>();
	for (const c of couples) {
		if (c.bx - (c.ax + cardW) <= gapMax) out.set(c.key, -1);
		else byRow.set(c.row, [...(byRow.get(c.row) ?? []), c]);
	}
	for (const list of byRow.values()) {
		list.sort((p, q) => p.bx - p.ax - (q.bx - q.ax) || p.ax - q.ax);
		const placed: { lo: number; hi: number; level: number }[] = [];
		for (const c of list) {
			const lo = c.ax + cardW / 2;
			const hi = c.bx + cardW / 2;
			let level = 0;
			for (const p of placed) if (p.lo <= hi && lo <= p.hi) level = Math.max(level, p.level + 1);
			placed.push({ lo, hi, level });
			out.set(c.key, level);
		}
	}
	return out;
}

/**
 * Families that hang their children from the same row each get their own height for the line along
 * (left to right by where it starts), so one parent's four marriages read as four groups of children, not one.
 * Returns how far down (0, 1, 2…) each family's line sits.
 */
export function busSteps(families: { key: number; ox: number; row: number }[]): Map<number, number> {
	const out = new Map<number, number>();
	const byRow = new Map<number, { key: number; ox: number }[]>();
	for (const f of families) byRow.set(f.row, [...(byRow.get(f.row) ?? []), f]);
	for (const list of byRow.values()) {
		list.sort((p, q) => p.ox - q.ox);
		list.forEach((f, i) => out.set(f.key, i));
	}
	return out;
}

export interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}

/**
 * How a tree opens. Everything fits when that stays readable; otherwise the cards keep a readable size and the
 * view is centred on the person's own family (them, their partners, children and parents), not on the whole drawing.
 */
export function openingView(all: Box, focus: Box, pane: { width: number; height: number }, readable = 0.8): { fit: boolean; k: number; cx: number; cy: number } {
	const padding = 30;
	const whole = Math.min((pane.width - padding * 2) / all.width, (pane.height - padding * 2) / all.height, 1);
	if (whole >= readable) return { fit: true, k: whole, cx: all.x + all.width / 2, cy: all.y + all.height / 2 };
	const k = Math.max(readable, Math.min(1, (pane.width - padding * 2) / focus.width));
	// Down the page, the whole drawing when it fits at that size (no empty band above a tree with no ancestors), else the family.
	const tall = all.height * k + padding * 2 <= pane.height;
	return { fit: false, k, cx: focus.x + focus.width / 2, cy: tall ? all.y + all.height / 2 : focus.y + focus.height / 2 };
}

/** Whether a name, with its dates when given, fits inside the part of a bar that's in view. */
export function nameFits(name: string, shownWidth: number, meta = ""): boolean {
	return name.length * 7 + 40 + (meta ? meta.length * 6 + 8 : 0) <= shownWidth;
}

export interface LabelPlan {
	/** Where the text starts (or ends, when `end`). */
	x: number;
	end: boolean;
	inside: boolean;
	name: string;
	meta: string;
}

/**
 * Where a bar's name goes so it is always readable and never off screen: inside the part in view when it fits, else
 * just after the bar, else just before it, else cut short inside. The dates and counts are dropped before the name is.
 */
export function labelPlan(o: { name: string; meta: string; left: number; width: number; h: number; viewLeft: number; viewRight: number }): LabelPlan {
	const right = o.left + o.width;
	const shownFrom = Math.max(o.left, o.viewLeft);
	const shownTo = Math.min(right, o.viewRight);
	const nameW = o.name.length * 7;
	const metaW = o.meta ? o.meta.length * 6 + 8 : 0;
	const inside = (meta: string, name = o.name): LabelPlan => ({ x: shownFrom + o.h + 4, end: false, inside: true, name, meta });
	if (nameFits(o.name, shownTo - shownFrom, o.meta)) return inside(o.meta);
	const after = o.viewRight - (right + 8);
	if (right + 8 >= o.viewLeft && after >= nameW) return { x: right + 8, end: false, inside: false, name: o.name, meta: after >= nameW + metaW ? o.meta : "" };
	if (nameFits(o.name, shownTo - shownFrom)) return inside("");
	const before = o.left - 8 - o.viewLeft;
	if (o.left <= o.viewRight && before >= nameW) return { x: o.left - 8, end: true, inside: false, name: o.name, meta: before >= nameW + metaW ? o.meta : "" };
	// No room anywhere: what fits inside, cut short (nothing when not even a few letters fit).
	const room = Math.floor((shownTo - shownFrom - o.h - 8) / 7);
	return inside("", room >= 4 ? o.name.slice(0, room - 1).trimEnd() + "…" : "");
}
