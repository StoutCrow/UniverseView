import { pluginEnabled } from "../internals";
import { buildLabel } from "../version";
import { readerChanged } from "./storyblocks";
import { App, Component, Notice, PluginSettingTab, Setting, debounce, type SettingDefinition, type SettingDefinitionGroup, type SettingDefinitionItem, type SettingDefinitionPage } from "obsidian";
import type UniverseViewPlugin from "../main";
import { ENTITY_TYPES } from "../types";
import type { CalendarDef } from "../types";
import { SECONDARY_STYLES, parseColour, readStyle, toHex, type PlaceColours } from "../index/placecolour";
import { DEFAULT_FIELD_ALIASES, DEFAULT_SETTINGS, parseMapCategories, parseMappingLines, type TreeClick } from "../settings";
import { CustomCalendar } from "../dates/calendars";
import { formatDay } from "../dates/parser";
import { tileSet } from "./tileset";
import { TYPE_LABELS, el, glyph, helpTip, icon, keyNote, tuckDescriptions } from "../render/common";
import { GROUP_KINDS } from "../render/houses";
import { WORD_OVERRIDES, builtInWords } from "../index/worldsetting";
import { PLACE_GROUPS, defaultRoles, defaultStatuses, groupOfKind, normaliseKind } from "../index/placekinds";
import { chooseWorldSetting, settingGallery } from "./worldsettingui";
import { renderThemeCards, type MyThemes } from "./themecards";
import { SOUND_SETS, themeSoundName } from "./sounds";
import { previewButtons, previewEdges, previewFonts, previewHeadings, previewIcons, previewRadius, previewTabs, stylePicker } from "./stylepicker";
import { TourModal } from "./Tour";
import { DEFAULT_FILE_STRENGTH, DEFAULT_GROUP_ICONS, DEFAULT_TYPE_ICONS, applyIconSettings, fileStrengthNames } from "./icons";
import { BUTTON_STYLES, EDGE_STYLES, FONT_STYLES, HEADING_STYLES, ICON_STYLES, MOTIONS, looksOf, TAB_STYLES, THEMES, TACTILE_PARTS, TACTILE_PRESETS, RADIUS_PRESETS, LOOK_KEYS, adoptTheme, applyAppearance, currentThemeId, applyThemeLook, captureLook, personalSurface, surfaceOf, themeRadius } from "../appearance";

import { BUILT_IN_PRESETS, applyLook, currentLook, matchingPreset } from "./mappresets";
import { builtInChangelog, renderHistory } from "./WhatsNew";
import { WelcomeVideoModal } from "./Welcome";
import { REL_KINDS, presetKinds, relLabel } from "../index/relkinds";
import { CalendarEditorModal } from "./CalendarEditor";
import { TidyModal } from "./tidy";
import { rowEditor, type Field, type RowEditorOptions } from "./rows";
import { DEFAULT_TIER_NAMES, TIER_NAME_PRESETS, pluralOf, tierName, tierWords, type TierName } from "../index/realms";
import type { TierStyle } from "./territorystyle";
import { tierStyleEditor } from "./tierstyleeditor";
import { TagStandardModal } from "./tagstandard";
import { NormaliseTagsModal } from "./NormaliseTags";
import { CALENDAR_PRESETS } from "../dates/calendar-presets";
import { ConfirmPrompt } from "./TextPrompt";
import { LANGUAGES, allForms, t as tr, tIf } from "../i18n";
import { matchesSetting } from "./settingsearch";
import { CUSTOM_INPUTS, loadCustomFields, parseCustomFields } from "../import/fieldschema";

/** The color a CSS variable currently resolves to, for the color pickers. */
function resolveColor(key: string): string {
	const name = key === "accent" ? "--universeview-accent" : `--universeview-${key}-color`;
	const probe = activeDocument.body.createDiv();
	probe.style.color = `var(${name})`;
	const rgb = getComputedStyle(probe).color;
	probe.remove();
	const m = rgb.match(/\d+(\.\d+)?/g);
	if (!m || m.length < 3) return "#888888";
	return "#" + m.slice(0, 3).map((n) => Math.round(+n).toString(16).padStart(2, "0")).join("");
}

/** The settings' pages, each holding the sections whose headings start as named here (anything else goes on the first). */
const PAGES: { id: string; label: string; heads: string[] }[] = [
	{ id: "appearance", label: "Theme & colours", heads: ["World setting", "Appearance", "Era themes"] },
	{ id: "surface", label: "Theme settings", heads: ["Selected theme", "Buttons, tabs", "Icons and headings", "Fonts", "Roundness", "Surface and tactile", "Motion and density", "Sounds", "My themes"] },
	{ id: "views", label: "Views & panels", heads: ["Views", "Inspector", "Icons", "Hover cards"] },
	{ id: "notes", label: "Notes & families", heads: ["Recognising notes", "New notes", "Folder notes", "Writing and families", "Relationships"] },
	{ id: "time", label: "Time & calendars", heads: ["Timeline", "Changes over time", "Calendars"] },
	{ id: "maps", label: "Maps", heads: ["Maps", "Map look"] },
	{ id: "realms", label: "Realms & tiers", heads: ["Realms and tiers", "Coats of arms and flags"] },
	{ id: "tools", label: "Map tools", heads: ["Drawing and snapping", "Fill", "Shaping borders"] },
	{ id: "about", label: "About", heads: ["About"] },
	// Last, because a heading that no page names lands on the first one.
	{ id: "common", label: "Common", heads: ["Common"] },
];

/** The rows the Common page repeats (by name; they are built again from the same code, so they write the same settings). */
const COMMON_ROWS = ["Setting", "Colours", "Motion", "Density", "Animations", "Writing sounds", "Volume", "Default calendar", "Default view", "Open notes in a new tab", "Show hover cards", "Opens on", "Language"];

/** A row's name or description, without its help mark. */
function rowText(e: Element | null | undefined): string {
	if (!e) return "";
	const copy = e.cloneNode(true) as HTMLElement;
	copy.querySelectorAll(".universeview-help").forEach((x) => x.remove());
	return (copy.textContent ?? "").trim();
}

/** The settings in the top tabs and, inside the larger ones, sub-tabs: shared by the settings window and the dashboard. */
export const SETTINGS_GROUPS: { id: string; label: string; icon: string; pages: string[] }[] = [
	{ id: "common", label: "Common", icon: "sliders-horizontal", pages: ["common"] },
	{ id: "look", label: "Look & cards", icon: "palette", pages: ["appearance", "surface", "views"] },
	{ id: "notes", label: "Notes & families", icon: "file-text", pages: ["notes"] },
	{ id: "time", label: "Time & calendars", icon: "calendar-days", pages: ["time"] },
	{ id: "maps", label: "Maps & realms", icon: "map", pages: ["maps", "realms", "tools"] },
	{ id: "about", label: "About", icon: "info", pages: ["about"] },
];

const pageName = (p: { id: string; label: string }) => tIf(`settings.page.${p.id}`, p.label);
const groupName = (g: { id: string; label: string }) => tIf(`settings.group.${g.id}`, g.label);

export const pageLabel = (id: string) => { const p = PAGES.find((x) => x.id === id); return p ? pageName(p) : id; };

const PAGE_DESC: Record<string, string> = {
	common: "The settings changed most: theme, colours, motion, sounds, calendar",
	appearance: "World setting, theme cards, colours, fonts",
	surface: "The selected theme's buttons, tabs, edges, icons, headings, surface, motion and density",
	views: "Timeline and family tree sizes, the inspector, icons and hover cards",
	notes: "How notes are recognised, created and filed, and how people and relationships are written",
	time: "Timeline and calendars",
	maps: "Maps and how they look",
	realms: "Realm tiers, territory styles, coats of arms and flags",
	tools: "Drawing, snapping, fill and border tools",
	about: "Version and what's new",
};

/** What a page's entry shows beside its name, so the current choice is visible without opening it. */
const PAGE_VALUES: Record<string, (p: UniverseViewPlugin) => string> = {
	appearance: (p) => THEMES.find((t) => t.id === p.settings.theme)?.name ?? "",
	surface: (p) => THEMES.find((t) => t.id === p.settings.theme)?.name ?? "",
	about: (p) => buildLabel(p.manifest.version).short,
};

/** Sections that fold shut under their heading (shut until opened). */
const FOLD_SECTIONS = ["Buttons, tabs and edges", "Icons and headings", "Fonts", "Roundness", "Surface and tactile", "Motion and density", "Sounds", "My themes"];

/** A built row (or block), the blocks that go with it, and whether it has been shown yet. */
interface Entry {
	el: HTMLElement;
	extras: HTMLElement[];
	used?: boolean;
}

interface Section {
	heading: string;
	group: SettingDefinitionGroup;
}

export class UniverseViewSettingTab extends PluginSettingTab {
	constructor(app: App, private plugin: UniverseViewPlugin) {
		super(app, plugin);
	}

	private async save(reindex = true) {
		await this.plugin.saveSettings();
		if (reindex) this.plugin.index.requestRebuild();
	}

	/** The page opened from a view's settings button, shown first until the settings close. */
	private pinned?: string;

	/** Owns the rendered version history while the settings are open. */
	private history = new Component();

	/** The folding sections that are open right now. */
	private open = new Set<string>();

	private toggleFold(name: string) {
		if (!this.open.delete(name)) this.open.add(name);
		this.update();
	}

	/** A heading with a button that folds or opens the rows under it (the dashboard draws these headings itself; Obsidian's page adds its own button). */
	private foldHeading(containerEl: HTMLElement, name: string) {
		new Setting(containerEl).setName(name).setHeading().addExtraButton((b) => b.setIcon(this.open.has(name) ? "chevron-down" : "chevron-right").setTooltip(this.open.has(name) ? "Fold up" : "Open").onClick(() => this.toggleFold(name)));
	}
	/** The rows built for the current definitions, each shown once (see show()). */
	private entries: Entry[] = [];

	/**
	 * Obsidian's declarative settings: one page per topic, a group per section, an item per row (so
	 * Obsidian's settings search finds every setting). The rows themselves are built as before and
	 * moved into the rows Obsidian makes for them.
	 */
	getSettingDefinitions(): SettingDefinitionItem[] {
		if (this.plugin.settingsTabRequest) {
			this.pinned = this.plugin.settingsTabRequest;
			this.plugin.settingsTabRequest = undefined;
		}
		let built: { entries: Entry[]; sections: Section[] };
		try {
			built = this.collect();
		} catch (err) {
			console.error("UniverseView: couldn't build the settings", err);
			return [];
		}
		this.entries = built.entries;
		const pages = PAGES.map((p) => ({ ...p, groups: [] as SettingDefinitionGroup[] }));
		for (const sec of built.sections) (pages.find((p) => p.heads.some((h) => sec.heading.startsWith(h))) ?? pages[0]).groups.push(sec.group);
		const pinned = pages.find((p) => p.id === this.pinned);
		// The dashboard's Settings has a Modules page first: here it's a page with one row that opens it, so
		// both lists of pages start the same way (the switches need the dashboard's own page to draw).
		const modules: SettingDefinitionPage = {
			type: "page",
			name: "Modules",
			desc: "Switch off the parts you don't use",
			items: [{ type: "group", cls: "universeview-settings", items: [{
				name: "Modules",
				desc: "Switch off what you don't use: it leaves the dashboard, the ribbon and the actions list. Notes aren't touched.",
				render: (setting: Setting) => {
					setting.addButton((b) => b.setButtonText("Open the modules page").setCta().onClick(() => {
						(this.app as unknown as { setting?: { close?(): void } }).setting?.close?.();
						void this.plugin.openHubBeside("tab", { section: "settings", tab: "set-modules" });
					}));
				},
			}] }],
		};
		return [
			...(pinned?.groups ?? []),
			modules,
			...SETTINGS_GROUPS.map((g): SettingDefinitionPage => {
				const sub = g.pages.map((id) => pages.find((p) => p.id === id)).filter((p): p is (typeof pages)[number] => !!p && p !== pinned).map((p): SettingDefinitionPage => ({ type: "page", name: pageName(p), desc: PAGE_DESC[p.id] ?? p.heads.join(", "), displayValue: PAGE_VALUES[p.id] ? () => PAGE_VALUES[p.id](this.plugin) : undefined, items: p.groups }));
				if (!sub.length) return { type: "page", name: groupName(g), items: [] };
				// A section headed with the page's own name ("Common" on Common) would say it twice under Obsidian's back button.
				const unnamed = (page: SettingDefinitionPage, name: string): SettingDefinitionPage => ({ ...page, name, items: page.items?.map((it) => ((it as SettingDefinitionGroup).type === "group" && (it as SettingDefinitionGroup).heading === name ? { ...(it as SettingDefinitionGroup), heading: undefined } : it)) });
				return sub.length === 1 ? unnamed(sub[0], groupName(g)) : { type: "page", name: groupName(g), desc: sub.map((x) => x.name).join(", "), items: sub.map((x) => unnamed(x, x.name)) };
			}).filter((p) => p.items?.length),
		];
	}

	hide() {
		this.pinned = undefined;
		this.history.unload();
		super.hide();
	}

	/** Builds every row into a box off the page and sorts them into sections by heading. */
	private collect(): { entries: Entry[]; sections: Section[] } {
		const box = createDiv({ cls: "universeview-settings" });
		this.build(box);
		const entries: Entry[] = [];
		const sections: Section[] = [];
		let items: SettingDefinition[] | undefined;
		let last: Entry | undefined;
		const text = rowText;
		// No folding here: a row that isn't visible is left out of Obsidian's settings search, so every section stays open in its window (the dashboard folds its own).
		// The Common page repeats rows found elsewhere, so Obsidian's search lists only the originals.
		let repeated = false;
		const section = (heading: string, help?: string) => {
			items = [];
			last = undefined;
			repeated = heading === "Common";
			const buttons: NonNullable<SettingDefinitionGroup["extraButtons"]> = [];
			if (help) buttons.push((b) => b.setIcon("info").setTooltip(help));
			sections.push({
				heading,
				group: { type: "group", heading: heading || undefined, cls: "universeview-settings", items, extraButtons: buttons.length ? buttons : undefined },
			});
		};
		for (const child of Array.from(box.children) as HTMLElement[]) {
			if (child.hasClass("setting-item-heading")) {
				section(text(child.querySelector(".setting-item-name")), child.querySelector<HTMLElement>(".universeview-help")?.dataset.help);
				continue;
			}
			if (!items) section("");
			// A row, or a block with a row of its own (a list editor); anything else belongs to the row above.
			const row = child.hasClass("setting-item") ? child : child.querySelector<HTMLElement>(".setting-item");
			if (!row && last) {
				last.extras.push(child);
				continue;
			}
			const i = entries.length;
			last = { el: child, extras: [] };
			entries.push(last);
			items!.push({
				name: text(row?.querySelector(".setting-item-name")),
				desc: text(row?.querySelector(".setting-item-description")) || undefined,
				searchable: !!row && !repeated,
				render: (setting) => this.show(i, setting),
			});
		}
		return { entries, sections };
	}

	/** Moves a built row into the row Obsidian made for it. */
	private show(i: number, setting: Setting) {
		// Every built row can be shown once: showing the page again builds them afresh.
		if (!this.entries[i] || this.entries[i].used) this.entries = this.collect().entries;
		const e = this.entries[i];
		if (!e) return;
		e.used = true;
		const row = setting.settingEl;
		row.empty();
		if (e.el.hasClass("setting-item")) {
			row.addClass(...Array.from(e.el.classList));
			row.append(...Array.from(e.el.childNodes));
		} else {
			row.addClass("uv-setting-block");
			row.append(e.el);
		}
		if (e.extras.length) {
			row.addClass("uv-setting-with-extra");
			row.append(...e.extras);
		}
		// Long explanations wait behind a "?" (and the name) instead of filling the page.
		tuckDescriptions(row);
	}

