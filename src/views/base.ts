import { motionMs } from "../appearance";
import { UndoHistoryModal } from "../ui/undohistory";
import { ShortcutsModal } from "../ui/ShortcutsModal";
import { ItemView, Menu, WorkspaceLeaf, debounce } from "obsidian";
import type UniverseViewPlugin from "../main";
import { openViewpointMenu } from "../ui/viewpointpicker";
import { type Viewpoint } from "../index/viewpoint";
import type { EntityType } from "../types";
import { formatDay } from "../dates/parser";
import { barHeights, heatBins, scaleTicks } from "../index/timebar";
import { nextChange } from "../index/timesteps";
import { stepBy } from "../dates/calendars";
import type { TimeRange } from "../render/timelinerows";
import { rangeOf } from "../index/EntityIndex";
import { renameInState } from "../index/mapmaking";
import { dropdown, el, icon, iconButton, keyNote, pressWithKeys, setPressed, uvMenu } from "../render/common";
import { SLOT_ORDER, groupTools, slotKey, toolsForView, type Slot } from "../ui/slots";
import { foldArrow } from "../ui/fold";
import { isFolded, toggleFolded } from "../ui/foldstate";
import { optionsButton, setOptionsSettingsOpener } from "../render/optionsmenu";
import { t } from "../i18n";
import { clockChip, clockStep, clockText, showClockMenu, stopLapse } from "../ui/clockchip";
import { exportMenu, type ExportExtras } from "../ui/export";
import { EntityInputSuggest } from "../ui/suggest";

/** Shared shell for UniverseView views: a toolbar above a full-size canvas. */
export abstract class UniverseViewBase extends ItemView {
	protected toolbar!: HTMLElement;
	protected toolbarRight!: HTMLElement;
	protected body!: HTMLElement;
	private built = false;
	private waiting = false;
	private changedWhileWaiting = false;

	constructor(leaf: WorkspaceLeaf, protected plugin: UniverseViewPlugin) {
		super(leaf);
	}

	async onOpen() {
		this.contentEl.empty();
		this.contentEl.addClass("universeview-view", "universeview-scope");
		this.toolbar = el("div", { cls: "universeview-toolbar" }, this.contentEl);
		this.body = el("div", { cls: "universeview-view-body" }, this.contentEl);
		this.build();
		this.built = true;
		// A renamed note (or folder) keeps its place in this view: whose tree, which map, what is in focus.
		this.registerEvent(this.app.vault.on("rename", (file, oldPath) => {
			const fixed = renameInState(this.getState(), oldPath, file.path);
			if (!fixed) return;
			// The index rebuilds after a rename: show the view again once it knows the new path.
			window.setTimeout(() => void this.setState(fixed, { history: false }).then(() => this.app.workspace.requestSaveLayout()), 600);
		}));
		// Opening animations play once: after this, a redraw (an edit, the time slider) appears at once
		// instead of every card, pin and person fading in again.
		window.setTimeout(() => this.contentEl.addClass("uv-shown"), 900);
		this.paintPreview();
		this.registerEvent(this.plugin.index.on("changed", () => {
			this.paintPreview();
			if (this.waiting) this.changedWhileWaiting = true;
			else this.onIndexChanged();
		}));
		this.registerEvent(this.app.workspace.on("universeview:history-changed" as "quit", () => this.syncUndo()));
	}

	/** While previewing as players, each view says so, and whether it is filtered. */
	private paintPreview() {
		this.contentEl.querySelector(":scope > .uv-preview-bar")?.remove();
		if (!this.plugin.previewPlayers) return;
		const filtered = /timeline|calendar|family|orgchart|network|map/.test(this.getViewType());
		const bar = el("div", { cls: "uv-preview-bar" }, this.contentEl);
		this.contentEl.insertBefore(bar, this.body);
		icon(el("span", { cls: "universeview-chip-icon" }, bar), filtered ? "eye" : "triangle-alert");
		el("span", { text: filtered ? "Previewing as players" : "Previewing as players, but this view is not filtered: it shows everything" }, bar);
		el("button", { text: "Stop", cls: "universeview-chip" }, bar).addEventListener("click", () => this.plugin.setPreview(false));
	}

	/** Runs this view inside UniverseView's dashboard, which owns the tab. */
	async mount(host: HTMLElement) {
		this.containerEl.dataset.type = this.getViewType();
		host.appendChild(this.containerEl);
		this.load();
		await this.onOpen();
	}

