import { VIEW_TODAY } from "../views/TodayView";
import { ItemView, Notice, SuggestModal, WorkspaceLeaf } from "obsidian";
import { clickNotice, uvMenu } from "../render/common";
import { realmsWord } from "../index/worldsetting";
import { VIEW_TIMELINE } from "../views/TimelineView";
import { VIEW_FAMILY } from "../views/FamilyTreeView";
import { VIEW_NETWORK } from "../views/NetworkView";
import { VIEW_LINEAGE } from "../views/LineageView";
import { VIEW_MAP } from "../views/MapView";
import { VIEW_OVERVIEW } from "../views/OverviewView";
import { MODULE_KINDS, VIEW_DASHBOARD } from "../views/DashboardView";
import { VIEW_EXPLORER } from "../views/ExplorerView";
import { VIEW_ORG } from "../views/OrgChartView";
import { VIEW_CALENDAR } from "../views/CalendarView";
import { VIEW_TABLE } from "../views/TableView";
import { VIEW_HOUSES } from "../views/HousesView";
import { GROUP_KINDS } from "../render/houses";
import { VIEW_REALMS } from "../views/RealmsView";
import { VIEW_INSPECTOR } from "../views/InspectorView";
import { HubView, LOGO_ICON, VIEW_HUB, hostedInHub } from "../views/HubView";
import { VIEW_FILES } from "../views/FilesPanelView";
import { TextPrompt } from "../ui/TextPrompt";
import type { SavedView } from "../settings";
import { THEMES, currentEraTheme } from "../appearance";
import type { ModuleKind } from "../settings";
import { ValidateModal } from "../ui/ValidateModal";
import { DetectModal } from "../ui/DetectModal";
import type UniverseViewPlugin from "../main";

/**
 * Every view, with its ribbon icon and suggested hotkey (Ctrl/Cmd + Alt + key; changeable in Settings → Hotkeys).
 * The names are the dashboard's own tab names, so a command, a ribbon button and a tab call a view the same thing.
 * Keys taken by commands (C the menu, N, J, Q, I, D, Z and Y for undo and redo) are not used here.
 * View types start "chronicle-", the plugin's old name. They stay so saved workspaces and hotkeys keep working.
 */
export const VIEWS: { type: string; name: string; icon: string; key: string }[] = [
	{ type: VIEW_HUB, name: "Dashboard", icon: LOGO_ICON, key: "U" },
	{ type: VIEW_OVERVIEW, name: "Overview", icon: "library", key: "O" },
	{ type: VIEW_EXPLORER, name: "Library", icon: "panels-top-left", key: "H" },
	{ type: VIEW_DASHBOARD, name: "Board", icon: "layout-dashboard", key: "B" },
	{ type: VIEW_TIMELINE, name: "Timeline", icon: "calendar-range", key: "T" },
	{ type: VIEW_FAMILY, name: "Family tree", icon: "git-fork", key: "F" },
	{ type: VIEW_NETWORK, name: "Connections", icon: "waypoints", key: "G" },
	{ type: VIEW_LINEAGE, name: "Lineage", icon: "git-branch", key: "L" },
	{ type: VIEW_REALMS, get name() { return realmsWord() ?? "Realms"; }, icon: "crown", key: "K" },
	{ type: VIEW_ORG, name: "Organisation", icon: "network", key: "R" },
	{ type: VIEW_HOUSES, get name() { return GROUP_KINDS.house.plural; }, get icon() { return GROUP_KINDS.house.icon; }, key: "S" },
	{ type: VIEW_MAP, name: "Map", icon: "map", key: "M" },
	{ type: VIEW_CALENDAR, name: "Calendar", icon: "calendar-days", key: "A" },
	{ type: VIEW_TODAY, name: "Today", icon: "sunrise", key: "W" },
	{ type: VIEW_TABLE, name: "Table", icon: "table", key: "E" },
];

/** Opens a view: reusing an open one, or in a new tab / split beside the current one. */
export async function activateView(plugin: UniverseViewPlugin, type: string, state: Record<string, unknown> = {}, where: false | "tab" | "split" = false): Promise<WorkspaceLeaf> {
		const { workspace } = plugin.app;
		// The Board is Home's own board: it opens there, on the Overview, unless it is asked for in a tab of its own.
		if (!where && type === VIEW_DASHBOARD && hostedInHub(plugin, VIEW_OVERVIEW)) type = VIEW_OVERVIEW;
		// Views live in the dashboard: links, menus and commands open them on their tab there.
		// (Heraldry is a page of the dashboard, not a view: it opens there too.)
		if (!where && (hostedInHub(plugin, type) || type === "heraldry")) {
			let hub = plugin.pickHub();
			if (!hub) {
				hub = workspace.getLeaf("tab");
				await hub.setViewState({ type: VIEW_HUB, active: true });
			}
			await hub.loadIfDeferred();
			await workspace.revealLeaf(hub);
			await (hub.view as HubView).openModule(type, state);
			return hub;
		}
		let leaf = where ? null : type === VIEW_HUB ? plugin.pickHub() ?? null : workspace.getLeavesOfType(type)[0];
		if (!leaf) leaf = workspace.getLeaf(where === "split" ? "split" : "tab");
		await leaf.setViewState({ type, active: true, state });
		await workspace.revealLeaf(leaf);
		return leaf;
	}

