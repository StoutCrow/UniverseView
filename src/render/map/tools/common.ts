import * as L from "leaflet";
import { Notice, Platform, debounce } from "obsidian";
import { touchHelp } from "../../touchhelp";
import { thinWater } from "../../landfill";
import { formatDay, parseDate } from "../../../dates/parser";
import { toolSheet } from "../../../ui/toolsheet";
import type { Entity } from "../../../types";
import { el, icon, resourceUrl } from "../../common";
import { nearestSet, Pt, Raster, rasterize, simplifyRing, snapPoint, traceOutlines } from "../../fill";
import { edgeColor, waterLines } from "../../trace";
import { alongRing, traceMask } from "../../follow";
import { levelFor } from "../../bigimage";
import { chainOf } from "../../../index/realms";
import { nearestOnRing } from "../../../index/geometry";
import { penOf } from "../../../plugin/mapedit";
import { blurRaster } from "../../imageread";
import type { MapRenderer } from "../renderer";
import { WaterMask, SnapAt, TiledImageLayer, round, simplify, readBytes } from "../shared";

/** Runs `f` once on the next animation frame, however often it's asked to before then. */
/** `cors` asks for a readable image (needed to read pixels); drawing alone doesn't need it. */
function loadImage(url: string, cors = true): Promise<HTMLImageElement | null> {
	return new Promise((resolve) => {
		const img = new Image();
		if (cors) img.crossOrigin = "anonymous";
		img.onload = () => resolve(img);
		img.onerror = () => resolve(null);
		img.src = url;
	});
}

// ---- Tools: paint, edit, measure ------------------------------------------------------------

export function showBanner(mr: MapRenderer, text: string, buttons: { label: string; cta?: boolean; run: () => void }[] = [], extra?: (b: HTMLElement) => void) {
	mr.banner?.remove();
	// A ToolPanel surface (uv-tp), so its tiles and colours are the editors' own.
	const b = el("div", { cls: "universeview-map-banner universeview-map-toolbar-banner uv-tp" + (buttons.length ? " has-actions" : "") }, mr.root);
	// The tool's name (before the first colon or ·) leads; the how-to follows it, and in the game-style
	// dock folds behind a ? so the panel stays small over the map.
	const full = Platform.isMobile ? touchHelp(text) : text;
	const cut = full.search(/: | · /);
	const textEl = el("span", { cls: "universeview-banner-text" }, b);
	if (cut > 0 && cut < 60) {
		el("strong", { cls: "uv-banner-title", text: full.slice(0, cut) }, textEl);
		el("span", { cls: "uv-banner-help", text: full.slice(cut) }, textEl);
		const more = el("button", { cls: "uv-banner-more clickable-icon", attr: { "aria-label": "How to use this tool", "aria-expanded": "false" } }, b);
		icon(more, "help-circle");
		more.addEventListener("click", (evt) => {
			evt.stopPropagation();
			b.toggleClass("is-help-open", !b.hasClass("is-help-open"));
			more.setAttribute("aria-expanded", String(b.hasClass("is-help-open")));
		});
	} else textEl.setText(full);
	L.DomEvent.disableClickPropagation(b);
	extra?.(b);
	for (const btn of buttons) {
		const x = el("button", { cls: btn.cta ? "mod-cta" : "", text: btn.label }, b);
		x.addEventListener("click", (evt) => {
			evt.stopPropagation();
			btn.run();
		});
	}
	mr.banner = b;
}

/** Call after endMode() and after creating the tool's layers. */
/** Roughened borders go back to their editable corners while a tool is open, and wobble again after. */
export function showRough(mr: MapRenderer, on: boolean) {
	for (const a of mr.areaPolys) {
		if (a.shown.length === a.points.length) continue;
		const ll = (on ? a.shown : a.points).map((p) => mr.pointToLatLng(p));
		a.poly.setLatLngs(ll);
		a.overlay?.setLatLngs(ll);
		a.texture?.setLatLngs(ll);
	}
}

/** Other areas' outlines, as map positions, for snapping (optionally leaving one area out). */
export function snapTargets(mr: MapRenderer, except?: { key: string; n: number }): L.LatLng[][] {
	return mr.drawnAreas.filter((a) => !(except && a.key === except.key && a.n === except.n)).map((a) => a.points.map((p) => mr.pointToLatLng(p)));
}

/**
 * Pulls a position onto a nearby corner or edge of another area (within 10 screen pixels), or else,
 * on an image map with "Snap to coasts and rivers" on, onto the coast or a river in the picture
 * (within 12). Alt turns snapping off.
 */