	/** Behind another tab of the dashboard: changes wait until it's shown again. */
	setWaiting(waiting: boolean) {
		this.waiting = waiting;
		if (!waiting && this.changedWhileWaiting) {
			this.changedWhileWaiting = false;
			this.onIndexChanged();
		}
	}

	/** Ends a view started with mount(). */
	async unmount() {
		await this.onClose();
		this.unload();
		this.containerEl.remove();
	}

	/** Built, so its state can be read. */
	get isReady(): boolean {
		return this.built;
	}

	protected get isBuilt(): boolean {
		return this.built;
	}

	/** Page Preview stores its popover on the hover parent; the view itself serves as one. */
	protected get hoverHost(): { hoverPopover: unknown } {
		return this as unknown as { hoverPopover: unknown };
	}

	protected defaultScope(): string | undefined {
		return this.plugin.index.defaultScope(this.app.workspace.getActiveFile()?.path);
	}

	/** Builds toolbar and renderer. */
	protected abstract build(): void;
	protected abstract onIndexChanged(): void;

	/** Undo history and the More menu end the toolbar; off for a view drawn inside another (Home's board). */
	protected toolbarExtras = true;

	/**
	 * Re-creates the toolbar (e.g. when the list of folders changed). Every view lays it out in the same
	 * slots (SLOT_ORDER): `fill` puts each control in its slot, empty slots take no room. The Tools menu,
	 * Undo history and ⋯ are added here.
	 */
	protected rebuildToolbar(fill: (s: Record<Slot, HTMLElement>) => void) {
		this.toolbar.empty();
		this.toolbar.dataset.uvSettings = this.settingsTab;
		setOptionsSettingsOpener((tab) => this.plugin.openSettings(tab));
		const slots = {} as Record<Slot, HTMLElement>;
		for (const name of SLOT_ORDER) slots[name] = this.group(`uv-slot-${name}`);
		fill(slots);
		this.watchKeys();
		if (this.toolbarExtras) {
			// Undo and redo, in every view, with what they would take back in their tips.
			this.undoBtn = iconButton(slots.history, "undo-2", "Undo", () => void this.plugin.undo());
			this.redoBtn = iconButton(slots.history, "redo-2", "Redo", () => void this.plugin.redo());
			this.syncUndo();
			// The shared date sits in the time slot, after a view's own time controls; views with their own time slider already follow and set it.
			if (!["chronicle-map", "chronicle-network", "chronicle-orgchart", "chronicle-explorer", "chronicle-files"].includes(this.getViewType())) clockChip(slots.time, this.plugin);
			// Every view has an Options button; one with nothing of its own still holds the link to the view's settings.
			if (!slots.options.childElementCount) optionsButton(slots.options, () => []);
			// One place for every tool: this view's, this kind of note's, the other areas', history and help.
			this.toolsButton(slots.tools);
		}
		for (const name of SLOT_ORDER) slots[name].toggleClass("is-empty", !slots[name].childElementCount);
		// A mode switch beside the search keeps its words whole: the slot wraps instead of squeezing it.
		slots.subject.toggleClass("has-modes", !!slots.subject.querySelector(".universeview-segmented"));
		// The right-hand slots (Tools, Options, history, zoom, New) are one cluster that stays together on the right: when the toolbar is
		// too narrow, what you look at (the left slots) wraps, never this.
		const end = el("div", { cls: "universeview-toolbar-end" }, this.toolbar);
		for (const name of SLOT_ORDER.slice(SLOT_ORDER.indexOf("tools"))) end.appendChild(slots[name]);
		end.toggleClass("is-empty", Array.from(end.children).every((c) => c.hasClass("is-empty")));
		// A small arrow folds the whole toolbar down to itself, for more room; the choice is kept per kind of view.
		if (this.toolbarExtras) {
			const id = `toolbar:${this.getViewType()}`;
			this.toolbar.toggleClass("is-folded", isFolded(this.plugin.settings.foldedPanels, id));
			const arrow = foldArrow(this.toolbar, {
				folded: this.toolbar.hasClass("is-folded"),
				shown: "Hide the toolbar",
				hidden: "Show the toolbar",
				set: (folded) => {
					this.toolbar.toggleClass("is-folded", folded);
					const now = isFolded(this.plugin.settings.foldedPanels, id);
					if (now !== folded) this.plugin.settings.foldedPanels = toggleFolded(this.plugin.settings.foldedPanels, id);
					void this.plugin.saveSettings();
				},
			});
			this.toolbar.prepend(arrow);
		}
		this.watchToolbarLines();
	}

