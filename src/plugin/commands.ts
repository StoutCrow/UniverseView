import { setAnimations } from "../ui/flair";
import { readPair } from "../index/reader";
import { tidyRows } from "../index/periods";
import { linePartners } from "../index/ties";
import { buildFieldAliases } from "../settings";
import { formatDay } from "../dates/parser";
import { askDateDiff } from "../ui/DateDiff";
import { LegendsModal } from "../ui/LegendsModal";
import { ContinuityModal as ContinuityReportModal } from "../ui/ContinuityModal";
import { MapImportModal } from "../ui/MapImportModal";
import { UndoHistoryModal } from "../ui/undohistory";
import { OTHER_BLOCKS, TAB_PRESETS, parseCustomPresets, tabsFromPreset, type BlockTemplate } from "../index/blocks";
import { readerChanged } from "../ui/storyblocks";
import { Editor,FuzzySuggestModal, ItemView, Menu, Notice, SuggestModal, TFile, TFolder, type Command } from "obsidian";
import { type EntityType } from "../types";
import { BUILT_IN_PRESETS, applyLook, type MapPreset } from "../ui/mappresets";
import { WhatsNewModal } from "../ui/WhatsNew";
import { WelcomeVideoModal } from "../ui/Welcome";
import { TourModal } from "../ui/Tour";
import { AddRelativesModal, relativeMenu } from "../ui/AddRelatives";
import { TidyTagsChooser } from "../ui/TidyTagsChooser";
import { changeNoteIcon } from "../ui/icons";
import { folderNoteOf } from "../ui/foldernotes";
import { FinishModal, coaOf, creditLine, editArms, showHeraldryTab } from "../ui/arms";
import { exportAll } from "../ui/armsexport";
import type { Coa } from "../armoria/types";
import { TYPE_ICONS, addShortcutMenus, addSubmenu } from "../render/common";
import { VIEW_TIMELINE } from "../views/TimelineView";
import { VIEW_FAMILY } from "../views/FamilyTreeView";
import { VIEW_NETWORK } from "../views/NetworkView";
import { MapView, VIEW_MAP } from "../views/MapView";
import { VIEW_OVERVIEW } from "../views/OverviewView";
import { VIEW_DASHBOARD } from "../views/DashboardView";
import { VIEW_EXPLORER } from "../views/ExplorerView";
import { ConvertModal } from "../views/CalendarView";
import { HubView, VIEW_HUB } from "../views/HubView";
import { EntityPickerModal } from "../ui/suggest";
import { TextPrompt } from "../ui/TextPrompt";
import { toolSheet } from "../ui/toolsheet";
import { BorderChangeModal } from "../ui/BorderChangeModal";
import { selectedLand } from "../ui/landpicker";
import { TidyEmptyModal } from "../ui/TidyEmpty";
import { ShortcutsModal } from "../ui/ShortcutsModal";
import { KnowledgeModal, NamesModal } from "../ui/people";
import { ContinuityModal, PromptsModal, SuggestionsModal, suggestionsFor } from "../ui/writing";
import { CleanupModal, CompletenessModal, ContradictionsModal, DuplicatesModal, OrphansModal } from "../ui/tidying";
import { exportWorldBook } from "../ui/worldbook";
import { exportWebsite } from "../ui/website";
import { exportPlayerCopy } from "../ui/playersafe";
import { applyAppearance } from "../appearance";
import { ValidateModal } from "../ui/ValidateModal";
import { MapKeysModal } from "../ui/MapKeysModal";
import { DetectModal } from "../ui/DetectModal";
import { SmartReaderModal } from "../ui/SmartReader";
import { NormaliseTagsModal } from "../ui/NormaliseTags";
import { MergeSocietiesModal } from "../ui/MergeSocieties";
import { GedcomModal } from "../ui/GedcomModal";
import { VIEWS } from "./views";
import { openWizard, wizardList } from "../ui/wizardflows";
import { openWorldWizard } from "../ui/worldcreator";
import { PlotGridModal } from "../ui/PlotGridModal";
import type UniverseViewPlugin from "../main";

const SNIPPETS: { name: string; text: string }[] = [
	{ name: "Timeline", text: "```universeview-timeline\n# folder: World\n# group: culture\n# from: 1200\n# to: 1300\n```" },
	{ name: "Family tree of this person", text: "```universeview-family\nup: 2\ndown: 2\n```" },
	{ name: "Connections around this note", text: "```universeview-graph\ndepth: 2\n```" },
	{ name: "Lineage of groups", text: "```universeview-lineage\n# folder: World\n```" },
	{ name: "Organisation chart", text: "```universeview-org\n# root: Organisation name (defaults to this note)\n# at: 1250\ntimeline: true\n```" },
	{ name: "Map", text: "```universeview-map\n# map: World Map\n# trace: Person Name\n```" },
	{ name: "Calendar", text: "```universeview-calendar\n# folder: World\n# mode: month (or year, agenda)\n```" },
];

