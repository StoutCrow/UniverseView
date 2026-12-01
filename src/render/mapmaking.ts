/**
 * Drawing map making's three layers on an image map (see index/mapmaking.ts for what they are and how
 * they're stored): land cover as washes with scattered symbols, lettering curved along its line, and
 * marker pins. The colours are fixed, not the theme's: they sit on the user's own picture, which looks
 * the same in light and dark mode.
 */
import * as L from "leaflet";
import { setIcon } from "obsidian";
import { COVER_KINDS, coverKind, labelHeight, labelKind, labelLine, lineLength, markerKind, naturalWidth, type CoverArea, type Glyph, type MapLabel, type MapMarker } from "../index/mapmaking";
import type { P2 } from "../index/geometry";
import { el } from "./common";

const SVG_NS = "http://www.w3.org/2000/svg";
const svgEl = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] => {
	const e = activeDocument.createElementNS(SVG_NS, tag);
	for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
	return e;
};

/** Each symbol in a 10×10 box: lines drawn in ink, and a shaded side where it has one. */
const GLYPHS: Record<Glyph, { line: string; shade?: string; fill?: string }> = {
	tree: { line: "M5 10V7M5 7C1.5 7 1.4 1.6 5 1C8.6 1.6 8.5 7 5 7Z", fill: "#2f5e2b" },
	palm: { line: "M5 10C5 7 5.4 5 5 3M5 3C3 2 1.5 3 1 4.5M5 3C7 2 8.5 3 9 4.5M5 3C4 1 2.5 .8 2 1.4M5 3C6 1 7.5 .8 8 1.4" },
	dune: { line: "M0 8C3 4.5 6 4.5 10 8M5 9C6 8 7 8 8 8.6" },
	grass: { line: "M2 9L3 5.5M5 9V4.5M8 9L7 5.5" },
	tuft: { line: "M3.5 9L4.2 7.2M5 9V6.8M6.5 9L5.8 7.2" },
	reed: { line: "M0 9.5H3.5M6 9.5H10M2.5 8.5V4.5M5 8.5V3.5M7.5 8.5V5" },
	peak: { line: "M0 10L5 1L10 10M5 1L6.2 4.6L5 6.2", shade: "M5 1L10 10H6.5L5 6.2L6.2 4.6Z" },
	hill: { line: "M0 9C2 4.5 8 4.5 10 9", shade: "M5 5.6C7.5 5.8 9 7.2 10 9H6.5Z" },
	field: { line: "M0 2H4M6 2H10M0 5H10M0 8H4M6 8H10" },
	ice: { line: "M2 4L5 2.2L8 4.6M3 8L5.8 6.2L9 8" },
};

/** Where each symbol sits in its tile, and how large: a loose scatter, so the pattern doesn't read as a grid. */
const SCATTER: [number, number][] = [[3, 3], [22, 8], [10, 19], [26, 26], [2, 28]];
const TILE = 40;

const patternId = (kind: string, symbols: boolean) => `uv-cover-${kind}${symbols ? "-sym" : ""}`;

/** Puts the land cover patterns into the map's SVG once (they're kept until the map is remade). */
function ensurePatterns(svg: SVGSVGElement, symbols: boolean) {
	let defs = svg.querySelector<SVGDefsElement>("#uv-cover-defs");
	if (!defs) {
		defs = svgEl("defs", { id: "uv-cover-defs" });
		svg.prepend(defs);
	}
	for (const k of COVER_KINDS) {
		const id = patternId(k.id, symbols);
		if (defs.querySelector(`#${id}`)) continue;
		const big = k.glyph === "peak" || k.glyph === "hill";
		const tile = big ? TILE * 1.4 : TILE;
		const p = svgEl("pattern", { id, patternUnits: "userSpaceOnUse", width: tile, height: tile });
		p.appendChild(svgEl("rect", { width: tile, height: tile, fill: k.color, "fill-opacity": 0.28 }));
		if (symbols) {
			const g = GLYPHS[k.glyph];
			const ink = k.id === "ice" ? "#4f7486" : "#3b3226";
			const spots = big ? SCATTER.slice(0, 3) : SCATTER;
			for (const [x, y] of spots) {
				const s = big ? 1.6 : 1.15;
				const at = svgEl("g", { transform: `translate(${(x * tile) / TILE} ${(y * tile) / TILE}) scale(${s})` });
				if (g.shade) at.appendChild(svgEl("path", { d: g.shade, fill: ink, "fill-opacity": 0.3 }));
				at.appendChild(svgEl("path", { d: g.line, fill: g.fill ?? "none", "fill-opacity": g.fill ? 0.55 : 0, stroke: ink, "stroke-opacity": 0.85, "stroke-width": 1, "stroke-linecap": "round", "stroke-linejoin": "round" }));
				p.appendChild(at);
			}
		}
		defs.appendChild(p);
	}
}

