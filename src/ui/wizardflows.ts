import { Menu } from "obsidian";
import type UniverseViewPlugin from "../main";
import { formatDate, formatDay, parseDate } from "../dates/parser";
import { guidedEventKinds, guidedPlaceKinds } from "../index/worldsetting";
import { build, hasRealms, preview, problem, startAnswers, stepsFor, type Answers, type WizardEnv, type WizardId } from "../index/wizards";
import { GROUP_KINDS } from "../render/houses";
import { TYPE_ICONS } from "../render/common";
import type { EntityType } from "../types";
import { Wizard, type WizardDef } from "./Wizard";
import { openWorldWizard } from "./worldcreator";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, " ");

/** The guided windows, as the commands, the New note window and Home list them. */
export function wizardList(): [WizardId, string, string][] {
	return [
		["person", "New person (guided)", TYPE_ICONS.person],
		["event", "New event (guided)", TYPE_ICONS.event],
		["place", "New place (guided)", TYPE_ICONS.place],
		["group", "New group (guided)", TYPE_ICONS.culture],
	];
}

function envFor(plugin: UniverseViewPlugin, scope?: string): WizardEnv {
	const setting = plugin.settings.worldSetting;
	const folderOf = (t: EntityType) => {
		const base = plugin.settings.newNoteFolders[t] ?? "";
		return scope ? [scope, base].filter(Boolean).join("/") : base;
	};
	const cal = () => plugin.calendars.get(plugin.index.calendarFor(folderOf("event").replace(/\/$/, "")));
	// The story clock, else the date its world note gives as today (never the real today).
	const worldToday = plugin.index.worldFor(folderOf("event"))?.today;
	const day = plugin.clock.get() ?? (worldToday ? parseDate(worldToday, cal())?.start : undefined);
	const kinds = ["realm", "house", "culture", "faith", "organisation", "language"] as const;
	return {
		setting,
		field: (f) => plugin.fieldName(f),
		isDate: (s) => !!parseDate(s, cal()),
		clock: day === undefined ? undefined : formatDay(day, cal()),
		typeOf: (n) => plugin.index.findByName(n)?.type,
		folderOf,
		eventKinds: guidedEventKinds(setting).map((k) => [k, cap(k)]),
		placeKinds: guidedPlaceKinds(setting).map((k) => [k, cap(k)]),
		groupKinds: kinds.filter((k) => k !== "realm" || hasRealms(setting)).map((k) => [k, GROUP_KINDS[k].label]),
	};
}

/** Opens one guided window. `scope` is the world's folder when it is opened from a view of one world. */
export function openWizard(plugin: UniverseViewPlugin, id: WizardId, scope?: string, prefill: Answers = {}) {
	// From the palette: the world of the note you are in, so its calendar, clock and folders apply.
	const active = plugin.app.workspace.getActiveFile();
	scope = scope ?? (active ? plugin.index.worldFor(active.path)?.folder || undefined : undefined);
	const env = envFor(plugin, scope);
	const titles: Record<WizardId, string> = { person: "New person", event: "New event", place: "New place", group: "New group" };
	const def: WizardDef = {
		title: titles[id],
		icon: id === "group" ? TYPE_ICONS.culture : TYPE_ICONS[id],
		initial: startAnswers(id, env, prefill),
		steps: (a) => stepsFor(id, env, a),
		problem: (s, a) => problem(s, a, env),
		preview: (a) => preview(id, a, env),
		dateText: (v) => {
			const cal = plugin.calendars.get(plugin.index.calendarFor(env.folderOf("event").replace(/\/$/, "")));
			const d = parseDate(v, cal);
			return d ? formatDate(d, cal) : undefined;
		},
		// The same writer as the New note window: `createEntityNote`.
		finish: async (a) => {
			const b = build(id, a, env);
			for (const m of b.make) await plugin.createEntityNote(m.name, env.folderOf(m.type), {}, m.type, false);
			const file = await plugin.createEntityNote(b.name, b.folder, b.fm, b.type);
			if (b.pin) window.setTimeout(() => void plugin.placeOnMap(file.path), 400);
		},
	};
	new Wizard(plugin, def).open();
}

/** A menu of the four guided windows (for the New note window and Home). */
export function wizardMenu(plugin: UniverseViewPlugin, evt: MouseEvent, scope?: string) {
	const menu = new Menu();
	for (const [id, name, ic] of wizardList()) menu.addItem((i) => i.setTitle(`${name}…`).setIcon(ic).onClick(() => openWizard(plugin, id, scope)));
	menu.addSeparator();
	menu.addItem((i) => i.setTitle("New world (guided)…").setIcon("globe").onClick(() => openWorldWizard(plugin)));
	menu.showAtMouseEvent(evt);
}
