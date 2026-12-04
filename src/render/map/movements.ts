import * as L from "leaflet";
import { formatSpan } from "../../dates/parser";
import { entityColor, openEntity } from "../common";
import { battlesByWar, isBattle } from "../../index/wars";
import { isMovement, pathPoint, progress } from "../../index/eventkinds";
import type { MapRenderer } from "./renderer";

// ---- Movements: wars, campaigns, migrations ----------------------------------------------------

/** Events that move across several places (a campaign, a migration, a voyage) as arrows through them. */
export function drawMovements(mr: MapRenderer) {
	const layer = mr.moveLayer;
	const map = mr.map;
	if (!map || !layer) return;
	layer.clearLayers();
	if (mr.options.showMovements === false) return;
	const idx = mr.plugin.index;
	const at = mr.options.at;
	// Wars with battles on the map are drawn through their battles instead (drawWars).
	const viaBattles = mr.options.showWars === false ? new Set<string>() : new Set([...battlesByWar(idx)].filter(([, bs]) => bs.filter((b) => mr.battleSpot(b)).length >= 2).map(([k]) => k));
	const within = mr.withinSet();
	for (const e of idx.all("event")) {
		if (viaBattles.has(e.key)) continue;
		if (within && !e.places.some((p) => within.has(p.key))) continue;
		if (isBattle(e)) continue;
		if (mr.options.only && !mr.options.only.has(e.key)) continue;
		if (mr.options.folder && !e.path.startsWith(mr.options.folder + "/")) continue;
		if (!mr.seen(e.key)) continue;
		if (!isMovement(e)) continue;
		if (at !== undefined && (!e.start || e.start.start > at)) continue;
		const pts = mr.eventPath(e);
		if (pts.length < 2) continue;
		const now = at !== undefined && e.start && (e.end?.end ?? e.start.end) >= at;
		const color = entityColor(mr.plugin, e.cultures[0] ? idx.get(e.cultures[0].ref.key) ?? e : e);
		const line = L.polyline(pts, { className: "universeview-movement" + (now ? " is-now" : ""), weight: 4, smoothFactor: 1 }).addTo(layer);
		(line.getElement() as HTMLElement | undefined)?.style.setProperty("--move-color", color);
		line.bindTooltip(`${e.name}${e.start ? ` · ${formatSpan(e.start, e.end, mr.plugin.calendars.get(e.calendar))}` : ""}`, { sticky: true, className: "universeview-measure-tip" });
		line.on("click", (evt: L.LeafletMouseEvent) => {
			L.DomEvent.stop(evt);
			openEntity(mr.plugin, e.key, evt.originalEvent);
		});
		mr.arrowHead(layer, pts[pts.length - 2], pts[pts.length - 1], color, "universeview-move-head");
		// While it is under way on the slider's date, a dot shows how far along the path it has got.
		if (now && at !== undefined && e.start && (e.end || e.start.end > e.start.start)) {
			const here = pathPoint(pts.map((p) => [p.lat, p.lng] as [number, number]), progress(e, at));
			const dot = L.circleMarker(here, { className: "uv-traveller", radius: 7, interactive: false }).addTo(layer);
			(dot.getElement() as HTMLElement | undefined)?.style.setProperty("--move-color", color);
		}
	}
}

// ---- People at a date -----------------------------------------------------------------------------

/**
 * Each person on the slider's date, where they are: on an event's path, at an event's place, or at home
 * (their latest residence, else where they were born). People in the same spot share one numbered bubble.
 */
export function redrawMoving(mr: MapRenderer) {
	mr.drawMovements();
	mr.drawPeople();
}