export function snapLatLng(mr: MapRenderer, ll: L.LatLng, targets: L.LatLng[][], evt?: MouseEvent, water = true): SnapAt | null {
	const map = mr.map;
	if (!map || evt?.altKey) return null;
	const c = map.latLngToContainerPoint(ll);
	if (targets.length) {
		const shapes = targets.map((s) => s.map((q) => {
			const p = map.latLngToContainerPoint(q);
			return [p.x, p.y] as Pt;
		}));
		const s = snapPoint([c.x, c.y], shapes, 10);
		// A corner snaps exactly onto the neighbour's corner, not wherever it falls on screen.
		if (s) return { ll: s.kind === "vertex" ? targets[s.shape][Math.round(s.at)] : map.containerPointToLatLng(L.point(s.p[0], s.p[1])), kind: s.kind, shape: s.shape, at: s.at };
	}
	return water ? mr.snapWater(ll) : null;
}

/** Reads the coast and rivers from the picture in the background when snapping to them is on: the whole map once, and what's in view each time the map stops moving. */
export function prepareWater(mr: MapRenderer) {
	const key = mr.options.map;
	const map = mr.map;
	if (!mr.isImageMap || !map || mr.plugin.settings.snapWater === false) return;
	const view = debounce(() => void mr.readViewWater(), 200, true);
	map.on("moveend", view);
	mr.modeCleanup.push(() => map.off("moveend", view));
	if (mr.water?.map === key) {
		view();
		return;
	}
	if (mr.waterLoading === key) return;
	mr.waterLoading = key;
	void mr.loadRaster()
		.then((r) => {
			if (!r || mr.options.map !== key) return;
			// A moment later, so the tool's banner and first clicks aren't held up.
			window.setTimeout(() => {
				if (mr.options.map !== key) return;
				mr.seaColor = edgeColor(r.img);
				mr.water = { map: key, mask: waterLines(r.img, { sea: mr.seaColor }), w: r.img.width, h: r.img.height, scale: r.scale, ox: 0, oy: 0 };
				void mr.readViewWater();
			}, 30);
		})
		.catch((err) => console.error("UniverseView: reading coasts and rivers", err))
		.finally(() => mr.waterLoading === key && (mr.waterLoading = undefined));
}

/** The coast and rivers of what's in view, at screen detail. */
export async function readViewWater(mr: MapRenderer) {
	const key = mr.options.map;
	if (mr.plugin.settings.snapWater === false || !mr.seaColor) return;
	const r = await mr.detailRaster().catch(() => null);
	if (!r || mr.options.map !== key) return;
	mr.waterView = { map: key, mask: waterLines(r.img, { sea: mr.seaColor }), w: r.img.width, h: r.img.height, scale: r.scale, ox: r.ox, oy: r.oy };
}

/** The finest water mask covering a position: the view's, else the whole map's. */
export function waterAt(mr: MapRenderer, x: number, y: number): WaterMask | undefined {
	const v = mr.waterView;
	if (v && v.map === mr.options.map && x >= v.ox && y >= v.oy && x < v.ox + v.w * v.scale && y < v.oy + v.h * v.scale) return v;
	return mr.water?.map === mr.options.map ? mr.water : undefined;
}

/** The nearest coast or river to a position, within 12 screen pixels. */
export function snapWater(mr: MapRenderer, ll: L.LatLng): { ll: L.LatLng; kind: "water" } | null {
	const map = mr.map;
	if (!map || mr.plugin.settings.snapWater === false) return null;
	const [x, y] = mr.fromLatLng(ll);
	const wl = mr.waterAt(x, y);
	if (!wl) return null;
	// Screen pixels per mask pixel, so the reach is the same on screen at any zoom.
	const step = map.latLngToContainerPoint(mr.pointToLatLng([x + wl.scale * 100, y])).x - map.latLngToContainerPoint(ll).x;
	const perCell = Math.abs(step) / 100 || 1;
	const radius = Math.max(1, Math.min(40, Math.round(12 / perCell)));
	const i = nearestSet(wl.mask, wl.w, wl.h, Math.floor((x - wl.ox) / wl.scale), Math.floor((y - wl.oy) / wl.scale), radius);
	if (i < 0) return null;
	const px = i % wl.w;
	const py = (i - px) / wl.w;
	return { ll: mr.pointToLatLng([(px + 0.5) * wl.scale + wl.ox, (py + 0.5) * wl.scale + wl.oy]), kind: "water" };
}

