/**
 * The "New world" wizard: which steps it asks, what the answers mean, and everything it will write. Pure, so it is
 * testable; `ui/worldcreator.ts` shows it and writes it with the code worlds already use (the world note,
 * `chooseWorldSetting`, `setModule`, `createEntityNote`). Nothing new is stored: a world is still its world note.
 */
import { CALENDAR_PRESETS } from "../dates/calendar-text";
import type { FieldName } from "../settings";
import type { EntityType } from "../types";
import { DEFAULT_TIER_NAMES, TIER_NAME_PRESETS, type TierName } from "./realms";
import { WORLD_SETTINGS, builtInWords, guidedPlaceKinds, type WorldSetting } from "./worldsetting";
import { cleanName, type Answers, type Step } from "./wizards";

export const REAL_CALENDAR = "gregorian";
/** The id a calendar preset is saved under in the vault (the same one `chooseWorldSetting` uses). */
export const presetCalendarId = (id: string) => `preset-${id}`;

/** The tabs a world may do without. Ids are the view types, so `setModule` takes them as they are. */
const TABS = { network: "chronicle-network", lineage: "chronicle-lineage", groups: "chronicle-realms", chart: "chronicle-orgchart", calendar: "chronicle-calendar", today: "chronicle-today", board: "chronicle-dashboard" };
/** Plain story keeps these two hidden whatever the preset says. */
export const PLAIN_OFF = [TABS.groups, TABS.chart];
/** Every tab a preset decides about. */
export const MANAGED_TABS = Object.values(TABS);

export interface WorldPreset {
	id: string;
	label: string;
	desc: string;
	/** Tabs switched off. */
	off: string[];
	/** The answers it bundles, which the later steps start from. */
	scale: "setting" | "none";
	look: "setting" | "keep";
	starter: "empty" | "example";
}

export const WORLD_PRESETS: WorldPreset[] = [
	{ id: "people-places", label: "Just people and places", desc: "Family tree, timeline, map and Library. The rest stays hidden until you want it.", off: [TABS.network, TABS.lineage, TABS.groups, TABS.chart, TABS.calendar, TABS.today, TABS.board], scale: "none", look: "keep", starter: "empty" },
	{ id: "family-saga", label: "Family saga", desc: "Adds the calendar, today's date, connections and the board.", off: [TABS.lineage, TABS.groups, TABS.chart], scale: "none", look: "setting", starter: "example" },
	{ id: "full-world", label: "Full world", desc: "Every tab on, with the setting's size names and look.", off: [], scale: "setting", look: "setting", starter: "example" },
];
const DEFAULT_PRESET = "family-saga";
const presetOf = (id: unknown) => WORLD_PRESETS.find((p) => p.id === id) ?? WORLD_PRESETS.find((p) => p.id === DEFAULT_PRESET)!;

/** The theme each setting starts on. A theme of your own is kept when you pick "keep my look". */
export const SETTING_THEMES: Record<WorldSetting, string> = { medieval: "manuscript", modern: "obsidian", futuristic: "cosmos", plain: "journal" };

export interface WorldEnv {
	/** The vault's setting now. */
	setting: WorldSetting;
	/** No worlds and no typed notes yet: only then are the vault-wide steps (setting, size names, tabs, look) asked, so no other world changes. */
	vaultWide: boolean;
	/** The vault has size names of its own; they are kept. */
	ownTierNames: boolean;
	/** Whether a date can be read in the calendar answer ("real", "preset:<id>"). */
	isDate: (text: string, calendar: string) => boolean;
	/** Whether the folder already holds a world note. */
	hasWorld: (folder: string) => boolean;
	field: (f: FieldName) => string;
	/** The type's folder inside the world's folder. */
	folderOf: (world: string, t: EntityType) => string;
}

export interface StarterNote {
	name: string;
	type: EntityType;
	folder: string;
	fm: Record<string, unknown>;
}

