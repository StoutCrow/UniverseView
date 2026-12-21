import { TIMED, span } from "../../timing";
import * as L from "leaflet";
import { labelSpot, mainAxis, ringKey, type P2 } from "../../index/geometry";
import type { MapRenderer } from "./renderer";

export function scheduleDeclutter(mr: MapRenderer) {
	window.cancelAnimationFrame(mr.declutterFrame);
	mr.declutterFrame = window.requestAnimationFrame(() => (TIMED ? span("map.declutter", () => mr.declutter()) : mr.declutter()));
}

/**
 * Keeps names from overlapping: territory names and place names in one pass, the more important
 * first (big realms, then by a place's tier, importance and events), the rest hidden until zooming
 * in makes room for them.
 */
export function declutter(mr: MapRenderer) {
	const tree = mr.plugin.realms(mr.options.at);
	const items: { label: HTMLElement; weight: number; name: string }[] = [];
	for (const p of mr.pins) {
		const label = p.marker.getElement()?.querySelector(".universeview-pin-label") as HTMLElement | null;
		if (!label) continue;
		const rank = tree.nodes.get(p.place.key)?.rank ?? 7;
		const pinSize = /pin-size-(\w+)/.exec(p.marker.getElement()?.querySelector(".universeview-pin")?.className ?? "")?.[1] ?? "";
		const size = ({ tiny: 0, small: 2, medium: 4, large: 7, huge: 10 } as Record<string, number>)[pinSize] ?? 3;
		items.push({ label, weight: (10 - rank) * 15 + p.place.importance * 8 + size + Math.min(10, p.events.length), name: p.place.name });
	}
	// Territory names count by how big their land is on screen: a realm's name beats a town's.
	for (const label of Array.from(mr.root.querySelectorAll<HTMLElement>(".universeview-territory-label"))) {
		if (label.hasClass("is-tier-hidden") || label.hasClass("is-tiny")) continue;
		const across = Number(label.dataset.across ?? 0);
		items.push({ label, weight: 60 + Math.log2(Math.max(2, across)) * 12, name: label.textContent ?? "" });
	}
	for (const { label } of items) label.removeClass("is-crowded");
	if (!mr.plugin.settings.declutterLabels || !mr.options.showLabels) return;
	items.sort((a, b) => b.weight - a.weight || a.name.localeCompare(b.name));
	// Every name measured first, then the crowded ones hidden in one go: hiding a name while still
	// measuring made the browser lay the page out again for each name (slow with many on screen).
	// Names off screen can't collide with anything in view, so they're left out.
	const view = mr.mapEl.getBoundingClientRect();
	const boxes: { label: HTMLElement; r: DOMRect }[] = [];
	for (const { label } of items) {
		if (label.offsetParent === null) continue;
		const r = label.getBoundingClientRect();
		if (!r.width || r.right < view.left || r.left > view.right || r.bottom < view.top || r.top > view.bottom) continue;
		// Asked of the classes, not the computed opacity: a name just un-crowded is still fading back from 0, and skipping it left it over its neighbours.
		if (label.closest(".is-layer-hidden, .is-clustered, .is-tiny") || label.style.getPropertyValue("--uv-fade") === "0") continue;
		boxes.push({ label, r });
	}
	// Dots, count badges and cluster counts always show, so a name that runs under another pin's
	// marker reads cut ("…gland"): those count as taken too, except the name's own pin.
	const marks: { r: DOMRect; pin: Element | null }[] = [];
	for (const m of Array.from(mr.root.querySelectorAll(".universeview-pin-dot, .universeview-pin-count, .universeview-cluster-count"))) {
		const r = m.getBoundingClientRect();
		if (r.width && r.right >= view.left && r.left <= view.right && r.bottom >= view.top && r.top <= view.bottom) marks.push({ r, pin: m.closest(".universeview-pin") });
	}
	const hits = (r: DOMRect, t: DOMRect, room = 4) => r.left < t.right + room && t.left < r.right + room && r.top < t.bottom + 2 && t.top < r.bottom + 2;
	const taken: DOMRect[] = [];
	const crowded: HTMLElement[] = [];
	for (const { label, r } of boxes) {
		const pin = label.closest(".universeview-pin");
		// A little room around each name.
		if (taken.some((t) => hits(r, t)) || marks.some((m) => m.pin !== pin && hits(r, m.r, 0))) crowded.push(label);
		else taken.push(r);
	}
	for (const label of crowded) label.addClass("is-crowded");
}