/**
 * The picture as it's on screen now: what's in view, at about a picture pixel per screen pixel (never
 * finer than the picture itself), for work that needs detail, like following a coast or filling a
 * small region. `ox`/`oy` are where it starts on the map, `scale` the map units per pixel.
 */
export async function detailRaster(mr: MapRenderer): Promise<{ img: Raster; scale: number; ox: number; oy: number } | null> {
	const map = mr.map;
	if (!map || !mr.isImageMap || !mr.imageWidth) return null;
	const size = map.getSize();
	const b = map.getBounds();
	const [ax, ay] = mr.fromLatLng(b.getNorthWest());
	const [bx, by] = mr.fromLatLng(b.getSouthEast());
	const x0 = Math.max(0, Math.min(ax, bx));
	const y0 = Math.max(0, Math.min(ay, by));
	const x1 = Math.min(mr.imageWidth, Math.max(ax, bx));
	const y1 = Math.min(mr.imageHeight, Math.max(ay, by));
	if (x1 - x0 < 2 || y1 - y0 < 2 || !size.x || !size.y) return null;
	const want = Math.max((x1 - x0) / size.x, (y1 - y0) / size.y);
	let src: CanvasImageSource | null = null;
	let srcW = 0;
	let srcH = 0;
	if (mr.imageLayer instanceof TiledImageLayer) {
		const pyr = mr.imageLayer.pyramid;
		// Zoomed in past the largest copy: read the full picture itself, as sharp as it's drawn.
		if (pyr.full && want < (pyr.width / pyr.levels[0].width) * 0.95) {
			const scale = Math.max(want, pyr.width / pyr.full.width);
			const w = Math.max(1, Math.round((x1 - x0) / scale));
			const h = Math.max(1, Math.round((y1 - y0) / scale));
			const canvas = createEl("canvas");
			canvas.width = w;
			canvas.height = h;
			const ctx = canvas.getContext("2d", { willReadFrequently: true });
			if (!ctx) return null;
			const k = pyr.full.width / pyr.width;
			await pyr.full.draw(ctx, x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k, 0, 0, w, h);
			return { img: { data: ctx.getImageData(0, 0, w, h).data, width: w, height: h }, scale: (x1 - x0) / w, ox: x0, oy: y0 };
		}
		const lv = levelFor(pyr, 1 / want);
		[src, srcW, srcH] = [lv.src, lv.width, lv.height];
	} else if (mr.shownImage) {
		const path = mr.shownImage;
		let p = mr.detailImages.get(path);
		if (!p) {
			const url = resourceUrl(mr.plugin, path);
			p = url ? loadImage(url) : Promise.resolve(null);
			mr.detailImages.set(path, p);
		}
		const im = await p;
		if (im) [src, srcW, srcH] = [im, im.naturalWidth, im.naturalHeight];
	}
	if (!src || !srcW || !srcH) return null;
	const fx = srcW / mr.imageWidth;
	const fy = srcH / mr.imageHeight;
	const scale = Math.max(want, 1 / fx);
	const w = Math.max(1, Math.round((x1 - x0) / scale));
	const h = Math.max(1, Math.round((y1 - y0) / scale));
	const canvas = createEl("canvas");
	canvas.width = w;
	canvas.height = h;
	const ctx = canvas.getContext("2d", { willReadFrequently: true });
	if (!ctx) return null;
	ctx.drawImage(src, x0 * fx, y0 * fy, (x1 - x0) * fx, (y1 - y0) * fy, 0, 0, w, h);
	const data = ctx.getImageData(0, 0, w, h).data;
	return { img: { data, width: w, height: h }, scale: (x1 - x0) / w, ox: x0, oy: y0 };
}

/**
 * The way between two snapped points along what they snapped to: a neighbour's border corner for
 * corner, or the coast or river between them. Empty when there's nothing to follow (or following is off).
 */