export interface WorldPlan {
	name: string;
	folder: string;
	/** Where the world note goes. */
	worldNote: string;
	calendar: { kind: "real" | "preset" | "custom"; id: string };
	today: string;
	vaultWide: boolean;
	setting: WorldSetting;
	scale: "setting" | "none" | "keep";
	tabsOff: string[];
	tabsOn: string[];
	look: boolean;
	theme?: string;
	starter: StarterNote[];
	lines: string[];
}

/** The setting's own calendar preset id, or undefined when it keeps the real-world one. */
export const settingCalendar = (s: WorldSetting) => CALENDAR_PRESETS.find((p) => p.id === builtInWords(s).calendar)?.id;
const calendarAnswerFor = (s: WorldSetting) => { const p = settingCalendar(s); return p ? `preset:${p}` : "real"; };

/** The folder the answers name: the folder step, else the name; each part cleaned of characters a folder can't hold. */
export function worldFolder(a: Answers): string {
	const raw = typeof a.folder === "string" && a.folder.trim() ? a.folder : typeof a.name === "string" ? a.name : "";
	return raw.split("/").map((p) => cleanName(p)).filter(Boolean).join("/");
}
const str = (a: Answers, k: string) => {
	const v = a[k];
	return typeof v === "string" ? v.trim() : "";
};

/** What the size names of a setting are called, for the card and the summary. */
export function sizeNamesLine(s: string): string {
	const preset = TIER_NAME_PRESETS.find(([p]) => p === builtInWords(s).tiers)?.[2] ?? {};
	return [2, 3, 4].map((t) => preset[t]?.one ?? DEFAULT_TIER_NAMES[t][0]).join(", ");
}

/** The size names to write: the setting's own, or the neutral ones ("Top level…") when you start with none. */
export function tierNamesFor(scale: "setting" | "none", s: WorldSetting): Record<string, TierName> | undefined {
	const id = scale === "setting" ? builtInWords(s).tiers : "neutral";
	const names = TIER_NAME_PRESETS.find(([p]) => p === id)?.[2] ?? {};
	return Object.keys(names).length ? structuredClone(names) : undefined;
}

/** The first answers: the default preset's bundle and the vault's setting. */
export function startWorldAnswers(env: WorldEnv): Answers {
	const p = presetOf(DEFAULT_PRESET);
	return { name: "", folder: "", preset: p.id, setting: env.setting, calendar: calendarAnswerFor(env.setting), today: "", scale: p.scale, look: p.look, starter: env.vaultWide ? p.starter : "empty" };
}

/** Called after an answer: a preset sets the answers it bundles, a new setting sets its own calendar. */
export function afterAnswer(stepId: string, a: Answers, env: WorldEnv) {
	if (stepId === "preset") {
		const p = presetOf(a.preset);
		a.scale = p.scale;
		a.look = p.look;
		a.starter = p.starter;
	}
	if (stepId === "setting" && typeof a.setting === "string") a.calendar = calendarAnswerFor(a.setting as WorldSetting);
	void env;
}

