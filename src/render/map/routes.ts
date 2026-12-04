import * as L from "leaflet";
import { Notice } from "obsidian";
import { ribbon, smoothLine } from "../../index/ribbon";
import { el, entityColor, openEntity, showEntityMenu, warningItem } from "../common";
import { days, kmPerUnit } from "../travel";
import type { MapRenderer } from "./renderer";
import { ROUTE_KINDS } from "./shared";

/** Kilometres per day for each way of travelling (a map note's `travel:` can override, in its own units). */
const TRAVEL_KM_PER_DAY: Record<string, [string, number][]> = {
	road: [["on foot", 30], ["by horse", 60], ["by wagon", 35]],
	path: [["on foot", 25], ["by horse", 45]],
	trade: [["by caravan", 30], ["by horse", 60]],
	river: [["by boat", 60]],
	sea: [["by ship", 150]],
	rail: [["by train", 600]],
	measure: [["on foot", 30], ["by horse", 60], ["by ship", 150]],
};

// ---- Routes ------------------------------------------------------------------------------------

/** Roads, rivers and sea lanes, styled by kind, with their length and travel time on hover. */
export function drawRoutes(mr: MapRenderer) {
	const layer = mr.routeLayer;
	if (!mr.map || !layer) return;
	layer.clearLayers();
	if (mr.options.showRoutes === false) return;
	const idx = mr.plugin.index;
	const at = mr.options.at;
	for (const e of idx.all()) {
		if (!e.routes.length) continue;
		if (mr.options.folder && !e.path.startsWith(mr.options.folder + "/")) continue;
		if (at !== undefined && !idx.existsAt(e, at)) continue;
		if (!mr.seen(e.key)) continue;
		const color = entityColor(mr.plugin, e);
		for (const { t, n } of mr.areasHere(e, "route")) {
			if (!mr.shapeNow(t)) continue;
			const kind = t.kind ?? "road";
			let latlngs = t.points.map((p) => mr.pointToLatLng(p));
			if (kind === "river" && t.points.length > 1) {
				// Water, not a line: curved, and widening from the source (first point) to the mouth (last),
				// in map units so it broadens as you zoom in. A short stream stays narrow.
				const course = smoothLine(t.points, 3);
				let len = 0;
				for (let i = 1; i < course.length; i++) len += Math.hypot(course[i][0] - course[i - 1][0], course[i][1] - course[i - 1][1]);
				const span = mr.isImageMap && mr.imageWidth ? Math.max(mr.imageWidth, mr.imageHeight) : 360;
				const wide = Math.max(0.25, Math.min(4, mr.plugin.settings.riverWidth ?? 1));
			const mouth = Math.min(span * 0.009, len * 0.06) * wide;
				const water = L.polygon(ribbon(course, mouth * 0.25, mouth).map((p) => mr.pointToLatLng(p)), { className: "uv-river-water", interactive: false, smoothFactor: 0.5 }).addTo(layer);
				water.bringToBack();
				latlngs = course.map((p) => mr.pointToLatLng(p));
			}
			const line = L.polyline(latlngs, { className: `universeview-route kind-${kind}`, weight: kind === "river" ? 1.5 : kind === "sea" ? 3 : kind === "path" ? 2 : 3, smoothFactor: 1 }).addTo(layer);
			(line.getElement() as HTMLElement | undefined)?.style.setProperty("--route-color", color);
			const length = mr.lineLength(latlngs);
			line.bindTooltip(() => {
				const box = el("div", { cls: "universeview-route-tip" });
				el("strong", { text: t.name ?? e.name }, box);
				el("div", { text: `${ROUTE_KINDS.find(([k]) => k === kind)?.[1] ?? kind} · ${mr.formatDistance(length)}` }, box);
				const travel = mr.travelText(length, kind);
				if (travel) el("div", { cls: "universeview-route-travel", text: travel }, box);
				return box;
			}, { sticky: true, className: "universeview-measure-tip", direction: "top", offset: [0, -8] });
			line.on("click", (evt: L.LeafletMouseEvent) => {
				if (mr.mode !== "none") return;
				L.DomEvent.stop(evt);
				openEntity(mr.plugin, e.key, evt.originalEvent);
			});
			line.on("contextmenu", (evt: L.LeafletMouseEvent) => {
				if (mr.mode !== "none") return;
				L.DomEvent.stop(evt);
				showEntityMenu(mr.plugin, e.key, evt.originalEvent, {
					top: (menu) => {
						menu.addItem((it) => it.setTitle("Edit this route").setIcon("pencil").onClick(() => mr.startEdit(e.key, n, "route")));
						menu.addItem((it) => it.setTitle("Draw another route").setIcon("route").onClick(() => mr.startRoute(e.key)));
					},
					danger: (menu) =>
						warningItem(menu, "Delete this route", "trash-2", () => {
							void mr.plugin.saveShapes("route", e.key, mr.options.map, n, null).then(() => new Notice(`Removed a route of ${e.name}. Undo puts it back.`));
						}),
				});
			});
		}
	}
}

export function lineLength(mr: MapRenderer, pts: L.LatLng[]): number {
	let d = 0;
	for (let i = 1; i < pts.length; i++) d += mr.distance(pts[i - 1], pts[i]);
	return d;
}

/** A distance in the map's own units (image maps with a scale) or km / miles. */
export function formatDistance(mr: MapRenderer, d: number): string {
	if (!mr.isImageMap) return d >= 1000 ? `${(d / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })} km` : `${Math.round(d)} m`;
	const scale = mr.mapScale();
	if (!scale) return `${Math.round(d).toLocaleString()} px`;
	return `${(d * scale.perPx).toLocaleString(undefined, { maximumFractionDigits: 1 })} ${scale.unit}`;
}

/**
 * "4 days on foot · 2 days by horse". Uses the map note's `travel:` (e.g. `foot 25, horse 50,
 * ship 150`, per day in the map's units) or typical speeds when the map's unit is a real one.
 */
export function travelText(mr: MapRenderer, d: number, kind: string): string | undefined {
	let km: number | undefined;
	let unitsPerDay: [string, number][] | undefined;
	const custom = mr.isImageMap ? mr.plugin.index.get(mr.options.map)?.props.travel : undefined;
	if (mr.isImageMap) {
		const scale = mr.mapScale();
		if (!scale) return undefined;
		const units = d * scale.perPx;
		if (typeof custom === "string" && custom.trim()) {
			unitsPerDay = custom.split(",").map((part) => {
				const m = part.trim().match(/^(.*?)\s*([\d.]+)$/);
				return m ? ([m[1].trim() ? (/^(by|on) /i.test(m[1].trim()) ? m[1].trim() : `${/foot|walk/i.test(m[1]) ? "on" : "by"} ${m[1].trim()}`) : "", +m[2]] as [string, number]) : null;
			}).filter((x): x is [string, number] => !!x && x[1] > 0);
			return unitsPerDay.map(([how, speed]) => `${days(units / speed)} ${how}`.trim()).join(" · ");
		}
		const perUnit = kmPerUnit(scale.unit);
		if (!perUnit) return undefined;
		km = units * perUnit;
	} else km = d / 1000;
	const modes = TRAVEL_KM_PER_DAY[kind] ?? TRAVEL_KM_PER_DAY.road;
	if (!km || !Number.isFinite(km)) return undefined;
	return modes.map(([how, speed]) => `${days(km / speed)} ${how}`).join(" · ");
}
