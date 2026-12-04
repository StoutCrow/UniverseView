import * as L from "leaflet";
import { el } from "../common";
import type { MapRenderer } from "./renderer";

/** A soft glow around places where events happened, stronger where more did. */
export function drawHeat(mr: MapRenderer) {
	const layer = mr.heatLayer;
	if (!mr.map || !layer) return;
	layer.clearLayers();
	mr.root.toggleClass("has-heat", !!mr.options.heatmap);
	if (!mr.options.heatmap) return;
	const byPlace = mr.eventsByPlace();
	const idx = mr.plugin.index;
	let max = 1;
	const spots: { ll: L.LatLngExpression; n: number }[] = [];
	for (const place of idx.all("place")) {
		// Count only the place's own events, not those of places inside it, so regions don't swamp cities.
		const own = (byPlace.get(place.key) ?? []).filter((ev) => ev.places.some((p) => p.key === place.key)).length;
		const ll = own ? mr.toLatLng(place) : null;
		if (!ll) continue;
		if (mr.options.folder && !place.path.startsWith(mr.options.folder + "/")) continue;
		spots.push({ ll, n: own });
		max = Math.max(max, own);
	}
	for (const s of spots) {
		const strength = Math.sqrt(s.n / max);
		const size = Math.round(70 + 170 * strength);
		const d = el("div", { cls: "universeview-heat-spot" });
		d.style.setProperty("--heat", String(0.35 + 0.65 * strength));
		d.style.width = d.style.height = `${size}px`;
		L.marker(s.ll, { icon: L.divIcon({ html: d, className: "universeview-heat-wrap", iconSize: [0, 0] }), pane: "universeview-heat", interactive: false, keyboard: false }).addTo(layer);
	}
}
