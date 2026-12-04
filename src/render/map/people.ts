import * as L from "leaflet";
import type { Entity } from "../../types";
import { el, entityColor, openEntity } from "../common";
import { isMovement, pathPoint, progress } from "../../index/eventkinds";
import { eventAt, locationAt } from "../../index/whereabouts";
import type { MapRenderer } from "./renderer";

export function drawPeople(mr: MapRenderer) {
	const layer = mr.peopleLayer;
	if (!layer) return;
	layer.clearLayers();
	const at = mr.options.at;
	if (!mr.options.showPeople || at === undefined) return;
	const idx = mr.plugin.index;
	const within = mr.withinSet();
	const spots = new Map<string, { ll: L.LatLng; people: Entity[]; place?: string }>();
	for (const p of idx.all("person")) {
		if ((p.start && p.start.start > at) || (p.end && p.end.end < at) || !mr.seen(p.key)) continue;
		if (mr.options.folder && !p.path.startsWith(mr.options.folder + "/")) continue;
		if (mr.options.only && !mr.options.only.has(p.key)) continue;
		const events = idx.events(p.key);
		const ev = eventAt(p, events, at);
		let ll: L.LatLng | undefined;
		let place: string | undefined;
		if (ev && isMovement(ev) && ev.places.length > 1) {
			const pts = mr.eventPath(ev);
			if (pts.length > 1) {
				const [lat, lng] = pathPoint(pts.map((x) => [x.lat, x.lng] as [number, number]), progress(ev, at));
				ll = L.latLng(lat, lng);
			}
		}
		if (!ll) {
			place = locationAt(p, events, at)?.key;
			ll = place ? mr.latLngOf(place) : undefined;
		}
		if (!ll || (within && !(ev ? ev.places.some((r) => within.has(r.key)) : place && within.has(place)))) continue;
		const id = `${ll.lat.toFixed(4)},${ll.lng.toFixed(4)}`;
		const spot = spots.get(id) ?? { ll, people: [], place };
		spot.people.push(p);
		spots.set(id, spot);
	}
	for (const { ll, people, place } of spots.values()) {
		const html = el("div", { cls: "uv-person-dot", text: people.length > 1 ? String(people.length) : (people[0].name.charAt(0) || "?").toUpperCase() });
		html.style.setProperty("--pin-color", entityColor(mr.plugin, people[0]));
		const names = people.map((p) => p.name);
		L.marker(ll, { icon: L.divIcon({ html, className: "universeview-pin-wrap", iconSize: [0, 0] }), zIndexOffset: 900 })
			.bindTooltip(names.length > 8 ? `${names.slice(0, 8).join(", ")} and ${names.length - 8} more` : names.join(", "), { direction: "top", offset: [0, -10] })
			.on("click", (evt: L.LeafletMouseEvent) => openEntity(mr.plugin, people.length === 1 || !place ? people[0].key : place, evt.originalEvent))
			.addTo(layer);
	}
}
