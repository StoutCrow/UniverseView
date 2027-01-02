import { drawWeather } from "./weather";
import { ringOnce } from "../anim";
import { TIMED, mark, span, spanAsync } from "../../timing";
import * as L from "leaflet";
import { Notice, Platform, debounce } from "obsidian";
import { phoneCopy } from "../phonecopy";
import type UniverseViewPlugin from "../../main";
import type { Entity, PinSize, Territory } from "../../types";
import { PinColorBy, parseMapCategories } from "../../settings";
import { motionMs } from "../../appearance";
import { el, emptyState, uvMenu } from "../common";
import { Pt, Raster } from "../fill";
import { hexCells } from "../hex";
import { type RouteLine, type XY } from "../travel";
import { type Tiers } from "../tiers";
import { type RealmTree } from "../../index/realms";
import { type P2 } from "../../index/geometry";
import { type BorderArea, type BorderIssue } from "../../index/bordercheck";
import { type RealmShape } from "../strategy";
import { type PaletteHow } from "../landpalette";
import { moveMapSheet } from "../../ui/territoryactions";
import type { MapNote } from "../../settings";
import { placesInside } from "../../index/placepath";
import { areaAt } from "../../index/outlines";
import { MAPMAKING_MODULE, type CoverArea, type MapLabel, type MapMarker } from "../../index/mapmaking";
import { type DrawnLabel } from "../mapmaking";
import { WORLD_MAP, MapOptions, Pin, Group, MapMode, Mode, GrowPlan, DrawnArea, WaterMask, SnapAt, round } from "./shared";
import * as Image from "./image";
import * as Pins from "./pins";
import { holdCutting } from "../bigimage";
import * as Labels from "./labels";
import * as Legend from "./legend";
import * as Ranking from "./ranking";
import * as Territories from "./territories";
import type { KeyedArea } from "./territories";
import type { Topology } from "../../index/arcs";
import type { RelLine } from "../../index/dipmap";
import type { rankRealms } from "../../index/realmstats";
import * as Occupation from "./occupation";
import * as ToolsRead from "./tools/read";
import * as ToolsPaint from "./tools/paint";
import * as Flags from "./flags";
import * as Routes from "./routes";
import * as Heat from "./heat";
import * as ToolsCommon from "./tools/common";
import * as ToolsShape from "./tools/shape";
import * as ToolsDraw from "./tools/draw";
import * as ToolsTravel from "./tools/travel";
import * as Movements from "./movements";
import * as People from "./people";
import * as Wars from "./wars";
import * as Notes from "./notes";
import * as Mapmaking from "./mapmaking";

/**
 * Places on a real-world tile map or on a custom image map (fantasy worlds, floor plans),
 * with painted territories, their events, a time filter, journeys and measuring.
 */
export class MapRenderer {
	/** @internal */ root: HTMLElement;
	/** @internal */ mapEl: HTMLElement;
	/** @internal */ map?: L.Map;
	/** @internal */ layers?: L.LayerGroup;
	/** @internal */ territoryLayer?: L.LayerGroup;
	/** @internal */ routeLayer?: L.LayerGroup;
	/** @internal */ heatLayer?: L.LayerGroup;
	/** @internal */ moveLayer?: L.LayerGroup;
	/** @internal */ peopleLayer?: L.LayerGroup;
	/** @internal */ noteLayer?: L.LayerGroup;
	/** @internal */ coverLayer?: L.LayerGroup;
	/** @internal */ letterLayer?: L.LayerGroup;
	/** @internal */ markerLayer?: L.LayerGroup;
	/** @internal */ drawnLabels: DrawnLabel[] = [];
	/** What map making last drew from, so a redraw (each step of the time slider) leaves it alone. */
	/** @internal */ makingSig = "";
	/** @internal */ warLayer?: L.LayerGroup;
	/** @internal */ strategyLayer?: L.LayerGroup;
	/** @internal */ clusterLayer?: L.LayerGroup;
	/** @internal */ toolLayer?: L.LayerGroup;
	/** @internal */ legend?: L.Control;
	/** @internal */ imageHeight = 0;
	/** @internal */ imageWidth = 0;
	/** The image on show (maps can have one per era) and its layer, to swap when the date changes. */
	/** @internal */ currentImage?: string;
	/** The file actually drawn: the picture itself, or on a phone its smaller copy. Tools read this one, never a huge original. */
	/** @internal */ shownImage?: string;
	/** @internal */ imageLayer?: L.Layer;
	private currentBase = "";
	/** Set when the view closes: late redraws (a timer, an edit to a note) then do nothing. */
	private destroyed = false;
	private longPressTimer = 0;
	private longPressFiredAt = 0;
	private longPressCleanup?: () => void;
	private resizeObs: ResizeObserver;
	/** @internal */ pins: Pin[] = [];
	/** The pins' markers kept between draws, by place, with the date-dependent state each was made for. */
	/** @internal */ pinCache?: { layer: L.LayerGroup; sig: string; items: Map<string, { state: string; marker: L.Marker }> };
	/** The journey's line and numbered marks, redrawn with each draw. */
	/** @internal */ traceGroup?: L.LayerGroup;
	private hasFitted = false;
	/** @internal */ token = 0;
	private sizedFit = false;
	/** @internal */ mode: Mode = "none";
	/** @internal */ banner?: HTMLElement;
	/** @internal */ modeCleanup: (() => void)[] = [];
	/** @internal */ declutterFrame = 0;
	/** @internal */ drawnAreas: DrawnArea[] = [];
	/** The map image's pixels (downscaled), read once per map for filling. */
	/** @internal */ raster?: { map: string; img: Raster; scale: number };
	/** Tool choices (sliders, switches) saved once they settle, not on every step of a slider: fewer writes for Sync to carry. */
	/** @internal */ saveSoon = debounce(() => void this.plugin.saveSettings(), 600, true);
	// The Fill tool's choices, kept in the settings (Settings → Map tools) so they're remembered.
	/** @internal */ get fillTolerance() {
		return this.plugin.settings.fillTolerance ?? 14;
	}
	/** @internal */ set fillTolerance(v: number) {
		this.plugin.settings.fillTolerance = v;
		this.saveSoon();
	}
	/** @internal */ get fillGaps() {
		return this.plugin.settings.fillGaps ?? 2;
	}
	/** @internal */ set fillGaps(v: number) {
		this.plugin.settings.fillGaps = v;
		this.saveSoon();
	}
	/** Fill by the picture's colour, or paint-bucket by ground (all the land, or all the water, joined to the click). */
	/** @internal */ get fillBy(): "colour" | "ground" {
		return this.plugin.settings.fillBy ?? "ground";
	}
	/** @internal */ set fillBy(v: "colour" | "ground") {
		this.plugin.settings.fillBy = v;
		this.saveSoon();
	}
	/** @internal */ get fillCrossRivers() {
		return !!this.plugin.settings.fillCrossRivers;
	}
	/** @internal */ set fillCrossRivers(v: boolean) {
		this.plugin.settings.fillCrossRivers = v;
		this.saveSoon();
	}
	/** Set by the view: called with a position when the user clicks the map in placing mode. */
	onPlaceClick?: (pos: [number, number]) => void;
	/** Set by the view: options it should remember (legend toggles, viewport). */
	onOptionsChange?: () => void;
	/** Set by the view: a tool started or ended, so its button can show it's on. */
	onModeChange?: (mode: MapMode) => void;
	/** The mode rail, on a map view that has one. */
	modes?: { mode: string; gather: (key: string) => void; picked: (key: string, n: number) => void; paintFor: (key: string) => void; reshape: (key: string, n: number) => void; shape: (key: string, n: number) => void; selected: (key: string | undefined) => void; closeMany: () => void; dateField: (parent: HTMLElement) => HTMLElement; show: (id: "select") => void };
	/** The open territory editor's land and area, and how to drop its keys. */
	/** @internal */ editing?: { key: string; n: number; sig: string };
	/** The map has just been drawn again. */
	onDrawn?: () => void;
	/** Set by the view: the user panned or zoomed (for keeping two maps side by side in step). */
	onMoved?: (center: L.LatLng, zoom: number) => void;
	private syncing = false;

	/** Moves to another map's view without reporting it back (no ping-pong between two maps). */
	syncTo(center: L.LatLng, zoom: number) {
		if (!this.map) return;
		this.syncing = true;
		this.map.setView(center, zoom, { animate: false });
		window.setTimeout(() => (this.syncing = false), 50);
	}

	get mapKey(): string {
		return this.options.map;
	}