/** Saves the active UniverseView view (with its filters, focus, date…) under a name. */
export function saveCurrentView(plugin: UniverseViewPlugin, view?: ItemView) {
		const v = view ?? plugin.app.workspace.getActiveViewOfType(ItemView);
		const type = v?.getViewType();
		if (!v || !type?.startsWith("chronicle-")) {
			new Notice("Open a UniverseView view first.");
			return;
		}
		const state = v.getState();
		new TextPrompt(plugin, "Name for this view", v.getDisplayText(), (name) => {
			const list = plugin.settings.savedViews.filter((s) => s.name.toLowerCase() !== name.toLowerCase());
			list.push({ name, type, state: structuredClone(state) });
			plugin.settings.savedViews = list.sort((a, b) => a.name.localeCompare(b.name));
			void plugin.saveSettings().then(() => {
				const link = `obsidian://universe-view?vault=${encodeURIComponent(plugin.app.vault.getName())}&view=${encodeURIComponent(name)}`;
				clickNotice(`Saved “${name}”. Open it from Actions… → “Open a saved view”, or click here to copy a link to put in a note.`, 10000, () => {
					void navigator.clipboard?.writeText(`[${name}](${link})`);
					new Notice("Copied a link to the view.");
				});
			});
		}).open();
	}

export async function openSavedView(plugin: UniverseViewPlugin, name: string) {
		const v = plugin.settings.savedViews.find((s) => s.name.toLowerCase() === name.toLowerCase());
		if (!v) {
			new Notice(`No saved view called “${name}”.`);
			return;
		}
		await plugin.activateView(v.type, structuredClone(v.state), "tab");
	}

export function pickSavedView(plugin: UniverseViewPlugin) {
		class ViewsModal extends SuggestModal<SavedView> {
			constructor(readonly plugin: UniverseViewPlugin) {
				super(plugin.app);
				this.modalEl.addClass("universeview-scope");
			}
			getSuggestions(q: string) {
				return this.plugin.settings.savedViews.filter((s) => s.name.toLowerCase().includes(q.toLowerCase()));
			}
			renderSuggestion(s: SavedView, elx: HTMLElement) {
				elx.createDiv({ text: s.name });
				elx.createDiv({ text: VIEWS.find((x) => x.type === s.type)?.name ?? s.type, cls: "universeview-suggest-sub" });
			}
			onChooseSuggestion(s: SavedView, evt: MouseEvent | KeyboardEvent) {
				const plugin = this.plugin;
				if (evt.shiftKey) {
					plugin.settings.savedViews = plugin.settings.savedViews.filter((x) => x !== s);
					void plugin.saveSettings().then(() => new Notice(`Deleted the saved view “${s.name}”.`));
				} else void plugin.openSavedView(s.name);
			}
		}
		if (!plugin.settings.savedViews.length) {
			new Notice("No saved views yet. Use the bookmark button in a UniverseView view's toolbar.");
			return;
		}
		const m = new ViewsModal(plugin);
		m.setPlaceholder("Open a saved view (Shift+Enter deletes it)");
		m.open();
	}

export function showViewMenu(plugin: UniverseViewPlugin, evt?: MouseEvent, pos?: { x: number; y: number }) {
		const menu = uvMenu();
		for (const v of VIEWS.filter((x) => plugin.moduleOn(x.type))) menu.addItem((i) => i.setTitle(v.name).setIcon(v.icon).onClick(() => void plugin.activateView(v.type)));
		menu.addSeparator();
		menu.addItem((i) => i.setTitle("Another dashboard to the right").setIcon("columns-2").onClick(() => void plugin.openHubBeside("split", plugin.app.workspace.getActiveViewOfType(HubView)?.place())));
		menu.addItem((i) => i.setTitle("Switch theme…").setIcon("swatch-book").onClick(() => {
			const r = plugin.app.workspace.containerEl.getBoundingClientRect();
			plugin.showThemeMenu(new MouseEvent("contextmenu", { clientX: r.left + r.width / 2 - 140, clientY: r.top + 120 }));
		}));
		menu.addItem((i) => i.setTitle("New note…").setIcon("plus").onClick(() => plugin.createEntityPrompt()));
		menu.addItem((i) => i.setTitle("Detect types & relationships…").setIcon("wand-2").onClick(() => new DetectModal(plugin).open()));
		menu.addItem((i) => i.setTitle("Check data").setIcon("shield-check").onClick(() => new ValidateModal(plugin).open()));
		if (evt) menu.showAtMouseEvent(evt);
		else menu.showAtPosition(pos ?? { x: 200, y: 120 });
	}

