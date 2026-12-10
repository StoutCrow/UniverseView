import type UniverseViewPlugin from "../main";
import { DEFAULT_TIER_NAMES, TIER_NAME_PRESETS, tierPresetOf } from "../index/realms";
import { WORLD_SETTINGS, builtInWords, guessSetting, settingWords, type WorldSetting } from "../index/worldsetting";
import { BUILT_IN_PRESETS, applyLook, matchingPreset } from "./mappresets";
import { CALENDAR_PRESETS } from "../dates/calendar-presets";
import { clickNotice, el, icon } from "../render/common";

/** The realm-only tabs Plain story hides: Realms and Organisation. */
const PLAIN_HIDES = ["chronicle-realms", "chronicle-orgchart"];

/**
 * Switches the world's setting. Tier names and the map look follow it only while they are still
 * built-in ones: names or a look of the vault's own are kept.
 */
export async function chooseWorldSetting(plugin: UniverseViewPlugin, id: WorldSetting, keep: { look?: boolean; tiers?: boolean } = {}) {
	const s = plugin.settings;
	const w = settingWords(id);
	s.worldSetting = id;
	s.worldSettingAsked = true;
	// Plain story hides the realm tabs (VIEW_REALMS, VIEW_ORG); any other setting puts back what it hid. No data is touched.
	const hid = s.plainHid ?? [];
	for (const m of hid) if (id !== "plain") await plugin.setModule(m, true);
	s.plainHid = undefined;
	if (id === "plain") {
		const now = PLAIN_HIDES.filter((m) => plugin.moduleOn(m));
		for (const m of now) await plugin.setModule(m, false);
		s.plainHid = now.length ? now : undefined;
	}
	if (!keep.tiers && tierPresetOf(s.tierNames)) {
		const names = TIER_NAME_PRESETS.find(([p]) => p === w.tiers)?.[2] ?? {};
		s.tierNames = Object.keys(names).length ? structuredClone(names) : undefined;
	}
	// A fresh vault (no dated notes, no calendar of its own) starts on the setting's calendar; real dates are never reinterpreted.
	const auto = s.defaultCalendar.startsWith("preset-");
	const fresh = auto || (s.defaultCalendar === "gregorian" && !s.calendars.length);
	if (fresh && !plugin.index.all().some((e) => e.start)) {
		const p = CALENDAR_PRESETS.find((x) => x.id === w.calendar);
		s.calendars = s.calendars.filter((c) => !c.id.startsWith("preset-"));
		if (p) s.calendars.push({ id: `preset-${p.id}`, name: p.name.split(":")[0].split(",")[0], ...p.make() });
		s.defaultCalendar = p ? `preset-${p.id}` : "gregorian";
		plugin.calendars.load(s.calendars, s.defaultCalendar);
	}
	const look = BUILT_IN_PRESETS.find((p) => p.id === w.mapLook);
	if (look && !keep.look && matchingPreset(s, BUILT_IN_PRESETS)) applyLook(s, look.look);
	await plugin.saveSettings();
	plugin.restyleTerritories?.();
	plugin.refreshMaps();
	plugin.index.requestRebuild();
}

/** The cards that pick a story setting (the vault's Settings page and each world's settings share them). */
export function settingGallery(parent: HTMLElement, current: string, pick: (id: WorldSetting) => void) {
	const gallery = el("div", { cls: "uv-setting-gallery" }, parent);
	const tierNameOf = (id: string, t: number) => {
		const preset = TIER_NAME_PRESETS.find(([p]) => p === builtInWords(id).tiers)?.[2] ?? {};
		return preset[t]?.one ?? DEFAULT_TIER_NAMES[t][0];
	};
	for (const [id, label, forWhom] of WORLD_SETTINGS) {
		const w = builtInWords(id);
		const card = el("button", { cls: "uv-setting-card", attr: { type: "button", "aria-pressed": String(id === current) } }, gallery);
		card.toggleClass("is-on", id === current);
		const head = el("div", { cls: "uv-setting-card-head" }, card);
		icon(el("span", { cls: "uv-setting-card-icon" }, head), w.houseIcon);
		el("strong", { text: label }, head);
		el("p", { cls: "uv-setting-card-for", text: forWhom }, card);
		el("p", { cls: "uv-setting-card-words", text: [w.houses, w.realms, [w.liege, w.vassals].join("/"), tierNameOf(id, 2), tierNameOf(id, 3)].join(" · ") }, card);
		card.addEventListener("click", () => pick(id));
	}
	return gallery;
}

/** Once per vault: when its places look modern or futuristic and no setting was picked, offers the fitting one. */
export function suggestWorldSetting(plugin: UniverseViewPlugin) {
	const s = plugin.settings;
	if (s.worldSetting || s.worldSettingAsked) return;
	const guess = guessSetting(plugin.index.all("place").map((p) => p.category));
	if (!guess) return;
	s.worldSettingAsked = true;
	void plugin.saveSettings();
	const name = WORLD_SETTINGS.find(([id]) => id === guess)?.[1] ?? guess;
	clickNotice(`UniverseView: this looks like a ${name.toLowerCase()} world. Click to use the ${name} setting (its tier names, words and map look). You can change it any time in Settings → World setting.`, 0, () => void chooseWorldSetting(plugin, guess));
}
