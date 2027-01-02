import { roll } from "../../ui/clockchip";
import * as L from "leaflet";
import { Notice } from "obsidian";
import { mapChangeDays, nextChange } from "../../index/timesteps";
import { warTicks } from "../../index/peace";
import { battlesOf, occupationsByLand, warOf } from "../../index/wars";
import { TimeSlider } from "../../views/base";
import { formatDay } from "../../dates/parser";
import type UniverseViewPlugin from "../../main";
import { panelHead, panelSection, panelTile, toolPanel } from "../../ui/toolpanel";
import { BorderChangeModal } from "../../ui/BorderChangeModal";
import { areaAt, liveArea } from "../../index/outlines";
import { keyFor, type MapKeyId } from "../../index/mapkeys";
import { MapKeysModal } from "../../ui/MapKeysModal";
import { showClockMenu } from "../../ui/clockchip";
import { el, entityColor, icon, setPressed } from "../common";
import { spacePan } from "./spacepan";
import { holderLane } from "./holderlane";
import { landLanes, laneDays } from "./landlanes";
import type { MapRenderer } from "./renderer";
import { selectTool, tileTools } from "./tools/modes";
import { paintTool, type PaintState } from "./tools/provinces";
import type { MapOptions } from "./shared";

export type ModeId = "select" | "paint" | "shape" | "draw" | "pins" | "travel";

/** One of the map's modes (spec 10.4): a letter, an icon, a panel, and what it does while it's the mode. */
export interface MapTool {
	id: ModeId;
	/** The key that enters it. */
	letter: string;
	icon: string;
	label: string;
	/** Changes made in this mode are dated: the date strip shows. */
	dated?: boolean;
	/** Fills the panel and starts whatever the mode runs on the map. */
	open(panel: HTMLElement): void;
	close?(): void;
	/** A key pressed while the mode is on; true when used. */
	onKey?(key: string): boolean;
}

/** What the host needs from the map view. */
export interface HostEnv {
	plugin: UniverseViewPlugin;
	renderer: () => MapRenderer | undefined;
	options: () => MapOptions;
	calendar: () => string;
	/** Starts or stops "click the map to place a pin". */
	setPlacing: (on: boolean) => void;
	/** Redraws the map after an option changed. */
	update: () => void;
	/** The view: marked while the date strip is up, so the toolbar's own date slider steps aside. */
	view: HTMLElement;
}

/**
 * The mode rail, the one tool panel, the shared keys and the date strip. It lives on the map's root; the
 * view owns it.
 */
export class ModeHost {
	mode: ModeId = "select";
	/** The land last clicked, which the modes act on. */
	land?: { key: string; n: number };
	private tools: MapTool[];
	/** What Paint remembers: its tool and who it paints for. */
	readonly paint: PaintState;
	private rail: HTMLElement;
	private panel?: HTMLElement;
	private strip: HTMLElement;
	private dateBox: HTMLInputElement;
	private slider: TimeSlider;
	/** The paint mode's part of the date line: the event a change goes in. */
	eventSlot: HTMLElement;
	private stripRow: HTMLElement;
	private offClock: () => void;
	private offAlt: () => void;
	/** Lands gathered with Ctrl+Shift-click, and their panel. */
	private many = new Set<string>();
	private manyPanel?: HTMLElement;
	/** The outlines as they stood before the last change, while "Before" is held. */
	private ghost?: L.LayerGroup;
	private joined = false;
	/** The land or group whose card is up in Select. */
	private sel?: string;

