/** Shape mode's whole-area tools: take in a neighbour, move, smooth. Each is one undo step, dated like any outline edit. */
import * as L from "leaflet";
import { Notice } from "obsidian";
import { moveRing, smoothRing } from "../../../index/areatools";
import type { P2 } from "../../../index/geometry";
import { landAt } from "../../../index/mapmaking";
import { mergeInto } from "../../../index/merge";
import type { Entity } from "../../../types";
import { entityColor } from "../../common";
import type { MapRenderer } from "../renderer";
import { round } from "../shared";

const ringOf = (mr: MapRenderer, e: Entity, n: number) => mr.areasHere(e).find((a) => a.n === n)?.t.points as P2[] | undefined;
const rounded = (ring: P2[]): P2[] => ring.map(([x, y]) => [round(x, 2), round(y, 2)]);

export async function smoothArea(mr: MapRenderer, e: Entity, n: number) {
	const ring = ringOf(mr, e, n);
	if (!ring) return;
	const shared = mr.drawnAreas.filter((a) => a.key !== e.key).flatMap((a) => a.points as P2[]);
	await mr.plugin.saveTerritory(e.key, mr.options.map, n, rounded(smoothRing(ring, shared)), [], true);
	new Notice(`Smoothed ${e.name}. Undo puts the corners back.`);
}

/** Click another land's area touching this one: this one grows by it, and that one goes (or ends, at a date). */
export function takeIn(mr: MapRenderer, e: Entity, n: number) {
	const map = mr.map;
	const ring = ringOf(mr, e, n);
	if (!map || !ring) return;
	const click = (evt: L.LeafletMouseEvent) => {
		const at = mr.fromLatLng(evt.latlng) as P2;
		const areas = mr.drawnAreas.filter((a) => a.key !== e.key).map((a) => ({ key: a.key, ring: a.points as P2[] }));
		const key = landAt(at, areas);
		const hit = mr.drawnAreas.find((a) => a.key === key && landAt(at, [{ key: a.key, ring: a.points as P2[] }]));
		const other = hit && mr.plugin.index.get(hit.key);
		if (!hit || !other) return void new Notice(`Click another land's area.`);
		const res = mergeInto(ring, [hit.points as P2[]]);
		if (!res || res.detached.length) return void new Notice(`${other.name} doesn't touch this area.`);
		mr.endMode();
		void mr.plugin.undoGroup(`${e.name} takes in ${other.name}`, async () => {
			await mr.plugin.saveTerritory(e.key, mr.options.map, n, rounded(res.ring), [], true);
			await mr.plugin.deleteArea(other.key, mr.options.map, hit.n);
		});
	};
	mr.beginMode("expand", (evt) => {
		if (evt.key === "Escape") mr.endMode();
	});
	map.on("click", click);
	mr.modeCleanup.push(() => map.off("click", click));
	mr.showBanner(`Click an area touching ${e.name} to take it in`, [{ label: "Cancel", run: () => mr.endMode() }]);
}

export function moveArea(mr: MapRenderer, e: Entity, n: number) {
	const map = mr.map;
	const ring = ringOf(mr, e, n);
	if (!map || !ring || !mr.toolLayer) return;
	mr.beginMode("expand", (evt) => {
		if (evt.key === "Escape") mr.endMode();
	});
	const ghost = L.polygon(ring.map((p) => mr.pointToLatLng(p)), { className: "universeview-territory is-draft uv-move-area", interactive: true }).addTo(mr.toolLayer);
	(ghost.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", entityColor(mr.plugin, e));
	let from: P2 | undefined;
	let by: P2 = [0, 0];
	const down = (evt: L.LeafletMouseEvent) => {
		from = mr.fromLatLng(evt.latlng) as P2;
		map.dragging.disable();
	};
	const move = (evt: L.LeafletMouseEvent) => {
		if (!from) return;
		const at = mr.fromLatLng(evt.latlng) as P2;
		by = [at[0] - from[0], at[1] - from[1]];
		ghost.setLatLngs(moveRing(ring, ...by).map((p) => mr.pointToLatLng(p)));
	};
	const up = () => {
		if (!from) return;
		from = undefined;
		mr.endMode();
		if (by[0] || by[1]) void mr.plugin.saveTerritory(e.key, mr.options.map, n, rounded(moveRing(ring, ...by)), [], true);
	};
	ghost.on("mousedown", down);
	map.on("mousemove", move);
	map.on("mouseup", up);
	mr.modeCleanup.push(() => {
		map.off("mousemove", move);
		map.off("mouseup", up);
		map.dragging.enable();
	});
	mr.showBanner(`Drag ${e.name}'s area to move it`, [{ label: "Cancel", run: () => mr.endMode() }]);
}
