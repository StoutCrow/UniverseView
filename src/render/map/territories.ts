import { sharesAt } from "../../index/belief";
import { passes, successions, tookOver } from "../../index/lineage";
import { totalPopulation } from "../../index/tidy";
import { ROW_INFO } from "../../index/membership";
import * as L from "leaflet";
import { ROUGHNESS, roughenLine, roughenRing } from "../../index/rough";
import { buildArcs, ringOf, type Arc, type Topology } from "../../index/arcs";
import { TIMED, span } from "../../timing";
import type { Entity, Territory } from "../../types";
import { endedNotReplaced, liveArea } from "../../index/outlines";
import { placeCategories } from "../../settings";
import { styleKeyOf } from "../../index/placekinds";
import { motionMs } from "../../appearance";
import { BorderChangeModal } from "../../ui/BorderChangeModal";
import { bindHover, el, entityColor, glyph, openEntity, placeColours, resourceUrl, showEntityMenu, warningItem } from "../common";
import { shownAs, visibleTiers } from "../tiers";
import { chainOf, tierLabel } from "../../index/realms";
import { ensureTerritoryDefs, styleFor, tierClass, tierNumber } from "../../ui/territorystyle";
import { boxOf, gridIn, inRing, labelSpot, ringKey, shapeHash, textKey, unionOutline, type P2 } from "../../index/geometry";
import { groupKind, realmWord } from "../houses";
import { nameAt } from "../../index/renames";
import { isDimmed } from "../../index/mapmodes";
import { ancestry, landSide, landStanding, SIDE_COLORS, standingMap, STANDING_COLORS, warSides } from "../../index/dipmap";
import { settingWords } from "../../index/worldsetting";
import { bordersFromSheet, deleteAreaFlow } from "../../ui/territoryactions";
import { areaSpanWords, areaState } from "../../index/outlines";
import { panelHead, panelTile, toolPanel } from "../../ui/toolpanel";
import { SHAPE_TOOLS } from "../../index/mapkeys";
import { foldState } from "../../ui/foldstate";
import { realmStats, statValue } from "../../index/realmstats";
import { drawRelationLines } from "./relations";
import type { MapRenderer } from "./renderer";

/** Lands with no house, culture or faith in the current map mode. */
const NO_GROUP = "#9a958c";

/** Area-weighted centre of a polygon (falls back to the average of its points). */
function polygonCentroid(pts: L.LatLng[]): L.LatLng {
	let a = 0;
	let cx = 0;
	let cy = 0;
	for (let i = 0; i < pts.length; i++) {
		const p = pts[i];
		const q = pts[(i + 1) % pts.length];
		const f = p.lng * q.lat - q.lng * p.lat;
		a += f;
		cx += (p.lng + q.lng) * f;
		cy += (p.lat + q.lat) * f;
	}
	if (Math.abs(a) < 1e-9) {
		const n = pts.length || 1;
		return L.latLng(pts.reduce((s, p) => s + p.lat, 0) / n, pts.reduce((s, p) => s + p.lng, 0) / n);
	}
	return L.latLng(cy / (3 * a), cx / (3 * a));
}

// ---- Territories ------------------------------------------------------------------------------

/** This map's areas of a note, numbered the way saveTerritory counts them. */
export function areasHere(mr: MapRenderer, e: Entity, what: "territory" | "route" = "territory"): { t: Territory; n: number }[] {
	const key = mr.isImageMap ? mr.options.map : "world";
	const out: { t: Territory; n: number }[] = [];
	let n = 0;
	for (const t of what === "territory" ? e.territories : e.routes) {
		if (t.map !== key && t.map !== "*") continue;
		const index = n++;
		if (t.map === "*") {
			// Areas that don't name a map: on the world map only if they look like lat/lng;
			// on an image map only for notes that aren't pinned to a different map.
			const latLngLike = t.points.every(([a, b]) => Math.abs(a) <= 90 && Math.abs(b) <= 180);
			if (mr.isImageMap ? e.map && e.map.key !== mr.options.map : !latLngLike || e.map) continue;
		}
		out.push({ t, n: index });
	}
	return out;
}

/**
 * The shared arcs of every area on this map (whatever day is shown, so moving the time slider never
 * rebuilds them), worked out again only when a shape changes. Areas are named `noteKey#areaNumber`.
 */
export function mapArcs(mr: MapRenderer): Topology {
	const input: { id: string; ring: [number, number][] }[] = [];
	for (const e of mr.plugin.index.all()) {
		if (!e.territories.length) continue;
		for (const { t, n } of mr.areasHere(e)) input.push({ id: `${e.key}#${n}`, ring: t.points });
	}
	const sig = textKey(input.map((x) => `${x.id}:${ringKey(x.ring)}`).join(","));
	if (mr.arcCache?.sig === sig) return mr.arcCache.topo;
	const span0 = mr.isImageMap && mr.imageWidth ? Math.max(mr.imageWidth, mr.imageHeight) : 360;
	const build = () => buildArcs(input, span0 * 1e-9);
	const topo = TIMED ? span("map.arcs", build) : build();
	mr.arcCache = { sig, topo };
	return topo;
}

/** One area's elements, kept between draws; its event handlers read `ctx`, which each draw brings up to date. */
export interface KeyedArea {
	/** The geometry (and roughening) the elements were built from: a change rebuilds them. */
	geo: string;
	/** Which texture and edge overlay it wears. */
	decor: string;
	/** What its label says. */
	labelSig: string;
	/** Cached colour and changed flag written directly by drawTerritories. */
	styleSig?: string;
	/** Cached bounds for the current geometry. */
	bounds?: L.LatLngBounds;
	/** Last state applied to this area's DOM elements by applyTiers. */
	tierSig?: string;
	poly: L.Polygon;
	overlay?: L.Polygon;
	texture?: L.Polygon;
	/** The faint outline of the realm that held it before (Maps → Show lost lands). */
	ghost?: L.Polygon;
	clip?: Element;
	labelMarker: L.Marker;
	label: HTMLElement;
	shownPts: [number, number][];
	ctx: { e: Entity; n: number; chain: string[] };
}

/** Per-renderer caches kept inside this module so we do not touch MapRenderer's public shape. */
const ghostSigCache = new WeakMap<MapRenderer, { layer: L.LayerGroup; sig: string }>();
const tierLabelCache = new WeakMap<MapRenderer, { layer: L.LayerGroup; items: Map<string, { sig: string; spotSig: string; marker: L.Marker; el: HTMLElement }> }>();
const areaByPoly = new WeakMap<L.Polygon, KeyedArea>();
const successionCache = new WeakMap<object, { version: number; list: ReturnType<typeof successions> }>();
const terrRingKeyCache = new WeakMap<Territory, string>();

function cachedRingKey(t: Territory): string {
	let k = terrRingKeyCache.get(t);
	if (k === undefined) {
		k = ringKey(t.points);
		terrRingKeyCache.set(t, k);
	}
	return k;
}

/** Restores SVG stacking order with minimal DOM mutations (only moving out-of-order elements). */
function syncStackOrder(mr: MapRenderer, sequence: string[]) {
	const els: Element[] = [];
	for (const key of sequence) {
		const a = mr.keyedAreas.get(key);
		if (!a) continue;
		const p = a.poly.getElement();
		if (p) els.push(p);
		const t = a.texture?.getElement();
		if (t) els.push(t);
		const o = a.overlay?.getElement();
		if (o) els.push(o);
	}
	if (els.length < 2) return;
	const parent = els[0].parentNode;
	if (!parent) return;
	let anchor = els[els.length - 1];
	for (let i = els.length - 2; i >= 0; i--) {
		const elx = els[i];
		if (elx.parentNode !== parent) continue;
		if (anchor.parentNode === parent && !(elx.compareDocumentPosition(anchor) & Node.DOCUMENT_POSITION_FOLLOWING)) {
			parent.insertBefore(elx, anchor);
		}
		anchor = elx;
	}
}

function dropArea(a: KeyedArea) {
	a.poly.remove();
	a.overlay?.remove();
	a.texture?.remove();
	a.ghost?.remove();
	a.clip?.remove();
	a.labelMarker.remove();
}

function dropDecor(a: KeyedArea) {
	a.overlay?.remove();
	a.texture?.remove();
	a.ghost?.remove();
	a.clip?.remove();
	a.overlay = a.texture = a.ghost = a.clip = undefined;
}

/** Swaps an element's tier classes for these. */
function setTierClasses(path: HTMLElement | SVGElement, cls: string) {
	for (const c of Array.from(path.classList)) if (/^uv-tier-\d$/.test(c) || c === "uv-region") path.classList.remove(c);
	path.classList.add(...cls.split(" ").filter(Boolean));
}

