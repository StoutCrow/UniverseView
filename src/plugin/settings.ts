import { UniverseViewSettings, DEFAULT_SETTINGS, OLD_DEFAULT_MAP_CATEGORIES, OPTIONAL_MODULES } from "../settings";
import { setPlaceTraits } from "../index/placekinds";
import { setTierNames } from "../index/realms";
import { setWordOverrides, setWorldSettingNow } from "../index/worldsetting";
import { setHelpDelay } from "../render/common";
import { refreshPrefs } from "./prefs";
import { applyIconSettings } from "../ui/icons";
import { VIEW_TIMELINE } from "../views/TimelineView";
import { VIEW_FILES } from "../views/FilesPanelView";
import { THEMES, currentThemeId } from "../appearance";
import type UniverseViewPlugin from "../main";

export async function loadSettings(plugin: UniverseViewPlugin) {
		const data = ((await plugin.loadData()) ?? {}) as Partial<UniverseViewSettings> & Record<string, unknown>;
		plugin.settings = {
			...structuredClone(DEFAULT_SETTINGS),
			...data,
			newNoteFolders: { ...DEFAULT_SETTINGS.newNoteFolders, ...(data.newNoteFolders ?? {}) },
			templates: { ...DEFAULT_SETTINGS.templates, ...(data.templates ?? {}) },
			typeTags: { ...DEFAULT_SETTINGS.typeTags, ...(data.typeTags ?? {}) },
			colors: { ...DEFAULT_SETTINGS.colors, ...(data.colors ?? {}) },
			boards: Array.isArray(data.boards) ? data.boards : [],
			relationPresets: { ...DEFAULT_SETTINGS.relationPresets, ...(data.relationPresets ?? {}) },
			worldNotes: Array.isArray(data.worldNotes) ? data.worldNotes : [],
			savedViews: Array.isArray(data.savedViews) ? data.savedViews : [],
			currentDates: { ...(data.currentDates ?? {}) },
		};
		// Creatures are people now: the retired type goes from the saved per-type settings.
		for (const m of [plugin.settings.newNoteFolders, plugin.settings.templates, plugin.settings.typeTags] as Record<string, unknown>[]) delete m.creature;
		// A renamed theme (Starfield is now Cosmos) keeps its users: the old id, here and in saved themes, becomes the new one.
		plugin.settings.theme = currentThemeId(plugin.settings.theme);
		for (const t of plugin.settings.savedThemes ?? []) if (t.look && "theme" in t.look) t.look.theme = currentThemeId(t.look.theme);
		if (!THEMES.some((t) => t.id === plugin.settings.theme)) plugin.settings.theme = "obsidian";
		// Optional modules start switched off, for new and existing vaults alike: each is turned off once, the first time
		// this vault meets it, and from then on stays as its user set it.
		const seen = new Set(plugin.settings.modulesSeen ?? []);
		for (const id of OPTIONAL_MODULES) {
			if (seen.has(id)) continue;
			if (!plugin.settings.modulesOff.includes(id)) plugin.settings.modulesOff = [...plugin.settings.modulesOff, id];
			seen.add(id);
		}
		plugin.settings.modulesSeen = [...seen];
		// 0.12.8: hover cards take a little longer (with a ring showing them coming); 350 ms was the old default.
		if (!data.hoverRingIntro) {
			if (data.hoverDelay === undefined || data.hoverDelay === 350) plugin.settings.hoverDelay = 600;
			(plugin.settings as unknown as Record<string, unknown>).hoverRingIntro = true;
		}
		// 0.12: pins and legends colour by realm; "culture" (a place's first group) was the old default.
		if (!data.realmColors) {
			if (plugin.settings.pinColorBy === "culture" || plugin.settings.pinColorBy === "region") plugin.settings.pinColorBy = "realm";
			(plugin.settings as unknown as Record<string, unknown>).realmColors = true;
		}
		// 1.3.1: the dashboard holds every view, so the sidebar keeps only its star (the setting brings the rest back).
		if (!plugin.settings.hubRibbon) {
			plugin.settings.hubRibbon = true;
			plugin.settings.ribbonViews = false;
		}
		// 2.1: the timeline sorts events by type unless you've chosen a grouping; "No grouping" was the old default.
		if (!data.timelineByCategory) {
			const saved = plugin.settings.viewStates?.[VIEW_TIMELINE]?.options as { group?: string } | undefined;
			if (saved?.group === "none") saved.group = "category";
			(plugin.settings as unknown as Record<string, unknown>).timelineByCategory = true;
		}
		// 0.26: no default shortcuts (Obsidian's guidelines); anyone already using the plugin keeps them.
		if (plugin.settings.suggestedHotkeys === undefined) plugin.settings.suggestedHotkeys = Object.keys(data).length > 0;
		// 2.1: the tour opens once, on a first install; anyone with saved settings already has seen enough.
		if (plugin.settings.tourSeen === undefined) plugin.settings.tourSeen = Object.keys(data).length > 0;
		// 0.18: realms merge into kingdoms sooner when zooming out; 420 px was the old default.
		// 3.3: kinds of place are one catalogue (type of place, kind, traits). A list nobody changed moves to the new one;
		// a list you edited stays as it is (the old words, such as capital and fortress, still read).
		if (!data.kindsV3) {
			const norm = (s: string) => s.replace(/\r/g, "").trim();
			if (data.mapCategories === undefined || norm(data.mapCategories) === norm(OLD_DEFAULT_MAP_CATEGORIES)) plugin.settings.mapCategories = DEFAULT_SETTINGS.mapCategories;
			(plugin.settings as unknown as Record<string, unknown>).kindsV3 = true;
		}
		if (!data.tierSplitV2) {
			if (data.tierSplitPx === undefined || data.tierSplitPx === 420) plugin.settings.tierSplitPx = 760;
			(plugin.settings as unknown as Record<string, unknown>).tierSplitV2 = true;
		}
		setTierNames(plugin.settings.tierNames);
		setWordOverrides(plugin.settings.wordOverrides);
		setWorldSettingNow(plugin.settings.worldSetting);
		setPlaceTraits(plugin.settings.placeRoles, plugin.settings.placeStatuses);
	}

export async function saveSettings(plugin: UniverseViewPlugin) {
		await plugin.saveData(plugin.settings);
		setPlaceTraits(plugin.settings.placeRoles, plugin.settings.placeStatuses);
		plugin.calendars.load(plugin.settings.calendars, plugin.settings.defaultCalendar);
		// The vault's values changed: the world in play falls back on them again (names, words, setting, look).
		refreshPrefs(plugin);
		setHelpDelay(plugin.settings.helpDelay ?? 350);
		applyIconSettings(plugin);
		plugin.applyMapToolStyle();
	}

/** Switches a module on or off, everywhere it shows. */
export async function setModule(plugin: UniverseViewPlugin, id: string, on: boolean) {
		const off = plugin.settings.modulesOff.filter((x) => x !== id);
		plugin.settings.modulesOff = on ? off : [...off, id];
		plugin.ribbonButtons.get(id)?.toggle(on);
		if (id === VIEW_FILES) {
			if (on) await plugin.openFilesPanel();
			else plugin.app.workspace.detachLeavesOfType(VIEW_FILES);
			plugin.syncExplorerButton?.();
		}
		await plugin.saveSettings();
		// Coats of arms show in many views: redraw them all.
		if (id === "arms" || id === "flags" || id === "mapmaking") plugin.index.trigger("changed");
	}