	/** Where a place is on this map, if it is. */
	latLngOf(key: string): L.LatLng | undefined {
		const e = this.plugin.index.get(key);
		const ll = e && this.toLatLng(e);
		return ll ? L.latLng(ll) : undefined;
	}

	constructor(
		container: HTMLElement,
		/** @internal */ public plugin: UniverseViewPlugin,
		public options: MapOptions,
		/** @internal */ public embedded = false,
	) {
		this.root = el("div", { cls: "universeview-map" + (embedded ? " is-embedded" : "") }, container);
		this.mapEl = el("div", { cls: "universeview-map-canvas" }, this.root);
		this.resizeObs = new ResizeObserver(() => {
			// A narrow map (a docked inspector beside it, say): the corners close up (styles-maptools.css).
			this.root.toggleClass("is-narrow", this.root.clientWidth > 0 && this.root.clientWidth < 900);
			if (!this.map) return;
			this.map.invalidateSize();
			// Code blocks render before they're on the page; fit once the map has a real size.
			if (!this.sizedFit && this.root.clientWidth > 0) {
				this.sizedFit = true;
				if (!this.options.focus && !this.savedView()) this.fit(false);
			}
			this.scheduleDeclutter();
		});
		this.resizeObs.observe(this.root);
		void this.refresh();
		// If no map has appeared after a while (a phone that can't show it, say), say why on screen:
		// there's no developer console to look in on a phone.
		if (!this.embedded) this.watchdog = window.setTimeout(() => this.checkAppeared(), 7000);
	}

	/** How far building the map got, for the report shown when it doesn't appear. */
	/** @internal */ stage = "starting";
	private lastError?: string;
	private watchdog = 0;
	private watchdogWaits = 0;

	private showError(err: unknown) {
		console.error("UniverseView map:", err);
		this.lastError = String((err as Error)?.stack ?? (err as Error)?.message ?? err).slice(0, 600);
		this.root.querySelector(".universeview-empty")?.remove();
		emptyState(this.root, "alert-triangle", "The map couldn't load", String((err as Error)?.message ?? err));
		this.showReport("The map couldn't load");
	}

	/** Shows the report when there's still no map to see (no map made, or one with no size). */
	private checkAppeared() {
		if (!this.root.isConnected) return;
		// A very large picture can take a while to prepare: that isn't a failure yet.
		if (!this.map && /^(measuring|preparing)/.test(this.stage) && this.watchdogWaits++ < 4) {
			this.watchdog = window.setTimeout(() => this.checkAppeared(), 7000);
			return;
		}
		const box = this.mapEl.getBoundingClientRect();
		const ok = !!this.map && box.width > 20 && box.height > 20;
		if (!ok && !this.root.querySelector(".universeview-empty")) this.showReport("The map hasn't appeared");
	}

	/** What to tell whoever's helping: version, device, sizes, how far the map got, and any error. */
	private report(): string {
		const m = this.plugin.index.get(this.options.map);
		const img = this.imageFor(m);
		const rect = (e: Element | null) => {
			const r = e?.getBoundingClientRect();
			return r ? `${Math.round(r.width)}×${Math.round(r.height)}` : "none";
		};
		return [
			`UniverseView ${this.plugin.manifest.version}`,
			`Device: ${Platform.isMobile ? "mobile" : "desktop"}${Platform.isIosApp ? " (iOS app)" : Platform.isAndroidApp ? " (Android app)" : Platform.isMacOS ? " (macOS)" : Platform.isWin ? " (Windows)" : Platform.isLinux ? " (Linux)" : ""}`,
			`Window ${innerWidth}×${innerHeight} · view ${rect(this.root.parentElement)} · map area ${rect(this.root)} · canvas ${rect(this.mapEl)}`,
			`Map: ${this.options.map} · picture ${img ?? "none"} · recorded size ${JSON.stringify(m?.props["image-size"] ?? null)}`,
			`Phone copy: ${img ? (phoneCopy(this.plugin, img)?.path ?? "none") : "-"}`,
			`Reached: ${this.stage} · Leaflet map ${this.map ? "made" : "not made"}${this.map ? ` · zoom ${this.map.getZoom()}` : ""}`,
			`Error: ${this.lastError ?? "none"}`,
		].join("\n");
	}

	private showReport(title: string) {
		this.root.querySelector(".uv-map-report")?.remove();
		const text = this.report();
		const box = el("div", { cls: "uv-map-report" }, this.root);
		el("div", { cls: "uv-map-report-title", text: title }, box);
		el("pre", { text }, box);
		const row = el("div", { cls: "uv-map-report-actions" }, box);
		const copy = el("button", { cls: "mod-cta", text: "Copy these details" }, row);
		copy.addEventListener("click", () => {
			void navigator.clipboard?.writeText(text).then(() => new Notice("Copied: paste it to whoever's helping."));
		});
		const again = el("button", { text: "Try again" }, row);
		again.addEventListener("click", () => {
			box.remove();
			this.currentBase = "";
			this.map?.invalidateSize();
			void this.refresh();
			window.clearTimeout(this.watchdog);
			this.watchdog = window.setTimeout(() => this.checkAppeared(), 7000);
		});
	}

	destroy() {
		// A build still waiting on its picture stops when it next checks the token, so it can't make a map in a closed view.
		this.token++;
		this.destroyed = true;
		this.clearLongPress();
		this.longPressCleanup?.();
		this.longPressCleanup = undefined;
		window.clearTimeout(this.watchdog);
		window.clearTimeout(this.rankingTimer);
		this.endMode();
		this.resizeObs.disconnect();
		this.rankingObs?.disconnect();
		window.cancelAnimationFrame(this.declutterFrame);
		this.map?.remove();
		this.root.remove();
	}

	private clearLongPress() {
		if (this.longPressTimer) {
			window.clearTimeout(this.longPressTimer);
			this.longPressTimer = 0;
		}
	}

	private setupLongPress(map: L.Map) {
		this.longPressCleanup?.();
		let startX = 0;
		let startY = 0;
		const onStart = (evt: TouchEvent) => {
			this.clearLongPress();
			if (this.destroyed || this.mode !== "none" || evt.touches.length !== 1) return;
			const target = evt.target as HTMLElement | null;
			if (target?.closest?.(".leaflet-control, .leaflet-popup, .uv-rail, .uv-modepanel, .uv-land-window, .uv-many, .uv-strip, .uv-issues, .uv-modebar, .uv-check-panel, .uv-picture-note, .uv-map-report, .universeview-map-banner, .universeview-map-crumbs")) return;
			const touch = evt.touches[0];
			startX = touch.clientX;
			startY = touch.clientY;
			this.longPressTimer = window.setTimeout(() => {
				this.longPressTimer = 0;
				if (this.destroyed || !this.map || this.mode !== "none") return;
				this.longPressFiredAt = Date.now();
				const rect = map.getContainer().getBoundingClientRect();
				const latlng = map.containerPointToLatLng(L.point(startX - rect.left, startY - rect.top));
				this.mapMenu({ latlng }, { x: startX, y: startY });
			}, 500);
		};
		const onMove = (evt: TouchEvent) => {
			if (!this.longPressTimer) return;
			if (evt.touches.length !== 1) {
				this.clearLongPress();
				return;
			}
			const touch = evt.touches[0];
			if (Math.hypot(touch.clientX - startX, touch.clientY - startY) > 8) this.clearLongPress();
		};
		const onEnd = () => this.clearLongPress();
		const targetEl = this.mapEl;
		targetEl.addEventListener("touchstart", onStart, { passive: true });
		targetEl.addEventListener("touchmove", onMove, { passive: true });
		targetEl.addEventListener("touchend", onEnd, { passive: true });
		targetEl.addEventListener("touchcancel", onEnd, { passive: true });
		this.longPressCleanup = () => {
			targetEl.removeEventListener("touchstart", onStart);
			targetEl.removeEventListener("touchmove", onMove);
			targetEl.removeEventListener("touchend", onEnd);
			targetEl.removeEventListener("touchcancel", onEnd);
		};
	}

	get imageHeightPx(): number {
		return this.imageHeight;
	}

	get isImageMap(): boolean {
		return this.options.map !== WORLD_MAP;
	}

	get currentMode(): MapMode {
		return this.mode;
	}

	setPlacing(on: boolean) {
		this.root.toggleClass("is-placing", on);
	}

	/** @internal */ get colorBy(): PinColorBy {
		return this.options.colorBy ?? this.plugin.settings.pinColorBy;
	}

