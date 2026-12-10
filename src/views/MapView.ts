import { warSpan } from "../index/wars";
import { onEmblemStyle } from "../armoria/themes";

/** What a territory tool started from elsewhere does. */
export type DrawHow = "paint" | "split" | "edit" | "grow" | "borders" | "shape" | "paint-for";
import { STAT_NAMES, type StatKey } from "../index/realmstats";
import { tierName } from "../index/realms";
import { Menu, Notice, ViewStateResult } from "obsidian";
import { DEFAULT_MAP_OPTIONS, MapMode, MapOptions, MapRenderer, paintModes, WORLD_MAP } from "../render/map";
import { addSubmenu, dropdown, el, icon, iconButton, keyNote, setPressed, toggleChip, uvMenu } from "../render/common";
import { optionsButton, type OptionEntry } from "../render/optionsmenu";
import { MAPMAKING_MODULE } from "../index/mapmaking";
import { GROUP_KINDS } from "../render/houses";
import { relOne } from "../index/relkinds";
import type { PinColorBy } from "../settings";
import { EntityPickerModal } from "../ui/suggest";
import { UniverseViewBase, TimeSlider } from "./base";
import { TIMED, mark } from "../timing";
import { coalesce } from "../index/coalesce";
import { exportTimelapse, type ExportExtras } from "../ui/export";
import { toolSheet } from "../ui/toolsheet";
import { ModeHost } from "../render/map/modehost";
import { panelSection, panelTile, toolPanel } from "../ui/toolpanel";
import { formatDay } from "../dates/parser";
import { frameNote } from "../index/timelapse";

export const VIEW_MAP = "chronicle-map";

/** A tile of the map's Create panel: the tool it starts, under which heading. */
interface CreateTile {
	section: string;
	mode: MapMode | undefined;
	icon: string;
	label: string;
	hint: string;
	start: () => void;
	/** A switch rather than a tool (Move pins): lit while on, and not offered by Again. */
	toggle?: () => boolean;
}

export class MapView extends UniverseViewBase {
	protected exportable = true;
	private options: MapOptions = { ...DEFAULT_MAP_OPTIONS };
	private renderer?: MapRenderer;
	private slider?: TimeSlider;
	private placing = false;
	private placeBtn?: HTMLElement;
	/** The last tool picked from a menu, so one click repeats it. */
	private lastTool?: { icon: string; text: string; start: () => void };
	private repeatBtn?: HTMLElement;
	private banner?: HTMLElement;
	private toolButtons = new Map<MapMode, HTMLElement>();

	getViewType() {
		return VIEW_MAP;
	}
	getDisplayText() {
		const m = this.options.map !== WORLD_MAP ? this.plugin?.index.get(this.options.map)?.name : undefined;
		return m ? `Map: ${m}` : "Map";
	}
	getIcon() {
		return "map";
	}

	getState(): Record<string, unknown> {
		const { focus, ...rest } = this.options;
		void focus;
		return { options: rest };
	}

	async setState(state: unknown, result: ViewStateResult) {
		const s = state as { options?: Partial<MapOptions> } | undefined;
		if (s?.options) {
			this.options = { ...this.options, ...s.options };
			if (this.isBuilt) {
				this.fillToolbar();
				this.update(false);
			}
		}
		await super.setState(state, result);
	}

	protected build() {
		// Default to the first image map when the vault has no real-world places.
		const idx = this.plugin.index;
		// A world note's main map comes first.
		const worldMap = this.options.map === WORLD_MAP ? idx.findByName(idx.worldFor(this.options.folder ?? "")?.map ?? "") : undefined;
		if (worldMap?.type === "map") this.options.map = worldMap.key;
		if (this.options.map === WORLD_MAP && !idx.all("place").some((p) => p.coords && !p.map)) {
			const first = idx.all("map")[0];
			if (first) this.options.map = first.key;
		}
		// Renamed notes are followed by every view (views/base.ts); the place in focus isn't in the saved state, so here too.
		this.registerEvent(this.app.vault.on("rename", (file, oldPath) => {
			if (this.options.focus === oldPath) this.options.focus = file.path;
		}));
		this.fillToolbar();
		// Flags are drawn in the theme's colours: a theme change redraws them.
		this.register(onEmblemStyle(() => this.renderer?.restyleFlags()));
		this.renderer = new MapRenderer(this.body, this.plugin, this.options, false);
		this.renderer.onPlaceClick = (pos) => this.placeAt(pos);
		this.renderer.onOptionsChange = () => this.app.workspace.requestSaveLayout();
		this.renderer.onModeChange = () => this.syncToolButtons();
		const host = (this.modes = new ModeHost({
			plugin: this.plugin,
			renderer: () => this.renderer,
			options: () => this.options,
			calendar: () => this.mapCalendar(),
			setPlacing: (on) => {
				if (on || this.placing) this.setPlacing(on);
			},
			update: () => this.update(),
			view: this.containerEl,
		}, this.renderer.root));
		this.renderer.modes = host;
		this.renderer.onDrawn = () => host.redrawn();
		this.registerDomEvent(this.containerEl, "keydown", (evt) => host.key(evt));
		this.onOpenExtra();
	}

	/** The map drawing, for tools that work on it from outside (picking lands). */
	get mapRenderer(): MapRenderer | undefined {
		return this.renderer;
	}

	/** Plays a war through on the map, from its first day to its last. */
	playWar(key: string) {
		const e = this.plugin.index.get(key);
		const span = e && warSpan(this.plugin.index, e);
		if (span) this.slider?.playBetween(span[0], span[1]);
		// Paint then works in this war: its occupations go on its note and the strip marks its battles.
		if (span && this.modes) this.modes.paint.war = key;
	}

