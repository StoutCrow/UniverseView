/**
 * Tie lines in the Files panel. Rows sit one above another, so curves between them would lie on top of
 * each other: each kind of tie gets its own coloured rail to the right of the names instead, grown out
 * from the row under the pointer, with its name tagged beside every row it reaches.
 */
import type { Bond, BondKind } from "../index/bonds";
import { el, svg } from "../render/common";

const LANE = 14;
const TURN = 8;

export interface Rails {
	overlay: HTMLElement;
	layer: SVGElement;
	box: DOMRect;
	node: Element;
	bonds: Bond[];
	labels: Record<BondKind, string>;
	ms: number;
	light: (row: Element, kind: BondKind) => void;
	name: (key: string) => string;
}

/** A tie as every view draws it: it grows out, a bright bead runs along it, and a dot lands on what it reaches. */
export function strand(layer: SVGElement, d: string, kind: BondKind, x: number, y: number, delay: number, ms: number) {
	const line = svg("path", { class: `uv-strand is-${kind}`, d, pathLength: 1 }, layer);
	line.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: ms, delay, easing: "cubic-bezier(0.3, 0.7, 0.2, 1)", fill: "backwards" });
	const pulse = svg("path", { class: `uv-strand-pulse is-${kind}`, d, pathLength: 1 }, layer);
	pulse.animate([{ strokeDashoffset: 0.08 }, { strokeDashoffset: -1 }], { duration: ms * 2.2, delay: delay + ms, iterations: 2, easing: "ease-in-out" });
	const dot = svg("circle", { class: `uv-strand-dot is-${kind}`, cx: x, cy: y, r: 3.5 }, layer);
	dot.animate([{ transform: "scale(0)" }, { transform: "scale(1.8)", offset: 0.7 }, { transform: "scale(1)" }], { duration: 260, delay: delay + ms * 0.8, fill: "backwards" });
}

/** The name of a tie, beside what it reaches. */
export function tagPill(parent: HTMLElement, kind: BondKind, text: string, delay: number) {
	const pill = el("span", { cls: `uv-strand-tag is-${kind}`, text }, parent);
	pill.animate([{ opacity: 0, translate: "-6px 0" }, { opacity: 1, translate: "0 0" }], { duration: 200, delay, easing: "ease-out", fill: "backwards" });
	return pill;
}

/** Where a row's words end: the name box stretches across the row, so measure what is in it. */
function textEnd(row: Element): number {
	const name = row.querySelector(".universeview-dash-row-name");
	if (!name) return row.getBoundingClientRect().left;
	const range = row.ownerDocument.createRange();
	range.selectNodeContents(name);
	let end = range.getBoundingClientRect().right;
	for (const extra of Array.from(row.querySelectorAll(".universeview-dash-issue, .uv-wax"))) {
		end = Math.max(end, extra.getBoundingClientRect().right);
	}
	return end;
}

/** Draws the rails; returns the names of what has no row to reach. */
export function drawRails({ overlay, layer, box, node, bonds, labels, ms, light, name }: Rails): string[] {
	const list = node.parentElement;
	if (!list) return [];
	const rows = Array.from(list.querySelectorAll<HTMLElement>(".universeview-dash-row[data-path]"));
	// What the tree actually shows: a row scrolled under the search box is not on screen.
	let scroller: Element | null = list;
	while (scroller && !(scroller.scrollHeight > scroller.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
	const shown = scroller?.getBoundingClientRect();
	const [roof, floor] = [Math.max(box.top, shown?.top ?? box.top), Math.min(box.bottom, shown?.bottom ?? box.bottom)];
	const inView = (r: DOMRect) => r.height > 0 && r.top + r.height / 2 > roof && r.top + r.height / 2 < floor;
	const byKey = new Map<string, HTMLElement>();
	for (const row of rows) byKey.set(row.dataset.hover ?? row.dataset.path ?? "", row);

	interface End { row: HTMLElement; start: Element; bond: Bond; inside: number }
	const ends: End[] = [];
	const missing: string[] = [];
	for (const bond of bonds) {
		let row = byKey.get(bond.to);
		let inside = 0;
		if (!row) {
			// In a closed folder: the rail ends at the deepest folder that holds it.
			row = rows.filter((r) => r.hasClass("is-folder") && bond.to.startsWith(`${r.dataset.path}/`)).pop();
			inside = 1;
		}
		// A chain or a tier of vassals starts some links from another row than the one pointed at.
		const start = bond.from === (node as HTMLElement).dataset.hover ? node : byKey.get(bond.from);
		if (row && row === start) continue;
		if (!row || !start || !inView(row.getBoundingClientRect()) || !inView(start.getBoundingClientRect())) {
			missing.push(name(!start || !inView(start.getBoundingClientRect()) ? bond.from : bond.to));
			continue;
		}
		const same = ends.find((x) => x.row === row && x.bond.kind === bond.kind);
		if (same) same.inside += inside;
		else ends.push({ row, start, bond, inside });
	}
	if (!ends.length) return missing;

	const source = node.getBoundingClientRect();
	const kinds = [...new Set(ends.map((x) => x.bond.kind))];
	const ys = ends.flatMap((x) => [x.start, x.row]).map((r) => r.getBoundingClientRect().top);
	const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
	// Clear of every name the rails pass, but inside the panel.
	const widest = Math.max(...rows.filter((r) => { const t = r.getBoundingClientRect().top; return t >= top && t <= bottom; }).map(textEnd));
	const first = Math.max(40, Math.min(widest - box.left + 22, box.width - 110 - kinds.length * LANE));
	const tagAt = first + (kinds.length - 1) * LANE + 10;

	const tags = new Map<HTMLElement, HTMLElement>();
	const far = Math.max(1, ...ends.map((x) => Math.abs(x.row.getBoundingClientRect().top - source.top)));
	for (const { row, start, bond, inside } of ends) {
		light(row, bond.kind);
		if (start !== node) light(start, bond.kind);
		const s = start.getBoundingClientRect();
		const r = row.getBoundingClientRect();
		const lane = kinds.indexOf(bond.kind);
		const x = first + lane * LANE;
		// Each kind leaves the source a little above or below the next, so none hides another.
		const from = s.top + s.height / 2 - box.top + (lane - (kinds.length - 1) / 2) * 4;
		const to = r.top + r.height / 2 - box.top;
		const way = to > from ? 1 : -1;
		const turn = Math.min(TURN, Math.abs(to - from) / 2);
		const tx = textEnd(row) - box.left + 8;
		const d = `M${textEnd(start) - box.left + 8},${from} H${x - turn} Q${x},${from} ${x},${from + way * turn} V${to - way * turn} Q${x},${to} ${x - turn},${to} H${tx}`;
		const delay = bond.step * 160 + (Math.abs(r.top - source.top) / far) * ms * 0.4;

		strand(layer, d, bond.kind, tx, to, delay, ms);

		let tag = tags.get(row);
		if (!tag) {
			tag = el("div", { cls: "uv-strand-tags" }, overlay);
			tag.setCssStyles({ left: `${tagAt}px`, top: `${to}px` });
			tags.set(row, tag);
		}
		tagPill(tag, bond.kind, inside ? `${labels[bond.kind]} · ${inside} inside` : labels[bond.kind], delay + ms * 0.8);
	}
	return missing;
}