/** A new area's polygon, label and handlers. The handlers read `ctx`, so they stay right when the area is kept. */
function buildArea(mr: MapRenderer, layer: L.LayerGroup, ctx: KeyedArea["ctx"], latlngs: L.LatLng[], shownPts: [number, number][], geo: string): KeyedArea {
	const poly = L.polygon(latlngs, { className: "universeview-territory", weight: 2, fillOpacity: 0.18, smoothFactor: 1.5 }).addTo(layer);
	const path = poly.getElement() as HTMLElement | undefined;
	// The title this area shows as right now (its realm, when zoomed out).
	const shown = () => (mr.tiers && shownAs(ctx.chain, mr.tiers)) || ctx.e.key;
	if (path) bindHover(mr.plugin, path, shown, mr.root);
	poly.on("click", (evt: L.LeafletMouseEvent) => {
		if (mr.mode !== "none" || mr.root.hasClass("is-placing")) return;
		L.DomEvent.stop(evt);
		const { e, n, chain } = ctx;
		const key = shown();
		if (mr.landPick) return mr.landPick(key);
		const mod = evt.originalEvent.ctrlKey || evt.originalEvent.metaKey;
		const tiersNow = mr.tiers;
		// A split realm's border: show that realm whole again.
		if (tiersNow && !shownAs(chain, tiersNow) && mr.tiersOn) return mr.showWhole(e.key);
		// Ctrl+Shift-click gathers several lands, to change them together.
		if (mod && evt.originalEvent.shiftKey && mr.modes) return mr.modes.gather(key);
		// Shift-click goes up a tier: the realm above shows whole again.
		if (evt.originalEvent.shiftKey && mr.realmTree?.nodes.get(key)?.under) return mr.showWhole(mr.realmTree.nodes.get(key)!.under!);
		// Ctrl/Cmd-click opens the note; a click picks the realm as it shows now (a kingdom
		// when zoomed out); a double-click splits it into its duchies.
		if (mod) openEntity(mr.plugin, key, evt.originalEvent);
		else {
			// The area itself was clicked (a vassal's, when its realm shows whole): that's what Delete removes.
			mr.clickedArea = { key: e.key, n };
			mr.selectRealm(key);
			// Straight to the editing panel: for the realm as it shows (when it has land of its
			// own here), else the area that was clicked.
			const realm = key !== e.key ? mr.plugin.index.get(key) : undefined;
			const own = realm ? mr.areasHere(realm).find((a) => mr.shapeNow(a.t)) : undefined;
			mr.modes?.picked(realm && own ? realm.key : e.key, realm && own ? own.n : n);
			// In a mode, its own panel lists the tools; at rest the land window's Borders tab does.
			if (mr.modes && mr.modes.mode !== "select") return;
			if (realm && own) mr.openTerritoryEditor(realm, own.n, false);
			else mr.openTerritoryEditor(e, n, false);
			clearOfEditor(mr, evt.originalEvent);
		}
	});
	poly.on("dblclick", (evt: L.LeafletMouseEvent) => {
		if (mr.mode !== "none" || mr.root.hasClass("is-placing")) return;
		L.DomEvent.stop(evt);
		const key = shown();
		if (mr.canSplit(key)) mr.drillTo(key);
		else openEntity(mr.plugin, key, evt.originalEvent);
	});
	poly.on("contextmenu", (evt: L.LeafletMouseEvent) => {
		if (mr.mode !== "none") return;
		L.DomEvent.stop(evt);
		const { e, n, chain } = ctx;
		// Every title above this area, to see it merged back into one.
		const above = mr.tiersOn ? chain.slice(0, -1).reverse().filter((k) => mr.plugin.index.get(k) && mr.tierBounds.has(k)) : [];
		showEntityMenu(mr.plugin, e.key, evt.originalEvent, {
			// Every territory tool lives in one editor bar, rather than a long menu.
			top: (menu) => menu.addItem((it) => it.setTitle(`${SHAPE_TOOLS.tools.label}…`).setIcon(SHAPE_TOOLS.tools.icon).onClick(() => (mr.modes ? mr.modes.shape(e.key, n) : mr.openTerritoryEditor(e, n)))),
			extra: above.length
				? (menu) => {
						for (const k of above) menu.addItem((it) => it.setTitle(`Show ${mr.plugin.index.get(k)!.name} whole`).setIcon("crown").onClick(() => mr.showWhole(k)));
					}
				: undefined,
			// Straight off the map; Undo puts it back. Far from Edit, so it's never hit by mistake.
			danger: (menu) => warningItem(menu, "Delete this area…", "trash-2", () => deleteAreaFlow(mr.plugin, e, mr.options.map, n, mr.areasHere(e))),
		});
	});
	const label = el("div", { cls: "universeview-territory-label" });
	const labelMarker = L.marker(polygonCentroid(latlngs), { icon: L.divIcon({ html: label, className: "universeview-territory-label-wrap", iconSize: [0, 0] }), pane: "universeview-territory-labels", interactive: false, keyboard: false });
	labelMarker.addTo(layer);
	(poly as L.Polygon & { _label?: HTMLElement })._label = label;
	const area: KeyedArea = { geo, decor: "", labelSig: "", styleSig: "", bounds: poly.getBounds(), tierSig: "", poly, labelMarker, label, shownPts, ctx };
	areaByPoly.set(poly, area);
	return area;
}

/**
 * ENDED areas, as faint outlines: with Ghost borders on, an area whose `to:` passed within the "changed lately" window
 * (the same days as a land that changed hands) and that no newer outline replaces, so you see what just went.
 */
