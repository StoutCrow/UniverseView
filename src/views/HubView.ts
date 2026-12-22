import { ItemView, Keymap, Notice, Platform, Setting, debounce, setIcon, type ViewStateResult, type WorkspaceLeaf } from "obsidian";
import { buildLabel } from "../version";
import { hubText, t } from "../i18n";
import { orderSections } from "../ui/tools";
import { drawToolsPage } from "../ui/toolspage";
import type UniverseViewPlugin from "../main";
import { MOD_CLICK, el, helpTip, icon, uvMenu, retitle } from "../render/common";
import { askReset, worldMark } from "../ui/SettingsTab";
import { settingsTarget } from "../ui/settingspages";
import { matchesSetting } from "../ui/settingsearch";
import { HUB_SETTINGS_EVENT } from "../render/optionsmenu";
import { dragToReorder } from "../ui/cardlayout";
import { ARMS_MODULE, FLAGS_MODULE } from "../ui/arms";
import { HeraldryView } from "./HeraldryView";
import { MAPMAKING_MODULE } from "../index/mapmaking";
import { LANGUAGES_MODULE, renderLanguages } from "../ui/languages";
import { PORTRAITS_MODULE, renderPortraits } from "../ui/portraits";
import { renderStatsPage } from "../render/stats";
import type { UniverseViewBase } from "./base";
import { CalendarView, VIEW_CALENDAR } from "./CalendarView";
import { VIEW_DASHBOARD } from "./DashboardView";
import { ExplorerView, VIEW_EXPLORER } from "./ExplorerView";
import { VIEW_FILES } from "./FilesPanelView";
import { FamilyTreeView, VIEW_FAMILY } from "./FamilyTreeView";
import { HousesView, VIEW_HOUSES } from "./HousesView";
import { GROUP_KINDS } from "../render/houses";
import { LineageView, VIEW_LINEAGE } from "./LineageView";
import { MapView, VIEW_MAP } from "./MapView";
import { NetworkView, VIEW_NETWORK } from "./NetworkView";
import { OrgChartView, VIEW_ORG } from "./OrgChartView";
import { OverviewView, VIEW_OVERVIEW } from "./OverviewView";
import { RealmsView, VIEW_REALMS } from "./RealmsView";
import { TableView, VIEW_TABLE } from "./TableView";
import { TimelineView, VIEW_TIMELINE } from "./TimelineView";
import { TodayView, VIEW_TODAY } from "./TodayView";

export const VIEW_HUB = "chronicle-hub";
export const LOGO_ICON = "universe-view";
/** The star in its orbit, drawn in the 100 × 100 box Obsidian's icons use. */
export const LOGO_SVG = `<path fill="currentColor" d="M50 10C52.6 35 65 47.4 90 50 65 52.6 52.6 65 50 90 47.4 65 35 52.6 10 50 35 47.4 47.4 35 50 10Z"/><ellipse cx="50" cy="50" rx="47" ry="17" transform="rotate(-30 50 50)" fill="none" stroke="currentColor" stroke-width="4.5"/><circle cx="87" cy="23" r="5.5" fill="currentColor"/>`;

interface HubModule {
	id: string;
	name: string;
	icon: string;
	desc: string;
	/** A full view, hosted in the dashboard. */
	view?: (leaf: WorkspaceLeaf, plugin: UniverseViewPlugin) => UniverseViewBase;
	/** A page drawn straight into the dashboard. */
	draw?: (host: HTMLElement, hub: HubView) => void;
	/** Lives in Obsidian's sidebar, not on a tab here. */
	sidebar?: boolean;
	/** Adds to other pages (tools and layers), with no tab of its own: only its switch in the Modules list. */
	tabless?: boolean;
	/** A page with no switch of its own (it shows other modules), and when it has a tab. */
	unlisted?: boolean;
	when?: (p: UniverseViewPlugin) => boolean;
	/** Always there: can't be switched off. */
	fixed?: boolean;
	/** A mode of another module: no tab of its own while that one's on. */
	modeOf?: string;
}

interface HubSection {
	id: string;
	name: string;
	icon: string;
	modules: HubModule[];
}

/** The one Tools tab: every tool (`ui/tools.ts`) in one page. */
const TOOLS_TAB = "tools-all";
const toolsTab: HubModule = {
	id: TOOLS_TAB,
	get name() {
		return hubText("tools", "Tools");
	},
	icon: "wrench",
	desc: "",
	fixed: true,
	draw: (host, hub) => drawToolsPage(host, hub.owner, (id) => hub.run(id)),
};

/** What the settings search box holds, kept across the dashboard's settings tabs and redraws. */
let settingsQuery = "";

