/**
 * What a world can decide for itself: its story setting, the names of its land sizes, words of its own,
 * which tabs it shows and its map look. They live on the world note (`setting:`, `size-names:`,
 * `words:`, `tabs-off:`, `map-look:`). Anything a world leaves out is the vault's, so a vault that never
 * set one reads exactly as before. No Obsidian here, so it's testable.
 */
import type { TierName } from "./realms";

/** The tabs a world may do without. Ids are the view types, so `setModule` takes them as they are. */
export const WORLD_TABS = { network: "chronicle-network", lineage: "chronicle-lineage", groups: "chronicle-realms", chart: "chronicle-orgchart", calendar: "chronicle-calendar", today: "chronicle-today", board: "chronicle-dashboard" };
/** Every tab a world decides about; other modules (arms, flags…) stay the vault's. */
export const MANAGED_TABS = Object.values(WORLD_TABS);

/** What a world note says; a field left out (undefined) means "the vault's". */
export interface WorldPrefs {
	setting?: string;
	tierNames?: Record<string, TierName>;
	wordOverrides?: Record<string, string>;
	/** The managed tabs this world hides. */
	tabsOff?: string[];
	/** A map look preset id. */
	mapLook?: string;
}

/** The vault's values, which every world falls back on. */
export interface VaultPrefs {
	setting?: string;
	tierNames?: Record<string, TierName>;
	wordOverrides?: Record<string, string>;
	modulesOff: string[];
}

/** One world's values after falling back on the vault's. */
export interface EffectivePrefs {
	setting?: string;
	tierNames?: Record<string, TierName>;
	wordOverrides?: Record<string, string>;
	modulesOff: string[];
	mapLook?: string;
	/** Changes exactly when something here changes, so a view knows whether to redraw. */
	key: string;
}

const text = (v: unknown): string | undefined => {
	const s = Array.isArray(v) ? v.map(String).join(", ") : typeof v === "string" || typeof v === "number" ? String(v) : "";
	return s.trim() || undefined;
};
const NONE = /^(none|nothing|built-?in|default)$/i;

/** "2 Country/Countries; 3 State" → names by tier ("none" = the built-in names). */
export function parseTierNames(v: unknown): Record<string, TierName> | undefined {
	const s = text(v);
	if (!s) return undefined;
	const out: Record<string, TierName> = {};
	if (NONE.test(s)) return out;
	for (const part of s.split(/[;\n]+/)) {
		const m = part.trim().match(/^([1-6])\s*[:=]?\s*([^/]+?)(?:\s*\/\s*(.+))?$/);
		if (m) out[m[1]] = m[3] ? { one: m[2].trim(), many: m[3].trim() } : { one: m[2].trim() };
	}
	return out;
}

export function formatTierNames(names: Record<string, TierName> | undefined): string {
	const parts = Object.entries(names ?? {}).sort(([a], [b]) => a.localeCompare(b)).filter(([, n]) => n.one?.trim()).map(([t, n]) => `${t} ${n.one.trim()}${n.many?.trim() ? `/${n.many.trim()}` : ""}`);
	return parts.length ? parts.join("; ") : "none";
}

/** "house=Clan; realms=Nations" → words of its own ("none" = the setting's words). */
export function parseWords(v: unknown): Record<string, string> | undefined {
	const s = text(v);
	if (!s) return undefined;
	const out: Record<string, string> = {};
	if (NONE.test(s)) return out;
	for (const part of s.split(/[;\n]+/)) {
		const i = part.indexOf("=");
		const k = part.slice(0, i).trim();
		const w = part.slice(i + 1).trim();
		if (i > 0 && k && w) out[k] = w;
	}
	return out;
}

export function formatWords(words: Record<string, string> | undefined): string {
	const parts = Object.entries(words ?? {}).filter(([, w]) => w?.trim()).map(([k, w]) => `${k}=${w.trim()}`);
	return parts.length ? parts.join("; ") : "none";
}

/** Tabs a world hides, as a list ("none" = every tab on). */
export function parseTabsOff(v: unknown): string[] | undefined {
	const s = text(v);
	if (!s) return undefined;
	if (NONE.test(s)) return [];
	return s.split(/[,;\n]+/).map((t) => t.trim()).filter(Boolean);
}

export const formatTabsOff = (tabs: string[]) => (tabs.length ? tabs.join(", ") : "none");

/** The prefs a world note's properties hold. */
export function readPrefs(fm: Record<string, unknown>): WorldPrefs {
	return {
		setting: text(fm.setting)?.toLowerCase(),
		tierNames: parseTierNames(fm["size-names"] ?? fm.size_names),
		wordOverrides: parseWords(fm.words),
		tabsOff: parseTabsOff(fm["tabs-off"] ?? fm.tabs_off),
		mapLook: text(fm["map-look"] ?? fm.map_look),
	};
}

/** Writes a world's prefs into its note's properties; a field left undefined is removed, so the world uses the vault's. */
export function writePrefs(fm: Record<string, unknown>, p: WorldPrefs) {
	const put = (key: string, value: string | undefined) => {
		if (value === undefined) delete fm[key];
		else fm[key] = value;
	};
	put("setting", p.setting);
	put("size-names", p.tierNames ? formatTierNames(p.tierNames) : undefined);
	put("words", p.wordOverrides ? formatWords(p.wordOverrides) : undefined);
	put("tabs-off", p.tabsOff ? formatTabsOff(p.tabsOff) : undefined);
	put("map-look", p.mapLook);
}

/** A world's values with the vault's under them: each field the world has none for is the vault's. */
export function resolvePrefs(world: WorldPrefs | undefined, vault: VaultPrefs): EffectivePrefs {
	const w = world ?? {};
	const setting = w.setting ?? vault.setting;
	const tierNames = w.tierNames ?? vault.tierNames;
	const wordOverrides = w.wordOverrides ?? vault.wordOverrides;
	// Only the tabs a world decides about change; the vault's other modules stay as they are.
	const modulesOff = w.tabsOff ? vault.modulesOff.filter((m) => !MANAGED_TABS.includes(m)).concat(w.tabsOff) : vault.modulesOff;
	const mapLook = w.mapLook;
	return { setting, tierNames, wordOverrides, modulesOff, mapLook, key: JSON.stringify([setting, tierNames, wordOverrides, modulesOff, mapLook]) };
}

/** Resolved prefs by world, rebuilt only when the notes or the vault's values change. */
export class PrefsCache {
	private version = -1;
	private map = new Map<string, EffectivePrefs>();

	get(version: number, world: string, make: () => EffectivePrefs): EffectivePrefs {
		if (version !== this.version) {
			this.map.clear();
			this.version = version;
		}
		let p = this.map.get(world);
		if (!p) {
			p = make();
			this.map.set(world, p);
		}
		return p;
	}

	clear() {
		this.map.clear();
	}
}
