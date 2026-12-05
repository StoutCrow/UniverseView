// Translation layer: `t("key")` returns the text in the chosen language, or English when a key has no
// translation. Pure (no Obsidian imports), so the node tests can run it.
import { en, type TextKey } from "./en";
import { fr } from "./fr";
import { es } from "./es";
import { de } from "./de";
import { realmsWord } from "../index/worldsetting";

export type Pack = Partial<Record<TextKey, string>>;

/** Languages with a translation, by the first part of a locale ("fr", "fr-ca" → fr). */
export const PACKS: Record<string, Pack> = { fr, es, de };

/** What the language setting offers: "" follows Obsidian. Each name is in its own language. */
export const LANGUAGES: [string, string][] = [["", ""], ["en", "English"], ["es", "Español"], ["fr", "Français"], ["de", "Deutsch"]];

let pack: Pack = {};
let current = "en";

const base = (locale: string | undefined) => (locale ?? "").toLowerCase().split(/[-_]/)[0];

/** Picks the translation for a locale such as "fr" or "fr-CA"; anything without one stays English. */
export function setLocale(locale: string | undefined) {
	current = base(locale) || "en";
	pack = PACKS[current] ?? {};
}

/** The language in use: the user's choice if they made one, else Obsidian's own, else English. */
export function chooseLanguage(preferred: string | undefined, obsidian: string | undefined) {
	setLocale(preferred || obsidian);
}

export const currentLanguage = () => current;

/** The text for a key, with {names} filled in from `vars`. */
export function t(key: TextKey, vars?: Record<string, string | number>): string {
	const text = pack[key] ?? en[key];
	return vars ? text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole)) : text;
}

/** The text for a key built at run time (a module's id), or `fallback` when English has no such key. */
export function tIf(key: string, fallback: string, vars?: Record<string, string | number>): string {
	return key in en ? t(key as TextKey, vars) : fallback;
}

/** A dashboard tab's or module's name, or its description, in the chosen language. */
export function hubText(id: string, fallback: string, part: "" | ".desc" = ""): string {
	// The Realms tab goes by the setting's word for realms (Companies, Groups, Kingdoms).
	const realms = id === "chronicle-realms" ? realmsWord() : undefined;
	if (realms) return part ? `${realms} and groups, tier by tier.` : realms;
	return tIf(`hub.${id.replace(/^chronicle-/, "")}${part}`, fallback);
}

/** Every text a row with this English text can have, so code that finds rows by their name still finds them. */
export function allForms(english: string): string[] {
	const out = new Set([english]);
	for (const [key, text] of Object.entries(en)) {
		if (text !== english) continue;
		for (const p of Object.values(PACKS)) if (p[key as TextKey]) out.add(p[key as TextKey]!);
	}
	return [...out];
}

/** Problems in a translation: keys English doesn't have, and {names} that don't match the English. */
export function checkPack(translation: Pack): string[] {
	const problems: string[] = [];
	const names = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");
	for (const [key, text] of Object.entries(translation)) {
		if (!(key in en)) problems.push(`${key}: no such key`);
		else if (text !== undefined && names(text) !== names(en[key as TextKey])) problems.push(`${key}: {names} differ from English`);
	}
	return problems;
}

/**
 * Key prefixes a language has not translated yet. The coverage test accepts a missing key only under one of
 * these, so a new key in an area that is already done must be translated (or listed here on purpose).
 */
export const NOT_YET: Record<string, string[]> = {
	fr: ["settings.name.", "settings.desc.", "settings.ph.", "settings.btn.", "settings.tip.", "action."],
	es: ["settings.name.", "settings.desc.", "settings.ph.", "settings.btn.", "settings.tip.", "action."],
	de: ["settings.name.", "settings.desc.", "settings.ph.", "settings.btn.", "settings.tip.", "action."],
};

/** Keys English has that a pack lacks, split into the ones allowed by NOT_YET and the ones that are a mistake. */
export function coverage(lang: string): { total: number; done: number; allowed: string[]; missing: string[] } {
	const p = PACKS[lang] ?? {};
	const keys = Object.keys(en);
	const allowed: string[] = [];
	const missing: string[] = [];
	for (const k of keys) {
		if (p[k as TextKey] !== undefined) continue;
		(NOT_YET[lang] ?? []).some((pre) => k.startsWith(pre)) ? allowed.push(k) : missing.push(k);
	}
	return { total: keys.length, done: keys.length - allowed.length - missing.length, allowed, missing };
}