	/** The calendar the slider and captions are in. */
	private mapCalendar(): string {
		const idx = this.plugin.index;
		return (this.options.map !== WORLD_MAP ? idx.get(this.options.map)?.calendar : undefined) ?? idx.dominantCalendar(this.options.folder);
	}

	/** The picture says which date the map shows; the menu adds a time-lapse. */
	protected exportExtras(): ExportExtras {
		return {
			caption: () => (this.options.at !== undefined ? formatDay(this.options.at, this.plugin.calendars.get(this.mapCalendar()), "year") : undefined),
			extra: (menu) => menu.addItem((i) => i.setTitle("Save a time-lapse (video and pictures)…").setIcon("film").onClick(() => this.timelapseSheet())),
		};
	}

	/** Asks for the span and number of frames, then captures the map at each date. */
	private timelapseSheet() {
		const cal = this.plugin.calendars.get(this.mapCalendar());
		const [a, b] = this.slider?.span ?? [0, 365];
		const fmt = (d: number) => formatDay(d, cal, "year");
		const date = (v: string) => (v.trim() ? this.plugin.parseDate(v.trim(), cal.id) : null);
		toolSheet(this.plugin, {
			title: "Time-lapse of this map",
			icon: "film",
			intro: "The map is drawn at each date in turn, from From to To, and each picture is saved with its date under it: borders, holders, names and battles as they were then. The events since the date before are named under it. You also get a video and one page with every frame. They go into a folder under UniverseView exports.",
			fields: [
				{ key: "from", kind: "date", label: "From", value: fmt(a), calendar: cal.id },
				{ key: "to", kind: "date", label: "To", value: fmt(b), calendar: cal.id },
				{ key: "frames", kind: "number", label: "Frames", value: 8, min: 2, max: 40, step: 1, unit: "pictures" },
			],
			check: (v) => {
				const f = date(v.from);
				const t = date(v.to);
				if (!f) return "From isn't a date yet.";
				if (!t) return "To isn't a date yet.";
				return t.end <= f.start ? "To comes before From." : undefined;
			},
			preview: (v) => {
				const n = Math.max(2, Math.min(40, Math.round(Number(v.frames) || 8)));
				const f = date(v.from)!;
				const t = date(v.to)!;
				const years = (t.end - f.start) / 365.25 / (n - 1);
				return `${n} pictures, about ${years >= 1 ? `${Math.round(years)} year${Math.round(years) === 1 ? "" : "s"}` : `${Math.max(1, Math.round(years * 365.25))} days`} apart. Keep the map open while they're made.`;
			},
			submit: "Make the time-lapse",
			run: async (v) => {
				const n = Math.max(2, Math.min(40, Math.round(Number(v.frames) || 8)));
				const f = date(v.from)!.start;
				const t = date(v.to)!.end;
				const before = this.options.at;
				const goTo = async (day: number | undefined) => {
					this.options.at = day;
					this.slider?.show(day);
					if (!this.renderer) return;
					this.renderer.options = this.options;
					await this.renderer.refresh();
					// Let labels settle and fades finish before the picture is taken.
					await new Promise((r) => window.setTimeout(r, 450));
				};
				const folder = this.options.folder;
				const events = this.plugin.index.all("event").filter((e) => e.start && (!folder || e.path.startsWith(folder + "/"))).map((e) => ({ name: e.name, day: e.start!.start, importance: e.importance }));
				const frames = Array.from({ length: n }, (_, i) => {
					const day = Math.round(f + ((t - f) * i) / (n - 1));
					const step = (t - f) / (n - 1);
					return { label: fmt(day), note: frameNote(events, day - step, day), go: () => goTo(day) };
				});
				await exportTimelapse(this.plugin, this.body, this.getDisplayText(), frames, () => goTo(before));
			},
		});
	}

	/** The date moved but nothing it shows changed: only the header and the saved state follow. */
	private timeOnly() {
		(this.leaf as unknown as { updateHeader?: () => void }).updateHeader?.();
		this.app.workspace.requestSaveLayout();
	}

	private update(save = true) {
		if (!this.renderer) return;
		this.renderer.options = this.options;
		void this.renderer.refresh();
		if (this.compare) {
			// The right-hand map shares everything but its own map and date.
			const c = this.compare;
			c.renderer.options = { ...this.options, map: c.map, at: c.at, views: undefined };
			void c.renderer.refresh();
		}
		(this.leaf as unknown as { updateHeader?: () => void }).updateHeader?.();
		if (save) this.app.workspace.requestSaveLayout();
	}

	// ---- Side by side -----------------------------------------------------------------------------

	private compare?: { el: HTMLElement; renderer: MapRenderer; map: string; at?: number; sync: boolean };