	private savedView(): [number, number, number] | undefined {
		return this.embedded ? undefined : this.options.views?.[this.options.map];
	}

	/** The toolbar's zoom buttons: one notch in or out. */
	zoomStep(dir: 1 | -1) {
		if (dir > 0) this.map?.zoomIn();
		else this.map?.zoomOut();
	}

	fit(animate = true) {
		if (!this.map) return;
		const pts = this.pins.map((p) => L.latLng(p.latlng));
		this.territoryLayer?.eachLayer((l) => {
			if (l instanceof L.Polygon) pts.push(...(l.getLatLngs()[0] as L.LatLng[]));
		});
		const opts = { animate: animate && motionMs(this.plugin.settings, 1) > 0, duration: motionMs(this.plugin.settings, 450) / 1000 };
		if (pts.length > 1) this.map.flyToBounds(L.latLngBounds(pts).pad(0.15), { ...opts, maxZoom: this.isImageMap ? 1 : 10 });
		else if (pts.length === 1) this.map.setView(pts[0], this.isImageMap ? 0 : 8, opts);
		else if (this.isImageMap) this.map.fitBounds([[0, 0], [this.imageHeight, this.imageWidth]]);
		else this.map.setView(this.plugin.settings.defaultCenter, this.plugin.settings.defaultZoom);
	}

	/** Never rejects: failures are shown inside the map area instead of disappearing silently. */
	async refresh() {
		if (this.destroyed) return;
		if (TIMED) mark("map.refresh");
		try {
			await this.render();
			Territories.refreshTerritoryEditor(this);
			this.onDrawn?.();
		} catch (err) {
			this.showError(err);
		}
	}

	private async render() {
		const token = ++this.token;
		const base = this.options.map;
		this.root.querySelector(".universeview-empty")?.remove();
		if (base !== this.currentBase || !this.map) {
			this.endMode();
			const ok = TIMED ? await spanAsync("map.open.base", () => this.createBase(base, token)) : await this.createBase(base, token);
			if (token !== this.token) return;
			if (!ok) return;
			this.currentBase = base;
			this.hasFitted = false;
			const saved = this.savedView();
			if (saved) {
				this.map!.setView([saved[0], saved[1]], saved[2], { animate: false });
				this.hasFitted = true;
			}
		}
		// The time slider moved into another era of the map: show that era's image.
		if (this.isImageMap && this.map) {
			const want = this.imageFor(this.plugin.index.get(base));
			if (want && want !== this.currentImage) await (TIMED ? spanAsync("map.open.image", () => this.swapImage(want, token)) : this.swapImage(want, token));
			if (token !== this.token) return;
		}
		this.draw();
		this.stage = "drawn";
		this.root.querySelector(".uv-map-report")?.remove();
		if (this.options.focus) {
			this.focusOn(this.options.focus);
			this.options.focus = undefined;
		} else if (!this.hasFitted) {
			this.fit(false);
			this.hasFitted = true;
		}
	}

	/** @internal */ draw() {
		if (this.destroyed) return;
		if (TIMED) span("map.draw", () => this.drawLayers());
		else this.drawLayers();
	}

	private drawLayers() {
		// Freshly drawn lands and names take their tier and crowding state at once: the fades are for
		// zooming, and on a redraw (each step of the time slider) every land would visibly morph into
		// its state. On for two frames, past the name sorting that runs on the next one.
		this.root.addClass("uv-settling");
		window.cancelAnimationFrame(this.settleFrame);
		this.settleFrame = window.requestAnimationFrame(() => {
			this.settleFrame = window.requestAnimationFrame(() => this.root.removeClass("uv-settling"));
		});
		const layers: [string, () => void][] = [
			["territories", () => this.drawTerritories()],
			["occupation", () => this.drawOccupation()],
			["hex", () => this.drawHex()],
			["routes", () => this.drawRoutes()],
			["movements", () => this.drawMovements()],
			["wars", () => this.drawWars()],
			["people", () => this.drawPeople()],
			["pins", () => this.drawPins()],
			["weather", () => drawWeather(this)],
			["heat", () => this.drawHeat()],
			["notes", () => this.drawNotes()],
			["mapMaking", () => this.drawMapMaking()],
			["legend", () => this.drawLegend()],
			["ranking", () => this.drawRanking()],
			["clusters", () => this.applyClusters()],
			["scheduleDeclutter", () => this.scheduleDeclutter()],
		];
		for (const [name, run] of layers) {
			if (TIMED) span(`map.draw.${name}`, run);
			else run();
		}
		// An open border check follows the map as it changes (an edit, the time slider).
		if (this.checkPanel) void this.checkBorders();
	}

	/** The hex grid's layer and what it was drawn from: redrawn only when that changes. */
	private hexDrawn?: { key: string; map: L.Map; layer: L.Layer };

	/** The map note's `hex:` (how wide one hex is, in the map's units) in pixels; picture maps only. */
	/** @internal */ hexWidth(): number | undefined {
		if (!this.isImageMap) return undefined;
		const size = Number(this.plugin.index.get(this.options.map)?.props.hex);
		return size > 0 ? size / (this.mapScale()?.perPx ?? 1) : undefined;
	}

	private drawHex() {
		const w = this.hexWidth();
		const key = w ? `${this.options.map} ${w} ${this.imageWidth} ${this.imageHeight}` : "";
		if (this.hexDrawn && (this.hexDrawn.key !== key || this.hexDrawn.map !== this.map)) {
			this.hexDrawn.layer.remove();
			this.hexDrawn = undefined;
		}
		if (!w || !this.map || this.hexDrawn) return;
		const cells = hexCells(this.imageWidth, this.imageHeight, w);
		// One path for the whole grid: thousands of shapes of their own would slow every pan.
		const layer = L.polygon(cells.map((c) => [c.map((p) => this.pointToLatLng(p))]), { className: "uv-hex-grid", fill: false, weight: 1, interactive: false }).addTo(this.map);
		this.hexDrawn = { key, map: this.map, layer };
	}

	/** Fog of war: whether the person the map is seen by knows about this note (always, when it's seen by no one). */
	/** @internal */ seen(key: string): boolean {
		const pov = this.plugin.povOf(this.options.pov);
		return !pov || this.plugin.knownTo(pov, this.options.at).has(key);
	}

	/** Whether a dated shape (a border that changed, a road built later) applies at the time slider's date. */
	/** @internal */ shapeNow(t: Territory): boolean {
		return areaAt(t, this.options.at);
	}

	/** @internal */ imageFor(m: Entity | undefined): string | undefined {
		return Image.imageFor(this, m);
	}

	/** @internal */ checkImageSize(m: Entity, size: [number, number]) {
		return Image.checkImageSize(this, m, size);
	}
	/** @internal */ askedSize = new Set<string>();

	private swapImage(path: string, token: number) {
		return Image.swapImage(this, path, token);
	}

	private createBase(base: string, token: number): Promise<boolean> {
		return Image.createBase(this, base, token);
	}

	/** @internal */ recordedSize(m: Entity, imagePath: string | undefined): [number, number] | undefined {
		return Image.recordedSize(this, m, imagePath);
	}

	/** @internal */ pictureLayer(path: string, url: string, size: [number, number], w: number, h: number, cls = "universeview-map-image"): Promise<{ layer?: L.Layer; tiled: boolean; note?: string; shown?: string }> {
		return Image.pictureLayer(this, path, url, size, w, h, cls);
	}

	/** @internal */ showPictureNote(note: string | undefined) {
		return Image.showPictureNote(this, note);
	}

