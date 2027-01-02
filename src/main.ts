import { startFlair } from "./ui/flair";
import { plainName } from "./plugin/commandname";
import { keepWrittenOnce } from "./ui/inkonce";
import { mainBody, trackWindows } from "./ui/windows";
import { Sounds } from "./ui/sounds";
import { metadataEvents } from "./internals";
import type { DrawHow } from "./views/MapView";
import { TodayView, VIEW_TODAY } from "./views/TodayView";
import { addIcon, getLanguage, ItemView, Keymap, Notice, Platform, Plugin, TAbstractFile, TFile, WorkspaceLeaf, debounce, type Command, type Hotkey, type Modifier } from "obsidian";

// iPhones and iPads before iOS 15.4 have no structuredClone; everything UniverseView copies with it is plain data.
if (typeof window.structuredClone !== "function") {
	(window as { structuredClone?: <T>(v: T) => T }).structuredClone = <T>(v: T): T => (v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T));
}
import { type ChronDate, type Entity, type EntityType } from "./types";
import { UniverseViewSettings, FieldName, buildFieldAliases, type ThemeId } from "./settings";
import { CalendarRegistry } from "./dates/calendars";
import { formatDate, formatDay, parseDate } from "./dates/parser";
import { EntityIndex } from "./index/EntityIndex";
import { StoryClock } from "./index/clock";
import { deduceTies } from "./index/deduce";
import { deducePolities } from "./index/polities";
import { openEnd } from "./index/openend";
import { DEFAULT_REGION_WORDS, realmTree, tierWords, tierWordsWith, type RealmTree } from "./index/realms";
import { chooseLanguage } from "./i18n";
import { isHouse } from "./render/houses";
import { setHelpDelay } from "./render/common";
import { applyIconSettings, decorateFileLists } from "./ui/icons";
import { folderNotes } from "./ui/foldernotes";
import { TagStandardModal } from "./ui/tagstandard";
import { TidyModal, tidyWatchers } from "./ui/tidy";
import { registerFolderOverview } from "./ui/folderoverview";
import { styleTags } from "./ui/tagstyle";
import { styleTerritories } from "./ui/territorystyle";
import { noteHeraldry } from "./ui/noteheraldry";
import { statusBar } from "./ui/statusbar";
import { CauseChainModal } from "./ui/causes";
import { WorldSettingsModal } from "./ui/WorldSettings";
import { HOVER_SOURCE, MOD_CLICK } from "./render/common";
import { WORLD_MAP } from "./render/map";
import { TimelineView, VIEW_TIMELINE } from "./views/TimelineView";
import { FamilyTreeView, VIEW_FAMILY } from "./views/FamilyTreeView";
import { NetworkView, VIEW_NETWORK } from "./views/NetworkView";
import { LineageView, VIEW_LINEAGE } from "./views/LineageView";
import { MapView, VIEW_MAP } from "./views/MapView";
import { OverviewView, VIEW_OVERVIEW } from "./views/OverviewView";
import { DashboardView, VIEW_DASHBOARD } from "./views/DashboardView";
import { ExplorerView, VIEW_EXPLORER } from "./views/ExplorerView";
import { OrgChartView, VIEW_ORG } from "./views/OrgChartView";
import { CalendarView, VIEW_CALENDAR } from "./views/CalendarView";
import { TableView, VIEW_TABLE } from "./views/TableView";
import { HousesView, VIEW_HOUSES } from "./views/HousesView";
import { RealmsView, VIEW_REALMS } from "./views/RealmsView";
import { InspectorView, VIEW_INSPECTOR } from "./views/InspectorView";
import { HubView, LOGO_ICON, LOGO_SVG, VIEW_HUB, sectionOf } from "./views/HubView";
import { toolsFor } from "./ui/tools";
import { setToolsProvider } from "./ui/slots";
import { FilesPanelView, VIEW_FILES, explorerButton } from "./views/FilesPanelView";
import { KinshipModal, SuccessionModal } from "./ui/people";
import { LiveSuggestions, inlineHelpers } from "./ui/writing";
import { seenBy } from "./ui/seenby";
import { HoverCards } from "./ui/HoverCard";
import { applyAppearance, clearAppearance, currentThemeId, setEraTheme, themeFromWord } from "./appearance";
import { stopLapse } from "./ui/clockchip";
import { stopEncoder } from "./render/bigimage";
import { periodAt } from "./index/eratheme";
import { suggestWorldSetting } from "./ui/worldsettingui";
import { CreateEntityModal, CreatePrefill } from "./ui/CreateEntityModal";
import { UniverseViewSettingTab } from "./ui/SettingsTab";
import { loadCustomFields } from "./import/fieldschema";
import { registerCodeBlocks } from "./codeblocks";
import { registerBasesViews } from "./basesviews";
import type { EntityFilter } from "./types";
import { renameInSteps, writeHistory, type UndoStep } from "./index/undo";
import * as Commands from "./plugin/commands";
import * as Undo from "./plugin/undo";
import * as Typing from "./plugin/typing";
import * as Mapedit from "./plugin/mapedit";
import * as World from "./plugin/world";
import * as Settings from "./plugin/settings";
import * as Prefs from "./plugin/prefs";
import { PrefsCache, type EffectivePrefs } from "./index/worldprefs";
import * as Startup from "./plugin/startup";
import * as Views from "./plugin/views";
import { VIEWS } from "./plugin/views";