class SnippetModal extends SuggestModal<{ name: string; text: string }> {
	constructor(plugin: UniverseViewPlugin, private editor: Editor) {
		super(plugin.app);
		this.modalEl.addClass("universeview-scope");
		this.setPlaceholder("Which view should be embedded?");
	}
	getSuggestions(q: string) {
		return SNIPPETS.filter((s) => s.name.toLowerCase().includes(q.toLowerCase()));
	}
	renderSuggestion(s: { name: string }, elx: HTMLElement) {
		elx.setText(s.name);
	}
	onChooseSuggestion(s: { text: string }) {
		this.editor.replaceSelection(s.text + "\n");
	}
}

export function registerCommands(plugin: UniverseViewPlugin) {
		plugin.addCommand({ id: "plot-grid", name: "Plot grid…", icon: "table", callback: () => new PlotGridModal(plugin).open() });
		plugin.addCommand({ id: "open-hub-tab", name: "Open another dashboard in a new tab", icon: "plus-square", callback: () => void plugin.openHubBeside("tab") });
		plugin.addCommand({ id: "open-hub-split", name: "Open another dashboard to the right", icon: "columns-2", callback: () => void plugin.openHubBeside("split", plugin.app.workspace.getActiveViewOfType(HubView)?.place()) });
		plugin.addCommand({
			id: "actions",
			name: "Actions…",
			icon: "list-checks",
			callback: () => {
				const list = plugin.availableActions().filter((c) => c.id !== "actions").sort((a, b) => a.name.localeCompare(b.name));
				const picker = new (class extends FuzzySuggestModal<Command> {
					getItems() {
						return list;
					}
					getItemText(c: Command) {
						return c.name;
					}
					onChooseItem(c: Command) {
						c.callback ? c.callback() : c.checkCallback?.(false);
					}
				})(plugin.app);
				picker.setPlaceholder("Find an action: new note, export, check data, open timeline…");
				picker.modalEl.addClass("universeview-scope");
				picker.open();
			},
		});
		for (const v of VIEWS) {
			plugin.addCommand(liveName(() => `Open ${v.name.toLowerCase()}`, {
				id: `open-${v.type.replace("chronicle-", "")}`,
				icon: v.icon,
				...plugin.keys(["Mod", "Alt"], v.key),
				checkCallback: (checking) => {
					if (!plugin.moduleOn(v.type)) return false;
					if (!checking) void (v.type === VIEW_HUB ? plugin.dashboardClick() : plugin.activateView(v.type));
					return true;
				},
			}));
		}
		plugin.addCommand({ id: "open-files-panel", name: "Open files panel", icon: "folder-tree", callback: () => void plugin.openFilesPanel() });
		plugin.addCommand({
			id: "quick-menu",
			name: "Show menu of views and actions",
			icon: "library",
			...plugin.keys(["Mod", "Alt"], "C"),
			callback: () => {
				const r = plugin.app.workspace.containerEl.getBoundingClientRect();
				plugin.showViewMenu(undefined, { x: r.left + r.width / 2 - 120, y: r.top + 120 });
			},
		});
		const types: EntityType[] = ["event", "person", "culture", "place", "object", "map"];
		for (const t of types) {
			plugin.addCommand({ id: `new-${t}`, name: `New ${t}`, icon: TYPE_ICONS[t], callback: () => plugin.createEntityPrompt({ type: t }) });
		}
		// Creatures are people of the creature kind; the id stays so hotkeys bound to it keep working.
		plugin.addCommand({ id: "new-creature", name: "New creature", icon: TYPE_ICONS.person, callback: () => plugin.createEntityPrompt({ type: "person", extra: { kind: "creature" } }) });
		plugin.addCommand({
			id: "show-on-timeline",
			name: "Show current note on timeline",
			icon: "calendar-range",
			checkCallback: (checking) => {
				const e = plugin.activeEntity();
				if (!e || !(e.start || e.end)) return false;
				if (!checking) void plugin.openTimeline({ focus: e.key });
				return true;
			},
		});
		plugin.addCommand({
			id: "family-tree-current",
			name: "Show family tree of current person",
			icon: "git-fork",
			checkCallback: (checking) => {
				const e = plugin.activeEntity();
				if (e?.type !== "person") return false;
				if (!checking) void plugin.openFamilyTree(e.key);
				return true;
			},
		});
		plugin.addCommand({ id: "map-keys", name: "Map shortcut keys…", icon: "keyboard", callback: () => new MapKeysModal(plugin).open() });
		plugin.addCommand({
			id: "whats-new",
			name: "What's new (version history)",
			icon: "scroll-text",
			callback: () => new WhatsNewModal(plugin).open(),
		});
		plugin.addCommand({
			id: "watch-trailer",
			name: "Watch the trailer",
			icon: "clapperboard",
			callback: () => new WelcomeVideoModal(plugin).open(),
		});
		plugin.addCommand({
			id: "tour",
			name: "Take the tour",
			icon: "compass",
			callback: () => new TourModal(plugin).open(),
		});
		plugin.addCommand({
			id: "map-look-preset",
			name: "Map look: switch preset",
			icon: "palette",
			callback: () => {
				const s = plugin.settings;
				const all = [...BUILT_IN_PRESETS, ...(s.mapPresets ?? [])];
				const picker = new (class extends FuzzySuggestModal<MapPreset> {
					constructor(readonly plugin: UniverseViewPlugin) {
						super(plugin.app);
					}
					getItems() {
						return all;
					}
					getItemText(p: MapPreset) {
						return `${p.name} — ${p.desc}`;
					}
					onChooseItem(p: MapPreset) {
						applyLook(s, p.look);
						const plugin = this.plugin;
						void plugin.saveSettings().then(() => {
							applyAppearance(s);
							plugin.restyleTerritories?.();
							plugin.index.requestRebuild();
							new Notice(`Map look: ${p.name}`);
						});
					}
				})(plugin);
				picker.setPlaceholder("Map look preset…");
				picker.modalEl.addClass("universeview-scope");
				picker.open();
			},
		});
		plugin.addCommand({
			id: "map-current",
			name: "Show current note on map",
			icon: "map",
			checkCallback: (checking) => {
				const e = plugin.activeEntity();
				if (!e || !(e.type === "place" || e.type === "map" || e.places.length)) return false;
				if (!checking) void plugin.openMap(e.key);
				return true;
			},
		});
		plugin.addCommand({
			id: "graph-current",
			name: "Show connections of current note",
			icon: "waypoints",
			checkCallback: (checking) => {
				const e = plugin.activeEntity();
				if (!e) return false;
				if (!checking) void plugin.openNetwork(e.key);
				return true;
			},
		});
		plugin.addCommand({
			id: "new-note",
			name: "New note (event, person, group, place or map)",
			icon: "plus",
			...plugin.keys(["Mod", "Alt"], "N"),
			callback: () => plugin.createEntityPrompt(),
		});
		plugin.addCommand({ id: "new-world-guided", name: "New world (guided)", icon: "globe", callback: () => openWorldWizard(plugin) });
		for (const [wid, name, ic] of wizardList()) plugin.addCommand({ id: `new-${wid}-guided`, name, icon: ic, callback: () => openWizard(plugin, wid) });
		plugin.addCommand({
			id: "switch-theme",
			name: "Switch theme",
			icon: "swatch-book",
			callback: () => {
				const r = plugin.app.workspace.containerEl.getBoundingClientRect();
				const evt = new MouseEvent("contextmenu", { clientX: r.left + r.width / 2 - 140, clientY: r.top + 120 });
				plugin.showThemeMenu(evt);
			},
		});
		plugin.addCommand({
			id: "add-view-to-board",
			name: "Add this view to the home page",
			icon: "layout-dashboard",
			checkCallback: (checking) => {
				const view = plugin.app.workspace.getActiveViewOfType(ItemView);
				// Inside the dashboard, the view to add is the one on its open tab (Home itself can't be added).
				const type = view instanceof HubView ? view.place().tab : view?.getViewType();
				if (!type || !type.startsWith("chronicle-") || type === VIEW_DASHBOARD || type === VIEW_HUB || (view instanceof HubView && type === VIEW_OVERVIEW)) return false;
				if (!checking) void plugin.addToBoard(type);
				return true;
			},
		});
		for (const v of VIEWS) {
			// The dashboard has its own "Open another dashboard to the right" above.
			if (v.type === VIEW_OVERVIEW || v.type === VIEW_HUB) continue;
			plugin.addCommand(liveName(() => `Open ${v.name.toLowerCase()} to the right`, {
				id: `open-${v.type.replace("chronicle-", "")}-right`,
				icon: v.icon,
				callback: () => void plugin.activateView(v.type, {}, "split"),
			}));
		}
		plugin.addCommand({ id: "check-data", name: "Check data for problems", icon: "shield-check", callback: () => new ValidateModal(plugin).open() });
		plugin.addCommand({
			id: "detect-types",
			name: "Detect types and relationships",
			icon: "wand-2",
			...plugin.keys(["Mod", "Alt"], "D"),
			callback: () => new DetectModal(plugin).open(),
		});
		plugin.addCommand({ id: "merge-societies", name: "Merge societies into a successor", icon: "git-merge", callback: () => new MergeSocietiesModal(plugin).open() });
		plugin.addCommand({ id: "normalise-tags", name: "Normalise all tags", icon: "tags", callback: () => new NormaliseTagsModal(plugin).open() });
		plugin.addCommand({ id: "tag-scheme", name: "Fix kinds and tags", icon: "tags", callback: () => new NormaliseTagsModal(plugin, true).open() });
		plugin.addCommand({ id: "tidy-partner-lines", name: "Write partners as readable lines in properties", icon: "heart", callback: () => void (async () => {
			const keys = buildFieldAliases(plugin.settings.fieldAliases).partners.map((a) => a.toLowerCase());
			const due = plugin.index.all("person").flatMap((e) => {
				const file = plugin.app.vault.getAbstractFileByPath(e.path);
				const fm = file instanceof TFile ? plugin.app.metadataCache.getFileCache(file)?.frontmatter : undefined;
				return file instanceof TFile && fm && linePartners(structuredClone({ ...fm }), keys) ? [file] : [];
			});
			if (!due.length) return void new Notice("Every partner is already a readable line.");
			await plugin.undoGroup("Write partners as lines", async () => {
				for (const file of due) await plugin.editFrontmatter(file, (f) => void linePartners(f, keys));
			});
			new Notice(`Rewrote partners in ${due.length} note${due.length === 1 ? "" : "s"}. Undo puts them back.`);
		})() });
		plugin.addCommand({ id: "tidy-change-rows", name: "Tidy border change lines in properties", icon: "land-plot", callback: () => void (async () => {
			let notes = 0;
			await plugin.undoGroup("Tidy border change lines", async () => {
				for (const e of plugin.index.all("event")) {
					const file = plugin.app.vault.getAbstractFileByPath(e.path);
					if (!(file instanceof TFile)) continue;
					const fm = plugin.app.metadataCache.getFileCache(file)?.frontmatter;
					if (!tidyRows("transfers", fm?.transfers) && !tidyRows("occupied", fm?.occupied)) continue;
					await plugin.editFrontmatter(file, (f) => {
						for (const prop of ["transfers", "occupied"] as const) {
							const next = tidyRows(prop, f[prop]);
							if (next) f[prop] = next;
						}
					});
					notes++;
				}
			});
			new Notice(notes ? `Tidied ${notes} note${notes === 1 ? "" : "s"}.` : "Nothing to tidy.");
		})() });
		plugin.addCommand({ id: "smart-reader", name: "Smart reader: find facts in your notes' text", icon: "scan-text", callback: () => new SmartReaderModal(plugin).open() });
		plugin.addCommand({
			id: "smart-reader-note",
			name: "Smart reader: this note",
			icon: "scan-text",
			checkCallback: (checking) => {
				const e = plugin.index.get(plugin.app.workspace.getActiveFile()?.path);
				if (e && !checking) new SmartReaderModal(plugin, e).open();
				return !!e;
			},
		});
		plugin.addCommand({ id: "import-gedcom", name: "Import GEDCOM family tree", icon: "import", callback: () => new GedcomModal(plugin).open() });
		plugin.addCommand({
			id: "insert-view",
			name: "Insert embedded view",
			icon: "code",
			editorCallback: (editor: Editor) => new SnippetModal(plugin, editor).open(),
		});
		plugin.addCommand({
			id: "undo",
			name: "Undo the last change",
			icon: "undo-2",
			...plugin.keys(["Mod", "Alt"], "Z"),
			callback: () => void plugin.undo(),
		});
		plugin.addCommand({
			id: "redo",
			name: "Redo the change just undone",
			icon: "redo-2",
			...plugin.keys(["Mod", "Alt"], "Y"),
			callback: () => void plugin.redo(),
		});
		plugin.addCommand({
			id: "tidy-empty-properties",
			name: "Remove empty properties (this note, a folder or the vault)",
			icon: "eraser",
			callback: () => new TidyEmptyModal(plugin).open(),
		});
		plugin.addCommand({
			id: "shortcuts",
			name: "Shortcuts: every key and click it knows",
			icon: "keyboard",
			callback: () => new ShortcutsModal(plugin).open(),
		});
		plugin.addCommand({
			id: "undo-history",
			name: "Undo history (every change it made, to undo back to any point)",
			icon: "history",
			...plugin.keys(["Mod", "Alt", "Shift"], "Z"),
			callback: () => new UndoHistoryModal(plugin).open(),
		});
		plugin.addCommand({
			id: "change-icon",
			name: "Change this note's icon",
			icon: "smile-plus",
			checkCallback: (checking) => {
				const f = plugin.app.workspace.getActiveFile();
				if (!f) return false;
				if (!checking) changeNoteIcon(plugin, f);
				return true;
			},
		});
		plugin.addCommand({
			id: "jump-to",
			name: "Jump to a note in its best view",
			icon: "search",
			...plugin.keys(["Mod", "Alt"], "J"),
			callback: () => new EntityPickerModal(plugin, undefined, (e) => void plugin.openBest(e.key), "Jump to… (people open in the family tree, groups in the org chart, places on the map)").open(),
		});
		plugin.addCommand({
			id: "report-skipped-notes",
			name: "Report the notes it skipped (for bug reports)",
			icon: "file-question",
			callback: () => void plugin.reportSkipped(),
		});
		// ---- Writing ----
		const activePath = () => plugin.app.workspace.getActiveFile()?.path;
		const activeWorld = () => {
			const p = activePath();
			return p?.includes("/") && plugin.index.topFolders().length > 1 ? p.split("/")[0] : undefined;
		};
		plugin.addCommand({ id: "quick-add", name: "New note, or several from lines", icon: "zap", ...plugin.keys(["Mod", "Alt"], "Q"), callback: () => plugin.quickCreate(activeWorld()) });
		plugin.addCommand({
			id: "quick-edit",
			name: "Edit this note in the inspector",
			icon: "pencil",
			checkCallback: (checking) => {
				const k = activePath();
				if (!k || !plugin.index.get(k)) return false;
				if (!checking) void plugin.inspect(k, "edit");
				return true;
			},
		});
		plugin.addCommand({
			id: "suggest-relationships",
			name: "Suggest family links from this note's text",
			icon: "sparkles",
			checkCallback: (checking) => {
				const f = plugin.app.workspace.getActiveFile();
				if (!f || plugin.index.get(f.path)?.type !== "person") return false;
				if (!checking) void suggestionsFor(plugin, f).then((s) => new SuggestionsModal(plugin, f, s).open());
				return true;
			},
		});
		plugin.addCommand({ id: "world-settings", name: "World settings (make or open this world's world note)", icon: "globe", callback: () => plugin.pickWorld("Settings for which world?", (w) => plugin.editWorld(w ?? "")) });
		plugin.addCommand({ id: "inspector", name: "Open the inspector (read and edit the current note)", icon: "panel-right", ...plugin.keys(["Mod", "Alt"], "I"), callback: () => void plugin.inspect(plugin.app.workspace.getActiveFile()?.path) });
		plugin.addCommand({ id: "why-happened", name: "Why did this happen? (Causes and consequences)", icon: "git-pull-request-arrow", callback: () => plugin.openCauses(activePath()) });
		plugin.addCommand({ id: "convert-date", name: "Convert a date between calendars", icon: "arrow-left-right", callback: () => new ConvertModal(plugin).open() });
		plugin.addCommand({ id: "check-continuity", name: "Check story continuity (this chapter, or all)", icon: "book-open-check", callback: () => new ContinuityModal(plugin, activePath()).open() });
		plugin.addCommand({ id: "story-ideas", name: "Story ideas from your world", icon: "lightbulb", callback: () => plugin.pickWorld("Ideas for which world?", (w) => new PromptsModal(plugin, w).open()) });
		plugin.addCommand({ id: "name-ideas", name: "Name ideas in your world's style", icon: "dices", callback: () => new NamesModal(plugin).open() });
		plugin.addCommand({
			id: "insert-age",
			name: "Insert someone's age at a date",
			icon: "cake",
			editorCallback: (editor: Editor) =>
				new EntityPickerModal(plugin, ["person"], (e) => new TextPrompt(plugin, `${e.name}'s age on which date (or event)?`, "", (when) => editor.replaceSelection(`\`age: ${e.name} @ ${when}\``)).open(), "Whose age?").open(),
		});
		// ---- People ----
		plugin.addCommand({ id: "how-related", name: "How are two people related?", icon: "git-compare", callback: () => plugin.openKinship(plugin.index.get(activePath())?.type === "person" ? activePath() : undefined) });
		plugin.addCommand({ id: "succession", name: "Line of succession", icon: "crown", callback: () => plugin.openSuccession(activePath()) });
		plugin.addCommand({ id: "who-knows", name: "Who knows what", icon: "eye", callback: () => new KnowledgeModal(plugin, plugin.index.get(activePath())?.type === "person" ? activePath() : undefined).open() });
		// ---- Tidying ----
		plugin.addCommand({ id: "find-duplicates", name: "Find duplicate notes", icon: "copy", callback: () => new DuplicatesModal(plugin).open() });
		plugin.addCommand({ id: "loose-ends", name: "Loose ends (unlinked notes, places off the map…)", icon: "unlink", callback: () => plugin.pickWorld("Loose ends in which world?", (w) => new OrphansModal(plugin, w).open()) });
		plugin.addCommand({ id: "make-bases", name: "Make Obsidian bases (.base) for each type", icon: "database", callback: () => void plugin.makeBases() });
		plugin.addCommand({ id: "tidy-kinds-tags", name: "Rename or merge kinds and tags", icon: "tags", callback: () => new CleanupModal(plugin).open() });
		plugin.addCommand({ id: "completeness", name: "How complete is the world?", icon: "gauge", callback: () => plugin.pickWorld("Which world?", (w) => new CompletenessModal(plugin, w).open()) });
		plugin.addCommand({ id: "contradictions", name: "Find text that disagrees with properties", icon: "scale", callback: () => new ContradictionsModal(plugin).open() });
		// The four tag tools behind one entry; their own ids stay for hotkeys and the Actions picker.
		plugin.addCommand({ id: "tidy-tags", name: "Tidy tags and kinds", icon: "tags", callback: () => new TidyTagsChooser(plugin).open() });
		// ---- Tools that live on a view (the type tabs' Tools pages run them) ----
		plugin.addCommand({
			id: "add-relatives",
			name: "Add relatives by name",
			icon: "users-round",
			callback: () => {
				// From the family tree (its own tab or the dashboard's), the person at its centre; else the current note.
				const active = plugin.app.workspace.getActiveViewOfType(ItemView);
				const shown = active instanceof HubView ? active.shownView() : active;
				const root = shown?.getViewType() === VIEW_FAMILY ? (shown.getState() as { options?: { root?: string } }).options?.root : undefined;
				const e = (root ? plugin.index.get(root) : undefined) ?? plugin.activeEntity();
				if (e?.type === "person") return new AddRelativesModal(plugin, e).open();
				new EntityPickerModal(plugin, ["person"], (p) => {
					const person = plugin.index.get(p.key);
					if (person) new AddRelativesModal(plugin, person).open();
				}, "Add relatives to whom?").open();
			},
		});
		// Opens the map (on the last map used) and starts one of its tools.
		const onMap = (run: (map: MapView) => boolean) => (checking: boolean) => {
			if (!plugin.moduleOn(VIEW_MAP)) return false;
			if (checking) return true;
			void plugin.activateView(VIEW_MAP).then((leaf) => {
				const map = leaf.view instanceof HubView ? leaf.view.hostedMaps()[0] : leaf.view;
				if (!(map instanceof MapView)) return;
				// A map just opened is still loading: try again for a few seconds.
				const attempt = (left: number) => {
					if (!run(map) && left > 0) window.setTimeout(() => attempt(left - 1), 100);
				};
				attempt(50);
			});
			return true;
		};
		// Heraldry for any note, not only societies: design its arms or its flag, switching the modules on when they are off.
		for (const [id, name, kind] of [["note-arms", "Design arms for this note", "arms"], ["note-flag", "Design a flag for this note", "flag"]] as const) {
			plugin.addCommand({ id, name, icon: "shield", checkCallback: (checking) => {
				const e = plugin.activeEntity();
				if (!e) return false;
				if (!checking) {
					void (async () => {
						if (!plugin.moduleOn(kind === "flag" ? "flags" : "arms")) await plugin.setModule(kind === "flag" ? "flags" : "arms", true);
						editArms(plugin, e, undefined, kind);
					})();
				}
				return true;
			} });
		}
		plugin.addCommand({ id: "land-palette", name: "Land palette", icon: "palette", checkCallback: onMap((m) => m.openPalette()) });
		plugin.addCommand({ id: "check-borders", name: "Check borders", icon: "shield-check", checkCallback: onMap((m) => m.startBorderCheck()) });
		plugin.addCommand({
			id: "open-heraldry",
			name: "Coats of arms and flags",
			icon: "shield",
			checkCallback: (checking) => {
				if (!checking) {
					// Optional modules start off: opening the forge switches coats of arms and flags on rather than doing nothing.
					const off = !plugin.moduleOn("arms") && !plugin.moduleOn("flags");
					void (async () => {
						if (off) {
							await plugin.setModule("arms", true);
							await plugin.setModule("flags", true);
							new Notice("Coats of arms and flags are on now. You can switch them off under modules in settings.");
						}
						await plugin.activateView("heraldry");
					})();
				}
				return true;
			},
		});
		plugin.addCommand({ id: "insert-tabs", name: "Insert story block…", icon: "layout-panel-top", editorCallback: (editor: Editor) => {
			// Tab presets (perspectives get one tab per group the note names), your own presets, then the other blocks.
			const e = plugin.activeEntity();
			const names = e ? e.cultures.map((c) => c.ref.name).slice(0, 3) : [];
			const items: BlockTemplate[] = [
				...[...TAB_PRESETS, ...parseCustomPresets(plugin.settings.tabPresets)].map((p) => ({ label: `Tabs · ${p.label}`, text: tabsFromPreset(p, names) })),
				...OTHER_BLOCKS,
			];
			const blocks = new (class extends FuzzySuggestModal<BlockTemplate> {
				getItems() { return items; }
				getItemText(i: BlockTemplate) { return i.label; }
				onChooseItem(i: BlockTemplate) { editor.replaceSelection(i.text); }
			})(plugin.app);
			blocks.modalEl.addClass("universeview-scope");
			blocks.open();
		} });
		plugin.addCommand({ id: "go-to-date", name: "Go to date…", icon: "calendar-clock", callback: () => {
			const cal = plugin.calendars.get(undefined);
			new TextPrompt(plugin, "Story clock: which date? (empty clears it)", "", (v) => {
				if (!v.trim()) return void plugin.clock.set(undefined);
				const d = plugin.parseDate(v, cal.id);
				if (!d) return void new Notice("Couldn't read that date.");
				plugin.clock.set(d.start);
			}).open();
		} });
		plugin.addCommand({ id: "change-borders", name: "Change hands…", icon: "land-plot", callback: () => {
			// A land selected on the map in front comes first, then the open note.
			const sel = selectedLand(plugin);
			const e = sel ? plugin.index.get(sel) : plugin.activeEntity();
			new BorderChangeModal(plugin, { lands: e && (e.type === "place" || e.type === "culture") ? [e.key] : [] }).open();
		} });
		plugin.addCommand({ id: "read-as", name: "Read notes as…", icon: "eye", callback: () => {
			new TextPrompt(plugin, "Read as which group? (empty shows everything)", plugin.settings.readAs ?? "", (v) => {
				plugin.settings.readAs = v.trim() || undefined;
				void plugin.saveSettings().then(readerChanged);
			}).open();
		} });
		plugin.addCommand({ id: "add-move", name: "Move this place from a date…", icon: "move", callback: () => {
			const e = plugin.activeEntity();
			const file = e && plugin.app.vault.getAbstractFileByPath(e.path);
			if (!e || e.type !== "place" || !(file instanceof TFile)) return void new Notice("Open a place note first.");
			const cal = plugin.calendars.get(e.calendar);
			toolSheet(plugin, {
				title: `Move ${e.name} from a date`,
				icon: "move",
				intro: "The place keeps its old position before this date and is drawn at the new one from then on.",
				fields: [
					{ key: "from", kind: "date", label: "From", value: "", calendar: cal.id },
					{ key: "where", kind: "text", label: "Position", placeholder: "120, 340", hint: "x, y on an image map, or latitude, longitude" },
				],
				check: (v) => (!plugin.parseDate(v.from, cal.id) ? "Give the date it moves." : !readPair(v.where) ? "A position is two numbers, like 120, 340." : undefined),
				submit: "Move it",
				run: (v) => {
					const d = plugin.parseDate(v.from, cal.id);
					const pair = readPair(v.where);
					if (!d || !pair) return;
					void plugin.editFrontmatter(file, (fm) => {
						// Moves written as a list stay a list (the move is added to it, not written over it).
						if (Array.isArray(fm.moves)) {
							fm.moves = [...(fm.moves as unknown[]), { from: formatDay(d.start, cal), position: `${pair[0]}, ${pair[1]}` }];
							return;
						}
						const moves = fm.moves && typeof fm.moves === "object" ? (fm.moves as Record<string, unknown>) : {};
						moves[formatDay(d.start, cal)] = `${pair[0]}, ${pair[1]}`;
						fm.moves = moves;
					}, `${e.name}: moves`);
				},
			});
		} });
		plugin.addCommand({ id: "date-diff", name: "What changed between two dates…", icon: "git-compare", callback: () => askDateDiff(plugin) });
		plugin.addCommand({ id: "history-reader", name: "History reader (chronicle for this note)", icon: "scroll-text", checkCallback: (checking) => {
			const file = plugin.app.workspace.getActiveFile();
			if (!file) return false;
			if (!checking) new LegendsModal(plugin, file.path).open();
			return true;
		} });
		plugin.addCommand({ id: "continuity-report", name: "Continuity report (check dates and contradictions)", icon: "shield-alert", callback: () => new ContinuityReportModal(plugin).open() });
		plugin.addCommand({ id: "import-map-data", name: "Import map data…", icon: "map", callback: () => new MapImportModal(plugin).open() });
		plugin.addCommand({ id: "open-flags", name: "Realm flags", icon: "flag", callback: () => {
			showHeraldryTab("flag");
			plugin.runAction("open-heraldry");
		} });
		plugin.addCommand({ id: "open-house-arms", name: "House arms", icon: "shield", callback: () => {
			showHeraldryTab("arms");
			plugin.runAction("open-heraldry");
		} });
		plugin.addCommand({ id: "heraldry-finish", name: "Heraldry finish (light and outline)", icon: "sun", callback: () => new FinishModal(plugin).open() });
		plugin.addCommand({
			id: "export-emblems",
			name: "Export all coats of arms and flags",
			icon: "download",
			callback: () => {
				const rows = plugin.index.all("culture").flatMap((e) => [{ e, coa: coaOf(plugin, e), kind: "arms" as const }, { e, coa: coaOf(plugin, e, "flag"), kind: "flag" as const }]).filter((r) => r.coa);
				if (!rows.length) return void new Notice("No coats of arms or flags to export yet.");
				for (const kind of ["arms", "flag"] as const) {
					const list = rows.filter((r) => r.kind === kind).map((r) => ({ e: r.e, coa: r.coa as Coa }));
					if (list.length) void exportAll(plugin, list, kind, "svg", creditLine);
				}
			},
		});
		// ---- Views and exports ----
		plugin.addCommand({ id: "save-view", name: "Save this view", icon: "bookmark-plus", callback: () => plugin.saveCurrentView() });
		plugin.addCommand({ id: "open-saved-view", name: "Open a saved view", icon: "bookmark", callback: () => plugin.pickSavedView() });
		plugin.addCommand({ id: "toggle-animations", name: "Animations on or off", icon: "sparkles", callback: () => void setAnimations(plugin, plugin.settings.motion === "off") });
	plugin.addCommand({ id: "preview-players", name: "Preview as players", icon: "eye", callback: () => plugin.setPreview(!plugin.previewPlayers) });
	plugin.addCommand({ id: "player-export", name: "Export a player-safe copy", icon: "users", callback: () => plugin.pickWorld("Player-safe copy of which world?", (w) => exportPlayerCopy(plugin, w ?? "")) });
	plugin.addCommand({ id: "website", name: "Export a world as a website", icon: "globe", callback: () => plugin.pickWorld("Website of which world?", (w) => void exportWebsite(plugin, w)) });
		plugin.addCommand({ id: "world-book", name: "Export a world book (web page / PDF)", icon: "book-open", callback: () => plugin.pickWorld("World book of which world?", (w) => void exportWorldBook(plugin, w)) });
		plugin.addCommand({
			id: "export-gedcom",
			name: "Export family tree (GEDCOM)",
			icon: "file-output",
			callback: () => plugin.exportGedcomPrompt(),
		});
		plugin.addCommand({ id: "rebuild-index", name: "Rebuild index", icon: "refresh-cw", callback: () => {
			plugin.index.rebuild();
			new Notice(`UniverseView indexed ${plugin.index.entities.size} notes.`);
		} });
	}

