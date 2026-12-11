import * as L from "leaflet";
import { bindHover, el, entityColor, resourceUrl } from "../common";
import { Pt, simplifyOpen } from "../fill";
import { shownAs } from "../tiers";
import { chainOf } from "../../index/realms";
import { ensureTerritoryDefs, styleFor, tierClass, tierNumber } from "../../ui/territorystyle";
import { inRing, labelSpot, ringArea, shapeHash, unionOutline, type P2 } from "../../index/geometry";
import { nameSize, realmShape, type RealmShape } from "../strategy";
import { nameAt, valueAt } from "../../index/renames";
import { drawArms, emblemOf } from "../../ui/arms";
import type { MapRenderer } from "./renderer";
import { paintModes } from "./shared";

/**
 * Flags on the map (an option, off unless chosen): every realm shown whole flies its flag, or its arms
 * without one, above the middle of its land. Follows the tiers as you zoom, and the forge's designs.
 */
/** Redraws the flags, for a theme change (they're drawn in the theme's colours). */
export function restyleFlags(mr: MapRenderer) {
	mr.flagSig = "";
	mr.drawFlags();
}

export function drawFlags(mr: MapRenderer) {
	const map = mr.map;
	if (!map) return;
	if (mr.options.showFlags === false || mr.options.showTerritories === false || mr.plugin.settings.heraldryOnMap === false) {
		mr.flagLayer?.clearLayers();
		mr.flagSig = "";
		return;
	}
	mr.flagLayer ??= L.layerGroup().addTo(map);
	const tiers = mr.tiers;
	const shown = new Set(mr.areaPolys.map((a) => (tiers && shownAs(a.chain, tiers)) || a.owner));
	// The flag a `flags:` row names for the shown date is in the key too, so a flag change redraws it.
	const sig = [...shown].sort().map((k) => `${k}=${valueAt(mr.plugin.index.get(k)?.flags, mr.options.at) ?? ""}`).join(",") + "|" + mr.drawVersion;
	if (sig === mr.flagSig) return;
	mr.flagSig = sig;
	mr.flagLayer.clearLayers();
	for (const k of shown) {
		const e = mr.plugin.index.get(k);
		const emblem = emblemOf(mr.plugin, e, mr.options.at);
		if (!e || !emblem) continue;
		// Over its biggest piece of land, where its name goes.
		const parts = mr.areaPolys.filter((a) => a.owner === k || a.chain.includes(k));
		if (!parts.length) continue;
		const best = parts.reduce((m, a) => (ringArea(a.points as P2[]) > ringArea(m.points as P2[]) ? a : m), parts[0]);
		// Over the middle of the whole realm (its lands weighed by size), where its name is centred; a realm
		// of many lands had it over its biggest land, off in a corner. A middle outside its land (a ring of
		// lands round a lake, say) falls back to the biggest land.
		let ax = 0;
		let ay = 0;
		let total = 0;
		for (const a of parts) {
			const w = Math.abs(ringArea(a.points));
			const c = a.spot?.p ?? labelSpot(a.points).p;
			ax += c[0] * w;
			ay += c[1] * w;
			total += w;
		}
		const mid: P2 = [ax / total, ay / total];
		const spot = parts.length > 1 && total > 0 && parts.some((a) => inRing(mid, a.points)) ? mid : best.spot?.p ?? labelSpot(best.points).p;
		const box = el("div", { cls: "uv-map-flag", attr: { "aria-label": `${e.name}'s ${emblem.kind === "flag" ? "flag" : "arms"}` } });
		drawArms(box, emblem, emblem.kind === "flag" ? { width: 54, height: 42 } : { width: 30, height: 36 });
		L.marker(mr.pointToLatLng(spot), { icon: L.divIcon({ html: box, className: "uv-map-flag-wrap", iconSize: [0, 0] }), interactive: false, keyboard: false }).addTo(mr.flagLayer);
	}
}

