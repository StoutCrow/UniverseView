/** Shape mode's whole-area tools: take in a neighbour, move, smooth. Each is one undo step, dated like any outline edit. */
import * as L from "leaflet";
import { Notice } from "obsidian";
import { moveRing, smoothRing } from "../../../index/areatools";
import { cutPieces } from "../../../index/cut";
import type { P2 } from "../../../index/geometry";
import { landAt } from "../../../index/mapmaking";
import { mergeInto } from "../../../index/merge";
import type { Entity } from "../../../types";
import { toolSheet } from "../../../ui/toolsheet";
import { el, entityColor } from "../../common";
import type { MapRenderer } from "../renderer";
import { round } from "../shared";

const ringOf = (mr: MapRenderer, e: Entity, n: number) => mr.areasHere(e).find((a) => a.n === n)?.t.points;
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
		const at = mr.fromLatLng(evt.latlng);
		const areas = mr.drawnAreas.filter((a) => a.key !== e.key).map((a) => ({ key: a.key, ring: a.points }));
		const key = landAt(at, areas);
		const hit = mr.drawnAreas.find((a) => a.key === key && landAt(at, [{ key: a.key, ring: a.points }]));
		const other = hit && mr.plugin.index.get(hit.key);
		if (!hit || !other) return void new Notice(`Click another land's area.`);
		const res = mergeInto(ring, [hit.points]);
		if (!res || res.detached.length) return void new Notice(`${other.name} doesn't touch this area.`);
		mr.endMode();
		void mr.plugin.undoGroup(`${e.name} takes in ${other.name}`, async () => {
			await mr.plugin.saveTerritory(e.key, mr.options.map, n, rounded(res.ring), [], true);
			// Not a Delete: at a story-clock date it ends the taken area there instead of erasing its past.
			await mr.plugin.saveTerritory(other.key, mr.options.map, hit.n, null);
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
		from = mr.fromLatLng(evt.latlng);
		map.dragging.disable();
	};
	const move = (evt: L.LeafletMouseEvent) => {
		if (!from) return;
		const at = mr.fromLatLng(evt.latlng);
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

/** Draw as many lines as you like across an area, then name the pieces: the biggest stays, the rest become lands under it. */
export function cutSeveral(mr: MapRenderer, e: Entity, n: number) {
	const map = mr.map;
	const ring = ringOf(mr, e, n);
	const layer = mr.toolLayer;
	if (!map || !ring || !layer) return;
	let pieces: P2[][] = [ring];
	const before: P2[][][] = [];
	let pts: L.LatLng[] = [];
	const color = entityColor(mr.plugin, e);
	const shown = L.layerGroup().addTo(layer);
	const line = L.polyline([], { className: "universeview-draft-line uv-split-line", weight: 3 }).addTo(layer);
	const rubber = L.polyline([], { className: "universeview-draft-line", weight: 2, dashArray: "4 6" }).addTo(layer);
	const draw = () => {
		shown.clearLayers();
		pieces.forEach((piece, i) => {
			const poly = L.polygon(piece.map((p) => mr.pointToLatLng(p)), { className: "universeview-territory is-draft uv-split-target", weight: 2, fillOpacity: 0.12, interactive: false }).addTo(shown);
			(poly.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", color);
			if (pieces.length > 1) L.marker(poly.getBounds().getCenter(), { icon: L.divIcon({ html: el("div", { cls: "uv-cut-number", text: String(i + 1) }), className: "universeview-vertex-wrap", iconSize: [0, 0] }), interactive: false, keyboard: false }).addTo(shown);
		});
		line.setLatLngs(pts);
	};
	const cut = () => {
		if (pts.length < 2) return void new Notice("Draw a line across the area: at least two points.");
		const next = cutPieces(pieces, pts.map((ll) => mr.fromLatLng(ll)));
		if (!next) return void new Notice("The line has to cross a piece from side to side: start and end outside it.");
		before.push(pieces);
		pieces = next;
		pts = [];
		rubber.setLatLngs([]);
		draw();
	};
	const name = () => {
		if (pieces.length < 2) return void new Notice("Make a cut first.");
		const fields = pieces.slice(1).map((_, i) => ({ key: `n${i}`, kind: "text" as const, label: `Name of piece ${i + 2}` }));
		const parts = pieces;
		toolSheet(mr.plugin, {
			title: `Cut ${e.name} into ${parts.length}`,
			icon: "scissors",
			intro: `Piece 1 stays ${e.name}. Each other piece becomes a land of its own under it.`,
			fields,
			check: (v) => {
				const names = fields.map((f) => v[f.key].trim().toLowerCase());
				if (names.some((x) => !x)) return "Name every piece.";
				if (new Set(names).size < names.length) return "Each name once.";
				const taken = fields.find((f) => mr.plugin.index.findByName(v[f.key].trim()));
				return taken ? `There's already a note called ${v[taken.key].trim()}.` : undefined;
			},
			preview: (v) => fields.map((f) => v[f.key].trim() || "…").join(", "),
			submit: "Cut it",
			run: (v) => {
				mr.endMode();
				const mapKey = mr.options.map;
				void mr.plugin.undoGroup(`Cut ${e.name} into ${parts.length}`, async () => {
					// The notes first: making one can move the parent into a folder of its own, and nothing is
					// reshaped until every piece has somewhere to go.
					const parentNow = async () => {
						for (let i = 0; i < 50; i++) {
							const found = mr.plugin.index.findByName(e.name);
							if (found && mr.plugin.app.vault.getAbstractFileByPath(found.key)) return found.key;
							await new Promise((done) => window.setTimeout(done, 100));
						}
						return undefined;
					};
					const files: string[] = [];
					for (const f of fields) {
						const parent = await parentNow();
						const file = parent ? await mr.plugin.createChildLand(parent, v[f.key].trim(), false) : undefined;
						if (!file) return void new Notice(`Couldn't make ${v[f.key].trim()}, so ${e.name} keeps its shape. Try the cut again.`);
						files.push(file.path);
					}
					const parent = await parentNow();
					if (!parent) return;
					await mr.plugin.saveTerritory(parent, mapKey, n, rounded(parts[0]), [], true);
					for (const [i, path] of files.entries()) await mr.plugin.saveTerritory(path, mapKey, null, rounded(parts[i + 1]), [], true);
				});
			},
		});
	};
	const undoCut = () => {
		if (pts.length) pts.pop();
		else pieces = before.pop() ?? pieces;
		draw();
	};
	mr.beginMode("paint", (evt) => {
		if (evt.key === "Escape") mr.endMode();
		else if (evt.key === "Enter") cut();
		else if (evt.key === "Backspace") undoCut();
		else return;
		evt.preventDefault();
		evt.stopPropagation();
	});
	const move = (evt: L.LeafletMouseEvent) => rubber.setLatLngs(pts.length ? [pts[pts.length - 1], evt.latlng] : []);
	const click = (evt: L.LeafletMouseEvent) => {
		pts.push(evt.latlng);
		draw();
	};
	const dbl = (evt: L.LeafletMouseEvent) => {
		L.DomEvent.stop(evt);
		pts.pop();
		cut();
	};
	mr.root.addClass("is-painting");
	map.doubleClickZoom.disable();
	map.on("mousemove", move);
	map.on("click", click);
	map.on("dblclick", dbl);
	mr.modeCleanup.push(() => {
		map.off("mousemove", move);
		map.off("click", click);
		map.off("dblclick", dbl);
	});
	draw();
	mr.showBanner(`Cut ${e.name}: click along a line across it, then Enter. Repeat for more pieces · Backspace undoes`, [
		{ label: "Cancel", run: () => mr.endMode() },
		{ label: "Cut line", run: cut },
		{ label: "Name the pieces", cta: true, run: name },
	]);
}