export function registerFileMenu(plugin: UniverseViewPlugin) {
		plugin.registerEvent(
			plugin.app.workspace.on("file-menu", (menu, file) => {
				if (file instanceof TFile && file.extension === "md") addNoteItems(plugin, menu, file);
				else if (file instanceof TFolder) {
					// A folder with a folder note stands for that note (House Whitmore's folder is House Whitmore),
					// whichever plugin handles folder notes.
					const note = folderNoteOf(plugin, file);
					if (note) addNoteItems(plugin, menu, note, "universeview", plugin.index.get(note.path)?.name ?? note.basename);
					addFolderItems(plugin, menu, file, note ? "universeview-folder" : "universeview");
				}
			}),
		);
		plugin.registerEvent(
			plugin.app.workspace.on("editor-menu", (menu, _editor, info) => {
				if (info.file) addNoteItems(plugin, menu, info.file);
			}),
		);
	}

/**
	 * UniverseView's part of a note's right-click menu, in one block: Inspect first, then the views it
	 * shows in, then adding to it, then its icon. `section` keeps a folder's own block apart from these.
	 */
export function addNoteItems(plugin: UniverseViewPlugin, menu: Menu, file: TFile, section = "universeview", label?: string) {
		const e = plugin.index.get(file.path);
		const item = (title: string, icon: string, run: () => void) =>
			menu.addItem((i) => i.setTitle(title).setIcon(icon).setSection(section).onClick(run));
		// Obsidian's own menu is long already: UniverseView adds Inspect, its two submenus, and one "More" for the rest.
		if (!e) {
			item("Inspect", "panel-right", () => void plugin.inspect(file.path, "about"));
			addSubmenu(menu, "More", "ellipsis", (m) => {
				m.addItem((i) => i.setTitle("Suggest a type…").setIcon("wand-2").onClick(() => new DetectModal(plugin, file.path).open()));
				m.addItem((i) => i.setTitle("Change icon…").setIcon("smile-plus").onClick(() => changeNoteIcon(plugin, file)));
			}, "UniverseView", section);
			return;
		}
		item(label ? `Inspect ${label}` : "Inspect", "panel-right", () => void plugin.inspect(e.key));
		addShortcutMenus(menu, plugin, e, section);
		addSubmenu(menu, "More", "ellipsis", (m) => {
			if (e.type === "person") relativeMenu(m, plugin, e);
			if (e.type === "place") m.addItem((i) => i.setTitle("Add event here…").setIcon("calendar-plus").onClick(() => plugin.createEntityPrompt({ type: "event", places: [e.name] })));
			m.addItem((i) => i.setTitle("Change icon…").setIcon("smile-plus").onClick(() => changeNoteIcon(plugin, file)));
		}, "UniverseView", section);
	}

