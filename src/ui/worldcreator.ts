import { Notice, TFile } from "obsidian";
import type UniverseViewPlugin from "../main";
import { applyAppearance } from "../appearance";
import { CustomCalendar, GREGORIAN_ID } from "../dates/calendars";
import { CALENDAR_PRESETS } from "../dates/calendar-text";
import { formatDate, parseDate } from "../dates/parser";
import type { CalendarDef, EntityType } from "../types";
import type { Answers } from "../index/wizards";
import { tierPresetOf } from "../index/realms";
import { afterAnswer, planWorld, presetCalendarId, previewWorld, startWorldAnswers, tierNamesFor, worldProblem, worldSteps, type WorldEnv, type WorldPlan } from "../index/worldwizard";
import { CalendarEditorModal } from "./CalendarEditor";
import type { ThemeId } from "../settings";
import { Wizard } from "./Wizard";
import { chooseWorldSetting } from "./worldsettingui";

/** A calendar answer ("real", "preset:<id>") as a calendar object; undefined for "custom" (not made yet). */
function calendarOf(plugin: UniverseViewPlugin, answer: string): CustomCalendar | ReturnType<UniverseViewPlugin["calendars"]["get"]> | undefined {
	if (answer === "custom") return undefined;
	if (answer.startsWith("preset:")) {
		const p = CALENDAR_PRESETS.find((x) => x.id === answer.slice(7));
		if (p) return new CustomCalendar({ id: presetCalendarId(p.id), name: p.name, ...p.make() });
	}
	return plugin.calendars.get(GREGORIAN_ID);
}

function envFor(plugin: UniverseViewPlugin): WorldEnv {
	const idx = plugin.index;
	const s = plugin.settings;
	const typed = idx.all().length > 0;
	return {
		setting: s.worldSetting ?? "medieval",
		vaultWide: idx.worlds.size === 0 && !typed,
		ownTierNames: !!s.tierNames && !tierPresetOf(s.tierNames),
		isDate: (text, answer) => {
			const cal = calendarOf(plugin, answer);
			return !cal || !!parseDate(text, cal);
		},
		hasWorld: (folder) => idx.worlds.has(folder),
		field: (f) => plugin.fieldName(f),
		folderOf: (world, t: EntityType) => [world, s.newNoteFolders[t] ?? ""].filter(Boolean).join("/"),
	};
}

async function ensureFolder(plugin: UniverseViewPlugin, path: string) {
	let at = "";
	for (const part of path.split("/").filter(Boolean)) {
		at = at ? `${at}/${part}` : part;
		if (!plugin.app.vault.getAbstractFileByPath(at)) await plugin.app.vault.createFolder(at);
	}
}

/** Writes the plan with the code worlds already use: the world note, `chooseWorldSetting`, `setModule`, `createEntityNote`. */
async function writeWorld(plugin: UniverseViewPlugin, plan: WorldPlan) {
	const s = plugin.settings;
	if (plan.vaultWide) {
		await chooseWorldSetting(plugin, plan.setting, { look: !plan.look, tiers: true });
		if (plan.scale !== "keep") s.tierNames = tierNamesFor(plan.scale, plan.setting);
		for (const t of plan.tabsOff) if (plugin.moduleOn(t)) await plugin.setModule(t, false);
		for (const t of plan.tabsOn) if (!plugin.moduleOn(t)) await plugin.setModule(t, true);
		if (plan.theme) {
			s.theme = plan.theme as ThemeId;
			applyAppearance(s);
		}
	}
	// A calendar preset is saved like `chooseWorldSetting` saves one, so the world note can name it.
	let calendarId = GREGORIAN_ID;
	if (plan.calendar.kind === "preset") {
		const p = CALENDAR_PRESETS.find((x) => x.id === plan.calendar.id);
		calendarId = presetCalendarId(plan.calendar.id);
		if (p && !s.calendars.some((c) => c.id === calendarId)) s.calendars.push({ id: calendarId, name: p.name.split(":")[0].split(",")[0], ...p.make() });
	}
	await plugin.saveSettings();
	await ensureFolder(plugin, plan.folder);
	const file = await plugin.ensureWorldNote(plan.folder);
	const setCalendar = async (f: TFile, id: string) => {
		await plugin.editFrontmatter(f, (fm) => {
			fm.type = fm.type ?? "world";
			fm.calendar = id;
			const cal = plugin.calendars.get(id);
			const day = plan.today ? parseDate(plan.today, cal) : null;
			if (day) fm.today = formatDate(day, cal);
			else delete fm.today;
		}, `New world ${plan.name}`);
	};
	if (plan.calendar.kind !== "custom") await setCalendar(file, calendarId);
	for (const n of plan.starter) await plugin.createEntityNote(n.name, n.folder, n.fm, n.type, false);
	plugin.index.trigger("changed");
	await plugin.app.workspace.getLeaf(false).openFile(file);
	new Notice(`Made the world ${plan.name}${plan.starter.length ? ` with ${plan.starter.length} starter notes` : ""}.`);
	if (plan.calendar.kind === "custom") {
		// The editor opens on a plain calendar to change; saving it sets the world's calendar.
		const base = CALENDAR_PRESETS[0];
		const def: CalendarDef = { id: `${plan.folder.split("/").pop()!.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-calendar`, name: `${plan.name} calendar`, ...base.make() };
		new CalendarEditorModal(plugin, def, (next) => void (async () => {
			s.calendars = [...s.calendars.filter((c) => c.id !== next.id), next];
			await plugin.saveSettings();
			await setCalendar(file, next.id);
			plugin.index.trigger("changed");
		})()).open();
	}
}

/** Opens the New world wizard. */
export function openWorldWizard(plugin: UniverseViewPlugin) {
	const env = envFor(plugin);
	new Wizard(plugin, {
		title: "New world",
		icon: "globe",
		initial: startWorldAnswers(env),
		steps: (a) => worldSteps(env, a),
		problem: (step, a) => worldProblem(step, a, env),
		preview: (a) => previewWorld(a, env),
		dateText: (v, a) => {
			const cal = calendarOf(plugin, String(a.calendar ?? ""));
			if (!cal) return "read in your own calendar";
			const d = parseDate(v, cal);
			return d ? formatDate(d, cal) : undefined;
		},
		onAnswer: (id, a: Answers) => afterAnswer(id, a, env),
		createLabel: "Create the world",
		failure: "Couldn't create the world",
		finish: (a) => writeWorld(plugin, planWorld(a, env)),
	}).open();
}