	private undoBtn?: HTMLElement;
	private redoBtn?: HTMLElement;

	private syncUndo() {
		if (!this.undoBtn) return;
		const label = this.plugin.undoLabel;
		this.undoBtn.toggleClass("is-disabled", !label);
		this.undoBtn.setAttribute("aria-label", label ? `Undo: ${label}${keyNote(this.plugin, "undo")}` : "Nothing to undo");
		const redo = this.plugin.redoLabel;
		this.redoBtn?.toggleClass("is-disabled", !redo);
		this.redoBtn?.setAttribute("aria-label", redo ? `Redo: ${redo}${keyNote(this.plugin, "redo")}` : "Nothing to redo");
	}

	/** A view's own entries at the top of the Tools menu (the map's Travel tools). */
	protected moreMenu(_menu: Menu) {}

	/** Tool ids this view already has in its own panels (the map's rail), so its Tools menu does not list them again. */
	protected railTools(): string[] {
		return [];
	}

	private toolsButton(parent: HTMLElement) {
		const b = el("button", { cls: "universeview-chip uv-tools-btn", attr: { "aria-haspopup": "menu", "aria-label": t("toolbar.tools") } }, parent);
		icon(el("span", { cls: "universeview-chip-icon" }, b), "wrench");
		el("span", { text: "Tools" }, b);
		b.addEventListener("click", (evt) => {
			const menu = uvMenu();
			this.fillToolsMenu(menu, evt);
			menu.showAtMouseEvent(evt);
		});
	}

	private fillToolsMenu(menu: Menu, evt: MouseEvent) {
		const heading = (title: string) => menu.addItem((i) => {
			i.setTitle(title);
			(i as unknown as { setIsLabel?: (v: boolean) => void }).setIsLabel?.(true);
		});
		const add = (title: string, iconName: string, run: () => void, to: Menu = menu) => to.addItem((i) => i.setTitle(title).setIcon(iconName).onClick(run));
		heading("This view");
		this.moreMenu(menu);
		add("Save this view…", "bookmark-plus", () => void this.plugin.saveCurrentView(this));
		if (this.exportable) add("Export as an image or PDF…", "image-down", () => exportMenu(this.plugin, this.body, this.getDisplayText(), evt, this.exportExtras()));
		const railTools = this.railTools();
		const own = toolsForView(this.getViewType()).filter((x) => !railTools.includes(x.id));
		for (const [label, items] of groupTools(own)) {
			menu.addSeparator();
			heading(label);
			for (const x of items) add(x.name, x.icon, () => this.plugin.runAction(x.id));
		}
		menu.addSeparator();
		add("All tools…", "wrench", () => void this.plugin.openTools());
		if (!own.some((x) => x.id === "undo-history")) add("Undo history", "history", () => new UndoHistoryModal(this.plugin).open());
		add("Shortcuts…", "keyboard", () => new ShortcutsModal(this.plugin).open());
	}
	private keysWatched = false;

	/** N new, / search, T tools, O options, F fit: only while the view has focus and nothing is being typed. */
	private watchKeys() {
		if (this.keysWatched) return;
		this.keysWatched = true;
		// A click anywhere in the view gives it the focus, so the keys work without first clicking a particular box.
		this.contentEl.tabIndex = -1;
		this.registerDomEvent(this.contentEl, "pointerdown", (evt) => {
			const target = evt.target as HTMLElement | null;
			if (!target?.closest?.("input, textarea, select, button, a, [contenteditable=''], [contenteditable='true'], .cm-editor")) this.contentEl.focus({ preventScroll: true });
		});
		this.registerDomEvent(this.contentEl, "keydown", (evt) => {
			// A view drawn inside another (Home's board) handles its own keys first: the outer one leaves them.
			if (evt.defaultPrevented) return;
			const target = evt.target as HTMLElement | null;
			const typing = !!target?.closest?.("input, textarea, select, [contenteditable=''], [contenteditable='true'], .cm-editor");
			const modalOpen = !!this.contentEl.doc.querySelector(".modal-container");
			const action = slotKey(evt.key, { ctrl: evt.ctrlKey, shift: evt.shiftKey, alt: evt.altKey, meta: evt.metaKey }, typing, modalOpen);
			if (!action) return;
			const q = <T extends HTMLElement>(sel: string) => this.toolbar.querySelector<T>(sel);
			const clickable = (slot: Slot) => q(`.uv-slot-${slot} :is(button, .clickable-icon)`);
			const hit: HTMLElement | null =
				action === "search" ? q<HTMLInputElement>(".uv-slot-subject input")
				: action === "fit" ? q(`.uv-slot-zoom :is([aria-label='${t("toolbar.fit")}'], [aria-label='${t("toolbar.fit-all")}'])`) ?? q(".uv-slot-zoom :is(button, .clickable-icon):last-child")
				: action === "tools" ? q(".uv-tools-btn")
				// The highlighted New button, where the slot also holds others (the tree's Add relatives).
				: action === "create" ? q(".uv-slot-create .mod-cta-icon") ?? clickable("create")
				: clickable(action);
			if (!hit || !hit.getClientRects().length) return;
			evt.preventDefault();
			if (action === "search") hit.focus();
			else hit.click();
		});
	}