/** A settings tab: the search every one of them has, and the tab's own page under it. */
const settingsPage = (draw: (host: HTMLElement, hub: HubView) => void) => (host: HTMLElement, hub: HubView) => {
	// One search over every page; while it has words, its hits replace the tab's own page.
	const box = el("input", { cls: "uv-settings-search", attr: { type: "search", placeholder: "Search all settings", "aria-label": "Search all settings" } }, host);
	box.value = settingsQuery;
	const hits = el("div", { cls: "uv-settings-hits" }, host);
	const page = el("div", { cls: "uv-settings-page" }, host);
	const sync = () => {
		const q = settingsQuery.trim();
		hits.empty();
		page.toggleClass("uv-settings-off", !!q);
		if (q && !hub.settingsSearch(q, hits)) el("p", { cls: "uv-hub-lead", text: `No setting matches “${q}”.` }, hits);
	};
	// Each search builds the settings afresh, so it waits for a pause in the typing.
	const later = debounce(sync, 200, true);
	box.addEventListener("input", () => {
		settingsQuery = box.value;
		if (settingsQuery.trim()) later();
		else sync();
	});
	box.addEventListener("keydown", (evt) => {
		if (evt.key === "Escape" && box.value) {
			evt.stopPropagation();
			box.value = settingsQuery = "";
			sync();
		}
	});
	if (settingsQuery.trim()) sync();
	draw(page, hub);
};

const settingsGroup = (gid: string) => settingsPage((host, hub) => hub.settingsInto(gid, host));

export const HUB_SECTIONS: HubSection[] = [
	{
		id: "home", name: "Home", icon: "layout-grid", modules: [
			{ id: VIEW_OVERVIEW, name: "Overview", icon: "library", desc: "A world at a glance, with ways into everything.", view: (l, p) => new OverviewView(l, p) },
			{ id: "stats", name: "Statistics", icon: "bar-chart-3", desc: "People alive over time, group balance, lifespans, names.", draw: (host, hub) => renderStatsPage(hub.owner, host) },
		],
	},
	{
		id: "people", name: "People", icon: "users", modules: [
			{ id: VIEW_FAMILY, name: "Family tree", icon: "git-fork", desc: "Ancestors and descendants of anyone.", view: (l, p) => new FamilyTreeView(l, p), modeOf: VIEW_NETWORK },
			{ id: VIEW_NETWORK, name: "Relationships", icon: "waypoints", desc: "How people, groups, places and events link.", view: (l, p) => new NetworkView(l, p) },
			{ id: PORTRAITS_MODULE, name: "Portraits", icon: "image", desc: "Everyone's portrait, and new ones from your portrait app to give out.", draw: (host, hub) => renderPortraits(hub.owner, host) },
		],
	},
	{
		id: "groups", name: "Societies", icon: "crown", modules: [
			{ id: VIEW_REALMS, name: "Realms", icon: "crown", desc: "Realms and groups, tier by tier.", view: (l, p) => new RealmsView(l, p) },
			{ id: VIEW_ORG, name: "Organisation", icon: "network", desc: "Who leads and serves, over time.", view: (l, p) => new OrgChartView(l, p), modeOf: VIEW_REALMS },
			// Coats of arms and flags are two modules (two switches) shown on one page, Heraldry, with a tab for each that is on.
			{ id: "heraldry", name: "Heraldry", icon: "shield", desc: "Coats of arms and flags, designed in the forge.", view: (l, p) => new HeraldryView(l, p), unlisted: true, when: (p) => p.moduleOn(ARMS_MODULE) || p.moduleOn(FLAGS_MODULE) },
			{ id: ARMS_MODULE, name: "Coats of arms", icon: "shield", desc: "Each house's shield, drawn from its properties, on cards, bars and the inspector.", tabless: true },
			{ id: FLAGS_MODULE, name: "Flags", icon: "flag", desc: "Each realm's flag, designed like its arms, on its bars, cards and the inspector.", tabless: true },
			{ id: LANGUAGES_MODULE, name: "Languages", icon: "languages", desc: "How each language sounds (an invented one, or like Elven, Nordic…) and names in it.", draw: (host, hub) => renderLanguages(hub.owner, host) },
		],
	},
	{
		id: "places", name: "Places", icon: "map", modules: [
			{ id: VIEW_MAP, name: "Map", icon: "map", desc: "Places, territories and journeys.", view: (l, p) => new MapView(l, p) },
			{ id: MAPMAKING_MODULE, name: "Map making", icon: "trees", desc: "On image maps: paint land cover (forest, desert, mountains…), name seas and ranges, and place markers for ruins, mines and shrines.", tabless: true },
		],
	},
	{
		id: "time", name: "Time", icon: "calendar-range", modules: [
			{ id: VIEW_TIMELINE, name: "Timeline", icon: "calendar-range", desc: "Every dated event and lifespan, zoomable.", view: (l, p) => new TimelineView(l, p) },
			{ id: VIEW_LINEAGE, name: "Lineage", icon: "git-branch", desc: "How groups rise, split and fall: the timeline's second mode.", view: (l, p) => new LineageView(l, p), modeOf: VIEW_TIMELINE },
			{ id: VIEW_CALENDAR, name: "Calendar", icon: "calendar-days", desc: "Months and years in your world's calendar: one of the timeline's modes.", view: (l, p) => new CalendarView(l, p), modeOf: VIEW_TIMELINE },
			{ id: VIEW_TODAY, name: "Today", icon: "sunrise", desc: "What is happening on the world's current date: opened from the calendar.", view: (l, p) => new TodayView(l, p), modeOf: VIEW_TIMELINE },
			{ id: VIEW_HOUSES, get name() { return GROUP_KINDS.house.plural; }, get icon() { return GROUP_KINDS.house.icon; }, get desc() { return `${GROUP_KINDS.house.plural} as bands over the generations: the timeline's third mode.`; }, view: (l, p) => new HousesView(l, p), modeOf: VIEW_TIMELINE },
		],
	},
	{
		id: "library", name: "Library", icon: "folder-tree", modules: [
			{ id: VIEW_EXPLORER, name: "Browse", icon: "panels-top-left", desc: "Every folder and note, with details to edit.", view: (l, p) => new ExplorerView(l, p) },
			{ id: VIEW_TABLE, name: "Table", icon: "table", desc: "Notes as a sortable, editable table: the library's second mode.", view: (l, p) => new TableView(l, p), modeOf: VIEW_EXPLORER },
			{ id: VIEW_FILES, name: "Files panel", icon: "folder-tree", desc: "The file tree in Obsidian's sidebar, beside Files.", sidebar: true },
		],
	},
	{ id: "tools", name: "Tools", icon: "wrench", modules: [toolsTab] },
	{
		id: "settings", name: "Settings", icon: "settings", modules: [
			{ id: "set-modules", name: "Modules", icon: "toggle-right", desc: "", fixed: true, draw: settingsPage((host, hub) => hub.modulesInto(host)) },
			{ id: "set-common", name: "General", icon: "sliders-horizontal", desc: "", fixed: true, draw: settingsGroup("common") },
			{ id: "set-look", name: "Look", icon: "palette", desc: "", fixed: true, draw: settingsGroup("look") },
			{ id: "set-notes", name: "Notes", icon: "file-text", desc: "", fixed: true, draw: settingsGroup("notes") },
			{ id: "set-time", name: "Time", icon: "calendar-days", desc: "", fixed: true, draw: settingsGroup("time") },
			{ id: "set-maps", name: "Maps", icon: "map", desc: "", fixed: true, draw: settingsGroup("maps") },
			{ id: "set-about", name: "About", icon: "info", desc: "", fixed: true, draw: settingsGroup("about") },
		],
	},
];

