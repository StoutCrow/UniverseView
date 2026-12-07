import * as L from "leaflet";
import type { Entity } from "../../types";
import { entityColor, showEntityMenu, warningItem } from "../common";
import { ensureTerritoryDefs } from "../../ui/territorystyle";
import { occupationsAt } from "../../index/wars";
import type { MapRenderer } from "./renderer";

/**
 * Occupied lands at the time slider's date: the owner's colour stays, with the occupier's stripes
 * (or its tint, or a heavy edge: `occupationLook`) over it, and ground drawn as occupied (`occupied-areas:`) the same way. Only at a date: over
 * all of history, every occupation at once would say nothing.
 */
export function drawOccupation(mr: MapRenderer) {
	const layer = mr.territoryLayer;
	const at = mr.options.at;
	mr.mapEl.querySelectorAll("#uv-terr-defs pattern[id^='uv-occ-']").forEach((p) => p.remove());
	// The territories are kept between draws now (keyed), so the last stripes go on their own.
	for (const p of mr.occupationPolys) p.remove();
	mr.occupationPolys = [];
	if (!mr.map || !layer || at === undefined || !mr.options.showTerritories) return;
	const idx = mr.plugin.index;
	const patterns = new Map<string, string>();
	const stripe = (poly: L.Polygon, by: Entity) => {
		const path = poly.getElement() as SVGElement | undefined;
		const svgEl = path?.ownerSVGElement;
		if (!path || !svgEl) return;
		const color = entityColor(mr.plugin, by);
		path.style.setProperty("--terr-color", color);
		const look = mr.plugin.settings.occupationLook;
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
	for (const o of occupationsAt(idx, at)) {
		const by = idx.get(o.by.key);
		if (!by) continue;
		for (const a of mr.areaPolys) {
			if (a.owner !== o.land.key && !a.chain.includes(o.land.key)) continue;
			const poly = L.polygon(a.points.map((p) => mr.pointToLatLng(p)), { className: "uv-occupied", interactive: false, fillOpacity: 1, smoothFactor: 1.5 }).addTo(layer);
			mr.occupationPolys.push(poly);
			stripe(poly, by);
		}
	}
	const here = mr.isImageMap ? mr.options.map : "world";
	for (const e of idx.all()) {
		(e.fronts ?? []).forEach((t, i) => {
			if (t.map !== here && t.map !== "*") return;
			if ((t.from && t.from.start > at) || (t.to && t.to.end < at)) return;
			const poly = L.polygon(t.points.map((p) => mr.pointToLatLng(p)), { className: "uv-occupied is-front", fillOpacity: 1, smoothFactor: 1.5 }).addTo(layer);
			mr.occupationPolys.push(poly);
			stripe(poly, e);
			poly.bindTooltip(`Held by ${e.name}${t.fromText ? ` (${t.fromText}${t.toText ? ` – ${t.toText}` : ""})` : ""}`);
			poly.on("contextmenu", (evt: L.LeafletMouseEvent) => {
				L.DomEvent.stop(evt);
				// The occupier's menu, with deleting the area set apart at the bottom.
				showEntityMenu(mr.plugin, e.key, evt.originalEvent, { danger: (menu) => warningItem(menu, "Delete this occupied area", "trash-2", () => void mr.plugin.deleteFront(e.key, i)) });
			});
		});
	}
}
