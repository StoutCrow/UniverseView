import * as L from "leaflet";
import { Notice, TFile, debounce } from "obsidian";
import { brushShape, cutFrom, mergeInto, tidyRing } from "../../../index/merge";
import { landFill } from "../../landfill";
import type { Entity } from "../../../types";
import { el, entityColor, keyNote } from "../../common";
import { fillFrom, Pt, rasterize, simplifyRing, snapRing, traceOutlines } from "../../fill";
import { edgeColor, wetMask } from "../../trace";
import { diceButton, placeNameDice } from "../../../ui/languages";
import { inRing, ringArea, splitRing, type P2 } from "../../../index/geometry";
import { nextLandColour, paletteOpening, type PaletteHow } from "../../landpalette";
import { nameAt } from "../../../index/renames";
import { splitNameSheet } from "../../../ui/territoryactions";
import { panelHead, panelSection, panelTile, toolPanel } from "../../../ui/toolpanel";
import { foldState } from "../../../ui/foldstate";
import { readPoints } from "../../../index/reader";
import { COVER_KEY, LABELS_KEY, MARKERS_KEY, writeCover, writeLabels, writeMarkers } from "../../../index/mapmaking";
import type { MapRenderer } from "../renderer";
import { GrowPlan, round } from "../shared";

/**
 * Grows an area out to its neighbours: every stretch of its border within `px` of another area's
 * border is pulled onto it, so the gap between the two fills in. Its edges are first cut into short
 * steps so long straight sides can bend to follow the neighbour; steps that didn't move are dropped.
 */
export function growPlan(mr: MapRenderer, key: string, n: number, px: number, quiet = false): GrowPlan | null {
	const map = mr.map;
	const owner = mr.plugin.index.get(key);
	const area = owner && mr.areasHere(owner).find((a) => a.n === n);
	if (!map || !owner || !area) return null;
	const toScreen = (q: [number, number]): Pt => {
		const c = map.latLngToContainerPoint(mr.pointToLatLng(q));
		return [c.x, c.y];
	};
	const neighbours = mr.drawnAreas.filter((a) => !(a.key === key && a.n === n));
	const others = neighbours.map((a) => a.points.map(toScreen));
	if (!others.length) {
		if (!quiet) new Notice("No other areas on this map to grow towards.");
		return null;
	}
	const toStored = (p: Pt): [number, number] => mr.fromLatLng(map.containerPointToLatLng(L.point(p[0], p[1])));
	/** The nearest point of any neighbour's border: on a corner (that exact corner), or on an edge. */
	const nearest = (p: Pt): { o: number; seg: number; t: number; corner?: number; at: Pt } | null => {
		let best: { o: number; seg: number; t: number; corner?: number; at: Pt; d: number } | null = null;
		others.forEach((ring, o) => {
			for (let s = 0; s < ring.length; s++) {
				const a = ring[s];
				const b = ring[(s + 1) % ring.length];
				const dx = b[0] - a[0];
				const dy = b[1] - a[1];
				const len2 = dx * dx + dy * dy || 1;
				const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2));
				const at: Pt = [a[0] + dx * t, a[1] + dy * t];
				const d = Math.hypot(p[0] - at[0], p[1] - at[1]);
				if (d > px || (best && d >= best.d)) continue;
				// Within a pixel of a corner counts as that corner.
				const len = Math.sqrt(len2);
				const corner = t * len < 1 ? s : (1 - t) * len < 1 ? (s + 1) % ring.length : undefined;
				best = { o, seg: s, t, corner, at, d };
			}
		});
		return best;
	};
	// Corners to add to each neighbour, so the two borders are one line.
	const inserts = new Map<number, { seg: number; t: number; q: [number, number] }[]>();
	const stored = area.t.points;
	const mine = stored.map(toScreen);
	const out: [number, number][] = [];
	let moved = 0;
	const step = Math.max(3, px / 2);
	for (let i = 0; i < mine.length; i++) {
		const a = mine[i];
		const b = mine[(i + 1) % mine.length];
		const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
		const parts = Math.max(1, Math.ceil(len / step));
		for (let k = 0; k < parts; k++) {
			const p: Pt = [a[0] + ((b[0] - a[0]) * k) / parts, a[1] + ((b[1] - a[1]) * k) / parts];
			const hit = nearest(p);
			if (hit) {
				moved++;
				if (hit.corner !== undefined) out.push([...neighbours[hit.o].points[hit.corner]] as [number, number]);
				else {
					const q = toStored(hit.at);
					out.push(q);
					inserts.set(hit.o, [...(inserts.get(hit.o) ?? []), { seg: hit.seg, t: hit.t, q }]);
				}
				// An untouched corner of its own keeps its exact numbers (so corners already shared stay shared).
			} else if (k === 0) out.push(stored[i]);
		}
	}
	if (!moved) {
		if (!quiet) new Notice(`No neighbour within ${px} px of ${owner.name}'s border at this zoom. Zoom out, or try a wider gap.`);
		return null;
	}
	// Steps that landed on the same spot collapse into one.
	const same = (p: [number, number], q: [number, number]) => Math.abs(p[0] - q[0]) < 1e-9 && Math.abs(p[1] - q[1]) < 1e-9;
	const points = out.filter((p, i) => !same(p, out[(i + out.length - 1) % out.length]));
	// Each neighbour gets the new corners on its edges, in order along each edge.
	const rings: GrowPlan["rings"] = [];
	const names: string[] = [];
	for (const [o, list] of inserts) {
		const nb = neighbours[o];
		const ring: [number, number][] = [];
		nb.points.forEach((pt, s) => {
			ring.push(pt);
			const here = list.filter((x) => x.seg === s).sort((x, y) => x.t - y.t);
			for (const x of here) if (!ring.some((r) => same(r, x.q))) ring.push(x.q);
		});
		rings.push({ key: nb.key, n: nb.n, ring });
		const nm = mr.plugin.index.get(nb.key)?.name;
		if (nm && !names.includes(nm)) names.push(nm);
	}
	return { points, rings, moved, names };
}

export async function closeGaps(mr: MapRenderer, key: string, n: number, px: number) {
	const plan = mr.growPlan(key, n, px);
	const owner = mr.plugin.index.get(key);
	if (!plan || !owner) return;
	await mr.plugin.saveShapes("territory", key, mr.options.map, n, plan.points);
	for (const r of plan.rings) await mr.plugin.saveShapes("territory", r.key, mr.options.map, r.n, r.ring);
	new Notice(`Grew ${owner.name} to meet its neighbours (${plan.moved} points moved)${plan.names.length ? `; the shared border was added to ${plan.names.join(", ")} too` : ""}. Undo puts it back.`);
}

/**
 * Grow an area to its neighbours, tried on first: the grown outline shows over the old one (dashed) as you set
 * how wide a gap to close, and nothing is saved until Grow.
 */