/** The commands kept in Obsidian's command palette (everything else is under "Actions…"). */
const PALETTE_COMMANDS = new Set(["open-hub", "actions", "quick-menu", "quick-add", "new-note", "inspector", "undo", "redo", "jump-to", "go-to-date", "change-borders", "history-reader", "continuity-report", "import-map-data", "player-export", "preview-players", "toggle-animations"]);

export default class UniverseViewPlugin extends Plugin {
	settings!: UniverseViewSettings;
	calendars!: CalendarRegistry;
	index!: EntityIndex;
	sounds!: Sounds;
	/** The one day the time sliders of every view share. */
	clock = new StoryClock();
	/** The map's "Every era" pen (or Alt held): outline edits change every era instead of starting at the clock's day. */
	allEras = false;
	/** The group the map's Diplomacy mode compares the others with (set by the map; the hover card shows each one's standing with it). */
	diplomacyFocus?: string;
	hoverCards?: HoverCards;

	async onload() {
		this.app.workspace.onLayoutReady(() => startFlair(this));
		trackWindows(this);
		await this.loadSettings();
		loadCustomFields(this.settings.customFields ?? "");
		this.applyLanguage();
		void this.loadHistory().catch((err) => console.error("UniverseView: couldn't read the undo history", err));
		applyAppearance(this.settings);
		this.register(this.clock.on(() => this.followEra()));
		setHelpDelay(this.settings.helpDelay ?? 350);
		applyIconSettings(this);
		// Each view's Tools menu lists its type's tools, the same list as that type's Tools page (ui/tools.ts).
		setToolsProvider((viewType) => toolsFor(sectionOf(viewType) ?? "", (m) => this.moduleOn(m), viewType));
		this.applyMapToolStyle();
		this.hoverCards = new HoverCards(this);
		this.calendars = new CalendarRegistry(this.settings.calendars, this.settings.defaultCalendar);
		this.index = new EntityIndex(this.app, () => this.settings, this.calendars);
		this.sounds = new Sounds(this);
		keepWrittenOnce(this);
		const treeAt = (idx: Parameters<typeof realmTree>[0], at?: number) => realmTree(idx, (c) => isHouse(this, c), at, tierWordsWith(this.settings.tierWords), { ...DEFAULT_REGION_WORDS, ...tierWords(this.settings.regionWords ?? "") });
		this.index.deducer = (idx) => {
			deduceTies(idx, { isHouse: (c) => isHouse(this, c), tree: () => treeAt(idx) });
			deducePolities(idx, { isHouse: (c) => isHouse(this, c), earlyTree: () => treeAt(idx, -1e9), settings: { window: this.settings.changeWindowDays ?? 30, same: (this.settings.changeSharedPercent ?? 80) / 100 } });
		};

		addIcon(LOGO_ICON, LOGO_SVG);
		this.registerView(VIEW_HUB, (leaf) => new HubView(leaf, this));
		this.registerView(VIEW_FILES, (leaf) => new FilesPanelView(leaf, this));
		this.registerView(VIEW_TIMELINE, (leaf) => new TimelineView(leaf, this));
		this.registerView(VIEW_FAMILY, (leaf) => new FamilyTreeView(leaf, this));
		this.registerView(VIEW_NETWORK, (leaf) => new NetworkView(leaf, this));
		this.registerView(VIEW_LINEAGE, (leaf) => new LineageView(leaf, this));
		this.registerView(VIEW_MAP, (leaf) => new MapView(leaf, this));
		this.registerView(VIEW_OVERVIEW, (leaf) => new OverviewView(leaf, this));
		this.registerView(VIEW_DASHBOARD, (leaf) => new DashboardView(leaf, this));
		this.registerView(VIEW_EXPLORER, (leaf) => new ExplorerView(leaf, this));
		this.registerView(VIEW_ORG, (leaf) => new OrgChartView(leaf, this));
		this.registerView(VIEW_CALENDAR, (leaf) => new CalendarView(leaf, this));
		this.registerView(VIEW_TODAY, (leaf) => new TodayView(leaf, this));
		this.registerView(VIEW_TABLE, (leaf) => new TableView(leaf, this));
		this.registerView(VIEW_HOUSES, (leaf) => new HousesView(leaf, this));
		this.registerView(VIEW_REALMS, (leaf) => new RealmsView(leaf, this));
		this.registerView(VIEW_INSPECTOR, (leaf) => new InspectorView(leaf, this));
		if (this.settings.ribbonViews) this.addRibbonIcon("panel-right", "UniverseView: inspector", () => void this.inspect(this.app.workspace.getActiveFile()?.path));
		this.registerHoverLinkSource(HOVER_SOURCE, { display: "UniverseView", defaultMod: true });
		// Each extra below starts on its own: one that can't run here (a phone, an unusual theme or
		// layout) switches only itself off, instead of stopping the plugin from enabling.
		const noop = () => {};
		if (Platform.isMobile) this.safely("the phone layout", () => this.trackBottomBar(), undefined);
		this.safely("update check", () => this.watchForUpdate(), undefined);
		this.safely("what's new", () => this.whatsNewAfterUpdate(), undefined);
		this.safely("Embedded views", () => registerCodeBlocks(this), undefined);
		this.safely("Bases views", () => registerBasesViews(this), undefined);
		// Type and kind icons beside notes in the file explorer and search.
		const repaintIcons = this.safely("File explorer icons", () => decorateFileLists(this), noop);
		const repaintFolders = this.safely("Folder notes", () => folderNotes(this), noop);
		this.safely("Tidying prompts", () => tidyWatchers(this), undefined);
		this.safely("Folder overviews", () => registerFolderOverview(this), undefined);
		this.addCommand({ id: "standardise-land-tags", name: "Standardise land tags (title or region, tier, size)", icon: "tags", callback: () => new TagStandardModal(this).open() });
		this.addCommand({ id: "tidy-into-folder-notes", name: "Move notes into their folder notes (house, realm, place)", icon: "folder-tree", callback: () => new TidyModal(this).open() });
		this.repaintFileIcons = () => {
			repaintIcons();
			repaintFolders();
		};
		// UniverseView's tags in notes, as pills in their type's colour.
		this.restyleTags = this.safely("Tag colours", () => styleTags(this), noop);
		const restyle = this.safely("Territory styles", () => styleTerritories(this), noop);
		// Territory looks change the drawing itself (bands, textures), not just its CSS: redraw open maps too.
		this.restyleTerritories = () => {
			restyle();
			this.refreshMaps();
		};
		// The open note at a glance (what it is, where it sits) in the status bar, which phones don't have.
		this.safely("Note heraldry", () => noteHeraldry(this), noop);
		this.refreshStatus = Platform.isMobile ? noop : this.safely("Status bar", () => statusBar(this), noop);
		this.settingTab = new UniverseViewSettingTab(this.app, this);
		this.addSettingTab(this.settingTab);

		// Left sidebar: the overview is the main menu; each view also gets its own button
		// (any of them can be hidden by right-clicking the ribbon).
		for (const v of VIEWS) {
			if (v.type !== VIEW_HUB && !this.settings.ribbonViews) continue;
			const label = v.type === VIEW_HUB ? `UniverseView (${MOD_CLICK}: another dashboard)` : `UniverseView: ${v.name.toLowerCase()}`;
			const button = this.addRibbonIcon(v.icon, label, (evt) => void (v.type === VIEW_HUB ? this.dashboardClick(evt) : this.activateView(v.type)));
			this.ribbonButtons.set(v.type, button);
			button.toggle(this.moduleOn(v.type));
		}
		this.registerCommands();
		this.syncExplorerButton = this.safely("Files button", () => explorerButton(this), noop);
		// The files panel joins the sidebar once; after that, closing it is respected.
		this.app.workspace.onLayoutReady(() => {
			if (this.settings.filesPanelAdded || !this.moduleOn(VIEW_FILES)) return;
			this.settings.filesPanelAdded = true;
			void this.saveSettings();
			void this.openFilesPanel(false);
		});
		this.safely("Right-click menus", () => this.registerFileMenu(), undefined);
		this.safely("Link hover cards", () => this.registerLinkHover(), undefined);
		// `age: Henry Tudor @ SE 20` and friends, filled in when reading a note.
		this.safely("Inline helpers", () => this.registerMarkdownPostProcessor(inlineHelpers(this)), undefined);
		this.safely("Seen by sections", () => {
			const seen = (this.seen = seenBy(this));
			this.registerMarkdownPostProcessor((node, ctx) => seen.block(node, ctx));
		}, undefined);
		// obsidian://universe-view?view=Name opens a saved view (links you can put in notes); links made
		// before the rename (obsidian://chronicle?…) still work.
		for (const action of ["universe-view", "chronicle"]) {
			this.registerObsidianProtocolHandler(action, (params) => {
				if (params.view) void this.openSavedView(params.view);
				else if (params.note) void this.openBest(this.index.findByName(params.note)?.key ?? "");
			});
		}
		// Relationship suggestions live in the status bar, so they're desktop-only too.
		if (!Platform.isMobile) this.app.workspace.onLayoutReady(() => this.safely("Relationship suggestions", () => new LiveSuggestions(this), undefined));
		this.safely("Modal stacking", () => this.keepNewModalsOnTop(), undefined);

		// Keep the index in sync with the vault.
		// An edit re-reads only that note; new, renamed and deleted notes change how links resolve, so
		// those (and Obsidian's first full pass) rebuild everything.
		this.registerEvent(this.app.metadataCache.on("changed", (file) => this.index.requestUpdate(file)));
		// The layout can be ready before Obsidian has read every note; rebuild once its first full pass is done.
		let firstPass = true;
		this.registerEvent(this.app.metadataCache.on("resolved", () => {
			if (firstPass || !this.index.ready) this.index.requestRebuild();
			firstPass = false;
		}));
		// Only notes, folders and pictures change what the index reads (a picture can be a portrait or a map);
		// a PDF or a sound file added to the vault needs no rebuild.
		const matters = (f: TAbstractFile) => !(f instanceof TFile) || f.extension === "md" || /^(png|jpe?g|gif|webp|svg|avif|bmp)$/i.test(f.extension);
		this.registerEvent(this.app.vault.on("create", (f) => this.index.ready && matters(f) && this.index.requestRebuild()));
		this.registerEvent(this.app.vault.on("rename", (file, oldPath) => {
			renameInSteps([...this.history, ...this.redoSteps, ...(this.openStep ? [this.openStep] : [])], oldPath, file.path);
			this.saveHistorySoon();
			if (matters(file)) this.index.requestRebuild();
		}));
		this.registerEvent(this.app.vault.on("delete", (f) => matters(f) && this.index.requestRebuild()));
		// Dataview fires these on the metadata cache once its own index is ready or changes.
		const mc = metadataEvents(this.app);
		this.registerEvent(mc.on("dataview:index-ready", () => this.index.requestRebuild()));
		this.registerEvent(mc.on("dataview:metadata-change", (...args: unknown[]) => {
			const file = args[1];
			if (this.settings.useDataview && file instanceof TFile) this.index.requestUpdate(file, true);
		}));

		// The world in play follows the view (its folder) or note in front, and the notes that name a world's choices.
		const follow = () => {
			this.activateWorld(this.worldInPlay());
			this.followEra();
		};
		this.registerEvent(this.app.workspace.on("active-leaf-change", follow));
		// Also follows an age note's own theme (`theme:`) as notes change.
		this.registerEvent(this.index.on("changed", follow));

		this.app.workspace.onLayoutReady(() => {
			this.index.rebuild();
			window.setTimeout(() => this.safely("World setting", () => suggestWorldSetting(this), undefined), 3000);
		});
	}