	/** @internal */ setup(map: L.Map) {
		this.map = map;
		// Dragging the map sideways on a phone mustn't also swipe Obsidian back or forward a page. Only the
		// touch's start is kept from Obsidian: Leaflet follows the finger with touchmove on the document,
		// so stopping touchmove here would stop the map from panning, zooming or long-pressing at all.
		if (!this.embedded) this.mapEl.addEventListener("touchstart", (evt) => evt.stopPropagation(), { passive: true });
		// Panes of their own, stacked in styles-map.css: the heat map above the areas (Leaflet's overlay pane
		// is 400), then realm borders and territory names under the pins (600), and realm names above the pins
		// with pointer-events disabled so pins underneath stay clickable.
		for (const pane of ["universeview-territory-labels", "universeview-heat", "uv-realm-edges", "uv-realm-names", "uv-lettering"]) map.createPane(pane);
		this.coverLayer = L.layerGroup().addTo(map);
		this.makingSig = "";
		this.groupEdgeSig = "";
		this.groupEdges = [];
		this.relEdges = [];
		this.relSig = "";
		this.frontTopo = undefined;
		this.flagLayer = undefined;
		this.flagSig = "";
		this.groupOutlines.clear();
		this.heatLayer = L.layerGroup().addTo(map);
		this.territoryLayer = L.layerGroup().addTo(map);
		this.strategyLayer = L.layerGroup().addTo(map);
		this.routeLayer = L.layerGroup().addTo(map);
		this.moveLayer = L.layerGroup().addTo(map);
		this.warLayer = L.layerGroup().addTo(map);
		this.peopleLayer = L.layerGroup().addTo(map);
		this.layers = L.layerGroup().addTo(map);
		this.clusterLayer = L.layerGroup().addTo(map);
		this.noteLayer = L.layerGroup().addTo(map);
		this.letterLayer = L.layerGroup().addTo(map);
		this.markerLayer = L.layerGroup().addTo(map);
		this.toolLayer = L.layerGroup().addTo(map);
		const zoomClass = () => {
			const z = map.getZoom();
			const low = this.isImageMap ? z < -1.5 : z < 5;
			this.root.toggleClass("is-zoomed-out", low);
			this.sizeLabels();
			this.applyLayers();
			this.applyClusters();
			this.applyTiers();
			this.sizeTerritoryLabels();
			this.scheduleDeclutter();
		};
		map.on("zoomend", zoomClass);
		map.on("movestart zoomstart", () => holdCutting(30_000));
		map.on("moveend zoomend", () => holdCutting(1500));
		// Painting and drawing hold it too: cutting a piece mid-stroke made the stroke catch.
		map.getContainer().addEventListener("pointerdown", () => holdCutting(30_000), true);
		map.getContainer().addEventListener("pointerup", () => holdCutting(1500), true);
		// While the map moves, its SVG filters (grain, edge shadows, glows) are dropped: each one is
		// painted again every frame of a pan or zoom, which is most of the lag on a big map.
		map.on("movestart zoomstart", () => this.root.addClass("uv-moving"));
		map.on("moveend zoomend", () => this.root.removeClass("uv-moving"));
		map.on("moveend", () => {
			// Names only need sorting out again after a pan when ones that were off screen came into view
			// (zooming sorts them out on its own); once the map settles is enough.
			this.scheduleDeclutter();
			this.drawCrumbs();
			if (!this.syncing) this.onMoved?.(map.getCenter(), map.getZoom());
			if (this.embedded) return;
			const c = map.getCenter();
			this.options.views = { ...(this.options.views ?? {}), [this.options.map]: [round(c.lat, 5), round(c.lng, 5), map.getZoom()] };
			this.onOptionsChange?.();
		});
		zoomClass();
		if (this.embedded) {
			// Like other embeds, require a modifier for wheel zoom so the note still scrolls.
			this.mapEl.addEventListener(
				"wheel",
				(evt) => {
					if (!(evt.ctrlKey || evt.metaKey)) return;
					evt.preventDefault();
					map.setZoom(map.getZoom() + (evt.deltaY < 0 ? 0.5 : -0.5));
				},
				{ passive: false },
			);
		}
		map.on("click", (evt: L.LeafletMouseEvent) => {
			if (this.mode !== "none") return;
			if (!this.root.hasClass("is-placing") || !this.onPlaceClick) return;
			this.onPlaceClick(this.fromLatLng(evt.latlng));
		});
		map.on("contextmenu", (evt: L.LeafletMouseEvent) => {
			if (this.mode !== "none") return;
			// Guard against duplicate native contextmenu fired right after our touch long-press.
			if (Date.now() - this.longPressFiredAt < 800) {
				evt.originalEvent?.preventDefault?.();
				return;
			}
			this.mapMenu(evt);
		});
		this.setupLongPress(map);
	}

	// ---- Coordinates ------------------------------------------------------------------------------

	/** World maps store [lat, lng]; image maps store [x, y] in image pixels from the top-left. */
	/** @internal */ toLatLng(e: Entity): L.LatLngExpression | null {
		// A place that moves is where its latest move says at the shown date.
		const at = this.options.at;
		const moved = at !== undefined && e.moves ? [...e.moves].reverse().find((m) => m.from <= at)?.pos : undefined;
		if (this.isImageMap) {
			const pos = moved ?? e.position;
			if (!pos || e.map?.key !== this.options.map) return null;
			const y = e.positionFromBottom ? pos[1] : this.imageHeight - pos[1];
			return [y, pos[0]];
		}
		const coords = moved ?? e.coords;
		if (!coords || e.map) return null;
		return coords;
	}

	/** @internal */ fromLatLng(ll: L.LatLng): [number, number] {
		if (this.isImageMap) return [Math.round(ll.lng), Math.round(this.imageHeight - ll.lat)];
		const w = ll.wrap();
		return [round(w.lat, 5), round(w.lng, 5)];
	}

	/** @internal */ pointToLatLng([a, b]: [number, number]): L.LatLng {
		return this.isImageMap ? L.latLng(this.imageHeight - b, a) : L.latLng(a, b);
	}

	// ---- Pins -------------------------------------------------------------------------------------

	/** The place the map is narrowed to and everything inside it, or undefined when it shows everywhere. */
	/** @internal */ withinSet(): Set<string> | undefined {
		const key = this.options.within;
		return key ? new Set([key, ...placesInside(this.plugin.index.subPlacesOf, key)]) : undefined;
	}

	/** The rows of a base and the places their events happened at, or undefined when the map shows everything. */
	/** @internal */ baseSet(): Set<string> | undefined {
		const only = this.options.only;
		if (!only) return undefined;
		const out = new Set(only);
		for (const k of only) for (const p of this.plugin.index.get(k)?.places ?? []) out.add(p.key);
		return out;
	}

	/** @internal */ eventsByPlace(): Map<string, Entity[]> {
		return Pins.eventsByPlace(this);
	}

	/** @internal */ categories = parseMapCategories("");

	/** @internal */ groupOf(place: Entity): Group {
		return Pins.groupOf(this, place);
	}

	/** The places pinned by the last draw, for telling which are new. */
	shownPins?: { map: string; keys: Set<string> };

	private drawPins() {
		return Pins.drawPins(this);
	}

	/** @internal */ scaleOf(place: Entity): { size?: PinSize; layer: number; explicitLayer: boolean } {
		return Pins.scaleOf(this, place);
	}

	/** @internal */ layerZoom(layer: number): number {
		return Pins.layerZoom(this, layer);
	}

	/** @internal */ applyLayers() {
		return Pins.applyLayers(this);
	}

	/** @internal */ makeMarker(place: Entity, ll: L.LatLngExpression, events: Entity[], group: Group, i: number, pinSize?: PinSize): L.Marker {
		return Pins.makeMarker(this, place, ll, events, group, i, pinSize);
	}

	landUnder(pos: [number, number], skip?: string): Entity | undefined {
		return Pins.landUnder(this, pos, skip);
	}

	/** @internal */ offerLand(place: Entity, pos: [number, number]) {
		return Pins.offerLand(this, place, pos);
	}

	/** @internal */ setLocatedIn(rows: [Entity, Entity][], label: string) {
		return Pins.setLocatedIn(this, rows, label);
	}

	placePinsInLands() {
		return Pins.placePinsInLands(this);
	}

	/** @internal */ popup(place: Entity, events: Entity[]): HTMLElement {
		return Pins.popup(this, place, events);
	}

	/** Hides labels that would collide with a more important one. */
	private settleFrame = 0;

	private scheduleDeclutter() {
		return Labels.scheduleDeclutter(this);
	}

	/** @internal */ declutter() {
		return Labels.declutter(this);
	}

	private drawLegend() {
		return Legend.drawLegend(this);
	}

	/** Folded to its head until wanted, so the map stays clear (bottom left, beside the ranking). */
	/** @internal */ legendCollapsed = true;

	// ---- Realm ranking: the realms on this map ranked by land, population, places or people ----------

	/** @internal */ ranking?: L.Control;
	/** @internal */ rankingSig = "";
	/** The ranking's figures, by map, measure, stretch of time and index version. */
	/** @internal */ rankCache = new Map<string, ReturnType<typeof rankRealms>>();
	/** @internal */ rankingTimer = 0;
	/** @internal */ rankingCollapsed = true;
	/** The panel's parts, kept while the map lives, so a new date moves its rows rather than redrawing them. */
	/** @internal */ rankingParts?: { box: HTMLElement; list: HTMLElement; measures: HTMLElement; rows: Map<string, { row: HTMLElement; place: HTMLElement; name: HTMLElement; value: HTMLElement; fill: HTMLElement; spark: HTMLElement }> };
	/** Each listed realm's share over the world's history, for the little line in its row: worked out once per map, measure and drawing. */
	/** @internal */ rankingHistory?: { sig: string; days: number[]; shares: Map<string, number[]> };
	/** @internal */ rankingHistoryTimer = 0;