/**
 * Puts each area's name where there's most room for it (the point farthest from its border, not
 * the middle of its outline, which can fall in a bay or outside it), with a second spot clear of
 * its sub-lands for when it's split open; long thin lands get their name tilted along them.
 */
export function placeAreaLabels(mr: MapRenderer) {
	// World maps store [lat, lng]: turned to screen-like x right, y down for the angle.
	const screenish = (p: P2): P2 => (mr.isImageMap ? p : [p[1], -p[0]]);
	// Spots are kept by shape: a redraw that moves no border works none of them out again.
	const cache = mr.spotCache;
	if (cache.size > 4000) cache.clear();
	const keys = new Map(mr.areaPolys.map((a) => [a, ringKey(a.points as P2[])]));
	const spotFor = (id: string, make: () => { p: P2; room: number }) => {
		let s = cache.get(id);
		if (!s) cache.set(id, (s = make()));
		return s;
	};
	for (const a of mr.areaPolys) {
		if (!a.labelMarker || a.points.length < 3) continue;
		const ring = a.points as P2[];
		const own = keys.get(a)!;
		a.spot = spotFor(own, () => labelSpot(ring));
		const subAreas = mr.areaPolys.filter((x) => x.owner !== a.owner && x.chain.includes(a.owner));
		const subs = subAreas.map((x) => x.points as P2[]);
		const open = subs.length ? spotFor(`${own}|${subAreas.map((x) => keys.get(x)).join(",")}`, () => labelSpot(ring, subs)) : a.spot;
		a.openSpot = open.room > 0 ? open : a.spot;
		a.labelMarker.setLatLng(mr.pointToLatLng(a.spot.p));
		const label = (a.poly as L.Polygon & { _label?: HTMLElement })._label;
		if (!label) continue;
		const axis = mainAxis(ring.map(screenish));
		const deg = (axis.angle * 180) / Math.PI;
		label.style.rotate = axis.stretch > 1.7 && Math.abs(deg) > 6 ? `${Math.max(-35, Math.min(35, deg))}deg` : "";
	}
}

/**
 * Territory names scale with the area's size on screen and disappear when it's too small. Small
 * areas themselves fade out as you zoom out (unless you can't zoom in any further), so a map of
 * many provinces reads as its realms from afar.
 */
export function sizeTerritoryLabels(mr: MapRenderer) {
	const map = mr.map;
	if (!map || !mr.territoryLayer) return;
	// With tiers, small areas show as their realm instead of fading.
	const limit = mr.options.fadeSmall === false || (mr.tiersOn && mr.realmTree) ? 0 : mr.plugin.settings.fadeAreaPx ?? 0;
	const atMax = map.getZoom() >= map.getMaxZoom() - 0.25;
	mr.territoryLayer.eachLayer((l) => {
		const label = (l as L.Polygon & { _label?: HTMLElement })._label;
		if (!label || !(l instanceof L.Polygon)) return;
		const b = l.getBounds();
		const ne = map.latLngToContainerPoint(b.getNorthEast());
		const sw = map.latLngToContainerPoint(b.getSouthWest());
		const w = Math.abs(ne.x - sw.x);
		const h = Math.abs(ne.y - sw.y);
		// Sized to the open space round its spot when known (a wide land with a narrow middle), else its width.
		const room = Number(label.dataset.room);
		// Measured over a long stretch and scaled down: Leaflet rounds screen points to whole pixels.
		const roomPx = room > 0 ? (map.latLngToContainerPoint(mr.pointToLatLng([room * 100, 0])).distanceTo(map.latLngToContainerPoint(mr.pointToLatLng([0, 0]))) / 100) : 0;
		const across0 = roomPx > 0 ? Math.min(w, roomPx * 2.6) : w;
		const size = Math.max(9, Math.min(26, (across0 * 1.3) / Math.max(4, label.textContent.length)));
		label.style.fontSize = `${size}px`;
		label.toggleClass("is-tiny", w < 60);
		// Fully shown from `limit` pixels across (the geometric mean of width and height), gone at half that.
		const across = Math.sqrt(w * h);
		label.dataset.across = String(Math.round(across));
		const fade = !limit || atMax ? 1 : Math.max(0, Math.min(1, (across - limit / 2) / (limit / 2)));
		const path = l.getElement() as HTMLElement | undefined;
		if (path) {
			path.style.opacity = fade >= 1 ? "" : String(fade);
			path.classList.toggle("is-faded-out", fade < 0.2);
		}
		if (fade >= 1) label.style.removeProperty("--uv-fade");
		else label.style.setProperty("--uv-fade", String(Math.max(0, fade * 2 - 1)));
	});
}