	private toolbarWatch?: ResizeObserver;
	private toolbarWidth = 0;

	/**
	 * A group of buttons wears a line on its left to set it apart from the group before. Where the toolbar
	 * wraps, a group starting a new line would keep that line with nothing before it: such groups are
	 * marked `is-line-start` (and drop it), again whenever the toolbar's width changes.
	 */
	private watchToolbarLines() {
		const mark = () => {
			for (const g of Array.from(this.toolbar.querySelectorAll<HTMLElement>(".universeview-toolbar-group"))) g.removeClass("is-line-start");
			for (const g of Array.from(this.toolbar.querySelectorAll<HTMLElement>(".universeview-toolbar-group"))) {
				if (g.hasClass("is-empty")) continue;
				// Empty slots are hidden: the line goes by the group before that is shown.
				let prev = g.previousElementSibling as HTMLElement | null;
				while (prev?.hasClass("is-empty")) prev = prev.previousElementSibling as HTMLElement | null;
				// First shown after the spacer (or first of all) where empty slots came before: no line either.
				const skipped = prev !== g.previousElementSibling;
				if (skipped && (!prev || !prev.hasClass("universeview-toolbar-group"))) g.addClass("is-line-start");
				else if (prev && g.getBoundingClientRect().top > prev.getBoundingClientRect().top + 4) g.addClass("is-line-start");
			}
		};
		mark();
		if (this.toolbarWatch) return;
		// Only a change of width can move groups between lines (marking changes the height, not the width).
		this.toolbarWatch = new ResizeObserver(() => {
			const w = this.toolbar.clientWidth;
			if (w === this.toolbarWidth) return;
			this.toolbarWidth = w;
			mark();
		});
		this.toolbarWatch.observe(this.toolbar);
		this.register(() => this.toolbarWatch?.disconnect());
	}

	/** Which settings tab belongs to this view (maps → Maps & realms, timelines → Time…). */
	protected get settingsTab(): string {
		const t = this.getViewType();
		if (/map|realm|orgchart|houses/.test(t)) return "maps";
		if (/timeline|calendar|lineage/.test(t)) return "time";
		if (/family/.test(t)) return "views";
		if (/table|explorer|overview|network/.test(t)) return "notes";
		return "appearance";
	}

	/** The years in view, for the other mode of the timeline to pick up. */
	timeRange(): TimeRange | undefined {
		return undefined;
	}

	/** Shows the years the other mode was showing. */
	showTimeRange(_range: TimeRange) {}