/** Fills a land with equal stripes of each colour when it has several cultures or faiths; clears it otherwise. */
export function stripeFill(mr: MapRenderer, path: HTMLElement | SVGElement, colours: string[], soft = false, weights?: number[]) {
	const svgEl = (path as SVGElement).ownerSVGElement;
	if (colours.length < 2 || !svgEl) {
		path.setCssStyles({ fill: "" });
		return;
	}
	ensureTerritoryDefs(svgEl);
	const key = (soft ? "soft|" : "") + colours.join("|") + (weights ? "|" + weights.map((w) => w.toFixed(2)).join(",") : "");
	let id = mr.stripePatterns.get(key);
	if (!id || !svgEl.querySelector(`#${id}`)) {
		id = `uv-multi-${++mr.terrSeq}`;
		mr.stripePatterns.set(key, id);
		// A gradient (a place's second colour): a smooth blend across the land instead of stripes.
		if (soft) {
			const grad = createSvg("linearGradient");
			for (const [k, v] of Object.entries({ id, x1: "0", y1: "0", x2: "1", y2: "1" })) grad.setAttribute(k, v);
			colours.forEach((c, i) => {
				const stop = createSvg("stop");
				stop.setAttribute("offset", String(i / Math.max(1, colours.length - 1)));
				stop.setCssStyles({ stopColor: c });
				grad.appendChild(stop);
			});
			svgEl.querySelector("#uv-terr-defs")?.appendChild(grad);
			path.setCssStyles({ fill: `url(#${id})` });
			return;
		}
		const widths = colours.map((_, i) => (weights ? Math.max(3, Math.round(weights[i] * 40)) : 10));
		const span = widths.reduce((a, b) => a + b, 0);
		const pattern = createSvg("pattern");
		for (const [k, v] of Object.entries({ id, patternUnits: "userSpaceOnUse", width: String(span), height: String(span), patternTransform: "rotate(45)" })) pattern.setAttribute(k, v);
		colours.forEach((c, i) => {
			const rect = createSvg("rect");
			for (const [k, v] of Object.entries({ x: String(widths.slice(0, i).reduce((a, b) => a + b, 0)), y: "0", width: String(widths[i]), height: String(span) })) rect.setAttribute(k, v);
			rect.setCssStyles({ fill: c });
			pattern.appendChild(rect);
		});
		svgEl.querySelector("#uv-terr-defs")?.appendChild(pattern);
	}
	path.setCssStyles({ fill: `url(#${id})` });
}

/**
 * Strategy look: one thick border round every realm on screen (its whole and its lieges'), and
 * each realm shown whole named across its land in spaced capitals, curved along its shape, with
 * its arms when it has a logo. Political colours are solid from afar and thin out as you zoom in.
 */