	/** @internal */ drawRanking() {
		return Ranking.drawRanking(this);
	}

	/** @internal */ buildRanking() {
		return Ranking.buildRanking(this);
	}
	/** @internal */ rankingObs?: ResizeObserver;
	/** @internal */ ledgerWatched?: HTMLElement;

	/** @internal */ rankingRow(e: Entity) {
		return Ranking.rankingRow(this, e);
	}

	/** @internal */ drawRankingHistory(rankAt: (at: number | undefined) => { key: string; share: number }[]) {
		return Ranking.drawRankingHistory(this, rankAt);
	}
	/** Where the culture or faith key goes in the legend: refilled as the zoom changes which realms show. */
	/** @internal */ keyHost?: HTMLElement;

	/** The map-mode group (a culture, faith or house key, "" for none) isolated by a click on the key; the other lands fade. */
	/** @internal */ isolated?: string;
	/** @internal */ keySection(parent: HTMLElement, title: string, rows: { id?: string; label: string; color: string; count: number; cover?: string }[]) {
		return Legend.keySection(this, parent, title, rows);
	}

	/** @internal */ fillPaintKey() {
		return Legend.fillPaintKey(this);
	}

	/** @internal */ areasHere(e: Entity, what: "territory" | "route" = "territory"): { t: Territory; n: number }[] {
		return Territories.areasHere(this, e, what);
	}

	private drawOccupation() {
		return Occupation.drawOccupation(this);
	}

	private drawTerritories() {
		return Territories.drawTerritories(this);
	}

	// ---- Tiers: realms split into duchies and counties as they grow on screen ----

	/** Whether each land's sub-lands fill most of it (kept until the territories are redrawn). */
	/** @internal */ coverCache = new Map<string, boolean>();
	/** @internal */ areaPolys: {
		owner: string;
		poly: L.Polygon;
		chain: string[];
		color: string;
		points: [number, number][];
		/** The border as drawn: roughened when Roughen borders is on (its points stay the editable corners). */
		shown: [number, number][];
		overlay?: L.Polygon;
		texture?: L.Polygon;
		labelMarker?: L.Marker;
		/** Where its name goes: in the open (whole), and clear of its sub-lands (split open). */
		spot?: { p: P2; room: number };
		openSpot?: { p: P2; room: number };
	}[] = [];

	/** Each drawn area's elements, by `noteKey#areaIndex`, kept between draws (spec 5.2 §4.3). */
	/** @internal */ keyedAreas = new Map<string, KeyedArea>();
	/** The order the keyed areas sit in, bottom first. */
	/** @internal */ keyedOrder: string[] = [];
	/** What the territories were last drawn from; the same again skips the layer. */
	/** @internal */ territorySig = "";
	/** @internal Faint outlines of areas that ended lately (Ghost borders), cleared on every real redraw. */ endedGhosts: L.Polygon[] = [];
	/** This map's shared arcs and the shapes they were built from (spec 5.2 §4.5; `mapArcs`). */
	/** @internal */ arcCache?: { sig: string; topo: Topology };
	/** Roughened arcs by their points and roughness, kept between draws. */
	/** @internal */ roughArcs = new Map<string, [number, number][]>();
	/** An arc as the borders are drawn now (roughened), or undefined when they are drawn as stored. */
	/** @internal */ roughShown?: (arc: import("../../index/arcs").Arc) => [number, number][];
	/** The layer the keyed areas live in (a new base map makes a new one). */
	/** @internal */ keyedLayer?: L.LayerGroup;
	/** Occupation stripes, drawn into the territory layer and taken off on each draw. */
	/** @internal */ occupationPolys: L.Polygon[] = [];
	/** Label spots by shape (and by the shapes inside it): working one out is slow. */
	/** @internal */ spotCache = new Map<string, { p: P2; room: number }>();

	/** @internal */ placeAreaLabels() {
		return Labels.placeAreaLabels(this);
	}
	/** @internal */ terrSeq = 0;
	/** Each title's land on this map: its own areas and everything under it. */
	/** @internal */ tierBounds = new Map<string, L.LatLngBounds>();
	/** Titles with areas of their own (the rest are made of their vassals' land). */
	/** @internal */ ownLand = new Set<string>();
	/** @internal */ tierLabels = new Map<string, { marker: L.Marker; el: HTMLElement }>();
	/** @internal */ tiers?: Tiers;
	/** @internal */ realmTree?: RealmTree;

	/** @internal */ get tiersOn(): boolean {
		return this.options.tiers !== false;
	}

	/** @internal */ screenSize(key: string): number {
		return Territories.screenSize(this, key);
	}

	/** @internal */ tierSize(key: string): number {
		return Territories.tierSize(this, key);
	}

	/** @internal */ canSplit(key: string): boolean {
		return Territories.canSplit(this, key);
	}

	showWhole(key: string) {
		return Territories.showWhole(this, key);
	}

	drillTo(key: string) {
		return Territories.drillTo(this, key);
	}

	// ---- Border check -----------------------------------------------------------------------------

	/** @internal */ checkPanel?: HTMLElement;
	/** @internal */ checkMark?: L.Layer;

	/** Whether the border check is open (it re-runs as the map changes). */
	get checkingBorders(): boolean {
		return !!this.checkPanel;
	}

	/**
	 * Checks the lands drawn on this map (as the time slider shows them) for overlaps, gaps, lands
	 * sticking out of their realm, partly covered lands, crossed borders and slivers, in a panel with
	 * a "show me" and, where the fix is clear, a button to do it.
	 */
	/** Water read from the whole picture (coarse), for telling a river between two lands from a gap. */
	/** @internal */ wet?: { map: string; mask: Uint8Array; w: number; h: number; scale: number };

	/** @internal */ wetForCheck(): Promise<((p: P2) => boolean) | undefined> {
		return ToolsRead.wetForCheck(this);
	}

	/** @internal */ fillPockets(mapSize: number): Promise<number> {
		return ToolsRead.fillPockets(this, mapSize);
	}

	/** @internal */ weldAll(mapSize: number): Promise<number> {
		return ToolsRead.weldAll(this, mapSize);
	}

	/** @internal */ untangleArea(key: string, n: number) {
		return ToolsRead.untangleArea(this, key, n);
	}

	/** @internal */ borderIssues(): Promise<{ areas: BorderArea[]; issues: BorderIssue[]; mapSize: number } | undefined> {
		return ToolsRead.borderIssues(this);
	}

	checkBorders(open = true) {
		return ToolsRead.checkMapBorders(this, open);
	}

	simplifySpikes(issue: BorderIssue, mapSize: number, quiet = false) {
		return ToolsRead.simplifySpikes(this, issue, mapSize, quiet);
	}

	trimOverlap(issue: BorderIssue, mapSize: number, quiet = false) {
		return ToolsRead.trimOverlap(this, issue, mapSize, quiet);
	}

	closeGap(issue: BorderIssue, quiet = false) {
		return ToolsRead.closeGap(this, issue, quiet);
	}

	/** @internal */ growPlan(key: string, n: number, px: number, quiet = false): GrowPlan | null {
		return ToolsPaint.growPlan(this, key, n, px, quiet);
	}

	closeGaps(key: string, n: number, px: number) {
		return ToolsPaint.closeGaps(this, key, n, px);
	}

	startGrow(ownerKey: string, n: number) {
		return ToolsPaint.startGrow(this, ownerKey, n);
	}

	importColours() {
		return ToolsRead.importColours(this);
	}

	openLand(key: string, opts: { n?: number; tab?: "borders" | "holders" | "history" } = {}) {
		return Territories.openLand(this, key, opts);
	}

	openTerritoryEditor(e: Entity, n: number, show = true) {
		return Territories.openTerritoryEditor(this, e, n, show);
	}

	bordersFrom(e: Entity, n: number) {
		return Territories.bordersFrom(this, e, n);
	}

	/** Each realm's statistic for shading, worked out once per drawing; and the range across those shown. */
	/** @internal */ shadeValues = new Map<string, number | undefined>();
	/** @internal */ shadeRange?: [number, number];

	/** @internal */ shade(key: string): string | undefined {
		return Territories.shade(this, key);
	}