	/**
	 * The timeline's modes: events in lanes, nations as bars with their lines of descent, houses, and
	 * the calendar (Today is the calendar's own second page). The three charts keep the same years in view.
	 */
	protected modeSwitch(parent: HTMLElement, current: string) {
		// Views that show the same things in different ways share one dashboard tab, switched here (HUB_SECTIONS' modeOf).
		const SETS: [string, string, string][][] = [
			[["chronicle-timeline", "Events", "calendar-range"], ["chronicle-lineage", "Lineage", "git-branch"], ["chronicle-houses", "Houses", "castle"], ["chronicle-calendar", "Calendar", "calendar-days"]],
			[["chronicle-network", "Connections", "waypoints"], ["chronicle-family", "Family tree", "git-fork"]],
			// "List", not the realms word: the tab and the list's own picker already say it (three times over).
			[["chronicle-realms", "List", "list-tree"], ["chronicle-orgchart", "Chart", "network"]],
			[["chronicle-explorer", "Browse", "panels-top-left"], ["chronicle-table", "Table", "table"]],
		];
		// Today shows Calendar as picked; a click there goes back to the month.
		const shown = current === "chronicle-today" ? "chronicle-calendar" : current;
		// A view in no set (the Files panel shares the Library's toolbar) gets no switch. A mode that
		// is turned off drops out, and the others stay.
		const modes = SETS.find((s) => s.some(([id]) => id === shown))?.filter(([id]) => this.plugin.moduleOn(id));
		if (!modes || modes.length < 2) return;
		const box = el("div", { cls: "universeview-segmented", attr: { role: "group", "aria-label": t("toolbar.view-mode") } }, parent);
		for (const [id, label, ic] of modes) {
			const b = el("button", { cls: "universeview-segment" + (id === shown ? " is-active" : ""), attr: { "aria-pressed": String(id === shown) } }, box);
			icon(el("span", { cls: "universeview-chip-icon" }, b), ic);
			el("span", { text: label }, b);
			if (id === current) continue;
			b.addEventListener("click", () => {
				const range = this.timeRange();
				void this.plugin.activateView(id, {}).then((leaf) => {
					if (range) (leaf.view as unknown as { showTimeRange?: (r: TimeRange) => void }).showTimeRange?.(range);
				});
			});
		}
	}

	/** Views that can be saved as a picture get an export button at the end of the toolbar. */
	protected exportable = false;

	/** A caption and extra menu entries for this view's export (the map adds its date and a time-lapse). */
	protected exportExtras(): ExportExtras {
		return {};
	}

	protected group(cls = ""): HTMLElement {
		return el("div", { cls: `universeview-toolbar-group ${cls}`.trim() }, this.toolbar);
	}

	protected spacer() {
		el("div", { cls: "universeview-toolbar-spacer" }, this.toolbar);
	}

	private blinkedFor?: string;

	/** "Seen by …" while a view shows only what one person knew (fog of war); a click shows everything again. */
	protected povChip(parent: HTMLElement, key: string, title: string, clear: () => void) {
		const b = el("button", { cls: "universeview-chip uv-labelled is-active", attr: { "aria-label": title } }, parent);
		const eye = el("span", { cls: "universeview-chip-icon" }, b);
		icon(eye, "eye");
		const ms = motionMs(this.plugin.settings, 420);
		if (ms && key !== this.blinkedFor) eye.animate([{ scale: "1 1" }, { scale: "1 0.1", offset: 0.35 }, { scale: "1 1", offset: 0.6 }, { scale: "1 0.1", offset: 0.75 }, { scale: "1 1" }], { duration: ms });
		this.blinkedFor = key;
		// Right after a reload the index may not have the note yet: show its file name, never the path.
		const name = key === "__players__" ? "Players" : (this.plugin.index.get(key)?.name ?? (key.split("/").pop() ?? key).replace(/\.md$/, ""));
		el("span", { text: `Seen by ${name}` }, b);
		icon(el("span", { cls: "universeview-chip-icon" }, b), "x");
		b.addEventListener("click", clear);
	}

	/** Compact eye button in a view toolbar to switch the active Viewpoint (Omniscient, Players, Culture, Faith, Realm, Person). */
	protected viewpointButton(parent: HTMLElement, pov: string | undefined, onChange: (nextPov: string | undefined) => void) {
		if (pov) return;
		this.blinkedFor = undefined;
		const current: Viewpoint = { kind: "omniscient" };
		iconButton(parent, "eye", "Seen by… (filter by viewpoint / fog of war)", (evt) => {
			openViewpointMenu(evt, this.plugin, current, (vp) => {
				if (vp.kind === "omniscient") onChange(undefined);
				else if (vp.kind === "players") onChange("__players__");
				else if (vp.key) onChange(vp.key);
			});
		});
	}

