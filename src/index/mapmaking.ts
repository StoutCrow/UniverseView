/**
 * Map making on image maps: land cover (forest, desert, mountains… painted over the picture), free
 * lettering (seas, mountain ranges, regions, curved along a drawn line) and markers (ruins, mines,
 * shrines… without a place note each). All three live in the map note's own frontmatter, beside its
 * sticky notes (`annotations:`), under keys of their own so the map-note tools never mistake one for a line:
 *
 *   land-cover: [{ kind: forest, points: "x,y x,y …", holes: ["x,y …"] }]
 *   map-labels: [{ kind: sea, text: The North Sea, points: "x,y x,y …", size: 1 }]
 *   markers:    [{ kind: battlefield, at: "x,y", name: Bosworth Field, text: …, note: "[[Bosworth Field]]" }]
 *
 * Points are the picture's pixels from its top-left, as everywhere else on image maps. Pure: no Obsidian, no Leaflet.
 */
import polygonClipping from "polygon-clipping";
import { inRing, ringArea, type P2 } from "./geometry";
import { smoothLine } from "./ribbon";
import { readPoints, writePoints } from "./reader";

export const MAPMAKING_MODULE = "mapmaking";
export const COVER_KEY = "land-cover";
export const LABELS_KEY = "map-labels";
export const MARKERS_KEY = "markers";

/** The little pictures scattered over an area of land cover (drawn by the map, in a 20×20 tile). */
export type Glyph = "tree" | "palm" | "dune" | "grass" | "tuft" | "reed" | "peak" | "hill" | "field" | "ice";

export interface CoverKind {
	id: string;
	label: string;
	/** The area's wash, over the user's picture (the same in light and dark mode: it's on the map). */
	color: string;
	glyph: Glyph;
}

export const COVER_KINDS: CoverKind[] = [
	{ id: "forest", label: "Forest", color: "#3f7a3a", glyph: "tree" },
	{ id: "jungle", label: "Jungle", color: "#1f6b45", glyph: "palm" },
	{ id: "farmland", label: "Farmland", color: "#b5a24a", glyph: "field" },
	{ id: "steppe", label: "Steppe", color: "#a8a45c", glyph: "grass" },
	{ id: "desert", label: "Desert", color: "#d2a65a", glyph: "dune" },
	{ id: "swamp", label: "Swamp", color: "#56704a", glyph: "reed" },
	{ id: "hills", label: "Hills", color: "#8c7a52", glyph: "hill" },
	{ id: "mountains", label: "Mountains", color: "#7b7166", glyph: "peak" },
	{ id: "tundra", label: "Tundra", color: "#8fa39a", glyph: "tuft" },
	{ id: "ice", label: "Ice", color: "#c9dde6", glyph: "ice" },
];

export const coverKind = (id: string): CoverKind | undefined => COVER_KINDS.find((k) => k.id === id);

export interface CoverArea {
	kind: string;
	ring: P2[];
	holes: P2[][];
}

export interface LabelKind {
	id: string;
	label: string;
	/** Letter height as a share of the picture's longer side, at size 1. */
	size: number;
	/** Written in spaced capitals (the CSS matches: styles-mapmaking.css). */
	caps: boolean;
	/** Space between letters, in letter heights. */
	spacing: number;
}

export const LABEL_KINDS: LabelKind[] = [
	{ id: "sea", label: "Sea or ocean", size: 0.022, caps: false, spacing: 0.3 },
	{ id: "range", label: "Mountain range", size: 0.014, caps: true, spacing: 0.4 },
	{ id: "region", label: "Region", size: 0.018, caps: true, spacing: 0.3 },
	{ id: "forest", label: "Forest or wood", size: 0.012, caps: false, spacing: 0.1 },
	{ id: "river", label: "River or lake", size: 0.008, caps: false, spacing: 0.1 },
	{ id: "other", label: "Other name", size: 0.011, caps: false, spacing: 0.05 },
];

/** About how wide a label's text runs at letter height `h` (a guess from average letter widths). */
export function naturalWidth(kind: string, text: string, h: number): number {
	const k = labelKind(kind);
	return text.length * h * (k.caps ? 0.72 : 0.52) + Math.max(0, text.length - 1) * k.spacing * h;
}

export const labelKind = (id: string): LabelKind => LABEL_KINDS.find((k) => k.id === id) ?? LABEL_KINDS[LABEL_KINDS.length - 1];

export const LABEL_SIZES: [string, string][] = [["0.6", "Small"], ["1", "Medium"], ["1.6", "Large"], ["2.4", "Huge"]];

export interface MapLabel {
	kind: string;
	text: string;
	points: P2[];
	size: number;
}

export interface MarkerKind {
	id: string;
	label: string;
	/** A Lucide icon Obsidian ships. */
	icon: string;
}

