import * as L from "leaflet";
import { Notice } from "obsidian";
import type { Entity } from "../../../types";
import { motionMs } from "../../../appearance";
import { el } from "../../common";
import { hexSteps } from "../../hex";
import { days, kmPerUnit, parseScale, planJourney, ROUTE_SPEED, SPEED_KM, TERRAIN_SLOW, terrainFactor, type RouteLine, type XY } from "../../travel";
import { EntityPickerModal } from "../../../ui/suggest";
import type { MapRenderer } from "../renderer";

/** Click points to measure a route; distances use the map note's `scale` on image maps. */
export function startMeasure(mr: MapRenderer, from?: L.LatLng) {
	const map = mr.map;
	if (!map || !mr.toolLayer) return;
	mr.endMode();
	const layer = mr.toolLayer;
	const pts: L.LatLng[] = from ? [from] : [];
	const line = L.polyline(pts, { className: "universeview-measure-line", weight: 3 }).addTo(layer);
	const rubber = L.polyline([], { className: "universeview-measure-line is-rubber", weight: 2, dashArray: "4 6" }).addTo(layer);
	const tip = L.tooltip({ permanent: true, direction: "right", className: "universeview-measure-tip", offset: [10, 0] });
	const scale = mr.mapScale();
	const total = (extra?: L.LatLng) => {
		const all = extra ? [...pts, extra] : pts;
		let d = 0;
		for (let i = 1; i < all.length; i++) d += mr.distance(all[i - 1], all[i]);
		return d;
	};
	/** " · 12 hexes" on a map with a hex grid. */
	const hexes = (all: L.LatLng[]) => {
		const w = mr.hexWidth();
		if (!w) return "";
		const n = hexSteps(all.map((p) => mr.fromLatLng(p)), w);
		return ` · ${n} hex${n === 1 ? "" : "es"}`;
	};
	const fmt = (d: number, all: L.LatLng[]) => {
		const travel = d > 0 ? mr.travelText(d, "measure") : undefined;
		const base = !mr.isImageMap
			? d >= 1000 ? `${(d / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })} km · ${(d / 1609.34).toLocaleString(undefined, { maximumFractionDigits: 1 })} mi` : `${Math.round(d)} m`
			: !scale ? `${Math.round(d).toLocaleString()} px` : `${(d * scale.perPx).toLocaleString(undefined, { maximumFractionDigits: 1 })} ${scale.unit}`;
		const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
		return travel ? `${esc(base + hexes(all))}<br><span class="universeview-route-travel">${esc(travel)}</span>` : esc(base + hexes(all));
	};
	const update = (cursor?: L.LatLng) => {
		line.setLatLngs(pts);
		rubber.setLatLngs(pts.length && cursor ? [pts[pts.length - 1], cursor] : []);
		const at = cursor ?? pts[pts.length - 1];
		if (at && pts.length) {
			tip.setLatLng(at).setContent(fmt(total(cursor), cursor ? [...pts, cursor] : pts));
			if (!layer.hasLayer(tip)) tip.addTo(layer);
		}
	};
	let done = false;
	const onClick = (evt: L.LeafletMouseEvent) => {
		if (done) {
			pts.length = 0;
			done = false;
		}
		pts.push(evt.latlng);
		update();
	};
	const onMove = (evt: L.LeafletMouseEvent) => !done && update(evt.latlng);
	const onDbl = (evt: L.LeafletMouseEvent) => {
		L.DomEvent.stop(evt);
		done = true;
		update();
	};
	mr.beginMode("measure", (evt) => {
		if (evt.key !== "Escape") return;
		evt.stopPropagation();
		mr.endMode();
	});
	mr.root.addClass("is-measuring");
	map.doubleClickZoom.disable();
	const hint = mr.isImageMap && !scale ? " · add `scale: 100 px = 5 km` to the map note for real distances" : "";
	mr.showBanner(`Measuring: click to add points · double-click to finish${hint}`, [{ label: "Done", cta: true, run: () => mr.endMode() }]);
	map.on("click", onClick);
	map.on("mousemove", onMove);
	map.on("dblclick", onDbl);
	mr.modeCleanup.push(() => {
		map.off("click", onClick);
		map.off("mousemove", onMove);
		map.off("dblclick", onDbl);
	});
	update();
}