/** The big tab a view belongs to (its own module, or a mode of one), for its Tools menu. Home's board counts as Home. */
export function sectionOf(viewType: string): string | undefined {
	if (viewType === VIEW_DASHBOARD) return "home";
	return HUB_SECTIONS.find((s) => s.modules.some((m) => m.id === viewType || m.modeOf === viewType))?.id;
}

/** Whether a view lives on a tab of the dashboard. */
export function hostedInHub(plugin: UniverseViewPlugin, type: string): boolean {
	return plugin.moduleOn(type) && HUB_SECTIONS.some((s) => s.modules.some((m) => m.id === type && m.view));
}

/** The whole of UniverseView in one tab: big tabs down the side, smaller tabs along the top. */
export class HubView extends ItemView {
	private section = HUB_SECTIONS[0].id;
	private closed = false;
	/** The small tab last open in each big tab. */
	private tabs = new Map<string, string>();
	private railEl!: HTMLElement;
	private barEl!: HTMLElement;
	private stageEl!: HTMLElement;
	/** Pages already opened, kept alive so going back to one is instant and it stays as you left it. */
	private panes = new Map<string, { el: HTMLElement; view?: UniverseViewBase; ready?: Promise<void>; module: HubModule }>();

	constructor(leaf: WorkspaceLeaf, private plugin: UniverseViewPlugin) {
		super(leaf);
	}

	get owner(): UniverseViewPlugin {
		return this.plugin;
	}

	getViewType() {
		return VIEW_HUB;
	}
	getDisplayText() {
		// Each dashboard names the page it is on, so several open at once can be told apart.
		const s = HUB_SECTIONS.find((x) => x.id === this.section);
		const list = s ? this.visible(s) : [];
		const id = this.tabs.get(this.section);
		const m = list.find((x) => x.id === id) ?? list[0];
		const mode = m?.modeOf ? list.find((x) => x.id === m.modeOf) : undefined;
		// Home's first page is called Overview among its tabs; the dashboard's own tab says Home.
		const named = m?.id === VIEW_OVERVIEW ? s : mode ?? m;
		return named ? `UniverseView: ${hubText(named.id, named.name)}` : "UniverseView";
	}

	/** Where this dashboard is, to open another one on the same page. */
	place(): { section: string; tab?: string } {
		return { section: this.section, tab: this.activePane()?.module.id };
	}

	/** How each page of this dashboard was left, kept with this dashboard (two can show different maps). */
	private own = new Map<string, unknown>();
	getIcon() {
		return LOGO_ICON;
	}

	getState(): Record<string, unknown> {
		return { section: this.section, tabs: Object.fromEntries(this.tabs), views: Object.fromEntries(this.own) };
	}