	/** A second map beside the first: another map, or the same one at another date, panning together. */
	private toggleCompare(on: boolean) {
		if (!on) {
			this.compare?.renderer.destroy();
			this.compare?.el.remove();
			this.compare = undefined;
			this.body.removeClass("is-compare");
			if (this.renderer) this.renderer.onMoved = undefined;
			return;
		}
		if (this.compare || !this.renderer) return;
		const idx = this.plugin.index;
		this.body.addClass("is-compare");
		const wrap = el("div", { cls: "universeview-compare" }, this.body);
		const bar = el("div", { cls: "universeview-compare-bar" }, wrap);
		const state = { el: wrap, renderer: undefined as unknown as MapRenderer, map: this.options.map, at: this.options.at, sync: true };
		const maps: [string, string][] = [[WORLD_MAP, "World map"], ...idx.all("map").map((m) => [m.key, m.name] as [string, string])];
		dropdown(bar, maps, state.map, (v) => {
			state.map = v;
			this.update(false);
		}, "Map on the right");
		const cal = this.plugin.calendars.get(this.options.map !== WORLD_MAP ? idx.get(this.options.map)?.calendar : idx.dominantCalendar(this.options.folder));
		const date = el("input", { cls: "universeview-compare-date", attr: { type: "text", placeholder: "Date (blank = all time)", "aria-label": "Date on the right" } }, bar);
		const status = el("span", { cls: "universeview-compare-status" }, bar);
		date.addEventListener("change", () => {
			const raw = date.value.trim();
			const d = raw ? this.plugin.parseDate(raw, cal.id) : null;
			status.setText(raw && !d ? "Couldn't read that date" : "");
			state.at = d ? d.end : undefined;
			this.update(false);
		});
		toggleChip(bar, "Move together", "link", true, (v) => (state.sync = v));
		const host = el("div", { cls: "universeview-compare-map" }, wrap);
		state.renderer = new MapRenderer(host, this.plugin, { ...this.options, map: state.map, at: state.at, views: undefined }, true);
		// Keep both in step when they show the same map.
		const follow = (from: MapRenderer, to: MapRenderer) => (center: import("leaflet").LatLng, zoom: number) => {
			if (state.sync && from.mapKey === to.mapKey) to.syncTo(center, zoom);
		};
		this.renderer.onMoved = follow(this.renderer, state.renderer);
		state.renderer.onMoved = follow(state.renderer, this.renderer);
		this.compare = state;
	}

	/** Opens placing mode for one particular note: the next click on the map puts it there. */
	placeNote(key: string) {
		this.pendingPlace = key;
		this.setPlacing(true);
		this.banner?.setText(`Click the map to put ${this.plugin.index.get(key)?.name ?? "the place"} there · Esc to cancel`);
	}

	private pendingPlace?: string;
	/** The mode rail on the map. */
	private modes?: ModeHost;

	/**
	 * A territory tool started from elsewhere (the inspector's Borders card): opens the right map on the
	 * note, then draws its borders, splits a land off, reshapes or grows one area, or gives it new
	 * borders from a date. `mapKey` and `n` say which area, when it's one of several.
	 */
	draw(key: string, how: DrawHow, n = 0, mapKey?: string) {
		this.focus(key);
		if (mapKey && mapKey !== "*" && this.options.map !== mapKey) {
			this.options.map = mapKey;
			this.fillToolbar();
			this.update();
		}
		const e = this.plugin.index.get(key);
		if (how === "shape" || how === "paint-for") return this.openMode(key, how, n);
		window.setTimeout(() => {
			const r = this.renderer;
			if (!r || !e) return;
			if (how === "split") r.startSplit(key);
			else if (how === "edit") r.startEdit(key, n);
			else if (how === "grow") r.startGrow(key, n);
			else if (how === "borders") r.bordersFrom(e, n);
			else r.startPaint(key);
		}, 600);
	}

	/** Opens a painting mode on a land once the map has drawn (it may still be loading its picture). */
	private openMode(key: string, how: "shape" | "paint-for", n: number, tries = 0) {
		window.setTimeout(() => {
			const ready = !!this.renderer?.map && !!this.modes && (how === "paint-for" || this.renderer.drawnAreas.some((a) => a.key === key));
			if (!ready && tries < 20) this.openMode(key, how, n, tries + 1);
			else if (how === "shape") this.modes?.shape(key, n);
			else this.modes?.paintFor(key);
		}, 200);
	}

	focus(key: string) {
		const e = this.plugin.index.get(key);
		if (!e) return;
		// A group with its own pin goes there; otherwise to one of its places.
		const place = e.type === "place" || e.map || e.coords ? e : e.places.map((p) => this.plugin.index.get(p.key)).find(Boolean);
		if (e.type === "map") this.options.map = e.key;
		else if (place?.map) this.options.map = place.map.key;
		else if (place?.coords) this.options.map = WORLD_MAP;
		else {
			const area = e.territories.find((t) => t.map !== "*");
			if (area) this.options.map = area.map;
		}
		this.options.focus = key;
		this.fillToolbar();
		this.update();
	}

	/** Tool buttons stay filled while their tool is running. */
	private rememberTool(ic: string, text: string, start: () => void) {
		this.lastTool = { icon: ic, text, start };
		this.syncRepeat();
	}

