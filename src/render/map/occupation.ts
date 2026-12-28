import * as L from "leaflet";
import type { Entity } from "../../types";
import { entityColor, showEntityMenu, warningItem } from "../common";
import { ensureTerritoryDefs } from "../../ui/territorystyle";
import { ringKey } from "../../index/geometry";
import { occupationsAt } from "../../index/wars";
import type { MapRenderer } from "./renderer";

/** Last occupation state drawn per renderer, so unchanged date steps skip rebuilding patterns and polygons. */
const occCache = new WeakMap<MapRenderer, { layer: L.LayerGroup; sig: string }>();

/**
 * Occupied lands at the time slider's date: the owner's colour stays, with the occupier's stripes
 * (or its tint, or a heavy edge: `occupationLook`) over it, and ground drawn as occupied (`occupied-areas:`) the same way. Only at a date: over
 * all of history, every occupation at once would say nothing.
 */
export function drawOccupation(mr: MapRenderer) {
	const layer = mr.territoryLayer;
	const at = mr.options.at;
	const clear = () => {
		mr.mapEl.querySelectorAll("#uv-terr-defs pattern[id^='uv-occ-']").forEach((p) => p.remove());
		// The territories are kept between draws now (keyed), so the last stripes go on their own.
		for (const p of mr.occupationPolys) p.remove();
		mr.occupationPolys = [];
	};
	if (!mr.map || !layer || at === undefined || !mr.options.showTerritories) {
		const prev = occCache.get(mr);
		if (mr.occupationPolys.length || (prev && prev.sig)) clear();
		occCache.set(mr, { layer: layer ?? ({} as L.LayerGroup), sig: "" });
		return;
	}
	const idx = mr.plugin.index;
	const look = mr.plugin.settings.occupationLook ?? "";
	const here = mr.isImageMap ? mr.options.map : "world";
	const matchedOccs: { by: Entity; points: [number, number][]; owner: string; color: string; rk: string }[] = [];
	for (const o of occupationsAt(idx, at)) {
		const by = idx.get(o.by.key);
		if (!by) continue;
		const color = entityColor(mr.plugin, by);
		for (const a of mr.areaPolys) {
			if (a.owner !== o.land.key && !a.chain.includes(o.land.key)) continue;
			matchedOccs.push({ by, points: a.points, owner: a.owner, color, rk: ringKey(a.points) });
		}
	}
	const matchedFronts: { e: Entity; i: number; points: [number, number][]; fromText?: string; toText?: string; color: string; rk: string }[] = [];
	for (const e of idx.all()) {
		(e.fronts ?? []).forEach((t, i) => {
			if (t.map !== here && t.map !== "*") return;
			if ((t.from && t.from.start > at) || (t.to && t.to.end < at)) return;
			matchedFronts.push({ e, i, points: t.points, fromText: t.fromText, toText: t.toText, color: entityColor(mr.plugin, e), rk: ringKey(t.points) });
		});
	}
	const sig = [
		idx.version,
		look,
		here,
		mr.imageHeight,
		mr.root.doc.body.className,
		matchedOccs.map((o) => `${o.owner}:${o.by.key}:${o.color}:${o.rk}`).join(","),
		matchedFronts.map((f) => `${f.e.key}#${f.i}:${f.color}:${f.fromText ?? ""}-${f.toText ?? ""}:${f.rk}`).join(","),
	].join("|");
	const prev = occCache.get(mr);
	if (prev && prev.layer === layer && prev.sig === sig && (!mr.occupationPolys.length || layer.hasLayer(mr.occupationPolys[0]))) return;
	clear();
	occCache.set(mr, { layer, sig });
	if (!matchedOccs.length && !matchedFronts.length) return;
	const patterns = new Map<string, string>();
	const stripe = (poly: L.Polygon, by: Entity, color: string) => {
		const path = poly.getElement() as SVGElement | undefined;
		const svgEl = path?.ownerSVGElement;
		if (!path || !svgEl) return;
		path.style.setProperty("--terr-color", color);
		// A faint fill stays under the edge, so drawn ground can still be pointed at.
		if (look) return void path.setCssStyles(look === "fill" ? { fill: color, fillOpacity: "0.55" } : { fill: color, fillOpacity: "0.08", strokeWidth: "5" });
		ensureTerritoryDefs(svgEl);
		let id = patterns.get(by.key);
		if (!id) {
			id = `uv-occ-${++mr.terrSeq}`;
			patterns.set(by.key, id);
			const pattern = createSvg("pattern");
			for (const [k, v] of Object.entries({ id, patternUnits: "userSpaceOnUse", width: "14", height: "14", patternTransform: "rotate(45)" })) pattern.setAttribute(k, v);
			const line = createSvg("line");
			for (const [k, v] of Object.entries({ x1: "0", y1: "0", x2: "0", y2: "14" })) line.setAttribute(k, v);
			line.setAttribute("stroke", color);
			line.setAttribute("stroke-width", "7");
			line.setAttribute("stroke-opacity", "0.6");
			pattern.appendChild(line);
			svgEl.querySelector("#uv-terr-defs")?.appendChild(pattern);
		}
		path.setCssStyles({ fill: `url(#${id})` });
	};
	for (const o of matchedOccs) {
		const poly = L.polygon(o.points.map((p) => mr.pointToLatLng(p)), { className: "uv-occupied", interactive: false, fillOpacity: 1, smoothFactor: 1.5 }).addTo(layer);
		mr.occupationPolys.push(poly);
		stripe(poly, o.by, o.color);
	}
	for (const f of matchedFronts) {
		const poly = L.polygon(f.points.map((p) => mr.pointToLatLng(p)), { className: "uv-occupied is-front", fillOpacity: 1, smoothFactor: 1.5 }).addTo(layer);
		mr.occupationPolys.push(poly);
		stripe(poly, f.e, f.color);
		poly.bindTooltip(`Held by ${f.e.name}${f.fromText ? ` (${f.fromText}${f.toText ? ` – ${f.toText}` : ""})` : ""}`);
		poly.on("contextmenu", (evt: L.LeafletMouseEvent) => {
			L.DomEvent.stop(evt);
			// The occupier's menu, with deleting the area set apart at the bottom.
			showEntityMenu(mr.plugin, f.e.key, evt.originalEvent, { danger: (menu) => warningItem(menu, "Delete this occupied area", "trash-2", () => void mr.plugin.deleteFront(f.e.key, f.i)) });
		});
	}
}
