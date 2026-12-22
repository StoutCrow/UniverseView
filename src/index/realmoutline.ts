/**
 * The realm tree as an outline, by kind: independent groups first, then what answers to each, then the lands lying
 * inside it. People never appear as nodes (a ruler is only the holder shown on a node). Pure: no Obsidian, so the
 * order, the counts, the filter and the keyboard moves are tested in node.
 */
import type { RealmTree } from "./realms";

export interface OutlineRow {
	key: string;
	depth: number;
	/** The parent row's key (none for a top row). */
	parent?: string;
	/** Rows directly below that this outline can show (after the filter). */
	kids: number;
	open: boolean;
	/** Geography (a continent, an island, a forest): it lies in its parent rather than answering to it. */
	land: boolean;
	/** Shown only for the rows above a match. */
	context: boolean;
	/** Direct: what answers to it, and what lies inside it. `below`: everything under it. */
	answers: number;
	lies: number;
	below: number;
}

export interface OutlineSection {
	/** Independent groups (they answer to nobody), then top-level lands that nobody rules. */
	id: "independent" | "lands";
	rows: OutlineRow[];
}

export interface OutlineOptions {
	/** Whether a note is in the folder being looked at. */
	inScope?: (key: string) => boolean;
	/** Set while a filter is typed: only matches (and the rows above them) show, every row open. */
	matches?: (key: string) => boolean;
	/** Rows folded shut. */
	closed?: Set<string>;
	/** Land that nothing marks as a title (a place with no tier and nobody holding it): it goes with the geography. */
	isLand?: (key: string) => boolean;
}

/** A node's direct children, those that answer to it first and the lands lying inside it after, each in rank order. */
export function splitChildren(tree: RealmTree, key: string, isLand: (key: string) => boolean = () => false): { answers: string[]; lies: string[] } {
	const kids = tree.nodes.get(key)?.children ?? [];
	const land = (k: string) => tree.nodes.get(k)?.nature === "region" || isLand(k);
	return { answers: kids.filter((k) => !land(k)), lies: kids.filter(land) };
}

/** The outline, section by section, top to bottom. */
export function outline(tree: RealmTree, o: OutlineOptions = {}): OutlineSection[] {
	const inScope = o.inScope ?? (() => true);
	const closed = o.closed ?? new Set<string>();
	const filtering = !!o.matches;
	const isLand = (k: string) => tree.nodes.get(k)?.nature === "region" || !!o.isLand?.(k);
	const kidsOf = (k: string) => {
		const s = splitChildren(tree, k, isLand);
		return { answers: s.answers.filter(inScope), lies: s.lies.filter(inScope) };
	};
	const countBelow = (k: string, seen = new Set<string>()): number => {
		if (seen.has(k)) return 0;
		seen.add(k);
		const c = kidsOf(k);
		return [...c.answers, ...c.lies].reduce((n, x) => n + 1 + countBelow(x, seen), 0);
	};
	// With a filter: does this node or anything under it match?
	const anyMatch = (k: string, seen = new Set<string>()): boolean => {
		if (seen.has(k)) return false;
		seen.add(k);
		const c = kidsOf(k);
		return !!o.matches?.(k) || [...c.answers, ...c.lies].some((x) => anyMatch(x, seen));
	};
	const seen = new Set<string>();
	const walk = (k: string, depth: number, parent: string | undefined, out: OutlineRow[]) => {
		if (seen.has(k) || depth > 12 || (filtering && !anyMatch(k))) return;
		seen.add(k);
		const c = kidsOf(k);
		const shown = [...c.answers, ...c.lies].filter((x) => !filtering || anyMatch(x));
		const open = filtering || !closed.has(k);
		out.push({ key: k, depth, parent, kids: shown.length, open, land: isLand(k), context: filtering && !o.matches!(k), answers: c.answers.length, lies: c.lies.length, below: countBelow(k) });
		if (open) for (const x of shown) walk(x, depth + 1, k, out);
	};
	// A top row with nothing under it and no holder says nothing yet: left out, as before.
	const roots = tree.roots.filter((k) => inScope(k) && !!(tree.nodes.get(k)?.children.length || tree.nodes.get(k)?.holder));
	const sections: OutlineSection[] = [];
	for (const [id, land] of [["independent", false], ["lands", true]] as const) {
		const rows: OutlineRow[] = [];
		for (const k of roots) if (isLand(k) === land) walk(k, 0, undefined, rows);
		if (rows.length) sections.push({ id, rows });
	}
	return sections;
}

/** What a key press does in a tree of visible rows. */
export interface TreeMove {
	focus?: string;
	/** Open or fold this row. */
	toggle?: { key: string; open: boolean };
	select?: string;
}

/** Arrow keys, Home, End, Enter and Space on the visible rows, top to bottom (the WAI-ARIA tree pattern). */
export function treeMove(rows: Pick<OutlineRow, "key" | "depth" | "kids" | "open">[], from: string, key: string): TreeMove {
	const i = rows.findIndex((r) => r.key === from);
	if (i < 0) return rows.length ? { focus: rows[0].key } : {};
	const r = rows[i];
	switch (key) {
		case "ArrowDown": return i + 1 < rows.length ? { focus: rows[i + 1].key } : {};
		case "ArrowUp": return i > 0 ? { focus: rows[i - 1].key } : {};
		case "Home": return { focus: rows[0].key };
		case "End": return { focus: rows[rows.length - 1].key };
		case "ArrowRight":
			if (r.kids && !r.open) return { toggle: { key: r.key, open: true } };
			return r.kids && i + 1 < rows.length ? { focus: rows[i + 1].key } : {};
		case "ArrowLeft": {
			if (r.kids && r.open) return { toggle: { key: r.key, open: false } };
			for (let j = i - 1; j >= 0; j--) if (rows[j].depth < r.depth) return { focus: rows[j].key };
			return {};
		}
		case "Enter":
		case " ": return { select: r.key };
		default: return {};
	}
}