	/** Coats of arms and flags: where exported pictures go, and how big. */
	private emblems(containerEl: HTMLElement) {
		const s = this.plugin.settings;
		const head = new Setting(containerEl).setName("Coats of arms and flags").setHeading();
		helpTip(head.nameEl, "Export a design from the forge (its Export button), or every house's arms or every realm's flag from their pages. Pictures are written into the vault, replacing ones of the same name.");
		const mapRow = new Setting(containerEl).setName("Show on the map").addToggle((t) => t.setValue(s.heraldryOnMap !== false).onChange(async (v) => {
			s.heraldryOnMap = v;
			await this.save(false);
		}));
		helpTip(mapRow.nameEl, "A flag (or arms) over its land, and the small mark beside it in the ranking. This is the same as the map's own Flags switch, for every map.");
		const cardRow = new Setting(containerEl).setName("Show on cards and icons").addToggle((t) => t.setValue(s.heraldryOnCards !== false).onChange(async (v) => {
			s.heraldryOnCards = v;
			await this.save(false);
		}));
		helpTip(cardRow.nameEl, "The small coat of arms or flag beside a name: hover cards, the inspector, the nation bars and the Houses page.");
		const noteRow = new Setting(containerEl).setName("Show on notes").addToggle((t) => t.setValue(s.heraldryOnNotes !== false).onChange(async (v) => {
			s.heraldryOnNotes = v;
			await this.save(true);
		}));
		helpTip(noteRow.nameEl, "A note that has arms or a flag shows them as a small badge at the top right of its tab. Click the badge to open the forge. Any kind of note can have them: use the commands Design arms for this note and Design a flag for this note.");
		new Setting(containerEl)
			.setName("Export folder")
			.setDesc("Where exported pictures go, with a credits note listing who drew each charge.")
			.addText((t) => t.setPlaceholder("UniverseView/Emblems").setValue(s.armsExportFolder ?? "").onChange(async (v) => {
				s.armsExportFolder = v.trim() || undefined;
				await this.save(false);
			}));
		new Setting(containerEl)
			.setName("PNG size")
			.setDesc("How many pixels across an exported PNG is. SVG pictures are sharp at any size.")
			.addDropdown((d) => d.addOptions({ "256": "256", "512": "512", "1024": "1024", "2048": "2048" }).setValue(String(s.armsExportSize ?? 1024)).onChange(async (v) => {
				s.armsExportSize = Number(v);
				await this.save(false);
			}));
	}