export function showThemeMenu(plugin: UniverseViewPlugin, evt: MouseEvent) {
		const menu = uvMenu();
		// An era's theme is drawn over your own while the story clock is in that era: say so, or a pick seems to do nothing.
		const era = currentEraTheme();
		const eraName = era ? THEMES.find((x) => x.id === era)?.name ?? era : undefined;
		if (eraName) menu.addItem((i) => i.setTitle(`Showing ${eraName}, the theme of this era`).setIcon("history").setDisabled(true));
		for (const t of THEMES) {
			menu.addItem((i) =>
				i
					.setTitle(`${t.name} — ${t.forWhat}`)
					.setChecked(plugin.settings.theme === t.id)
					.onClick(async () => {
						plugin.settings.theme = t.id;
						await plugin.saveSettings();
						if (eraName && era !== t.id) new Notice(`Saved. ${eraName} stays while the story clock is in its era; Era themes can be turned off in Settings.`);
					}),
			);
		}
		menu.addSeparator();
		menu.addItem((i) => i.setTitle("Colours, motion & more…").setIcon("settings").onClick(() => plugin.openSettings("appearance")));
		menu.showAtMouseEvent(evt);
	}

/** Adds a view to Home's board (saving it as a board of its own if it was the default) and opens Home. */
export async function addToBoard(plugin: UniverseViewPlugin, viewType: string, scope?: string) {
		const kinds: Record<string, ModuleKind> = {
			[VIEW_TIMELINE]: "timeline", [VIEW_FAMILY]: "family", [VIEW_NETWORK]: "graph", [VIEW_LINEAGE]: "lineage", [VIEW_ORG]: "org", [VIEW_MAP]: "map", [VIEW_OVERVIEW]: "stats", [VIEW_CALENDAR]: "calendar", [VIEW_HOUSES]: "houses",
		};
		const kind = kinds[viewType];
		if (!kind) return;
		const leaf = await plugin.activateView(VIEW_OVERVIEW, scope !== undefined ? { scope } : {});
		window.setTimeout(() => (leaf.view as unknown as { addModule?: (k: ModuleKind) => void }).addModule?.(kind), 50);
		new Notice(`Added ${MODULE_KINDS[kind].name.toLowerCase()} to Home. Drag its header to move it, its corner to resize; Customise again to finish.`);
	}

/** Opens the file tree in the left sidebar, beside Obsidian's own. */
export async function openFilesPanel(plugin: UniverseViewPlugin, reveal = true) {
		const { workspace } = plugin.app;
		let leaf: WorkspaceLeaf | null = workspace.getLeavesOfType(VIEW_FILES)[0] ?? null;
		if (!leaf) {
			leaf = workspace.getLeftLeaf(false);
			await leaf?.setViewState({ type: VIEW_FILES });
		}
		if (leaf && reveal) await workspace.revealLeaf(leaf);
	}

export async function inspect(plugin: UniverseViewPlugin, key?: string, tab?: "about" | "realm" | "edit") {
		const ws = plugin.app.workspace;
		let leaf = ws.getLeavesOfType(VIEW_INSPECTOR)[0];
		if (!leaf) {
			leaf = ws.getRightLeaf(false) ?? ws.getLeaf("split");
			await leaf.setViewState({ type: VIEW_INSPECTOR, active: true, state: { key, tab } });
		} else if (key) await leaf.setViewState({ type: VIEW_INSPECTOR, state: { key, tab } });
		void ws.revealLeaf(leaf);
	}

/** Opens a note in the view that suits it: people in the family tree, groups in the org chart, places on the map. */
export async function openBest(plugin: UniverseViewPlugin, key: string) {
		const e = plugin.index.get(key);
		if (!e) return;
		if (e.type === "person") await plugin.openFamilyTree(key);
		else if (e.type === "culture") await plugin.openOrgChart(key);
		else if (e.type === "place" || e.type === "map") await plugin.openMap(key);
		else await plugin.openTimeline({ focus: key });
	}