	async setState(state: unknown, result: ViewStateResult) {
		const s = state as { section?: string; tabs?: Record<string, string>; views?: Record<string, unknown> } | undefined;
		if (s?.tabs) this.tabs = new Map(Object.entries(s.tabs));
		if (s?.views) this.own = new Map(Object.entries(s.views));
		if (s?.section && HUB_SECTIONS.some((x) => x.id === s.section)) this.section = s.section;
		if (this.stageEl) this.refresh();
		await super.setState(state, result);
		retitle(this);
	}

	async onOpen() {
		const root = this.contentEl;
		root.empty();
		root.addClass("uv-hub", "universeview-scope");
		this.railEl = el("nav", { cls: "uv-hub-rail" }, root);
		const grip = el("div", { cls: "uv-hub-grip", attr: { role: "separator", "aria-label": "Resize the sidebar" } }, root);
		const main = el("div", { cls: "uv-hub-main" }, root);
		this.barEl = el("div", { cls: "uv-hub-bar" }, main);
		this.stageEl = el("div", { cls: "uv-hub-stage" }, main);
		this.setRail(this.plugin.settings.hubRail ?? 208);
		this.dragRail(grip);
		const observer = new ResizeObserver(() => this.activePane()?.view?.onResize());
		observer.observe(this.stageEl);
		this.register(() => observer.disconnect());
		// In a narrow pane the menu folds to icons, so the page keeps its room (a graph or map clipped at the edge otherwise).
		const fold = new ResizeObserver(() => {
			const narrow = root.clientWidth > 0 && root.clientWidth < 820;
			if (narrow === this.narrow) return;
			this.narrow = narrow;
			this.setRail(this.plugin.settings.hubRail ?? 208);
		});
		fold.observe(root);
		this.register(() => fold.disconnect());
		this.registerEvent(this.plugin.index.on("changed", () => this.redrawPages()));
		// "Settings for this view…" in a view or page here: this dashboard's own Settings tab, on that page.
		this.registerDomEvent(root, HUB_SETTINGS_EVENT as never, ((evt: CustomEvent<string>) => this.showSettings(evt.detail)) as never);
		this.refresh();
		this.preload();
		// Not every change a view makes announces itself, so the open one is looked at now and then.
		this.registerInterval(window.setInterval(() => this.remember(this.activePane()?.view), 5000));
	}

	async onClose() {
		this.closed = true;
		for (const p of this.panes.values()) {
			this.remember(p.view);
			await p.view?.unmount();
		}
		this.panes.clear();
		const tab = this.plugin.settingTab;
		if (tab) tab.hubRedraw = undefined;
	}

	/** Keeps how a view was left, for the next time it opens. */
	private remember(view?: UniverseViewBase) {
		if (!view?.isReady) return;
		const s = this.plugin.settings;
		const type = view.getViewType();
		const state = view.getState();
		if (JSON.stringify(state) !== JSON.stringify(this.own.get(type))) {
			this.own.set(type, state);
			this.app.workspace.requestSaveLayout();
		}
		if (JSON.stringify(state) === JSON.stringify(s.viewStates?.[type])) return;
		s.viewStates = { ...s.viewStates, [type]: state };
		void this.plugin.saveSettings();
	}

	/** Closes a view's page, so it opens afresh. */
	private async dropPane(id: string) {
		const p = this.panes.get(id);
		if (!p) return;
		this.panes.delete(id);
		await p.ready;
		await p.view?.unmount();
		p.el.remove();
	}

	/** Puts one view back as it came. */
	async resetView(id: string) {
		await this.dropPane(id);
		if (this.plugin.settings.viewStates) delete this.plugin.settings.viewStates[id];
		await this.plugin.saveSettings();
		this.refresh();
	}

	/** Puts every view back as it came. */
	async resetViews() {
		for (const [id, p] of [...this.panes]) if (p.module.view) await this.dropPane(id);
		this.plugin.settings.viewStates = undefined;
		await this.plugin.saveSettings();
		this.refresh();
	}

	/** Opens the other pages quietly, one at a time when nothing else is going on, so tabs are ready when clicked. */
	private preload() {
		if (Platform.isMobile) return;
		const first = HUB_SECTIONS.filter((s) => s.id === this.section);
		const queue = [...first, ...HUB_SECTIONS.filter((s) => s.id !== this.section)].flatMap((s) => this.visible(s));
		const next = (dl?: IdleDeadline) => {
			if (this.closed) return;
			// A page takes 50-300 ms to build: never force one in while you are using the dashboard, wait for a real pause.
			if (dl?.didTimeout || (dl && dl.timeRemaining() < 12)) {
				window.setTimeout(() => window.requestIdleCallback(next), 400);
				return;
			}
			const m = queue.shift();
			if (!m) return;
			if (this.panes.has(m.id)) return next();
			// Behind another tab the dashboard has no size, and views can't lay themselves out: wait.
			if (!this.stageEl.clientWidth) {
				queue.unshift(m);
				window.setTimeout(next, 1000);
				return;
			}
			void this.ensure(m).ready?.then(() => window.requestIdleCallback(next));
		};
		window.requestIdleCallback(next);
	}

	/** Whether the dashboard is too narrow for the menu's names: it shows icons only, without changing the saved width. */
	private narrow = false;