export function distance(mr: MapRenderer, a: L.LatLng, b: L.LatLng): number {
	if (!mr.isImageMap) return mr.map!.distance(a, b);
	return Math.hypot(a.lat - b.lat, a.lng - b.lng);
}

/** `scale: 2.5` (units per pixel) with `unit: km`, or `scale: 100 px = 5 km`. */
export function mapScale(mr: MapRenderer): { perPx: number; unit: string } | undefined {
	const m = mr.plugin.index.get(mr.options.map);
	return parseScale(m?.props.scale, m?.props.unit ?? m?.props.units);
}

// ---- Travel: rings and journeys ------------------------------------------------------------------

/** Kilometres per map unit (image maps with a real scale; the world map measures in metres). */
export function kmPerMapUnit(mr: MapRenderer): number | undefined {
	if (!mr.isImageMap) return 0.001;
	const s = mr.mapScale();
	const k = s && kmPerUnit(s.unit);
	return s && k ? s.perPx * k : undefined;
}

/** Kilometres a day for a way of travelling: the world note's `travel:` speeds, or typical ones. */
export function speed(mr: MapRenderer, mode: string): number {
	const w = mr.plugin.index.worldFor(mr.options.folder ?? (mr.isImageMap ? mr.options.map : ""))?.travel ?? {};
	const alias: Record<string, string[]> = { foot: ["foot", "walk", "walking"], horse: ["horse", "riding", "ride"], wagon: ["wagon", "cart", "caravan"], boat: ["boat", "river", "barge"], ship: ["ship", "sea", "sail"] };
	for (const k of alias[mode] ?? [mode]) if (w[k] > 0) return w[k];
	return SPEED_KM[mode] ?? SPEED_KM.horse;
}

/** Kilometres a day along a kind of route, from the world note when it says. */
export function routeSpeed(mr: MapRenderer, kind: string): number {
	const w = mr.plugin.index.worldFor(mr.options.folder ?? (mr.isImageMap ? mr.options.map : ""))?.travel ?? {};
	if (w[kind] > 0) return w[kind];
	const by: Record<string, string> = { sea: "ship", river: "boat", road: "horse", trade: "wagon", path: "foot", rail: "rail" };
	const mode = by[kind];
	return (mode && w[mode] > 0 ? w[mode] : undefined) ?? ROUTE_SPEED[kind] ?? mr.speed("horse");
}