export function followBetween(mr: MapRenderer, a: SnapAt | undefined, b: SnapAt | undefined, targets: L.LatLng[][]): L.LatLng[] {
	if (!a || !b || mr.plugin.settings.followEdges === false) return [];
	if (a.shape !== undefined && b.shape !== undefined) {
		// A corner shared by several lands lies on each of their borders, so the two points may have
		// snapped to different ones: follow the shortest border that both lie on.
		const pa = mr.fromLatLng(a.ll);
		const pb = mr.fromLatLng(b.ll);
		const eps = 1.5 * mr.unitsPerPx(a.ll);
		let best: Pt[] | null = null;
		let bestLen = Infinity;
		for (const t of targets) {
			const ring = t.map((ll) => mr.fromLatLng(ll));
			const na = nearestOnRing(pa, ring);
			const nb = nearestOnRing(pb, ring);
			if (na.d > eps || nb.d > eps) continue;
			const path = alongRing(ring, na.i + na.t, nb.i + nb.t);
			let len = 0;
			let prev = pa;
			for (const q of [...path, pb]) {
				len += Math.hypot(q[0] - prev[0], q[1] - prev[1]);
				prev = q;
			}
			if (len < bestLen) [best, bestLen] = [path, len];
		}
		if (best) return best.map((q) => mr.pointToLatLng(q));
	}
	if (a.kind === "water" && b.kind === "water") {
		const pa = mr.fromLatLng(a.ll);
		const pb = mr.fromLatLng(b.ll);
		const wl = mr.waterAt(pa[0], pa[1]);
		if (!wl || wl !== mr.waterAt(pb[0], pb[1])) return [];
		const toMask = ([x, y]: Pt): Pt => [(x - wl.ox) / wl.scale, (y - wl.oy) / wl.scale];
		const path = traceMask(wl.mask, wl.w, wl.h, toMask(pa), toMask(pb), 1);
		return path ? path.map(([x, y]) => mr.pointToLatLng([x * wl.scale + wl.ox, y * wl.scale + wl.oy])) : [];
	}
	return [];
}

/** The banner switch for snapping to coasts and rivers (image maps only). */
export function waterSwitch(mr: MapRenderer, b: HTMLElement) {
	if (!mr.isImageMap) return;
	const s = mr.plugin.settings;
	const sw = el("label", { cls: "uv-banner-switch", attr: { "aria-label": "Corners snap onto the coast and rivers in the map's picture" } }, b);
	const box = el("input", { attr: { type: "checkbox" } }, sw);
	box.checked = s.snapWater !== false;
	el("span", { cls: "uv-banner-switch-track" }, sw);
	el("span", { cls: "uv-banner-switch-text", text: "Snap to coasts and rivers" }, sw);
	box.addEventListener("change", () => {
		s.snapWater = box.checked;
		mr.saveSoon();
		if (box.checked) mr.prepareWater();
	});
}

/** A ring marker showing where a click would snap to. */
export function snapGhost(mr: MapRenderer, layer: L.LayerGroup): (at: { ll: L.LatLng; kind: string } | null) => void {
	const d = el("div", { cls: "universeview-snap-ghost" });
	const m = L.marker([0, 0], { icon: L.divIcon({ html: d, className: "universeview-vertex-wrap", iconSize: [0, 0] }), interactive: false, keyboard: false });
	return (at) => {
		if (!at) {
			m.remove();
			return;
		}
		d.className = `universeview-snap-ghost is-${at.kind}`;
		m.setLatLng(at.ll);
		if (!layer.hasLayer(m)) m.addTo(layer);
	};
}

/**
 * One finger or the mouse drawing on the map. Pointer events, since a touch screen sends no mouse
 * moves while a finger drags; a second finger leaves the map to Leaflet, to pinch and pan. `down`
 * returns false to ignore a press.
 */
export function onPointer(mr: MapRenderer, h: {
	down?: (ll: L.LatLng, pt: L.Point, evt: PointerEvent) => boolean | void;
	move?: (ll: L.LatLng, pt: L.Point, evt: PointerEvent, pressed: boolean) => void;
	up?: (ll: L.LatLng, pt: L.Point, evt: PointerEvent) => void;
	cancel?: () => void;
}) {
	const map = mr.map!;
	const box = map.getContainer();
	const fingers = new Set<number>();
	let active: number | null = null;
	const at = (evt: PointerEvent) => {
		const pt = map.mouseEventToContainerPoint(evt);
		return { pt, ll: map.containerPointToLatLng(pt) };
	};
	const onDown = (evt: PointerEvent) => {
		if (evt.button !== 0 || (evt.target as HTMLElement).closest(".leaflet-control, .universeview-map-banner, .uv-land-window")) return;
		fingers.add(evt.pointerId);
		if (fingers.size > 1) {
			// Two fingers: a pinch, not a stroke.
			if (active !== null) h.cancel?.();
			active = null;
			return;
		}
		const { pt, ll } = at(evt);
		if (h.down?.(ll, pt, evt) === false) return;
		active = evt.pointerId;
	};
	const onMove = (evt: PointerEvent) => {
		if (fingers.size > 1) return;
		const { pt, ll } = at(evt);
		h.move?.(ll, pt, evt, active === evt.pointerId);
	};
	const onUp = (evt: PointerEvent) => {
		fingers.delete(evt.pointerId);
		if (active !== evt.pointerId) return;
		active = null;
		const { pt, ll } = at(evt);
		h.up?.(ll, pt, evt);
	};
	const onCancel = (evt: PointerEvent) => {
		fingers.delete(evt.pointerId);
		if (active === evt.pointerId) h.cancel?.();
		active = null;
	};
	box.addEventListener("pointerdown", onDown);
	box.addEventListener("pointermove", onMove);
	box.win.addEventListener("pointerup", onUp);
	box.win.addEventListener("pointercancel", onCancel);
	mr.modeCleanup.push(() => {
		box.removeEventListener("pointerdown", onDown);
		box.removeEventListener("pointermove", onMove);
		box.win.removeEventListener("pointerup", onUp);
		box.win.removeEventListener("pointercancel", onCancel);
	});
}