	private setRail(px: number) {
		const width = Math.max(64, Math.min(320, px));
		const compact = width < 130 || this.narrow;
		this.contentEl.toggleClass("is-compact", compact);
		this.contentEl.setCssProps({ "--uv-hub-rail": `${compact ? 64 : width}px` });
		// What is saved is the width asked for, not a fold that only the pane's size forced.
		return width < 130 ? 64 : width;
	}

	private saveRail = debounce((width: number) => {
		this.plugin.settings.hubRail = width;
		void this.plugin.saveSettings();
	}, 400, true);

	private dragRail(grip: HTMLElement) {
		grip.addEventListener("pointerdown", (down) => {
			down.preventDefault();
			grip.setPointerCapture(down.pointerId);
			const left = this.contentEl.getBoundingClientRect().left;
			this.contentEl.addClass("is-resizing");
			const move = (e: PointerEvent) => this.saveRail(this.setRail(e.clientX - left));
			const up = () => {
				this.contentEl.removeClass("is-resizing");
				grip.removeEventListener("pointermove", move);
				grip.removeEventListener("pointerup", up);
			};
			grip.addEventListener("pointermove", move);
			grip.addEventListener("pointerup", up);
		});
	}

	private visible(s: HubSection): HubModule[] {
		return s.modules.filter((m) => !m.sidebar && !m.tabless && (m.when ? m.when(this.plugin) : m.fixed || this.plugin.moduleOn(m.id)));
	}

	private activePane() {
		const s = HUB_SECTIONS.find((x) => x.id === this.section);
		const list = s ? this.visible(s) : [];
		const id = this.tabs.get(this.section);
		return this.panes.get(list.some((m) => m.id === id) ? id ?? "" : list[0]?.id ?? "");
	}

	/** Draws the tabs and shows the page they point at (after a click, or a module switched on or off). */
	refresh(keepRail = false) {
		const sections = this.ordered().filter((s) => this.visible(s).length && !this.hiddenTab(s.id));
		if (!sections.some((s) => s.id === this.section)) this.section = sections[0].id;
		// Switching tabs inside a big tab leaves the side rail as it is: redrawing it made everything flicker.
		if (!(keepRail && this.railEl.childElementCount)) this.drawRail(sections);
		this.drawTabs(sections);
	}

	private drawRail(sections: HubSection[]) {
		this.railEl.empty();
		const brand = el("div", { cls: "uv-hub-brand" }, this.railEl);
		// The logo is a button: Home; Ctrl/Cmd+click another dashboard (Ctrl+Alt beside this one); right-click the dashboard menu.
		const logo = el("button", { cls: "uv-hub-logo clickable-icon", attr: { "aria-label": `Home. ${MOD_CLICK} for another dashboard, right-click for the menu`, title: `Home. ${MOD_CLICK} for another dashboard, right-click for the menu` } }, brand);
		setIcon(logo, LOGO_ICON);
		logo.addEventListener("click", (evt) => {
			const mod = Keymap.isModEvent(evt);
			if (mod) void this.plugin.openHubBeside(mod === "split" ? "split" : "tab", this.place());
			else this.go(HUB_SECTIONS[0].id);
		});
		logo.addEventListener("contextmenu", (evt) => {
			evt.preventDefault();
			this.plugin.showViewMenu(evt);
		});
		const words = el("div", { cls: "uv-hub-brand-words" }, brand);
		el("div", { cls: "uv-hub-name", text: "UniverseView" }, words);
		el("div", { cls: "uv-hub-vault", text: this.app.vault.getName() }, words);
		const list = el("div", { cls: "uv-hub-sections", attr: { role: "tablist", "aria-orientation": "vertical" } }, this.railEl);
		for (const s of sections) {
			const on = s.id === this.section;
			const b = el("button", { cls: "uv-hub-section" + (on ? " is-active" : ""), attr: { role: "tab", "aria-selected": String(on), "aria-label": hubText(s.id, s.name) } }, list);
			icon(el("span", { cls: "uv-hub-section-icon" }, b), s.icon);
			el("span", { cls: "uv-hub-section-name", text: hubText(s.id, s.name) }, b);
			b.addEventListener("click", () => this.go(s.id));
			b.addEventListener("contextmenu", (evt) => {
				evt.preventDefault();
				this.tabMenu(s, evt);
			});
			// Drag a big tab up or down to move it (on phones, from its menu).
			b.dataset.section = s.id;
			if (!Platform.isMobile) dragToReorder(b, b, () => Array.from(list.querySelectorAll<HTMLElement>(".uv-hub-section")), () => {
				const shown = Array.from(list.querySelectorAll<HTMLElement>(".uv-hub-section")).map((x) => x.dataset.section ?? "");
				this.plugin.settings.hubOrder = [...shown, ...this.ordered().map((x) => x.id).filter((id) => !shown.includes(id))];
				void this.saveTabs();
			});
		}
		// Which build is running: the version, and a build number that goes up with every commit.
		el("div", { cls: "uv-hub-version", text: buildLabel(this.plugin.manifest.version).short, title: buildLabel(this.plugin.manifest.version).long }, this.railEl);
	}