	/** Map tools: how drawing, snapping, Fill and the border tools behave (each tool's banner changes these too). */
	private mapTools(containerEl: HTMLElement) {
		const s = this.plugin.settings;
		const toggle = (name: string, desc: string, get: () => boolean, put: (v: boolean) => void) =>
			new Setting(containerEl).setName(name).setDesc(desc).addToggle((t) => t.setValue(get()).onChange(async (v) => {
				put(v);
				await this.save(false);
			}));
		const drawHead = new Setting(containerEl).setName("Drawing and snapping").setHeading();
		helpTip(drawHead.nameEl, "How Paint, New area, Expand, Reshape and Brush behave. The switches on each tool's banner change these too, and are remembered.");
		new Setting(containerEl)
			.setName("Tool panels")
			.setDesc("Game style docks each map tool's controls on the map, with swatches and a land palette, and gives the coat of arms forge the same look; Obsidian style keeps plain bars and the theme's colours.")
			.then((row) => tileSet(row.controlEl, [["hud", "Game style", "Docked panels with swatches and a land palette"], ["plain", "Obsidian style", "Plain bars in the theme's colours"]], s.mapToolStyle ?? "hud", (v) => void (async () => {
				s.mapToolStyle = v as "hud" | "plain";
				await this.save(false);
				this.plugin.applyMapToolStyle();
			})()));
		new Setting(containerEl)
			.setName("Panel tone")
			.setDesc("Game style only: in the theme's own colours, fonts and buttons, or always dark ink or light parchment.")
			.then((row) => tileSet(row.controlEl, [["theme", "The theme's", "The theme's own colours, fonts and buttons"], ["ink", "Ink", "Always dark"], ["parchment", "Parchment", "Always light"]], s.mapHudTone ?? "theme", (v) => void (async () => {
				s.mapHudTone = v as "theme" | "ink" | "parchment";
				await this.save(false);
				this.plugin.applyMapToolStyle();
			})()));
		toggle("Snap to coasts and rivers", "On image maps, corners snap onto the coast, lake shores and rivers in the picture (hold Alt to place freely).", () => s.snapWater !== false, (v) => (s.snapWater = v));
		toggle("Follow borders and coasts", "Between two snapped corners the line follows the neighbour's border or the coast, all the way round inlets, instead of cutting straight across.", () => s.followEdges !== false, (v) => (s.followEdges = v));
		toggle("Keep off other lands", "Expanding, brushing or filling, new ground stops at other territories' borders instead of covering them.", () => s.keepOffOthers !== false, (v) => (s.keepOffOthers = v));
		new Setting(containerEl)
			.setName(tr("settings.name.brush-size"))
			.setDesc(tr("settings.desc.how-wide-the-territory-brush"))
			.addSlider((sl) => sl.setLimits(4, 120, 2).setValue(s.brushSize ?? 22).onChange(async (v) => {
				s.brushSize = v;
				await this.save(false);
			}));

		const fillHead = new Setting(containerEl).setName("Fill").setHeading();
		helpTip(fillHead.nameEl, "The Fill tool's starting choices. Changing them on the Fill banner changes them here too.");
		new Setting(containerEl)
			.setName(tr("settings.name.fill-by"))
			.setDesc(tr("settings.desc.land-sea-fills-everything-joined"))
			.addDropdown((d) => d.addOptions({ ground: "Land / sea", colour: "Same colour" }).setValue(s.fillBy ?? "ground").onChange(async (v) => {
				s.fillBy = v as "ground" | "colour";
				await this.save(false);
			}));
		toggle("Cross rivers", "Filling land carries on over rivers to the land beyond, stopping only at the sea, lakes and other lands.", () => !!s.fillCrossRivers, (v) => (s.fillCrossRivers = v));
		new Setting(containerEl)
			.setName(tr("settings.name.close-gaps"))
			.setDesc(tr("settings.desc.stops-a-fill-leaking-through"))
			.addDropdown((d) => d.addOptions({ "0": "No gap closing", "1": "Tiny gaps", "2": "Small gaps", "4": "Wide gaps" }).setValue(String(s.fillGaps ?? 2)).onChange(async (v) => {
				s.fillGaps = Number(v);
				await this.save(false);
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.colour-tolerance"))
			.setDesc(tr("settings.desc.filling-by-colour-how-different"))
			.addSlider((sl) => sl.setLimits(2, 60, 1).setValue(s.fillTolerance ?? 14).onChange(async (v) => {
				s.fillTolerance = v;
				await this.save(false);
			}));

		const shapeHead = new Setting(containerEl).setName("Shaping borders").setHeading();
		helpTip(shapeHead.nameEl, "Simplify takes corners away for good; Roughen only changes how borders look (Settings → Maps & realms → Map look).");
		new Setting(containerEl)
			.setName(tr("settings.name.simplify-strength"))
			.setDesc(tr("settings.desc.simplify-s-starting-strength-how"))
			.addSlider((sl) => sl.setLimits(1, 15, 1).setValue(s.simplifyPx ?? 3).onChange(async (v) => {
				s.simplifyPx = v;
				await this.save(false);
			}));
	}

	/** Set by the dashboard while it shows a settings page, so changes that add or remove rows redraw it. */
	hubRedraw?: () => void;

	update() {
		super.update();
		this.hubRedraw?.();
	}

	/** One page of settings, drawn straight into the dashboard. */
	renderPage(id: string, host: HTMLElement) {
		const box = el("div", { cls: "universeview-settings" }, host);
		this.build(box, id === "common");
		let page = PAGES[0].id;
		let hidden = false;
		let folded = false;
		for (const child of Array.from(box.children)) {
			if (child.hasClass("setting-item-heading")) {
				const name = child.querySelector(".setting-item-name")?.textContent ?? "";
				page = (PAGES.find((p) => p.heads.some((h) => name.startsWith(h))) ?? PAGES[0]).id;
				// The tactile section only shows while Tactile is on.
				hidden = false;
				folded = FOLD_SECTIONS.includes(name) && !this.open.has(name);
			} else if (!child.hasClass("setting-item-heading") && folded) {
				// A folded section keeps only its heading.
				child.remove();
				continue;
			}
			if (page !== id || hidden) child.remove();
		}
	}

	/** Set while a search builds the rows, so the theme cards (which can't match anything) are left out. */
	private searching = false;

	/** The settings that answer a search, drawn into the dashboard under a muted "page · section" line each; returns how many. */
	searchPage(query: string, host: HTMLElement): number {
		const box = el("div", { cls: "universeview-settings" }, host);
		this.searching = true;
		try {
			this.build(box, false);
		} finally {
			this.searching = false;
		}
		let heading = "";
		let page = PAGES[0];
		let keep = false;
		let where = "";
		let shown = 0;
		for (const child of Array.from(box.children) as HTMLElement[]) {
			if (child.hasClass("setting-item-heading")) {
				heading = rowText(child.querySelector(".setting-item-name"));
				page = PAGES.find((p) => p.heads.some((h) => heading.startsWith(h))) ?? PAGES[0];
				keep = false;
				child.remove();
				continue;
			}
			const row = child.hasClass("setting-item") ? child : child.querySelector<HTMLElement>(".setting-item");
			if (row) {
				const name = rowText(row.querySelector(".setting-item-name"));
				keep = !!name && matchesSetting({ name, desc: rowText(row.querySelector(".setting-item-description")), heading }, query);
				if (keep) shown++;
			}
			if (!keep) {
				child.remove();
				continue;
			}
			const here = `${pageName(page)} · ${heading}`;
			if (here !== where) {
				where = here;
				box.insertBefore(createDiv({ cls: "uv-settings-hit-where", text: heading ? here : pageName(page) }), child);
			}
		}
		return shown;
	}

	/** The Common page's rows: the same builders run again, so each writes the same setting as its original. */
	private commonRows(containerEl: HTMLElement) {
		new Setting(containerEl).setName("Common").setHeading();
		const tmp = createDiv();
		this.build(tmp, false);
		let keep = false;
		for (const child of Array.from(tmp.children) as HTMLElement[]) {
			if (child.hasClass("setting-item-heading")) {
				keep = false;
				continue;
			}
			const row = child.hasClass("setting-item") ? child : child.querySelector<HTMLElement>(".setting-item");
			if (row) keep = COMMON_ROWS.flatMap(allForms).includes(rowText(row.querySelector(".setting-item-name")));
			else if (child.hasClass("universeview-theme-groups")) keep = true;
			if (keep) containerEl.append(child);
		}
	}

	/** Every row, in order, under its section headings (the Common page's first, unless it's left out for a search). */
	/** Era themes: named periods, each with the look it brings when the story clock reaches it. */
	private eraThemeRows(containerEl: HTMLElement) {
		const s = this.plugin.settings;
		const rows = s.eraThemes ?? [];
		const keep = async (redraw: boolean) => {
			s.eraThemes = rows;
			await this.save(false);
			this.plugin.followEra();
			if (redraw) this.update();
		};
		new Setting(containerEl).setName("Era themes").setHeading();
		const now = this.plugin.eraNow();
		new Setting(containerEl)
			.setName("Looks follow the story clock")
			.setDesc(now ? `Showing ${THEMES.find((t) => t.id === now.theme)?.name ?? now.theme} for ${now.name || now.from}. Your own theme returns outside your periods.` : "Give a period of your history its own theme. It shows while the story clock is in that period, until the next one begins. Your own theme is not changed.")
			.addToggle((t) => t.setValue(!s.eraThemesOff).onChange(async (v) => {
				s.eraThemesOff = v ? undefined : true;
				await keep(true);
			}));
		rows.forEach((r, i) => {
			const row = new Setting(containerEl).setName(r.name || `Period ${i + 1}`);
			const check = () => row.setDesc(this.plugin.parseDate(r.from, s.defaultCalendar) ? "" : "Type the date it begins, such as 1485.");
			check();
			row
				.addText((t) => t.setPlaceholder("Name").setValue(r.name).onChange(async (v) => {
					r.name = v;
					row.setName(v || `Period ${i + 1}`);
					await keep(false);
				}))
				.addText((t) => t.setPlaceholder("Begins").setValue(r.from).onChange(async (v) => {
					r.from = v;
					check();
					await keep(false);
				}))
				.addDropdown((d) => d.addOptions(Object.fromEntries(THEMES.map((t) => [t.id, t.name]))).setValue(currentThemeId(r.theme)).onChange(async (v) => {
					r.theme = v as typeof r.theme;
					await keep(false);
				}))
				.addExtraButton((b) => b.setIcon("trash-2").setTooltip("Remove this period").onClick(async () => {
					rows.splice(i, 1);
					await keep(true);
				}));
		});
		new Setting(containerEl).addButton((b) => b.setButtonText("Add a period").onClick(async () => {
			const day = this.plugin.clock.get();
			rows.push({ name: "", from: day === undefined ? "" : formatDay(day, this.plugin.calendars.get(s.defaultCalendar), "year"), theme: s.theme });
			await keep(true);
		}));
	}

	private build(containerEl: HTMLElement, withCommon = true) {
		const s = this.plugin.settings;
		if (withCommon) this.commonRows(containerEl);

		// ---- World setting -------------------------------------------------------------------
		const worldHead = new Setting(containerEl).setName("World setting").setHeading();
		helpTip(worldHead.nameEl, "Only words and defaults change: what tiers, families and ranks are called, which kinds of place are offered, and the map look. Every property (`liege:`, `house:`, `kind: castle`) reads the same in all three, so you can switch at any time. Tier names and a map look of your own are kept.");
		new Setting(containerEl).setName(tr("settings.name.setting")).setDesc("Pick one: it applies at once, and you can switch any time. Your notes are never changed.");
		const current = s.worldSetting ?? "medieval";
		settingGallery(containerEl, current, (id) => void chooseWorldSetting(this.plugin, id).then(() => this.update()));
		// Words of your own: leave a box empty for the setting's word. Tier names have their own list under Realms and tiers.
		new Setting(containerEl).setName("Words of your own").setDesc("Rename a word of the world setting for this vault (house to clan, say). Leave a box empty to keep the setting's word.");
		const wordBox = containerEl.createDiv({ cls: "uv-tier-names" });
		const base = builtInWords(current);
		for (const [key, label] of WORD_OVERRIDES) {
			new Setting(wordBox).setName(label).setClass("uv-tier-name-row").addText((x) => {
				x.setPlaceholder(base[key]).setValue(s.wordOverrides?.[key] ?? "");
				x.inputEl.setAttr("aria-label", `Word for ${label}`);
				x.inputEl.addEventListener("change", () => void (async () => {
					const next = { ...(s.wordOverrides ?? {}) };
					if (x.getValue().trim()) next[key] = x.getValue().trim();
					else delete next[key];
					s.wordOverrides = Object.keys(next).length ? next : undefined;
					await this.save();
					this.plugin.index.requestRebuild();
				})());
			});
		}

		new Setting(containerEl)
			.setName(tr("settings.language"))
			.setDesc(tr("settings.language.desc"))
			.addDropdown((d) => {
				for (const [id, label] of LANGUAGES) d.addOption(id, label || tr("settings.language.follow"));
				d.setValue(s.language ?? "").onChange(async (v) => {
					s.language = v || undefined;
					await this.plugin.saveSettings();
					this.plugin.applyLanguage();
					this.update();
				});
			});

		this.appearance(containerEl);
		this.mapTools(containerEl);
		this.emblems(containerEl);

		// ---- Recognising notes ---------------------------------------------------------------
		const recogniseHead = new Setting(containerEl).setName("Recognising notes").setHeading();
		helpTip(recogniseHead.nameEl, "UniverseView reads a note's `type` property (event, person, culture, place, map, plus synonyms like character, faction, city). Notes without one can be recognised by tag or folder.");
		new Setting(containerEl)
			.setName(tr("settings.name.use-tags-as-types"))
			.setDesc(tr("settings.desc.treat-tags-as-types-the"))
			.addToggle((t) => t.setValue(s.tagTypes).onChange(async (v) => {
				s.tagTypes = v;
				await this.save();
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.tag-prefix"))
			.setDesc(tr("settings.desc.only-match-nested-tags-e"))
			.addText((t) => t.setPlaceholder(tr("settings.ph.none")).setValue(s.tagPrefix).onChange(async (v) => {
				s.tagPrefix = v.trim();
				await this.save();
			}));
		const typeOptions = (): [string, string][] => ENTITY_TYPES.map((t) => [t, TYPE_LABELS[t]]);
		this.rows(containerEl, "Folders as types", "Every note in a folder is of a type, without a type property or tag.", [
			{ key: "folder", label: "Folder", kind: "text", list: "folders", width: "2fr", placeholder: "Characters" },
			{ key: "type", label: "Notes are", kind: "select", options: typeOptions },
		], parseMappingLines(s.folderTypes).map(([folder, type]) => ({ folder: folder.replace(/\/$/, ""), type })), async (rows) => {
			s.folderTypes = rows.filter((r) => r.folder).map((r) => `${r.folder} = ${r.type || "person"}`).join("\n");
			await this.save();
		}, { blank: () => ({ folder: "", type: "person" }), addLabel: "Add a folder", empty: "None: types come from properties and tags." });
		this.rows(containerEl, "Ignore folders", "Notes here are never read. Template folders (Templater's, core Templates', or any folder named “Templates”) are always skipped.", [
			{ key: "folder", label: "Folder", kind: "text", list: "folders", placeholder: "Archive" },
		], s.ignoreFolders.split(/[\n,]/).map((x) => x.trim()).filter(Boolean).map((folder) => ({ folder })), async (rows) => {
			s.ignoreFolders = rows.map((r) => String(r.folder ?? "").trim()).filter(Boolean).join("\n");
			await this.save();
		}, { blank: () => ({ folder: "" }), addLabel: "Add a folder", empty: "None." });
		new Setting(containerEl)
			.setName(tr("settings.name.read-dataview-inline-fields"))
			.setDesc(tr("settings.desc.with-dataview-installed-fields-like"))
			.addToggle((t) => t.setValue(s.useDataview).onChange(async (v) => {
				s.useDataview = v;
				await this.save();
			}));
		const fieldOptions = (): [string, string][] => (Object.keys(DEFAULT_FIELD_ALIASES)).map((k) => [k, `${k.replace(/([A-Z])/g, " $1").toLowerCase()} (${DEFAULT_FIELD_ALIASES[k as keyof typeof DEFAULT_FIELD_ALIASES].slice(0, 2).join(", ")}…)`]);
		this.rows(containerEl, "Your own property names", "If your notes use other names (birthday instead of born, allegiance instead of cultures), add them here. They're read as well as the built-in ones.", [
			{ key: "field", label: "Field", kind: "select", options: fieldOptions, width: "1.4fr" },
			{ key: "names", label: "Your property names (comma-separated)", kind: "text", width: "2fr", placeholder: "birthday, date-of-birth" },
		], parseMappingLines(s.fieldAliases).map(([field, names]) => ({ field, names })), async (rows) => {
			s.fieldAliases = rows.filter((r) => r.field && String(r.names ?? "").trim()).map((r) => `${r.field} = ${r.names}`).join("\n");
			await this.save();
		}, { blank: () => ({ field: "born", names: "" }), addLabel: "Add property names", empty: "Only the built-in names." });
		// Fields of your own: asked by the New note window and the inspector for every note of that type.
		this.rows(containerEl, "Fields of your own", "Extra fields the New note window and the inspector ask for every note of a type, each written as its own property. Add them here, or from the creator and the inspector.", [
			{ key: "type", label: "Type", kind: "select", options: typeOptions, width: "1fr" },
			{ key: "prop", label: "Property", kind: "text", width: "1fr", placeholder: "title" },
			{ key: "label", label: "Label", kind: "text", width: "1.2fr", placeholder: "Title" },
			{ key: "input", label: "Box", kind: "select", options: () => CUSTOM_INPUTS, width: "1fr" },
		], parseCustomFields(s.customFields ?? "").map((c) => ({ type: c.kind ? `${c.type}/${c.kind}` : c.type, prop: c.field.prop, label: c.field.label, input: c.field.input })), async (rows) => {
			s.customFields = rows.filter((r) => String(r.prop ?? "").trim()).map((r) => `${r.type}: ${String(r.prop).trim()} = ${String(r.label ?? "").trim() || String(r.prop).trim()} (${r.input || "text"})`).join("\n");
			loadCustomFields(s.customFields);
			await this.save(false);
		}, { blank: () => ({ type: "person", prop: "", label: "", input: "text" }), addLabel: "Add a field", empty: "No fields of your own yet." });

		// ---- New notes ----------------------------------------------------------------------
		new Setting(containerEl).setName("New notes").setHeading();
		new Setting(containerEl)
			.setName(tr("settings.name.mark-new-notes-with"))
			.setDesc(tr("settings.desc.match-how-this-vault-already"))
			.addDropdown((d) =>
				d.addOptions({ property: "A type property (type: person)", tag: "Tags (#Character_Person, #Place_County)", cr_type: "Charted Roots’ cr_type" })
					.setValue(s.typeStyle)
					.onChange(async (v) => {
						s.typeStyle = v as typeof s.typeStyle;
						await this.save(false);
						this.update();
					}),
			);
		if (s.typeStyle === "tag") {
			new Setting(containerEl)
				.setName(tr("settings.name.tag-scheme"))
				.setDesc(tr("settings.desc.one-tag-for-what-a"))
				.addButton((b) => b.setButtonText(tr("settings.btn.fix-kinds-and-tags")).onClick(() => new NormaliseTagsModal(this.plugin, true).open()));
			// The older tags, read from notes tagged before the scheme: one row, not five.
			const olderRow = new Setting(containerEl).setName(tr("settings.name.older-tags")).setDesc(tr("settings.desc.read-from-notes-tagged-before"));
			olderRow.settingEl.addClass("uv-compact-fields");
			for (const type of ENTITY_TYPES) {
				const wrap = el("label", { cls: "uv-mini-field" }, olderRow.controlEl);
				el("span", { text: TYPE_LABELS[type] }, wrap);
				const input = el("input", { cls: "universeview-tag-input", attr: { type: "text", placeholder: type } }, wrap);
				input.value = s.typeTags[type];
				input.addEventListener("change", () => void (async () => {
					if (!input.value.trim()) return;
					s.typeTags[type] = input.value.trim().replace(/^#/, "");
					await this.save(false);
				})());
			}
		}
		// Where new notes go, and the template each starts from: one small table.
		const where = new Setting(containerEl).setName(tr("settings.name.folders-and-templates")).setDesc(tr("settings.desc.the-folder-each-kind-of"));
		where.settingEl.addClass("uv-setting-stack");
		const grid = el("div", { cls: "uv-newnote-grid" }, where.settingEl);
		for (const h of ["", "Folder", "Template"]) el("span", { cls: "uv-newnote-head", text: h }, grid);
		for (const type of ENTITY_TYPES) {
			el("span", { cls: "uv-newnote-type", text: TYPE_LABELS[type] }, grid);
			const folder = el("input", { attr: { type: "text", placeholder: "Folder" } }, grid);
			folder.value = s.newNoteFolders[type] ?? "";
			folder.addEventListener("change", () => void (async () => {
				s.newNoteFolders[type] = folder.value.trim();
				await this.save(false);
			})());
			const tpl = el("input", { attr: { type: "text", placeholder: "Templates/Person.md" } }, grid);
			tpl.value = s.templates[type] ?? "";
			tpl.addEventListener("change", () => void (async () => {
				s.templates[type] = tpl.value.trim();
				await this.save(false);
			})());
		}		new Setting(containerEl)
			.setName(tr("settings.name.sidebar-button-for-every-view"))
			.setDesc(tr("settings.desc.off-only-the-universeview-star"))
			.addToggle((t) => t.setValue(s.ribbonViews).onChange(async (v) => {
				s.ribbonViews = v;
				await this.save(false);
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.open-notes-in-a-new"))
			.setDesc(tr("settings.desc.when-clicking-items-in-universeview"))
			.addToggle((t) => t.setValue(s.openInNewTab).onChange(async (v) => {
				s.openInNewTab = v;
				await this.save(false);
			}));
		const clickOptions = { dashboard: "Dashboard note", note: "Markdown note", inspector: "Inspector", "dashboard+inspector": "Dashboard note and inspector", "note+inspector": "Markdown note and inspector" };
		new Setting(containerEl)
			.setName(tr("settings.name.clicking-a-note-in-the"))
			.setDesc(tr("settings.desc.what-opens-the-dashboard-note"))
			.addDropdown((d) => d.addOptions(clickOptions).setValue(s.libraryClick ?? "dashboard").onChange(async (v) => {
				s.libraryClick = v as TreeClick;
				await this.save(false);
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.clicking-a-note-in-the-2"))
			.setDesc(tr("settings.desc.what-opens-the-dashboard-note-2"))
			.addDropdown((d) => d.addOptions(clickOptions).setValue(s.panelClick ?? "note").onChange(async (v) => {
				s.panelClick = v as TreeClick;
				await this.save(false);
			}));

		// ---- Folder notes -------------------------------------------------------------------
		const fnHead = new Setting(containerEl).setName("Folder notes").setHeading();
		helpTip(fnHead.nameEl, "A folder note is a folder's own note, kept inside it under the same name: California/California.md. Clicking the folder opens it; Alt-click just folds the folder; Ctrl/Cmd-click a folder without one to make one. Right-click a note for Turn into folder note, or a folder for Create, Detach or Delete folder note.");
		if (pluginEnabled(this.app, "folder-notes")) {
			new Setting(containerEl)
				.setName(tr("settings.name.the-folder-notes-plugin-is"))
				.setDesc(tr("settings.desc.universeview-does-everything-it-does"))
				.settingEl.addClass("uv-setting-warn");
		}
		const repaint = async () => {
			await this.save(false);
			this.plugin.repaintFileIcons?.();
		};
		new Setting(containerEl)
			.setName(tr("settings.name.folder-notes-in-the-file"))
			.setDesc(tr("settings.desc.folders-with-a-note-are"))
			.addToggle((t) => t.setValue(s.folderNotes !== false).onChange(async (v) => {
				s.folderNotes = v;
				await repaint();
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.hide-folder-notes-in-the"))
			.setDesc(tr("settings.desc.the-folder-stands-for-its"))
			.addToggle((t) => t.setValue(s.hideFolderNotes !== false).onChange(async (v) => {
				s.hideFolderNotes = v;
				await repaint();
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.open-on-click"))
			.setDesc(tr("settings.desc.off-folders-only-fold-and"))
			.addToggle((t) => t.setValue(s.folderNoteClick !== false).onChange(async (v) => {
				s.folderNoteClick = v;
				await repaint();
			}))
			.addDropdown((d) => d.addOptions({ same: "In the current tab", tab: "In a new tab" }).setValue(s.folderNoteNewTab ? "tab" : "same").onChange(async (v) => {
				s.folderNoteNewTab = v === "tab";
				await repaint();
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.keep-names-in-step"))
			.setDesc(tr("settings.desc.renaming-a-folder-renames-its"))
			.addToggle((t) => t.setValue(s.folderNoteSync !== false).onChange(async (v) => {
				s.folderNoteSync = v;
				await repaint();
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.template-for-new-folder-notes"))
			.setDesc(tr("settings.desc.used-by-create-folder-note"))
			.addText((t) => t.setPlaceholder(tr("settings.ph.templates-folder-md")).setValue(s.folderNoteTemplate ?? "").onChange(async (v) => {
				s.folderNoteTemplate = v.trim() || undefined;
				await this.save(false);
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.where-new-notes-go"))
			.setDesc(tr("settings.desc.inside-what-they-belong-to"))
			.addDropdown((d) => d.addOptions({ parent: "Inside its folder note, else beside it", convert: "Inside it, making it a folder note", off: "In the type's folder" }).setValue(s.placeNewNotes ?? "parent").onChange(async (v) => {
				s.placeNewNotes = v as "parent" | "convert" | "off";
				await this.save(false);
			}));
		const toggle = (name: string, desc: string, get: () => boolean, set: (v: boolean) => void) =>
			new Setting(containerEl).setName(name).setDesc(desc).addToggle((t) => t.setValue(get()).onChange(async (v) => {
				set(v);
				await repaint();
			}));
		toggle("Folder overview in new folder notes", "Create folder note adds a live list of what's inside: titles by tier, houses, people living and dead, places and events. Add one to any note with the Insert folder overview command.", () => s.folderNoteOverview !== false, (v) => (s.folderNoteOverview = v));
		toggle("Hover cards in the file explorer", "Rest the pointer on a UniverseView note, or a folder with one, for its card.", () => s.explorerHover !== false, (v) => (s.explorerHover = v));
		toggle("Map outline in hover cards", "Places and realms show a small outline of their borders inside the realm they lie in.", () => s.hoverMiniMap !== false, (v) => (s.hoverMiniMap = v));
		toggle("Realm colours in the note's path", "The folders above a note (a continent › a kingdom › a duchy › a county) in their colours, as in the file explorer.", () => s.pathColors !== false, (v) => (s.pathColors = v));
		toggle("Order the file explorer by tier", "Inside each folder: plain folders, then titles from great to small, houses, groups, places, people, events, then other notes. Off: Obsidian's own order.", () => s.explorerTierSort === true, (v) => (s.explorerTierSort = v));
		toggle("Offer to update tags on rename", "Renaming House Whitmore offers to change #House_Whitmore (and #Nation_…, #Family_…) in the notes that use it.", () => s.renameTags !== false, (v) => (s.renameTags = v));
		toggle("Offer to move people who die", "Someone in a Living folder who is given a death date is offered a move to the Dead folder beside it. Off: no question; Living and dead folders still choose where new people go.", () => s.livingDeadPrompt !== false, (v) => (s.livingDeadPrompt = v));
		new Setting(containerEl)
			.setName(tr("settings.name.move-notes-into-their-folder"))
			.setDesc(tr("settings.desc.finds-notes-outside-the-folder"))
			.addButton((b) => b.setButtonText(tr("settings.btn.review-moves")).onClick(() => new TidyModal(this.plugin).open()));
		new Setting(containerEl)
			.setName(tr("settings.name.when-the-map-moves-something"))
			.setDesc(tr("settings.desc.a-pin-dragged-or-an"))
			.addDropdown((d) => d.addOptions({ ask: "Ask each time", always: "Move it there", off: "Leave it where it is" }).setValue(s.mapMovesFiles ?? "ask").onChange(async (v) => {
				s.mapMovesFiles = v as "ask" | "always" | "off";
				await this.save(false);
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.living-and-dead-folders"))
			.setDesc(tr("settings.desc.when-a-house-s-folder"))
			.addToggle((t) => t.setValue(s.statusFolders !== false).onChange(async (v) => {
				s.statusFolders = v;
				await this.save(false);
			}));

		// ---- Timeline ---------------------------------------------------------------------
		new Setting(containerEl).setName("Timeline").setHeading();
		new Setting(containerEl)
			.setName(tr("settings.name.show-births-and-deaths-by"))
			.addToggle((t) => t.setValue(s.showLifeEvents).onChange(async (v) => {
				s.showLifeEvents = v;
				await this.save(false);
			}));

		// ---- Writing and families -----------------------------------------------------------
		new Setting(containerEl).setName("Writing and families").setHeading();
		new Setting(containerEl)
			.setName(tr("settings.name.suggest-family-links-while-writing"))
			.setDesc(tr("settings.desc.when-a-person-s-text"))
			.addToggle((t) => t.setValue(s.liveSuggestions).onChange(async (v) => {
				s.liveSuggestions = v;
				await this.save(false);
			}));
		new Setting(containerEl)
			.setName("Read notes as")
			.setDesc("A group's name. Secret blocks (uv-know) show only for the groups they name. Empty shows everything.")
			.addText((t) => t.setValue(s.readAs ?? "").onChange(async (v) => {
				s.readAs = v.trim() || undefined;
				await this.save(false);
				readerChanged();
			}));
		new Setting(containerEl)
			.setName("Your tab presets")
			.setDesc("One per line, like “name = tab one | tab two: rumour”. They join the list under “insert story block”.")
			.addTextArea((t) => t.setValue(s.tabPresets ?? "").onChange(async (v) => {
				s.tabPresets = v.trim() || undefined;
				await this.save(false);
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.succession"))
			.setDesc(tr("settings.desc.who-inherits-first-for-lines"))
			.addDropdown((d) => d
				.addOptions({ absolute: "Eldest child first", "male-preference": "Sons before daughters", agnatic: "Sons only, through sons" })
				.setValue(s.successionRule)
				.onChange(async (v) => {
					s.successionRule = v as typeof s.successionRule;
					await this.save(false);
				}));

		// ---- Relationships ------------------------------------------------------------------
		new Setting(containerEl).setName("Relationships").setHeading();
		const kinds = el("details", { cls: "universeview-relkinds" }, containerEl);
		el("summary", { text: "The relationship properties UniverseView understands" }, kinds);
		el("p", { cls: "setting-item-description", text: "Write a list of links under any of these in a person's or group's properties, e.g. `allies: [[House Tudor]]`. Add dates with `- { name: [[House Tudor]], from: SE 12, to: SE 40 }`. Writing one side is enough: the other note shows the inverse (vassals ↔ liege, mentors ↔ students). Other spellings in brackets work too; any other property name becomes a relationship of that name." }, kinds);
		const table = el("table", { cls: "universeview-relkinds-table" }, kinds);
		const head = el("tr", {}, el("thead", {}, table));
		for (const h of ["Property", "For", "Meaning", "Seen from the other side", "Also accepted"]) el("th", { text: h }, head);
		const body = el("tbody", {}, table);
		for (const k of REL_KINDS.filter((x) => x.on.length)) {
			const tr = el("tr", {}, body);
			el("td", {}, tr).createEl("code", { text: k.key });
			el("td", { text: k.on.map((o) => (o === "person" ? "people" : "groups")).join(", ") }, tr);
			el("td", { text: k.desc }, tr);
			el("td", { text: relLabel(k.key, true) }, tr);
			el("td", { cls: "universeview-dash-muted", text: k.aliases.join(", ") }, tr);
		}
		for (const type of ["person", "culture"] as const) {
			new Setting(containerEl)
				.setName(type === "person" ? "For people" : "For groups")
				.setDesc(`Comma-separated. Empty uses the defaults: ${presetKinds(type).join(", ")}.`)
				.addText((t) => t.setPlaceholder(presetKinds(type).join(", ")).setValue(s.relationPresets[type]).onChange(async (v) => {
					s.relationPresets = { ...s.relationPresets, [type]: v };
					await this.save(false);
				}));
		}

		// ---- Changes over time ---
		const changesHead = new Setting(containerEl).setName("Changes over time").setHeading();
		helpTip(changesHead.nameEl, "How UniverseView reads mergers, splits and new names from your events. Changes show after the notes are next read.");
		new Setting(containerEl).setName("Days that count as the same moment").setDesc("A group that starts within this many days of another ending is its successor.")
			.addSlider((sl) => sl.setLimits(1, 365, 1).setValue(s.changeWindowDays ?? 30).onChange(async (v) => { s.changeWindowDays = v; await this.save(false); }));
		new Setting(containerEl).setName("Days a land change stays marked on the map").setDesc("A land that changed hands this recently pulses once. 0 turns it off.")
			.addSlider((sl) => sl.setLimits(0, 3650, 5).setValue(s.mapChangeDays ?? 365).onChange(async (v) => { s.mapChangeDays = v; await this.save(false); }));
		new Setting(containerEl).setName("Show lost lands").setDesc("Draw the old holder's outline, faint, behind a land that just changed hands.")
			.addToggle((t) => t.setValue(s.ghostBorders !== false).onChange(async (v) => { s.ghostBorders = v; await this.save(false); }));
		new Setting(containerEl).setName("Lands that must carry over for a new name").setDesc("Above this share, a group taking all of another's lands is shown as the same group renamed, not a merger.")
			.addSlider((sl) => sl.setLimits(50, 100, 5).setValue(s.changeSharedPercent ?? 80).onChange(async (v) => { s.changeSharedPercent = v; await this.save(false); }));

		// ---- Calendars --------------------------------------------------------------------
		const calendarsHead = new Setting(containerEl).setName("Calendars").setHeading();
		helpTip(calendarsHead.nameEl, "Use the Gregorian calendar, or define your own for fictional worlds. A note uses its `calendar:` property, then the folder mapping below, then the default.");
		new Setting(containerEl).setName(tr("settings.name.default-calendar")).addDropdown((d) => {
			for (const c of this.plugin.calendars.all()) d.addOption(c.id, c.name);
			d.setValue(s.defaultCalendar).onChange(async (v) => {
				s.defaultCalendar = v;
				await this.save();
			});
		});
		this.rows(containerEl, "Calendar by folder", "Notes in a folder use its calendar (a note's own `calendar:` and a world note win).", [
			{ key: "folder", label: "Folder", kind: "text", list: "folders", width: "2fr", placeholder: "England" },
			{ key: "calendar", label: "Calendar", kind: "select", options: () => this.plugin.calendars.all().map((c) => [c.id, c.name] as [string, string]) },
		], parseMappingLines(s.folderCalendars).map(([folder, calendar]) => ({ folder: folder.replace(/\/$/, ""), calendar })), async (rows) => {
			s.folderCalendars = rows.filter((r) => r.folder).map((r) => `${r.folder} = ${r.calendar || "gregorian"}`).join("\n");
			await this.save();
		}, { blank: () => ({ folder: "", calendar: s.defaultCalendar }), addLabel: "Add a folder", empty: "None: notes use the default calendar." });
		new Setting(containerEl)
			.setName(tr("settings.name.draw-open-spans-to-the"))
			.setDesc(tr("settings.desc.groups-still-standing-people-still"))
			.addToggle((t) => t.setValue(s.openEndsToToday).onChange(async (v) => {
				s.openEndsToToday = v;
				await this.save();
			}));
		for (const cal of this.plugin.calendars.all()) {
			const saved = s.currentDates[cal.id];
			new Setting(containerEl)
				.setName(`Current year: ${cal.name}`)
				.setDesc(cal.id === "gregorian" ? "Empty: today's real date. A world note's `today:` wins for its world." : "The date it is now in this calendar (also the calendar view's Today). A world note's `today:` wins for its world.")
				.addText((t) => {
					t.setPlaceholder(cal.id === "gregorian" ? "today" : "e.g. 1292 C.E.").setValue(typeof saved === "number" ? formatDay(saved, cal, "year") : "");
					t.inputEl.addEventListener("change", () => void (async () => {
						const v = t.getValue().trim();
						const d = v ? this.plugin.parseDate(v, cal.id) : null;
						const next = { ...s.currentDates };
						if (d) next[cal.id] = d.start;
						else delete next[cal.id];
						s.currentDates = next;
						t.inputEl.toggleClass("mod-warning", !!v && !d);
						await this.save();
					})());
				});
		}
		new Setting(containerEl)
			.setName(tr("settings.name.world-settings"))
			.setDesc(tr("settings.desc.each-world-top-level-folder"))
			.addButton((b) => b.setButtonText(tr("settings.btn.edit-a-world")).onClick(() => this.plugin.pickWorld("Settings for which world?", (w) => this.plugin.editWorld(w ?? ""))));
		const calBox = el("div", { cls: "universeview-calendars" }, containerEl);
		s.calendars.forEach((c, i) => this.calendarEditor(calBox, c, i));
		let preset = CALENDAR_PRESETS[0].id;
		new Setting(containerEl)
			.setName(tr("settings.name.add-a-calendar"))
			.setDesc(tr("settings.desc.start-from-a-shape-and"))
			.addDropdown((d) => {
				for (const p of CALENDAR_PRESETS) d.addOption(p.id, p.name);
				d.setValue(preset).onChange((v) => (preset = v));
			})
			.addButton((b) =>
				b.setButtonText(tr("settings.btn.add-calendar")).setCta().onClick(async () => {
					const p = CALENDAR_PRESETS.find((x) => x.id === preset) ?? CALENDAR_PRESETS[0];
					s.calendars.push({ id: `calendar-${s.calendars.length + 1}`, name: "New calendar", ...p.make() });
					await this.save();
					this.update();
				}),
			);

		// ---- Maps -----------------------------------------------------------------------------
		new Setting(containerEl).setName("Maps").setHeading();
		new Setting(containerEl)
			.setName(tr("settings.name.tile-server"))
			.setDesc(tr("settings.desc.url-template-for-the-real"))
			.addText((t) => t.setValue(s.tileUrl).onChange(async (v) => {
				s.tileUrl = v.trim() || DEFAULT_SETTINGS.tileUrl;
				await this.save(false);
			}))
			.addExtraButton((b) => b.setIcon("rotate-ccw").setTooltip(tr("settings.tip.reset")).onClick(async () => {
				s.tileUrl = DEFAULT_SETTINGS.tileUrl;
				s.tileAttribution = DEFAULT_SETTINGS.tileAttribution;
				await this.save(false);
				this.update();
			}));
		new Setting(containerEl).setName(tr("settings.name.tile-attribution")).addText((t) => t.setValue(s.tileAttribution).onChange(async (v) => {
			s.tileAttribution = v;
			await this.save(false);
		}));
		new Setting(containerEl)
			.setName(tr("settings.name.default-view"))
			.setDesc(tr("settings.desc.latitude-longitude-and-zoom-used"))
			.addText((t) => t.setValue(`${s.defaultCenter[0]}, ${s.defaultCenter[1]}`).onChange(async (v) => {
				const [a, b] = v.split(/[,\s]+/).map(Number);
				if (Number.isFinite(a) && Number.isFinite(b)) {
					s.defaultCenter = [a, b];
					await this.save(false);
				}
			}))
			.addSlider((sl) => sl.setLimits(1, 18, 1).setValue(s.defaultZoom).onChange(async (v) => {
				s.defaultZoom = v;
				await this.save(false);
			}));

		new Setting(containerEl)
			.setName(tr("settings.name.pin-colors"))
			.setDesc(tr("settings.desc.what-a-pin-s-color"))
			.addDropdown((d) => d
				.addOptions({ realm: "The realm it's part of", liege: "The title it's directly under", house: `The ${GROUP_KINDS.house.label.toLowerCase()} holding it`, culture: "Its group (first one listed)", category: "Kind of place (city, fort…)", type: "One color" })
				.setValue(s.pinColorBy === "region" ? "realm" : s.pinColorBy)
				.onChange(async (v) => {
					s.pinColorBy = v as typeof s.pinColorBy;
					await this.save(false);
				}));
		new Setting(containerEl)
			.setName(tr("settings.name.hide-overlapping-labels"))
			.setDesc(tr("settings.desc.when-place-names-would-collide"))
			.addToggle((t) => t.setValue(s.declutterLabels).onChange(async (v) => {
				s.declutterLabels = v;
				await this.save(false);
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.fade-small-areas-when-zoomed"))
			.setDesc(tr("settings.desc.territories-narrower-than-this-on"))
			.addSlider((sl) => sl.setLimits(0, 160, 8).setValue(s.fadeAreaPx).onChange(async (v) => {
				s.fadeAreaPx = v;
				await this.save();
			}));
		const sizes = (): [string, string][] => [["", "Auto"], ["tiny", "Tiny"], ["small", "Small"], ["medium", "Medium"], ["large", "Large"], ["huge", "Huge"]];
		const layers = (): [string, string][] => [["", "Auto"], ["1", "1 · always"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5 · zoomed in"]];
		// Kinds of place, one table per type of place (index/placekinds.ts): the type follows from the kind, so a
		// kind is listed under the type it belongs to; older words and your own kinds go in the last one.
		const kindGroups: [string, string, string][] = [...PLACE_GROUPS.filter(([g]) => g !== "territory"), ["other", "Older words and your own kinds", "Words from before 3.3 (capital, fortress…) and kinds you added. Capital and port are now traits; the rest still read as before."]];
		type KindRow = { kind: string; color: string; icon: string; size: string; layer: string };
		const kindRows = new Map<string, KindRow[]>();
		for (const [kind, c] of parseMapCategories(s.mapCategories)) {
			const g = groupOfKind(kind);
			const key = g && g !== "territory" && normaliseKind(kind).kind === kind ? g : "other";
			kindRows.set(key, [...(kindRows.get(key) ?? []), { kind, color: c.color ?? "#888888", icon: c.icon ?? "", size: c.size ?? "", layer: c.layer ? String(c.layer) : "" }]);
		}
		const writeKinds = async () => {
			s.mapCategories = kindGroups.flatMap(([g]) => kindRows.get(g) ?? []).filter((r) => r.kind.trim()).map((r) => `${r.kind.trim().toLowerCase()} = ${[r.color, r.icon, r.size, r.layer ? `layer ${r.layer}` : ""].filter(Boolean).join(", ")}`).join("\n");
			await this.save(false);
		};
		let lastKinds: HTMLElement = containerEl;
		for (const [g, label, about] of kindGroups) {
			lastKinds = this.rows(containerEl, `Kinds of place: ${label}`, `${about} Colour, icon, pin size and layer for each kind (a place's \`kind:\` or a tag like #Place_City). Icons are Lucide names or emoji; a note's own \`icon:\` wins. Auto takes size and layer from the kind's built-in; layer 1 always shows, higher layers appear as you zoom in.`, [
				{ key: "kind", label: "Kind", kind: "text", width: "1.2fr", placeholder: "city" },
				{ key: "color", label: "Colour", kind: "color", width: "64px" },
				{ key: "icon", label: "Icon", kind: "icon", width: "1.3fr", placeholder: "building-2" },
				{ key: "size", label: "Pin", kind: "select", options: sizes, width: "86px" },
				{ key: "layer", label: "Layer", kind: "select", options: layers, width: "104px" },
			], kindRows.get(g) ?? [], async (rows) => {
				kindRows.set(g, rows);
				await writeKinds();
			}, { blank: () => ({ kind: "", color: "#888888", icon: "", size: "", layer: "" }), addLabel: "Add a kind of place" });
		}
		// Colours per kind: every place of a kind wears them unless its note says otherwise. Empty until you add one.
		type KindColourRow = { kind: string; color: string; color2: string; style: string; icon: string };
		const hexOr = (c: string | undefined, d: string) => { const rgb = parseColour(c); return rgb ? toHex(rgb) : d; };
		const iconChoices = (): [string, string][] => [["", "Automatic"], ["#ffffff", "White"], ["#111111", "Black"]];
		const kindColourRows = Object.entries(s.kindColours ?? {}).map(([kind, c]): KindColourRow => ({ kind, color: hexOr(c.color, "#888888"), color2: hexOr(c.color2, "#444444"), style: c.style ?? "none", icon: c.iconColor ?? "" }));
		this.rows(containerEl, "Place colours by kind", "One set of colours for every place of a kind (all cities one colour). A place's own note wins over its kind, and a kind wins over the default below. Kinds you don't list keep the colours they have now.", [
			{ key: "kind", label: "Kind", kind: "text", width: "1.2fr", placeholder: "city" },
			{ key: "color", label: "Primary", kind: "color", width: "64px" },
			{ key: "color2", label: "Secondary", kind: "color", width: "76px" },
			{ key: "style", label: "Secondary style", kind: "select", options: () => SECONDARY_STYLES.map(([id, label]): [string, string] => [id, label]), width: "120px" },
			{ key: "icon", label: "Icon", kind: "select", options: iconChoices, width: "96px" },
		], kindColourRows, async (rows) => {
			const next: Record<string, PlaceColours> = {};
			for (const r of rows) {
				const kind = String(r.kind ?? "").trim().toLowerCase();
				if (!kind) continue;
				const style = readStyle(r.style) ?? "none";
				next[kind] = { color: String(r.color), ...(style !== "none" ? { color2: String(r.color2), style } : {}), ...(r.icon ? { iconColor: String(r.icon) } : {}) };
			}
			s.kindColours = Object.keys(next).length ? next : undefined;
			await this.save(false);
			this.plugin.refreshMaps();
		}, { blank: (): KindColourRow => ({ kind: "", color: "#888888", color2: "#444444", style: "none", icon: "" }), addLabel: "Add a kind" });
		new Setting(containerEl)
			.setName("Default place colour")
			.setDesc("Every place without a colour of its own or from its kind. Leave it off to keep the automatic colours.")
			.addColorPicker((c) => {
				c.setValue(hexOr(s.placeColours?.color, "#888888"));
				c.onChange(async (v) => {
					s.placeColours = { ...s.placeColours, color: v };
					await this.save(false);
					this.plugin.refreshMaps();
				});
			})
			.addExtraButton((b) => b.setIcon("rotate-ccw").setTooltip("Back to automatic").onClick(async () => {
				s.placeColours = undefined;
				await this.save(false);
				this.plugin.refreshMaps();
				this.update();
			}));
		new Setting(lastKinds)
			.setName(tr("settings.name.traits"))
			.setDesc(tr("settings.desc.what-is-special-about-a"));
		// Roles and statuses are lists of your own: name, icon (a Lucide name or an emoji) and, for a role, its pin's colour.
			type TraitRow = { name: string; icon: string; color: string };
			const saveTraits = async () => {
				await this.save(false);
				this.plugin.refreshMaps();
			};
			this.rows(containerEl, "Roles of places", "What a place does, beyond what it is (Capital, Port…). A place with a role wears its icon and colour on the map; pick roles in the inspector's What it is. The first few are shown in the inspector, the rest behind More.", [
				{ key: "name", label: "Role", kind: "text", width: "1.4fr", placeholder: "Capital" },
				{ key: "icon", label: "Icon", kind: "icon", width: "1.3fr", placeholder: "crown" },
				{ key: "color", label: "Pin colour", kind: "color", width: "84px" },
			], (s.placeRoles ?? defaultRoles()).map((r): TraitRow => ({ name: r.name, icon: r.icon, color: r.color ?? "#7a6a58" })), async (rows) => {
				s.placeRoles = rows.filter((r) => String(r.name ?? "").trim()).map((r) => ({ name: String(r.name).trim(), icon: String(r.icon ?? ""), color: String(r.color ?? "") }));
				await saveTraits();
			}, { blank: (): TraitRow => ({ name: "", icon: "", color: "#7a6a58" }), addLabel: "Add a role" });
			this.rows(containerEl, "Statuses of places", "How a place stands now (Ruined, Abandoned…).", [
				{ key: "name", label: "Status", kind: "text", width: "1.4fr", placeholder: "Ruined" },
				{ key: "icon", label: "Icon", kind: "icon", width: "1.3fr", placeholder: "flame" },
			], (s.placeStatuses ?? defaultStatuses()).map((r) => ({ name: r.name, icon: r.icon })), async (rows) => {
				s.placeStatuses = rows.filter((r) => String(r.name ?? "").trim()).map((r) => ({ name: String(r.name).trim(), icon: String(r.icon ?? "") }));
				await saveTraits();
			}, { blank: () => ({ name: "", icon: "" }), addLabel: "Add a status" });
			new Setting(containerEl).addButton((b) => b.setButtonText(tr("settings.btn.reset-roles-and-statuses")).onClick(async () => {
				s.placeRoles = undefined;
				s.placeStatuses = undefined;
				await saveTraits();
				this.update();
			}));
			new Setting(lastKinds).addButton((b) => b.setButtonText(tr("settings.btn.reset-to-the-built-in")).onClick(async () => {
			s.mapCategories = DEFAULT_SETTINGS.mapCategories;
			await this.save(false);
			this.update();
		}));
		// ---- How the map looks: names, pins, borders and fills ---------------------------------
		const lookHead = new Setting(containerEl).setName("Map look").setHeading();
		helpTip(lookHead.nameEl, "Applies to every map at once. Each tier's own border, line, fill, edge and texture are under Territory styles below; Fill strength here scales all of them together.");
		const restyle = async () => {
			await this.save(false);
			applyAppearance(s);
			this.plugin.restyleTerritories?.();
		};
		// Look presets: a whole look for maps and territories at once, built in or saved from your own.
		const presets = () => [...BUILT_IN_PRESETS, ...(s.mapPresets ?? [])];
		const now = matchingPreset(s, presets());
		let picked = now ?? presets()[0].id;
		const presetRow = new Setting(containerEl).setName(tr("settings.name.look-preset"));
		const describe = () => {
			const p = presets().find((x) => x.id === picked);
			presetRow.setDesc(`${p?.desc ?? ""}${now ? "" : " (Your settings below differ from every preset; applying one replaces them.)"}`);
		};
		presetRow
			.addDropdown((d) => {
				for (const p of presets()) d.addOption(p.id, (s.mapPresets ?? []).includes(p) ? `${p.name} (yours)` : p.name);
				d.setValue(picked).onChange((v) => {
					picked = v;
					describe();
				});
			})
			.addButton((b) => b.setButtonText(tr("settings.btn.apply")).setCta().onClick(async () => {
				const p = presets().find((x) => x.id === picked);
				if (!p) return;
				applyLook(s, p.look);
				await this.save(true);
				applyAppearance(s);
				this.plugin.restyleTerritories?.();
				new Notice(`Map look: ${p.name}`);
				this.update();
			}))
			.addExtraButton((b) => b.setIcon("trash-2").setTooltip(tr("settings.tip.delete-this-preset-your-own")).onClick(async () => {
				const mine = s.mapPresets ?? [];
				const i = mine.findIndex((x) => x.id === picked);
				if (i < 0) {
					new Notice("Built-in presets can't be deleted.");
					return;
				}
				mine.splice(i, 1);
				await this.save(false);
				this.update();
			}));
		describe();
		let newName = "";
		new Setting(containerEl)
			.setName(tr("settings.name.save-this-look"))
			.setDesc(tr("settings.desc.keep-the-current-look-everything"))
			.addText((t) => t.setPlaceholder(tr("settings.ph.name")).onChange((v) => (newName = v.trim())))
			.addButton((b) => b.setButtonText(tr("common.save")).onClick(async () => {
				if (!newName) {
					new Notice("Give the look a name first.");
					return;
				}
				const mine = (s.mapPresets ??= []);
				const id = `mine-${newName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
				const preset = { id, name: newName, desc: "Your own look.", look: currentLook(s) };
				const at = mine.findIndex((x) => x.id === id);
				if (at >= 0) mine[at] = preset;
				else mine.push(preset);
				await this.save(false);
				new Notice(`Saved the look as “${newName}”`);
				this.update();
			}));
		new Setting(containerEl).setName(tr("settings.name.name-size")).setDesc(tr("settings.desc.place-and-territory-names-as")).addSlider((sl) => sl.setLimits(0.5, 2, 0.05).setValue(s.mapLabelScale ?? 1).onChange(async (v) => {
			s.mapLabelScale = v;
			await restyle();
		}));
		new Setting(containerEl).setName(tr("settings.name.lettering")).setDesc(tr("settings.desc.how-territory-names-are-written")).addDropdown((d) => d.addOptions({ engraved: "Engraved capitals (an old map)", plain: "Plain", italic: "Italic serif", calligraphic: "Calligraphic pen script" }).setValue(s.mapLabelStyle ?? "engraved").onChange(async (v) => {
			s.mapLabelStyle = v as "engraved" | "plain" | "italic" | "calligraphic";
			await restyle();
		})).addToggle((t) => t.setTooltip(tr("settings.tip.a-soft-halo-behind-names")).setValue(s.mapLabelHalo !== false).onChange(async (v) => {
			s.mapLabelHalo = v;
			await restyle();
		}));
		new Setting(containerEl).setName(tr("settings.name.paper")).setDesc(tr("settings.desc.a-sheet-of-aged-paper")).addDropdown((d) => d.addOptions({ none: "None", parchment: "Parchment", vellum: "Vellum (pale)", sea: "Sea chart (grey-green)" }).setValue(s.mapPaper ?? "none").onChange(async (v) => {
			s.mapPaper = v === "none" ? undefined : (v as "parchment" | "vellum" | "sea");
			await restyle();
		}));
		new Setting(containerEl).setName(tr("settings.name.ruled-frame")).setDesc(tr("settings.desc.a-double-ink-rule-round")).addToggle((t) => t.setValue(!!s.mapFrame).onChange(async (v) => {
			s.mapFrame = v;
			await restyle();
		}));
		new Setting(containerEl).setName(tr("settings.name.compass-rose")).setDesc(tr("settings.desc.a-drawn-compass-in-the")).addToggle((t) => t.setValue(!!s.mapCompass).onChange(async (v) => {
			s.mapCompass = v;
			await restyle();
		}));
		new Setting(containerEl).setName(tr("settings.name.pin-size")).setDesc(tr("settings.desc.every-pin-as-a-multiple")).addSlider((sl) => sl.setLimits(0.5, 2, 0.05).setValue(s.mapPinScale ?? 1).onChange(async (v) => {
			s.mapPinScale = v;
			await restyle();
		}));
		new Setting(containerEl).setName(tr("settings.name.fill-strength")).setDesc(tr("settings.desc.how-strongly-every-territory-is")).addSlider((sl) => sl.setLimits(0, 3, 0.05).setValue(s.territoryFillScale ?? 1).onChange(async (v) => {
			s.territoryFillScale = v;
			await restyle();
		}));
		new Setting(containerEl).setName(tr("settings.name.border-colour")).setDesc(tr("settings.desc.each-land-s-own-colour")).addDropdown((d) => d.addOptions({ own: "Its own colour", darker: "A darker shade", ink: "Ink" }).setValue(s.territoryBorder ?? "own").onChange(async (v) => {
			s.territoryBorder = v as "own" | "darker" | "ink";
			await restyle();
		}));
		new Setting(containerEl).setName(tr("settings.name.roughen-borders")).setDesc(tr("settings.desc.long-straight-borders-are-drawn")).addDropdown((d) => d.addOptions({ off: "Off", light: "Light", medium: "Medium", strong: "Strong" }).setValue(s.roughBorders ?? "off").onChange(async (v) => {
			s.roughBorders = v as "off" | "light" | "medium" | "strong";
			await this.save(true);
		}));
		new Setting(containerEl).setName(tr("settings.name.realm-border-band")).setDesc(tr("settings.desc.in-the-strategy-look-a")).addDropdown((d) => d.addOptions({ off: "Off", soft: "Soft", strong: "Strong" }).setValue(s.realmBand ?? "soft").onChange(async (v) => {
			s.realmBand = v as "off" | "soft" | "strong";
			await this.save(true);
			applyAppearance(s);
		}));
		new Setting(containerEl)
			.setName(tr("settings.name.rivers"))
			.setDesc(tr("settings.desc.rivers-drawn-with-the-route"))
			.addSlider((sl) => sl.setLimits(0.25, 3, 0.25).setValue(s.riverWidth ?? 1).onChange(async (v) => {
				s.riverWidth = v;
				await this.save(true);
			}))
			.addColorPicker((c) => c.setValue(s.riverColor || "#5aa2d8").onChange(async (v) => {
				s.riverColor = v;
				await this.save(false);
				applyAppearance(s);
			}))
			.addExtraButton((b) => b.setIcon("rotate-ccw").setTooltip(tr("settings.tip.reset")).onClick(async () => {
				s.riverWidth = undefined;
				s.riverColor = undefined;
				await this.save(true);
				applyAppearance(s);
				this.update();
			}));
		new Setting(containerEl).setName(tr("settings.name.names-of-regions")).setDesc(tr("settings.desc.show-the-names-of-geography")).addToggle((t) => t.setValue(s.regionLabels !== false).onChange(async (v) => {
			s.regionLabels = v;
			await restyle();
		}));

		// Plain story has no ranks or territories: its realm options stay hidden (the saved values are kept).
		if (s.worldSetting === "plain") return;
		const realmHead = new Setting(containerEl).setName("Realms and tiers").setHeading();
		helpTip(realmHead.nameEl, "Titles sit under each other from what your notes already say: a `location:` or `located-in:`, `nation:`, a tag like #Nation_United_States, or the folder note above (United States/California/California.md is under United States).\n\nThe person in `lord:`, `holder:`, `owner:` or `ruler:` holds a title, with their house. Tags and kinds such as #Realm, #Province or #Region_Small say a title's tier.");
		new Setting(containerEl)
			.setName(tr("settings.name.split-realms-at"))
			.setDesc(`On the map, a realm shows as one block until it's this many pixels across, then splits into its ${tierName(3, true).toLowerCase()} (and those into their ${tierName(4, true).toLowerCase()}). Bigger: ${tierName(2, true).toLowerCase()} appear with less zooming out. The map's Tier button can also hold one level.`)
			.addSlider((sl) => sl.setLimits(160, 1600, 20).setValue(s.tierSplitPx).onChange(async (v) => {
				s.tierSplitPx = v;
				await this.save(false);
				this.plugin.refreshMaps();
			}));
		// What each tier is called: a state instead of a duchy works the same, only the name changes.
		const same = (a: Record<string, TierName>, b: Record<string, TierName>) => [1, 2, 3, 4, 5, 6].every((t) => (a[t]?.one?.trim() || "") === (b[t]?.one?.trim() || "") && (a[t]?.many?.trim() || "") === (b[t]?.many?.trim() || ""));
		const presetNow = TIER_NAME_PRESETS.find(([, , p]) => same(p, s.tierNames ?? {}))?.[0] ?? "own";
		new Setting(containerEl)
			.setName(tr("settings.name.tier-names"))
			.setDesc(tr("settings.desc.what-your-world-calls-each"))
			.addDropdown((d) => {
				for (const [id, label] of TIER_NAME_PRESETS) d.addOption(id, label);
				d.addOption("own", "Your own names");
				d.setValue(presetNow).onChange(async (v) => {
					const p = TIER_NAME_PRESETS.find(([id]) => id === v)?.[2];
					if (!p) return;
					s.tierNames = Object.keys(p).length ? structuredClone(p) : undefined;
					await this.save();
					this.plugin.refreshMaps();
					this.update();
				});
			});
		const nameBox = containerEl.createDiv({ cls: "uv-tier-names" });
		for (const t of [1, 2, 3, 4, 5, 6]) {
			const [builtOne, builtMany] = DEFAULT_TIER_NAMES[t];
			const own = s.tierNames?.[t];
			const put = async (key: "one" | "many", value: string) => {
				const next = { ...(s.tierNames ?? {}) };
				const row = { ...(next[t] ?? { one: "" }), [key]: value.trim() };
				if (row.one) next[t] = row;
				else delete next[t];
				s.tierNames = Object.keys(next).length ? next : undefined;
				await this.save();
				this.plugin.refreshMaps();
			};
			new Setting(nameBox)
				.setName(`Tier ${t}`)
				.setDesc(`Built in: ${builtOne.toLowerCase()}${t === 6 ? " (a city, town or fort)" : ""}`)
				.setClass("uv-tier-name-row")
				.addText((x) => {
					x.setPlaceholder(builtOne).setValue(own?.one ?? "");
					x.inputEl.setAttr("aria-label", `Tier ${t}, one`);
					x.inputEl.addEventListener("change", () => void put("one", x.getValue()).then(() => this.update()));
				})
				.addText((x) => {
					x.setPlaceholder(own?.one ? pluralOf(own.one) : builtMany).setValue(own?.many ?? "");
					x.inputEl.setAttr("aria-label", `Tier ${t}, many`);
					x.inputEl.addEventListener("change", () => void put("many", x.getValue()));
				});
		}

		// What each size is called: a megacity for a gigantic place. Only the label changes; the tags written stay standard.
		new Setting(containerEl).setName("Size names").setDesc("What your world calls each size, shown in the size picker and the rank line. Leave empty for the built-in word. The size tags in your notes do not change.");
		const sizeBox = containerEl.createDiv({ cls: "uv-tier-names" });
		for (const word of ["Gigantic", "Enormous", "Huge", "Large", "Medium", "Small", "Tiny"]) {
			new Setting(sizeBox).setName(word).setClass("uv-tier-name-row").addText((x) => {
				x.setPlaceholder(word).setValue(s.sizeNames?.[word] ?? "");
				x.inputEl.setAttr("aria-label", `Name for size ${word}`);
				x.inputEl.addEventListener("change", () => void (async () => {
					const next = { ...(s.sizeNames ?? {}) };
					if (x.getValue().trim()) next[word] = x.getValue().trim();
					else delete next[word];
					s.sizeNames = Object.keys(next).length ? next : undefined;
					await this.save();
				})());
			});
		}

		const tierRows = Object.entries(tierWords(s.tierWords)).map(([word, rank]) => ({ word, rank }));
		const ranks = (): [string, string][] => [1, 2, 3, 4, 5, 6].map((t) => [String(t), `${t} · ${tierName(t).toLowerCase()}`]);
		this.rows(containerEl, "Your tier words", "Extra tags or kinds that name a tier, on top of the built-in ones (empire, kingdom, realm, nation, duchy, province, county, region, barony, city…). Only used to tell which way round two titles go; the tree itself comes from your links and folders.", [
			{ key: "word", label: "Tag or kind", kind: "text", width: "1.5fr", placeholder: "grandduchy" },
			{ key: "rank", label: "Tier", kind: "select", options: ranks, width: "1fr" },
		], tierRows.map((r) => ({ word: r.word, rank: String(r.rank) })), async (rows) => {
			s.tierWords = rows.filter((r) => String(r.word ?? "").trim()).map((r) => `${String(r.word).trim().toLowerCase()} = ${r.rank || 4}`).join("\n");
			await this.save();
		}, { blank: () => ({ word: "", rank: "4" }), addLabel: "Add a tier word" });

		// How each tier is drawn on the map.
		const styles = el("div", { cls: "universeview-settings-rows" }, containerEl);
		new Setting(styles).setName(tr("settings.name.territory-styles")).setDesc(tr("settings.desc.how-each-tier-of-land")).settingEl.addClass("universeview-settings-rows-head");
		const saveStyles = debounce(async () => {
			await this.save(false);
			this.plugin.restyleTerritories?.();
		}, 250, true);
		tierStyleEditor(styles, s.tierStyles, (next: TierStyle[]) => {
			s.tierStyles = next;
			void saveStyles();
		});
		new Setting(containerEl)
			.setName(tr("settings.name.standardise-land-tags"))
			.setDesc(tr("settings.desc.go-through-every-place-and"))
			.addButton((b) => b.setButtonText(tr("settings.btn.review-tags")).onClick(() => new TagStandardModal(this.plugin).open()));
		new Setting(styles).addButton((b) => b.setButtonText(tr("settings.btn.reset-to-the-built-in-2")).onClick(async () => {
			s.tierStyles = undefined;
			await this.save(false);
			this.plugin.restyleTerritories?.();
			this.update();
		}));
	}

	/** A heading, a line of help, and rows with proper controls in place of a block of text. */
	private rows<T extends Record<string, unknown>>(parent: HTMLElement, name: string, desc: string, fields: Field<T>[], initial: T[], onChange: (rows: T[]) => void | Promise<void>, opts: RowEditorOptions<T>): HTMLElement {
		const box = el("div", { cls: "universeview-settings-rows" }, parent);
		new Setting(box).setName(name).setDesc(desc).settingEl.addClass("universeview-settings-rows-head");
		rowEditor(this.app, box, fields, initial, (rows) => void onChange(rows), opts);
		return box;
	}

	/** Theme cards, colors, motion, density and hover cards. */
	private appearance(containerEl: HTMLElement) {
		const s = this.plugin.settings;
		const save = () => this.save(false);
		const appearanceHead = new Setting(containerEl).setName("Appearance").setHeading();
		helpTip(appearanceHead.nameEl, "Themes restyle only UniverseView's views, boards, embeds and cards. Everything else in Obsidian keeps your theme.");
		const mineThemes: MyThemes = {
			themes: s.savedThemes ?? [],
			active: s.activeSaved,
			onPick: (id) => void (async () => {
				const t = (s.savedThemes ?? []).find((v) => v.id === id);
				if (!t) return;
				applyThemeLook(s, t.look);
				s.activeSaved = id;
				await save();
				new Notice(`${t.name} applied.`);
			})(),
			onDelete: (id) => {
				const t = (s.savedThemes ?? []).find((v) => v.id === id);
				if (!t) return;
				new ConfirmPrompt(this.plugin, "Delete this theme?", `“${t.name}” will be removed from My themes. The looks it saved can't be brought back.`, "Delete", () => void (async () => {
					s.savedThemes = (s.savedThemes ?? []).filter((v) => v.id !== id);
					if (s.activeSaved === id) s.activeSaved = undefined;
					await save();
					this.update();
				})()).open();
			},
		};
		if (!this.searching) renderThemeCards(containerEl, s.activeSaved ? "" : s.theme, (id) => void (async () => {
			s.theme = id;
			const cleared = adoptTheme(s);
			await save();
			this.plugin.eraNote();
			if (cleared) new Notice(`${THEMES.find((t) => t.id === id)?.name ?? "Theme"} applied. ${cleared} of your own style ${cleared === 1 ? "pick was" : "picks were"} cleared so the theme shows as on its card.`);
	})(), s.themeStyles === false, mineThemes);
				

		const colors = new Setting(containerEl)
			.setName(tr("settings.name.colors"))
			.setDesc(tr("settings.desc.override-the-theme-s-accent"));
		colors.settingEl.addClass("universeview-color-setting");
		const swatches: [keyof typeof s.colors, string][] = [["accent", "Accent"], ["event", "Events"], ["person", "People"], ["culture", "Cultures"], ["place", "Places"]];
		const row = el("div", { cls: "universeview-color-row" }, colors.controlEl);
		for (const [key, label] of swatches) {
			const wrap = el("label", { cls: "universeview-color-pick" + (s.colors[key] ? " is-set" : "") }, row);
			const input = el("input", { attr: { type: "color", "aria-label": label } }, wrap);
			input.value = s.colors[key] || resolveColor(key);
			el("span", { text: label }, wrap);
			const clear = el("span", { cls: "universeview-color-clear", title: "Use the theme's colour" }, wrap);
			icon(clear, "x");
			input.addEventListener("input", () => void (async () => {
				s.colors[key] = input.value;
				wrap.addClass("is-set");
				await save();
			})());
			clear.addEventListener("click", (evt) => void (async (evt) => {
				evt.preventDefault();
				s.colors[key] = "";
				wrap.removeClass("is-set");
				await save();
				input.value = resolveColor(key);
			})(evt));
		}

		this.eraThemeRows(containerEl);

		new Setting(containerEl).setName("Selected theme").setHeading();
		const picked = looksOf(s);
		new Setting(containerEl)
			.setName(picked.name)
			.setDesc(`${picked.description} Pick another on Theme & colours.`);
		
		
				new Setting(containerEl)
			.setName(tr("settings.name.how-much-the-theme-does"))
			.setDesc(tr("settings.desc.views-and-maps-the-theme"))
			.addDropdown((d) => {
				const now = s.themeStyles === false ? "plain" : s.themeScope === "app" ? "app" : s.themeMap === false ? "views" : "maps";
				d.addOptions({ maps: "Views and maps", views: "Views only (maps keep their colours)", app: "All of Obsidian too", plain: "Plain (colours, backdrop and fonts only)" }).setValue(now).onChange(async (v) => {
					s.themeStyles = v === "plain" ? false : undefined;
					s.tactileOwn = v === "plain";
					s.themeMap = v === "views" || v === "plain" ? false : undefined;
					s.themeScope = v === "app" ? "app" : undefined;
					await save();
					this.update();
				});
			});
		new Setting(containerEl)
			.setName(tr("settings.name.theme-colours-the-maps"))
			.setDesc(tr("settings.desc.on-the-theme-tints-land"))
			.addToggle((t) => t.setValue(s.themeMap !== false && s.themeStyles !== false).setDisabled(s.themeStyles === false).onChange(async (v) => {
				s.themeMap = v ? undefined : false;
				await save();
				this.update();
			}));
		const OVERRIDES = ["themeScope", "themeMap", "buttonStyle", "tabStyle", "edgeStyle", "fontStyle", "iconStyle", "headingStyle", "sketchRandom", "surfaceStyle", "tactileOff", "tactileOwn", "tactileStrength", "tactileFolderColor"];
		const raw = s as unknown as Record<string, unknown>;
		const changed = OVERRIDES.filter((k) => raw[k] !== undefined && raw[k] !== "").length + (s.radius >= 0 ? 1 : 0);
		new Setting(containerEl)
			.setName(tr("settings.name.back-to-the-theme-s"))
			.setDesc(changed ? `${changed} ${changed === 1 ? "choice differs" : "choices differ"} from ${picked.name}'s own: buttons, tabs, edges, icons, headings, fonts, roundness and surface go back to what it brings.` : `Nothing differs from ${picked.name}'s own.`)
			.addButton((b) => b.setButtonText(tr("settings.tip.reset")).setDisabled(!changed).onClick(async () => {
				for (const k of OVERRIDES) delete raw[k];
				s.radius = -1;
				await save();
				this.update();
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.share-this-look"))
			.setDesc(tr("settings.desc.copy-the-theme-colors-fonts"))
			.addButton((b) => b.setButtonText(tr("settings.btn.copy-look")).onClick(async () => {
				const look: Record<string, unknown> = {};
				for (const k of LOOK_KEYS) if (s[k] !== undefined) look[k] = s[k];
				await navigator.clipboard.writeText(JSON.stringify({ universeviewLook: 1, ...look }));
				new Notice("Look copied.");
			}))
			.addButton((b) => b.setButtonText(tr("settings.btn.paste-look")).onClick(async () => {
				try {
					const look = JSON.parse(await navigator.clipboard.readText()) as Record<string, unknown>;
					if (look.universeviewLook !== 1) throw new Error("not a look");
					const all = s as unknown as Record<string, unknown>;
					for (const k of LOOK_KEYS) {
						if (k in look) all[k] = look[k];
						else if (k === "buttonStyle" || k === "tabStyle" || k === "edgeStyle" || k === "fontStyle" || k === "iconStyle" || k === "headingStyle" || k === "sketchRandom" || k === "surfaceStyle" || k === "tactileOff" || k === "tactileOwn" || k === "tactileStrength" || k === "themeMap" || k === "themeScope") delete all[k];
					}
					if (!THEMES.some((t) => t.id === s.theme)) s.theme = "obsidian";
					await save();
					this.update();
					new Notice("Look applied.");
				} catch {
					new Notice("The clipboard doesn't hold a copied look.");
				}
			}));
		this.foldHeading(containerEl, "Buttons, tabs and edges");
		const th = looksOf(s);
		const own = s.themeStyles === false ? "Plain set" : `${th.name}'s own`;
		const pick = (title: string, desc: string, build: () => void) => {
			new Setting(containerEl).setName(title).setDesc(desc);
			build();
		};
		pick("Buttons", "How chips and icon buttons are drawn. “Theme” keeps the look the chosen theme brings.", () => stylePicker(containerEl, {
			choices: BUTTON_STYLES, value: s.buttonStyle, themeChoice: { id: th.buttons, name: "Theme", note: own }, preview: previewButtons,
			onPick: (id) => void (async () => { s.buttonStyle = id as typeof s.buttonStyle; await save(); })(),
		}));
		pick("Tabs", "The dashboard's, the inspector's and the settings' tabs.", () => stylePicker(containerEl, {
			choices: TAB_STYLES, value: s.tabStyle, themeChoice: { id: th.tabs, name: "Theme", note: own }, preview: previewTabs,
			onPick: (id) => void (async () => { s.tabStyle = id as typeof s.tabStyle; await save(); })(),
		}));
		pick("Edges", "The border of panels, modules, menus and hover cards.", () => stylePicker(containerEl, {
			choices: EDGE_STYLES, value: s.edgeStyle, themeChoice: { id: th.edges, name: "Theme", note: own }, preview: previewEdges,
			onPick: (id) => void (async () => { s.edgeStyle = id as typeof s.edgeStyle; await save(); })(),
		}));
		if ((s.edgeStyle ?? th.edges) === "sketch") {
			new Setting(containerEl)
			.setName(tr("settings.name.vary-the-hand-drawn-edge"))
			.setDesc(tr("settings.desc.every-frame-is-drawn-with"))
			.addToggle((tg) => tg.setValue(s.sketchRandom === true).onChange(async (v) => {
				s.sketchRandom = v ? true : undefined;
				await save();
			}));
		}
		this.foldHeading(containerEl, "Icons and headings");
		pick("Icons","The stroke weight of UniverseView's icons.", () => stylePicker(containerEl, {
			choices: ICON_STYLES, value: s.iconStyle, themeChoice: { id: th.icons, name: "Theme", note: own }, preview: previewIcons,
			onPick: (id) => void (async () => { s.iconStyle = id as typeof s.iconStyle; await save(); })(),
		}));
		pick("Headings", "How titles and group names are marked: dashboard titles, panel headings and timeline group labels.", () => stylePicker(containerEl, {
			choices: HEADING_STYLES, value: s.headingStyle, themeChoice: { id: th.headings, name: "Theme", note: own }, preview: previewHeadings,
			onPick: (id) => void (async () => { s.headingStyle = id as typeof s.headingStyle; await save(); })(),
		}));		pick("Fonts", "A heading and body pair from fonts already on your device. “Theme” keeps the theme's fonts; the boxes under Fonts below still override.", () => stylePicker(containerEl, {
			choices: FONT_STYLES, value: s.fontStyle, themeChoice: { id: "theme", name: "Theme", note: "The theme's own fonts" }, preview: previewFonts,
			onPick: (id) => void (async () => { s.fontStyle = id as typeof s.fontStyle; await save(); })(),
		}));		// Fonts: any font installed on your computer, or one of the suggestions; empty keeps the theme's.
		this.foldHeading(containerEl, "Fonts");
		const fontList = "universeview-font-suggestions";
		if (!activeDocument.getElementById(fontList)) {
			const dl = activeDocument.body.createEl("datalist", { attr: { id: fontList } });
			for (const f of ["Cinzel", "Garamond", "EB Garamond", "Palatino Linotype", "Book Antiqua", "Georgia", "Libre Baskerville", "Cormorant Garamond", "Merriweather", "Inter", "Segoe UI", "Roboto", "Open Sans", "Lato", "Trebuchet MS", "Verdana", "Consolas", "Cascadia Code", "Orbitron", "Uncial Antiqua", "MedievalSharp", "IM Fell English"]) dl.createEl("option", { attr: { value: f } });
		}
		const fontField = (name: string, desc: string, get: () => string | undefined, put: (v: string) => void) =>
			new Setting(containerEl).setName(name).setDesc(desc).addText((t) => {
				t.setPlaceholder(tr("settings.ph.theme-default")).setValue(get() ?? "");
				t.inputEl.setAttribute("list", fontList);
				t.inputEl.addEventListener("change", () => void (async () => {
					put(t.getValue().trim());
					await save();
				})());
			});
		fontField("Text", "UniverseView's views, panels and cards.", () => s.fontUi, (v) => (s.fontUi = v));
		fontField("Headings and names", "Titles, names on cards, realm names on the map.", () => s.fontDisplay, (v) => (s.fontDisplay = v));
		fontField("Map labels", "Place and territory names on maps (empty: the headings font for territories).", () => s.fontMap, (v) => (s.fontMap = v));
		this.foldHeading(containerEl, "Roundness");
		const themeR = themeRadius(s.theme);
		const nowR = s.radius >= 0 ? s.radius : themeR;
		new Setting(containerEl).setName(tr("settings.name.corner-style")).setDesc(`How round cards, panels, buttons and tabs are. ${picked.name} is ${themeR}px. A preset or the slider overrides that for every theme; picking another theme puts it back to its own.`);
		stylePicker(containerEl, {
			choices: RADIUS_PRESETS.map((r) => ({ id: r.id, name: r.name, note: `${r.px}px` })),
			value: s.radius < 0 ? undefined : RADIUS_PRESETS.find((r) => r.px === s.radius)?.id,
			themeChoice: { id: "theme", name: "Theme's own", note: `${themeR}px` },
			preview: previewRadius((id) => (id === "theme" ? themeR : (RADIUS_PRESETS.find((r) => r.id === id)?.px ?? themeR))),
			onPick: (id) => void (async () => {
				s.radius = id === undefined ? -1 : (RADIUS_PRESETS.find((r) => r.id === id)?.px ?? -1);
				await save();
				this.update();
			})(),
		});
		new Setting(containerEl)
			.setName(tr("settings.name.fine-tune"))
			.setDesc(tr("settings.desc.any-radius-from-square-0"))
			.addSlider((sl) => sl.setLimits(0, 28, 1).setValue(nowR).onChange(async (v) => {
				s.radius = v;
				await save();
			}))
			.addExtraButton((b) => b.setIcon("rotate-ccw").setTooltip(tr("settings.name.back-to-the-theme-s")).onClick(async () => {
				s.radius = -1;
				await save();
				this.update();
			}));
		// The tactile style is made of parts, each its own switch; this section only shows while Tactile is on.
		this.foldHeading(containerEl, "Surface and tactile");
		new Setting(containerEl)
			.setName(tr("settings.name.use-my-own-surface"))
			.setDesc(`Off: ${picked.name}'s own (${picked.surface.tactile ? "tactile" : "flat"}${picked.surface.tactile && picked.surface.off?.length ? `, without ${picked.surface.off.length} of its parts` : ""}). On: the surface, parts, strength and folder colour you set here apply instead, with any theme. Your choices are kept either way.`)
			.addToggle((tg) => tg.setValue(personalSurface(s)).onChange(async (on) => {
				s.tactileOwn = on;
				// Switching mine on starts tactile, so there is something to customise.
				if (on && s.surfaceStyle === undefined) s.surfaceStyle = "tactile";
				await save();
				this.update();
			}));
		if (personalSurface(s)) {
			new Setting(containerEl)
				.setName(tr("settings.name.surface"))
				.setDesc(tr("settings.desc.tactile-gives-universeview-s-own"))
				.addDropdown((d) => d.addOption("theme", "Theme's own").addOption("flat", "Flat").addOption("tactile", "Tactile").setValue(s.surfaceStyle ?? "theme").onChange(async (v) => {
					s.surfaceStyle = v === "tactile" || v === "flat" ? v : undefined;
					await save();
					this.update();
				}));
		}
		if (personalSurface(s) && surfaceOf(s).tactile) {
		const offNow = () => surfaceOf(s).off;
		const presetNow = () => TACTILE_PRESETS.find((p) => p.off.length === offNow().length && p.off.every((x) => offNow().includes(x)))?.id ?? "custom";
		new Setting(containerEl)
			.setName(tr("settings.name.parts"))
			.setDesc(tr("settings.desc.start-from-a-set-then"))
			.addDropdown((d) => {
				for (const p of TACTILE_PRESETS) d.addOption(p.id, p.name);
				d.addOption("custom", "Custom");
				d.setValue(presetNow()).onChange(async (v) => {
					const p = TACTILE_PRESETS.find((x) => x.id === v);
					if (!p) return;
					s.tactileOff = [...p.off];
					await save();
					this.update();
				});
			});
		for (const part of TACTILE_PARTS) {
			new Setting(containerEl).setName(part.name).setDesc(part.desc).addToggle((t) => t.setValue(!offNow().includes(part.id)).onChange(async (on) => {
				const off = new Set(offNow());
				if (on) off.delete(part.id);
				else off.add(part.id);
				s.tactileOff = [...off];
				await save();
				this.update();
			}));
		}
		new Setting(containerEl)
			.setName(tr("settings.name.strength"))
			.setDesc(tr("settings.desc.how-deep-the-bevels-and"))
			.addSlider((sl) => sl.setLimits(20, 220, 5).setValue(surfaceOf(s).strength).onChange(async (v) => {
				s.tactileStrength = v;
				await save();
			}))
			.addExtraButton((b) => b.setIcon("rotate-ccw").setTooltip(tr("settings.tip.back-to-the-theme-s")).onClick(async () => {
				s.tactileStrength = undefined;
				await save();
				this.update();
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.folder-colour"))
			.setDesc(tr("settings.desc.the-colour-of-folders-in"))
			.addColorPicker((c) => c.setValue(s.tactileFolderColor || "#e6c57e").onChange(async (v) => {
				s.tactileFolderColor = v;
				await save();
			}))
			.addExtraButton((b) => b.setIcon("rotate-ccw").setTooltip(tr("settings.tip.back-to-manila")).onClick(async () => {
				s.tactileFolderColor = "";
				await save();
				this.update();
			}));

				}

		this.foldHeading(containerEl, "Motion and density");
		new Setting(containerEl)
			.setName(tr("settings.name.motion"))
			.setDesc(tr("settings.desc.how-quickly-panels-cards-pins"))
			.addDropdown((d) => {
				for (const m of MOTIONS) d.addOption(m.id, `${m.name} — ${m.desc}`);
				d.setValue(s.motion).onChange(async (v) => {
					s.motion = v as typeof s.motion;
					await save();
				});
			});
		new Setting(containerEl)
			.setName(tr("settings.name.density"))
			.setDesc(tr("settings.desc.spacing-of-toolbars-lists-and"))
			.addDropdown((d) => d.addOptions({ compact: "Compact", cozy: "Cozy", roomy: "Roomy" }).setValue(s.density).onChange(async (v) => {
				s.density = v as typeof s.density;
				await save();
			}));

		new Setting(containerEl)
			.setName(tr("settings.name.animations"))
			.setDesc(tr("settings.desc.everything-universeview-animates-titles-written"))
			.addToggle((tg) => tg.setValue(s.inkAnimation !== false).onChange(async (v) => {
				s.inkAnimation = v ? undefined : false;
				await save();
			}));
		new Setting(containerEl)
			.setName("Dim unsure notes")
			.setDesc("Rumours, drafts, legends and questionable notes (canon: on the note) fade on the timeline and the map.")
			.addToggle((tg) => tg.setValue(s.dimUnsure !== false).onChange(async (v) => {
				s.dimUnsure = v ? undefined : false;
				await save();
			}));
		
		

				// The theme maker: save the looks in force as a theme of your own, with its own preview card.
		this.foldHeading(containerEl, "Sounds");
		const sounds = this.plugin.sounds;
		new Setting(containerEl)
			.setName(tr("settings.name.writing-sounds"))
			.setDesc(tr("settings.desc.the-noise-of-a-pencil"))
			.addDropdown((d) => {
				d.addOption("off", "Off").addOption("theme", `Theme's own (${themeSoundName(s.theme)})`);
				for (const set of SOUND_SETS) d.addOption(set.id, `${set.name}: ${set.note}`);
				d.setValue(s.soundSet ?? "off").onChange(async (v) => {
					s.soundSet = v === "off" ? undefined : v;
					await save();
					sounds.retunePad();
					sounds.play("key", true);
				});
			});
		new Setting(containerEl)
			.setName(tr("settings.name.volume"))
			.addSlider((sl) => sl.setLimits(0, 100, 5).setValue(s.soundVolume ?? 40).onChange(async (v) => {
				s.soundVolume = v;
				await save();
				sounds.play("key", true);
			}));
		const sw = (name: string, desc: string, get: () => boolean | undefined, put: (v: boolean) => void) =>
			new Setting(containerEl).setName(name).setDesc(desc).addToggle((tg) => tg.setValue(!!get()).onChange(async (v) => {
				put(v);
				await save();
			}));
		sw("While I type", "A sound for each key in notes and text boxes (a bell on Enter with the typewriter).", () => s.soundTyping, (v) => (s.soundTyping = v || undefined));
		sw("As titles are written", "A scratch as a title is written out by hand, and a tick for each letter as one is typed.", () => s.soundWriting, (v) => (s.soundWriting = v || undefined));
		sw("When I press a button", "A tap on buttons, tabs and theme cards.", () => s.soundClicks, (v) => (s.soundClicks = v || undefined));
		sw("Interface sounds", "A soft sound when you change tab, open a panel, or pick a pin or a card, in the voice of the sound set (or the theme's own, when writing sounds are off).", () => s.soundInterface, (v) => {
			s.soundInterface = v || undefined;
			if (v) sounds.cue("move", true);
		});
		sw("Background pad", "Slow, quiet chords behind your work, in the key of the sound set. It starts with your next click or key press, and rests while Obsidian is hidden.", () => s.soundPad, (v) => {
			s.soundPad = v || undefined;
			sounds.syncPad();
		});
		new Setting(containerEl)
			.setName("Pad volume")
			.addSlider((sl) => sl.setLimits(0, 100, 5).setValue(s.soundPadVolume ?? 30).onChange(async (v) => {
				s.soundPadVolume = v;
				await save();
				sounds.syncPad();
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.try-it"))
			.setDesc(tr("settings.desc.type-here-to-hear-the"))
			.addText((tx) => {
				tx.setPlaceholder(tr("settings.ph.type-something"));
				tx.inputEl.addEventListener("keydown", (e) => sounds.play(e.key === " " ? "space" : e.key === "Enter" ? "enter" : e.key === "Backspace" ? "back" : "key", true));
			})
			.addButton((b) => b.setButtonText(tr("settings.btn.write")).onClick(() => {
				for (let i = 0; i < 6; i++) window.setTimeout(() => sounds.play("stroke", true), i * 200);
			}));
		this.foldHeading(containerEl, "My themes");
		const mine = s.savedThemes ?? [];
		const activeTheme = mine.find((t) => t.id === s.activeSaved);
		let makerName = activeTheme?.name ?? "";
		new Setting(containerEl)
			.setName(tr("settings.name.theme-maker"))
			.setDesc(`Choose the looks you want in the sections above (buttons, tabs, edges, icons, headings, fonts, roundness, surface, motion, colours), with ${picked.name} giving the palette and backdrop. Then save them as a theme of your own: it gets a preview card under My themes on Theme & colours.`);
		new Setting(containerEl)
			.setName(tr("settings.ph.name"))
			.addText((t) => t.setPlaceholder(tr("settings.ph.my-theme")).setValue(makerName).onChange((v) => (makerName = v)));
		new Setting(containerEl)
			.setName(tr("settings.name.save-as-a-new-theme"))
			.addButton((b) => b.setButtonText(tr("common.save")).setCta().onClick(async () => {
				const name = makerName.trim();
				if (!name) {
					new Notice("Give the theme a name first.");
					return;
				}
				const id = `t${Date.now().toString(36)}`;
				s.savedThemes = [...mine, { id, name, look: captureLook(s) }];
				s.activeSaved = id;
				await save();
				this.update();
				new Notice(`Saved “${name}” under My themes.`);
			}));
		if (activeTheme) {
			new Setting(containerEl)
				.setName(`Update “${activeTheme.name}”`)
				.setDesc(tr("settings.desc.replace-its-saved-looks-with"))
				.addButton((b) => b.onClick(async () => {
					activeTheme.look = captureLook(s);
					await save();
					this.update();
					new Notice(`Updated “${activeTheme.name}”.`);
				}).setButtonText(tr("settings.btn.update")));
		}
		// Views: sizes in the timeline and family tree (what the Style Settings plugin used to offer).
		const viewsHead = new Setting(containerEl).setName("Views").setHeading();
		helpTip(viewsHead.nameEl, "Sizes and tints in the timeline and family tree. These used to need the Style Settings plugin; they're all here now.");
		const size = (name: string, desc: string, min: number, max: number, step: number, dflt: number, get: () => number | undefined, put: (v: number | undefined) => void) =>
			new Setting(containerEl)
				.setName(name)
				.setDesc(desc)
				.addSlider((sl) => sl.setLimits(min, max, step).setValue(get() ?? dflt).onChange(async (v) => {
					put(v === dflt ? undefined : v);
					await save();
				}))
				.addExtraButton((b) => b.setIcon("rotate-ccw").setTooltip(tr("settings.tip.reset")).onClick(async () => {
					put(undefined);
					await save();
					this.update();
				}));
		size("Timeline row height", "Height of each row of events (pixels).", 20, 48, 1, 28, () => s.tlRowHeight, (v) => (s.tlRowHeight = v));
		size("Timeline label size", "Size of the text on events (pixels).", 10, 18, 1, 12, () => s.tlFontSize, (v) => (s.tlFontSize = v));
		size("Family tree card width", "Width of each person's card (pixels).", 130, 280, 5, 180, () => s.cardWidth, (v) => (s.cardWidth = v));
		size("Family tree card height", "Height of each person's card (pixels).", 48, 100, 2, 72, () => s.cardHeight, (v) => (s.cardHeight = v));
		new Setting(containerEl)
			.setName(tr("settings.name.tint-cards-by-gender"))
			.setDesc(tr("settings.desc.family-tree-cards-take-a"))
			.addToggle((t) => t.setValue(!!s.genderTint).onChange(async (v) => {
				s.genderTint = v;
				await save();
			}));
		const tint = (name: string, get: () => string | undefined, put: (v: string | undefined) => void, dflt: string) =>
			new Setting(containerEl)
				.setName(name)
				.addColorPicker((c) => c.setValue(get() || dflt).onChange(async (v) => {
					put(v);
					await save();
				}))
				.addExtraButton((b) => b.setIcon("rotate-ccw").setTooltip(tr("settings.tip.use-the-theme-s")).onClick(async () => {
					put(undefined);
					await save();
					this.update();
				}));
		new Setting(containerEl)
			.setName(tr("settings.name.relationship-names-on-family-tree"))
			.setDesc(tr("settings.desc.what-each-card-says-the"))
			.addDropdown((d) => d
				.addOptions({ exact: "Exact (husband of a great-uncle)", short: "Short (distant in-law)" })
				.setValue(s.kinNames ?? "exact")
				.onChange(async (v) => {
					s.kinNames = v === "short" ? "short" : undefined;
					await this.save();
				}));
		tint("Men's tint", () => s.tintMale, (v) => (s.tintMale = v), "#3d7fd9");
		tint("Women's tint", () => s.tintFemale, (v) => (s.tintFemale = v), "#d24f8a");

		// About: the version, and every version's changes.
		new Setting(containerEl).setName("About").setHeading();
		new Setting(containerEl)
			.setName(tr("settings.name.show-what-s-new-after"))
			.setDesc(tr("settings.desc.once-after-universeview-updates-what"))
			.addToggle((t) => t.setValue(s.showWhatsNew !== false).onChange(async (v) => {
				s.showWhatsNew = v;
				await save();
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.welcome-video"))
			.setDesc(tr("settings.desc.welcome-video"))
			.addButton((b) => b.setButtonText(tr("settings.btn.watch-the-trailer")).onClick(() => new WelcomeVideoModal(this.plugin).open()))
			.addToggle((t) => t.setValue(s.showIntroVideo !== false).onChange(async (v) => {
				s.showIntroVideo = v;
				await save();
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.tour"))
			.setDesc(tr("settings.desc.a-short-walk-through-what"))
			.addButton((b) => b.setButtonText(tr("settings.btn.take-the-tour")).onClick(() => new TourModal(this.plugin).open()));
		new Setting(containerEl)
			.setName(tr("settings.name.guide"))
			.setDesc(tr("settings.desc.guide"))
			.addButton((b) => b.setButtonText(tr("settings.btn.open-the-guide")).onClick(() => window.open("https://stoutcrow.github.io/UniverseView/")))
			.addButton((b) => b.setButtonText(tr("settings.btn.report-a-problem")).onClick(() => window.open("https://github.com/StoutCrow/UniverseView/issues/new/choose")));
		// Every version, newest first, right here (there is nothing else on this page to click through to).
		const historyHead = el("h4", { cls: "uv-history-head", text: `Version ${buildLabel(this.plugin.manifest.version).long}: what changed in every version` }, containerEl);
		const history = el("div", { cls: "uv-whatsnew-list" }, containerEl);
		this.history.unload();
		this.history = new Component();
		this.history.load();
		// Drawing every version's notes is slow and the settings are rebuilt on every change: draw them only once the About page is on screen.
		const owner = this.history;
		const seen = new IntersectionObserver((hits) => {
			if (!hits.some((h) => h.isIntersecting)) return;
			seen.disconnect();
			renderHistory(this.app, history, builtInChangelog(), owner, 1);
		});
		seen.observe(historyHead);
		// ---- Inspector, and what hover cards show ----------------------------------------------
		const inspHead = new Setting(containerEl).setName("Inspector").setHeading();
		helpTip(inspHead.nameEl, `The side panel for the note you're on${keyNote(this.plugin, "inspector")}. Click any section's heading there to fold it; folded sections stay folded for every note until you open them again.`);
		const redrawInspector = () => {
			for (const leaf of this.app.workspace.getLeavesOfType("chronicle-inspector")) {
				const v = leaf.view as unknown as { show?: (k: string) => void; getState: () => { key?: string } };
				const key = v.getState().key;
				if (key) v.show?.(key);
			}
		};
		new Setting(containerEl)
			.setName(tr("settings.name.identity-strip"))
			.setDesc(tr("settings.desc.at-the-top-its-picture"))
			.addToggle((t) => t.setValue(s.inspectorHeader !== false).onChange(async (v) => {
				s.inspectorHeader = v;
				await save();
				redrawInspector();
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.opens-on"))
			.setDesc(tr("settings.desc.the-tab-a-note-opens"))
			.addDropdown((d) => d.addOptions({ about: tr("inspector.about"), edit: tr("inspector.edit"), timeline: tr("inspector.timeline"), map: tr("inspector.map"), links: tr("inspector.links"), note: tr("inspector.note") }).setValue(s.inspectorDefaultTab ?? "about").onChange(async (v) => {
				s.inspectorDefaultTab = v;
				await save();
			}));
		const tabNames: [string, string][] = [["timeline", "Timeline"], ["map", "Map"], ["links", "Links"], ["note", "Note"]];
		const tabsSetting = new Setting(containerEl).setName(tr("settings.name.tabs")).setDesc(tr("settings.desc.which-tabs-to-show-about"));
		for (const [id, label] of tabNames) {
			tabsSetting.addToggle((t) => {
				t.setTooltip(label).setValue(!(s.inspectorHiddenTabs ?? []).includes(id)).onChange(async (v) => {
					const hidden = new Set(s.inspectorHiddenTabs ?? []);
					if (v) hidden.delete(id);
					else hidden.add(id);
					s.inspectorHiddenTabs = [...hidden];
					await save();
					redrawInspector();
				});
				t.toggleEl.setAttribute("aria-label", label);
				t.toggleEl.parentElement?.createSpan({ cls: "uv-toggle-label", text: label });
			});
		}
		new Setting(containerEl)
			.setName(tr("settings.name.spacing"))
			.addDropdown((d) => d.addOptions({ comfortable: "Comfortable", compact: "Compact" }).setValue(s.inspectorDensity ?? "comfortable").onChange(async (v) => {
				s.inspectorDensity = v as "comfortable" | "compact";
				await save();
			}))
			.addExtraButton((b) => b.setIcon("unfold-vertical").setTooltip(tr("settings.tip.unfold-every-folded-section")).onClick(async () => {
				s.inspectorCollapsed = [];
				await save();
				redrawInspector();
				new Notice("Every inspector section is open again.");
			}));
		const parts: [string, string][] = [["owner", "Held by"], ["map", "Map outline"], ["facts", "Facts"], ["excerpt", "Opening text"], ["tags", "Tags"], ["actions", "Buttons"]];
		const partsSetting = new Setting(containerEl).setName(tr("settings.name.hover-card-parts")).setDesc(tr("settings.desc.what-hover-cards-show-besides"));
		for (const [id, label] of parts) {
			partsSetting.addToggle((t) => {
				t.setTooltip(label).setValue(!(s.hoverHide ?? []).includes(id)).onChange(async (v) => {
					const hide = new Set(s.hoverHide ?? []);
					if (v) hide.delete(id);
					else hide.add(id);
					s.hoverHide = [...hide];
					await save();
				});
				t.toggleEl.parentElement?.createSpan({ cls: "uv-toggle-label", text: label });
			});
		}

		// Icons: per type of note and per kind of group, and beside notes in the file lists.
		const iconsHead = new Setting(containerEl).setName("Icons").setHeading();
		helpTip(iconsHead.nameEl, "Each note shows its type's icon (a pin for a place) and, beside it, what it is more exactly: its own `icon:` (Change icon… on its right-click menu), its kind's icon (Kinds of place, under Maps & realms), or its kind of group's.\n\nIcons are Lucide names (lucide.dev) or an emoji. Leave a field empty for the built-in icon.");
		new Setting(containerEl)
			.setName(tr("settings.name.icons-in-the-file-explorer"))
			.setDesc(tr("settings.desc.beside-each-universeview-note-its"))
			.addToggle((t) => t.setValue(s.fileIcons !== false).onChange(async (v) => {
				s.fileIcons = v;
				await save();
				this.plugin.repaintFileIcons?.();
			}));
		// File explorer colours: by realm, softer for smaller tiers.
		new Setting(containerEl)
			.setName(tr("settings.name.colour-the-file-explorer-by"))
			.setDesc(tr("settings.desc.each-title-takes-its-realm"))
			.addToggle((t) => t.setValue(s.fileColors !== false).onChange(async (v) => {
				s.fileColors = v;
				await save();
				this.plugin.repaintFileIcons?.();
			}))
			.addDropdown((d) => d.addOptions({ both: "Text and bar", text: "Text only", bar: "Bar only" }).setValue(s.fileColorStyle ?? "both").onChange(async (v) => {
				s.fileColorStyle = v as "text" | "bar" | "both";
				await save();
				this.plugin.repaintFileIcons?.();
			}));
		const strengths = { ...DEFAULT_FILE_STRENGTH, ...(s.fileStrength ?? {}) };
		const strengthBox = containerEl.createDiv({ cls: "uv-file-strengths" });
		for (const [k, name] of fileStrengthNames()) {
			new Setting(strengthBox)
				.setName(name)
				.setClass("uv-file-strength-row")
				.addSlider((sl) => sl.setLimits(0, 100, 5).setValue(strengths[k]).onChange(async (v) => {
					s.fileStrength = { ...(s.fileStrength ?? {}), [k]: v };
					await save();
					this.plugin.repaintFileIcons?.();
				}));
		}
		new Setting(strengthBox).setDesc(tr("settings.desc.colour-strength-per-tier-100")).addButton((b) => b.setButtonText(tr("settings.btn.reset-strengths")).onClick(async () => {
			s.fileStrength = undefined;
			await save();
			this.plugin.repaintFileIcons?.();
			this.update();
		}));
		new Setting(containerEl)
			.setName(tr("settings.name.note-in-the-status-bar"))
			.setDesc(tr("settings.desc.the-open-note-s-icons"))
			.addToggle((t) => t.setValue(s.statusBar !== false).onChange(async (v) => {
				s.statusBar = v;
				await save();
				this.plugin.refreshStatus?.();
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.style-tags-in-notes"))
			.setDesc(tr("settings.desc.universeview-s-tags-character-person"))
			.addToggle((t) => t.setValue(s.styleTags !== false).onChange(async (v) => {
				s.styleTags = v;
				await save();
				this.plugin.restyleTags?.();
			}));
		const iconField = (name: string, current: string | undefined, fallback: string, put: (v: string) => void) => {
			const set = new Setting(containerEl).setName(name);
			const preview = el("span", { cls: "uv-icon-preview" });
			set.nameEl.prepend(preview);
			const show = (v: string) => {
				preview.empty();
				glyph(preview, v || fallback);
			};
			show(current ?? "");
			set.addText((t) => {
				t.setPlaceholder(fallback).setValue(current ?? "");
				t.onChange((v) => show(v.trim()));
				t.inputEl.addEventListener("change", () => void (async () => {
					put(t.getValue().trim());
					applyIconSettings(this.plugin);
					await this.save();
					this.plugin.repaintFileIcons?.();
				})());
			});
		};
		for (const type of ENTITY_TYPES) iconField(`${TYPE_LABELS[type]} notes`, s.typeIcons?.[type], DEFAULT_TYPE_ICONS[type], (v) => (s.typeIcons = { ...(s.typeIcons ?? {}), [type]: v }));
		for (const [kind, k] of Object.entries(GROUP_KINDS)) iconField(`Group: ${k.label.toLowerCase()}`, s.groupIcons?.[kind], DEFAULT_GROUP_ICONS[kind as keyof typeof DEFAULT_GROUP_ICONS], (v) => (s.groupIcons = { ...(s.groupIcons ?? {}), [kind]: v }));

		new Setting(containerEl)
			.setName(tr("settings.name.suggested-shortcuts"))
			.setDesc(tr("settings.desc.ctrl-cmd-alt-with-a"))
			.addToggle((t) => t.setValue(!!s.suggestedHotkeys).onChange(async (v) => {
				s.suggestedHotkeys = v;
				await this.save(false);
				new Notice("Restart Obsidian (or turn UniverseView off and on) to apply the shortcuts.");
			}));

		new Setting(containerEl).setName("Hover cards").setHeading();
		new Setting(containerEl)
			.setName(tr("settings.name.show-hover-cards"))
			.setDesc(tr("settings.desc.rest-the-pointer-on-anything"))
			.addToggle((t) => t.setValue(s.hoverCards).onChange(async (v) => {
				s.hoverCards = v;
				await save();
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.in-notes"))
			.setDesc(tr("settings.desc.also-show-cards-for-links"))
			.addDropdown((d) => d.addOptions({ off: "Never", alt: "While holding Alt", always: "Always" }).setValue(s.hoverInNotes).onChange(async (v) => {
				s.hoverInNotes = v as typeof s.hoverInNotes;
				await save();
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.delay"))
			.setDesc(tr("settings.desc.how-long-to-rest-on"))
			.addSlider((sl) => sl.setLimits(0, 2000, 50).setValue(s.hoverDelay).onChange(async (v) => {
				s.hoverDelay = v;
				await save();
			}));
		const slider = (name: string, desc: string, min: number, max: number, step: number, get: () => number, put: (v: number) => void) =>
			new Setting(containerEl).setName(name).setDesc(desc).addSlider((sl) => sl.setLimits(min, max, step).setValue(get()).onChange(async (v) => {
				put(v);
				await save();
			}));
		slider("Fade in", "How long a card takes to fade in (milliseconds). It can be clicked once it's fully in.", 0, 1000, 20, () => s.hoverFadeMs ?? 220, (v) => (s.hoverFadeMs = v));
		slider("Card width", "How wide hover cards are (pixels).", 240, 520, 10, () => s.hoverCardWidth ?? 340, (v) => (s.hoverCardWidth = v));
		slider("Timer ring size", "How big the ring by the pointer is (pixels).", 10, 36, 1, () => s.hoverRingSize ?? 18, (v) => (s.hoverRingSize = v));
		new Setting(containerEl)
			.setName(tr("settings.name.switch-straight-to-the-next"))
			.setDesc(tr("settings.desc.while-a-card-is-open"))
			.addToggle((t) => t.setValue(!!s.hoverSwapFast).onChange(async (v) => {
				s.hoverSwapFast = v;
				await save();
			}));
		slider("Help tips: delay", "How long to rest on a ? before its explanation opens (milliseconds).", 0, 1500, 50, () => s.helpDelay ?? 350, (v) => (s.helpDelay = v));
		slider("Help tips: fade", "How long a ? tip takes to fade in (milliseconds).", 0, 800, 20, () => s.helpFadeMs ?? 220, (v) => (s.helpFadeMs = v));
		slider("Map: tier fade", `How long realms take to fade into their ${tierName(3, true).toLowerCase()} and back as you zoom (milliseconds).`, 0, 1200, 50, () => s.tierFadeMs ?? 300, (v) => (s.tierFadeMs = v));
		slider("Map: name fade", "How long place and territory names take to fade in and out as room appears (milliseconds).", 0, 800, 25, () => s.labelFadeMs ?? 150, (v) => (s.labelFadeMs = v));		new Setting(containerEl)
			.setName(tr("settings.name.show-a-timer-ring"))
			.setDesc(tr("settings.desc.a-small-ring-by-the"))
			.addToggle((t) => t.setValue(s.hoverRing !== false).onChange(async (v) => {
				s.hoverRing = v;
				await save();
			}));
		new Setting(containerEl)
			.setName(tr("settings.name.close-after"))
			.setDesc(tr("settings.desc.how-long-a-card-stays"))
			.addSlider((sl) => sl.setLimits(0, 1500, 50).setValue(s.hoverHideDelay ?? 180).onChange(async (v) => {
				s.hoverHideDelay = v;
				await save();
			}));
	}
	/** A calendar as a card: what it's like at a glance, and buttons to edit, copy or delete it. */
	private calendarEditor(parent: HTMLElement, c: CalendarDef, index: number) {
		const s = this.plugin.settings;
		const card = el("div", { cls: "universeview-calendar-card" }, parent);
		const head = el("div", { cls: "universeview-calendar-head" }, card);
		icon(el("span", {}, head), "calendar-days");
		el("strong", { text: c.name }, head);
		el("code", { text: c.id }, head);
		const preview = el("div", { cls: "universeview-calendar-preview" }, card);
		try {
			const cal = new CustomCalendar(c);
			const y = c.eras[0]?.startYear ?? 1;
			const sample = cal.toDays(y, Math.min(3, c.months.length), 14);
			const w = cal.weekdayOf(sample);
			const bits = [`${c.months.length} months`, `${cal.yearDays(y)} days a year`];
			if (c.leaps?.length) bits.push("leap years");
			if (cal.weekdays.length) bits.push(`${cal.weekdays.length}-day weeks`);
			if (cal.moons.length) bits.push(`${cal.moons.length} moon${cal.moons.length === 1 ? "" : "s"}`);
			if (c.seasons?.length) bits.push(`${c.seasons.length} seasons`);
			if (c.holidays?.length) bits.push(`${c.holidays.length} holidays`);
			preview.setText(`${bits.join(" · ")} · e.g. “${w >= 0 ? cal.weekdays[w] + ", " : ""}${formatDay(sample, cal)}”`);
		} catch {
			preview.setText("Check the months.");
		}
		new Setting(card)
			.addButton((b) => b.setButtonText(tr("settings.btn.edit")).setCta().onClick(() => {
				try {
					// Edited right here on the page: a window opened over Settings can end up behind it.
					card.empty();
					CalendarEditorModal.inline(this.plugin, card, c, (next) => void (async (next) => {
						s.calendars[index] = next;
						await this.save();
					})(next), () => this.update());
				} catch (err) {
					console.error("UniverseView: couldn't open the calendar editor", err);
					new Notice(`Couldn't open the calendar editor: ${err instanceof Error ? err.message : String(err)}`);
				}
			}))
			.addButton((b) => b.setButtonText(tr("settings.btn.duplicate")).onClick(async () => {
				s.calendars.push({ ...structuredClone(c), id: `${c.id}-copy`, name: `${c.name} (copy)` });
				await this.save();
				this.update();
			}))
			.addExtraButton((b) => b.setIcon("trash-2").setTooltip(tr("settings.tip.delete-calendar")).onClick(() => {
				new ConfirmPrompt(this.plugin, `Delete the calendar “${c.name}”?`, "Notes using it fall back to the default.", "Delete", () => {
					s.calendars.splice(index, 1);
					void this.save().then(() => this.update());
				}).open();
			}));
	}
}