function drawEndedGhosts(mr: MapRenderer, layer: L.LayerGroup) {
	const at = mr.options.at;
	const windowDays = mr.plugin.settings.mapChangeDays ?? 365;
	const enabled = at !== undefined && windowDays > 0 && mr.plugin.settings.ghostBorders !== false && !!mr.options.showTerritories;
	const items: { e: Entity; t: Territory; key: string; color: string }[] = [];
	if (enabled) {
		for (const e of mr.plugin.index.all()) {
			// The same notes the areas are drawn for: a map limited to a folder shows only that folder's ghosts.
			if (!e.territories.length || !mr.seen(e.key) || (mr.options.folder && !e.path.startsWith(mr.options.folder + "/"))) continue;
			const areas = mr.areasHere(e);
			const ts = areas.map((x) => x.t);
			areas.forEach((a, i) => {
				if (areaState(a.t, at) !== "ended" || !a.t.to || at - a.t.to.end > windowDays || !endedNotReplaced(ts, i) || a.t.points.length < 3) return;
				items.push({ e, t: a.t, key: `${e.key}#${a.n}`, color: entityColor(mr.plugin, e) });
			});
		}
	}
	const sig = items.map((x) => `${x.key}|${x.color}|${cachedRingKey(x.t)}`).join(";");
	const prev = ghostSigCache.get(mr);
	if (prev && prev.layer === layer && prev.sig === sig && (!mr.endedGhosts.length || layer.hasLayer(mr.endedGhosts[0]))) return;
	for (const g of mr.endedGhosts) g.remove();
	mr.endedGhosts = [];
	ghostSigCache.set(mr, { layer, sig });
	for (const x of items) {
		const line = L.polygon(x.t.points.map((p) => mr.pointToLatLng(p)), { className: "uv-terr-ghost uv-terr-fallen", interactive: false, fill: true, smoothFactor: 1.5 }).addTo(layer);
		(line.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", x.color);
		mr.endedGhosts.push(line);
	}
}

/**
 * The territories, keyed (spec 5.2 §4.3): each area's elements are kept by note and area number
 * and only what changed is touched; a draw from the same notes, options and stretch of time
 * (`mapStep`) does nothing at all.
 */
export function drawTerritories(mr: MapRenderer) {
	const layer = mr.territoryLayer;
	if (!mr.map || !layer) return;
	if (mr.keyedLayer !== layer || (mr.keyedAreas.size > 0 && layer.getLayers().length === 0)) {
		mr.keyedAreas.clear();
		mr.keyedOrder = [];
		mr.keyedLayer = layer;
		mr.territorySig = "";
		mr.endedGhosts = [];
		ghostSigCache.delete(mr);
		tierLabelCache.delete(mr);
		mr.tierLabels.clear();
	}
	const idx = mr.plugin.index;
	const at = mr.options.at;
	const plain = mr.mode !== "none";
	// Fog of war and shading read things that change on other days: with either, every day counts.
	const exact = mr.plugin.povOf(mr.options.pov) || mr.options.shadeBy || mr.options.paint === "culture" || mr.options.paint === "faith" ? String(at ?? "") : "";
	const sig = [
		idx.version,
		idx.mapStep(at),
		exact,
		JSON.stringify(mr.options, (k, v: unknown) => (k === "at" || k === "views" || k === "focus" ? undefined : v)),
		textKey(JSON.stringify(mr.plugin.settings)),
		mr.root.doc.body.className,
		mr.mode,
		mr.isImageMap,
		mr.imageWidth,
		mr.imageHeight,
	].join("|");
	// Before the skip: a lost land stops showing after some days, which is no map step of its own. It skips itself when nothing changed.
	drawEndedGhosts(mr, layer);
	if (sig === mr.territorySig) return;
	mr.territorySig = sig;
	mr.drawnAreas = [];
	mr.areaPolys = [];
	mr.drawVersion++;
	mr.coverCache.clear();
	mr.shadeValues.clear();
	mr.shadeRange = undefined;
	mr.root.querySelector(".uv-shade-legend")?.remove();
	mr.tierBounds.clear();
	mr.ownLand.clear();
	if (!mr.options.showTerritories) {
		for (const a of mr.keyedAreas.values()) dropArea(a);
		mr.keyedAreas.clear();
		mr.keyedOrder = [];
		for (const m of mr.tierLabels.values()) m.marker.remove();
		mr.tierLabels.clear();
		tierLabelCache.delete(mr);
		return;
	}
	mr.categories = placeCategories(mr.plugin.settings.mapCategories);
	const tree = mr.tiersOn ? mr.plugin.realms(at) : undefined;
	mr.realmTree = tree;
	// Geography underneath, then realms from the greatest down, so smaller lands sit on top.
	const anyTree = tree ?? mr.plugin.realms(at);
	const order = (x: Entity) => {
		const nd = anyTree.nodes.get(x.key);
		return (nd?.nature === "region" ? 0 : 10) + (nd && nd.rank < 9 ? nd.rank : 8);
	};
	const lands = idx.all().filter((x) => x.territories.length).sort((a, b) => order(a) - order(b));
	// Every area to draw now.
	const todo: { e: Entity; t: Territory; n: number }[] = [];
	// A society that ended and was succeeded, with none of the successor's own land on this map yet: its areas carry on in the successor's colour.
	const heirOf = new Map<string, Entity>();
	// A predecessor is gone from the day its successor took over, even with no end date of its own.
	const gone = new Set<string>();
	if (at !== undefined) {
		let cachedSucc = successionCache.get(idx);
		if (!cachedSucc || cachedSucc.version !== idx.version) {
			cachedSucc = { version: idx.version, list: successions(idx.all(), (name) => idx.findByName(name)) };
			successionCache.set(idx, cachedSucc);
		}
		for (const s of cachedSucc.list) {
			const from = idx.get(s.from);
			const to = idx.get(s.to);
			if (!from || !tookOver(s, at) || !to || !idx.existsAt(to, at)) continue;
			if (s.day !== undefined) gone.add(from.key);
			if (from.territories.length && !to.territories.length && passes(s, "lands")) heirOf.set(from.key, to);
		}
	}
	for (const e of lands) {
		if (mr.options.folder && !e.path.startsWith(mr.options.folder + "/")) continue;
		if (at !== undefined && (!idx.existsAt(e, at) || gone.has(e.key)) && !heirOf.has(e.key)) continue;
		if (!mr.seen(e.key)) continue;
		for (const { t, n } of mr.areasHere(e)) if (mr.shapeNow(t)) todo.push({ e, t, n });
	}
	// Roughen borders: long straight edges get a hand-drawn wobble, shown only (edges under minLen stay as stored).
	const rough = ROUGHNESS[mr.plugin.settings.roughBorders ?? "off"] ?? 0;
	const roughLen = (mr.isImageMap && mr.imageWidth ? Math.max(mr.imageWidth, mr.imageHeight) : 360) * 0.006;
	// Rough borders roughen shared arcs, not rings (spec 5.2 §4.5): both lands along a border draw the
	// one roughened arc, so they never gap or overlap, and a change to one land only redraws its neighbours.
	const topo = rough > 0 ? mapArcs(mr) : undefined;
	if (mr.roughArcs.size > 20000) mr.roughArcs.clear();
	const roughArc = (arc: Arc) => {
		const k = `${ringKey(arc.points)}|${arc.closed}|${rough}|${roughLen}`;
		let p = mr.roughArcs.get(k);
		if (!p) mr.roughArcs.set(k, (p = roughenLine(arc.points, rough, roughLen, arc.closed)));
		return p;
	};
	// The War mode's front lines follow the very same roughened arcs.
	mr.roughShown = topo && !plain ? roughArc : undefined;
	const shownOf = (id: string, ring: [number, number][]) => {
		if (!topo) return ring;
		const r = ringOf(topo, id, roughArc);
		return r.length >= 3 ? r : roughenRing(ring, rough, roughLen);
	};
	// A land that changed hands within the last stretch pulses once, with its old holder's outline faint behind it.
	const windowDays = mr.plugin.settings.mapChangeDays ?? 365;
	const prevTree = at !== undefined && windowDays > 0 ? mr.plugin.realms(at - windowDays) : undefined;
	const showGhosts = mr.plugin.settings.ghostBorders !== false;
	const live = new Set<string>();
	const sequence: string[] = [];
	// Something was built anew (it went on top): the stacking order is put right below.
	let restack = false;
	for (const { e, t, n } of todo) {
		const key = `${e.key}#${n}`;
		live.add(key);
		sequence.push(key);
		// Shown as its heir when it ended and was succeeded; edits still go to its own note.
		const shownE = heirOf.get(e.key) ?? e;
		const color = entityColor(mr.plugin, shownE);
		const chain = tree?.nodes.has(shownE.key) ? chainOf(tree, shownE.key) : [shownE.key];
		const shownPts = shownOf(key, t.points);
		const rk = cachedRingKey(t);
		const geo = topo ? `${rk}|${ringKey(shownPts)}|${plain}` : `${rk}|${plain}`;
		let a = mr.keyedAreas.get(key);
		if (a && a.geo !== geo) {
			dropArea(a);
			a = undefined;
		}
		if (a) {
			a.ctx.e = e;
			a.ctx.chain = chain;
		} else {
			const latlngs = (plain ? t.points : shownPts).map((p) => mr.pointToLatLng(p));
			a = buildArea(mr, layer, { e, n, chain }, latlngs, shownPts, geo);
			mr.keyedAreas.set(key, a);
			restack = true;
		}
		mr.drawnAreas.push({ key: e.key, n, points: t.points });
		const path = a.poly.getElement() as HTMLElement | undefined;
		const topNow = (anyTree.nodes.has(e.key) ? chainOf(anyTree, e.key) : [e.key])[0];
		const topThen = prevTree && (prevTree.nodes.has(e.key) ? chainOf(prevTree, e.key) : [e.key])[0];
		const moved = !!topThen && topThen !== topNow;
		const ghostOf = moved && showGhosts && topThen !== e.key ? idx.get(topThen) : undefined;
		const ghostColor = ghostOf ? entityColor(mr.plugin, ghostOf) : "";
		// Its tier's look (Maps & realms → Territory styles).
		const nodeHere = anyTree.nodes.get(e.key);
		const tierCls = tierClass(nodeHere?.rank, nodeHere?.nature);
		const styleSig = `${moved ? 1 : 0}|${color}`;
		if (styleSig !== a.styleSig) {
			a.styleSig = styleSig;
			path?.classList.toggle("uv-terr-changed", moved);
			a.label.style.setProperty("--terr-color", color);
		}
		// The polished look: an inner band of colour, a double line, or a texture, over the fill and clipped to it.
		const look = styleFor(mr.plugin, tierNumber(nodeHere?.rank, nodeHere?.nature));
		const svgEl = path ? (path as unknown as SVGElement).ownerSVGElement : null;
		// Made when this area or any realm it can show as has a look (shown whole, a county wears its kingdom's texture).
		const anyOf = (has: (l: ReturnType<typeof styleFor>) => boolean) => has(look) || chain.some((k) => {
			const nd = anyTree.nodes.get(k);
			return has(styleFor(mr.plugin, tierNumber(nd?.rank, nd?.nature)));
		});
		const wantTexture = !!path && !!svgEl && anyOf((l) => !!l.pattern && l.pattern !== "flat");
		const wantOverlay = !!path && !!svgEl && anyOf((l) => l.edge === "band" || l.edge === "double");
		const decor = `${wantTexture ? look.pattern ?? "flat" : ""}|${wantOverlay ? look.edge ?? "plain" : ""}|${tierCls}|${ghostColor}`;
		if (decor !== a.decor) {
			dropDecor(a);
			a.decor = decor;
			a.tierSig = "";
			restack = true;
			const latlngs = a.poly.getLatLngs()[0] as L.LatLng[];
			// A texture: its own shape over the fill, in the land's colour (no clip needed: it's a fill).
			if (wantTexture && svgEl) {
				ensureTerritoryDefs(svgEl);
				a.texture = L.polygon(latlngs, { className: `uv-terr-texture uv-pat-${look.pattern ?? "flat"} ${tierCls}`, interactive: false, smoothFactor: 1.5 }).addTo(layer);
			}
			if (wantOverlay && path && svgEl) {
				if (!path.id) path.id = `uv-terr-${++mr.terrSeq}`;
				ensureTerritoryDefs(svgEl);
				a.overlay = L.polygon(latlngs, { className: `uv-terr-overlay uv-edge-${look.edge ?? "plain"} ${tierCls}`, interactive: false, smoothFactor: 1.5 }).addTo(layer);
				const oe = a.overlay.getElement() as SVGElement | undefined;
				if (oe) {
					const clip = createSvg("clipPath");
					clip.id = `uv-clip-${++mr.terrSeq}`;
					const use = createSvg("use");
					use.setAttribute("href", `#${path.id}`);
					clip.appendChild(use);
					svgEl.querySelector("#uv-terr-defs")?.appendChild(clip);
					oe.setAttribute("clip-path", `url(#${clip.id})`);
					a.clip = clip;
				}
			}
			if (ghostColor) {
				a.ghost = L.polygon(latlngs, { className: "uv-terr-ghost", interactive: false, fill: false, smoothFactor: 1.5 }).addTo(layer);
				(a.ghost.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", ghostColor);
			}
			if (path) {
				path.style.setProperty("--terr-color", color);
				setTierClasses(path, tierCls);
			}
			(a.texture?.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", color);
			(a.overlay?.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", color);
		}
		mr.areaPolys.push({ owner: e.key, poly: a.poly, chain, color, points: t.points, shown: a.shownPts, overlay: a.overlay, texture: a.texture, labelMarker: a.labelMarker });
		mr.ownLand.add(e.key);
		const b = a.bounds ?? (a.bounds = a.poly.getBounds());
		for (const k of chain) {
			const cur = mr.tierBounds.get(k);
			mr.tierBounds.set(k, cur ? cur.extend(b) : L.latLngBounds(b.getSouthWest(), b.getNorthEast()));
		}
		// A place's own area carries its icon (or sigil) and event count, in place of a pin.
		const logo = e.type === "place" ? resourceUrl(mr.plugin, e.logo) : undefined;
		const iconName = e.type === "place" && !logo ? e.icon ?? mr.categories.get(styleKeyOf(e.category, e.tags) ?? "")?.icon : undefined;
		const count = e.type === "place" ? (idx.events(e.key) ?? []).length : 0;
		const name = nameAt(e, at);
		const region = nodeHere?.nature === "region";
		const labelSig = [region, logo ?? "", iconName ?? "", name, count].join("|");
		const label = a.label;
		if (labelSig !== a.labelSig) {
			a.labelSig = labelSig;
			label.empty();
			label.toggleClass("is-region", region);
			if (logo) el("img", { cls: "universeview-territory-icon", attr: { src: logo, alt: "" } }, label);
			else if (iconName) {
				const g = el("span", { cls: "universeview-territory-icon" }, label);
				if (!glyph(g, iconName)) g.remove();
			}
			el("span", { cls: "universeview-territory-name", text: name }, label);
			if (count) el("span", { cls: "universeview-territory-count", text: String(count) }, label);
		}
	}
	// Areas no longer drawn (gone, out of their dates, filtered out) go.
	for (const [key, a] of mr.keyedAreas) {
		if (live.has(key)) continue;
		dropArea(a);
		mr.keyedAreas.delete(key);
	}
	// Smaller lands on top: when the order changed or something went on top, fix only out-of-order elements.
	const before = mr.keyedOrder.filter((k) => live.has(k));
	if (restack || before.length !== sequence.length || before.some((k, i) => k !== sequence[i])) {
		syncStackOrder(mr, sequence);
	}
	mr.keyedOrder = sequence;
	mr.placeAreaLabels();
	// A title with no area of its own (a realm made of its duchies) gets one label for all of them, kept across redraws.
	const tlCache = tierLabelCache.get(mr);
	const keptTierLabels = tlCache && tlCache.layer === layer ? tlCache.items : new Map<string, { sig: string; spotSig: string; marker: L.Marker; el: HTMLElement }>();
	if (tlCache && tlCache.layer !== layer) {
		for (const item of tlCache.items.values()) item.marker.remove();
	}
	const liveTierLabels = new Set<string>();
	mr.tierLabels.clear();
	if (tree) {
		const partsByChain = new Map<string, typeof mr.areaPolys>();
		for (const x of mr.areaPolys) {
			for (const ck of x.chain) {
				let list = partsByChain.get(ck);
				if (!list) partsByChain.set(ck, (list = []));
				list.push(x);
			}
		}
		for (const [k, b] of mr.tierBounds) {
			if (mr.ownLand.has(k)) continue;
			const e = idx.get(k);
			if (!e) continue;
			liveTierLabels.add(k);
			const tName = nameAt(e, mr.options.at);
			const tColor = entityColor(mr.plugin, e);
			const tSig = `${tName}|${tColor}`;
			// The middle of all its lands, unless that falls in the sea between them: then the roomiest spot in one.
			const parts = partsByChain.get(k) ?? [];
			const center = b.getCenter();
			const mid = mr.fromLatLng(center);
			let spot = center;
			if (parts.length && !parts.some((x) => inRing(mid, x.points))) {
				const best = parts.map((x) => x.spot ?? labelSpot(x.points as P2[])).sort((x, y) => y.room - x.room)[0];
				if (best) spot = mr.pointToLatLng(best.p);
			}
			const spotSig = `${spot.lat},${spot.lng}`;
			let item = keptTierLabels.get(k);
			if (item) {
				if (item.sig !== tSig) {
					item.sig = tSig;
					item.el.style.setProperty("--terr-color", tColor);
					const nameSpan = item.el.querySelector(".universeview-territory-name");
					if (nameSpan) nameSpan.textContent = tName;
				}
				if (item.spotSig !== spotSig) {
					item.spotSig = spotSig;
					item.marker.setLatLng(spot);
				}
			} else {
				const label = el("div", { cls: "universeview-territory-label is-realm" });
				label.style.setProperty("--terr-color", tColor);
				el("span", { cls: "universeview-territory-name", text: tName }, label);
				const marker = L.marker(spot, { icon: L.divIcon({ html: label, className: "universeview-territory-label-wrap", iconSize: [0, 0] }), pane: "universeview-territory-labels", interactive: false, keyboard: false }).addTo(layer);
				item = { sig: tSig, spotSig, marker, el: label };
				keptTierLabels.set(k, item);
			}
			mr.tierLabels.set(k, { marker: item.marker, el: item.el });
		}
	}
	for (const [k, item] of keptTierLabels) {
		if (liveTierLabels.has(k)) continue;
		item.marker.remove();
		keptTierLabels.delete(k);
	}
	tierLabelCache.set(mr, { layer, items: keptTierLabels });
	mr.applyTiers();
	mr.sizeTerritoryLabels();
	mr.prepareRealmShapes();
}

/** How big a title's land is on screen, in pixels across. */
export function screenSize(mr: MapRenderer, key: string): number {
	const b = mr.tierBounds.get(key);
	if (!b || !mr.map) return 0;
	const ne = mr.map.latLngToContainerPoint(b.getNorthEast());
	const sw = mr.map.latLngToContainerPoint(b.getSouthWest());
	return Math.sqrt(Math.abs(ne.x - sw.x) * Math.abs(ne.y - sw.y));
}

/**
 * A title's size for the tiers: on screen, or (with one level held from the map's Tier menu) big
 * enough to split when it's above that level and small enough to stay whole at it or below.
 */
export function tierSize(mr: MapRenderer, key: string): number {
	const level = mr.options.tierLevel;
	if (!level) return mr.screenSize(key);
	const rank = mr.realmTree?.nodes.get(key)?.rank ?? 9;
	return Math.round(rank) < level ? Infinity : 0;
}

/** Whether a title shown whole would split into vassals with land of their own. */
export function canSplit(mr: MapRenderer, key: string): boolean {
	return !!mr.tiers?.whole.has(key) && !!mr.realmTree?.nodes.get(key)?.children.some((c) => mr.tierBounds.has(c));
}

/** Zooms out until a title shows as one block again (merged from its duchies), centred on it. */
export function showWhole(mr: MapRenderer, key: string) {
	const b = mr.tierBounds.get(key);
	const map = mr.map;
	if (!b || !map) return;
	const split = mr.plugin.settings.tierSplitPx || 420;
	const fit = map.getBoundsZoom(b);
	// How big it would be at that zoom, then step out until it's comfortably under the split size.
	const ne = map.project(b.getNorthEast(), fit);
	const sw = map.project(b.getSouthWest(), fit);
	const across = Math.sqrt(Math.abs(ne.x - sw.x) * Math.abs(ne.y - sw.y)) || 1;
	const zoom = Math.max(map.getMinZoom(), fit + Math.log2((split * 0.75) / across));
	const duration = motionMs(mr.plugin.settings, 600) / 1000;
	map.flyTo(b.getCenter(), zoom, { duration: duration || 0.01, animate: duration > 0 });
}

/** Zooms in on a title far enough for it to split into its vassals. */
export function drillTo(mr: MapRenderer, key: string) {
	const b = mr.tierBounds.get(key);
	if (!b || !mr.map) return;
	const duration = motionMs(mr.plugin.settings, 600) / 1000;
	mr.map.flyToBounds(b.pad(0.08), { duration: duration || 0.01, animate: duration > 0 });
}

/** If the land window opened over the spot that was clicked, the map slides the land out from under it. */
function clearOfEditor(mr: MapRenderer, at: MouseEvent) {
	const box = mr.root.querySelector(".uv-land-window")?.getBoundingClientRect();
	if (!box || !mr.map || at.clientX > box.right + 20 || at.clientY < box.top - 20 || at.clientY > box.bottom + 20) return;
	mr.map.panBy([at.clientX - box.right - 60, 0]);
}

/** The land window's open tab, kept while you pick one land after another. */
let landTab: "borders" | "holders" | "history" = "borders";

function showLandTab(card: HTMLElement, tab: typeof landTab) {
	landTab = tab;
	for (const b of Array.from(card.querySelectorAll<HTMLElement>(".uv-lw-tab"))) b.setAttribute("aria-selected", String(b.dataset.tab === tab));
	for (const body of Array.from(card.querySelectorAll<HTMLElement>(".uv-lw-body"))) body.toggleAttribute("hidden", body.dataset.tab !== tab);
}

/**
 * The one way in to a land's editing: every button that edits a land (inspector, right-click, Check borders, the Shape
 * mode, the Paint panel) opens this same land window, on the tab it needs, so the same fields show whatever you clicked.
 */
export function openLand(mr: MapRenderer, key: string, opts: { n?: number; tab?: "borders" | "holders" | "history" } = {}) {
	const e = mr.plugin.index.get(key);
	if (!e) return;
	if (mr.modes && mr.modes.mode !== "select") mr.modes.show("select");
	mr.selectRealm(key);
	const card = mr.root.querySelector<HTMLElement>(".uv-land-window");
	if (!card) return;
	const n = opts.n ?? mr.areasHere(e)[0]?.n;
	if (n !== undefined && mr.areasHere(e).some((a) => a.n === n)) openTerritoryEditor(mr, e, n, false);
	showLandTab(card, opts.tab && card.querySelector(`.uv-lw-tab[data-tab="${opts.tab}"]`) ? opts.tab : "borders");
}

/**
 * The land window's Borders tab: every tool for one area of the land, in rows of icons (Shape,
 * Over time, Lands, Draw, Remove), each with its one-key shortcut on its tip. A tool's own banner
 * shows at the top as it runs. Escape closes the window. With `show`, the Borders tab comes to the front.
 */
export function openTerritoryEditor(mr: MapRenderer, e: Entity, n: number, show = true) {
	const find = () => mr.root.querySelector<HTMLElement>(".uv-land-window .uv-lw-borders");
	// Asked for from a menu while another mode's panel holds the slot: back to Select, where the window lives.
	if (show && mr.modes && mr.modes.mode !== "select") mr.modes.show("select");
	if (!find()) mr.selectRealm(e.key);
	const bar = find();
	if (!bar) return;
	bar.empty();
	const card = bar.closest<HTMLElement>(".uv-land-window")!;
	if (show) showLandTab(card, "borders");
	mr.editing = { key: e.key, n, sig: editorSig(mr, e, n) };
	// Which area the tools work on: a vassal's own, under its realm's window, says whose.
	const whose = mr.selectedRealm && mr.selectedRealm !== e.key ? `${e.name}, ` : "";
	// Every area on this map, each with where it stands on the shown date: changed (a newer outline), ended, or live.
	const STATE_WORDS = { live: "drawn now", before: "not drawn yet", ended: "ended" } as const;
	const areas = mr.areasHere(e);
	const list = el("div", { cls: "uv-lw-areas", attr: { role: "list" } }, bar);
	// One area is a line of summary; the rows to pick between appear only when there are several.
	const only = areas.length === 1 ? areas[0] : undefined;
	if (only) el("p", { cls: "uv-lw-summary", text: `${whose}One area · ${areaSpanWords(only.t.fromText, only.t.toText)} · ${STATE_WORDS[areaState(only.t, mr.options.at)]}` }, list);
	else for (const a of areas) {
		const state = areaState(a.t, mr.options.at);
		const row = el("button", { cls: `uv-lw-area${a.n === n ? " is-open" : ""} is-${state}`, attr: { role: "listitem", title: `Area ${a.n + 1}: ${STATE_WORDS[state]}. Click to work on this one.` } }, list);
		el("span", { text: `${whose}Area ${a.n + 1} · ${areaSpanWords(a.t.fromText, a.t.toText)}` }, row);
		el("span", { cls: "uv-lw-area-state", text: STATE_WORDS[state] }, row);
		row.addEventListener("click", () => openTerritoryEditor(mr, e, a.n, false));
	}
	// The tools live in the rail's Shape panel (one home): this window is the overview, holders and history.
	const go = el("button", { cls: "mod-cta uv-lw-tools", text: `${SHAPE_TOOLS.tools.label}…`, attr: { title: SHAPE_TOOLS.tools.hint } }, bar);
	go.addEventListener("click", () => mr.modes?.shape(e.key, n));
}
/** New borders from a date: the form, then the map moves to that date and the copy opens for reshaping. */
export function bordersFrom(mr: MapRenderer, e: Entity, n: number) {
	bordersFromSheet(mr.plugin, e, mr.options.map, n, mr.options.at, (m, day) => {
		mr.options.at = day;
		// The clock too: a saved outline is dated from the clock, so one set to another date would split the new stretch there.
		mr.plugin.clock.set(day);
		window.setTimeout(() => {
			void mr.refresh();
			mr.startEdit(e.key, m);
		}, 700);
	}, mr.areasHere(e).find((a) => a.n === n)?.t);
}

export function shade(mr: MapRenderer, key: string): string | undefined {
	const by = mr.options.shadeBy;
	if (!by) return undefined;
	if (!mr.shadeValues.has(key)) mr.shadeValues.set(key, statValue(realmStats(mr.plugin, key, mr.isImageMap ? mr.options.map : "world", mr.options.at), by));
	const v = mr.shadeValues.get(key);
	if (v === undefined) return "var(--background-modifier-border)";
	if (!mr.shadeRange) {
		const shown = mr.tiers ? [...mr.tiers.whole] : mr.areaPolys.map((a) => a.owner);
		const vals = shown.map((k) => {
			if (!mr.shadeValues.has(k)) mr.shadeValues.set(k, statValue(realmStats(mr.plugin, k, mr.isImageMap ? mr.options.map : "world", mr.options.at), by));
			return mr.shadeValues.get(k);
		}).filter((x): x is number => x !== undefined);
		mr.shadeRange = vals.length ? [Math.min(...vals), Math.max(...vals)] : [0, 1];
		mr.drawShadeLegend();
	}
	const [lo, hi] = mr.shadeRange;
	const t = hi > lo ? (v - lo) / (hi - lo) : 1;
	return `color-mix(in srgb, var(--interactive-accent) ${Math.round(18 + t * 72)}%, var(--background-primary))`;
}

export function selectRealm(mr: MapRenderer, key: string | undefined) {
	mr.selectedRealm = key;
	mr.root.querySelector(".uv-map-picked")?.remove();
	// The Diplomacy mode tints by the picked realm: redraw the tints and the key.
	if (mr.options.paint === "diplomacy") {
		mr.isolated = undefined;
		mr.applyTiers();
	}
	const tiers = mr.tiers;
	for (const a of mr.areaPolys) {
		const path = a.poly.getElement() as HTMLElement | undefined;
		const shown = (tiers && shownAs(a.chain, tiers)) || a.owner;
		path?.toggleClass("is-picked", !!key && (shown === key || a.owner === key));
	}
	mr.editing = undefined;
	const e = key ? mr.plugin.index.get(key) : undefined;
	// In Paint, Shape or another mode, that mode's panel holds the left slot: one window at a time.
	if (!e || mr.embedded || (mr.modes && mr.modes.mode !== "select")) return void mr.modes?.selected(e?.key);
	// The inspector follows the pick, when it's open.
	const insp = mr.plugin.app.workspace.getLeavesOfType("chronicle-inspector")[0];
	(insp?.view as unknown as { show?: (k: string) => void } | undefined)?.show?.(e.key);
	const node = mr.realmTree?.nodes.get(e.key) ?? mr.plugin.realms(mr.options.at).nodes.get(e.key);
	// The land window, like a strategy game's: on the left, edged in the land's colour, one at a time.
	mr.modes?.closeMany();
	const card = toolPanel(mr.root, { cls: "uv-map-picked uv-land-window", float: true, label: nameAt(e, mr.options.at) });
	card.style.setProperty("--terr-color", entityColor(mr.plugin, e));
	L.DomEvent.disableClickPropagation(card);
	L.DomEvent.disableScrollPropagation(card);
	const sub = [tierLabel(node), node?.holder ? `ruled by ${node.holder.name}` : "", node?.under ? `under ${mr.plugin.index.get(node.under)?.name ?? ""}` : ""].filter(Boolean).join(" · ");
	panelHead(card, { title: nameAt(e, mr.options.at), sub: sub || undefined, swatch: true, onClose: () => mr.selectRealm(undefined), closeTip: "Close (Esc)", fold: foldState(mr.plugin, "land-window") });
	// The date every tab reads at: the story clock, without a trip to its plate.
	mr.modes?.dateField(card);
	// What you do with the land itself: one row of icons under the name, each with its word.
	const row = el("div", { cls: "uv-lw-actions" }, card);
	// The word under the icon is short (the row is one line wide); the tooltip says it in full.
	const act = (ic: string, label: string, run: () => void, tip?: string) => void panelTile(row, { icon: ic, label, tip, run: () => run() });
	// Zooming in or out through the realm's tiers.
	if (mr.canSplit(e.key)) act("zoom-in", "Zoom in", () => mr.drillTo(e.key), "Zoom in to its vassals");
	if (node?.under && mr.tierBounds.has(node.under)) act("zoom-out", "Zoom out", () => {
		mr.showWhole(node.under!);
		mr.selectRealm(node.under);
	}, `Zoom out to ${mr.plugin.index.get(node.under)?.name ?? `the ${realmWord()}`}`);
	const isLand = e.type === "place" || e.type === "culture";
	const modes = mr.modes;
	if (modes && isLand) act("brush", "Paint", () => modes.paintFor(e.key), "Paint for it");
	// A land (or a group's land) changing hands: the Change borders window, with this one chosen.
	if (isLand) act("land-plot", "Transfer", () => new BorderChangeModal(mr.plugin, { lands: [e.key] }).open(), "Change hands");
	act("panel-right", "Inspect", () => void mr.plugin.inspect(e.key, "edit"));
	act("file-text", "Note", () => openEntity(mr.plugin, e.key), "Open note");
	// Tabs: Borders (its tools), Holders and History (its dated changes, for lands).
	const tabs: [typeof landTab, string][] = isLand ? [["borders", "Borders"], ["holders", "Holders"], ["history", "History"]] : [["borders", "Borders"]];
	if (tabs.length > 1) {
		const strip = el("div", { cls: "uv-lw-tabs", attr: { role: "tablist" } }, card);
		for (const [tab, label] of tabs) {
			const b = el("button", { cls: "uv-lw-tab", text: label, attr: { role: "tab", "data-tab": tab } }, strip);
			b.addEventListener("click", (evt) => {
				evt.stopPropagation();
				showLandTab(card, tab);
			});
		}
	}
	for (const [tab] of tabs) el("div", { cls: `uv-lw-body uv-lw-${tab}${tab === "borders" ? " uv-terr-editor" : ""}`, attr: { role: tabs.length > 1 ? "tabpanel" : "group", "data-tab": tab } }, card);
	showLandTab(card, tabs.some(([t]) => t === landTab) ? landTab : "borders");
	const first = mr.areasHere(e)[0];
	if (first) openTerritoryEditor(mr, e, first.n, false);
	else el("p", { cls: "uv-lw-empty", text: isLand ? "No borders on this map yet. Paint for it to draw them." : "No borders on this map." }, card.querySelector<HTMLElement>(".uv-lw-borders")!);
	// Escape closes the window; Delete removes the area that was clicked, at once (Undo puts it back).
	// Only the click that opened this window arms Delete (not a later zoom-out or ranking pick).
	const hit = mr.clickedArea;
	mr.clickedArea = undefined;
	const onKey = (evt: KeyboardEvent) => {
		if (!card.isConnected) {
			mr.root.doc.removeEventListener("keydown", onKey, true);
			return;
		}
		if (mr.mode !== "none" || mr.root.doc.querySelector(".modal-container")) return;
		if ((evt.target as HTMLElement)?.closest?.("input, textarea, select, [contenteditable='true']")) return;
		const del = (evt.key === "Delete" || evt.key === "Backspace") && hit && mr.plugin.index.get(hit.key);
		if (evt.key !== "Escape" && !del) return;
		evt.preventDefault();
		evt.stopPropagation();
		mr.root.doc.removeEventListener("keydown", onKey, true);
		mr.selectRealm(undefined);
		const he = hit && mr.plugin.index.get(hit.key);
		if (del && hit && he) deleteAreaFlow(mr.plugin, he, mr.options.map, hit.n, mr.areasHere(he));
	};
	mr.root.doc.addEventListener("keydown", onKey, true);
	mr.modes?.selected(e.key);
}

/** Whether a realm's own areas cover this area (its middle lies inside one of them). */
export function coveredBy(mr: MapRenderer, points: [number, number][], key: string): boolean {
	if (!points.length) return false;
	const mid: P2 = [points.reduce((s, p) => s + p[0], 0) / points.length, points.reduce((s, p) => s + p[1], 0) / points.length];
	return mr.drawnAreas.some((a) => a.key === key && inRing(mid, a.points));
}

/** Shows each area as the title it belongs to at this zoom: whole, merged into its realm, or as an outline. */
export function applyTiers(mr: MapRenderer) {
	const tree = mr.realmTree;
	const split = mr.plugin.settings.tierSplitPx || 420;
	mr.tiers = tree
		? visibleTiers({ roots: tree.roots, children: (k) => tree.nodes.get(k)?.children ?? [], hasLand: (k) => mr.tierBounds.has(k), size: (k) => mr.tierSize(k) }, split)
		: undefined;
	// By smallest areas, nothing is merged into a realm: each land shows its own house or people.
	const bySmallest = (mr.options.paint === "house" || mr.options.paint === "culture" || mr.options.paint === "faith") && mr.options.smallest !== false;
	const tiers = bySmallest ? undefined : mr.tiers;
	/** Lands with no smaller land drawn in them: their people are counted once. */
	const inner = new Set(mr.areaPolys.flatMap((x) => x.chain.filter((k) => k !== x.owner)));
	const counted = new Set<string>();
	const people = new Map<string, number>();
	// Which realms show changes with the zoom: so does the range the shading spans.
	mr.shadeRange = undefined;
	// Pre-index drawn areas and areaPolys once per pass so coveredBy/covered are O(local) instead of O(N).
	const drawnByOwner = new Map<string, [number, number][][]>();
	for (const d of mr.drawnAreas) {
		let list = drawnByOwner.get(d.key);
		if (!list) drawnByOwner.set(d.key, (list = []));
		list.push(d.points);
	}
	const isCoveredBy = (points: [number, number][], key: string): boolean => {
		const own = drawnByOwner.get(key);
		if (!own || !points.length) return false;
		const mid: P2 = [points.reduce((s, p) => s + p[0], 0) / points.length, points.reduce((s, p) => s + p[1], 0) / points.length];
		return own.some((ring) => inRing(mid, ring));
	};
	const ownPolysByOwner = new Map<string, P2[][]>();
	const subPolysByChain = new Map<string, P2[][]>();
	for (const x of mr.areaPolys) {
		let ol = ownPolysByOwner.get(x.owner);
		if (!ol) ownPolysByOwner.set(x.owner, (ol = []));
		ol.push(x.points);
		for (const ck of x.chain) {
			if (ck === x.owner) continue;
			let sl = subPolysByChain.get(ck);
			if (!sl) subPolysByChain.set(ck, (sl = []));
			sl.push(x.points);
		}
	}
	// A split-open land whose lands within cover only part of it (a county with one barony in a
	// corner) keeps the rest: it stays filled and named underneath them, not just an outline.
	const mostlyCovered = mr.coverCache;
	const covered = (key: string): boolean => {
		let v = mostlyCovered.get(key);
		if (v === undefined) {
			// Measured where they actually lie: a sub-land drawn beside its liege covers none of it.
			const own = ownPolysByOwner.get(key) ?? [];
			const subs = subPolysByChain.get(key) ?? [];
			const inside = own.length ? gridIn(boxOf(own.flat()), 24).pts.filter((p) => own.some((r) => inRing(p, r))) : [];
			const hit = inside.filter((p) => subs.some((r) => inRing(p, r))).length;
			mostlyCovered.set(key, (v = !inside.length || hit >= inside.length * 0.7));
		}
		return v;
	};
	const paintMode = mr.options.paint ?? "realm";
	const grouping = paintMode === "culture" || paintMode === "faith" ? paintMode : undefined;
	const groupRings = new Map<string, P2[][]>();
	const landMode = landModes(mr);
	mr.paintKey.clear();
	for (const a of mr.areaPolys) {
		const path = a.poly.getElement() as HTMLElement | undefined;
		if (!path) continue;
		const keyed = areaByPoly.get(a.poly);
		const label = (a.poly as L.Polygon & { _label?: HTMLElement })._label;
		let state: "own" | "merged" | "hidden" | "outline" = "own";
		let color = a.color;
		if (tiers && tree?.nodes.has(a.owner)) {
			const shown = shownAs(a.chain, tiers);
			// Its own land shows when it's split open but its lands don't fill it; otherwise just its border.
			if (!shown) state = tiers.divided.has(a.owner) && a.chain.every((k) => k === a.owner || tiers.divided.has(k)) && !covered(a.owner) ? "own" : "outline";
			else if (shown !== a.owner) {
				// Under a realm shown whole: hidden by the realm's own area, or painted in its colour.
				// Hidden only where the realm's own area covers it; a land split off it has no cover, so it shows in the realm's colour.
				state = mr.ownLand.has(shown) && isCoveredBy(a.points, shown) ? "hidden" : "merged";
				const se = mr.plugin.index.get(shown);
				if (se) color = entityColor(mr.plugin, se);
			}
		}
		// The map mode: by realm (as above), title, house, culture or faith.
		const shownKey = (tiers && shownAs(a.chain, tiers)) || a.owner;
		color = mr.paintColor(a, shownKey, color);
		// Shaded by a statistic: the realm it shows as, from light (least) to dark (most).
		if (mr.options.shadeBy) color = mr.shade(shownKey) ?? color;
		// Culture and faith modes: what each land counts as, for the key and the borders between groups.
		const keyedMode = grouping ?? (paintMode === "house" ? "house" : undefined);
		let dimmed = false;
		if (keyedMode && state !== "hidden" && state !== "outline") {
			const shares = bySmallest && grouping ? areaShares(mr, a.owner, a.chain) : undefined;
			const gs = shares ? shares.flatMap((s) => (s.group ? [s.group] : [])) : mr.paintGroups(shownKey);
			const id = gs[0]?.key ?? "";
			if (shares) {
				if (gs[0]) color = entityColor(mr.plugin, gs[0]);
				else color = NO_GROUP;
				const pop = !inner.has(a.owner) && !counted.has(a.owner) ? totalPopulation(mr.plugin.index, a.owner)?.total : undefined;
				counted.add(a.owner);
				if (pop) for (const s of shares) people.set(s.group?.key ?? "", (people.get(s.group?.key ?? "") ?? 0) + pop * s.weight);
			}
			// Click a swatch in the key to isolate one group: the other lands fade.
			dimmed = isDimmed(mr.isolated, gs.length ? gs.map((g) => g.key) : [""]);
			const row = mr.paintKey.get(id) ?? { label: gs[0] ? nameAt(gs[0], mr.options.at) : `No ${ROW_INFO[keyedMode].label.toLowerCase()}`, color: gs[0] ? entityColor(mr.plugin, gs[0]) : NO_GROUP, lands: new Set<string>() };
			row.lands.add(shownKey);
			mr.paintKey.set(id, row);
			for (const g of gs.slice(1)) {
				const extra = mr.paintKey.get(g.key) ?? { label: nameAt(g, mr.options.at), color: entityColor(mr.plugin, g), lands: new Set<string>() };
				extra.lands.add(shownKey);
				mr.paintKey.set(g.key, extra);
			}
			if (grouping) groupRings.set(id, [...(groupRings.get(id) ?? []), a.points]);
		}
		// Diplomacy and war: each land's standing (or side) with its row in the key; the key's click isolates one.
		let stripes: string[] | undefined;
		if (landMode && state !== "hidden" && state !== "outline") {
			const m = landMode([shownKey, ...[...a.chain].reverse()]);
			color = m.color;
			stripes = m.stripes;
			dimmed = isDimmed(mr.isolated, [m.id]);
			const row = mr.paintKey.get(m.id) ?? { label: m.label, color: m.color, lands: new Set<string>() };
			row.lands.add(shownKey);
			mr.paintKey.set(m.id, row);
		}
		// Several cultures or faiths on one land: stripes of each (a war side's hatching in the war mode).
		// A place's own second colour (color2:), only in the default realm mode and where it shows as itself: the map modes still paint over it.
		const self = !keyedMode && !landMode && !mr.options.shadeBy && paintMode === "realm" && state === "own" && shownKey === a.owner ? mr.plugin.index.get(a.owner) : undefined;
		const two = self?.type === "place" ? placeColours(mr.plugin, self) : undefined;
		const second = two?.color2 && two.style !== "none" ? two : undefined;
		const twoCls = second?.color2 && (second.style === "ring" || second.style === "glow") ? `uv-terr-2-${second.style}` : "";
		const twoCol = twoCls ? second!.color2! : "";
		const own = second?.color2 && (second.style === "stripe" || second.style === "gradient") ? [color, second.color2] : undefined;
		const mix = bySmallest && grouping && !mr.options.shadeBy ? areaShares(mr, a.owner, a.chain) : undefined;
		const fillCols = mix ? mix.map((s) => (s.group ? entityColor(mr.plugin, s.group) : NO_GROUP)) : (stripes ?? own ?? (mr.options.shadeBy || landMode ? [] : mr.paintColors(shownKey)));
		const fillSoft = mix ? false : second?.style === "gradient";
		const fillWeights = mix ? mix.map((s) => s.weight) : undefined;
		// Its edge and texture are those of the tier it shows as: a county inside a kingdom shown whole wears the kingdom's texture.
		const asNode = tree?.nodes.get(shownKey);
		const look = styleFor(mr.plugin, tierNumber(asNode?.rank, asNode?.nature));
		const asTierCls = asNode ? tierClass(asNode.rank, asNode.nature) : "";
		const ov = a.overlay?.getElement() as HTMLElement | undefined;
		const ovCls = ov && asNode ? `uv-terr-overlay uv-edge-${look.edge ?? "plain"} ${asTierCls}` : "";
		const tex = a.texture?.getElement() as HTMLElement | undefined;
		const texCls = tex && asNode ? `uv-terr-texture uv-pat-${look.pattern ?? "flat"} ${asTierCls}` : "";
		// Split open, its name moves into the part its sub-lands leave free.
		const spot = tiers?.divided.has(a.owner) ? a.openSpot : a.spot;
		if (spot && a.labelMarker && label) {
			const want = mr.pointToLatLng(spot.p);
			const cur = a.labelMarker.getLatLng();
			if (cur.lat !== want.lat || cur.lng !== want.lng) a.labelMarker.setLatLng(want);
		}
		const tierSig = [
			state,
			color,
			dimmed ? 1 : 0,
			twoCls,
			twoCol,
			fillCols.join(","),
			fillSoft ? 1 : 0,
			fillWeights ? fillWeights.map((w) => w.toFixed(2)).join(",") : "",
			asTierCls,
			ov ? ovCls : "-",
			tex ? texCls : "-",
			spot ? spot.room : "",
		].join("|");
		if (keyed && keyed.tierSig === tierSig) continue;
		if (keyed) keyed.tierSig = tierSig;
		path.toggleClass("is-mode-dim", dimmed);
		path.style.setProperty("--terr-color", color);
		for (const c of ["uv-terr-2-ring", "uv-terr-2-glow"]) path.removeClass(c);
		if (twoCls) {
			path.addClass(twoCls);
			path.style.setProperty("--terr-color-2", twoCol);
		}
		mr.stripeFill(path, fillCols, fillSoft, fillWeights);
		// The fill and line too wear the tier it shows as, so a realm drawn whole looks like a realm and not like its smallest division.
		if (asNode) setTierClasses(path, asTierCls);
		if (ov) {
			if (asNode) ov.setAttribute("class", ovCls);
			ov.style.setProperty("--terr-color", color);
			ov.toggleClass("is-tier-hidden", state === "hidden" || state === "outline");
			ov.toggleClass("is-tier-merged", state === "merged");
		}
		if (tex) {
			if (asNode) tex.setAttribute("class", texCls);
			tex.style.setProperty("--terr-color", color);
			tex.toggleClass("is-tier-hidden", state === "hidden" || state === "outline");
		}
		path.toggleClass("is-tier-hidden", state === "hidden");
		path.toggleClass("is-tier-merged", state === "merged");
		path.toggleClass("is-tier-outline", state === "outline");
		label?.toggleClass("is-tier-hidden", state !== "own");
		if (spot && label) label.dataset.room = String(spot.room);
	}
	for (const [k, m] of mr.tierLabels) {
		m.el.toggleClass("is-tier-hidden", !tiers?.whole.has(k));
		// Sized like the other territory names, by how big the realm is on screen.
		const across = mr.screenSize(k);
		m.el.dataset.across = String(Math.round(across));
		m.el.style.fontSize = `${Math.max(10, Math.min(30, (across * 1.3) / Math.max(4, m.el.textContent.length)))}px`;
	}
	// The picked realm stays lit as the tiers change (and through redraws).
	if (mr.selectedRealm) {
		const key = mr.selectedRealm;
		for (const a of mr.areaPolys) {
			const shown = (tiers && shownAs(a.chain, tiers)) || a.owner;
			(a.poly.getElement() as HTMLElement | undefined)?.toggleClass("is-picked", shown === key || a.owner === key);
		}
	}
	mr.drawStrategy();
	for (const [id, n] of people) {
		const row = mr.paintKey.get(id);
		if (row && n >= 1) row.label += ` · about ${Number(n.toPrecision(2)).toLocaleString()}`;
	}
	mr.drawGroupBorders(mr.options.groupBorders === false || mr.options.showTerritories === false ? new Map<string, P2[][]>() : groupRings);
	drawRelationLines(mr, () => mapArcs(mr), mr.roughShown);
	mr.drawFlags();
	mr.fillPaintKey();
	mr.drawCrumbs();
}

/** What the Diplomacy and War modes make of one land, from its titles (itself first, then the ones above it). */
interface LandMode { id: string; label: string; color: string; stripes?: string[] }

/** The lands' reading in the Diplomacy mode (standing with the picked realm) or the War mode (its side), words from the setting pack; none in other modes. */
function landModes(mr: MapRenderer): ((keys: string[]) => LandMode) | undefined {
	const mode = mr.options.paint;
	mr.plugin.diplomacyFocus = undefined;
	mr.warSideOf = undefined;
	if (mode !== "diplomacy" && mode !== "war") return undefined;
	const idx = mr.plugin.index;
	const words = settingWords(mr.plugin.settings.worldSetting).standing;
	const isGroup = (k: string) => idx.get(k)?.type === "culture";
	const nameOf = (k: string) => { const e = idx.get(k); return e ? nameAt(e, mr.options.at) : k; };
	if (mode === "diplomacy") {
		const picked = mr.selectedRealm;
		if (!picked) return () => ({ id: "", label: "Pick a land", color: NO_GROUP });
		const subject = ancestry(picked, (k) => mr.realmTree?.nodes.get(k)?.under).find(isGroup) ?? picked;
		mr.plugin.diplomacyFocus = subject;
		const stand = standingMap(idx.relationsOf.get(subject), isGroup, mr.options.at);
		const self = idx.get(subject);
		return (keys) => {
			const s = landStanding(subject, keys, stand);
			if (s.id === "self") return { id: "self", label: nameOf(subject), color: self ? entityColor(mr.plugin, self) : NO_GROUP };
			return s.id ? { id: s.id, label: words[s.id], color: STANDING_COLORS[s.id] } : { id: "", label: "No standing", color: NO_GROUP };
		};
	}
	const { side, lead } = warSides(new Map(idx.all("culture").map((e) => [e.key, idx.relationsOf.get(e.key)])), isGroup, mr.options.at);
	mr.warSideOf = side;
	return (keys) => {
		const s = landSide(keys, side);
		if (!s) return { id: "", label: "Not at war", color: NO_GROUP };
		const color = SIDE_COLORS[s.side];
		// One side is solid, the other hatched, so the two read apart without the colours.
		return { id: String(s.side), label: [words.war, lead[s.side] ? nameOf(lead[s.side]!) : ""].filter(Boolean).join(": "), color, stripes: s.side ? [color, "transparent"] : undefined };
	};
}

/** Colours each land by the map mode: its realm (the default), own title, ruling house, culture or faith. */
export function paintColor(mr: MapRenderer, a: { owner: string; color: string }, shown: string, realmColour: string): string {
	const mode = mr.options.paint ?? "realm";
	if (mode === "realm" || mode === "terrain") return realmColour;
	if (mode === "title") return a.color;
	const idx = mr.plugin.index;
	if (mode === "house") {
		const of = houseOf(mr, shown);
		const house = of ? idx.get(of.key) : undefined;
		return house ? entityColor(mr.plugin, house) : NO_GROUP;
	}
	return mr.paintColors(shown)[0] ?? NO_GROUP;
}

/** Every culture or faith of a land (the realm's own, else its ruler's), as colours: several mean stripes. Empty in the other modes. */
export function paintColors(mr: MapRenderer, shown: string): string[] {
	const out: string[] = [];
	for (const g of mr.paintGroups(shown)) {
		const c = entityColor(mr.plugin, g);
		if (!out.includes(c)) out.push(c);
	}
	return out;
}

/** A land's cultures or faiths in the culture and faith map modes: the realm's own, else its ruler's. Empty in the other modes. */
export function paintGroups(mr: MapRenderer, shown: string): Entity[] {
	const mode = mr.options.paint ?? "realm";
	const idx = mr.plugin.index;
	if (mode === "house") {
		const house = houseOf(mr, shown);
		const h = house ? idx.get(house.key) : undefined;
		return h ? [h] : [];
	}
	if (mode !== "culture" && mode !== "faith") return [];
	// A group counts when it is a culture (or faith) itself, or the land names it under `culture:` (or `faith:`).
	const of = (refs: { ref: { key: string }; via?: string }[]) => refs.flatMap((r) => {
		const g = idx.get(r.ref.key);
		return g?.type === "culture" && (r.via === mode || groupKind(mr.plugin, g) === mode) ? [g] : [];
	});
	const own = of(idx.get(shown)?.cultures ?? []);
	if (own.length) return own;
	const holder = mr.realmTree?.nodes.get(shown)?.holder;
	return of(holder ? idx.get(holder.key)?.cultures ?? [] : []);
}

/** The house that holds a land: its own, else that of the nearest land above it that has one. */
function houseOf(mr: MapRenderer, key: string) {
	const seen = new Set<string>();
	for (let k: string | undefined = key; k && !seen.has(k); k = mr.realmTree?.nodes.get(k)?.under) {
		seen.add(k);
		const house = mr.realmTree?.nodes.get(k)?.house;
		if (house) return house;
	}
	return undefined;
}

/** A smallest area's people in the culture or faith mode: its own, else what the land round it says, else the ruler's (its own holder, or the nearest above). */
export function areaShares(mr: MapRenderer, owner: string, chain: Iterable<string>): { group?: Entity; weight: number }[] {
	const mode = mr.options.paint;
	const idx = mr.plugin.index;
	const read = (key: string) => sharesAt((idx.get(key)?.cultures ?? []).flatMap((r) => {
		const g = idx.get(r.ref.key);
		return g?.type === "culture" && (r.via === mode || groupKind(mr.plugin, g) === mode) ? [{ key: g.key, from: r.from, to: r.to, role: r.role }] : [];
	}), mr.options.at);
	const up = [owner, ...[...chain].reverse().filter((k) => k !== owner)];
	const holders = up.flatMap((k) => mr.realmTree?.nodes.get(k)?.holder?.key ?? []);
	for (const key of [...up, ...holders]) {
		const found = read(key);
		if (found.length) return found.map((s) => ({ group: s.key ? idx.get(s.key) : undefined, weight: s.weight }));
	}
	return [];
}

/**
 * Borders between cultures (or faiths): one line round all of each group's lands together, so where
 * one people ends and another begins reads at a glance, whatever realms they're split into.
 */
export function drawGroupBorders(mr: MapRenderer, rings: Map<string, P2[][]>) {
	const map = mr.map;
	if (!map) return;
	const sig = rings.size > 1 ? [...rings].map(([k, r]) => `${k}:${r.map(shapeHash).join(",")}`).join("|") : "";
	if (sig === mr.groupEdgeSig) return;
	mr.groupEdgeSig = sig;
	for (const l of mr.groupEdges ?? []) l.remove();
	mr.groupEdges = [];
	if (!sig) return;
	const span = mr.isImageMap && mr.imageWidth ? Math.max(mr.imageWidth, mr.imageHeight) : 360;
	const toLL = (p: P2) => mr.pointToLatLng(p);
	// Each group's outline is kept by its own lands' shapes: zooming changes few groups at a time, and
	// working one out is the slow part (about 0.4 s for 500 lands all at once).
	if (mr.groupOutlines.size > 300) mr.groupOutlines.clear();
	for (const [k, rs] of rings) {
		const gsig = `${k}:${rs.map(shapeHash).join(",")}`;
		const lines = mr.groupOutlines.get(gsig) ?? unionOutline(rs, span * 0.0015, span * 0.004);
		mr.groupOutlines.set(gsig, lines);
		if (!lines.length) continue;
		mr.groupEdges.push(L.polyline(lines.map((l) => l.map(toLL)), { pane: "uv-realm-edges", interactive: false, fill: false, className: "uv-group-edge", smoothFactor: 1.5 }).addTo(map));
	}
}

const editorSig = (mr: MapRenderer, e: Entity, n: number) => mr.areasHere(e).map((a) => `${a.n}${a.n === n ? "*" : ""}:${a.t.fromText ?? ""}-${a.t.toText ?? ""}`).join(",");

/** The map was drawn again: an open editor shows the outline and dates as they are now. */
export function refreshTerritoryEditor(mr: MapRenderer) {
	const open = mr.editing;
	if (!open || mr.mode !== "none" || !mr.root.querySelector(".uv-lw-borders")) return;
	const e = mr.plugin.index.get(open.key);
	const n = e && liveArea(mr.areasHere(e).map((a) => ({ n: a.n, shown: mr.shapeNow(a.t) })), open.n);
	// The area went: the window starts again on what's left (or goes, with the land).
	if (!e || n === undefined) mr.selectRealm(mr.selectedRealm);
	else if (n !== open.n || editorSig(mr, e, n) !== open.sig) openTerritoryEditor(mr, e, n, false);
}