export const MARKER_KINDS: MarkerKind[] = [
	{ id: "ruin", label: "Ruin", icon: "castle" },
	{ id: "battlefield", label: "Battlefield", icon: "swords" },
	{ id: "mine", label: "Mine", icon: "pickaxe" },
	{ id: "shrine", label: "Shrine", icon: "flame" },
	{ id: "port", label: "Port", icon: "anchor" },
	{ id: "cave", label: "Cave", icon: "mountain" },
	{ id: "camp", label: "Camp", icon: "tent" },
	{ id: "tower", label: "Tower", icon: "tower-control" },
	{ id: "danger", label: "Danger", icon: "skull" },
	{ id: "treasure", label: "Treasure", icon: "gem" },
	{ id: "wonder", label: "Wonder", icon: "star" },
	{ id: "other", label: "Other", icon: "map-pin" },
];

export const markerKind = (id: string): MarkerKind => MARKER_KINDS.find((k) => k.id === id) ?? MARKER_KINDS[MARKER_KINDS.length - 1];

export interface MapMarker {
	kind: string;
	at: P2;
	name?: string;
	text?: string;
	/** A note it's about, as a link ("[[Bosworth Field]]"). */
	note?: string;
}

const list = (raw: unknown): Record<string, unknown>[] => (Array.isArray(raw) ? (raw.filter((x) => x && typeof x === "object" && !Array.isArray(x)) as Record<string, unknown>[]) : []);
const str = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v.trim() : typeof v === "number" ? String(v) : undefined);

/** A map note's land cover; anything unreadable (a hand edit gone wrong, an unknown kind) is left out. */
export function readCover(raw: unknown): CoverArea[] {
	return list(raw).flatMap((o) => {
		const kind = str(o.kind)?.toLowerCase();
		const ring = readPoints(o.points);
		if (!kind || !coverKind(kind) || ring.length < 3) return [];
		const holes = (Array.isArray(o.holes) ? o.holes : []).map(readPoints).filter((h) => h.length >= 3);
		return [{ kind, ring, holes }];
	});
}

export function writeCover(areas: CoverArea[]): Record<string, unknown>[] {
	return areas.map((a) => (a.holes.length ? { kind: a.kind, points: writePoints(a.ring), holes: a.holes.map(writePoints) } : { kind: a.kind, points: writePoints(a.ring) }));
}

export function readLabels(raw: unknown): MapLabel[] {
	return list(raw).flatMap((o) => {
		const text = str(o.text);
		const points = readPoints(o.points);
		if (!text || !points.length) return [];
		const size = Number(o.size);
		return [{ kind: labelKind(str(o.kind)?.toLowerCase() ?? "").id, text, points, size: size > 0 && size < 20 ? size : 1 }];
	});
}

export function writeLabels(labels: MapLabel[]): Record<string, unknown>[] {
	return labels.map((l) => ({ kind: l.kind, text: l.text, points: writePoints(l.points), ...(l.size !== 1 ? { size: l.size } : {}) }));
}

export function readMarkers(raw: unknown): MapMarker[] {
	return list(raw).flatMap((o) => {
		const at = readPoints(o.at)[0];
		if (!at) return [];
		const m: MapMarker = { kind: markerKind(str(o.kind)?.toLowerCase() ?? "").id, at };
		const name = str(o.name);
		const text = str(o.text);
		const note = str(o.note);
		if (name) m.name = name;
		if (text) m.text = text;
		if (note) m.note = note;
		return [m];
	});
}

export function writeMarkers(markers: MapMarker[]): Record<string, unknown>[] {
	return markers.map((m) => {
		const o: Record<string, unknown> = { kind: m.kind, at: writePoints([m.at]) };
		if (m.name) o.name = m.name;
		if (m.text) o.text = m.text;
		if (m.note) o.note = m.note;
		return o;
	});
}

/** The note a marker links to, as a link path ("[[Bosworth Field|the battle]]" → "Bosworth Field"). */
export function markerLink(note: string | undefined): string | undefined {
	if (!note) return undefined;
	const inner = note.replace(/^\[\[|\]\]$/g, "").split("|")[0].trim();
	return inner || undefined;
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const roundRing = (r: P2[]): P2[] => r.map(([x, y]) => [round1(x), round1(y)] as P2);

/** polygon-clipping's rings repeat the first corner at the end; ours don't. */
const open = (r: P2[]): P2[] => (r.length > 1 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1] ? r.slice(0, -1) : r);

type Poly = P2[][];
const asPoly = (a: CoverArea): Poly => [a.ring, ...a.holes];