	protected searchBox(parent: HTMLElement, value: string, placeholder: string, onChange: (v: string) => void): HTMLInputElement {
		const wrap = el("div", { cls: "universeview-search search-input-container" }, parent);
		const input = el("input", { attr: { type: "search", placeholder, spellcheck: "false" } }, wrap);
		input.value = value;
		const fire = debounce(() => onChange(input.value), 200, true);
		input.addEventListener("input", fire);
		const clear = el("div", { cls: "search-input-clear-button", attr: { "aria-label": "Clear" } }, wrap);
		clear.addEventListener("click", () => {
			input.value = "";
			onChange("");
		});
		return input;
	}

	/** "" means all folders (chosen explicitly); undefined means nothing chosen yet. */
	protected scopePicker(parent: HTMLElement, value: string | undefined, onChange: (v: string) => void) {
		const folders = this.plugin.index.topFolders();
		if (folders.length < 2) return;
		dropdown(parent, [["", "All folders"], ...folders.map((f) => [f, f] as [string, string])], value ?? "", (v) => onChange(v), "Scope");
	}

	protected entityPicker(
		parent: HTMLElement,
		types: EntityType[] | undefined,
		value: string | undefined,
		placeholder: string,
		onPick: (key: string | undefined) => void,
	): HTMLInputElement {
		const wrap = el("div", { cls: "universeview-picker" }, parent);
		const ic = el("span", { cls: "universeview-picker-icon" }, wrap);
		icon(ic, types?.length === 1 && types[0] === "person" ? "user-round-search" : "search");
		const input = el("input", { attr: { type: "text", placeholder, spellcheck: "false" } }, wrap);
		input.value = value ? this.plugin.index.get(value)?.name ?? "" : "";
		new EntityInputSuggest(this.app, input, this.plugin, types, (e) => onPick(e.key));
		const clear = el("div", { cls: "universeview-picker-clear clickable-icon", attr: { "aria-label": "Clear" } }, wrap);
		icon(clear, "x");
		clear.addEventListener("click", () => {
			input.value = "";
			onPick(undefined);
		});
		input.addEventListener("keydown", (evt) => {
			if (evt.key === "Escape") input.blur();
		});
		return input;
	}
}

/** Year scrubber with play button; emits a universal day or undefined (all time). */
export class TimeSlider {
	private enabled: boolean;
	private range: [number, number] = [0, 1];
	private input: HTMLInputElement;
	private tickBox?: HTMLElement;

	/** Marks under the slider where something changes; a click goes there. */
	ticks(days: number[]) {
		this.changeDays = days;
		this.tickBox ??= this.input.parentElement!.createSpan({ cls: "uv-time-ticks" });
		this.tickBox.empty();
		const [from, to] = this.range;
		if (!(to > from)) return;
		for (const day of days.filter((d) => d >= from && d <= to).slice(0, 400)) {
			const t = this.tickBox.createSpan({ cls: "uv-time-tick" });
			t.style.setProperty("--at", String((day - from) / (to - from)));
			t.addEventListener("click", () => this.plugin.clock.set(day));
		}
	}
	private label: HTMLElement;
	private toggle: HTMLElement;
	private playBtn: HTMLElement;
	private timer = 0;
	private until?: number;
	private heat: HTMLElement;
	private scale: HTMLElement;
	private watchSize: ResizeObserver;
	/** Days where something changes (what a view passes to `ticks`), else where events start: what the arrows jump between. */
	private changeDays: number[] = [];
	private eventDays: number[] = [];

	/** Where events happen: a bar per stretch of the span, as tall as how much starts in it. */
	private drawHeat(days: number[]) {
		this.eventDays = [...new Set(days)].sort((a, b) => a - b);
		const [from, to] = this.range;
		this.heat.empty();
		for (const h of barHeights(heatBins(days, from, to, 72))) this.heat.createSpan({ cls: "uv-time-bar" }).style.setProperty("--h", String(h));
	}

	/** Round years along the bar, so it can be read at a glance. */
	private drawScale() {
		this.scale.empty();
		const [from, to] = this.range;
		const cal = this.plugin.calendars.get(this.getCalendar());
		if (!cal || !(to > from)) return;
		// As many labels as the bar's width has room for (about 50 px each).
		const room = Math.max(2, Math.min(8, Math.floor((this.scale.clientWidth || 160) / 50)));
		for (const m of scaleTicks(from, to, (d) => cal.fromDays(d).y, (y) => cal.toDays(y, 1, 1), room, cal.eraRuler())) this.scale.createSpan({ cls: "uv-time-mark", text: formatDay(m.day, cal, "year") }).style.setProperty("--at", String((m.day - from) / (to - from)));
	}