export function worldSteps(env: WorldEnv, a: Answers): Step[] {
	const setting = (str(a, "setting") || env.setting) as WorldSetting;
	const words = builtInWords(setting);
	const sp = settingCalendar(setting);
	const spName = CALENDAR_PRESETS.find((p) => p.id === sp)?.name.split(":")[0].split(",")[0];
	const calendars: [string, string][] = [
		...(sp ? [[`preset:${sp}`, `${spName} (this setting's)`] as [string, string]] : []),
		["real", "Real-world calendar"],
		...CALENDAR_PRESETS.filter((p) => p.id !== sp && (p.id === "twelve-thirty" || p.id === "after-founding")).map((p): [string, string] => [`preset:${p.id}`, p.name.split(":")[0].split(",")[0]]),
		["custom", "My own (opens the editor)"],
	];
	const steps: Step[] = [
		{ id: "name", title: "Name", ask: "What is the world called?", type: "text", optional: false },
		{ id: "folder", title: "Folder", ask: "Which folder holds it? Leave it empty to use the name.", type: "text", optional: true },
	];
	if (env.vaultWide) {
		steps.push({
			id: "preset", title: "Modules", ask: "How much of UniverseView do you want on?", type: "choice", optional: false,
			options: WORLD_PRESETS.map((p) => [p.id, p.label]),
			cards: WORLD_PRESETS.map((p) => ({ value: p.id, label: p.label, text: p.desc, icon: "layout-grid" })),
		});
		steps.push({
			id: "setting", title: "Setting", ask: "What kind of story is it?", type: "choice", optional: false,
			options: WORLD_SETTINGS.map(([v, l]) => [v, l]),
			cards: WORLD_SETTINGS.map(([v, l, who]) => {
				const w = builtInWords(v);
				return { value: v, label: l, text: who, sub: [w.houses, w.realms, [w.liege, w.vassals].join("/"), sizeNamesLine(v)].join(" · "), icon: w.houseIcon };
			}),
		});
	}
	steps.push({ id: "calendar", title: "Calendar", ask: "Which calendar does it use?", type: "choice", optional: false, options: calendars });
	steps.push({ id: "today", title: "Start date", ask: "What is today's date in the story? Leave it empty if you don't know.", type: "date", optional: true });
	if (env.vaultWide) {
		steps.push({ id: "scale", title: "Size names", ask: `Name the sizes of land (${sizeNamesLine(setting)}) or start with none?`, type: "choice", optional: false, options: [["setting", `This setting's names (${words.tiers})`], ["none", "None yet (Top level, Second level…)"]] });
		steps.push({ id: "look", title: "Look", ask: "Use the setting's map look and theme?", type: "choice", optional: false, options: [["setting", "Yes, use the setting's"], ["keep", "No, keep my look"]] });
	}
	steps.push({ id: "starter", title: "Starter", ask: "Start with a few example notes, or empty?", type: "choice", optional: false, options: [["empty", "Empty"], ["example", "A tiny example family"]] });
	steps.push({ id: "summary", title: "Summary", ask: "Here is everything it will write. Create it, or go back to change an answer.", type: "note", optional: false });
	return steps;
}

export function worldProblem(step: Step, a: Answers, env: WorldEnv): string | undefined {
	if (step.id === "name") return cleanName(str(a, "name")) ? undefined : "Give the world a name first.";
	if (step.id === "folder") {
		const f = worldFolder(a);
		if (!f) return "Give the world a name first.";
		return env.hasWorld(f) ? "That folder already holds a world." : undefined;
	}
	if (step.type === "date") {
		const v = str(a, step.id);
		return v && !env.isDate(v, str(a, "calendar")) ? "Couldn't read that date in this calendar." : undefined;
	}
	if (step.type === "choice" && !str(a, step.id)) return "Pick one.";
	return undefined;
}

/** A tiny example, in the setting's words: one family, one place, one event. Neutral names, never anyone's world. */
export function starterNotes(setting: WorldSetting, calendarKind: "real" | "preset" | "custom", world: string, env: WorldEnv): StarterNote[] {
	const f = env.field;
	const w = builtInWords(setting);
	// Plain years read in any calendar; the real one gets years that look real.
	const y = calendarKind === "real" ? { ada: "1962", ben: "1960", cara: "1991", ev: "1992" } : { ada: "100", ben: "98", cara: "125", ev: "126" };
	const house = w.house === "House" ? "House Whitmore" : `Whitmore ${w.house}`;
	const place = "Brightwater";
	const at = (t: EntityType) => env.folderOf(world, t);
	const link = (n: string) => `[[${n}]]`;
	const kind = guidedPlaceKinds(setting)[0];
	return [
		{ name: "Ada Whitmore", type: "person", folder: at("person"), fm: { [f("born")]: y.ada, [f("cultures")]: [link(house)] } },
		{ name: "Ben Whitmore", type: "person", folder: at("person"), fm: { [f("born")]: y.ben, [f("cultures")]: [link(house)] } },
		{ name: "Cara Whitmore", type: "person", folder: at("person"), fm: { [f("born")]: y.cara, [f("parents")]: [link("Ben Whitmore"), link("Ada Whitmore")], [f("cultures")]: [link(house)] } },
		{ name: house, type: "culture", folder: at("culture"), fm: { __kind: "house", [f("founded")]: y.ben } },
		{ name: place, type: "place", folder: at("place"), fm: { __kind: kind } },
		{ name: "The Whitmores settle in Brightwater", type: "event", folder: at("event"), fm: { __kind: "founding", [f("date")]: y.ev, [f("participants")]: [link("Ada Whitmore"), link("Ben Whitmore")], [f("places")]: [link(place)] } },
	];
}