/** A small picture of a land cover as the map draws it (wash and symbols), for the tool's picker and the map key. */
export function coverSwatch(kindId: string, w = 28, h = 20): SVGSVGElement {
	const svg = svgEl("svg", { width: w, height: h, viewBox: `0 0 ${w} ${h}`, class: "uv-cover-swatch", "aria-hidden": "true" });
	const kind = coverKind(kindId);
	if (!kind) return svg;
	const g = GLYPHS[kind.glyph];
	const ink = kind.id === "ice" ? "#4f7486" : "#3b3226";
	svg.appendChild(svgEl("rect", { width: w, height: h, rx: 3, fill: kind.color, "fill-opacity": 0.45 }));
	const big = kind.glyph === "peak" || kind.glyph === "hill";
	const spots: [number, number][] = big ? [[w / 2 - 6, h / 2 - 6]] : [[3, 2], [w / 2, h / 2 - 3]];
	for (const [x, y] of spots) {
		const at = svgEl("g", { transform: `translate(${x} ${y}) scale(${big ? 1.2 : 0.9})` });
		if (g.shade) at.appendChild(svgEl("path", { d: g.shade, fill: ink, "fill-opacity": 0.3 }));
		at.appendChild(svgEl("path", { d: g.line, fill: g.fill ?? "none", "fill-opacity": g.fill ? 0.55 : 0, stroke: ink, "stroke-width": 1, "stroke-linecap": "round", "stroke-linejoin": "round" }));
		svg.appendChild(at);
	}
	return svg;
}

/** Draws the land cover under everything else in the map's shapes (it's ground, not politics). */
export function drawCover(layer: L.LayerGroup, areas: CoverArea[], toLL: (p: P2) => L.LatLng, symbols: boolean) {
	layer.clearLayers();
	for (const a of areas) {
		const kind = coverKind(a.kind);
		if (!kind) continue;
		const poly = L.polygon([a.ring.map(toLL), ...a.holes.map((h) => h.map(toLL))], { className: `uv-cover kind-${a.kind}`, interactive: false, weight: 1, smoothFactor: 1 }).addTo(layer);
		const path = poly.getElement() as SVGPathElement | undefined;
		const svg = path?.ownerSVGElement;
		if (!path || !svg) continue;
		ensurePatterns(svg, symbols);
		path.style.setProperty("--cover-color", kind.color);
		path.setCssStyles({ fill: `url(#${patternId(a.kind, symbols)})` });
		poly.bringToBack();
	}
}

/** A label drawn: its overlay and letter height in picture pixels, to show or hide as the zoom changes. */
export interface DrawnLabel {
	overlay: L.SVGOverlay;
	height: number;
	at: P2;
	index: number;
}

let labelSeq = 0;

/** Draws each label's letters along its line, in picture units, so it grows and shrinks with the map like printed lettering. */
export function drawLettering(layer: L.LayerGroup, labels: MapLabel[], toLL: (p: P2) => L.LatLng, span: number, menu: (i: number, evt: MouseEvent) => void): DrawnLabel[] {
	layer.clearLayers();
	const out: DrawnLabel[] = [];
	labels.forEach((l, index) => {
		const h = labelHeight(l, span);
		const natural = naturalWidth(l.kind, l.text, h);
		// The width is an estimate from letter counts; a tenth more keeps real letters, which run wider, off the line's ends.
		const line = labelLine(l.points, natural * 1.1);
		if (line.length < 2) return;
		const pad = h * 1.5;
		const xs = line.map((p) => p[0]);
		const ys = line.map((p) => p[1]);
		const box = { x0: Math.min(...xs) - pad - natural / 2, y0: Math.min(...ys) - pad, x1: Math.max(...xs) + pad + natural / 2, y1: Math.max(...ys) + pad };
		const svg = svgEl("svg", { xmlns: SVG_NS, viewBox: `${box.x0} ${box.y0} ${box.x1 - box.x0} ${box.y1 - box.y0}`, class: `uv-lettering kind-${labelKind(l.kind).id}` });
		const id = `uv-letter-path-${++labelSeq}`;
		svg.appendChild(svgEl("path", { id, d: "M" + line.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L"), fill: "none" }));
		const text = svgEl("text", { "font-size": h.toFixed(2), dy: (h * 0.35).toFixed(2), class: "uv-letter" });
		const tp = svgEl("textPath", { href: `#${id}`, startOffset: "50%", "text-anchor": "middle" });
		tp.textContent = l.text;
		// Spread over a line longer than the name (a sea's name across the sea); never squeezed tighter than normal.
		const len = lineLength(line);
		// Spread at most to 1.4 times its width: further, the letters fall apart into single marks.
		const spread = Math.min(len * 0.95, natural * 1.4);
		if (l.points.length > 1 && natural < spread) {
			tp.setAttribute("textLength", spread.toFixed(1));
			tp.setAttribute("lengthAdjust", "spacing");
		}
		text.appendChild(tp);
		text.addEventListener("contextmenu", (evt) => {
			evt.preventDefault();
			evt.stopPropagation();
			menu(index, evt);
		});
		svg.appendChild(text);
		const overlay = L.svgOverlay(svg, L.latLngBounds(toLL([box.x0, box.y1]), toLL([box.x1, box.y0])), { pane: "uv-lettering", interactive: false }).addTo(layer);
		out.push({ overlay, height: h, at: line[Math.floor(line.length / 2)], index });
	});
	return out;
}

/** Hides lettering too small to read or so large it's no longer a name; `pxPerUnit` is screen pixels per picture pixel. */
export function sizeLettering(drawn: DrawnLabel[], pxPerUnit: number) {
	for (const d of drawn) {
		const px = d.height * pxPerUnit;
		d.overlay.getElement()?.toggleClass("is-hidden", px < 7 || px > 220);
	}
}

/** A marker pin: its icon in a small round badge, its name beside it. */
export function markerIcon(m: MapMarker): L.DivIcon {
	const kind = markerKind(m.kind);
	const box = el("div", { cls: `uv-marker kind-${kind.id}` });
	setIcon(el("span", { cls: "uv-marker-badge" }, box), kind.icon);
	if (m.name) el("span", { cls: "uv-marker-name", text: m.name }, box);
	return L.divIcon({ html: box, className: "uv-marker-wrap", iconSize: [0, 0] });
}