	constructor(
		parent: HTMLElement,
		private plugin: UniverseViewPlugin,
		private getCalendar: () => string,
		private folder: () => string | undefined,
		private value: number | undefined,
		private onChange: (day: number | undefined) => void,
		private types: EntityType[] = ["event", "person", "culture", "place"],
	) {
		this.enabled = value !== undefined;
		const box = el("div", { cls: "universeview-time" }, parent);
		this.toggle = el("button", { cls: "universeview-chip is-toggle", attr: { "aria-label": "The story clock: click for the date menu" } }, box);
		const ic = el("span", { cls: "universeview-chip-icon" }, this.toggle);
		icon(ic, "clock");
		// The chip is the date and the clock menu in one: "No date", or the day the bar is on.
		this.label = el("span", { cls: "universeview-time-label", text: clockText(plugin, undefined) }, this.toggle);
		icon(el("span", { cls: "universeview-chip-check" }, this.toggle), "check");
		// The arrows jump from one change to the next (a view with its own arrows hides these).
		for (const dir of [-1, 1] as const) {
			const b = el("div", { cls: "clickable-icon universeview-icon-btn uv-time-jump", attr: { "aria-label": dir > 0 ? "Next change" : "Previous change", role: "button" } }, box);
			icon(pressWithKeys(b), dir > 0 ? "chevron-right" : "chevron-left");
			b.addEventListener("click", () => {
				const day = nextChange(this.changeDays.length ? this.changeDays : this.eventDays, this.enabled ? this.value : undefined, dir);
				if (day !== undefined) this.set(day);
			});
		}
		const wrap = el("span", { cls: "uv-time-wrap" }, box);
		this.heat = el("span", { cls: "uv-time-heat" }, wrap);
		this.input = el("input", { cls: "slider universeview-time-range", attr: { type: "range", min: "0", max: "1000", step: "1", "aria-label": "Drag through time; taller bars are busier years. Scroll to step" } }, wrap);
		this.scale = el("span", { cls: "uv-time-scale" }, wrap);
		// The labels thin out or fill in as the bar is resized.
		this.watchSize = new ResizeObserver(() => this.drawScale());
		this.watchSize.observe(wrap);
		this.playBtn = el("div", { cls: "clickable-icon universeview-icon-btn", attr: { "aria-label": "Play through time", role: "button" } }, box);
		icon(pressWithKeys(this.playBtn), "play");
		// Scrolling over the bar steps by the clock's one step (chosen in the clock menu, the same in every view).
		wrap.addEventListener("wheel", (evt) => {
			evt.preventDefault();
			evt.stopPropagation();
			const cal = this.plugin.calendars.get(this.getCalendar());
			this.set(Math.max(this.range[0], Math.min(this.range[1], stepBy(this.value ?? this.range[1], clockStep.get(), cal, evt.deltaY > 0 ? 1 : -1))));
		}, { passive: false });
		// The date chip opens the one clock menu (set a date, jump between events, play, step, saved moments).
		this.toggle.addEventListener("click", (evt) => showClockMenu(this.plugin, evt));
		this.input.addEventListener("input", () => {
			this.value = this.fromSlider(+this.input.value);
			this.sync();
			this.emitDebounced();
		});
		this.playBtn.addEventListener("click", () => (this.timer ? this.stop() : this.play()));
		this.updateRange();
		// One clock for every view: follow it when another slider moves it, and join it if it is already set.
		const off = (this.offClock = this.plugin.clock.on((day, source) => {
			if (!this.input.isConnected) return off();
			if (source === this || day === (this.enabled ? this.value : undefined)) return;
			this.applying = true;
			try { this.set(day); } finally { this.applying = false; }
		}));
		const now = this.plugin.clock.get();
		if (now !== undefined && now !== value) queueMicrotask(() => { this.applying = true; try { this.set(now); } finally { this.applying = false; } });
	}

	/** True while the clock is moving this slider, so it doesn't send the day straight back. */
	private applying = false;

	private offClock?: () => void;

	/** Stops playing and leaves the story clock; for views that remove the slider before closing. */
	destroy() {
		this.stop();
		this.watchSize.disconnect();
		this.offClock?.();
		this.offClock = undefined;
	}

	private emitDebounced = debounce(() => this.emit(), 60, false);

