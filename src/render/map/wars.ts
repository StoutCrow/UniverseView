import * as L from "leaflet";
import type { Entity } from "../../types";
import { formatSpan } from "../../dates/parser";
import { el, entityColor, icon, openEntity, showEntityMenu } from "../common";
import { battlesByWar, isBattle, sidesOf, victorOf } from "../../index/wars";
import type { MapRenderer } from "./renderer";

// ---- Wars and battles -------------------------------------------------------------------------

/** Where a battle was fought: its first place on this map. */
export function battleSpot(mr: MapRenderer, b: Entity): L.LatLng | undefined {
	for (const p of b.places) {
		const ll = mr.latLngOf(p.key);
		if (ll) return ll;
	}
	return undefined;
}

/**
 * Battles as crossed swords beside the place they were fought, coloured by the side that won
 * (grey while undecided or unmarked); a war's battles joined in the order fought, as its campaign.
 * The time slider shows the battles fought by then, the latest one lit.
 */
export function drawWars(mr: MapRenderer) {
	const layer = mr.warLayer;
	const map = mr.map;
	if (!map || !layer) return;
	layer.clearLayers();
	if (mr.options.showWars === false) return;
	const idx = mr.plugin.index;
	const at = mr.options.at;
	const within = mr.withinSet();
	const inScope = (e: Entity) => (!mr.options.folder || e.path.startsWith(mr.options.folder + "/")) && (!mr.options.only || mr.options.only.has(e.key)) && mr.seen(e.key) && (at === undefined || (!!e.start && e.start.start <= at)) && (!within || e.places.some((p) => within.has(p.key)));
	const colourOf = (p: Entity | undefined) => (p ? entityColor(mr.plugin, p) : "var(--text-muted)");
	// Campaigns first, so the swords sit on top of the lines.
	for (const [warKey, battles] of battlesByWar(idx)) {
		const war = idx.get(warKey);
		if (!war) continue;
		const pts = battles.filter(inScope).map((b) => mr.battleSpot(b)).filter((x): x is L.LatLng => !!x);
		if (pts.length < 2) continue;
		const color = colourOf(victorOf(idx, war) ?? (war.cultures[0] ? idx.get(war.cultures[0].ref.key) : undefined));
		const line = L.polyline(pts, { className: "uv-campaign", weight: 3, dashArray: "2 7", lineCap: "round" }).addTo(layer);
		(line.getElement() as HTMLElement | undefined)?.style.setProperty("--move-color", color);
		line.bindTooltip(`${war.name}: ${pts.length} battles`, { sticky: true, className: "universeview-measure-tip" });
		line.on("click", (evt: L.LeafletMouseEvent) => {
			L.DomEvent.stop(evt);
			openEntity(mr.plugin, war.key, evt.originalEvent);
		});
		mr.arrowHead(layer, pts[pts.length - 2], pts[pts.length - 1], color, "universeview-move-head");
	}
	const shown = idx.all("event").filter((b) => isBattle(b) && inScope(b));
	const latest = at === undefined ? undefined : shown.reduce<Entity | undefined>((best, b) => (!best || (b.start?.start ?? 0) > (best.start?.start ?? 0) ? b : best), undefined);
	const cal = (e: Entity) => mr.plugin.calendars.get(e.calendar);
	for (const b of shown) {
		const ll = mr.battleSpot(b);
		if (!ll) continue;
		const won = victorOf(idx, b);
		const d = el("div", { cls: "uv-battle" + (won ? "" : " is-undecided") + (b === latest ? " is-latest" : "") });
		d.style.setProperty("--battle-color", colourOf(won));
		icon(d, "swords");
		const marker = L.marker(ll, { icon: L.divIcon({ html: d, className: "uv-battle-wrap", iconSize: [22, 22], iconAnchor: [-4, 26] }), keyboard: false, zIndexOffset: 400 }).addTo(layer);
		const sides = sidesOf(mr.plugin.index, b).map((s) => `${s.party.name}${s.outcome ? ` (${s.outcome})` : ""}`).join(" vs ");
		const war = b.war ? idx.get(b.war.key) : undefined;
		const tip = [b.name, b.start ? formatSpan(b.start, b.end, cal(b)) : "", sides, war && war.type === "event" ? `Part of ${war.name}` : ""].filter(Boolean);
		const tipEl = el("div", { cls: "uv-battle-tip" });
		tip.forEach((t, i) => el("div", { cls: i === 0 ? "is-title" : "", text: t }, tipEl));
		marker.bindTooltip(tipEl, { direction: "top", className: "universeview-measure-tip", offset: [11, -26] });
		marker.on("click", (evt: L.LeafletMouseEvent) => {
			L.DomEvent.stop(evt);
			openEntity(mr.plugin, b.key, evt.originalEvent);
		});
		marker.on("contextmenu", (evt: L.LeafletMouseEvent) => {
			L.DomEvent.stop(evt);
			showEntityMenu(mr.plugin, b.key, evt.originalEvent);
		});
	}
}

/** A small triangle pointing from `a` to `b`, placed at `b`. */
export function arrowHead(mr: MapRenderer, layer: L.LayerGroup, a: L.LatLng, b: L.LatLng, color: string, cls: string) {
	const map = mr.map!;
	const pa = map.latLngToLayerPoint(a);
	const pb = map.latLngToLayerPoint(b);
	const angle = (Math.atan2(pb.y - pa.y, pb.x - pa.x) * 180) / Math.PI;
	const d = el("div", { cls });
	d.style.setProperty("--move-color", color);
	d.style.transform = `translate(-50%, -50%) rotate(${angle}deg)`;
	L.marker(b, { icon: L.divIcon({ html: d, className: "universeview-vertex-wrap", iconSize: [0, 0] }), interactive: false, keyboard: false }).addTo(layer);
}