	/** @internal */ drawShadeLegend() {
		return Legend.drawShadeLegend(this);
	}

	/** The realm picked by a click, lit on the map with a card of what you can do with it. */
	/** @internal */ selectedRealm?: string;
	/** The area last clicked to pick a realm: what the card's Delete removes. */
	/** @internal */ clickedArea?: { key: string; n: number };

	selectRealm(key: string | undefined) {
		return Territories.selectRealm(this, key);
	}

	/** @internal */ coveredBy(points: [number, number][], key: string): boolean {
		return Territories.coveredBy(this, points, key);
	}

	/** @internal */ applyTiers() {
		return Territories.applyTiers(this);
	}

	// ---- Strategy look: map modes, realm borders, curved names ------------------------------------

	get strategy(): boolean {
		return this.options.style !== "atlas";
	}

	/** @internal */ paintColor(a: { owner: string; color: string }, shown: string, realmColour: string): string {
		return Territories.paintColor(this, a, shown, realmColour);
	}

	/** @internal */ paintColors(shown: string): string[] {
		return Territories.paintColors(this, shown);
	}

	/** @internal */ paintGroups(shown: string): Entity[] {
		return Territories.paintGroups(this, shown);
	}

	/** In the culture and faith modes: each group's colour and how many lands it holds, for the map key (filled by applyTiers). */
	/** @internal */ paintKey = new Map<string, { label: string; color: string; lands: Set<string> }>();
	/** @internal */ groupEdgeSig = "";
	/** Relation and front lines of the Diplomacy and War modes (`relations.ts`), what they were drawn from, and their key rows. */
	/** @internal */ relEdges: L.Polyline[] = [];
	/** @internal */ relSig = "";
	/** @internal */ relKey: { id: string; label: string; count: number }[] = [];
	/** @internal */ relCache?: { version: number; byDay: Map<string, RelLine[]> };
	/** @internal */ frontTopo?: { ver: string; topo: Topology };
	/** The War mode's side of each group on the drawn day (set while the lands are read). */
	/** @internal */ warSideOf?: Map<string, 0 | 1>;

	/** @internal */ drawGroupBorders(rings: Map<string, P2[][]>) {
		return Territories.drawGroupBorders(this, rings);
	}

	/** @internal */ groupEdges?: L.Polyline[];
	/** @internal */ flagLayer?: L.LayerGroup;
	/** @internal */ flagSig = "";

	restyleFlags() {
		return Flags.restyleFlags(this);
	}

	/** @internal */ drawFlags() {
		return Flags.drawFlags(this);
	}
	/** @internal */ groupOutlines = new Map<string, P2[][]>();

	/** @internal */ stripePatterns = new Map<string, string>();

	/** @internal */ stripeFill(path: HTMLElement | SVGElement, colours: string[], soft = false, weights?: number[]) {
		return Flags.stripeFill(this, path, colours, soft, weights);
	}

	/** Cached realm outlines and name curves, by realm and the shapes they were made from. */
	/** @internal */ realmShapes = new Map<string, { sig: string; shape: RealmShape; edges?: [number, number][][] }>();

	/** @internal */ drawStrategy() {
		return Flags.drawStrategy(this);
	}

	/** @internal */ realmShapeOf(k: string, rings: P2[][], nameLength: number, mapSpan: number): { sig: string; shape: RealmShape; edges?: [number, number][][] } {
		return Flags.realmShapeOf(this, k, rings, nameLength, mapSpan);
	}

	/** @internal */ prepareRealmShapes() {
		return Flags.prepareRealmShapes(this);
	}

	/** Each realm's border, band and name as drawn, kept while it looks the same (by realm, tier, colour, name). */
	/** @internal */ strategyParts = new Map<string, { group: L.LayerGroup; clip?: Element; names: { overlay: L.SVGOverlay; size: number; at: P2 }[] }>();

	/** What the strategy look was last drawn from, so a zoom that changes nothing else doesn't redraw it. */
	/** @internal */ strategySig = "";
	/** Realm names drawn, with their size, to show or hide as the zoom changes. */
	/** @internal */ strategyNames: { overlay: L.SVGOverlay; size: number; at: P2 }[] = [];
	/** Counts the territory redraws (new areas, new shapes), which the strategy look must follow. */
	/** @internal */ drawVersion = 0;

	/** @internal */ drawCrumbs() {
		return Flags.drawCrumbs(this);
	}

	/** @internal */ sizeTerritoryLabels() {
		return Labels.sizeTerritoryLabels(this);
	}

	private drawRoutes() {
		return Routes.drawRoutes(this);
	}

	private drawHeat() {
		return Heat.drawHeat(this);
	}

	/** @internal */ lineLength(pts: L.LatLng[]): number {
		return Routes.lineLength(this, pts);
	}

	/** @internal */ formatDistance(d: number): string {
		return Routes.formatDistance(this, d);
	}

	travelText(d: number, kind: string): string | undefined {
		return Routes.travelText(this, d, kind);
	}

	/** @internal */ showBanner(text: string, buttons: { label: string; cta?: boolean; run: () => void }[] = [], extra?: (b: HTMLElement) => void) {
		return ToolsCommon.showBanner(this, text, buttons, extra);
	}

	private showRough(on: boolean) {
		return ToolsCommon.showRough(this, on);
	}

	/** @internal */ beginMode(mode: Mode, onKey: (evt: KeyboardEvent) => void) {
		if (this.mode === "none") this.showRough(false);
		this.mode = mode;
		this.root.addClass("is-tool");
		const key = (evt: KeyboardEvent) => {
			if (!this.root.isConnected) return;
			// A form or dialog open over the map (naming a split land, say), or typing in a field:
			// its keys are its own, not the tool's (Enter isn't "cut", Backspace isn't "undo a point").
			const target = evt.target as HTMLElement | null;
			if (this.root.doc.querySelector(".modal-container") || target?.closest?.("input, textarea, select, [contenteditable='true']")) return;
			onKey(evt);
		};
		this.root.doc.addEventListener("keydown", key, true);
		this.modeCleanup.push(() => this.root.doc.removeEventListener("keydown", key, true));
		this.plugin.hoverCards?.hide(true);
		this.onModeChange?.(mode);
	}

	endMode() {
		this.modeDone = undefined;
		for (const f of this.modeCleanup.splice(0)) f();
		this.toolLayer?.clearLayers();
		this.banner?.remove();
		this.banner = undefined;
		this.root.removeClass("is-painting", "is-filling", "is-editing", "is-measuring", "is-tool");
		if (this.map) {
			this.map.dragging.enable();
			this.map.doubleClickZoom.enable();
		}
		const was = this.mode;
		this.mode = "none";
		if (was !== "none") {
			this.showRough(true);
			this.onModeChange?.("none");
		}
		const next = this.painterNext;
		this.painterNext = undefined;
		if (was === "paint") next?.();
	}

	/** @internal */ snapTargets(except?: { key: string; n: number }): L.LatLng[][] {
		return ToolsCommon.snapTargets(this, except);
	}

	/** @internal */ snapLatLng(ll: L.LatLng, targets: L.LatLng[][], evt?: MouseEvent, water = true): SnapAt | null {
		return ToolsCommon.snapLatLng(this, ll, targets, evt, water);
	}

	/** The coast and rivers read from the map's picture, for snapping borders onto (see waterLines). */
	/** @internal */ water?: WaterMask;
	/** The same for just what's in view, read at screen detail (far finer than the whole map's copy). */
	/** @internal */ waterView?: WaterMask;
	/** @internal */ waterLoading?: string;
	/** The sea's colour, read from the edge of the whole map (a view of land alone has no sea at its edge). */
	/** @internal */ seaColor?: [number, number, number];

	/** @internal */ prepareWater() {
		return ToolsCommon.prepareWater(this);
	}

	/** @internal */ readViewWater() {
		return ToolsCommon.readViewWater(this);
	}

	/** @internal */ waterAt(x: number, y: number): WaterMask | undefined {
		return ToolsCommon.waterAt(this, x, y);
	}

	/** @internal */ snapWater(ll: L.LatLng): { ll: L.LatLng; kind: "water" } | null {
		return ToolsCommon.snapWater(this, ll);
	}

	/** Pictures read for detail work, by path (an overlay's own element can't always be read back). */
	/** @internal */ detailImages = new Map<string, Promise<HTMLImageElement | null>>();

	/** @internal */ detailRaster(): Promise<{ img: Raster; scale: number; ox: number; oy: number } | null> {
		return ToolsCommon.detailRaster(this);
	}