	/**
	 * A command's suggested shortcut, given only when the suggested shortcuts are turned on (Settings →
	 * Look & cards). Obsidian's plugin guidelines ask for no default shortcuts, so new users choose
	 * their own; those who had them before keep them.
	 */
	keys(modifiers: Modifier[], key: string): { hotkeys?: Hotkey[] } {
		return this.settings.suggestedHotkeys ? { hotkeys: [{ modifiers, key }] } : {};
	}

	/** Extras that couldn't start on this device, named once in a notice. */
	private startupProblems: string[] = [];
	private problemNotice = 0;

	/** Runs one start-up extra; if it fails here, it's switched off (and named) rather than taking the plugin down. */
	private safely<T>(what: string, run: () => T, fallback: T): T {
		try {
			return run();
		} catch (err) {
			console.error(`UniverseView: ${what} couldn't start on this device`, err);
			this.startupProblems.push(what);
			window.clearTimeout(this.problemNotice);
			this.problemNotice = window.setTimeout(() => new Notice(`UniverseView is running, but couldn't start here: ${this.startupProblems.join(", ")}. The rest works as usual.`, 10000), 1500);
			return fallback;
		}
	}

	private trackBottomBar() { return Startup.trackBottomBar(this); }

	private watchForUpdate() { return Startup.watchForUpdate(this); }