/**
 * One brush stroke on the land cover. Painting a kind joins the stroke to that kind's areas (pieces it
 * reaches merge into one) and takes it off every other kind, so each spot has one cover. Rubbing out
 * takes the stroke off every kind. Pieces and holes smaller than `minArea` are dropped as crumbs.
 */
export function applyStroke(areas: CoverArea[], kind: string, shapes: P2[][], erase: boolean, minArea = 0): CoverArea[] {
	if (!shapes.length) return areas;
	const stroke = shapes.map((s) => [s] as Poly);
	const out: CoverArea[] = [];
	const push = (k: string, result: [number, number][][][]) => {
		for (const poly of result) {
			const ring = open(poly[0]);
			if (ring.length < 3 || ringArea(ring) < minArea) continue;
			const holes = poly.slice(1).map((h) => open(h as P2[])).filter((h) => h.length >= 3 && ringArea(h) >= minArea);
			out.push({ kind: k, ring: roundRing(ring), holes: holes.map(roundRing) });
		}
	};
	const byKind = new Map<string, CoverArea[]>();
	for (const a of areas) byKind.set(a.kind, [...(byKind.get(a.kind) ?? []), a]);
	if (!erase && !byKind.has(kind)) byKind.set(kind, []);
	for (const [k, mine] of byKind) {
		try {
			if (!erase && k === kind) push(k, polygonClipping.union(...([...mine.map(asPoly), ...stroke] as [Poly, ...Poly[]])));
			else if (mine.length) push(k, polygonClipping.difference(mine.map(asPoly), ...stroke));
		} catch {
			// polygon-clipping can fail on degenerate input: keep this kind as it was rather than lose it.
			out.push(...mine);
		}
	}
	return out;
}

/** Where a label's letters run: smoothed, and turned to read left to right. One point gets a level line `width` long. */
export function labelLine(points: P2[], width: number): P2[] {
	if (!points.length) return [];
	if (points.length === 1) {
		const [x, y] = points[0];
		return [[x - width / 2, y], [x + width / 2, y]];
	}
	const line = points.length > 2 ? smoothLine(points, 3) : points;
	const out = line[0][0] > line[line.length - 1][0] ? [...line].reverse() : [...line];
	// Letters past a path's end aren't drawn: a name longer than its line gets both ends stretched along their own direction.
	const short = width - lineLength(out);
	if (short > 0) {
		const stretch = (a: P2, b: P2): P2 => {
			const d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
			return [a[0] + ((a[0] - b[0]) / d) * (short / 2), a[1] + ((a[1] - b[1]) / d) * (short / 2)];
		};
		out[0] = stretch(out[0], out[1]);
		out[out.length - 1] = stretch(out[out.length - 1], out[out.length - 2]);
	}
	return out;
}

export function lineLength(pts: P2[]): number {
	let n = 0;
	for (let i = 1; i < pts.length; i++) n += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
	return n;
}

/** A label's letter height in picture pixels, from its kind, its size and the picture's longer side. */
export function labelHeight(l: Pick<MapLabel, "kind" | "size">, span: number): number {
	return labelKind(l.kind).size * l.size * span;
}

/**
 * The land a point lies in: of the areas containing it, the smallest (a county inside its duchy, a
 * barony inside the county), so a pin goes in the most precise land. `skip` leaves a note's own areas out.
 */
export function landAt(p: P2, areas: { key: string; ring: P2[] }[], skip?: string): string | undefined {
	let best: { key: string; size: number } | undefined;
	for (const a of areas) {
		if (a.key === skip || a.ring.length < 3 || !inRing(p, a.ring)) continue;
		const size = ringArea(a.ring);
		if (!best || size < best.size) best = { key: a.key, size };
	}
	return best?.key;
}

/**
 * A view's saved state with a renamed note (or folder) followed: every string that is the old path, or
 * starts with it as a folder, and every object key that is, becomes the new one. Returns null when
 * nothing named it.
 */
export function renameInState<T>(state: T, oldPath: string, newPath: string): T | null {
	let changed = false;
	const fix = (s: string): string => {
		if (s === oldPath) return (changed = true), newPath;
		if (s.startsWith(oldPath + "/")) return (changed = true), newPath + s.slice(oldPath.length);
		return s;
	};
	const walk = (v: unknown): unknown => {
		if (typeof v === "string") return fix(v);
		if (Array.isArray(v)) return v.map(walk);
		if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [fix(k), walk(x)]));
		return v;
	};
	const out = walk(state) as T;
	return changed ? out : null;
}

/** Every land cover kind on a map with how many areas it has, in the order of COVER_KINDS (for the legend). */
export function coverSummary(areas: CoverArea[]): { kind: CoverKind; count: number }[] {
	return COVER_KINDS.map((kind) => ({ kind, count: areas.filter((a) => a.kind === kind.id).length })).filter((x) => x.count > 0);
}