	/** @internal */ followBetween(a: SnapAt | undefined, b: SnapAt | undefined, targets: L.LatLng[][]): L.LatLng[] {
		return ToolsCommon.followBetween(this, a, b, targets);
	}

	/** @internal */ waterSwitch(b: HTMLElement) {
		return ToolsCommon.waterSwitch(this, b);
	}

	/** @internal */ snapGhost(layer: L.LayerGroup): (at: { ll: L.LatLng; kind: string } | null) => void {
		return ToolsCommon.snapGhost(this, layer);
	}

	/** @internal */ onPointer(h: {
		down?: (ll: L.LatLng, pt: L.Point, evt: PointerEvent) => boolean | void;
		move?: (ll: L.LatLng, pt: L.Point, evt: PointerEvent, pressed: boolean) => void;
		up?: (ll: L.LatLng, pt: L.Point, evt: PointerEvent) => void;
		cancel?: () => void;
	}) {
		return ToolsCommon.onPointer(this, h);
	}

	/** @internal */ drawLasso(o: { color: string; layer: L.LayerGroup; targets: L.LatLng[][]; dashed?: boolean; done: (pts: L.LatLng[]) => boolean }): { finish: () => void; undo: () => void } {
		return ToolsCommon.drawLasso(this, o);
	}

	/** @internal */ followSwitch(b: HTMLElement) {
		return ToolsCommon.followSwitch(this, b);
	}

	/** Finishes the current tool as its Done button would. */
	/** @internal */ modeDone?: () => Promise<void>;
	/** @internal */ painter?: HTMLElement;

	togglePainter(how: PaletteHow = "toggle") {
		return ToolsPaint.togglePainter(this, how);
	}

	/** The land picked in the palette: Paint with none picked opens the palette instead. */
	pickedLand?: string;
	/** Set while "Pick on map" (Change borders) is on: a click on a land hands its key here instead of selecting it. */
	landPick?: (key: string) => void;
	/** Opens the palette's New land form (set while the palette is open). */
	/** @internal */ painterForm?: () => void;
	/** Runs once when the paint tool started from the palette ends: the next land is ready. */
	/** @internal */ painterNext?: () => void;

	/** @internal */ buildPainter() {
		return ToolsPaint.buildPainter(this);
	}

	/** @internal */ paintLand(e: Entity, row: HTMLElement) {
		return ToolsPaint.paintLand(this, e, row);
	}

	startPaint(ownerKey: string, front = false) {
		return ToolsPaint.startPaint(this, ownerKey, front);
	}

	/** @internal */ askFrontDates(owner: Entity, points: Pt[]) {
		return ToolsCommon.askFrontDates(this, owner, points);
	}

	/** @internal */ wallsFor(ownerKey: string, n: number): Pt[][] {
		return ToolsCommon.wallsFor(this, ownerKey, n);
	}

	/** @internal */ wallAreas(ownerKey: string, n: number) {
		return ToolsCommon.wallAreas(this, ownerKey, n);
	}

	/** @internal */ onLand(shapes: Pt[][]): Promise<Pt[][]> {
		return ToolsCommon.onLand(this, shapes);
	}
	/** @internal */ openSea?: { map: string; thin: Uint8Array };

	/** @internal */ brushSwitch(b: HTMLElement, label: string, title: string, on: boolean, change: (v: boolean) => void) {
		return ToolsCommon.brushSwitch(this, b, label, title, on, change);
	}

	/** @internal */ unitsPerPx(ll: L.LatLng): number {
		return ToolsCommon.unitsPerPx(this, ll);
	}

	/** @internal */ keepOffSwitch(b: HTMLElement) {
		return ToolsCommon.keepOffSwitch(this, b);
	}

	/** @internal */ saveGrown(owner: Entity, n: number, ring: Pt[], extra: Pt[][], what: string) {
		return ToolsCommon.saveGrown(this, owner, n, ring, extra, what);
	}

	startSimplify(ownerKey: string, n: number) {
		return ToolsShape.startSimplify(this, ownerKey, n);
	}

	/** @internal */ tidyRing(ring: Pt[], own?: { key: string; n: number }): Pt[] {
		return ToolsShape.tidyRingFor(this, ring, own);
	}

	/** @internal */ makeSimplifySlider(controls: HTMLElement, onChange?: () => void) {
		return ToolsShape.makeSimplifySlider(this, controls, onChange);
	}

	startExpand(ownerKey: string, n: number, cut = false) {
		return ToolsPaint.startExpand(this, ownerKey, n, cut);
	}

	startBrush(ownerKey: string, n: number, erase = false) {
		return ToolsPaint.startBrush(this, ownerKey, n, erase);
	}

	startSplit(ownerKey: string) {
		return ToolsPaint.startSplit(this, ownerKey);
	}

	/** @internal */ routeKind = "road";

	startRoute(ownerKey: string) {
		return ToolsDraw.startRoute(this, ownerKey);
	}

	startEdit(ownerKey: string, n: number, what: "territory" | "route" = "territory", line?: { name: string; points: Pt[]; color: string; save: (points: Pt[]) => Promise<void> }) {
		return ToolsShape.startEdit(this, ownerKey, n, what, line);
	}

	startFill(ownerKey: string, n?: number) {
		return ToolsPaint.startFill(this, ownerKey, n);
	}

	/** @internal */ loadRaster(): Promise<{ img: Raster; scale: number } | null> {
		return ToolsCommon.loadRaster(this);
	}

	startMeasure(from?: L.LatLng) {
		return ToolsTravel.startMeasure(this, from);
	}

	/** @internal */ distance(a: L.LatLng, b: L.LatLng): number {
		return ToolsTravel.distance(this, a, b);
	}

	/** @internal */ mapScale(): { perPx: number; unit: string } | undefined {
		return ToolsTravel.mapScale(this);
	}

	private mapMenu(evt: { latlng: L.LatLng; originalEvent?: MouseEvent }, at?: { x: number; y: number }) {
		const pos = this.fromLatLng(evt.latlng);
		const mapName = this.isImageMap ? this.plugin.index.get(this.options.map)?.name : undefined;
		const menu = uvMenu();
		// Inside a painted land, the new place starts out located in it.
		const land = this.landUnder(pos);
		menu.addItem((i) => i.setTitle(land ? `New place here, in ${land.name}…` : "New place here…").setIcon("map-pin-plus").onClick(() => this.plugin.createEntityPrompt({ type: "place", map: mapName, position: pos, locatedIn: land?.name })));
		// A new or cropped picture: move everything on this map by hand.
		if (this.isImageMap) {
			const mapKey = this.options.map;
			menu.addItem((i) => i.setTitle("Move all pins and areas (scale, shift)…").setIcon("move").onClick(() => {
				moveMapSheet(this.plugin, mapKey, { sx: 1, sy: 1 }, [this.imageWidth, this.imageHeight]);
			}));
		}
		if (this.onPlaceClick) menu.addItem((i) => i.setTitle("Put an existing place here…").setIcon("map-pin").onClick(() => this.onPlaceClick?.(pos)));
		if (this.makingOn) {
			menu.addItem((i) => i.setTitle("Marker here…").setIcon("map-pin-plus").onClick(() => this.addMarker(pos, "ruin")));
			menu.addItem((i) => i.setTitle("Name here (a sea, a range…)").setIcon("type").onClick(() => this.startLettering(evt.latlng)));
		}
		menu.addItem((i) => i.setTitle("New event here…").setIcon("calendar-plus").onClick(() => {
			const near = this.nearestPin(evt.latlng);
			this.plugin.createEntityPrompt({ type: "event", places: near ? [near.place.name] : undefined });
		}));
		menu.addSeparator();
		menu.addItem((i) => i.setTitle("Measure from here").setIcon("ruler").onClick(() => this.startMeasure(evt.latlng)));
		menu.addItem((i) => i.setTitle("Copy position").setIcon("copy").onClick(() => {
			void navigator.clipboard?.writeText(`[${pos.join(", ")}]`);
			new Notice(`Copied [${pos.join(", ")}]`);
		}));
		menu.addItem((i) => i.setTitle("Centre here").setIcon("locate-fixed").onClick(() => this.map?.panTo(evt.latlng, { duration: motionMs(this.plugin.settings, 400) / 1000 })));
		if (at) menu.showAtPosition(at);
		else if (evt.originalEvent) menu.showAtMouseEvent(evt.originalEvent);
	}

	private nearestPin(ll: L.LatLng): Pin | undefined {
		return Pins.nearestPin(this, ll);
	}