	constructor(readonly env: HostEnv, private root: HTMLElement) {
		const paint = paintTool(this);
		this.paint = paint.state;
		this.tools = [selectTool(), paint, ...tileTools(this)];
		root.addClass("has-rail");
		this.rail = el("div", { cls: "uv-rail", attr: { role: "toolbar", "aria-label": "Map modes" } }, root);
		for (const t of this.tools) {
			const b = el("button", { cls: "clickable-icon uv-rail-btn", attr: { "data-mode": t.id, "data-tooltip-position": "right" } }, this.rail);
			icon(b, t.icon);
			b.addEventListener("click", () => this.show(t.id));
		}
		const keys = el("button", { cls: "clickable-icon uv-rail-keys", attr: { "aria-label": "Shortcut keys…", "data-tooltip-position": "right" } }, this.rail);
		icon(keys, "keyboard");
		keys.addEventListener("click", () => new MapKeysModal(env.plugin, () => this.labelRail()).open());
		// The story clock's plate, top right like a strategy game's date: date, steps, play and speed; the rest unfolds from the date.
		this.strip = el("div", { cls: "uv-strip uv-tp is-float universeview-scope" }, root);
		const row = (this.stripRow = el("div", { cls: "uv-strip-row" }, this.strip));
		this.dateBox = el("input", { cls: "uv-strip-date", attr: { type: "text", placeholder: "No date", "aria-label": "Date: type any date, or leave empty for all time", spellcheck: "false" } }, row);
		this.dateBox.addEventListener("change", () => this.typeDate(this.dateBox.value));
		// The one clock menu (set a date, jump between events, play, step, saved moments), the same as in every other view.
		const menuBtn = el("button", { cls: "clickable-icon uv-strip-menu", attr: { "aria-label": "Story clock: date menu" } }, row);
		icon(menuBtn, "clock");
		menuBtn.addEventListener("click", (evt) => showClockMenu(env.plugin, evt));
		const step = (dir: 1 | -1, ic: string, label: string) => {
			const b = el("button", { cls: "clickable-icon uv-strip-step", attr: { "aria-label": label, "data-step": String(dir) } }, row);
			icon(b, ic);
			b.addEventListener("click", () => this.stepChange(dir));
		};
		step(-1, "chevron-left", "Previous change (,)");
		step(1, "chevron-right", "Next change (.)");
		const more = el("button", { cls: "clickable-icon uv-strip-more", attr: { "aria-label": "More of the clock: the slider, Before and Every era", "aria-expanded": "false" } }, row);
		icon(more, "chevrons-up-down");
		more.addEventListener("click", () => {
			const open = !this.strip.hasClass("is-open");
			this.strip.toggleClass("is-open", open);
			more.setAttribute("aria-expanded", String(open));
		});
		this.slider = new TimeSlider(row, env.plugin, env.calendar, () => env.options().folder || undefined, env.options().at, () => undefined, ["event", "place", "culture"]);
		const before = el("button", { cls: "universeview-chip uv-strip-before", text: "Before", attr: { "aria-label": "Hold to see the outlines as they were before the last change (or hold O)" } }, row);
		before.addEventListener("pointerdown", () => this.showBefore(true));
		for (const end of ["pointerup", "pointerleave", "pointercancel"]) before.addEventListener(end, () => this.showBefore(false));
		this.eventSlot = el("span", { cls: "uv-strip-event" }, row);
		// The pen: with a date, outline edits start then. "Every era" (or Alt held) changes them in every era instead.
		const eras = el("button", { cls: "universeview-chip is-toggle uv-strip-eras", text: "Every era", attr: { "aria-label": "Outline edits change every era, not only from this date (or hold Alt)" } }, row);
		let sticky = false;
		const setEras = (on: boolean) => (env.plugin.allEras = on);
		eras.addEventListener("click", () => {
			sticky = !sticky;
			setPressed(eras, sticky);
			setEras(sticky);
		});
		this.labelRail();
		const onAlt = (evt: KeyboardEvent) => {
			if (evt.type === "keyup" && evt.key.toLowerCase() === keyFor(env.plugin.settings.mapKeys, "before")) this.showBefore(false);
			if (evt.key === "Alt") setEras(evt.type === "keydown" || sticky);
		};
		const doc = root.doc;
		doc.addEventListener("keydown", onAlt, true);
		doc.addEventListener("keyup", onAlt, true);
		this.offAlt = () => {
			doc.removeEventListener("keydown", onAlt, true);
			doc.removeEventListener("keyup", onAlt, true);
			setEras(false);
		};
		for (const box of [this.rail, this.strip]) {
			L.DomEvent.disableClickPropagation(box);
			L.DomEvent.disableScrollPropagation(box);
		}
		// The view's own date follows the clock a moment after it: read the clock.
		this.offClock = env.plugin.clock.on(() => {
			this.syncDate();
			this.current.onKey?.("date");
			this.drawLane();
		});
		// One clock on the map: the toolbar's steps aside for the plate.
		env.view.addClass("uv-has-strip");
		this.syncRail();
	}