	private whatsNewAfterUpdate() { return Startup.whatsNewAfterUpdate(this); }

	onunload() {
		activeDocument.body.removeClass("uv-previewing");
		this.saveHistorySoon.run();
		// Timers and workers that belong to no view.
		stopLapse();
		stopEncoder();
		// Views are detached by Obsidian; only the body classes and variables need removing.
		clearAppearance();
		mainBody().removeClass("uv-tools-hud", "uv-hud-fixed", "uv-hud-ink", "uv-hud-parchment");
		mainBody().style.removeProperty("--uv-bottom-inset");
	}

	loadSettings() { return Settings.loadSettings(this); }
	/** Picks the interface language: the setting, else Obsidian's own. */
	applyLanguage() { chooseLanguage(this.settings.language, getLanguage()); }

	saveSettings() { return Settings.saveSettings(this); }

	// ---- Public helpers (also used by views) ---------------------------------------------------

	/** The property name UniverseView writes for a field (the first configured alias). */
	fieldName(field: FieldName): string {
		return buildFieldAliases(this.settings.fieldAliases)[field][0];
	}

	parseDate(value: unknown, calendar?: string): ChronDate | null {
		return parseDate(value, this.calendars.get(calendar));
	}

	todayFor(folder: string, calendarId?: string): number | undefined { return World.todayFor(this, folder, calendarId); }

	knownCache = new Map<string, Set<string>>();
	knownVersion = -1;

	/** "Preview as players": while on, every view and secret block shows only what players know. Not saved. */
	previewPlayers = false;
	seen?: ReturnType<typeof seenBy>;
	povOf(pov: string | undefined): string | undefined { return this.previewPlayers ? "__players__" : pov; }
	setPreview(on: boolean) {
		this.previewPlayers = on;
		activeDocument.body.toggleClass("uv-previewing", on);
		this.index.trigger("changed");
		new Notice(on ? "Previewing as players. Run it again, or press Stop in a view." : "Preview over: showing everything.");
	}
	knownTo(person: string, at?: number): Set<string> { return World.knownToOf(this, person, at); }

	private keepNewModalsOnTop() { return Startup.keepNewModalsOnTop(this); }

	realmCache = new Map<string, RealmTree>();
	realmVersion = -1;

	realms(at?: number): RealmTree { return World.realms(this, at); }

	/** The chain of causes behind an event and what it led to. */
	openCauses(key?: string) {
		new CauseChainModal(this, key).open();
	}

	/** Where a span with no end stops being drawn (`openEnd` in src/index/openend.ts). Undefined: draw as before. */
	openEndOf(e: Entity): number | undefined {
		if (e.end || !e.start) return undefined;
		return openEnd(e, this.todayFor(e.folder, e.calendar), this.settings.openEndsToToday);
	}

	setToday(folder: string, calendarId: string, day: number) { return World.setToday(this, folder, calendarId, day); }

	openWorldNote(folder: string) { return World.openWorldNote(this, folder); }

	/** The world settings window (creating the world note when the world has none). */
	editWorld(folder: string) {
		new WorldSettingsModal(this, folder).open();
	}

	ensureWorldNote(folder: string): Promise<TFile> { return World.ensureWorldNote(this, folder); }

	/** API for Dataview / Templater / other plugins: app.plugins.plugins["universe-view"].api */
	get api() {
		const idx = this.index;
		const find = (nameOrPath: string) => idx.findByName(nameOrPath);
		return {
			entities: (type?: EntityType) => idx.all(type),
			get: find,
			children: (name: string) => idx.children(find(name)?.key ?? "").map((k) => idx.get(k)).filter(Boolean),
			parents: (name: string) => find(name)?.parents ?? [],
			partners: (name: string) => idx.partners(find(name)?.key ?? ""),
			siblings: (name: string) => idx.siblings(find(name)?.key ?? "").map((k) => idx.get(k)).filter(Boolean),
			events: (name: string) => idx.events(find(name)?.key ?? ""),
			members: (name: string) => idx.members(find(name)?.key ?? ""),
			parseDate: (value: unknown, calendar?: string) => this.parseDate(value, calendar),
			formatDate: (d: ChronDate) => formatDate(d, this.calendars.get(d.calendar)),
		};
	}