/**
 * Drawing an outline, for New area and Expand: tap corners (each snaps onto a neighbour's border, the
 * coast or a river, and the line from the corner before follows what both snapped to), or drag round
 * freehand. `done` gets the outline and says whether that's the end of it.
 */
export function drawLasso(mr: MapRenderer, o: { color: string; layer: L.LayerGroup; targets: L.LatLng[][]; dashed?: boolean; done: (pts: L.LatLng[]) => boolean }): { finish: () => void; undo: () => void } {
	const map = mr.map!;
	const { layer, targets, color } = o;
	const shape = L.polygon([], { className: "universeview-territory is-draft" + (o.dashed ? " uv-grow-lasso" : ""), weight: 2, fillOpacity: o.dashed ? 0.12 : 0.15, interactive: false }).addTo(layer);
	const rubber = L.polyline([], { className: "universeview-draft-line", weight: 2, dashArray: "4 6", interactive: false }).addTo(layer);
	const dots = L.layerGroup().addTo(layer);
	// Each point, with how it came: tapped (and where it snapped), followed along a border, or freehand.
	const pts: { ll: L.LatLng; how: "tap" | "follow" | "free"; snap?: SnapAt }[] = [];
	// How many points each tap or stroke added, for Undo.
	const steps: number[] = [];
	const paint = () => {
		shape.setLatLngs(pts.map((p) => p.ll));
		for (const l of [shape, rubber]) (l.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", color);
		dots.clearLayers();
		pts.forEach((p, i) => {
			if (p.how !== "tap") return;
			const d = el("div", { cls: "universeview-vertex" + (i === 0 ? " is-first" : "") });
			d.style.setProperty("--terr-color", color);
			L.marker(p.ll, { icon: L.divIcon({ html: d, className: "universeview-vertex-wrap", iconSize: [0, 0] }), interactive: false }).addTo(dots);
		});
	};
	const ghost = mr.snapGhost(layer);
	const snapAt = (ll: L.LatLng, evt?: MouseEvent) => {
		const s = mr.snapLatLng(ll, targets, evt);
		ghost(s);
		return s;
	};
	const lastSnap = () => pts[pts.length - 1]?.snap;
	const tap = (s: SnapAt | null, ll: L.LatLng) => {
		const between = s ? mr.followBetween(lastSnap(), s, targets) : [];
		for (const p of between) pts.push({ ll: p, how: "follow" });
		pts.push({ ll: s?.ll ?? ll, how: "tap", snap: s ?? undefined });
		steps.push(between.length + 1);
		paint();
	};
	const finish = () => {
		if (pts.length < 3) {
			new Notice("An outline needs at least three points.");
			return;
		}
		// Closing it: the way back to the first corner follows the border or coast too.
		const closing = mr.followBetween(lastSnap(), pts[0].snap, targets).map((ll) => ({ ll, how: "follow" as const }));
		const all = [...pts, ...closing];
		// Freehand runs are thinned; tapped corners and followed borders are kept exactly.
		const out: L.LatLng[] = [];
		let run: L.LatLng[] = [];
		const flush = () => {
			if (run.length > 4) out.push(...simplify(run.map((p) => map.latLngToLayerPoint(p)), 1.5).map((p) => map.layerPointToLatLng(p)));
			else out.push(...run);
			run = [];
		};
		for (const p of all) {
			if (p.how === "free") run.push(p.ll);
			else {
				flush();
				out.push(p.ll);
			}
		}
		flush();
		if (o.done(out)) return;
	};
	const undo = () => {
		const n = steps.pop() ?? 0;
		pts.splice(pts.length - n, n);
		paint();
	};
	let down: { pt: L.Point; ll: L.LatLng; snap: SnapAt | null; free: boolean; count: number } | null = null;
	mr.onPointer({
		down: (ll, pt, evt) => {
			down = { pt, ll, snap: snapAt(ll, evt), free: false, count: 0 };
		},
		move: (ll, pt, evt, pressed) => {
			if (pressed && down) {
				if (!down.free && pt.distanceTo(down.pt) > 8) {
					// A drag: freehand from where it started (which snaps like a tap).
					down.free = true;
					ghost(null);
					const before = pts.length;
					tap(down.snap, down.ll);
					steps.pop();
					down.count = pts.length - before;
				}
				if (down.free) {
					const last = pts[pts.length - 1]?.ll;
					if (!last || map.latLngToContainerPoint(last).distanceTo(pt) > 6) {
						pts.push({ ll, how: "free" });
						down.count++;
						paint();
					}
				}
				rubber.setLatLngs([]);
				return;
			}
			const s = snapAt(ll, evt);
			rubber.setLatLngs(pts.length ? [pts[pts.length - 1].ll, s?.ll ?? ll] : []);
		},
		up: (_ll, pt) => {
			const d = down;
			down = null;
			if (!d) return;
			if (d.free) {
				steps.push(d.count);
				// Dragged all the way round: that's the outline.
				if (pts.length >= 6) finish();
				return;
			}
			// A tap near the first corner closes the outline.
			if (pts.length >= 3 && map.latLngToContainerPoint(pts[0].ll).distanceTo(pt) < 12) {
				finish();
				return;
			}
			tap(d.snap, d.ll);
		},
		cancel: () => {
			if (down?.free) steps.push(down.count);
			down = null;
		},
	});
	const onDbl = (evt: L.LeafletMouseEvent) => {
		L.DomEvent.stop(evt);
		// The double-click's own taps added the last corner twice.
		undo();
		finish();
	};
	map.on("dblclick", onDbl);
	mr.modeCleanup.push(() => map.off("dblclick", onDbl));
	return { finish, undo };
}

/** The banner switch for following borders and coasts between snapped corners. */
export function followSwitch(mr: MapRenderer, b: HTMLElement) {
	const s = mr.plugin.settings;
	const sw = el("label", { cls: "uv-banner-switch", attr: { "aria-label": "Between two corners that snapped to the same neighbour, or both to the coast, the line follows it instead of cutting straight across" } }, b);
	const box = el("input", { attr: { type: "checkbox" } }, sw);
	box.checked = s.followEdges !== false;
	el("span", { cls: "uv-banner-switch-track" }, sw);
	el("span", { cls: "uv-banner-switch-text", text: "Follow borders and coasts" }, sw);
	box.addEventListener("change", () => {
		s.followEdges = box.checked;
		mr.saveSoon();
	});
}

/** Asks when ground was held, and keeps it. */
export function askFrontDates(mr: MapRenderer, owner: Entity, points: Pt[]) {
	const cal = mr.plugin.calendars.get(owner.calendar);
	// With the clock set, the ground is held from then on, with no question: the peace (or its lane) ends it.
	const pen = penOf(mr.plugin, owner.calendar);
	if (pen) {
		void mr.plugin.saveFront(owner.key, mr.options.map, points.map(([x, y]) => [round(x, 1), round(y, 1)]), pen.text, "").then(() => new Notice(`${owner.name} holds this ground from ${pen.text}. Making peace (Paint, with a war picked) ends it.`));
		return;
	}
	const start = mr.options.at !== undefined ? formatDay(mr.options.at, cal, "year") : "";
	const ring = points.map(([x, y]): Pt => [round(x, 1), round(y, 1)]);
	toolSheet(mr.plugin, {
		title: `When did ${owner.name} hold this?`,
		icon: "calendar-range",
		intro: "The ground you drew is kept on the note as held for these dates, and shows at them on the time slider. Leave a side empty for open-ended.",
		fields: [
			{ key: "from", kind: "date", label: "From", value: start, calendar: cal.id, optional: true },
			{ key: "to", kind: "date", label: "To", value: "", calendar: cal.id, optional: true },
		],
		check: (v) => {
			const a = v.from.trim() ? parseDate(v.from, cal) : undefined;
			const b = v.to.trim() ? parseDate(v.to, cal) : undefined;
			if (a === null) return "From isn't a date yet.";
			if (b === null) return "To isn't a date yet.";
			return a && b && b.end < a.start ? "To comes before From." : undefined;
		},
		submit: "Keep this ground",
		run: (v) => void mr.plugin.saveFront(owner.key, mr.options.map, ring, v.from.trim(), v.to.trim()).then(() => new Notice(`Occupied area saved for ${owner.name}. It shows at those dates on the time slider.`)),
	});
}

/**
 * The areas a land's new ground stops at: every other land's, but not its own lieges' or its own
 * lands' (a duchy drawn whole, a barony inside a county), which overlap it by design.
 */
export function wallsFor(mr: MapRenderer, ownerKey: string, n: number): Pt[][] {
	return mr.wallAreas(ownerKey, n).map((a) => a.points);
}

export function wallAreas(mr: MapRenderer, ownerKey: string, n: number) {
	const tree = mr.realmTree;
	const above = new Set(tree ? chainOf(tree, ownerKey) : [ownerKey]);
	return mr.drawnAreas.filter((a) => {
		if (a.key === ownerKey) return a.n !== n;
		if (above.has(a.key)) return false;
		return !(tree && chainOf(tree, a.key).includes(ownerKey));
	});
}

/** Strokes trimmed to the land in the map's picture: the sea stays clear, thin rivers don't count. */
export async function onLand(mr: MapRenderer, shapes: Pt[][]): Promise<Pt[][]> {
	if (!(await mr.wetForCheck()) || !mr.wet) return shapes;
	const { mask, w, h, scale } = mr.wet;
	const painted = new Uint8Array(w * h);
	for (const poly of shapes) rasterize(painted, w, h, poly.map(([x, y]) => [x / scale, y / scale] as Pt));
	mr.openSea ??= { map: mr.options.map, thin: thinWater(mask, w, h) };
	if (mr.openSea.map !== mr.options.map) mr.openSea = { map: mr.options.map, thin: thinWater(mask, w, h) };
	const { thin } = mr.openSea;
	for (let i = 0; i < painted.length; i++) if (mask[i] && !thin[i]) painted[i] = 0;
	const rings = traceOutlines(painted, w, h, 4).map((ring) => simplifyRing(ring, 0.9).map(([x, y]) => [round(x * scale, 1), round(y * scale, 1)] as Pt)).filter((r) => r.length >= 3);
	return rings;
}

/** A banner switch for a yes-or-no setting of the brush. */
export function brushSwitch(mr: MapRenderer, b: HTMLElement, label: string, title: string, on: boolean, change: (v: boolean) => void) {
	const sw = el("label", { cls: "uv-banner-switch", attr: { "aria-label": title } }, b);
	const box = el("input", { attr: { type: "checkbox" } }, sw);
	box.checked = on;
	el("span", { cls: "uv-banner-switch-text", text: label }, sw);
	box.addEventListener("change", () => {
		change(box.checked);
		mr.saveSoon();
	});
}

/** Map units per screen pixel at a position, at the current zoom. */
export function unitsPerPx(mr: MapRenderer, ll: L.LatLng): number {
	const map = mr.map;
	if (!map) return 1;
	const c = map.latLngToContainerPoint(ll);
	const a = mr.fromLatLng(map.containerPointToLatLng(c));
	const b = mr.fromLatLng(map.containerPointToLatLng(L.point(c.x + 100, c.y)));
	return Math.hypot(b[0] - a[0], b[1] - a[1]) / 100;
}

/** The banner switch for keeping new ground off other lands. */
export function keepOffSwitch(mr: MapRenderer, b: HTMLElement) {
	const s = mr.plugin.settings;
	const sw = el("label", { cls: "uv-banner-switch", attr: { "aria-label": "New ground stops at other lands' borders instead of covering them" } }, b);
	const box = el("input", { attr: { type: "checkbox" } }, sw);
	box.checked = s.keepOffOthers !== false;
	el("span", { cls: "uv-banner-switch-track" }, sw);
	el("span", { cls: "uv-banner-switch-text", text: "Keep off other lands" }, sw);
	box.addEventListener("change", () => {
		s.keepOffOthers = box.checked;
		mr.saveSoon();
	});
}

/** Saves a grown (or trimmed) area, and any pieces that came apart from it as areas of their own. */
export async function saveGrown(mr: MapRenderer, owner: Entity, n: number, ring: Pt[], extra: Pt[][], what: string) {
	const r = (p: Pt[]) => mr.tidyRing(p.map(([x, y]) => [round(x, 1), round(y, 1)] as Pt), { key: owner.key, n });
	await mr.plugin.saveTerritory(owner.key, mr.options.map, n, r(ring), extra.map(r));
	const more = extra.length ? `, plus ${extra.length} separate piece${extra.length === 1 ? "" : "s"} as area${extra.length === 1 ? "" : "s"} of its own` : "";
	new Notice(`${what}${more}. Undo puts it back.`);
}

/**
 * The map image's pixels, downscaled to at most 1600 px across. A tiled image reuses its shared
 * copies; any other is decoded straight to that size. Reading the file keeps the canvas readable.
 */
export async function loadRaster(mr: MapRenderer): Promise<{ img: Raster; scale: number } | null> {
	const key = mr.options.map;
	if (mr.raster?.map === key) return mr.raster;
	const m = mr.plugin.index.get(key);
	// The picture on show (on a phone, its copy): a huge original read whole brings a phone down.
	const imagePath = mr.shownImage;
	const url = resourceUrl(mr.plugin, imagePath);
	if (!m || !url || !imagePath || !mr.imageWidth) return null;
	// A phone keeps the work smaller still.
	const s = Math.min(1, (Platform.isMobile ? 1200 : 1600) / Math.max(mr.imageWidth, mr.imageHeight));
	const w = Math.max(1, Math.round(mr.imageWidth * s));
	const h = Math.max(1, Math.round(mr.imageHeight * s));
	let src: CanvasImageSource | null = null;
	if (mr.imageLayer instanceof TiledImageLayer) src = levelFor(mr.imageLayer.pyramid, w / mr.imageLayer.pyramid.width).src;
	// On a phone, the picture already loaded for the map, not a second copy of its bytes.
	else if (!Platform.isMobile && typeof createImageBitmap === "function") {
		const bytes = await readBytes(mr.plugin, imagePath);
		if (bytes) src = await createImageBitmap(new Blob([bytes]), { resizeWidth: w, resizeHeight: h, resizeQuality: "high" }).catch(() => null);
	}
	if (!src) src = await loadImage(url);
	if (!src) return null;
	const canvas = createEl("canvas");
	canvas.width = w;
	canvas.height = h;
	const ctx = canvas.getContext("2d", { willReadFrequently: true });
	if (!ctx) return null;
	ctx.drawImage(src, 0, 0, w, h);
	const data = ctx.getImageData(0, 0, w, h).data;
	mr.raster = { map: key, img: { data, width: w, height: h }, scale: mr.imageWidth / w };
	return mr.raster;
}

/** Takes several of a note's areas on this map off in one change. */
/** With `outright`, the areas are deleted whatever the story clock says (they are not just ended there). */
export function deleteAreas(mr: MapRenderer, key: string, ns: number[], outright = false): Promise<void> {
	return mr.plugin.saveShapes("territory", key, mr.options.map, ns, null, [], undefined, false, outright);
}

// ---- Reading coasts, roads and rivers from the image --------------------------------------------

/** A labelled range input for the tool banners. */
export function slider(mr: MapRenderer, parent: HTMLElement, label: string, title: string, min: number, max: number, value: number, onChange: (v: number) => void) {
	const wrap = el("label", { cls: "universeview-fill-control", title }, parent);
	el("span", { text: label }, wrap);
	const range = el("input", { attr: { type: "range", min: String(min), max: String(max), step: "1" } }, wrap);
	range.value = String(value);
	const out = el("span", { cls: "universeview-fill-value", text: String(value) }, wrap);
	range.addEventListener("input", () => out.setText(range.value));
	range.addEventListener("change", () => onChange(+range.value));
	return wrap;
}

export function softRaster(mr: MapRenderer, img: Raster): Raster {
	if (mr.soft?.from !== img) mr.soft = { from: img, img: blurRaster(img, 3) };
	return mr.soft.img;
}

/** The image's pixels for a detection tool, with the usual notices when they can't be read. */
export async function rasterForTool(mr: MapRenderer, what: string): Promise<{ img: Raster; scale: number } | null> {
	if (!mr.map || !mr.isImageMap) {
		new Notice(`${what} reads the map image, so it works on image maps.`);
		return null;
	}
	try {
		const r = await mr.loadRaster();
		if (r) return r;
	} catch (err) {
		console.error("UniverseView:", err);
	}
	new Notice("Couldn't read this map image's pixels.");
	return null;
}