	private get current(): MapTool {
		return this.tools.find((t) => t.id === this.mode)!;
	}

	/** The day changes are written at, or undefined for no date. */
	day(): number | undefined {
		// A map opened from a saved date shows it before the clock has one: paint what the map shows.
		const at = this.env.plugin.clock.get() ?? this.env.options().at;
		return at === undefined ? undefined : Math.floor(at);
	}

	dayText(day: number): string {
		return this.env.plugin.clock.textAt(day) ?? formatDay(day, this.env.plugin.calendars.get(this.env.calendar()));
	}

	/** A date field for the land window: the same story clock as the plate, so "add a holder" and the dated lanes need no trip to it. */
	dateField(parent: HTMLElement): HTMLElement {
		const clock = this.env.plugin.clock;
		const row = el("label", { cls: "uv-lw-date" }, parent);
		el("span", { text: "Date" }, row);
		const box = el("input", { cls: "uv-lw-date-box", attr: { type: "text", placeholder: "No date", "aria-label": "Story clock date" } }, row);
		const fill = () => {
			if (box.doc.activeElement === box) return;
			const day = this.day();
			box.value = day === undefined ? "" : this.dayText(day);
		};
		fill();
		const off = clock.on(() => (row.isConnected ? fill() : off()));
		box.addEventListener("keydown", (evt) => {
			evt.stopPropagation();
			if (evt.key === "Enter") box.blur();
		});
		box.addEventListener("change", () => this.typeDate(box.value));
		box.addEventListener("blur", fill);
		return row;
	}

	/** Enters a mode (again, to redraw its panel). */
	show(id: ModeId) {
		this.leave();
		this.mode = id;
		const t = this.current;
		if (id !== "select") {
			this.env.setPlacing(false);
			this.env.renderer()?.endMode();
			// One window at a time: a mode's panel takes the land window's place.
			this.renderer?.selectRealm(undefined);
			const panel = (this.panel = toolPanel(this.root, { cls: "uv-modepanel", float: true, label: t.label }));
			L.DomEvent.disableClickPropagation(panel);
			L.DomEvent.disableScrollPropagation(panel);
			panelHead(panel, { title: t.label, onClose: () => this.show("select"), closeTip: "Back to Select (Esc)" });
			this.root.addClass("has-modepanel");
		}
		this.syncDate();
		this.syncRail();
		if (this.panel) {
			t.open(this.panel);
			// The event a dated change goes in belongs to the mode, so it sits in the mode's panel, not on the clock.
			this.panel.append(this.eventSlot);
		} else t.open(this.root);
		this.drawLane();
	}

	private leave() {
		this.current.close?.();
		this.eventSlot.empty();
		this.stripRow.append(this.eventSlot);
		this.panel?.remove();
		this.panel = undefined;
		this.root.removeClass("has-modepanel");
	}

	/** The marks under the slider, redrawn only when what they come from changed: every date step used to rebuild them. */
	private tickSig = "";

	private syncDate() {
		const day = this.day();
		if (this.dateBox.doc.activeElement !== this.dateBox) {
			const was = this.dateBox.value;
			this.dateBox.value = day === undefined ? "" : this.dayText(day);
			if (was !== this.dateBox.value) roll(this.env.plugin, this.dateBox);
		}
		const sig = [this.env.plugin.index.version, this.mode === "select" ? this.sel ?? "" : "", this.mode === "paint" ? this.paint.war ?? "" : ""].join("|");
		if (sig === this.tickSig) return;
		this.tickSig = sig;
		this.slider.ticks(this.changeDays());
	}