export function startGrow(mr: MapRenderer, ownerKey: string, n: number) {
	const map = mr.map;
	const owner = mr.plugin.index.get(ownerKey);
	const area = owner && mr.areasHere(owner).find((a) => a.n === n);
	if (!map || !owner || !area || !mr.toolLayer) return;
	mr.endMode();
	const color = entityColor(mr.plugin, owner);
	const preview = L.layerGroup().addTo(mr.toolLayer);
	const status = el("span", { cls: "uv-simplify-count" });
	let px = mr.plugin.settings.growPx ?? 16;
	let plan: GrowPlan | null = null;
	const redraw = () => {
		plan = mr.growPlan(ownerKey, n, px, true);
		preview.clearLayers();
		L.polygon(area.t.points.map((p) => mr.pointToLatLng(p)), { className: "uv-simplify-orig", fill: false, interactive: false }).addTo(preview);
		if (plan) {
			const shape = L.polygon(plan.points.map((p) => mr.pointToLatLng(p)), { className: "universeview-territory is-draft", weight: 2, fillOpacity: 0.25, interactive: false }).addTo(preview);
			(shape.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", color);
		}
		status.setText(plan ? `${plan.moved} points move${plan.names.length ? ` to meet ${plan.names.slice(0, 3).join(", ")}${plan.names.length > 3 ? ` +${plan.names.length - 3}` : ""}` : ""}` : `No neighbour within ${px} px at this zoom`);
	};
	const apply = () => {
		if (!plan) {
			new Notice(`No neighbour within ${px} px of ${owner.name}'s border at this zoom. Zoom out, or try a wider gap.`);
			return;
		}
		mr.endMode();
		void mr.closeGaps(ownerKey, n, px);
	};
	mr.beginMode("grow", (evt) => {
		if (evt.key === "Escape") mr.endMode();
		else if (evt.key === "Enter") apply();
		else return;
		evt.stopPropagation();
	});
	// The gap is measured in screen pixels, so it is tried again whenever the zoom changes.
	map.on("zoomend", redraw);
	mr.modeCleanup.push(() => map.off("zoomend", redraw));
	mr.showBanner(`Growing ${owner.name} to its neighbours: its border is pulled onto any neighbouring border within the gap, and the neighbours get the matching corners · the old outline stays dashed · nothing is saved until Grow`, [
		{ label: "Cancel", run: () => mr.endMode() },
		{ label: "Grow", cta: true, run: apply },
	], (b) => {
		const controls = el("div", { cls: "universeview-fill-controls" }, b);
		b.addClass("has-fill-controls");
		mr.slider(controls, "Close gaps up to", "How wide a gap, in screen pixels as the map shows now, to close: zoom out to close wider ones", 2, 120, px, (v) => {
			px = v;
			mr.plugin.settings.growPx = v;
			mr.saveSoon();
			redraw();
		});
		controls.appendChild(status);
	});
	redraw();
}

/** A floating list of lands: pick one and paint, pick the next, with the last one saved on the way. */
export function togglePainter(mr: MapRenderer, how: PaletteHow = "toggle") {
	const opening = paletteOpening(!!mr.painter, how);
	if (opening.action === "close") {
		mr.painter?.remove();
		mr.painter = undefined;
		mr.painterForm = undefined;
		mr.painterNext = undefined;
		mr.pickedLand = undefined;
		mr.root.removeClass("has-painter");
		return;
	}
	if (opening.action === "open") mr.buildPainter();
	if (opening.form) mr.painterForm?.();
}

export function buildPainter(mr: MapRenderer) {
	mr.root.addClass("has-painter");
	// The shared tool panel: head, search, a New land tile, then the ranked list.
	const box = (mr.painter = toolPanel(mr.root, { cls: "uv-painter", float: true, label: "Lands" }));
	L.DomEvent.disableClickPropagation(box);
	L.DomEvent.disableScrollPropagation(box);
	panelHead(box, { title: "Lands", onClose: () => mr.togglePainter(), fold: foldState(mr.plugin, "land-palette") });
	const find = el("input", { attr: { type: "search", placeholder: "Find a land…", spellcheck: "false" } }, box);
	// A new land straight from the map: name, colour, and (when one is picked) inside it.
	let picked: Entity | undefined;
	const add = panelTile(panelSection(box, undefined, "rows"), { icon: "plus", label: "New land", cls: "uv-painter-new", run: () => {
		if (form.hasClass("is-hidden")) openForm();
		else {
			form.addClass("is-hidden");
			add.removeClass("is-on");
		}
	} });
	const addLabel = add.querySelector(".uv-tp-name") as HTMLElement;
	const form = el("div", { cls: "uv-painter-form is-hidden" }, box);
	const name = el("input", { attr: { type: "text", placeholder: "Its name", spellcheck: "false", "aria-label": "Name of the new land" } }, form);
	const roll = placeNameDice(mr.plugin, () => (insideBox.checked ? picked : undefined), mr.options.at);
	const colour = el("input", { attr: { type: "color", "aria-label": "Its colour" } }, form);
	const inside = el("label", { cls: "uv-painter-inside" }, form);
	const insideBox = el("input", { attr: { type: "checkbox" } }, inside);
	const insideText = el("span", {}, inside);
	if (roll) name.after(diceButton(form, name, roll));
	const make = el("button", { cls: "mod-cta", text: "Make and paint" }, form);
	const syncForm = () => {
		addLabel.setText(picked ? `New land (inside ${picked.name}, if you like)` : "New land");
		inside.toggleClass("is-hidden", !picked);
		insideText.setText(picked ? `Inside ${picked.name}` : "");
	};
	// Colours already given out here that the index may not show yet (a land just made and still being painted).
	const justMade = new Set<string>();
	const openForm = () => {
		form.removeClass("is-hidden");
		add.addClass("is-on");
		// A colour no land on this map has yet (a colour picker only takes #rrggbb).
		colour.value = nextLandColour([...mr.plugin.index.all().filter((e) => mr.areasHere(e).length).map((e) => e.color ?? ""), ...justMade]);
		syncForm();
		name.focus();
	};
	mr.painterForm = openForm;
	const create = async () => {
		const n = name.value.trim();
		if (!n) return void new Notice("Give the new land a name.");
		if (make.disabled) return;
		make.disabled = true;
		const file = await mr.plugin.createLand(n, colour.value, insideBox.checked ? picked?.key : undefined).catch((err) => {
			console.error("UniverseView: new land", err);
			return undefined;
		});
		make.disabled = false;
		if (!file) return void new Notice(`Couldn't make ${n}.`);
		justMade.add(colour.value.toLowerCase());
		name.value = "";
		form.addClass("is-hidden");
		add.removeClass("is-on");
		// The index reads the new note a moment later: wait for it, then paint.
		for (let i = 0; i < 40 && !mr.plugin.index.get(file.path); i++) await new Promise((r) => window.setTimeout(r, 100));
		const e = mr.plugin.index.get(file.path);
		if (e) {
			picked = e;
			mr.pickedLand = e.key;
			draw();
			mr.startPaint(e.key);
			// When this stroke is done (or cancelled) the form opens again for the next land.
			mr.painterNext = () => {
				if (!mr.painter) return;
				openForm();
				window.setTimeout(() => mr.painter && draw(), 800);
			};
		}
	};
	// The button and Enter in the name box are the same step.
	make.addEventListener("click", () => void create());
	name.addEventListener("keydown", (evt) => {
		if (evt.key === "Enter" && !evt.isComposing) void create();
	});
	const list = el("div", { cls: "uv-painter-list" }, box);
	const draw = () => {
		list.empty();
		const q = find.value.trim().toLowerCase();
		const lands = mr.plugin.index.all().filter((e) => (e.type === "culture" || e.type === "place") && (q ? e.name.toLowerCase().includes(q) : mr.areasHere(e).length));
		// Ranked by how much of the painted map each holds, as a strategy game ranks its realms.
		const area = new Map(lands.map((e) => [e.key, mr.areasHere(e).reduce((s, a) => s + ringArea(a.t.points as P2[]), 0)]));
		const total = [...area.values()].reduce((s, v) => s + v, 0);
		for (const e of lands.sort((a, b) => (area.get(b.key) ?? 0) - (area.get(a.key) ?? 0) || a.name.localeCompare(b.name)).slice(0, 60)) {
			const row = el("div", { cls: "uv-painter-row" + (picked?.key === e.key ? " is-active" : "") }, list);
			// The swatch is the land's colour: change it here and the note and the map follow.
			const sw = el("input", { cls: "uv-painter-dot", attr: { type: "color", "aria-label": `${e.name}'s colour` } }, row);
			sw.value = /^#[0-9a-f]{6}$/i.test(e.color ?? "") ? e.color! : "#888888";
			sw.style.setProperty("--dot", entityColor(mr.plugin, e));
			sw.addEventListener("change", () => {
				const file = mr.plugin.app.vault.getAbstractFileByPath(e.key);
				if (file instanceof TFile) void mr.plugin.editFrontmatter(file, (f) => (f[mr.plugin.fieldName("color")] = sw.value), `Recolour ${e.name}`);
			});
			const pick = el("button", { cls: "uv-painter-name", text: nameAt(e, mr.options.at) }, row);
			const share = total ? (area.get(e.key) ?? 0) / total : 0;
			el("span", { cls: "uv-painter-share", text: share ? `${share < 0.01 ? "<1" : Math.round(share * 100)}%` : "" }, row);
			pick.addEventListener("click", () => {
				picked = e;
				mr.pickedLand = e.key;
				mr.painterNext = undefined;
				syncForm();
				void mr.paintLand(e, row);
			});
		}
		if (!lands.length) el("div", { cls: "universeview-dash-muted", text: q ? "No land by that name: make it with New land." : "No land painted on this map yet: make one with New land, or find one." }, list);
	};
	find.addEventListener("input", draw);
	draw();
}

export async function paintLand(mr: MapRenderer, e: Entity, row: HTMLElement) {
	await mr.modeDone?.();
	mr.painter?.querySelectorAll(".is-active").forEach((x) => x.removeClass("is-active"));
	row.addClass("is-active");
	// The stroke just saved has to reach the index before the next land's borders are read.
	window.setTimeout(() => {
		const area = mr.areasHere(e)[0];
		if (area) mr.startBrush(e.key, area.n);
		else mr.startPaint(e.key);
	}, 350);
}

/** Draw an area for a culture or place: tap corners, or drag round it freehand. */
export function startPaint(mr: MapRenderer, ownerKey: string, front = false) {
	const map = mr.map;
	const owner = mr.plugin.index.get(ownerKey);
	if (!map || !owner || !mr.toolLayer) return;
	mr.endMode();
	const layer = mr.toolLayer;
	const lasso = mr.drawLasso({
		color: entityColor(mr.plugin, owner),
		layer,
		targets: mr.snapTargets(),
		done: (pts) => {
			const points = pts.map((ll) => mr.fromLatLng(ll));
			mr.endMode();
			if (front) mr.askFrontDates(owner, points);
			else void mr.plugin.saveTerritory(owner.key, mr.options.map, null, points).then(() => new Notice(`Painted an area for ${owner.name}`));
			return true;
		},
	});
	mr.beginMode("paint", (evt) => {
		if (evt.key === "Escape") mr.endMode();
		else if (evt.key === "Enter") lasso.finish();
		else if (evt.key === "Backspace" || (evt.key === "z" && (evt.ctrlKey || evt.metaKey))) {
			evt.preventDefault();
			lasso.undo();
		} else return;
		evt.stopPropagation();
	});
	mr.root.addClass("is-painting");
	map.dragging.disable();
	map.doubleClickZoom.disable();
	mr.showBanner(`${front ? "Occupied area" : "New area"} for ${owner.name}: click corners, or drag round it · corners snap to neighbouring borders, coasts and rivers (hold Alt to stop), and the line between two follows them · Enter or double-click to finish · Backspace undoes`, [
		{ label: "Undo", run: lasso.undo },
		{ label: "Cancel", run: () => mr.endMode() },
		{ label: "Finish", cta: true, run: lasso.finish },
	], (b) => {
		mr.followSwitch(b);
		mr.waterSwitch(b);
	});
	mr.prepareWater();
}

/**
 * Expand an area: circle new land (click points, or drag round it) and it joins the same area, its
 * outline grown to take it in. New ground stops at other lands' borders unless that's switched off.
 */
export function startExpand(mr: MapRenderer, ownerKey: string, n: number, cut = false) {
	const map = mr.map;
	const owner = mr.plugin.index.get(ownerKey);
	const area = owner && mr.areasHere(owner).find((a) => a.n === n);
	if (!map || !owner || !area || !mr.toolLayer) return;
	mr.endMode();
	const color = entityColor(mr.plugin, owner);
	const layer = mr.toolLayer;
	const before = area.t.points as Pt[];
	const base = L.polygon(before.map((p) => mr.pointToLatLng(p)), { className: "universeview-territory is-draft", weight: 2, fillOpacity: 0.25, interactive: false }).addTo(layer);
	(base.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", color);
	const lasso = mr.drawLasso({
		color,
		layer,
		dashed: true,
		targets: mr.snapTargets({ key: owner.key, n }),
		done: (pts) => {
			const shape = pts.map((ll) => mr.fromLatLng(ll));
			// Pieces left apart smaller than this (slivers in the gaps between neighbours) are dropped.
			const k = mr.unitsPerPx(pts[0]);
			const minPiece = Math.max((12 * k) ** 2, Math.abs(ringArea(shape)) * 0.02);
			if (cut) {
				// Cut out: what's circled leaves the area; pieces it leaves apart stay as their own parts.
				const left = cutFrom(before, [shape], (12 * k) ** 2);
				if (!left) {
					new Notice("That would cut out the whole area. To remove it, use Delete.");
					return false;
				}
				mr.endMode();
				void mr.saveGrown(owner, n, left.ring, left.detached, `Cut out of ${owner.name}`);
				return true;
			}
			const res = mergeInto(before, [shape], mr.plugin.settings.keepOffOthers === false ? [] : mr.wallsFor(owner.key, n), minPiece);
			if (!res) {
				new Notice("Couldn't join that shape to the area: try circling it again.");
				return false;
			}
			if (res.ring.length === before.length && !res.detached.length && res.ring.every((p, i) => p[0] === before[i][0] && p[1] === before[i][1])) {
				new Notice("Nothing new there: the land circled is already in the area, or another land's.");
				return false;
			}
			mr.endMode();
			void mr.saveGrown(owner, n, res.ring, res.detached, `Expanded ${owner.name}`);
			return true;
		},
	});
	mr.beginMode("expand", (evt) => {
		if (evt.key === "Escape") mr.endMode();
		else if (evt.key === "Enter") lasso.finish();
		else if (evt.key === "Backspace" || (evt.key === "z" && (evt.ctrlKey || evt.metaKey))) {
			evt.preventDefault();
			lasso.undo();
		} else return;
		evt.stopPropagation();
	});
	mr.root.addClass("is-painting");
	map.dragging.disable();
	map.doubleClickZoom.disable();
	mr.showBanner(cut ? `Erasing from ${owner.name} with a lasso: circle the land to take out (click corners, or drag round it) · Enter or double-click to finish · Backspace undoes` : `Expanding ${owner.name}: circle the new land (click corners, or drag round it) and it joins this same area · corners snap to neighbouring borders, coasts and rivers (hold Alt to stop), and the line between two follows them · Enter or double-click to finish · Backspace undoes`, [
		{ label: "Undo", run: lasso.undo },
		{ label: "Cancel", run: () => mr.endMode() },
		{ label: "Finish", cta: true, run: lasso.finish },
	], (b) => {
		if (cut) {
			const controls = el("div", { cls: "universeview-fill-controls" }, b);
			b.addClass("has-fill-controls");
			const brush = el("button", { cls: "universeview-banner-toggle", text: "Erase with a brush", attr: { "aria-label": "Brush land out instead of circling it" } }, controls);
			brush.addEventListener("click", (evt) => {
				evt.stopPropagation();
				startBrush(mr, owner.key, n, true);
			});
			return;
		}
		mr.keepOffSwitch(b);
		mr.followSwitch(b);
		mr.waterSwitch(b);
	});
	mr.prepareWater();
}

/**
 * Brush an area: paint over land to add it to the same area, or rub land out of it. Each stroke
 * joins on as you lift; Undo takes back a stroke; nothing is saved until Done. Space and drag (or two
 * fingers) move the map meanwhile.
 */
export function startBrush(mr: MapRenderer, ownerKey: string, n: number, eraseFirst = false) {
	const map = mr.map;
	const owner = mr.plugin.index.get(ownerKey);
	const area = owner && mr.areasHere(owner).find((a) => a.n === n);
	if (!map || !owner || !area || !mr.toolLayer) return;
	mr.endMode();
	const s = mr.plugin.settings;
	const color = entityColor(mr.plugin, owner);
	const layer = mr.toolLayer;
	const walls = mr.wallsFor(owner.key, n);
	let working = area.t.points as Pt[];
	let extra: Pt[][] = [];
	const history: { ring: Pt[]; extra: Pt[][]; pushed: number }[] = [];
	const neighbours = mr.wallAreas(owner.key, n);
	/** What's been brushed, to take off the neighbours when pushing. */
	const pushed: Pt[][] = [];
	let erase = eraseFirst;
	let size = s.brushSize ?? 22;
	const shape = L.polygon([], { className: "universeview-territory is-draft", weight: 2, fillOpacity: 0.3, interactive: false }).addTo(layer);
	const pieces = L.layerGroup().addTo(layer);
	const stroke = L.polyline([], { className: "uv-brush-stroke", weight: size * 2, lineCap: "round", lineJoin: "round", interactive: false }).addTo(layer);
	const tip = el("div", { cls: "uv-brush-cursor" });
	const cursor = L.marker([0, 0], { icon: L.divIcon({ html: tip, className: "universeview-vertex-wrap", iconSize: [0, 0] }), interactive: false, keyboard: false });
	const style = () => {
		for (const l of [shape, stroke]) (l.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", color);
		(stroke.getElement() as HTMLElement | undefined)?.classList.toggle("is-erasing", erase);
		tip.classList.toggle("is-erasing", erase);
		tip.style.width = tip.style.height = `${size * 2}px`;
		stroke.setStyle({ weight: size * 2 });
	};
	const redraw = () => {
		shape.setLatLngs(working.map((p) => mr.pointToLatLng(p)));
		pieces.clearLayers();
		for (const piece of extra) {
			const pl = L.polygon(piece.map((p) => mr.pointToLatLng(p)), { className: "universeview-territory is-draft", weight: 2, dashArray: "4 4", fillOpacity: 0.3, interactive: false }).addTo(pieces);
			(pl.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", color);
		}
		style();
	};
	const apply = async (path: L.LatLng[]) => {
		// Map units per screen pixel where the stroke is (so the brush is the same size at any zoom).
		const k = mr.unitsPerPx(path[0]);
		let shapes = brushShape(path.map((ll) => mr.fromLatLng(ll)), size * k);
		if (!shapes.length) return;
		if (!erase && s.coastLock !== false && mr.isImageMap) shapes = await mr.onLand(shapes);
		if (!shapes.length) return;
		// Pieces apart smaller than half a dab of the brush are crumbs, not land.
		const minPiece = (size * k) ** 2 * 0.5;
		if (erase) {
			const res = cutFrom(working, shapes, minPiece);
			if (!res) {
				new Notice("That would rub out the whole area. To remove it, use delete.");
				return;
			}
			history.push({ ring: working, extra, pushed: pushed.length });
			const kept = extra.flatMap((piece) => {
				const r = cutFrom(piece, shapes, minPiece);
				return r ? [r.ring, ...r.detached] : [];
			});
			working = tidyRing(res.ring, working, k * 0.8);
			extra = [...kept, ...res.detached];
		} else {
			// Strokes join the area, and any pieces painted apart earlier that they now reach.
			const res = mergeInto(working, [...shapes, ...extra], s.pushBorders || s.keepOffOthers === false ? [] : walls, minPiece);
			if (!res) return;
			history.push({ ring: working, extra, pushed: pushed.length });
			if (s.pushBorders) pushed.push(...shapes);
			working = tidyRing(res.ring, working, k * 0.8);
			extra = res.detached.map((d) => tidyRing(d, extra.flat(), k * 0.8));
		}
		redraw();
	};
	const undo = () => {
		const last = history.pop();
		if (!last) return;
		working = last.ring;
		extra = last.extra;
		pushed.length = last.pushed;
		redraw();
	};
	const done = async () => {
		if (!history.length) {
			mr.endMode();
			return;
		}
		mr.endMode();
		const spans = (ring: Pt[]) => [Math.min(...ring.map((p) => p[0])), Math.min(...ring.map((p) => p[1])), Math.max(...ring.map((p) => p[0])), Math.max(...ring.map((p) => p[1]))];
		const dabs = pushed.map(spans);
		const touched = neighbours.filter((a) => {
			const [ax, ay, bx, by] = spans(a.points);
			return dabs.some(([cx, cy, dx, dy]) => cx <= bx && dx >= ax && cy <= by && dy >= ay);
		});
		// One undo for the whole push: this land, and every border it moved.
		await mr.plugin.undoGroup(`Brushed ${owner.name}`, async () => {
			await mr.saveGrown(owner, n, working, extra, `Brushed ${owner.name}`);
			for (const a of touched) {
				const res = cutFrom(a.points, pushed, 1);
				if (!res || JSON.stringify(res.ring) === JSON.stringify(a.points)) continue;
				await mr.plugin.saveTerritory(a.key, mr.options.map, a.n, res.ring.map(([x, y]) => [round(x, 1), round(y, 1)] as Pt), res.detached.map((d) => d.map(([x, y]) => [round(x, 1), round(y, 1)] as Pt)));
			}
		});
	};
	mr.modeDone = done;
	mr.beginMode("brush", (evt) => {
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
	mr.showBanner(`${erase ? `Erasing from ${owner.name}: brush over land to take it out of this area` : `Brushing ${owner.name}: paint over land to add it to this same area, or switch to Erase to take land away`} · hold Space and drag to move the map · [ and ] change the size · Backspace undoes a stroke`, [
		{ label: "Undo", run: undo },
		{ label: "Cancel", run: () => mr.endMode() },
		{ label: "Done", cta: true, run: () => void done() },
	], (b) => {
		const controls = el("div", { cls: "universeview-fill-controls" }, b);
		b.addClass("has-fill-controls");
		const mode = el("button", { cls: "universeview-banner-toggle", text: "Erase", attr: { "aria-label": "Take land out of the area instead of adding it" } }, controls);
		// Erasing has two modes: this brush, or a lasso round the land to take out.
		const lasso = el("button", { cls: "universeview-banner-toggle", text: "Erase with a lasso", attr: { "aria-label": "Circle land to take out instead of brushing" } }, controls);
		const sync = () => {
			mode.toggleClass("is-active", erase);
			lasso.toggle(erase);
		};
		sync();
		mode.addEventListener("click", (evt) => {
			evt.stopPropagation();
			erase = !erase;
			sync();
			style();
		});
		lasso.addEventListener("click", (evt) => {
			evt.stopPropagation();
			if (history.length) return void new Notice("Finish or cancel the brush strokes first.");
			startExpand(mr, owner.key, n, true);
		});
		mr.slider(controls, "Size", "How wide the brush is, on screen", 4, 120, size, (v) => {
			size = v;
			s.brushSize = v;
			style();
		});
		mr.makeSimplifySlider(controls);
		mr.keepOffSwitch(b);
		mr.brushSwitch(b, "Push neighbours back", "Land brushed over leaves the neighbour, and both borders move", !!s.pushBorders, (v) => (s.pushBorders = v));
		if (mr.isImageMap) mr.brushSwitch(b, "Stay on land", "Paint over the sea is trimmed to the coast", s.coastLock !== false, (v) => (s.coastLock = v));
	});
	redraw();
	let path: L.LatLng[] | null = null;
	// Pointer events, so a finger brushes on a touch screen too (two fingers move the map).
	mr.onPointer({
		down: (ll) => {
			path = [ll];
			stroke.setLatLngs(path);
			style();
			return true;
		},
		move: (ll, pt) => {
			cursor.setLatLng(ll);
			if (!layer.hasLayer(cursor)) cursor.addTo(layer);
			if (!path) return;
			const last = path[path.length - 1];
			if (map.latLngToContainerPoint(last).distanceTo(pt) < Math.max(2, size * 0.25)) return;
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
		mr.saveSoon();
	});
}

/**
 * Splits a land off an area: draw a line across it, pick the part that becomes the new land, name
 * it. The new note goes under this one (inside its folder note), so zoomed out it shows as part of
 * this one again, and zoomed in, as a land of its own.
 */
export function startSplit(mr: MapRenderer, ownerKey: string) {
	const map = mr.map;
	const owner = mr.plugin.index.get(ownerKey);
	if (!map || !owner || !mr.toolLayer) return;
	const areas = mr.areasHere(owner);
	if (!areas.length) {
		new Notice(`${owner.name} has no area on this map to split.`);
		return;
	}
	mr.endMode();
	const color = entityColor(mr.plugin, owner);
	const layer = mr.toolLayer;
	const pts: L.LatLng[] = [];
	const line = L.polyline([], { className: "universeview-draft-line uv-split-line", weight: 3 }).addTo(layer);
	const rubber = L.polyline([], { className: "universeview-draft-line", weight: 2, dashArray: "4 6" }).addTo(layer);
	const paint = () => {
		line.setLatLngs(pts);
		(line.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", color);
	};
	// Its outline, so it's clear what's being cut.
	for (const a of areas) {
		const outline = L.polygon(a.t.points.map((q) => mr.pointToLatLng(q)), { className: "universeview-territory is-draft uv-split-target", weight: 2, fillOpacity: 0.08, interactive: false }).addTo(layer);
		(outline.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", color);
	}
	const choose = (n: number, pieces: [P2[], P2[]]) => {
		map.off("mousemove", onMove);
		map.off("click", onClick);
		map.off("dblclick", onDbl);
		layer.clearLayers();
		// The smaller part is the likelier new land; both can be picked.
		const order = pieces[0].length && ringArea(pieces[0]) <= ringArea(pieces[1]) ? [0, 1] : [1, 0];
		order.forEach((k, rank) => {
			const poly = L.polygon(pieces[k].map((q) => mr.pointToLatLng(q)), { className: "universeview-territory uv-split-piece" + (rank === 0 ? " is-suggested" : ""), weight: 2, fillOpacity: 0.3 }).addTo(layer);
			(poly.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", rank === 0 ? "var(--interactive-accent)" : color);
			poly.on("click", (evt: L.LeafletMouseEvent) => {
				L.DomEvent.stop(evt);
				const mine = pieces[1 - k];
				const theirs = pieces[k];
				splitNameSheet(mr.plugin, owner, (name) => {
					mr.endMode();
					void mr.plugin.splitLand(owner.key, mr.options.map, n, mine, theirs, name);
				});
			});
		});
		mr.showBanner(`Click the part that becomes the new land (the highlighted one is suggested). ${owner.name} keeps the other.`, [{ label: "Cancel", run: () => mr.endMode() }]);
	};
	const finish = () => {
		if (pts.length < 2) {
			new Notice("Draw a line across the area: at least two points.");
			return;
		}
		const cut = pts.map((ll) => mr.fromLatLng(ll));
		for (const a of areas) {
			const pieces = splitRing(a.t.points, cut);
			if (pieces) return choose(a.n, pieces);
		}
		new Notice(`The line has to cross ${owner.name}'s border twice: start outside it (or on its edge) and end outside it.`);
	};
	const onMove = (evt: L.LeafletMouseEvent) => rubber.setLatLngs(pts.length ? [pts[pts.length - 1], evt.latlng] : []);
	const onClick = (evt: L.LeafletMouseEvent) => {
		pts.push(evt.latlng);
		paint();
	};
	const onDbl = (evt: L.LeafletMouseEvent) => {
		L.DomEvent.stop(evt);
		pts.pop();
		finish();
	};
	mr.beginMode("paint", (evt) => {
		if (evt.key === "Escape") mr.endMode();
		else if (evt.key === "Enter") finish();
		else if (evt.key === "Backspace") {
			pts.pop();
			paint();
		} else return;
		evt.preventDefault();
		evt.stopPropagation();
	});
	mr.root.addClass("is-painting");
	map.doubleClickZoom.disable();
	mr.showBanner(`Split ${owner.name}: click points along a line across it, starting and ending outside its border · Enter or double-click to cut · Backspace undoes`, [
		{ label: "Cancel", run: () => mr.endMode() },
		{ label: "Cut", cta: true, run: finish },
	]);
	map.on("mousemove", onMove);
	map.on("click", onClick);
	map.on("dblclick", onDbl);
	mr.modeCleanup.push(() => {
		map.off("mousemove", onMove);
		map.off("click", onClick);
		map.off("dblclick", onDbl);
	});
}

/**
 * Fill an area of the map image like a paint bucket: it spreads over similar colours and stops at
 * coasts, rivers, drawn borders and other territories. Each click adds an area; the outline is
 * traced, simplified and snapped onto neighbouring borders before saving.
 */
export async function startFill(mr: MapRenderer, ownerKey: string, n?: number) {
	const owner = mr.plugin.index.get(ownerKey);
	if (!mr.map || !owner || !mr.toolLayer) return;
	if (!mr.isImageMap) {
		new Notice("Fill follows the coasts and borders drawn in a map image, so it works on image maps. On the world map, use the paintbrush.");
		return;
	}
	mr.endMode();
	const map = mr.map;
	const mapKey = mr.options.map;
	const area = n !== undefined ? mr.areasHere(owner).find((a) => a.n === n) : undefined;
	const color = entityColor(mr.plugin, owner);
	const layer = mr.toolLayer;
	const preview = L.layerGroup().addTo(layer);
	let stopAtAreas = true;
	let join = !!area;
	let status: HTMLElement | undefined;
	// Other lands' areas are walls (and snap targets); its own, and its lieges' and sub-lands', aren't.
	const others = area ? mr.wallsFor(owner.key, area.n) : mr.drawnAreas.filter((a) => a.key !== owner.key).map((a) => a.points);
	// Each click, with what it filled (in map units) and whether that ran to the edge of the view.
	const clicks: { at: Pt; rings: Pt[][]; edge: boolean; share: number }[] = [];
	/** Fills from one point on the picture as it's on screen (or, failing that, the whole map's copy). */
	const fillAt = async (at: Pt): Promise<{ rings: Pt[][]; edge: boolean; share: number } | null> => {
		let r = await mr.detailRaster().catch(() => null);
		if (!r || at[0] < r.ox || at[1] < r.oy || at[0] >= r.ox + r.img.width * r.scale || at[1] >= r.oy + r.img.height * r.scale) {
			const whole = await mr.loadRaster().catch(() => null);
			r = whole ? { ...whole, ox: 0, oy: 0 } : null;
		}
		if (!r) return null;
		const { img, scale, ox, oy } = r;
		const w = img.width;
		const h = img.height;
		const seed: Pt = [Math.floor((at[0] - ox) / scale), Math.floor((at[1] - oy) / scale)];
		if (seed[0] < 0 || seed[1] < 0 || seed[0] >= w || seed[1] >= h) return null;
		let blocked: Uint8Array | undefined;
		if (stopAtAreas) {
			blocked = new Uint8Array(w * h);
			for (const poly of others) rasterize(blocked, w, h, poly.map(([x, y]) => [(x - ox) / scale, (y - oy) / scale] as Pt));
		}
		let m: Uint8Array;
		if (mr.fillBy === "ground") {
			// The sea's colour from the whole map (the view alone may show no sea at its edge).
			if (!mr.seaColor) {
				const whole = await mr.loadRaster().catch(() => null);
				if (whole) mr.seaColor = edgeColor(whole.img);
			}
			const wet = wetMask(img, { sea: mr.seaColor });
			m = landFill(wet, w, h, seed, blocked, { crossRivers: mr.fillCrossRivers, seal: mr.fillGaps });
		} else m = fillFrom(img, seed, { tolerance: mr.fillTolerance, seal: mr.fillGaps, blocked });
		let filled = 0;
		let edge = false;
		for (let i = 0; i < m.length; i++) {
			if (!m[i]) continue;
			filled++;
			const x = i % w;
			if (!edge && (x === 0 || x === w - 1 || i < w || i >= w * (h - 1))) edge = true;
		}
		// Outlines stick onto neighbouring borders within a few screen pixels, so they meet exactly.
		const stick = Math.max(3 * scale, 6 * mr.unitsPerPx(map.getCenter()));
		const rings = traceOutlines(m, w, h, 12)
			.map((ring) => simplifyRing(ring, 0.9).map(([x, y]) => [round(x * scale + ox, 1), round(y * scale + oy, 1)] as Pt))
			.map((ring) => mr.tidyRing(ring, area ? { key: owner.key, n: area.n } : undefined))
			.map((ring) => (stopAtAreas ? snapRing(ring, others, stick) : ring))
			.filter((ring) => ring.length >= 3);
		// Whole-map copy: an edge is just the map's own edge.
		if (ox === 0 && oy === 0 && Math.abs(w * scale - mr.imageWidth) < scale * 2) edge = false;
		return { rings, edge, share: filled / (w * h) };
	};
	const draw = () => {
		preview.clearLayers();
		const rings = clicks.flatMap((c) => c.rings);
		for (const ring of rings) {
			const poly = L.polygon(ring.map((p) => mr.pointToLatLng(p)), { className: "universeview-territory is-draft is-fill", weight: 2, fillOpacity: 0.3, interactive: false }).addTo(preview);
			(poly.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", color);
		}
		if (!status) return;
		const last = clicks[clicks.length - 1];
		status.setText(
			!clicks.length
				? ""
				: last.share > 0.6
					? "That spread over most of what's in view: lower the tolerance, or Undo"
					: last.edge
						? "That reached the edge of the view: zoom out (then Undo and click again) to take in more"
						: `${rings.length} area${rings.length === 1 ? "" : "s"} from ${clicks.length} click${clicks.length === 1 ? "" : "s"}`,
		);
		status.toggleClass("is-warning", !!last && (last.share > 0.6 || last.edge));
	};
	// A setting changed: fill again from the clicks in view (the others keep what they filled).
	const refill = debounce(async () => {
		const b = map.getBounds();
		for (const c of clicks) {
			if (!b.contains(mr.pointToLatLng(c.at))) continue;
			const res = await fillAt(c.at);
			if (res) Object.assign(c, res);
		}
		draw();
	}, 150, true);
	const save = () => {
		const rings = clicks.flatMap((c) => c.rings);
		if (!rings.length) {
			new Notice("Click inside an area of the map to fill it first.");
			return;
		}
		const minPiece = (12 * mr.unitsPerPx(map.getCenter())) ** 2;
		if (join && area) {
			const res = mergeInto(area.t.points, rings, stopAtAreas ? others : [], minPiece);
			if (!res) {
				new Notice("Couldn't join the filled land to the area.");
				return;
			}
			mr.endMode();
			void mr.saveGrown(owner, area.n, res.ring, res.detached, `Filled more of ${owner.name}`);
			return;
		}
		// Started from the top toolbar: filled land that overlaps one of its existing areas joins that area,
		// rather than becoming a second area drawn over it (two outlines, one inside the other).
		if (!area) {
			const overlaps = (a: Pt[], b: Pt[]) => a.some((p) => inRing(p, b)) || b.some((p) => inRing(p, a));
			const mine = mr.areasHere(owner).filter((x) => mr.shapeNow(x.t));
			const hit = mine.find((x) => rings.some((r) => overlaps(r, x.t.points)));
			if (hit) {
				const touching = rings.filter((r) => overlaps(r, hit.t.points as Pt[]));
				const apart = rings.filter((r) => !touching.includes(r));
				const res = mergeInto(hit.t.points, touching, stopAtAreas ? mr.wallsFor(owner.key, hit.n) : [], minPiece);
				if (!res) {
					new Notice("Couldn't join the filled land to the area it overlaps.");
					return;
				}
				mr.endMode();
				void mr.saveGrown(owner, hit.n, res.ring, [...res.detached, ...apart], `Filled more of ${owner.name}`);
				return;
			}
		}
		// Separate areas, with overlapping clicks merged into one.
		const [first, ...rest] = rings;
		const merged = rest.length ? mergeInto(first, rest, [], minPiece) : { ring: first, detached: [], holes: 0 };
		const shapes = merged ? [merged.ring, ...merged.detached] : rings;
		mr.endMode();
		void mr.plugin.saveTerritory(owner.key, mapKey, null, shapes[0], shapes.slice(1)).then(() => new Notice(`Filled ${shapes.length} area${shapes.length === 1 ? "" : "s"} for ${owner.name}`));
	};
	const undo = () => {
		clicks.pop();
		draw();
	};
	mr.beginMode("fill", (evt) => {
		if (evt.key === "Escape") mr.endMode();
		else if (evt.key === "Enter") save();
		else if (evt.key === "Backspace" || (evt.key === "z" && (evt.ctrlKey || evt.metaKey))) {
			evt.preventDefault();
			undo();
		} else return;
		evt.stopPropagation();
	});
	mr.root.addClass("is-filling");
	map.doubleClickZoom.disable();
	mr.showBanner(
		`Filling ${owner.name}: click inside land, a region or a sea and it fills to the coasts, rivers and borders around it, as sharp as the picture on screen · each click adds more · zoom in for detail, out for big areas`,
		[
			{ label: "Undo", run: undo },
			{ label: "Cancel", run: () => mr.endMode() },
			{ label: "Save", cta: true, run: save },
		],
		(b) => {
			const controls = el("div", { cls: "universeview-fill-controls" }, b);
		b.addClass("has-fill-controls");
			mr.makeSimplifySlider(controls, refill);
			// Like a paint bucket: everything of the clicked kind of ground, or (as before) everything of the clicked colour.
			const by = el("select", { cls: "universeview-fill-select", attr: { title: "Fill all the land (or water) joined to the click, whatever is drawn on it; or only the clicked colour" } }, controls);
			for (const [v, t] of [["ground", "Fill land / sea"], ["colour", "Fill same colour"]]) {
				const o = el("option", { text: t }, by);
				o.value = v;
			}
			by.value = mr.fillBy;
			const rivers = el("button", { cls: "universeview-banner-toggle", text: "Cross rivers", attr: { "aria-pressed": String(mr.fillCrossRivers), title: "Carry on over rivers to the land beyond, stopping only at the sea, lakes and other territories" } }, controls);
			rivers.toggleClass("is-active", mr.fillCrossRivers);
			rivers.addEventListener("click", (evt) => {
				evt.stopPropagation();
				mr.fillCrossRivers = !mr.fillCrossRivers;
				rivers.toggleClass("is-active", mr.fillCrossRivers);
				rivers.setAttribute("aria-pressed", String(mr.fillCrossRivers));
				refill();
			});
			const tol = el("label", { cls: "universeview-fill-control", title: "How different a colour can be and still count as the same area" }, controls);
			const showMode = () => {
				tol.toggle(mr.fillBy === "colour");
				rivers.toggle(mr.fillBy === "ground");
			};
			by.addEventListener("change", () => {
				mr.fillBy = by.value as "colour" | "ground";
				showMode();
				refill();
			});
			window.setTimeout(showMode);
			el("span", { text: "Tolerance" }, tol);
			const range = el("input", { attr: { type: "range", min: "2", max: "60", step: "1" } }, tol);
			range.value = String(mr.fillTolerance);
			const tolValue = el("span", { cls: "universeview-fill-value", text: String(mr.fillTolerance) }, tol);
			range.addEventListener("input", () => {
				mr.fillTolerance = +range.value;
				tolValue.setText(range.value);
				refill();
			});
			const gaps = el("select", { cls: "universeview-fill-select", attr: { title: "Close small gaps in dotted or broken border lines" } }, controls);
			for (const [v, t] of [["0", "No gap closing"], ["1", "Close tiny gaps"], ["2", "Close small gaps"], ["4", "Close wide gaps"]]) {
				const o = el("option", { text: t }, gaps);
				o.value = v;
			}
			gaps.value = String(mr.fillGaps);
			gaps.addEventListener("change", () => {
				mr.fillGaps = +gaps.value;
				refill();
			});
			const stop = el("button", { cls: "universeview-banner-toggle is-active", text: "Stop at other territories", attr: { "aria-pressed": "true" } }, controls);
			stop.addEventListener("click", (evt) => {
				evt.stopPropagation();
				stopAtAreas = !stopAtAreas;
				stop.toggleClass("is-active", stopAtAreas);
				stop.setAttribute("aria-pressed", String(stopAtAreas));
				refill();
			});
			if (area) {
				const joinBtn = el("button", { cls: "universeview-banner-toggle is-active", text: "Join this area", attr: { "aria-pressed": "true", title: "Add the filled land to the area you're working on, rather than as areas of its own" } }, controls);
				joinBtn.addEventListener("click", (evt) => {
					evt.stopPropagation();
					join = !join;
					joinBtn.toggleClass("is-active", join);
					joinBtn.setAttribute("aria-pressed", String(join));
				});
			}
			status = el("span", { cls: "universeview-fill-status" }, controls);
		},
	);
	// The joined area, so it's clear what the fill adds to.
	if (area) {
		const base = L.polygon(area.t.points.map((p) => mr.pointToLatLng(p)), { className: "universeview-territory is-draft", weight: 2, dashArray: "4 4", fillOpacity: 0.12, interactive: false }).addTo(layer);
		(base.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", color);
	}
	const onClick = (evt: L.LeafletMouseEvent) => {
		const at = mr.fromLatLng(evt.latlng);
		if (at[0] < 0 || at[1] < 0 || at[0] >= mr.imageWidth || at[1] >= mr.imageHeight) return;
		mr.root.addClass("is-busy");
		// Let the cursor change paint before the (synchronous) fill runs.
		window.setTimeout(() => {
			void fillAt(at)
				.then((res) => {
					if (!res) {
						new Notice("Couldn't read the picture there.");
						return;
					}
					clicks.push({ at, ...res });
					draw();
				})
				.finally(() => mr.root.removeClass("is-busy"));
		}, 16);
	};
	map.on("click", onClick);
	mr.modeCleanup.push(() => map.off("click", onClick));
}

/**
 * Drag a box to take everything wholly inside it off the map: map lines, arrows and notes, and
 * painted areas (oceans or coasts saved as dozens of pieces). The notes themselves stay.
 */
export function startErase(mr: MapRenderer) {
	const map = mr.map;
	if (!map || !mr.toolLayer) return;
	mr.endMode();
	const layer = mr.toolLayer;
	let start: L.LatLng | undefined;
	let box: L.Rectangle | undefined;
	map.dragging.disable();
	const down = (evt: L.LeafletMouseEvent) => {
		if (evt.originalEvent.button !== 0) return;
		start = evt.latlng;
		box?.remove();
		box = L.rectangle(L.latLngBounds(start, start), { className: "universeview-erase-box", weight: 2, dashArray: "6 4", fillOpacity: 0.08, interactive: false }).addTo(layer);
	};
	const move = (evt: L.LeafletMouseEvent) => {
		if (start && box) box.setBounds(L.latLngBounds(start, evt.latlng));
	};
	const up = (evt: L.LeafletMouseEvent) => {
		if (!start || !box) return;
		const b = L.latLngBounds(start, evt.latlng);
		start = undefined;
		box.remove();
		box = undefined;
		mr.eraseIn(b);
	};
	map.on("mousedown", down);
	map.on("mousemove", move);
	map.on("mouseup", up);
	mr.modeCleanup.push(() => {
		map.off("mousedown", down);
		map.off("mousemove", move);
		map.off("mouseup", up);
		map.dragging.enable();
	});
	mr.beginMode("erase", (evt) => {
		if (evt.key !== "Escape") return;
		evt.stopPropagation();
		mr.endMode();
	});
	mr.showBanner("Erase: drag a box, and lines, notes and painted areas wholly inside it come off the map (the notes themselves stay) · Undo puts them back", [{ label: "Done", cta: true, run: () => mr.endMode() }]);
}

export function eraseIn(mr: MapRenderer, b: L.LatLngBounds) {
	const inside = (pts: Pt[]) => pts.length > 0 && pts.every((p) => b.contains(mr.pointToLatLng(p)));
	const notes = mr.mapNotes();
	const keep = notes.filter((n) => !inside(readPoints(n.points)));
	const lines = notes.length - keep.length;
	const byOwner = new Map<string, number[]>();
	for (const a of mr.drawnAreas) if (inside(a.points)) byOwner.set(a.key, [...(byOwner.get(a.key) ?? []), a.n]);
	const areas = [...byOwner.values()].reduce((s, l) => s + l.length, 0);
	// Map making's land cover, names and markers too, while it's on.
	const making = mr.makingOn ? { cover: mr.coverHere(), labels: mr.labelsHere(), markers: mr.markersHere() } : undefined;
	const keepCover = making?.cover.filter((a) => !inside(a.ring)) ?? [];
	const keepLabels = making?.labels.filter((l) => !inside(l.points)) ?? [];
	const keepMarkers = making?.markers.filter((m) => !inside([m.at])) ?? [];
	const made = making ? making.cover.length - keepCover.length + making.labels.length - keepLabels.length + making.markers.length - keepMarkers.length : 0;
	if (!lines && !areas && !made) {
		new Notice("Nothing lies wholly inside that box.");
		return;
	}
	const jobs: Promise<void>[] = [];
	if (making && keepCover.length < making.cover.length) jobs.push(mr.saveMaking(COVER_KEY, writeCover(keepCover), "Erase land cover"));
	if (making && keepLabels.length < making.labels.length) jobs.push(mr.saveMaking(LABELS_KEY, writeLabels(keepLabels), "Erase map names"));
	if (making && keepMarkers.length < making.markers.length) jobs.push(mr.saveMaking(MARKERS_KEY, writeMarkers(keepMarkers), "Erase markers"));
	if (lines) jobs.push(mr.saveMapNotes(keep, `Erase ${lines} map line${lines === 1 ? "" : "s"}`));
	for (const [k, ns] of byOwner) jobs.push(mr.deleteAreas(k, ns));
	const said = [lines ? `${lines} line${lines === 1 ? "" : "s"} and notes` : "", areas ? `${areas} area${areas === 1 ? "" : "s"}` : "", made ? `${made} piece${made === 1 ? "" : "s"} of map making` : ""].filter(Boolean).join(" and ");
	void Promise.all(jobs).then(() => new Notice(`Erased ${said}. Undo${keyNote(mr.plugin, "undo")} puts them back.`));
}