/** Circles showing how far you can travel in 1, 3, 7 and 14 days from a point. */
export function startRings(mr: MapRenderer, center: L.LatLng, name: string) {
	const map = mr.map;
	if (!map || !mr.toolLayer) return;
	const perUnit = mr.kmPerMapUnit();
	if (!perUnit) {
		new Notice("This map needs a scale with a real unit (e.g. `scale: 100 px = 5 km` on the map note) to show travel distances.");
		return;
	}
	mr.endMode();
	const layer = mr.toolLayer;
	let mode = "horse";
	let fitTo: L.Circle | undefined;
	const draw = () => {
		layer.clearLayers();
		const daysList = [1, 3, 7, 14];
		// Rings much bigger than the map (a fortnight by ship on a small island) only add clutter.
		const biggest = mr.isImageMap ? 3 * Math.max(mr.imageWidth, mr.imageHeight) : 20_000_000;
		fitTo = undefined;
		daysList.forEach((d, i) => {
			const km = mr.speed(mode) * d;
			const radius = mr.isImageMap ? km / perUnit : km * 1000;
			if (i > 0 && radius > biggest) return;
			const ring = L.circle(center, { radius, className: `universeview-ring ring-${i}`, weight: 1.5, interactive: false }).addTo(layer);
			if (d <= 3) fitTo = ring;
			const edge = mr.isImageMap ? L.latLng(center.lat + radius, center.lng) : L.latLng(center.lat + km / 111, center.lng);
			L.marker(edge, { icon: L.divIcon({ html: el("div", { cls: "universeview-ring-label", text: `${d} day${d > 1 ? "s" : ""}` }), className: "universeview-vertex-wrap", iconSize: [0, 0] }), interactive: false }).addTo(layer);
		});
	};
	mr.beginMode("rings", (evt) => {
		if (evt.key !== "Escape") return;
		evt.stopPropagation();
		mr.endMode();
	});
	mr.showBanner(`How far from ${name}: rings at 1, 3, 7 and 14 days of travel in a straight line`, [{ label: "Done", cta: true, run: () => mr.endMode() }], (b) => {
		const controls = el("div", { cls: "universeview-fill-controls" }, b);
		b.addClass("has-fill-controls");
		const sel = el("select", { cls: "universeview-fill-select", attr: { "aria-label": "Way of travelling" } }, controls);
		for (const [v, t] of [["foot", "On foot"], ["horse", "By horse"], ["wagon", "By wagon"], ["boat", "By river boat"], ["ship", "By ship"]]) sel.add(new Option(t, v));
		sel.value = mode;
		sel.addEventListener("change", () => {
			mode = sel.value;
			draw();
		});
	});
	draw();
	// Frame the 3-day ring so the nearer rings are readable and the outer ones show their reach.
	if (fitTo) map.flyToBounds(fitTo.getBounds().pad(0.15), { duration: motionMs(mr.plugin.settings, 500) / 1000 || 0.01 });
}

/** Asks for a destination, then shows the quickest way there along roads, rivers and sea lanes. */
export function journeyFrom(mr: MapRenderer, fromKey: string) {
	new EntityPickerModal(mr.plugin, ["place"], (to) => mr.showJourney(fromKey, to.key), "Journey to which place?").open();
}

export function networkNow(mr: MapRenderer) {
	const idx = mr.plugin.index;
	const key = `${mr.drawVersion}|${mr.options.at ?? ""}|${idx.version}`;
	if (mr.network?.key === key) return mr.network;
	const xy = (ll: L.LatLng): XY => [ll.lng, ll.lat];
	const routes: RouteLine[] = idx.all().flatMap((e) => mr.areasHere(e, "route").filter(({ t }) => mr.shapeNow(t)).map(({ t }) => ({ points: t.points.map((p) => xy(mr.pointToLatLng(p))), kind: t.kind ?? "road", name: t.name ?? e.name })));
	const terrain = idx.all().filter((e) => e.terrain && TERRAIN_SLOW[e.terrain]).flatMap((e) => mr.areasHere(e).map(({ t }) => ({ poly: t.points.map((p) => xy(mr.pointToLatLng(p))), factor: TERRAIN_SLOW[e.terrain!] })));
	mr.network = { key, routes, terrain, paths: new Map() };
	return mr.network;
}

/** The quickest way between two spots along the map's routes (in km where the map has a real scale, else in its own units). */
export function planBetween(mr: MapRenderer, la: L.LatLng, lb: L.LatLng) {
	const map = mr.map!;
	const perUnit = mr.kmPerMapUnit();
	const xy = (ll: L.LatLng): XY => [ll.lng, ll.lat];
	// Distances in km where the map has a real scale; otherwise in map units (no travel times then).
	const dist = (p: XY, q: XY) => (mr.isImageMap ? Math.hypot(p[0] - q[0], p[1] - q[1]) * (perUnit ?? 1) : map.distance(L.latLng(p[1], p[0]), L.latLng(q[1], q[0])) / 1000);
	const { routes, terrain } = mr.networkNow();
	const straight = dist(xy(la), xy(lb));
	const j = planJourney(routes, xy(la), xy(lb), {
		dist,
		speed: (k) => (perUnit ? mr.routeSpeed(k) : 1),
		footSpeed: perUnit ? mr.speed("foot") : 1,
		join: straight * 0.02,
		access: Math.max(straight * 0.25, perUnit ? 10 : 30),
		slow: terrain.length ? (p, q) => terrainFactor(p, q, terrain) : undefined,
	});
	return { j, perUnit };
}