export function drawStrategy(mr: MapRenderer) {
	const map = mr.map;
	const layer = mr.strategyLayer;
	mr.root.toggleClass("uv-strategy", mr.strategy);
	for (const [m] of paintModes()) mr.root.toggleClass(`uv-paint-${m}`, (mr.options.paint ?? "realm") === m);
	if (!map || !layer) return;
	const tiers = mr.tiers;
	const tree = mr.realmTree;
	// Map units ↔ the y-down plane the shapes are worked out in (world maps store [lat, lng]).
	const toPlane = (p: [number, number]): P2 => (mr.isImageMap ? [p[0], p[1]] : [p[1], -p[0]]);
	const fromPlane = (p: P2): L.LatLng => (mr.isImageMap ? mr.pointToLatLng([p[0], p[1]]) : L.latLng(-p[1], p[0]));
	// Screen pixels per map unit (measured over a long stretch: Leaflet rounds to whole pixels).
	const pxPerUnit = (p: P2) => map.latLngToContainerPoint(fromPlane(p)).distanceTo(map.latLngToContainerPoint(fromPlane([p[0] + 1000, p[1]]))) / 1000;
	// From afar the colours are solid, like a political map; close up the map shows through.
	const political = () => {
		const fit = mr.isImageMap && mr.imageWidth ? map.getBoundsZoom(L.latLngBounds([0, 0], [mr.imageHeight, mr.imageWidth]), false) : map.getMinZoom();
		const far = Math.max(0, Math.min(1, (fit + 2.2 - map.getZoom()) / 2.2));
		mr.root.style.setProperty("--uv-political", far.toFixed(2));
	};
	// Names too small to read, or so big they're a pattern rather than a name, are hidden.
	const sizeNames = () => {
		for (const n of mr.strategyNames) {
			const px = n.size * pxPerUnit(n.at);
			const el = n.overlay.getElement();
			if (el) el.style.display = px < 9 || px > 160 ? "none" : "";
		}
	};
	// Borders, bands and names are drawn in map units, so Leaflet moves and scales them with the map:
	// only when what's shown changes (the tiers, the look, the territories) are they drawn again. A
	// plain zoom just updates the colour's strength and which names fit (a full redraw on every zoom
	// was the slowest thing on the map).
	const sig = tiers && tree && mr.strategy && mr.options.showTerritories !== false
		? [[...tiers.whole].sort().join(","), [...tiers.divided].sort().join(","), mr.options.paint ?? "realm", mr.options.shadeBy ?? "", mr.plugin.settings.realmBand ?? "soft", String(mr.options.at ?? ""), String(mr.drawVersion)].join("|")
		: "";
	if (sig && sig === mr.strategySig) {
		political();
		sizeNames();
		return;
	}
	mr.strategySig = sig;
	mr.strategyNames = [];
	if (!sig || !tiers || !tree) {
		layer.clearLayers();
		mr.mapEl.querySelectorAll("#uv-terr-defs .uv-realm-clip").forEach((c) => c.remove());
		mr.strategyParts.clear();
		return;
	}
	political();
	// Each realm's drawing is kept and reused while it looks the same: when zooming splits one realm,
	// only that realm and its lands are drawn, not every realm on the map.
	const keep = new Set<string>();
	// Realms to outline: those shown whole, and every liege above them that's split open.
	const outlined = new Map<string, number>();
	for (const k of tiers.whole) {
		if (!mr.tierBounds.has(k)) continue;
		const chain = chainOf(tree, k);
		chain.forEach((c, depth) => {
			if (mr.tierBounds.has(c) && (tiers.whole.has(c) || tiers.divided.has(c))) outlined.set(c, Math.min(outlined.get(c) ?? 99, depth));
		});
	}
	// The map's size in plane units (the picture's pixels; degrees on the world map).
	const mapSpan = mr.isImageMap && mr.imageWidth ? Math.max(mr.imageWidth, mr.imageHeight) : 360;
	for (const [k, depth] of outlined) {
		const e = mr.plugin.index.get(k);
		const node = tree.nodes.get(k);
		if (!e || node?.nature === "region") continue;
		const parts = mr.areaPolys.filter((a) => a.chain.includes(k));
		if (!parts.length) continue;
		const realmName = nameAt(e, mr.options.at);
		const colour = mr.paintColor({ owner: k, color: entityColor(mr.plugin, e) }, k, entityColor(mr.plugin, e));
		// The name: for realms shown whole, and for realms split open whose own land still shows
		// (a county beside its own barony), named across that own land rather than the whole realm.
		const ownShows = tiers.divided.has(k) && mr.ownLand.has(k) && mr.coverCache.get(k) === false;
		// Drawn the same as last time (same tier, colour, name and shapes): kept as it is.
		const partKey = [k, depth, colour, tiers.whole.has(k) ? "whole" : ownShows ? "own" : "split", realmName, mr.drawVersion].join("|");
		keep.add(partKey);
		const kept = mr.strategyParts.get(partKey);
		if (kept) {
			mr.strategyNames.push(...kept.names);
			continue;
		}
		const g = L.layerGroup().addTo(layer);
		const part: { group: L.LayerGroup; clip?: Element; names: { overlay: L.SVGOverlay; size: number; at: P2 }[] } = { group: g, names: [] };
		mr.strategyParts.set(partKey, part);
		const cached = mr.realmShapeOf(k, parts.map((a) => a.shown.map(toPlane)), realmName.length, mapSpan);
		const { shape } = cached;
		// Like the grand strategy games: a soft band of the realm's colour just inside its border, fading
		// inwards (top realm and the tier below), kept inside the realm by clipping to its own areas.
		const terrSvg = (parts[0].poly.getElement() as unknown as SVGElement | undefined)?.ownerSVGElement;
		// The realm's own lands as one clip, so what is drawn along its border stays inside it.
		const makeClip = (): Element | undefined => {
			if (part.clip || !terrSvg) return part.clip;
			ensureTerritoryDefs(terrSvg);
			const made = createSvg("clipPath");
			made.id = `uv-realm-clip-${++mr.terrSeq}`;
			made.setAttribute("class", "uv-realm-clip");
			for (const a of parts) {
				const p = a.poly.getElement() as unknown as SVGElement | undefined;
				if (!p) continue;
				if (!p.id) p.id = `uv-terr-${++mr.terrSeq}`;
				const use = createSvg("use");
				use.setAttribute("href", `#${p.id}`);
				made.appendChild(use);
			}
			terrSvg.querySelector("#uv-terr-defs")?.appendChild(made);
			part.clip = made;
			return made;
		};
		if (depth <= 1 && terrSvg && mr.plugin.settings.realmBand !== "off") {
			const clip = makeClip()!;
			// Three strokes, wide and faint to narrow, overlap into a fade: the look of a blur without
			// blurring (a blur filter redrawn on every zoom and pan was slow on big maps).
			// All of the realm's border stretches in one line per stroke (not one per stretch), thinned only a little:
			// a band thinned more than a border's bends cut straight across them (a river bank's curve), leaving a strip
			// along the border that looked like the land stopped short. Leaflet thins it further to the screen on each zoom.
			const soft = (cached.edges ?? shape.outline).map((line) => simplifyOpen(line as Pt[], mapSpan * 0.00012).map((p) => fromPlane(p)));
			for (let i = 0; i < 3; i++) {
				const band = L.polyline(soft, { interactive: false, fill: false, className: `uv-realm-band depth-${depth} layer-${i}`, smoothFactor: 1.5 }).addTo(g);
				const be = band.getElement() as SVGElement | undefined;
				be?.style.setProperty("--terr-color", colour);
				be?.setAttribute("clip-path", `url(#${clip.id})`);
			}
		}
		// The realm's border: thickest for the top realm, thinner for each tier down.
		// One line for all of its stretches.
		const edge = L.polyline((cached.edges ?? shape.outline).map((line) => line.map(fromPlane)), { pane: "uv-realm-edges", interactive: false, fill: false, className: `uv-realm-edge depth-${Math.min(depth, 3)} ${tierClass(node?.rank, node?.nature)}`, smoothFactor: 1 }).addTo(g);
		(edge.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", colour);
		// A realm made of lands (a duchy of counties) wears its tier's edge, the band or double line, as a realm drawn as one area
		// does: the lands' own edges are hidden so their borders do not show, and this puts the realm's back along its outline.
		if (tiers.whole.has(k) && !mr.ownLand.has(k)) {
			const look = styleFor(mr.plugin, tierNumber(node?.rank, node?.nature));
			const clip = look.edge === "band" || look.edge === "double" ? makeClip() : undefined;
			if (clip) {
				const line = L.polyline((cached.edges ?? shape.outline).map((l) => l.map(fromPlane)), { interactive: false, fill: false, className: `uv-terr-overlay uv-edge-${look.edge} ${tierClass(node?.rank, node?.nature)}`, smoothFactor: 1.5 }).addTo(g);
				const el = line.getElement() as SVGElement | undefined;
				el?.style.setProperty("--terr-color", colour);
				el?.setAttribute("clip-path", `url(#${clip.id})`);
			}
		}
		if (!tiers.whole.has(k) && !ownShows) continue;
		let named = shape;
		if (!tiers.whole.has(k)) {
			const own = parts.filter((a) => a.owner === k).map((a) => (a.points).map(toPlane));
			const ownSig = `own|${realmName.length}|${own.map(shapeHash).join(",")}`;
			let ownCached = mr.realmShapes.get(`${k}#own`);
			if (!ownCached || ownCached.sig !== ownSig) {
				const biggest = own.reduce((m, r) => (ringArea(r) > ringArea(m) ? r : m), own[0]);
				ownCached = { sig: ownSig, shape: realmShape(own, labelSpot(biggest).p, realmName.length) };
				mr.realmShapes.set(`${k}#own`, ownCached);
			}
			named = ownCached.shape;
		}
		if (!named.curve) continue;
		const c = named.curve;
		const name = realmName.toUpperCase();
		const size = nameSize(name, c.length, c.thickness);
		const pad = size * 1.6;
		const xs = [c.from[0], c.ctrl[0], c.to[0]];
		const ys = [c.from[1], c.ctrl[1], c.to[1]];
		const box = { x0: Math.min(...xs) - pad, y0: Math.min(...ys) - pad * 1.8, x1: Math.max(...xs) + pad, y1: Math.max(...ys) + pad };
		const ns = "http://www.w3.org/2000/svg";
		const svgEl = activeDocument.createElementNS(ns, "svg");
		svgEl.setAttribute("xmlns", ns);
		svgEl.setAttribute("viewBox", `${box.x0} ${box.y0} ${box.x1 - box.x0} ${box.y1 - box.y0}`);
		svgEl.setAttribute("class", `uv-realm-name depth-${Math.min(depth, 3)}`);
		const id = `uv-name-${++mr.terrSeq}`;
		const path = activeDocument.createElementNS(ns, "path");
		path.setAttribute("id", id);
		path.setAttribute("d", `M${c.from[0]},${c.from[1]} Q${c.ctrl[0]},${c.ctrl[1]} ${c.to[0]},${c.to[1]}`);
		path.setAttribute("fill", "none");
		svgEl.appendChild(path);
		const text = activeDocument.createElementNS(ns, "text");
		text.setAttribute("font-size", String(size));
		text.setAttribute("dy", String(size * 0.35));
		const tp = activeDocument.createElementNS(ns, "textPath");
		tp.setAttribute("href", `#${id}`);
		tp.setAttribute("startOffset", "50%");
		tp.setAttribute("text-anchor", "middle");
		// Spread the letters over the curve, as strategy maps do (never squeezed tighter than normal).
		const natural = name.length * size * 0.72;
		if (natural < c.length * 0.97) {
			tp.setAttribute("textLength", String(c.length * 0.97));
			tp.setAttribute("lengthAdjust", "spacing");
		}
		tp.textContent = name;
		text.appendChild(tp);
		svgEl.appendChild(text);
		// Its arms, above the middle of the name, when it has a logo (hidden with the name when too small).
		const logo = resourceUrl(mr.plugin, e.logo);
		if (logo) {
			const mid: P2 = [0.25 * c.from[0] + 0.5 * c.ctrl[0] + 0.25 * c.to[0], 0.25 * c.from[1] + 0.5 * c.ctrl[1] + 0.25 * c.to[1]];
			const img = activeDocument.createElementNS(ns, "image");
			const s = size * 1.3;
			img.setAttribute("href", logo);
			img.setAttribute("x", String(mid[0] - s / 2));
			img.setAttribute("y", String(mid[1] - size * 0.9 - s));
			img.setAttribute("width", String(s));
			img.setAttribute("height", String(s));
			img.setAttribute("class", "uv-realm-arms");
			svgEl.appendChild(img);
		}
		const bounds = L.latLngBounds(fromPlane([box.x0, box.y0]), fromPlane([box.x1, box.y1]));
		const overlay = L.svgOverlay(svgEl, bounds, { pane: "uv-realm-names", interactive: false }).addTo(g);
		const drawn = { overlay, size, at: c.ctrl };
		part.names.push(drawn);
		mr.strategyNames.push(drawn);
	}
	// Realms no longer shown this way (split open, merged, recoloured) are taken off.
	for (const [key, part] of mr.strategyParts) {
		if (keep.has(key)) continue;
		layer.removeLayer(part.group);
		part.clip?.remove();
		mr.strategyParts.delete(key);
	}
	sizeNames();
}

/** A realm's outline and name curve, worked out once per shape and kept (it's the slow part). */
export function realmShapeOf(mr: MapRenderer, k: string, rings: P2[][], nameLength: number, mapSpan: number): { sig: string; shape: RealmShape; edges?: [number, number][][] } {
	const sig = `${nameLength}|${rings.map(shapeHash).join(",")}`;
	let cached = mr.realmShapes.get(k);
	if (!cached || cached.sig !== sig) {
		const biggest = rings.reduce((m, r) => (ringArea(r) > ringArea(m) ? r : m), rings[0]);
		const centre = labelSpot(biggest).p;
		// The border runs along the areas' own edges (where the realm's land is on one side only), so it
		// sits exactly on the territories' borders. The gridded shape is only for placing the name.
		const tol = mapSpan * 0.0012;
		cached = { sig, shape: realmShape(rings, centre, nameLength), edges: unionOutline(rings, tol, tol * 4) };
		mr.realmShapes.set(k, cached);
	}
	return cached;
}

/**
 * Works out every realm's outline in idle moments after the map is drawn, so zooming into a realm
 * for the first time doesn't stall while its border is worked out.
 */
export function prepareRealmShapes(mr: MapRenderer) {
	const version = mr.drawVersion;
	const tree = mr.realmTree;
	if (!tree || !mr.strategy) return;
	const toPlane = (p: [number, number]): P2 => (mr.isImageMap ? [p[0], p[1]] : [p[1], -p[0]]);
	const mapSpan = mr.isImageMap && mr.imageWidth ? Math.max(mr.imageWidth, mr.imageHeight) : 360;
	const todo = [...mr.tierBounds.keys()].filter((k) => tree.nodes.get(k)?.nature !== "region");
	const idle = (f: () => void) => ((window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 50)))(f, { timeout: 400 });
	const step = () => {
		// A redraw since started: its own pass takes over.
		if (version !== mr.drawVersion || !todo.length) return;
		const t0 = performance.now();
		while (todo.length && performance.now() - t0 < 12) {
			const k = todo.shift()!;
			const e = mr.plugin.index.get(k);
			const parts = mr.areaPolys.filter((a) => a.chain.includes(k));
			if (e && parts.length) mr.realmShapeOf(k, parts.map((a) => a.shown.map(toPlane)), nameAt(e, mr.options.at).length, mapSpan);
		}
		idle(step);
	};
	idle(step);
}

