import { isA } from "./windows";
import type UniverseViewPlugin from "../main";
import { formatDate, formatDay, parseDate } from "../dates/parser";
import { guidedEventKinds, guidedPlaceKinds, settingWords } from "../index/worldsetting";
import { build, hasRealms, preview, problem, startAnswers, stepsFor, type Answers, type WizardEnv, type WizardId } from "../index/wizards";
import { GROUP_KINDS } from "../render/houses";
import { TYPE_ICONS, el, icon } from "../render/common";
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
	const setting = plugin.settingFor(scope);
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
		capitalWord: settingWords(setting).capital.toLowerCase(),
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
	// Plain buttons in a popover under the button that was pressed: it works the same by mouse, touch and keyboard.
	const target = evt.currentTarget as HTMLElement | null;
	const anchor = isA(target, HTMLElement) ? target : undefined;
	const doc = anchor?.doc ?? activeDocument;
	doc.querySelector(".uv-guided-pop")?.remove();
	const pop = el("div", { cls: "uv-guided-pop universeview-scope", attr: { role: "group", "aria-label": "Guided windows" } }, doc.body);
	const items: [string, string, string, () => void][] = wizardList().map(([id, name, ic]) => [id, name, ic, () => openWizard(plugin, id, scope)]);
	items.push(["world", "New world (guided)", "globe", () => openWorldWizard(plugin)]);
	const buttons = items.map(([, name, ic, run]) => {
		const b = el("button", { cls: "uv-guided-pop-item" }, pop);
		icon(el("span", {}, b), ic);
		el("span", { text: `${name}…` }, b);
		b.addEventListener("click", () => {
			close();
			run();
		});
		return b;
	});
	const r = anchor?.isConnected ? anchor.getBoundingClientRect() : undefined;
	const win = doc.defaultView ?? window;
	pop.style.setProperty("--uv-pop-x", `${Math.max(8, Math.min(r?.left ?? evt.clientX, win.innerWidth - 260))}px`);
	pop.style.setProperty("--uv-pop-y", `${Math.min((r?.bottom ?? evt.clientY) + 4, win.innerHeight - 8 - buttons.length * 44)}px`);
	const away = (e: Event) => {
		if (!pop.contains(e.target as Node)) close();
	};
	const key = (e: KeyboardEvent) => {
		if (e.key === "Escape") {
			e.preventDefault();
			close();
			anchor?.focus();
		} else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
			e.preventDefault();
			const at = buttons.indexOf(doc.activeElement as HTMLButtonElement);
			buttons[(at + (e.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length].focus();
		}
	};
	function close() {
		doc.removeEventListener("pointerdown", away, true);
		doc.removeEventListener("keydown", key, true);
		pop.remove();
	}
	// Added after this click has finished, so the same click doesn't close it again.
	win.setTimeout(() => {
		if (!pop.isConnected) return;
		doc.addEventListener("pointerdown", away, true);
		doc.addEventListener("keydown", key, true);
		buttons[0]?.focus();
	}, 0);
}