	private drawTabs(sections: HubSection[]) {
		const section = sections.find((s) => s.id === this.section)!;
		const mods = this.visible(section);
		const wanted = this.tabs.get(section.id);
		const current = mods.find((m) => m.id === wanted) ?? mods[0];
		this.barEl.empty();
		const tabs = el("div", { cls: "uv-hub-tabs", attr: { role: "tablist" } }, this.barEl);
		for (const m of mods.filter((x) => !x.modeOf || !mods.some((y) => y.id === x.modeOf))) {
			const on = m === current || current.modeOf === m.id;
			const b = el("button", { cls: "uv-hub-tab" + (on ? " is-active" : ""), attr: { role: "tab", "aria-selected": String(on) } }, tabs);
			icon(el("span", { cls: "uv-hub-tab-icon" }, b), m.icon);
			el("span", { text: hubText(m.id, m.name) }, b);
			b.addEventListener("click", () => this.go(section.id, m.id));
		}
		if (current.view) {
			const reset = el("button", { cls: "clickable-icon uv-hub-out", attr: { "aria-label": t("hub.reset", { name: hubText(current.id, current.name) }) } }, this.barEl);
			icon(reset, "rotate-ccw");
			reset.addEventListener("click", () => void this.resetView(current.id));
			const out = el("button", { cls: "clickable-icon uv-hub-out", attr: { "aria-label": "Open in its own tab" } }, this.barEl);
			icon(out, "external-link");
			out.addEventListener("click", () => void this.plugin.activateView(current.id, {}, "tab"));
			}
			// Another dashboard beside this one, on the same page: to compare a map and a family tree.
			{
				const beside = el("button", { cls: "clickable-icon uv-hub-out", attr: { "aria-label": "Open another dashboard to the right (to compare two pages side by side)" } }, this.barEl);
				icon(beside, "columns-2");
				beside.addEventListener("click", () => void this.plugin.openHubBeside("split", { section: section.id, tab: current.id }));
		}
		this.show(current);
	}

	/** Shows the Settings tab at a page ("maps") or a section ("File explorer"), opened and in view; with neither, where it was left. */
	showSettings(to?: string) {
		if (!to) return this.go("settings");
		const { group, heading } = settingsTarget(to);
		// A search left in the box would hide the section asked for.
		settingsQuery = "";
		this.plugin.settingTab?.reveal(heading);
		// An open settings tab is kept as it was left: draw it again so it lands on the section.
		const open = this.panes.get(`set-${group}`);
		if (open) this.drawPage(open.el, open.module);
		this.go("settings", `set-${group}`);
	}

	/** Opens a view on its tab here, as a link from another view asks. */
	async openModule(type: string, state: Record<string, unknown>) {
		const section = HUB_SECTIONS.find((s) => s.modules.some((m) => m.id === type));
		if (!section) return;
		this.go(section.id, type);
		const pane = this.panes.get(type);
		await pane?.ready;
		if (Object.keys(state).length) await pane?.view?.setState(state, { history: false });
	}

	/** The view on the open tab, if that tab is a view. */
	shownView(): UniverseViewBase | undefined {
		return this.activePane()?.view;
	}

	// Links that reach into a view once it's open (focus a place, start drawing) go on to the view showing here.
	private hosted(): Record<string, ((...args: unknown[]) => unknown) | undefined> | undefined {
		return this.activePane()?.view as unknown as Record<string, ((...args: unknown[]) => unknown) | undefined> | undefined;
	}
	focus(...args: unknown[]) {
		this.hosted()?.focus?.(...args);
	}
	placeNote(...args: unknown[]) {
		this.hosted()?.placeNote?.(...args);
	}
	draw(...args: unknown[]) {
		this.hosted()?.draw?.(...args);
	}
	showTimeRange(...args: unknown[]) {
		this.hosted()?.showTimeRange?.(...args);
	}
	playWar(...args: unknown[]) {
		this.hosted()?.playWar?.(...args);
	}
	addModule(...args: unknown[]) {
		this.hosted()?.addModule?.(...args);
	}

	/** The big tabs in the order they've been put in. */
	private ordered(): HubSection[] {
		const saved = this.plugin.settings.hubOrder;
		const ids = orderSections(saved, HUB_SECTIONS.map((s) => s.id));
		// A saved order from before the Tools tab would put it after Settings: it goes just before.
		if (saved && !saved.includes("tools")) {
			ids.splice(ids.indexOf("tools"), 1);
			ids.splice(Math.max(0, ids.indexOf("settings")), 0, "tools");
		}
		return ids.map((id) => HUB_SECTIONS.find((s) => s.id === id)!);
	}

	private hiddenTab(id: string): boolean {
		return (this.plugin.settings.hubHidden ?? []).includes(id);
	}

	private async saveTabs() {
		await this.plugin.saveSettings();
		this.refresh();
	}

	/** Puts the big tabs and the sidebar back as they came. */
	async resetTabs() {
		const s = this.plugin.settings;
		s.hubOrder = s.hubHidden = s.hubRail = undefined;
		this.setRail(208);
		await this.saveTabs();
	}