	/** The "Again" chip: shows the last tool by name, hidden until one has been used. */
	private syncRepeat() {
		const b = this.repeatBtn;
		if (!b) return;
		const t = this.lastTool;
		b.toggleClass("is-hidden", !t);
		if (!t) return;
		const name = t.text.split(/ \(|: /)[0];
		b.empty();
		icon(el("span", { cls: "universeview-chip-icon" }, b), t.icon);
		el("span", { text: `Again: ${name.length > 26 ? `${name.slice(0, 25)}…` : name}` }, b);
		b.title = `Repeat: ${t.text}`;
		b.setAttribute("aria-label", b.title);
	}

	private syncToolButtons() {
		const mode = this.renderer?.currentMode ?? "none";
		// Several tools share a menu button: it's lit if any of them is running.
		const lit = new Set<HTMLElement>();
		for (const [m, b] of this.toolButtons) if (mode === m || (m === "paint" && mode === "edit")) lit.add(b);
		for (const b of new Set(this.toolButtons.values())) setPressed(b, lit.has(b));
		if (this.placeBtn) setPressed(this.placeBtn, this.placing);
	}

	private setPlacing(on: boolean) {
		if (on) this.renderer?.endMode();
		this.placing = on;
		this.renderer?.setPlacing(on);
		this.syncToolButtons();
		this.banner?.remove();
		if (on) {
			this.banner = el("div", { cls: "universeview-map-banner", text: "Click the map to place a note there · Esc to cancel" }, this.body);
			this.containerEl.tabIndex = -1;
			this.containerEl.focus();
		}
	}

	protected onOpenExtra() {
		this.registerDomEvent(this.containerEl, "keydown", (evt) => {
			if (evt.key === "Escape" && this.placing) {
				this.pendingPlace = undefined;
				this.setPlacing(false);
			}
		});
		this.registerEvent(this.app.workspace.on("universeview:history-changed" as "quit", () => this.syncUndo()));
	}

	private undoBtn?: HTMLElement;
	private redoBtn?: HTMLElement;

	private syncUndo() {
		if (!this.undoBtn) return;
		const label = this.plugin.undoLabel;
		this.undoBtn.toggleClass("is-disabled", !label);
		this.undoBtn.title = label ? `Undo: ${label}${keyNote(this.plugin, "undo")}` : "Nothing to undo";
		this.undoBtn.setAttribute("aria-label", this.undoBtn.title);
		const redo = this.plugin.redoLabel;
		this.redoBtn?.toggleClass("is-disabled", !redo);
		if (this.redoBtn) this.redoBtn.title = redo ? `Redo: ${redo}${keyNote(this.plugin, "redo")}` : "Nothing to redo";
		this.redoBtn?.setAttribute("aria-label", this.redoBtn.title);
	}

	private placeAt(pos: [number, number]) {
		this.setPlacing(false);
		const mapKey = this.options.map;
		const pending = this.pendingPlace;
		this.pendingPlace = undefined;
		if (pending) {
			const name = this.plugin.index.get(pending)?.name ?? pending;
			void this.plugin.setPlacePosition(pending, mapKey, pos, this.renderer?.imageHeightPx).then(() => new Notice(`Placed ${name}`));
			return;
		}
		new EntityPickerModal(
			this.plugin,
			["place", "culture"],
			(e) => {
				void this.plugin.setPlacePosition(e.key, mapKey, pos, this.renderer?.imageHeightPx).then(() => new Notice(`Placed ${e.name}`));
			},
			"Which place or realm is here? (Esc, then use “New place” to create one)",
		).open();
	}

	private fillToolbar() {
		this.rebuildToolbar((s) => {
			const o = this.options;
			const idx = this.plugin.index;
			const left = s.subject;
			const maps: [string, string][] = [[WORLD_MAP, "World map"], ...idx.all("map").map((m) => [m.key, m.name] as [string, string])];
			this.mapsShown = this.mapList();
			dropdown(left, maps, o.map, (v) => {
				o.map = v;
				// Fill only exists on image maps, so the tools change with the map.
				this.fillToolbar();
				this.update();
			}, "Map");
			this.entityPicker(left, ["place", "culture"], undefined, "Find a place…", (k) => {
				if (k) this.focus(k);
			});
			// Through someone's eyes: started from ⋯, shown here only while on, so it can be seen and changed or stopped.
			if (o.trace || o.pov) {
				const nameOf = (k?: string) => (k ? idx.get(k)?.name ?? k : "");
				const lens = el("button", { cls: "universeview-chip universeview-overlay-btn is-active", attr: { "aria-haspopup": "menu", title: "Trace someone's journey, or show the map as one person knows it" } }, left);
				icon(el("span", { cls: "universeview-chip-icon" }, lens), o.pov ? "eye" : "footprints");
				el("span", { text: o.trace ? `Journey: ${nameOf(o.trace)}` : `Seen by ${nameOf(o.pov)}` }, lens);
				if (o.trace && o.pov) el("span", { cls: "universeview-chip-count", text: `seen by ${nameOf(o.pov)}` }, lens);
				lens.addEventListener("click", (evt) => {
					const menu = uvMenu();
					this.lensMenu(menu);
					menu.showAtMouseEvent(evt);
				});
			}
			// The place the map is narrowed to (with everything inside it): click to show every place again.
			if (o.within) {
				const only = el("button", { cls: "universeview-chip is-active", attr: { "aria-label": `Only in ${idx.get(o.within)?.name ?? "a place"}: click to clear` } }, left);
				icon(el("span", { cls: "universeview-chip-icon" }, only), "map-pin");
				el("span", { text: `In ${idx.get(o.within)?.name ?? "a place"}` }, only);
				only.addEventListener("click", () => {
					o.within = undefined;
					this.fillToolbar();
					this.update();
				});
			}
			// A toolbar drawn again makes a new slider: the old one stops and leaves the clock.
			this.slider?.destroy();
			this.slider = new TimeSlider(
				s.time,
				this.plugin,
				// An image map belongs to one world, so its calendar labels the slider.
				() => (o.map !== WORLD_MAP ? idx.get(o.map)?.calendar : undefined) ?? idx.dominantCalendar(o.folder),
				// The map note's own folder (a "Maps" folder, often) says nothing about which world's dates to span.
				() => o.folder || undefined,
				o.at,
				(day) => {
					const same = idx.timeStep(day) === idx.timeStep(o.at);
					o.at = day;
					// Nothing on the map changes between these two days: keep what's drawn.
					// Between two changes nothing is redrawn, except what travels with the date: journeys and people.
					if (same) {
						this.timeOnly();
						this.renderer?.redrawMoving();
					} else this.update();
				},
				["event", "place", "culture"],
			);
			optionsButton(s.options, () => this.lookOptions());
			const labelled = (parent: HTMLElement, iconName: string, label: string, title: string, menu: boolean) => {
				const b = el("button", { cls: "universeview-chip" + (menu ? " universeview-tool-menu" : ""), attr: { title, "aria-label": title } }, parent);
				icon(el("span", { cls: "universeview-chip-icon" }, b), iconName);
				el("span", { text: label }, b);
				if (menu) icon(el("span", { cls: "uv-chip-caret" }, b), "chevron-down");
				return b;
			};
			this.toolButtons.clear();
			const image = o.map !== WORLD_MAP;
			this.makingShown = this.plugin.moduleOn(MAPMAKING_MODULE);
			const making = image && this.makingShown;
			// Everything that makes or changes the map, in one panel of picture tiles (what used to be the Draw and From image menus).
			const create: CreateTile[] = [
				{ section: "Places", mode: undefined, icon: "map-pin-plus", label: "Place a pin", hint: "An existing place: click where it goes", start: () => this.setPlacing(true) },
				{ section: "Places", mode: undefined, icon: "plus", label: "New place", hint: "A new place note, then its pin", start: () => this.plugin.createEntityPrompt({ type: "place", map: o.map !== WORLD_MAP ? idx.get(o.map)?.name : undefined }) },
				{
					section: "Places", mode: undefined, icon: "move", label: "Move pins", hint: "Drag them; positions are saved", toggle: () => !!o.editable,
					start: () => {
						o.editable = !o.editable;
						// Marker drag state is fixed at creation, so rebuild the pins.
						this.update();
					},
				},
				{ section: "Lands", mode: "lands", icon: "brush", label: "Paint", hint: "Give lands to a holder, at the date", start: () => this.openPaint("brush", "lands") },
				{ section: "Lands", mode: undefined, icon: "land-plot", label: "Change borders", hint: "Hand lands to a new holder on a date", start: () => void this.plugin.runAction("change-borders") },
				{ section: "Lands", mode: "paint", icon: "paintbrush", label: "Draw an area", hint: "Click corners or drag round a land", start: () => this.openPaint("lasso", "area") },
				...(image ? [
					{ section: "Lands", mode: "fill", icon: "paint-bucket", label: "Fill", hint: "Up to the picture's coasts and borders", start: () => this.openPaint("bucket", "area") },
					{ section: "Lands", mode: "import", icon: "image-down", label: "From colours", hint: "Borders from a coloured political map", start: () => void this.renderer?.importColours() },
					{ section: "Lands", mode: "borders", icon: "land-plot", label: "From seats", hint: "Share the land between groups' seats", start: () => void this.renderer?.startBorders() },
				] as CreateTile[] : []),
				...(making ? [
					{ section: "Map making", mode: "cover", icon: "trees", label: "Land cover", hint: "Forest, desert, mountains…", start: () => this.renderer?.startCover() },
					{ section: "Map making", mode: "lettering", icon: "type", label: "Names", hint: "Seas, ranges, regions", start: () => this.renderer?.startLettering() },
					{ section: "Map making", mode: "markers", icon: "map-pin-plus", label: "Markers", hint: "Ruins, mines, shrines, ports…", start: () => this.renderer?.startMarkers() },
					{ section: "Map making", mode: undefined, icon: "swatch-book", label: "Cover from colours", hint: "Read the picture's colours", start: () => void this.renderer?.importCover() },
					{ section: "Map making", mode: "symbols", icon: "scan-eye", label: "Find all like this", hint: "Box one symbol, find the rest", start: () => void this.renderer?.startSymbols() },
				] as CreateTile[] : []),
				{ section: "Lines and notes", mode: "route", icon: "route", label: "Route", hint: "A road, river or sea lane", start: () => new EntityPickerModal(this.plugin, undefined, (e) => this.renderer?.startRoute(e.key), "Whose route? (a realm's road, a trade company, a person's journey…)").open() },
				{ section: "Lines and notes", mode: "notes", icon: "sticky-note", label: "Map notes", hint: "Sticky notes, arrows, lines", start: () => this.renderer?.startAnnotate() },
				...(image ? [
					{ section: "Lines and notes", mode: "coast", icon: "waves", label: "Find coasts", hint: "As areas or lines", start: () => void this.renderer?.startCoast() },
					{ section: "Lines and notes", mode: "trace", icon: "spline", label: "Trace roads", hint: "Roads and rivers as routes", start: () => void this.renderer?.startTraceLines() },
				] as CreateTile[] : []),
				{ section: "Tidy", mode: "erase", icon: "box-select", label: "Erase in a box", hint: "Lines, notes, painted areas", start: () => this.renderer?.startErase() },
				{ section: "Tidy", mode: "check", icon: "shield-check", label: "Check borders", hint: "Overlaps, gaps, stray pieces", start: () => void this.renderer?.checkBorders(!this.renderer.checkingBorders) },
			];
			// One Create button for everything that makes or changes the map; it stays lit while one of its tools
			// (or a Travel tool from ⋯) runs, and a click then stops that tool.
			const createBtn = labelled(s.create, "pencil-ruler", "Create", "Create: places, lands, land cover, names, markers, routes, notes", true);
			createBtn.addEventListener("click", () => {
				const running = this.renderer?.currentMode;
				if (running && this.toolButtons.has(running)) return this.renderer?.endMode();
				this.toggleCreatePanel(createBtn, create);
			});
			for (const t of create) if (t.mode) this.toolButtons.set(t.mode, createBtn);
			for (const [m] of this.travelTools()) this.toolButtons.set(m, createBtn);
			// One click to use the last tool again (hidden until a tool has been used).
			this.repeatBtn = labelled(s.create, "rotate-cw", "Again", "Repeat the last tool", false);
			this.repeatBtn.addEventListener("click", () => {
				if (this.renderer?.currentMode && this.renderer.currentMode !== "none") return this.renderer.endMode();
				if (this.placing) this.setPlacing(false);
				this.lastTool?.start();
			});
			this.syncRepeat();
			// Placing a pin starts from the Create panel; the Create button stays lit while it's on.
			this.placeBtn = createBtn;
			this.syncToolButtons();
			this.undoBtn = iconButton(s.history, "undo-2", "Undo", () => void this.plugin.undo());
			this.redoBtn = iconButton(s.history, "redo-2", "Redo", () => void this.plugin.redo());
			this.syncUndo();
			iconButton(s.zoom, "maximize", "Fit everything", () => this.renderer?.fit());
		});
	}

	/** Measure, plan a journey, how far in a day: in ⋯, under Travel. */
	private travelTools(): [MapMode, string, string, () => void][] {
		const pickPlace = (title: string, run: (key: string, name: string) => void) => new EntityPickerModal(this.plugin, ["place"], (p) => run(p.key, p.name), title).open();
		return [
			["measure", "ruler", "Measure distance and travel time", () => this.renderer?.startMeasure()],
			["journey", "navigation", "Plan a journey along roads, rivers and sea lanes", () => pickPlace("Journey from which place?", (k) => this.renderer?.journeyFrom(k))],
			["rings", "radar", "Rings of 1, 3, 7 and 14 days' travel around a place", () => pickPlace("Rings around which place?", (k, name) => {
				const ll = this.renderer?.latLngOf(k);
				if (ll) this.renderer?.startRings(ll, name);
				else new Notice(`${name} isn't on this map.`);
			})],
		];
	}

	/** Through someone's eyes: the journey they made, or the map as only they know it (fog of war). */
	private lensMenu(menu: Menu) {
		const o = this.options;
		const nameOf = (k?: string) => (k ? this.plugin.index.get(k)?.name ?? k : "");
		const pick = (title: string, set: (k: string) => void) => new EntityPickerModal(this.plugin, title.includes("journey") ? ["person", "object"] : ["person"], (p) => {
			set(p.key);
			this.fillToolbar();
			this.update();
		}, title).open();
		menu.addItem((i) => i.setTitle(o.trace ? `Trace another journey (now ${nameOf(o.trace)})…` : "Trace a journey (a person or an object)…").setIcon("footprints").onClick(() => pick("Whose or which object's journey?", (k) => (o.trace = k))));
		menu.addItem((i) => i.setTitle(o.pov ? `Seen by someone else (now ${nameOf(o.pov)})…` : "Seen by… (only what they know)").setIcon("eye").onClick(() => pick("The map as who knows it?", (k) => (o.pov = k))));
		if (o.trace) menu.addItem((i) => i.setTitle("Stop tracing").setIcon("x").onClick(() => {
			o.trace = undefined;
			this.fillToolbar();
			this.update();
		}));
		if (o.pov) menu.addItem((i) => i.setTitle("Show everything again").setIcon("eye-off").onClick(() => {
			o.pov = undefined;
			this.fillToolbar();
			this.update();
		}));
	}

	/** The map's own entries at the top of ⋯: Travel and the person lens. */
	protected moreMenu(menu: Menu) {
		addSubmenu(menu, "Travel", "navigation", (m) => {
			for (const [, ic, text, start] of this.travelTools()) m.addItem((i) => i.setTitle(text).setIcon(ic).onClick(() => {
				if (this.placing) this.setPlacing(false);
				this.rememberTool(ic, text, start);
				start();
			}));
		});
		this.lensMenu(menu);
	}

	/** The Options panel: map mode and style, colours, and what is drawn, in groups. */
	private lookOptions(): OptionEntry[] {
		const o = this.options;
		const colorBy: [string, string][] = [["realm", "By realm"], ["liege", `By ${relOne("liege")}`], ["house", `By ${GROUP_KINDS.house.label.toLowerCase()}`], ["culture", "By group"], ["category", "By kind"], ["type", "One colour"]];
		const shades: [string, string][] = [["", "Their own colours"], ...STAT_NAMES.map(([k, l]) => [k, `Shaded by ${l.toLowerCase()}`] as [string, string])];
		const tierLevels: [string, string][] = [["", "By zoom"], ...[1, 2, 3, 4, 5].map((t): [string, string] => [String(t), tierName(t, true)]), ["9", "Every land"]];
		const overlays: [keyof MapOptions, string, string][] = [
			["showPins", "Places", "Pins for places"],
			["showLabels", "Place names", "Names next to the pins"],
			["showTerritories", "Territories", "Painted realms and regions"],
			["tiers", "Realm tiers", `Realms show whole from afar and split into their ${tierName(3, true).toLowerCase()} and ${tierName(4, true).toLowerCase()} as you zoom in (or double-click them); a click picks one`],
			["fadeSmall", "Fade small areas when zoomed out", "Without realm tiers: provinces and small regions fade away when zoomed out (size in Settings)"],
			["showRoutes", "Routes", "Roads, rivers and sea lanes"],
			["heatmap", "Event heat map", "A glow where events happened (follows the time slider)"],
			["showMovements", "Campaigns and migrations", "Arrows for wars, campaigns, migrations and voyages across several places"],
			["showPeople", "People at this date", "Where each person is on the time slider's date: at an event, on the road, or at home (their residence). Needs a date set on the slider"],
			["showWars", "Battles", "Crossed swords where battles were fought, coloured by who won, joined by their war's campaign (follows the time slider)"],
			["showNotes", "Map notes", "Your sticky notes, arrows and lines"],
			...(this.plugin.moduleOn("flags") || this.plugin.moduleOn("arms") ? ([["showFlags", "Flags on the map", "Each realm shown whole flies its flag (or its arms) over its land, as designed in the forge"]] as [keyof MapOptions, string, string][]) : []),
			["showRanking", "Realm ranking", "A panel ranking the realms on this map by land, people living there, places or notables (follows the time slider); click one to go there"],
			...(o.map !== WORLD_MAP && this.plugin.moduleOn(MAPMAKING_MODULE) ? ([
				["showCover", "Land cover", "Forest, desert, mountains… painted over the map"],
				["coverSymbols", "Land cover symbols", "Trees, peaks and dunes drawn in the land cover"],
				["showLettering", "Names of seas and ranges", "The names drawn with the Names tool"],
				["showMarkers", "Markers", "Ruins, mines, shrines… placed with the Markers tool"],
			] as [keyof MapOptions, string, string][]) : []),
			...(o.paint === "culture" || o.paint === "faith" ? ([["groupBorders", o.paint === "culture" ? "Borders between cultures" : "Borders between faiths", "A line round each group's lands where it meets another"]] as [keyof MapOptions, string, string][]) : []),
			["useLayers", "Zoom layers", "Small places appear as you zoom in"],
			["cluster", "Group crowded pins", "When zoomed out, pins close together merge into a numbered bubble"],
			["photoPins", "Photos in pins", "Places with a picture show it in their pin"],
		];
		const isOn = (k: keyof MapOptions) => (k === "heatmap" || k === "photoPins" || k === "showPeople" ? !!o[k] : o[k] !== false);
		const by = o.colorBy ?? this.plugin.settings.pinColorBy;
		// The folder the map is narrowed to: an option, not a toolbar control (one row up there).
		const folders = this.plugin.index.topFolders();
		return [
			{ type: "heading", label: "Map" },
			...(folders.length >= 2 ? [{ type: "choice" as const, label: "Folder", options: [["", "All folders"], ...folders.map((f) => [f, f] as [string, string])] as [string, string][], get: () => o.folder ?? "", set: (v: string) => { o.folder = v || undefined; this.slider?.updateRange(); this.update(); }, hint: "Show only what is in this folder" }] : []),
			...(o.paint === "house" || o.paint === "culture" || o.paint === "faith" ? [{ type: "choice" as const, label: "Coloured by", options: [["smallest", "Smallest areas"], ["ruled", "As they are ruled"]] as [string, string][], get: () => (o.smallest === false ? "ruled" : "smallest"), set: (v: string) => { o.smallest = v === "ruled" ? false : undefined; this.update(); }, hint: "Smallest areas shows each one's own house, or its own mix of people, as wide a stripe as their part" }] : []),
			{ type: "choice", label: "Map mode", options: paintModes().map(([k, label]) => [k, label] as [string, string]), get: () => o.paint ?? "realm", set: (v) => { o.paint = v as MapOptions["paint"]; this.update(); }, hint: "What the lands are coloured by" },
			{ type: "choice", label: "Map style", options: [["strategy", "Strategy"], ["atlas", "Atlas"]], get: () => o.style ?? "strategy", set: (v) => { o.style = v as "strategy" | "atlas"; this.update(); }, hint: "Strategy: solid realms, bold borders, names across the land. Atlas: light colours, every area outlined and named" },
			{ type: "heading", label: "Colours" },
			{ type: "choice", label: "Pins", options: colorBy, get: () => (by === "region" ? "realm" : by), set: (v) => { o.colorBy = v as PinColorBy; o.hidden = []; this.update(); } },
			{ type: "choice", label: "Realms", options: shades, get: () => o.shadeBy ?? "", set: (v) => { o.shadeBy = (v || undefined) as StatKey | undefined; this.update(); } },
			{ type: "choice", label: "Realm tiers", options: tierLevels, get: () => (o.tierLevel ? String(o.tierLevel) : ""), set: (v) => { o.tierLevel = v ? Number(v) : undefined; this.update(); } },
			{ type: "heading", label: "Show on the map" },
			...overlays.map(([k, label, hint]): OptionEntry => ({ type: "toggle", label, hint, get: () => isOn(k), set: (v) => { (o as unknown as Record<string, boolean>)[k] = v; this.update(); } })),
			{
				type: "action", label: o.within ? `Only in ${this.plugin.index.get(o.within)?.name ?? "a place"}: change…` : "Only in a place…", icon: "map-pin",
				run: () => new EntityPickerModal(this.plugin, ["place"], (place) => {
					o.within = place.key;
					this.fillToolbar();
					this.update();
					this.renderer?.focusOn(place.key);
				}, "Only what is in or under which place?").open(),
			},
			...(o.within ? [{ type: "action", label: "Show every place", icon: "x", run: () => { o.within = undefined; this.fillToolbar(); this.update(); } } as OptionEntry] : []),
			{ type: "action", label: "Put pins in their lands…", icon: "map-pinned", run: () => this.renderer?.placePinsInLands() },
			{ type: "toggle", label: "Only places with events", get: () => !!o.onlyWithEvents, set: (v) => { o.onlyWithEvents = v; this.update(); } },
			{ type: "heading", label: "View" },
			{
				type: "choice", tiles: true, label: "Tool panels", options: [["theme", "Game style, in the theme's look"], ["ink", "Game style, ink"], ["parchment", "Game style, parchment"], ["plain", "Obsidian style"]],
				get: () => (this.plugin.settings.mapToolStyle === "plain" ? "plain" : this.plugin.settings.mapHudTone ?? "theme"),
				set: (v) => {
					this.plugin.settings.mapToolStyle = v === "plain" ? "plain" : "hud";
					if (v !== "plain") this.plugin.settings.mapHudTone = v as "theme" | "ink" | "parchment";
					this.plugin.applyMapToolStyle();
					void this.plugin.saveSettings();
				},
				hint: "How the land palette, the map key and each tool's controls look: docked game-style panels, or plain bars in Obsidian's colours (also in Settings › Map tools)",
			},
			{ type: "toggle", label: "Compare with a second map", get: () => !!this.compare, set: (v) => this.toggleCompare(v), hint: "A second map beside this one: another map, or another date" },
		];
	}

	private createPanel?: HTMLElement;

	/**
	 * The Create panel: every tool that makes or changes the map as a picture tile, in sections, under the
	 * Create button. A tile starts its tool and the panel closes; Escape or a click elsewhere closes it too.
	 */
	private toggleCreatePanel(anchor: HTMLElement, items: CreateTile[]) {
		if (this.createPanel) return this.closeCreatePanel();
		const panel = (this.createPanel = toolPanel(this.contentEl, { cls: "uv-create", float: true, label: "Create" }));
		this.contentEl.addClass("uv-has-create");
		const a = anchor.getBoundingClientRect();
		const host = this.contentEl.getBoundingClientRect();
		panel.style.setProperty("--top", `${a.bottom - host.top + 6}px`);
		// Under the button, but never past the view's left edge in a narrow window.
		panel.style.setProperty("--right", `${Math.max(8, Math.min(host.right - a.right, host.width - panel.offsetWidth - 8))}px`);
		const running = this.renderer?.currentMode;
		for (const section of [...new Set(items.map((t) => t.section))]) {
			const grid = panelSection(panel, section);
			for (const t of items.filter((x) => x.section === section)) {
				panelTile(grid, {
					icon: t.icon,
					label: t.label,
					hint: t.hint,
					on: t.toggle ? t.toggle() : !!t.mode && t.mode === running,
					run: () => {
						this.closeCreatePanel();
						if (this.placing) this.setPlacing(false);
						if (!t.toggle) this.rememberTool(t.icon, t.label, t.start);
						t.start();
					},
				});
			}
		}
		const outside = (evt: MouseEvent) => {
			if (!panel.contains(evt.target as Node) && !anchor.contains(evt.target as Node)) this.closeCreatePanel();
		};
		const esc = (evt: KeyboardEvent) => {
			if (evt.key === "Escape") this.closeCreatePanel();
		};
		window.setTimeout(() => panel.doc.addEventListener("pointerdown", outside, true), 0);
		panel.doc.addEventListener("keydown", esc, true);
		this.closeCreate = () => {
			panel.doc.removeEventListener("pointerdown", outside, true);
			panel.doc.removeEventListener("keydown", esc, true);
		};
		(panel.querySelector("button") as HTMLElement | null)?.focus();
	}

	private closeCreate?: () => void;
	private closeCreatePanel() {
		this.closeCreate?.();
		this.closeCreate = undefined;
		this.createPanel?.remove();
		this.createPanel = undefined;
		this.contentEl.removeClass("uv-has-create");
	}

	/** Opens Paint mode with a tool picked (the Create tiles, and the land palette action). */
	private openPaint(tool: "brush" | "bucket" | "lasso", target: "lands" | "area") {
		if (!this.modes) return;
		this.modes.paint.tool = tool;
		this.modes.paint.target = target;
		this.modes.show("paint");
	}
	/** Whether Map making was on when the toolbar was built: switching the module rebuilds it. */
	private makingShown?: boolean;
	/** The maps the picker was filled with: filled before the notes are read, it would stay empty. */
	private mapsShown = "";

	private mapList(): string {
		return this.plugin.index.all("map").map((m) => `${m.key}:${m.name}`).join("|");
	}
	protected onIndexChanged() {
		if (TIMED) mark("map.indexChanged");
		this.indexBatch();
	}

	/** Notes saved together (a stroke, a batch edit) arrive one by one: one redraw for all of them. */
	private indexBatch = coalesce(
		() => this.indexSettled(),
		(fire) => window.setTimeout(fire, 30),
	);

	private indexSettled() {
		if (!this.renderer) return;
		if (this.mapList() !== this.mapsShown || (this.makingShown !== undefined && this.plugin.moduleOn(MAPMAKING_MODULE) !== this.makingShown)) this.fillToolbar();
		this.slider?.updateRange();
		void this.renderer?.refresh();
	}

	async onClose() {
		this.closeCreatePanel();
		this.modes?.destroy();
		this.slider?.destroy();
		this.toggleCompare(false);
		this.renderer?.destroy();
	}

	/** Opens the land palette (the land-palette action); false while the map is still loading. */
	openPalette(): boolean {
		if (!this.renderer) return false;
		if (this.modes?.mode !== "paint") this.openPaint("brush", "lands");
		return true;
	}

	/** Starts the border check (the check-borders action); false while the map is still loading. */
	startBorderCheck(): boolean {
		if (!this.renderer) return false;
		if (!this.renderer.checkingBorders) void this.renderer.checkBorders(true);
		return true;
	}
}