	// ---- Opening views ---------------------------------------------------------------------------

	/** The dashboard a link should go to: the one you're in, else the one used last (there can be several open). */
	pickHub(): WorkspaceLeaf | undefined {
		const { workspace } = this.app;
		const hubs = workspace.getLeavesOfType(VIEW_HUB);
		const active = workspace.getActiveViewOfType(HubView)?.leaf;
		if (active && hubs.includes(active)) return active;
		const time = (l: WorkspaceLeaf) => (l as unknown as { activeTime?: number }).activeTime ?? 0;
		return [...hubs].sort((a, b) => time(b) - time(a))[0];
	}

	/**
	 * The dashboard button and hotkey. They show the dashboard you used last; from inside a dashboard they open another in a
	 * new tab on the same page, and with Ctrl/Cmd held they always do (Ctrl+Alt: beside this one). So there can be as many
	 * as you like, each with its own page.
	 */
	async dashboardClick(evt?: MouseEvent | KeyboardEvent) {
		const mod = evt ? Keymap.isModEvent(evt) : false;
		const here = this.app.workspace.getActiveViewOfType(HubView);
		if (mod === "split") await this.openHubBeside("split", here?.place());
		else if (mod || here) await this.openHubBeside("tab", here?.place());
		else await this.activateView(VIEW_HUB);
	}

	/** Another dashboard, in a new tab or beside this one, optionally on a given page (to compare a map and a family tree). */
	async openHubBeside(where: "tab" | "split" = "split", at?: { section: string; tab?: string }): Promise<WorkspaceLeaf> {
		const { workspace } = this.app;
		const leaf = workspace.getLeaf(where);
		await leaf.setViewState({ type: VIEW_HUB, active: true, state: at ? { section: at.section, tabs: at.tab ? { [at.section]: at.tab } : {} } : {} });
		await workspace.revealLeaf(leaf);
		return leaf;
	}

	/** The Tools tab, in the dashboard you are in (or used last); a new one only when none is open. */
	async openTools() {
		const leaf = this.pickHub();
		if (leaf?.view instanceof HubView) {
			leaf.view.goTo("tools", "tools-all");
			await this.app.workspace.revealLeaf(leaf);
		} else await this.openHubBeside("tab", { section: "tools", tab: "tools-all" });
	}

	activateView(type: string, state: Record<string, unknown> = {}, where: false | "tab" | "split" = false): Promise<WorkspaceLeaf> { return Views.activateView(this, type, state, where); }

	async openTimeline(opts: { focus?: string; filter?: EntityFilter } = {}) {
		const leaf = await this.activateView(VIEW_TIMELINE, opts.filter ? { options: { filter: opts.filter } } : {});
		if (opts.focus) window.setTimeout(() => (leaf.view as TimelineView).focus?.(opts.focus!), 60);
	}

	async openFamilyTree(key?: string) {
		await this.activateView(VIEW_FAMILY, key ? { options: { root: key } } : {});
	}

	async openNetwork(focus?: string) {
		await this.activateView(VIEW_NETWORK, focus ? { options: { focus } } : {});
	}

	async openLineage(focus?: string) {
		await this.activateView(VIEW_LINEAGE, focus ? { options: { focus, selected: focus } } : {});
	}

	/**
	 * A link to a note that can't be mistaken for another of the same name (Washington the state, Washington
	 * the town): its name when that's unique, else as much of its path as Obsidian needs.
	 */
	wikilink(key: string, fromPath = ""): string {
		const file = this.app.vault.getAbstractFileByPath(key);
		const name = this.index.get(key)?.name ?? key.replace(/\.md$/, "").split("/").pop() ?? key;
		if (!(file instanceof TFile)) return `[[${name}]]`;
		const cache = this.app.metadataCache as unknown as { fileToLinktext?: (f: TFile, from: string, omitMd?: boolean) => string };
		const text = cache.fileToLinktext?.(file, fromPath, true) ?? file.basename;
		return text === file.basename || text.split("/").pop() !== file.basename ? `[[${text}]]` : `[[${text}|${file.basename}]]`;
	}

	/** Realms: a title's realm tree, or a house's dynasty. */
	async openRealms(key?: string) {
		await this.activateView(VIEW_REALMS, key ? { select: key } : {});
	}

	/** The realms view, on the tree that fits the note: a title's realm, a house's dynasty, or an organisation. */
	async openOrgChart(root?: string) {
		const e = root ? this.index.get(root) : undefined;
		const mode = !e ? undefined : e.type === "culture" && isHouse(this, e) ? "dynasties" : this.realms().nodes.has(e.key) ? "realms" : "orgs";
		await this.activateView(VIEW_ORG, root ? { options: { root, folder: "", mode } } : {});
	}

	/** Opens the dashboard with a note or folder picked. */
	async openDashboard(path?: string) {
		await this.activateView(VIEW_EXPLORER, path ? { select: path } : {});
	}

	reportSkipped() { return World.reportSkipped(this); }

	openBest(key: string) { return Views.openBest(this, key); }

	exportGedcomPrompt() { return World.exportGedcomPrompt(this); }

	exportGedcom(folder: string) { return World.exportGedcom(this, folder); }