	private tabMenu(s: HubSection, evt: MouseEvent) {
		const shown = this.ordered().filter((x) => this.visible(x).length && !this.hiddenTab(x.id));
		const at = shown.indexOf(s);
		const step = (to: number) => {
			const order = shown.map((x) => x.id);
			order.splice(at, 1);
			order.splice(to, 0, s.id);
			this.plugin.settings.hubOrder = order;
			void this.saveTabs();
		};
		const menu = uvMenu();
		if (at > 0) menu.addItem((i) => i.setTitle("Move up").setIcon("arrow-up").onClick(() => step(at - 1)));
		if (at < shown.length - 1) menu.addItem((i) => i.setTitle("Move down").setIcon("arrow-down").onClick(() => step(at + 1)));
		// Settings stays, so nothing can be hidden for good.
		if (s.id !== "settings") menu.addItem((i) => i.setTitle(t("hub.hide", { name: hubText(s.id, s.name) })).setIcon("eye-off").onClick(() => {
			this.plugin.settings.hubHidden = [...(this.plugin.settings.hubHidden ?? []), s.id];
			void this.saveTabs();
		}));
		for (const h of HUB_SECTIONS.filter((x) => this.hiddenTab(x.id))) menu.addItem((i) => i.setTitle(t("hub.show", { name: hubText(h.id, h.name) })).setIcon("eye").onClick(() => {
			this.plugin.settings.hubHidden = this.plugin.settings.hubHidden?.filter((x) => x !== h.id);
			void this.saveTabs();
		}));
		menu.addSeparator();
		const compact = this.contentEl.hasClass("is-compact");
		if (!this.narrow) menu.addItem((i) => i.setTitle(compact ? "Show names" : "Icons only").setIcon("panel-left").onClick(() => this.saveRail(this.setRail(compact ? 208 : 64))));
		menu.addItem((i) => i.setTitle(t("settings.btn.reset-tabs")).setIcon("rotate-ccw").onClick(() => askReset(this.plugin, t("settings.btn.reset-tabs"), t("settings.desc.reset-tabs"), () => void this.resetTabs())));
		menu.showAtMouseEvent(evt);
	}

	/** Moves this dashboard to a page (a link from a view's Tools menu). */
	goTo(section: string, tab?: string) {
		this.go(section, tab);
	}

	private go(section: string, tab?: string) {
		const same = section === this.section;
		this.section = section;
		if (tab) this.tabs.set(section, tab);
		this.app.workspace.requestSaveLayout();
		this.refresh(same);
		retitle(this);
	}

	private show(m: HubModule) {
		// The page being left is kept as it stands.
		const leaving = [...this.panes.values()].find((p) => p.el.hasClass("is-active"));
		if (leaving?.module !== m) this.remember(leaving?.view);
		// A card belonging to the page being left would hang over the next one.
		if (leaving?.module !== m) this.plugin.hoverCards?.hide(true);
		// Between a view's modes, however it's reached, the same years stay in view.
		const sameView = leaving && leaving.module !== m && (m.modeOf === leaving.module.id || leaving.module.modeOf === m.id);
		const range = sameView ? leaving.view?.timeRange() : undefined;
		const shown = this.ensure(m);
		if (range) void shown.ready?.then(() => shown.view?.showTimeRange(range));
		for (const [id, p] of this.panes) {
			p.el.toggleClass("is-active", id === m.id);
			p.view?.setWaiting(id !== m.id);
		}
		shown.view?.onResize();
	}

	/** A page's place in the dashboard, filled just after it's been painted, so a tab answers at once. */
	private ensure(m: HubModule) {
		const found = this.panes.get(m.id);
		if (found) return found;
		const host = el("div", { cls: "uv-hub-pane" + (m.view ? "" : " is-page") }, this.stageEl);
		const pane: { el: HTMLElement; view?: UniverseViewBase; ready?: Promise<void>; module: HubModule } = { el: host, module: m };
		this.panes.set(m.id, pane);
		setIcon(el("div", { cls: "uv-hub-loading" }, host), LOGO_ICON);
		pane.ready = new Promise<void>((done) => window.setTimeout(done, 16)).then(async () => {
			if (this.panes.get(m.id) !== pane) return;
			if (m.view) {
				host.empty();
				pane.view = m.view(this.leaf, this.plugin);
				await pane.view.mount(host);
				const saved = this.own.get(m.id) ?? this.plugin.settings.viewStates?.[m.id];
				if (saved) await pane.view.setState(saved, { history: false });
				pane.view.setWaiting(!host.hasClass("is-active"));
			} else this.drawPage(host, m);
		}).catch((err) => {
			console.error(`UniverseView: couldn't open ${m.name}`, err);
			host.empty();
			el("p", { cls: "uv-hub-lead uv-hub-failed", text: t("hub.failed", { name: hubText(m.id, m.name) }) }, host);
		});
		return pane;
	}

	private drawPage(host: HTMLElement, m: HubModule) {
		const top = host.scrollTop;
		host.empty();
		const body = el("div", { cls: "uv-hub-page" }, host);
		m.draw?.(body, this);
		host.scrollTop = top;
	}