	/** Jumps to a day (undefined = all time), as if the user had scrubbed there. */
	set(day: number | undefined) {
		this.stop();
		this.enabled = day !== undefined;
		if (day !== undefined) this.value = Math.max(this.range[0], Math.min(this.range[1], day));
		this.sync();
		this.emit();
	}

	private emit() {
		const day = this.enabled ? this.value : undefined;
		this.onChange(day);
		if (!this.applying) this.plugin.clock.set(day, this);
	}

	/** First and last day it reaches. */
	get span(): [number, number] {
		return [...this.range];
	}

	/** Shows a day (undefined = all time) without telling the view, which is already there. */
	show(day: number | undefined) {
		this.stop();
		this.enabled = day !== undefined;
		if (day !== undefined) this.value = day;
		this.sync();
	}

	updateRange() {
		let min = Infinity;
		let max = -Infinity;
		const folder = this.folder();
		const events: number[] = [];
		for (const e of this.plugin.index.all()) {
			if (!this.types.includes(e.type)) continue;
			if (folder && !e.path.startsWith(folder + "/")) continue;
			const r = rangeOf(e);
			if (!r) continue;
			events.push(r[0]);
			min = Math.min(min, r[0]);
			max = Math.max(max, r[1]);
		}
		// Nothing dated in that folder: span everything dated rather than a meaningless first year.
		if (!Number.isFinite(min) && folder) {
			for (const e of this.plugin.index.all()) {
				const r = this.types.includes(e.type) ? rangeOf(e) : undefined;
				if (!r) continue;
				min = Math.min(min, r[0]);
				max = Math.max(max, r[1]);
			}
		}
		// Things still standing ("1042 C.E. -") run to today in the world: let the slider reach it.
		const today = this.plugin.todayFor(folder ?? "", this.getCalendar());
		if (today !== undefined && Number.isFinite(min) && today > max) max = today;
		if (!Number.isFinite(min)) [min, max] = [0, 365];
		this.range = [min, max];
		this.drawHeat(events);
		this.drawScale();
		this.sync();
	}

	private toSlider(day: number): number {
		const [a, b] = this.range;
		return b > a ? Math.round(((day - a) / (b - a)) * 1000) : 0;
	}

	private fromSlider(v: number): number {
		const [a, b] = this.range;
		return a + ((b - a) * v) / 1000;
	}

	private sync() {
		setPressed(this.toggle, this.enabled);
		this.input.disabled = !this.enabled;
		setPressed(this.playBtn, !!this.timer);
		this.input.parentElement?.toggleClass("is-enabled", this.enabled);
		// With a date set the chip says which; without one the bar has nothing to move, and the toolbar hides it.
		this.toggle.toggleClass("uv-labelled", this.enabled);
		if (this.value !== undefined) this.input.value = String(this.toSlider(this.value));
		const cal = this.plugin.calendars.get(this.getCalendar());
		this.label.setText(this.enabled && this.value !== undefined ? formatDay(this.value, cal, "year") : clockText(this.plugin, undefined));
	}

	/** Plays from one day to another, however wide the slider's range. */
	playBetween(from: number, to: number) {
		this.stop();
		this.enabled = true;
		this.value = from;
		this.until = to;
		this.play();
	}

	private play() {
		// One timer at a time: the clock menu's timelapse gives way to this play.
		stopLapse();
		if (!this.enabled) {
			this.enabled = true;
			this.value = this.range[0];
		} else if (this.value === undefined || this.value >= this.range[1]) this.value = this.range[0];
		icon(this.playBtn, "pause");
		const end = this.until ?? this.range[1];
		// A set stretch (a war) plays in about 16 seconds; otherwise one step of the chosen unit per beat.
		const step = this.until !== undefined ? (end - (this.value ?? this.range[0])) / 200 : undefined;
		const cal = this.plugin.calendars.get(this.getCalendar());
		this.timer = window.setInterval(() => {
			if (!this.input.isConnected) return this.stop();
			const at = this.value ?? this.range[0];
			this.value = Math.min(end, step !== undefined ? at + step : stepBy(at, clockStep.get(), cal));
			this.sync();
			this.emit();
			if (this.value >= end) this.stop();
		}, 80);
		this.sync();
		this.emit();
	}

	stop() {
		if (this.timer) window.clearInterval(this.timer);
		this.timer = 0;
		this.until = undefined;
		icon(this.playBtn, "play");
		setPressed(this.playBtn, false);
	}
}