	pickWorld(placeholder: string, run: (world: string | undefined) => void) { return World.pickWorld(this, placeholder, run); }

	settingTab?: UniverseViewSettingTab;
	ribbonButtons = new Map<string, HTMLElement>();
	syncExplorerButton?: () => void;

	/** Whether a module of the dashboard is switched on. */
	/** Game-style or Obsidian-style tool panels on maps: one class on the body, read by styles-maptools.css. */
	applyMapToolStyle() {
		mainBody().toggleClass("uv-tools-hud", this.settings.mapToolStyle !== "plain");
		const tone = this.settings.mapHudTone ?? "theme";
		mainBody().toggleClass("uv-hud-fixed", tone !== "theme");
		mainBody().toggleClass("uv-hud-ink", tone === "ink");
		mainBody().toggleClass("uv-hud-parchment", tone === "parchment");
	}

	/** The world in play (the note or view in front) and what it decides for itself, with the vault's under it. */
	activePath?: string;
	activePrefs?: EffectivePrefs;
	prefsCache = new PrefsCache();
	/** The vault's settings with the world's map look over them, when it has one. */
	lookOverlay?: UniverseViewSettings;

	/** What a world decides (setting, size names, words, tabs, look); with a path, the world that note is in. */
	prefsFor(path?: string): EffectivePrefs { return Prefs.prefsFor(this, path); }

	/** The story setting of a note's world, or of the world in play. */
	settingFor(path?: string): string | undefined { return Prefs.prefsFor(this, path).setting; }

	activateWorld(path?: string) { Prefs.activateWorld(this, path); }

	/** A path inside the world in front: the folder a UniverseView view is looking at, else the open note. */
	worldInPlay(): string | undefined {
		const options = this.app.workspace.getActiveViewOfType(ItemView)?.getState().options as { folder?: unknown } | undefined;
		const folder = options?.folder;
		return typeof folder === "string" && folder ? folder : this.app.workspace.getActiveFile()?.path;
	}

	lookSettings(): UniverseViewSettings { return this.lookOverlay ?? this.settings; }

	/**
	 * The period of Era themes the story clock is in, if any: a row in the settings (it lasts until its end, or until
	 * the next row begins), or an age note with `theme:` (a golden age with its own look). Inside two, the one begun last.
	 */
	eraNow(): { name: string; from: string; theme: ThemeId; day?: number; end?: number; note?: string } | undefined {
		if (this.settings.eraThemesOff) return undefined;
		const calId = this.settings.defaultCalendar;
		const rows = (this.settings.eraThemes ?? []).map((r) => ({ ...r, day: this.parseDate(r.from, calId)?.start, end: r.to ? this.parseDate(r.to, calId)?.end : undefined }));
		const begun = rows.filter((r) => r.day !== undefined).sort((a, b) => a.day! - b.day!);
		for (const r of begun) {
			const next = begun.find((o) => o.day! > r.day!);
			if (r.end === undefined && next) r.end = next.day! - 1;
		}
		const cal = this.calendars.get(calId);
		const notes = this.agesInPlay().flatMap((a) => {
			const theme = themeFromWord(a.theme);
			return theme ? [{ name: a.name, from: formatDay(a.start, cal, "year"), theme, day: a.start, end: a.last === Infinity ? undefined : a.last, note: a.key }] : [];
		});
		return periodAt(this.clock.get(), [...rows, ...notes]);
	}

	/** The ages of the world on screen, and of no world in particular (all of them when nothing is open). */
	agesInPlay() {
		const play = this.worldInPlay();
		const world = play === undefined ? undefined : (this.index.worldFor(play)?.folder ?? "");
		return this.index.ages().filter((a) => world === undefined || !a.world || a.world === world);
	}

	/** After you pick a theme: says so when a period's own theme is covering it. */
	eraNote() {
		const era = this.eraNow();
		if (era && era.theme !== this.settings.theme) new Notice(`Era themes: ${era.name || era.from} has its own look just now. Your pick shows outside your periods.`);
	}

	/** Draws the look again when the clock moves into a period with another theme, or out of all of them. */
	followEra() {
		const era = this.eraNow();
		if (setEraTheme(era ? currentThemeId(era.theme) : undefined)) applyAppearance(this.lookSettings());
	}

	moduleOn(id: string): boolean {
		return !(this.activePrefs?.modulesOff ?? this.settings.modulesOff).includes(id);
	}

	setModule(id: string, on: boolean) { return Settings.setModule(this, id, on); }

	openFilesPanel(reveal = true) { return Views.openFilesPanel(this, reveal); }

	/** Opens UniverseView's settings: the dashboard's Settings tab, on one of its pages (appearance, notes, time, maps…). */
	openSettings(tab?: string) {
		void (async () => {
			const leaf = this.pickHub() ?? (await this.openHubBeside("tab", { section: "settings" }));
			if (leaf.view instanceof HubView) leaf.view.showSettings(tab);
			await this.app.workspace.revealLeaf(leaf);
		})();
	}

	/**
	 * The one creator: the New note window, with its sentence box on top (what the Quick creator was). The command id
	 * `quick-add` stays, so hotkeys keep working.
	 */
	quickCreate(world?: string) {
		this.createEntityPrompt({ scope: world });
	}

	/** Shows a note in the inspector panel (opening it in the right sidebar if needed). */
	inspect(key?: string, tab?: "about" | "realm" | "edit") { return Views.inspect(this, key, tab); }

	openKinship(a?: string, b?: string) {
		new KinshipModal(this, a, b).open();
	}

	openSuccession(key?: string) {
		new SuccessionModal(this, key).open();
	}

