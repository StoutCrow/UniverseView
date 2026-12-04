import * as L from "leaflet";
import { Notice } from "obsidian";
import { brushShape } from "../../../index/merge";
import { el, entityColor, icon } from "../../common";
import { fillFrom, Pt, simplifyRing, traceOutlines } from "../../fill";
import { mapNoteSheet } from "../../../ui/territoryactions";
import { lightTile, panelSection, panelTile } from "../../../ui/toolpanel";
import { writePoints } from "../../../index/reader";
import type { MapNote } from "../../../settings";
import { COVER_KEY, COVER_KINDS, LABELS_KEY, LABEL_KINDS, MARKER_KINDS, applyStroke, writeCover, writeLabels, type CoverArea } from "../../../index/mapmaking";
import { coverSwatch, drawCover } from "../../mapmaking";
import type { MapRenderer } from "../renderer";
import { ROUTE_KINDS, simplify } from "../shared";

/** Draw a road, river or sea lane for a note: click points or drag freehand; shows length and travel time as you go. */
export function startRoute(mr: MapRenderer, ownerKey: string) {
	const map = mr.map;
	const owner = mr.plugin.index.get(ownerKey);
	if (!map || !owner || !mr.toolLayer) return;
	mr.endMode();
	const color = entityColor(mr.plugin, owner);
	const pts: L.LatLng[] = [];
	const layer = mr.toolLayer;
	const line = L.polyline([], { className: `universeview-route kind-${mr.routeKind} is-draft`, weight: 4 }).addTo(layer);
	const rubber = L.polyline([], { className: "universeview-draft-line", weight: 2, dashArray: "4 6" }).addTo(layer);
	const dots = L.layerGroup().addTo(layer);
	let info: HTMLElement | undefined;
	const paint = (cursor?: L.LatLng) => {
		line.setLatLngs(pts);
		const elx = line.getElement() as HTMLElement | undefined;
		elx?.style.setProperty("--route-color", color);
		elx?.setAttribute("class", `leaflet-interactive universeview-route kind-${mr.routeKind} is-draft`);
		(rubber.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", color);
		dots.clearLayers();
		for (const p of pts) {
			const d = el("div", { cls: "universeview-vertex" });
			d.style.setProperty("--terr-color", color);
			L.marker(p, { icon: L.divIcon({ html: d, className: "universeview-vertex-wrap", iconSize: [0, 0] }), interactive: false }).addTo(dots);
		}
		const all = cursor && pts.length ? [...pts, cursor] : pts;
		const len = mr.lineLength(all);
		if (info) info.setText(all.length > 1 ? `${mr.formatDistance(len)}${mr.travelText(len, mr.routeKind) ? ` · ${mr.travelText(len, mr.routeKind)}` : ""}` : "");
	};
	const finish = () => {
		if (pts.length < 2) {
			new Notice("A route needs at least two points.");
			return;
		}
		const simplified = pts.length > 12 ? simplify(pts.map((p) => map.latLngToLayerPoint(p)), 1.5).map((p) => map.layerPointToLatLng(p)) : pts;
		const points = simplified.map((ll) => mr.fromLatLng(ll));
		mr.endMode();
		void mr.plugin.saveShapes("route", owner.key, mr.options.map, null, points, [], mr.routeKind).then(() => new Notice(`Drew a ${mr.routeKind} for ${owner.name}`));
	};
	const undo = () => {
		pts.pop();
		paint();
	};
	mr.beginMode("route", (evt) => {
		if (evt.key === "Escape") mr.endMode();
		else if (evt.key === "Enter") finish();
		else if (evt.key === "Backspace" || (evt.key === "z" && (evt.ctrlKey || evt.metaKey))) {
			evt.preventDefault();
			undo();
		} else return;
		evt.stopPropagation();
	});
	mr.root.addClass("is-painting");
	map.dragging.disable();
	map.doubleClickZoom.disable();
	mr.showBanner(`Route for ${owner.name}: click points or drag along it · Enter or double-click to finish`, [
		{ label: "Undo", run: undo },
		{ label: "Cancel", run: () => mr.endMode() },
		{ label: "Finish", cta: true, run: finish },
	], (b) => {
		const controls = el("div", { cls: "universeview-fill-controls" }, b);
		b.addClass("has-fill-controls");
		const kind = el("select", { cls: "universeview-fill-select", attr: { "aria-label": "Kind of route" } }, controls);
		for (const [v, t] of ROUTE_KINDS) kind.add(new Option(t, v));
		kind.value = mr.routeKind;
		kind.addEventListener("change", () => {
			mr.routeKind = kind.value;
			paint();
		});
		info = el("span", { cls: "universeview-fill-status" }, controls);
	});
	let down: { ll: L.LatLng; pt: L.Point; free: boolean } | null = null;
	const onDown = (evt: L.LeafletMouseEvent) => {
		if (evt.originalEvent.button === 0) down = { ll: evt.latlng, pt: evt.containerPoint, free: false };
	};
	const onMove = (evt: L.LeafletMouseEvent) => {
		if (down) {
			if (!down.free && evt.containerPoint.distanceTo(down.pt) > 8) {
				down.free = true;
				pts.push(down.ll);
			}
			const last = pts[pts.length - 1];
			if (down.free && (!last || map.latLngToContainerPoint(last).distanceTo(evt.containerPoint) > 6)) pts.push(evt.latlng);
		}
		rubber.setLatLngs(pts.length ? [pts[pts.length - 1], evt.latlng] : []);
		paint(evt.latlng);
	};
	const onUp = (evt: L.LeafletMouseEvent) => {
		if (!down) return;
		const wasFree = down.free;
		down = null;
		if (!wasFree) pts.push(evt.latlng);
		paint();
	};
	const onDbl = (evt: L.LeafletMouseEvent) => {
		L.DomEvent.stop(evt);
		pts.pop();
		finish();
	};
	map.on("mousedown", onDown);
	map.on("mousemove", onMove);
	map.on("mouseup", onUp);
	map.on("dblclick", onDbl);
	mr.modeCleanup.push(() => {
		map.off("mousedown", onDown);
		map.off("mousemove", onMove);
		map.off("mouseup", onUp);
		map.off("dblclick", onDbl);
	});
}

/** Draw a sticky note, an arrow or a line on the map for planning. */
export function startAnnotate(mr: MapRenderer) {
	const map = mr.map;
	if (!map || !mr.toolLayer) return;
	mr.endMode();
	const layer = mr.toolLayer;
	let kind: MapNote["kind"] = "note";
	let color = "#e8b33a";
	const pts: L.LatLng[] = [];
	const draft = L.polyline([], { className: "universeview-map-line is-draft", weight: 3, dashArray: "4 6" }).addTo(layer);
	// The points placed so far, and (for an arrow) where its head will go, so it's clear something is happening.
	const marks = L.layerGroup().addTo(layer);
	let status: HTMLElement | undefined;
	const showDraft = () => {
		draft.setLatLngs(pts);
		marks.clearLayers();
		for (const p of pts) L.circleMarker(p, { radius: 4, className: "uv-note-point", interactive: false }).addTo(marks);
		if (kind === "arrow" && pts.length >= 2) mr.arrowHead(marks, pts[pts.length - 2], pts[pts.length - 1], color, "universeview-move-head is-note");
		status?.setText(kind === "note" ? "" : !pts.length ? `Click where the ${kind} starts` : pts.length === 1 ? "Click where it goes next" : `${pts.length} points · Finish to place the ${kind}`);
	};
	const finishLine = (quiet = false) => {
		if (pts.length < 2) {
			if (!quiet) new Notice(`Click at least two points for the ${kind}.`);
			return;
		}
		const points = writePoints(pts.map((ll) => mr.fromLatLng(ll)));
		pts.length = 0;
		showDraft();
		// A label can be added afterwards from its right-click menu.
		void mr.saveMapNotes([...mr.mapNotes(), { kind, points, color }], `Add a map ${kind}`).then(() => new Notice(`Placed the ${kind}. Right-click it to label or delete it.`));
	};
	const undoPoint = () => {
		pts.pop();
		showDraft();
	};
	mr.beginMode("notes", (evt) => {
		if (evt.key === "Escape") mr.endMode();
		else if (evt.key === "Enter" && kind !== "note") finishLine();
		else if (evt.key === "Backspace" && kind !== "note") undoPoint();
		else return;
		evt.preventDefault();
		evt.stopPropagation();
	});
	mr.root.addClass("is-measuring");
	map.doubleClickZoom.disable();
	mr.showBanner("Map notes: click to place a note, or click points for an arrow or line, then Finish (or Enter, or double-click) · right-click a note or line to label or delete it", [
		{ label: "Undo point", run: undoPoint },
		{ label: "Finish", run: () => finishLine() },
		// Done keeps an arrow or line in progress rather than throwing it away.
		{
			label: "Done",
			cta: true,
			run: () => {
				finishLine(true);
				mr.endMode();
			},
		},
	], (b) => {
		const controls = el("div", { cls: "universeview-fill-controls" }, b);
		b.addClass("has-fill-controls");
		// What to draw, as buttons rather than a dropdown.
		const seg = el("div", { cls: "uv-banner-segments" }, controls);
		for (const [v, t, ic] of [["note", "Note", "sticky-note"], ["arrow", "Arrow", "move-up-right"], ["line", "Line", "spline"]] as const) {
			const s = el("button", { cls: "uv-banner-segment" + (kind === v ? " is-active" : "") }, seg);
			icon(el("span", {}, s), ic);
			el("span", { text: t }, s);
			s.addEventListener("click", (evt) => {
				evt.stopPropagation();
				kind = v;
				pts.length = 0;
				showDraft();
				seg.querySelectorAll(".is-active").forEach((x) => x.removeClass("is-active"));
				s.addClass("is-active");
			});
		}
		status = el("span", { cls: "universeview-fill-status" }, controls);
		const colors = el("div", { cls: "universeview-note-colors" }, controls);
		for (const c of ["#e8b33a", "#e05252", "#3d8fd1", "#3bb273", "#9b59b6", "#333333"]) {
			const sw = el("button", { cls: "universeview-note-swatch" + (c === color ? " is-active" : ""), attr: { "aria-label": `Colour ${c}` } }, colors);
			sw.style.background = c;
			sw.addEventListener("click", (evt) => {
				evt.stopPropagation();
				color = c;
				colors.querySelectorAll(".is-active").forEach((x) => x.removeClass("is-active"));
				sw.addClass("is-active");
				showDraft();
			});
		}
	});
	const onClick = (evt: L.LeafletMouseEvent) => {
		if (kind === "note") {
			const at = evt.latlng;
			mapNoteSheet(mr.plugin, { kind: "note", color, isNew: true }, (text, c) => void mr.saveMapNotes([...mr.mapNotes(), { kind: "note", points: writePoints([mr.fromLatLng(at)]), text, color: c }], "Add a map note"));
			return;
		}
		pts.push(evt.latlng);
		showDraft();
	};
	const onDbl = (evt: L.LeafletMouseEvent) => {
		L.DomEvent.stop(evt);
		if (kind !== "note") {
			// The double-click's second click added a point on top of the last one.
			if (pts.length > 2) pts.pop();
			finishLine();
		}
	};
	map.on("click", onClick);
	map.on("dblclick", onDbl);
	mr.modeCleanup.push(() => {
		map.off("click", onClick);
		map.off("dblclick", onDbl);
	});
}

/** Markers: pick a kind, click the map, name it. */
export function startMarkers(mr: MapRenderer) {
	const map = mr.map;
	if (!map || !mr.toolLayer) return;
	mr.endMode();
	let kind = "ruin";
	mr.beginMode("markers", (evt) => {
		if (evt.key !== "Escape") return;
		evt.stopPropagation();
		mr.endMode();
	});
	mr.root.addClass("is-measuring");
	mr.showBanner("Markers: pick a kind, then click the map where it goes · right-click a marker to edit, move or delete it", [{ label: "Done", cta: true, run: () => mr.endMode() }], (b) => {
		b.addClass("has-fill-controls");
		const grid = panelSection(el("div", { cls: "uv-making-kinds" }, b), undefined, "pics");
		for (const k of MARKER_KINDS) {
			const s = panelTile(grid, {
				picture: (box) => icon(el("span", { cls: "uv-marker-badge" }, box), k.icon),
				label: k.label,
				on: k.id === kind,
				run: () => {
					kind = k.id;
					lightTile(grid, s);
				},
			});
		}
	});
	const onClick = (evt: L.LeafletMouseEvent) => mr.addMarker(mr.fromLatLng(evt.latlng), kind);
	map.on("click", onClick);
	mr.modeCleanup.push(() => map.off("click", onClick));
}

/** Lettering: click once for a level name, or along a line for a curved one, then Finish and name it. */
export function startLettering(mr: MapRenderer, start?: L.LatLng) {
	const map = mr.map;
	if (!map || !mr.toolLayer) return;
	mr.endMode();
	const layer = mr.toolLayer;
	let kind = "sea";
	const pts: L.LatLng[] = start ? [start] : [];
	const draft = L.polyline([], { className: "universeview-map-line is-draft", weight: 2, dashArray: "4 6" }).addTo(layer);
	const marks = L.layerGroup().addTo(layer);
	const show = () => {
		draft.setLatLngs(pts);
		marks.clearLayers();
		for (const p of pts) L.circleMarker(p, { radius: 4, className: "uv-note-point", interactive: false }).addTo(marks);
	};
	const finish = () => {
		if (!pts.length) return void new Notice("Click where the name goes first.");
		const points = pts.map((ll) => mr.fromLatLng(ll));
		pts.length = 0;
		show();
		mr.labelSheet({ kind }, true, (v) => void mr.saveMaking(LABELS_KEY, writeLabels([...mr.labelsHere(), { ...v, points }]), "Add a map name"));
	};
	mr.beginMode("lettering", (evt) => {
		if (evt.key === "Escape") mr.endMode();
		else if (evt.key === "Enter") finish();
		else if (evt.key === "Backspace") {
			pts.pop();
			show();
		} else return;
		evt.preventDefault();
		evt.stopPropagation();
	});
	mr.root.addClass("is-measuring");
	map.doubleClickZoom.disable();
	mr.showBanner("Names: click once for a level name, or click along a coast or a range for a curved one, then Finish (or Enter) · right-click a name to edit or delete it", [
		{ label: "Undo point", run: () => { pts.pop(); show(); } },
		{ label: "Finish", run: finish },
		{ label: "Done", cta: true, run: () => mr.endMode() },
	], (b) => {
		const controls = el("div", { cls: "universeview-fill-controls" }, b);
		b.addClass("has-fill-controls");
		const sel = el("select", { cls: "universeview-fill-select", attr: { "aria-label": "What kind of name" } }, controls);
		for (const k of LABEL_KINDS) sel.add(new Option(k.label, k.id));
		sel.value = kind;
		sel.addEventListener("change", () => (kind = sel.value));
	});
	show();
	const onClick = (evt: L.LeafletMouseEvent) => {
		pts.push(evt.latlng);
		show();
	};
	const onDbl = (evt: L.LeafletMouseEvent) => {
		L.DomEvent.stop(evt);
		if (pts.length > 1) pts.pop();
		finish();
	};
	map.on("click", onClick);
	map.on("dblclick", onDbl);
	mr.modeCleanup.push(() => {
		map.off("click", onClick);
		map.off("dblclick", onDbl);
	});
	if (start) finish();
}

/** Land cover: pick a kind and brush it over the picture; one cover per spot, Rub out takes any off. */
export function startCover(mr: MapRenderer, firstKind = "forest") {
	const map = mr.map;
	if (!map || !mr.toolLayer || !mr.coverLayer) return;
	mr.endMode();
	const s = mr.plugin.settings;
	const layer = mr.toolLayer;
	let kind = firstKind;
	let erase = false;
	let size = s.brushSize ?? 22;
	let working = mr.coverHere();
	const history: CoverArea[][] = [];
	const stroke = L.polyline([], { className: "uv-brush-stroke", weight: size * 2, lineCap: "round", lineJoin: "round", interactive: false }).addTo(layer);
	const tip = el("div", { cls: "uv-brush-cursor" });
	const cursor = L.marker([0, 0], { icon: L.divIcon({ html: tip, className: "universeview-vertex-wrap", iconSize: [0, 0] }), interactive: false, keyboard: false });
	const style = () => {
		const c = COVER_KINDS.find((k) => k.id === kind)?.color ?? "#888";
		(stroke.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", c);
		(stroke.getElement() as HTMLElement | undefined)?.classList.toggle("is-erasing", erase);
		tip.classList.toggle("is-erasing", erase);
		tip.style.width = tip.style.height = `${size * 2}px`;
		stroke.setStyle({ weight: size * 2 });
	};
	const redraw = () => {
		drawCover(mr.coverLayer!, working, (q) => mr.pointToLatLng(q), mr.options.coverSymbols !== false);
		mr.makingSig = "";
		style();
	};
	// Fill by click: the area of the picture that looks like the clicked spot becomes this land cover.
	let filling = false;
	let soften = false;
	const fillAt = async (ll: L.LatLng) => {
		const raster = await mr.loadRaster();
		if (!raster) return void new Notice("Couldn't read this map picture's pixels.");
		const img = soften ? mr.softRaster(raster.img) : raster.img;
		const [x, y] = mr.fromLatLng(ll);
		const mask = fillFrom(img, [x / raster.scale, y / raster.scale], { tolerance: mr.fillTolerance, seal: 1 });
		let n = 0;
		for (const v of mask) n += v;
		if (n > mask.length * 0.6) return void new Notice("That reached most of the map. Lower the tolerance, or turn on through texture for a painted area.");
		const rings = traceOutlines(mask, img.width, img.height, 12).map((r) => simplifyRing(r, 1).map(([a, b]) => [a * raster.scale, b * raster.scale] as Pt)).filter((r) => r.length >= 3);
		if (!rings.length) return void new Notice("Nothing to fill there.");
		history.push(working);
		working = applyStroke(working, kind, rings, false, raster.scale * raster.scale * 12);
		redraw();
	};
	const apply = async (path: L.LatLng[]) => {
		const k = mr.unitsPerPx(path[0]);
		let shapes = brushShape(path.map((ll) => mr.fromLatLng(ll)), size * k);
		if (!erase && s.coastLock !== false) shapes = await mr.onLand(shapes);
		if (!shapes.length) return;
		history.push(working);
		working = applyStroke(working, kind, shapes, erase, (size * k) ** 2 * 0.5);
		redraw();
	};
	const undo = () => {
		const last = history.pop();
		if (!last) return;
		working = last;
		redraw();
	};
	const done = async () => {
		const changed = history.length > 0;
		const tol = mr.unitsPerPx(map.getCenter()) * 0.5;
		mr.endMode();
		if (!changed) return;
		const tidy = working.map((a) => ({ ...a, ring: simplifyRing(a.ring, tol), holes: a.holes.map((h) => simplifyRing(h, tol)) }));
		await mr.saveMaking(COVER_KEY, writeCover(tidy), "Paint land cover");
	};
	mr.modeDone = done;
	mr.beginMode("cover", (evt) => {
		if (evt.key === "Escape") mr.endMode();
		else if (evt.key === "Enter") void done();
		else if (evt.key === "Backspace" || (evt.key === "z" && (evt.ctrlKey || evt.metaKey))) {
			evt.preventDefault();
			undo();
		} else if (evt.key === "[" || evt.key === "]") {
			size = Math.max(4, Math.min(120, Math.round(size * (evt.key === "]" ? 1.25 : 0.8))));
			s.brushSize = size;
			style();
		} else return;
		evt.stopPropagation();
	});
	mr.root.addClass("is-painting", "is-brushing");
	map.dragging.disable();
	map.doubleClickZoom.disable();
	mr.showBanner("Land cover: pick a kind and paint over the map · each spot has one cover, so painting desert over forest replaces it · Rub out takes any cover off · [ and ] change the size", [
		{ label: "Undo", run: undo },
		{ label: "Cancel", run: () => mr.endMode() },
		{ label: "Done", cta: true, run: () => void done() },
	], (b) => {
		b.addClass("has-fill-controls");
		const grid = panelSection(el("div", { cls: "uv-making-kinds" }, b), undefined, "pics");
		for (const k of COVER_KINDS) {
			const btn = panelTile(grid, {
				picture: (box) => box.appendChild(coverSwatch(k.id)),
				label: k.label,
				on: k.id === kind,
				run: () => {
					kind = k.id;
					erase = false;
					lightTile(grid, btn);
					mode.removeClass("is-active");
					style();
				},
			});
		}
		const controls = el("div", { cls: "universeview-fill-controls" }, b);
		const mode = el("button", { cls: "universeview-banner-toggle", text: "Rub out", attr: { title: "Take land cover off, whatever its kind" } }, controls);
		mode.addEventListener("click", (evt) => {
			evt.stopPropagation();
			erase = !erase;
			mode.toggleClass("is-active", erase);
			style();
		});
		mr.slider(controls, "Size", "How wide the brush is, on screen", 4, 120, size, (v) => {
			size = v;
			s.brushSize = v;
			style();
		});
		const fill = el("button", { cls: "universeview-banner-toggle", text: "Fill by click", attr: { title: "Click inside an area drawn on the map (a forest, a desert) and everything that looks like it, up to its edges, becomes this land cover" } }, controls);
		const tol = mr.slider(controls, "Tolerance", "Fill by click: how different a colour can be and still count", 2, 60, mr.fillTolerance, (v) => (mr.fillTolerance = v));
		const tex = el("button", { cls: "universeview-banner-toggle", text: "Through texture", attr: { title: "Fill by click on a painted or textured area: the picture is softened first, so the fill follows the area rather than each brush mark" } }, controls);
		const sync = () => {
			fill.toggleClass("is-active", filling);
			tex.toggleClass("is-active", soften);
			tol.toggleClass("is-hidden", !filling);
			tex.toggleClass("is-hidden", !filling);
			mr.root.toggleClass("is-brushing", !filling);
		};
		fill.addEventListener("click", (evt) => {
			evt.stopPropagation();
			filling = !filling;
			if (filling) erase = false;
			mode.removeClass("is-active");
			sync();
			style();
		});
		tex.addEventListener("click", (evt) => {
			evt.stopPropagation();
			soften = !soften;
			sync();
		});
		sync();
		mr.brushSwitch(b, "Stay on land", "Paint over the sea is trimmed to the coast", s.coastLock !== false, (v) => (s.coastLock = v));
	});
	style();
	let path: L.LatLng[] | null = null;
	mr.onPointer({
		down: (ll) => {
			if (filling) {
				void fillAt(ll);
				return false;
			}
			path = [ll];
			stroke.setLatLngs(path);
			return true;
		},
		move: (ll, pt) => {
			cursor.setLatLng(ll);
			if (!layer.hasLayer(cursor)) cursor.addTo(layer);
			if (!path) return;
			if (map.latLngToContainerPoint(path[path.length - 1]).distanceTo(pt) < Math.max(2, size * 0.25)) return;
			path.push(ll);
			stroke.setLatLngs(path);
		},
		up: () => {
			if (!path) return;
			const p = path;
			path = null;
			stroke.setLatLngs([]);
			void apply(p);
		},
		cancel: () => {
			path = null;
			stroke.setLatLngs([]);
		},
	});
	mr.modeCleanup.push(() => {
		mr.root.removeClass("is-brushing");
		// Cancelled: the saved cover comes back.
		mr.makingSig = "";
		mr.drawMapMaking();
		mr.saveSoon();
	});
}