/** Right-click items for a folder: open each view limited to it (one folder per world). */
export function addFolderItems(plugin: UniverseViewPlugin, menu: Menu, folder: TFolder, section = "universeview") {
		const top = folder.path.split("/")[0];
		const scope = folder.isRoot() ? "" : top;
		const name = folder.isRoot() ? "the whole vault" : `“${top}”`;
		// One entry for the five views of this folder, so the file explorer's menu stays short.
		addSubmenu(menu, `${folder.isRoot() ? "Vault" : "Folder"} in UniverseView`, "panels-top-left", (m) => {
			const item = (title: string, icon: string, run: () => void) => m.addItem((i) => i.setTitle(title).setIcon(icon).onClick(run));
			item(`Overview of ${name}`, "library", () => void plugin.activateView(VIEW_OVERVIEW, { scope }));
			if (!folder.isRoot()) item("Folder in the Library", "panels-top-left", () => void plugin.activateView(VIEW_EXPLORER, { explorer: { selected: folder.path, isFolder: true } }));
			item("Timeline", "calendar-range", () => void plugin.activateView(VIEW_TIMELINE, { options: { filter: { folder: scope } } }));
			item("Map", "map", () => void plugin.activateView(VIEW_MAP, { options: { folder: scope } }));
			item("Connections", "waypoints", () => void plugin.activateView(VIEW_NETWORK, { options: { filter: { folder: scope } } }));
		}, "UniverseView", section);
	}

/**
 * A command whose name follows a setting (a view's name can change with the world's words). Obsidian
 * writes the plugin's name in front of every command's name, so the name needs a setter as well as a
 * getter: with only a getter, that write fails and the rest of the commands never get added.
 */
function liveName<T extends Omit<Command, "name">>(base: () => string, cmd: T): T & Command {
	let prefix = "";
	return Object.defineProperty(cmd, "name", {
		get: () => prefix + base(),
		set: (v: string) => {
			const b = base();
			prefix = v.endsWith(b) ? v.slice(0, v.length - b.length) : "";
		},
		enumerable: true,
		configurable: true,
	}) as T & Command;
}