/** Where you are: the titles split open around the middle of the map, each a way back out. */
export function drawCrumbs(mr: MapRenderer) {
	mr.root.querySelector(".universeview-map-crumbs")?.remove();
	const tiers = mr.tiers;
	const tree = mr.realmTree;
	if (!tiers || !tree || !tiers.divided.size || !mr.map || mr.embedded) return;
	const c = mr.map.getCenter();
	let deepest: string | undefined;
	for (const k of tiers.divided) {
		if (!mr.tierBounds.get(k)?.contains(c)) continue;
		if (!deepest || tree.nodes.get(k)!.depth > tree.nodes.get(deepest)!.depth) deepest = k;
	}
	if (!deepest) return;
	const bar = el("div", { cls: "universeview-map-crumbs universeview-scope" }, mr.root);
	const crumb = (text: string, run: () => void, key?: string) => {
		const b = el("button", { cls: "universeview-map-crumb", text }, bar);
		b.addEventListener("click", run);
		if (key) bindHover(mr.plugin, b, key, mr.root);
	};
	crumb("All", () => mr.fit());
	for (const k of chainOf(tree, deepest)) {
		el("span", { cls: "universeview-map-crumb-sep", text: "›" }, bar);
		crumb(mr.plugin.index.get(k)?.name ?? k, () => mr.drillTo(k), k);
	}
}