	private typeDate(text: string) {
		const clock = this.env.plugin.clock;
		if (!text.trim()) return clock.set(undefined);
		const read = this.env.plugin.parseDate(text.trim(), this.env.calendar());
		if (!read) {
			new Notice("Couldn't read that date.");
			return this.syncDate();
		}
		clock.set(read.start, undefined, text.trim());
		this.syncDate();
	}

	/** The days something changes: the picked one's own while its card is up, else anything on the map. */
	private changeDays(): number[] {
		const idx = this.env.plugin.index;
		const key = this.mode === "select" ? this.sel : undefined;
		const war = this.mode === "paint" && this.paint.war ? idx.get(this.paint.war) : undefined;
		if (war) {
			// The war's battles and the start and end of each of its occupations, beside the map's own changes.
			const occ = [...occupationsByLand(idx).values()].flat().filter((o) => o.event.key === war.key || warOf(idx, o.event)?.key === war.key);
			return [...new Set([...mapChangeDays(idx.all()), ...warTicks(battlesOf(idx, war), occ)])].sort((a, b) => a - b);
		}
		if (!key) return mapChangeDays(idx.all());
		const touching = idx.all("event").filter((e) => e.transfers?.some((t) => t.land.key === key) || e.occupied?.some((o) => o.land.key === key));
		const own = idx.get(key);
		return mapChangeDays([...(own ? [own] : []), ...touching]);
	}

	private stepChange(dir: 1 | -1) {
		const day = nextChange(this.changeDays(), this.day(), dir);
		if (day === undefined) return void new Notice(dir > 0 ? "No later change." : "No earlier change.");
		this.env.plugin.clock.set(day);
	}

	private syncRail() {
		for (const b of Array.from(this.rail.querySelectorAll<HTMLElement>("[data-mode]"))) setPressed(b, b.dataset.mode === this.mode);
		// The keys can be changed from another window: relabel with the pressed state.
		this.labelRail();
	}

	private labelRail() {
		for (const t of this.tools) this.rail.querySelector(`[data-mode="${t.id}"]`)?.setAttribute("aria-label", `${t.label} (${keyFor(this.env.plugin.settings.mapKeys, t.id).toUpperCase()})`);
		const k = (id: MapKeyId) => keyFor(this.env.plugin.settings.mapKeys, id).toUpperCase();
		const name = (sel: string, text: string) => this.root.querySelector(sel)?.setAttribute("aria-label", text);
		name("[data-step=\"-1\"]", `Previous change (${k("prev")})`);
		name("[data-step=\"1\"]", `Next change (${k("next")})`);
		name(".uv-strip-before", `Hold to see the outlines as they were before the last change (or hold ${k("before")})`);
	}

	/** The map's shared keys: a mode's letter enters it, Esc goes back to Select, the rest are the mode's own. */
	key(evt: KeyboardEvent) {
		if (evt.ctrlKey || evt.metaKey || evt.altKey || evt.defaultPrevented) return;
		if ((evt.target as HTMLElement | null)?.closest?.("input, textarea, select, [contenteditable='true']")) return;
		const key = evt.key === "Escape" ? "escape" : evt.key.toLowerCase();
		if (key === "escape") {
			if (this.mode === "select") return;
			this.show("select");
		} else if (key === keyFor(this.env.plugin.settings.mapKeys, "before")) {
			if (!evt.repeat) this.showBefore(true);
		} else if (key === keyFor(this.env.plugin.settings.mapKeys, "next")) {
			this.stepChange(1);
		} else if (key === keyFor(this.env.plugin.settings.mapKeys, "prev")) {
			this.stepChange(-1);
		} else if (!this.current.onKey?.(key)) {
			const t = this.tools.find((x) => keyFor(this.env.plugin.settings.mapKeys, x.id) === key);
			if (!t) return;
			this.show(t.id);
		}
		evt.preventDefault();
		evt.stopPropagation();
	}