/** The points of an event's path: its places in order, with each stretch following roads, rivers and sea lanes when that is quicker than a straight line. */
export function eventPath(mr: MapRenderer, e: Entity): L.LatLng[] {
	const stops = e.places.map((p) => mr.latLngOf(p.key)).filter((x): x is L.LatLng => !!x);
	if (stops.length < 2) return stops;
	const net = mr.networkNow();
	if (!net.routes.length || stops.length > 8) return stops;
	const out: L.LatLng[] = [stops[0]];
	for (let i = 1; i < stops.length; i++) {
		const a = stops[i - 1];
		const b = stops[i];
		const id = `${a.lat},${a.lng}>${b.lat},${b.lng}`;
		let leg = net.paths.get(id);
		if (!leg) {
			const { j } = mr.planBetween(a, b);
			// Only a stretch that really uses a route is bent; walking straight there stays a straight line.
			leg = j.legs.some((l) => l.kind !== "foot") ? j.path.map(([x, y]) => L.latLng(y, x)) : [a, b];
			net.paths.set(id, leg);
		}
		out.push(...leg.slice(1));
	}
	return out;
}

export function showJourney(mr: MapRenderer, fromKey: string, toKey: string) {
	const map = mr.map;
	const idx = mr.plugin.index;
	const a = idx.get(fromKey);
	const b = idx.get(toKey);
	const la = a && mr.toLatLng(a);
	const lb = b && mr.toLatLng(b);
	if (!map || !mr.toolLayer || !a || !b || !la || !lb) {
		new Notice("Both places need to be on this map.");
		return;
	}
	const { j, perUnit } = mr.planBetween(L.latLng(la), L.latLng(lb));
	mr.endMode();
	const layer = mr.toolLayer;
	const line = L.polyline(j.path.map(([x, y]) => L.latLng(y, x)), { className: "universeview-journey", weight: 5 }).addTo(layer);
	mr.arrowHead(layer, L.latLng(j.path[j.path.length - 2][1], j.path[j.path.length - 2][0]), L.latLng(lb), "var(--interactive-accent)", "universeview-move-head is-journey");
	map.flyToBounds(line.getBounds().pad(0.25), { duration: motionMs(mr.plugin.settings, 500) / 1000 || 0.01 });
	const fmtDist = (d: number) => (perUnit ? `${Math.round(d).toLocaleString()} km` : `${Math.round(d).toLocaleString()} ${mr.mapScale()?.unit ?? "px"}`);
	// Stepping on and off a road isn't worth mentioning.
	const legText = j.legs.filter((l) => l.distance >= Math.max(0.5, j.distance * 0.02)).map((l) => `${l.name && l.kind !== "foot" ? l.name : l.kind === "foot" ? "cross-country" : l.kind} ${fmtDist(l.distance)}${perUnit ? ` (${days(l.days)})` : ""}`).join(" → ");
	mr.beginMode("journey", (evt) => {
		if (evt.key !== "Escape") return;
		evt.stopPropagation();
		mr.endMode();
	});
	mr.showBanner(`${a.name} → ${b.name}: ${fmtDist(j.distance)}${perUnit ? `, about ${days(j.days)}` : ""}. ${legText}${perUnit ? "" : " (add a scale with a real unit to the map note for travel times)"}`, [
		{ label: "Done", cta: true, run: () => mr.endMode() },
	]);
}