const calendarName = (c: WorldPlan["calendar"]) => (c.kind === "real" ? "real-world calendar" : c.kind === "custom" ? "your own (the editor opens next)" : CALENDAR_PRESETS.find((p) => p.id === c.id)?.name.split(":")[0].split(",")[0] ?? c.id);

/** Everything the answers write: the world note, the vault-wide choices, the tabs, the starter notes. */
export function planWorld(a: Answers, env: WorldEnv): WorldPlan {
	const name = cleanName(str(a, "name"));
	const folder = worldFolder(a);
	const cal = str(a, "calendar");
	const calendar: WorldPlan["calendar"] = cal === "custom" ? { kind: "custom", id: "" } : cal.startsWith("preset:") ? { kind: "preset", id: cal.slice(7) } : { kind: "real", id: REAL_CALENDAR };
	const setting = (env.vaultWide ? (str(a, "setting") || env.setting) : env.setting) as WorldSetting;
	const preset = presetOf(a.preset);
	const off = env.vaultWide ? preset.off.concat(setting === "plain" ? PLAIN_OFF : []).filter((t, i, all) => all.indexOf(t) === i) : [];
	const on = env.vaultWide ? MANAGED_TABS.filter((t) => !off.includes(t) && !(setting === "plain" && PLAIN_OFF.includes(t))) : [];
	const scale: WorldPlan["scale"] = !env.vaultWide || env.ownTierNames ? "keep" : str(a, "scale") === "none" ? "none" : "setting";
	const look = env.vaultWide && str(a, "look") !== "keep";
	const starter = str(a, "starter") === "example" ? starterNotes(setting, calendar.kind, folder, env) : [];
	const dir = folder.split("/").pop() ?? folder;
	const worldNote = `${folder}/${dir} world.md`;
	const today = str(a, "today");
	const lines = [`calendar: ${calendarName(calendar)}`];
	if (today) lines.push(`today: ${today}`);
	if (env.vaultWide) {
		lines.push(`+ setting for the vault: ${WORLD_SETTINGS.find(([v]) => v === setting)?.[1] ?? setting}`);
		lines.push(scale === "keep" ? "+ size names: kept as they are" : `+ size names: ${scale === "setting" ? sizeNamesLine(setting) : "none yet (Top level, Second level…)"}`);
		lines.push(`+ tabs off: ${off.length ? off.length : "none"}`);
		lines.push(look ? `+ look: the setting's map look and theme (${SETTING_THEMES[setting]})` : "+ look: kept as it is");
	} else lines.push("+ vault-wide choices (setting, size names, tabs, look): kept as they are, so other worlds don't change");
	for (const n of starter) lines.push(`+ new note: ${n.folder ? `${n.folder}/` : ""}${n.name}.md`);
	if (!starter.length) lines.push("+ no starter notes");
	return { name, folder, worldNote, calendar, today, vaultWide: env.vaultWide, setting, scale, tabsOff: off, tabsOn: on, look, theme: look ? SETTING_THEMES[setting] : undefined, starter, lines };
}

/** The live preview: the world note, then what else gets written. */
export function previewWorld(a: Answers, env: WorldEnv): { file: string; lines: string[] } {
	const p = planWorld(a, env);
	return { file: p.folder ? p.worldNote : "", lines: p.folder ? p.lines : [] };
}