	/** Opens the map the place belongs on (or the current one) and waits for a click to put it there. */
	async placeOnMap(key: string) {
		const e = this.index.get(key);
		const map = e?.map?.key ?? (this.index.all("place").some((p) => p.coords) ? WORLD_MAP : this.index.all("map")[0]?.key);
		const leaf = await this.activateView(VIEW_MAP, map ? { options: { map } } : {});
		window.setTimeout(() => (leaf.view as MapView).placeNote?.(key), 120);
	}

	// ---- Saved views --------------------------------------------------------------------------------
	saveCurrentView(view?: ItemView) { return Views.saveCurrentView(this, view); }

	openSavedView(name: string) { return Views.openSavedView(this, name); }

	pickSavedView() { return Views.pickSavedView(this); }

	/** Plays a war through on the map. */
	async playWar(key: string) {
		const leaf = await this.activateView(VIEW_MAP, {});
		window.setTimeout(() => (leaf.view as MapView).playWar?.(key), 120);
	}

	saveFront(key: string, mapKey: string, points: [number, number][], from: string, to: string) { return Mapedit.saveFront(this, key, mapKey, points, from, to); }

	endFronts(key: string, indexes: number[], to: string) { return Mapedit.endFronts(this, key, indexes, to); }

	areaDates(key: string, mapKey: string, changes: { n: number; from: string; to: string }[], label: string) { return Mapedit.areaDates(this, key, mapKey, changes, label); }

	deleteFront(key: string, index: number) { return Mapedit.deleteFront(this, key, index); }

	async openMap(focus?: string) {
		const leaf = await this.activateView(VIEW_MAP, {});
		if (focus) window.setTimeout(() => (leaf.view as MapView).focus?.(focus), 60);
	}

	removePin(key: string) { return Mapedit.removePin(this, key); }

	deleteArea(key: string, mapKey: string, n: number) { return Mapedit.deleteArea(this, key, mapKey, n); }

	createChildLand(parentKey: string, name: string, open = true, extra: Record<string, unknown> = {}): Promise<TFile | undefined> { return Mapedit.createChildLand(this, parentKey, name, open, extra); }

	createLand(name: string, color: string, parentKey?: string): Promise<TFile | undefined> { return Mapedit.createLand(this, name, color, parentKey); }

	splitLand(parentKey: string, mapKey: string, n: number, keep: [number, number][], piece: [number, number][], name: string) { return Mapedit.splitLand(this, parentKey, mapKey, n, keep, piece, name); }

	/** Opens the map on a note and starts drawing its borders, or splitting a land off them. */
	async drawOnMap(key: string, how: DrawHow, n = 0, mapKey?: string) {
		const leaf = await this.activateView(VIEW_MAP, {});
		window.setTimeout(() => (leaf.view as MapView).draw?.(key, how, n, mapKey), 80);
	}

	showViewMenu(evt?: MouseEvent, pos?: { x: number; y: number }) { return Views.showViewMenu(this, evt, pos); }

	// ---- Notes ---------------------------------------------------------------------------------------

	/** Every "+" opens the detailed New note window; the Quick creator (inspector) has its own command and key. */
	createEntityPrompt(prefill: CreatePrefill = {}) {
		if (prefill.scope === undefined) prefill.scope = this.inferScope(prefill);
		this.openFullCreator(prefill);
	}

	openFullCreator(prefill: CreatePrefill = {}) {
		new CreateEntityModal(this, prefill).open();
	}

	private inferScope(p: CreatePrefill): string | undefined { return Typing.inferScope(this, p); }

	createEntityNote(name: string, folder: string, fm: Record<string, unknown>, type: EntityType, open = true, filledOnly = false): Promise<TFile> { return Typing.createEntityNote(this, name, folder, fm, type, open, filledOnly); }

	applyType(front: Record<string, unknown>, type: EntityType) { return Typing.applyType(this, front, type); }

	markedType(front: Record<string, unknown>): EntityType | null { return Typing.markedTypeOf(this, front); }

	setTypeMark(front: Record<string, unknown>, type: EntityType | null) { return Typing.setTypeMark(this, front, type); }

	setKindMark(front: Record<string, unknown>, current: string | undefined, kind: string | null) { return Typing.setKindMark(this, front, current, kind); }

	// ---- Undo --------------------------------------------------------------------------------------

	history: UndoStep[] = [];
	openStep?: UndoStep;
	get historyPath() { return Undo.historyPath(this); }
	get redoPath() { return Undo.redoPath(this); }
	saveHistorySoon = debounce(() => {
		const adapter = this.app.vault.adapter;
		const fail = (err: unknown) => console.error("UniverseView: couldn't save the undo history", err);
		void adapter.write(this.historyPath, writeHistory(this.history)).catch(fail);
		void adapter.write(this.redoPath, writeHistory(this.redoSteps)).catch(fail);
	}, 1500, true);

	private loadHistory() { return Undo.loadHistory(this); }

	/** What was undone, newest undone last: Redo takes the last one back. Any new edit clears it. */
	redoSteps: UndoStep[] = [];

	editFrontmatter(file: TFile, fn: (front: Record<string, unknown>) => void, label = "Edit") { return Undo.editFrontmatter(this, file, fn, label); }

	editBody(file: TFile, fn: (body: string) => string, label = "Edit") { return Undo.editBody(this, file, fn, label); }

	undoGroup(label: string, run: () => Promise<void>) { return Undo.undoGroup(this, label, run); }

	renameFile(file: TAbstractFile, newPath: string, label = "Move") { return Undo.renameFile(this, file, newPath, label); }