	/** @internal */ drawMovements() {
		return Movements.drawMovements(this);
	}

	redrawMoving() {
		return Movements.redrawMoving(this);
	}

	/** @internal */ drawPeople() {
		return People.drawPeople(this);
	}

	/** @internal */ battleSpot(b: Entity): L.LatLng | undefined {
		return Wars.battleSpot(this, b);
	}

	private drawWars() {
		return Wars.drawWars(this);
	}

	/** @internal */ arrowHead(layer: L.LayerGroup, a: L.LatLng, b: L.LatLng, color: string, cls: string) {
		return Wars.arrowHead(this, layer, a, b, color, cls);
	}

	/** @internal */ noteWorld(): string {
		return Notes.noteWorld(this);
	}

	/** @internal */ mapNotes(): MapNote[] {
		return Notes.mapNotes(this);
	}

	/** @internal */ saveMapNotes(notes: MapNote[], label: string) {
		return Notes.saveMapNotes(this, notes, label);
	}

	/** @internal */ drawNotes() {
		return Notes.drawNotes(this);
	}

	/** @internal */ deleteAreas(key: string, ns: number[], outright = false): Promise<void> {
		return ToolsCommon.deleteAreas(this, key, ns, outright);
	}

	startErase() {
		return ToolsPaint.startErase(this);
	}

	/** @internal */ eraseIn(b: L.LatLngBounds) {
		return ToolsPaint.eraseIn(this, b);
	}

	startAnnotate() {
		return ToolsDraw.startAnnotate(this);
	}

	// ---- Map making: land cover, lettering, markers (image maps, its own module) -------------------

	/** Map making shows, and its tools are offered, on image maps while its module is on. */
	get makingOn(): boolean {
		return this.isImageMap && this.plugin.moduleOn(MAPMAKING_MODULE);
	}

	/** @internal */ mapProps(): Record<string, unknown> {
		return Mapmaking.mapProps(this);
	}

	coverHere(): CoverArea[] {
		return Mapmaking.coverHere(this);
	}

	/** @internal */ labelsHere(): MapLabel[] {
		return Mapmaking.labelsHere(this);
	}

	/** @internal */ markersHere(): MapMarker[] {
		return Mapmaking.markersHere(this);
	}

	saveMaking(key: string, value: Record<string, unknown>[], label: string) {
		return Mapmaking.saveMaking(this, key, value, label);
	}

	/** @internal */ drawMapMaking() {
		return Mapmaking.drawMapMaking(this);
	}

	/** @internal */ sizeLabels() {
		return Mapmaking.sizeLabels(this);
	}

	/** @internal */ drawMarker(m: MapMarker, i: number) {
		return Mapmaking.drawMarker(this, m, i);
	}

	/** @internal */ markerSheet(m: Partial<MapMarker>, isNew: boolean, done: (m: Omit<MapMarker, "at">) => void) {
		return Mapmaking.markerSheet(this, m, isNew, done);
	}

	/** @internal */ editMarker(i: number) {
		return Mapmaking.editMarker(this, i);
	}

	/** @internal */ addMarker(at: P2, kind: string) {
		return Mapmaking.addMarker(this, at, kind);
	}

	/** @internal */ labelSheet(l: Partial<MapLabel>, isNew: boolean, done: (l: Omit<MapLabel, "points">) => void) {
		return Mapmaking.labelSheet(this, l, isNew, done);
	}

	/** @internal */ labelMenu(i: number, evt: MouseEvent) {
		return Mapmaking.labelMenu(this, i, evt);
	}

	startMarkers() {
		return ToolsDraw.startMarkers(this);
	}

	startLettering(start?: L.LatLng) {
		return ToolsDraw.startLettering(this, start);
	}

	startCover(firstKind = "forest") {
		return ToolsDraw.startCover(this, firstKind);
	}

	/** @internal */ coverKey(): { label: string; color: string; count: number; cover: string }[] {
		return Mapmaking.coverKey(this);
	}

	private applyClusters() {
		return Pins.applyClusters(this);
	}

	/** @internal */ kmPerMapUnit(): number | undefined {
		return ToolsTravel.kmPerMapUnit(this);
	}

	/** @internal */ speed(mode: string): number {
		return ToolsTravel.speed(this, mode);
	}

	/** @internal */ routeSpeed(kind: string): number {
		return ToolsTravel.routeSpeed(this, kind);
	}

	startRings(center: L.LatLng, name: string) {
		return ToolsTravel.startRings(this, center, name);
	}

	journeyFrom(fromKey: string) {
		return ToolsTravel.journeyFrom(this, fromKey);
	}

	/** The roads, rivers and sea lanes in force on the slider's date, and the slow terrain, as the planner wants them (kept until the lands are redrawn). */
	/** @internal */ network?: { key: string; routes: RouteLine[]; terrain: { poly: XY[]; factor: number }[]; paths: Map<string, L.LatLng[]> };

	/** @internal */ networkNow() {
		return ToolsTravel.networkNow(this);
	}

	/** @internal */ planBetween(la: L.LatLng, lb: L.LatLng) {
		return ToolsTravel.planBetween(this, la, lb);
	}

	/** @internal */ eventPath(e: Entity): L.LatLng[] {
		return ToolsTravel.eventPath(this, e);
	}

	showJourney(fromKey: string, toKey: string) {
		return ToolsTravel.showJourney(this, fromKey, toKey);
	}

	startBorders() {
		return ToolsRead.startBorders(this);
	}

	/** @internal */ slider(parent: HTMLElement, label: string, title: string, min: number, max: number, value: number, onChange: (v: number) => void) {
		return ToolsCommon.slider(this, parent, label, title, min, max, value, onChange);
	}

	/** The picture softened for a fill through texture, kept with the raster it came from. */
	/** @internal */ soft?: { from: Raster; img: Raster };

	/** @internal */ softRaster(img: Raster): Raster {
		return ToolsCommon.softRaster(this, img);
	}

	importCover() {
		return ToolsRead.importCover(this);
	}

	startSymbols() {
		return ToolsRead.startSymbols(this);
	}

	/** @internal */ rasterForTool(what: string): Promise<{ img: Raster; scale: number } | null> {
		return ToolsCommon.rasterForTool(this, what);
	}

	startCoast() {
		return ToolsRead.startCoast(this);
	}

	startTraceLines() {
		return ToolsRead.startTraceLines(this);
	}

	/** @internal */ drawTrace() {
		return ToolsRead.drawTrace(this);
	}

	focusOn(key: string) {
		const idx = this.plugin.index;
		const e = idx.get(key);
		if (!e || !this.map) return;
		const target = e.type === "place" || this.toLatLng(e) ? e : e.places.map((p) => idx.get(p.key)).find((p) => p && this.toLatLng(p));
		const pin = target && this.pins.find((p) => p.place.key === target.key);
		const duration = motionMs(this.plugin.settings, 700) / 1000;
		if (pin) {
			// Zoom in far enough for the place's layer to show.
			const zoom = Math.max(this.map.getZoom(), this.isImageMap ? 0 : 7, this.options.useLayers !== false ? this.layerZoom(pin.layer) : -Infinity);
			if (duration) this.map.flyTo(pin.latlng, zoom, { duration });
			else this.map.setView(pin.latlng, zoom);
			const open = () => {
				pin.marker.openPopup();
				ringOnce(this.plugin, pin.marker.getElement());
			};
			if (duration) this.map.once("moveend", open);
			else open();
			return;
		}
		// A culture or region without a pin: show its painted area.
		const areas = this.areasHere(e);
		if (areas.length) {
			const b = L.latLngBounds(areas.flatMap((a) => a.t.points.map((p) => this.pointToLatLng(p))));
			this.map.flyToBounds(b.pad(0.2), { duration: duration || 0.01, animate: duration > 0 });
			return;
		}
		// Otherwise what's in it: the pins under its folder when it's a folder note (California/California.md).
		const folderNote = e.folder && e.path.slice(e.folder.length + 1).replace(/\.md$/, "") === e.folder.split("/").pop();
		const inside = folderNote ? this.pins.filter((p) => p.place.path.startsWith(e.folder + "/")) : [];
		if (inside.length) {
			const b = L.latLngBounds(inside.map((p) => p.latlng));
			this.map.flyToBounds(b.pad(0.3), { duration: duration || 0.01, animate: duration > 0, maxZoom: this.isImageMap ? 0 : 9 });
			return;
		}
		new Notice(`${e.name} isn't on this map yet: pin it, or paint its area.`);
	}
}