	/** Pages that show the vault's data follow it; settings pages keep what you're typing. */
	private redrawPages = debounce(() => {
		// (Portraits too: drawn before the index had loaded, they stayed empty.)
		for (const p of this.panes.values()) if (["stats", PORTRAITS_MODULE].includes(p.module.id)) this.drawPage(p.el, p.module);
	}, 400, true);

	run(id: string) {
		if (!this.plugin.runAction(id)) new Notice("Open a note first: this works on the current note.");
	}

	settingsInto(group: string, host: HTMLElement) {
		const tab = this.plugin.settingTab;
		if (!tab) return;
		tab.renderGroup(group, host);
		this.redrawSettingsOnChange(tab);
	}

	/** The settings that answer a search (how many), drawn into the host. */
	settingsSearch(query: string, host: HTMLElement): number {
		const tab = this.plugin.settingTab;
		if (!tab) return 0;
		this.redrawSettingsOnChange(tab);
		// The switches on the Modules page answer too.
		const rows = el("div", {}, host);
		const mods = this.moduleSwitches(rows, (name, desc) => matchesSetting({ name, desc, heading: hubText("set-modules", "Modules") }, query));
		if (mods) rows.prepend(createDiv({ cls: "uv-settings-hit-where", text: hubText("set-modules", "Modules") }));
		return mods + tab.searchPage(query, host);
	}

	/** A change that adds or removes rows redraws whichever settings page is open here. */
	private redrawSettingsOnChange(tab: NonNullable<UniverseViewPlugin["settingTab"]>) {
		tab.hubRedraw = () => {
			const p = this.activePane();
			if (p?.module.id.startsWith("set-") && (p.module.id !== "set-modules" || settingsQuery.trim())) this.drawPage(p.el, p.module);
		};
	}

	modulesInto(host: HTMLElement) {
		const lead = el("p", { cls: "uv-hub-lead", text: "Switch off what you don't use. " }, host);
		helpTip(lead, "A module that is off leaves the dashboard, the ribbon and the actions list. Notes aren't touched.");
		worldMark(this.plugin, lead, "tabs");
		this.moduleSwitches(host);
		// What can be put back as it came, each saying what it touches.
		const resets = el("div", { cls: "uv-mod-resets" }, host);
		const reset = (name: string, desc: string, action: string, run: () => void) =>
			new Setting(resets).setName(name).setDesc(desc).addButton((b) => b.setButtonText(action).onClick(() => askReset(this.plugin, action, desc, run)));
		reset(t("settings.name.reset-tabs"), t("settings.desc.reset-tabs"), t("settings.btn.reset-tabs"), () => void this.resetTabs());
		reset(t("settings.name.reset-views"), t("settings.desc.reset-views"), t("settings.btn.reset-views"), () => void this.resetViews());
		reset(t("settings.name.reset-cards"), t("settings.desc.reset-cards"), t("settings.btn.reset-cards"), () => {
			this.plugin.settings.cardLayouts = undefined;
			void this.plugin.saveSettings().then(() => this.plugin.index.requestRebuild());
		});
	}

	/** Every page as one switch: name beside it, what it does on hover. Returns how many there are (a search asks for some). */
	private moduleSwitches(host: HTMLElement, wanted: (name: string, desc: string) => boolean = () => true): number {
		const list = createDiv({ cls: "uv-mod-list" });
		let shown = 0;
		for (const s of HUB_SECTIONS) {
			const mods = s.modules.filter((m) => !m.fixed && !m.unlisted && wanted(hubText(m.id, m.name), hubText(m.id, m.desc, ".desc")));
			if (!mods.length) continue;
			shown += mods.length;
			const group = el("div", { cls: "uv-mod-group" }, list);
			el("h3", { cls: "uv-mod-head", text: hubText(s.id, s.name) }, group);
			for (const m of mods) {
				const row = el("label", { cls: "uv-mod", title: hubText(m.id, m.desc, ".desc") }, group);
				el("span", { cls: "uv-mod-name", text: hubText(m.id, m.name) }, row);
				const box = el("input", { cls: "uv-switch", attr: { type: "checkbox" } }, row);
				box.checked = this.plugin.moduleOn(m.id);
				box.addEventListener("change", () => void this.plugin.setModule(m.id, box.checked).then(() => this.refreshTabsOnly()));
			}
		}
		if (shown) host.append(list);
		return shown;
	}

	/** Tabs change, but the page you're on (the switches) stays. */
	private refreshTabsOnly() {
		for (const [id, p] of this.panes) {
			// Tools pages list only tools whose module is on: drawn afresh.
			if (id !== TOOLS_TAB && (this.plugin.moduleOn(id) || p.module.fixed)) continue;
			void p.view?.unmount();
			p.el.remove();
			this.panes.delete(id);
		}
		this.refresh();
	}

	/** Every map open in the dashboard, for redrawing after a change to how maps look. */
	hostedMaps(): MapView[] {
		const v = this.panes.get(VIEW_MAP)?.view;
		return v ? [v as MapView] : [];
	}
}