	trashNote(file: TFile, label = "Delete") { return Undo.trashNote(this, file, label); }

	undoSteps(): { label: string; at: number; paths: string[] }[] { return Undo.undoSteps(this); }

	undoMany(count: number) { return Undo.undoMany(this, count); }

	get undoLabel(): string | undefined { return Undo.undoLabel(this); }

	get redoLabel(): string | undefined { return Undo.redoLabel(this); }

	redoList(): { label: string; at: number; paths: string[] }[] { return Undo.redoList(this); }

	undo(quiet = false) { return Undo.undo(this, quiet); }

	redo(quiet = false) { return Undo.redo(this, quiet); }

	redoMany(count: number) { return Undo.redoMany(this, count); }
	emptyCountOf(file: TFile): number { return Typing.emptyCountOf(this, file); }

	tidyEmptyProperties(files: TFile[]): Promise<{ notes: number; props: number }> { return Typing.tidyEmptyProperties(this, files); }

	forgetRelative(key: string, name: string) { return Typing.forgetRelative(this, key, name); }

	addParentLink(childKey: string, parent: TFile) { return Typing.addParentLink(this, childKey, parent); }

	setPlacePosition(key: string, mapKey: string, pos: [number, number], imageHeight = 0) { return Mapedit.setPlacePosition(this, key, mapKey, pos, imageHeight); }

	saveTerritory(key: string, mapKey: string, index: number | null, points: [number, number][] | null, more: [number, number][][] = [], exact = false) { return Mapedit.saveTerritory(this, key, mapKey, index, points, more, exact); }

	rescaleMap(mapKey: string, sx: number, sy: number, dx = 0, dy = 0, newSize?: [number, number]) { return Mapedit.rescaleMap(this, mapKey, sx, sy, dx, dy, newSize); }

	shapeDates(key: string, mapKey: string, n: number, how: { change: string; until?: string } | { dates: [string, string] }): Promise<number | undefined> { return Mapedit.shapeDates(this, key, mapKey, n, how); }

	saveShapes(what: "territory" | "route", key: string, mapKey: string, index: number | number[] | null, points: [number, number][] | null, more: [number, number][][] = [], kind?: string, exact = false, outright = false) { return Mapedit.saveShapes(this, what, key, mapKey, index, points, more, kind, exact, outright); }

	setAreas(key: string, mapKey: string, rings: [number, number][][], replace: boolean) { return Mapedit.setAreas(this, key, mapKey, rings, replace); }

	addToBoard(viewType: string, scope?: string) { return Views.addToBoard(this, viewType, scope); }

	showThemeMenu(evt: MouseEvent) { return Views.showThemeMenu(this, evt); }

	private registerLinkHover() { return Startup.registerLinkHover(this); }

	// ---- Commands & menus ----------------------------------------------------------------------------

	activeEntity() {
		const f = this.app.workspace.getActiveFile();
		return f ? this.index.get(f.path) : undefined;
	}

	makeBases() { return Startup.makeBases(this); }

	/**
	 * Every action UniverseView offers, by id. Only PALETTE_COMMANDS and commands that need an editor are put
	 * in Obsidian's command palette; the rest are run from "Actions…", the quick menu and the dashboard's Tools.
	 */
	readonly actions = new Map<string, Command>();

	addCommand(command: Command): Command {
		this.actions.set(command.id, command);
		// A command with a suggested shortcut (Settings: Suggested shortcuts) goes to Obsidian too: only its commands take hotkeys.
		if (!PALETTE_COMMANDS.has(command.id) && !command.hotkeys?.length && !command.editorCallback && !command.editorCheckCallback) return command;
		// Obsidian rewrites the command it's given (id "universe-view:…", name "UniverseView: …"): it gets a
		// copy, so the Actions picker and runAction keep the plain id and name.
		const copy = { ...command };
		plainName(copy);
		return super.addCommand(copy);
	}

	/** Runs an action by id; false when it needs something that isn't there (a current note, say). */
	runAction(id: string): boolean {
		const c = this.actions.get(id);
		if (!c) return false;
		if (c.callback) {
			c.callback();
			return true;
		}
		if (c.checkCallback?.(true)) {
			c.checkCallback(false);
			return true;
		}
		return false;
	}

	/** The actions that can run now, for the picker. */
	availableActions(): Command[] {
		return [...this.actions.values()].filter((c) => !c.editorCallback && !c.editorCheckCallback && (c.callback || c.checkCallback?.(true)));
	}

	private registerCommands() { return Commands.registerCommands(this); }

	/** Right-click items for a note: on files, links, tab headers and inside the editor. */
	/** Redraws the icons in the file explorer and search (after the icon settings change). */
	repaintFileIcons?: () => void;
	/** Rebuilds the tag colours in notes (after the setting changes). */
	restyleTags?: () => void;
	/** Rebuilds how each tier of territory is drawn (after the setting changes). */
	restyleTerritories?: () => void;

	/** Redraws every open map (after a change to how realms and territories look or merge). */
	refreshMaps = debounce(() => {
		const hosted = this.app.workspace.getLeavesOfType(VIEW_HUB).flatMap((leaf) => (leaf.view as HubView).hostedMaps());
		for (const view of [...this.app.workspace.getLeavesOfType(VIEW_MAP).map((leaf) => leaf.view), ...hosted]) (view as unknown as { renderer?: { refresh(): void } }).renderer?.refresh();
	}, 150, true);
	/** Redraws the status bar line for the open note. */
	refreshStatus?: () => void;

	private registerFileMenu() { return Commands.registerFileMenu(this); }
}