	private showBefore(on: boolean) {
		this.ghost?.remove();
		this.ghost = undefined;
		const mr = this.renderer;
		const day = this.day();
		if (!on || !mr?.map || day === undefined) return;
		const changed = nextChange(this.changeDays(), day + 1, -1);
		if (changed === undefined) return;
		const layer = (this.ghost = L.layerGroup().addTo(mr.map));
		for (const e of this.env.plugin.index.all()) {
			for (const t of e.territories) {
				if ((t.map !== this.env.options().map && t.map !== "*") || t.points.length < 3 || !areaAt(t, changed - 1) || areaAt(t, day)) continue;
				const line = L.polygon(t.points.map((p) => mr.pointToLatLng(p)), { className: "uv-before", fill: false, interactive: false }).addTo(layer);
				(line.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", entityColor(this.env.plugin, e));
			}
		}
		if (!layer.getLayers().length) new Notice("No outline has changed here since the change before.");
	}

	/** Adds or drops a land from the gathered ones, and lists them with what can be done to all of them. */
	gather(key: string) {
		if (!this.many.delete(key)) this.many.add(key);
		this.manyPanel?.remove();
		this.manyPanel = undefined;
		if (!this.many.size) return;
		// One window at a time: the gathered lands take the land window's place.
		this.renderer?.selectRealm(undefined);
		const idx = this.env.plugin.index;
		const panel = (this.manyPanel = toolPanel(this.root, { cls: "uv-many", float: true, label: "Gathered lands" }));
		L.DomEvent.disableClickPropagation(panel);
		const clear = () => {
			this.many.clear();
			this.manyPanel?.remove();
			this.manyPanel = undefined;
		};
		panelHead(panel, { title: `${this.many.size} gathered`, sub: [...this.many].map((k) => idx.get(k)?.name ?? k).join(", "), onClose: clear, closeTip: "Clear" });
		panelTile(panelSection(panel, undefined, "rows"), { icon: "land-plot", label: "Change hands", hint: "Hand them all to a new holder, from a date", run: () => {
			new BorderChangeModal(this.env.plugin, { lands: [...this.many] }).open();
			clear();
		} });
	}

	/** Lets the gathered lands go (a single land's window is opening in their place). */
	closeMany() {
		this.many.clear();
		this.manyPanel?.remove();
		this.manyPanel = undefined;
	}

	/** After a dated edit or a change of date, the picked land's tools move to the outline now showing. */
	private followArea() {
		const mr = this.renderer;
		const e = this.land && this.env.plugin.index.get(this.land.key);
		if (!mr || !this.land || !e) return;
		const n = liveArea(mr.areasHere(e).map((a) => ({ n: a.n, shown: mr.shapeNow(a.t) })), this.land.n);
		if (n === this.land.n) return;
		this.land = n === undefined ? undefined : { key: this.land.key, n };
		if (this.mode === "shape" && mr.mode === "none") this.show("shape");
	}

	/** A land was clicked on the map in Select: the other modes act on it. */
	picked(key: string, n: number) {
		this.land = { key, n };
		// Shape lists the picked land's tools: list them for this one.
		if (this.mode === "shape") this.show("shape");
	}

	/** The card of a land or group came up, or went. */
	selected(key: string | undefined) {
		this.sel = key;
		this.drawLane();
	}

	/** In Select, the picked one's holders (Holders tab) and what it belonged to, its outlines and occupations (History tab), on one scale. */
	private drawLane() {
		if (this.mode !== "select") return;
		const e = this.sel ? this.env.plugin.index.get(this.sel) : undefined;
		const holders = this.root.querySelector<HTMLElement>(".uv-lw-holders");
		const history = this.root.querySelector<HTMLElement>(".uv-lw-history");
		holders?.empty();
		history?.empty();
		if (!e || (e.type !== "place" && e.type !== "culture") || !holders || !history) return;
		landLanes(history, this, e, holderLane(holders, this, e, laneDays(this, e)));
		if (!history.childElementCount) el("p", { cls: "uv-lw-empty", text: "Nothing dated yet. Pick a date above, then paint or reshape to record a change." }, history);
	}

	/** Paint, with this one as who is painted for. */
	paintFor(key: string) {
		this.renderer?.selectRealm(undefined);
		this.paint.owner = key;
		this.paint.target = "lands";
		this.show("paint");
	}

	/** Shape mode on this land: every tool that changes its outline. */
	shape(key: string, n: number) {
		this.land = { key, n };
		this.renderer?.selectRealm(undefined);
		this.show("shape");
	}

	reshape(key: string, n: number) {
		this.shape(key, n);
		this.renderer?.startEdit(key, n);
	}

	private get renderer() {
		return this.env.renderer();
	}

	/** The map was redrawn (another date, a saved change, another map). */
	/** Drops the Space-drag listeners; made on the first draw, once the map exists. */
	private unpan?: () => void;

	/** "3 border problems" on the map, looked for once it has been still for a moment. */
	private issues?: HTMLElement;
	private issueTimer?: number;
	private issueSig = "";
	private issueHidden = 0;

	private lookForProblems() {
		window.clearTimeout(this.issueTimer);
		this.issueTimer = window.setTimeout(() => void (async () => {
			const mr = this.renderer;
			// Looking takes seconds on a map with hundreds of areas: there, only Check borders looks.
			if (!mr?.map || mr.mode !== "none" || mr.checkingBorders || mr.drawnAreas.length > 150) return;
			// Looking holds the screen for a moment: never while the map is moving.
			if (mr.root.hasClass("uv-moving")) return this.lookForProblems();
			const sig = mr.drawnAreas.map((a) => `${a.key}#${a.n}:${a.points.length}:${a.points[0]?.join(",")}:${a.points[a.points.length >> 1]?.join(",")}`).join("|");
			if (sig === this.issueSig) return;
			this.issueSig = sig;
			const count = (await mr.borderIssues())?.issues.length ?? 0;
			if (this.renderer !== mr) return;
			this.issues?.remove();
			this.issues = undefined;
			if (!count || count === this.issueHidden) return;
			const box = (this.issues = el("div", { cls: "uv-issues universeview-scope" }, this.root));
			L.DomEvent.disableClickPropagation(box);
			const open = el("button", { cls: "uv-issues-open", attr: { "aria-label": "Show them and fix them" } }, box);
			// An alert like a strategy game's: the icon and the number; the words are its tooltip.
			open.setAttribute("aria-label", `${count} border problem${count === 1 ? "" : "s"}: show them and fix them`);
			icon(el("span", {}, open), "shield-alert");
			el("span", { text: String(count) }, open);
			open.addEventListener("click", () => {
				box.remove();
				this.issueSig = "";
				void this.renderer?.checkBorders(true);
			});
			const hide = el("button", { cls: "clickable-icon", attr: { "aria-label": "Hide until the number changes" } }, box);
			icon(hide, "x");
			hide.addEventListener("click", () => {
				this.issueHidden = count;
				box.remove();
			});
		})(), 1200);
	}

	private rangeSig = "";

	redrawn() {
		this.unpan ??= spacePan(() => this.renderer);
		// The bar's span comes from the dated notes: a map opened before the index was ready spanned a single year.
		// It reads every note, so only when the notes, the folder or the calendar changed.
		const idx = this.env.plugin.index;
		const rangeSig = `${idx.version}|${this.env.options().folder ?? ""}|${this.env.calendar()}`;
		if (rangeSig !== this.rangeSig) {
			this.rangeSig = rangeSig;
			this.slider.updateRange();
			this.tickSig = "";
		}
		this.syncDate();
		this.lookForProblems();
		// A map opened on a saved date hands it to the story clock, so outline edits are dated from what is shown.
		const at = this.env.options().at;
		if (!this.joined && at !== undefined && this.env.plugin.clock.get() === undefined) this.env.plugin.clock.set(at);
		this.joined = true;
		this.followArea();
		this.syncDate();
		this.current.onKey?.("redrawn");
		this.drawLane();
	}

	destroy() {
		this.leave();
		this.showBefore(false);
		this.unpan?.();
		window.clearTimeout(this.issueTimer);
		this.issues?.remove();
		this.manyPanel?.remove();
		this.offClock();
		this.offAlt();
		this.slider.destroy();
		this.rail.remove();
		this.strip.remove();
		this.env.view.removeClass("uv-has-strip");
	}
}
