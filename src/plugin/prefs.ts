import { setTierNames } from "../index/realms";
import { setWordOverrides, setWorldSettingNow } from "../index/worldsetting";
import { resolvePrefs, type EffectivePrefs, type WorldPrefs } from "../index/worldprefs";
import { BUILT_IN_PRESETS } from "../ui/mappresets";
import { applyAppearance } from "../appearance";
import { applyIconSettings } from "../ui/icons";
import type UniverseViewPlugin from "../main";

/**
 * A world's own setting, size names, words, tabs and map look, falling back on the vault's. The world in
 * play (the note or view in front) is applied once to the readers that have no note at hand
 * (`realmsWord`, `tierName`, `settingWords`); a reader that has a note asks `prefsFor(path)`.
 */
export function prefsFor(plugin: UniverseViewPlugin, path?: string): EffectivePrefs {
	if (path === undefined) return plugin.activePrefs ?? vaultPrefs(plugin);
	return worldPrefs(plugin, plugin.index.worldFor(path));
}

function vaultValues(plugin: UniverseViewPlugin) {
	const s = plugin.settings;
	return { setting: s.worldSetting, tierNames: s.tierNames, wordOverrides: s.wordOverrides, modulesOff: s.modulesOff };
}

function vaultPrefs(plugin: UniverseViewPlugin): EffectivePrefs {
	return resolvePrefs(undefined, vaultValues(plugin));
}

function worldPrefs(plugin: UniverseViewPlugin, world: { folder: string; prefs: WorldPrefs } | undefined): EffectivePrefs {
	return plugin.prefsCache.get(plugin.index.version, world ? `w:${world.folder}` : "-", () => resolvePrefs(world?.prefs, vaultValues(plugin)));
}

/** Makes the world a note or view belongs to the one the readers without a note use. */
export function activateWorld(plugin: UniverseViewPlugin, path?: string) {
	plugin.activePath = path;
	const next = path === undefined ? vaultPrefs(plugin) : prefsFor(plugin, path);
	const prev = plugin.activePrefs;
	plugin.activePrefs = next;
	if (prev?.key === next.key) return;
	setTierNames(next.tierNames);
	setWordOverrides(next.wordOverrides);
	setWorldSettingNow(next.setting);
	// The tree is built with the tier names in play.
	plugin.realmCache.clear();
	for (const [id, button] of plugin.ribbonButtons) button.toggle(!next.modulesOff.includes(id));
	if (!prev || prev.mapLook !== next.mapLook) applyLook(plugin, !!prev);
	// Only a switch between worlds that differ needs a redraw; the first call just sets things up.
	if (prev) {
		applyIconSettings(plugin);
		plugin.index.trigger("changed");
	}
}

/** Drops what was worked out (the vault's values or the notes changed) and applies the world in play again. */
export function refreshPrefs(plugin: UniverseViewPlugin) {
	plugin.prefsCache.clear();
	// Forgetting the old ones makes it apply everything again, whatever the key says.
	plugin.activePrefs = undefined;
	activateWorld(plugin, plugin.activePath);
}

/** The settings with the active world's map look over them (the vault's own when it has none). */
function applyLook(plugin: UniverseViewPlugin, restyle: boolean) {
	const id = plugin.activePrefs?.mapLook;
	const preset = id ? BUILT_IN_PRESETS.find((p) => p.id === id) : undefined;
	plugin.lookOverlay = preset ? ({ ...plugin.settings, ...preset.look }) : undefined;
	applyAppearance(plugin.lookSettings());
	if (restyle) plugin.restyleTerritories?.();
}
