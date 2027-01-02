import { motionMs } from "../appearance";
import { Notice } from "obsidian";
import { dayDate, formatDate, parseDate } from "../dates/parser";
import type UniverseViewPlugin from "../main";
import { el, icon, uvMenu } from "../render/common";
import { TextPrompt } from "./TextPrompt";
import { forgetMoment, momentOn, saveMoment, type Moment } from "../index/moments";
import { agesAt } from "../index/ages";
import { stepBy, type TimeUnit } from "../dates/calendars";

/** How far a step, a play beat and a wheel notch move the clock: one choice for every view. */
export const STEP_UNITS: [TimeUnit, string][] = [["day", "Day"], ["week", "Week"], ["month", "Month"], ["year", "Year"], ["decade", "Decade"]];
let stepUnit: TimeUnit = "year";
export const clockStep = {
	get: (): TimeUnit => stepUnit,
	set: (u: TimeUnit) => {
		stepUnit = u;
	},
	name: (): string => STEP_UNITS.find(([u]) => u === stepUnit)?.[1] ?? "Year",
};

/** The story clock's date as text: "No date" when none is set (the same words on every clock). */
export function clockText(plugin: UniverseViewPlugin, day: number | undefined): string {
	return day === undefined ? "No date" : formatDate(dayDate(day), plugin.calendars.get());
}

/** The days events start on, oldest first (for stepping from event to event). */
function eventDays(plugin: UniverseViewPlugin): number[] {
	return [...new Set(plugin.index.all("event").flatMap((e) => (e.start ? [e.start.start] : [])))].sort((a, b) => a - b);
}

/** The timelapse: one timer for the whole plugin, so the clock never runs twice. */
let lapse: number | undefined;
export const lapsing = () => lapse !== undefined;
export function stopLapse() {
	if (lapse !== undefined) window.clearInterval(lapse);
	lapse = undefined;
}
/** Steps the clock by the chosen step (or to the next event) until stopped, or until nothing is left ahead. A time bar's own play stops this first, so only one timer runs. */
export function startLapse(plugin: UniverseViewPlugin, by: "step" | "event") {
	stopLapse();
	let steps = 0;
	lapse = window.setInterval(() => {
		const now = plugin.clock.get();
		const next = by === "event" ? eventDays(plugin).find((d) => d > (now ?? -Infinity)) : stepBy(now ?? 0, stepUnit, plugin.calendars.get());
		const last = eventDays(plugin).slice(-1)[0];
		if (next === undefined || ++steps > 2000 || (by === "step" && last !== undefined && (now ?? 0) > last + 365.25 * 5)) return stopLapse();
		plugin.clock.set(next);
	}, by === "event" ? 1400 : 700);
}

/** A date that has just changed rolls into place, like a dial. */
export function roll(plugin: UniverseViewPlugin, node: HTMLElement) {
	const ms = motionMs(plugin.settings, 220);
	if (ms) node.animate([{ translate: "0 60%", opacity: 0 }, { translate: "0 0", opacity: 1 }], { duration: ms, easing: "ease-out" });
}

/** One chip for the story clock in a view's toolbar: shows the date, and a menu to step, jump or go back to now. */
export function clockChip(parent: HTMLElement, plugin: UniverseViewPlugin): HTMLElement {
	const chip = el("button", { cls: "universeview-chip uv-clock-chip", attr: { "aria-haspopup": "menu", title: "The story clock: the date every view shows (map, Library, inspector…)", "aria-label": "Story clock" } }, parent);
	icon(el("span", { cls: "universeview-chip-icon" }, chip), "clock");
	const label = el("span", {}, chip);
	const tip = "The story clock: the date every view shows (map, Library, inspector…)";
	const paint = (day: number | undefined) => {
		const was = label.textContent;
		label.setText(clockText(plugin, day));
		if (was && was !== label.textContent) roll(plugin, label);
		chip.toggleClass("is-set", day !== undefined);
		// The ages that date falls in, the world's and each society's, under the tip.
		const ages = day === undefined ? [] : agesAt(day, plugin.agesInPlay());
		chip.setAttribute("title", ages.length ? `${tip}\n${ages.map((a) => `${a.name}${a.societies.length ? ` (${a.societies.map((k) => plugin.index.get(k)?.name ?? k).join(", ")})` : ""}`).join("\n")}` : tip);
	};
	paint(plugin.clock.get());
	const off = plugin.clock.on((day) => (chip.isConnected ? paint(day) : off()));
	chip.addEventListener("click", (evt) => showClockMenu(plugin, evt));
	return chip;
}

/** The one clock menu: every view's date control opens it (the chip, a time bar's date, the map's plate). */
export function showClockMenu(plugin: UniverseViewPlugin, evt: MouseEvent) {
	{
		const now = plugin.clock.get();
		const menu = uvMenu();
		const go = (title: string, ic: string, to: () => number | undefined) => menu.addItem((i) => i.setTitle(title).setIcon(ic).onClick(() => plugin.clock.set(to())));
		// With no date set, stepping forward and playing start from the first event.
		const days = eventDays(plugin), at = now ?? Infinity, after = now ?? -Infinity;
		const fromStart = () => {
			if (now === undefined && days.length) plugin.clock.set(days[0]);
		};
		// An example in the world's own calendar: the date in view, else the last event's.
		const example = now ?? days[days.length - 1];
		go("Clear the date", "rotate-ccw", () => undefined);
		menu.addSeparator();
		menu.addItem((i) => i.setTitle("Set a date…").setIcon("calendar").onClick(() => new TextPrompt(plugin, "Show the world on this date", now === undefined ? "" : clockText(plugin, now), (v) => {
			const d = parseDate(v, plugin.calendars.get());
			if (d) plugin.clock.set(d.start);
			else new Notice("Couldn't read that date.");
		}, example === undefined ? "A year, or a full date" : `A year, or a date such as ${clockText(plugin, example)}`, "Show").open()));
		menu.addItem((i) => i.setTitle("Previous event").setIcon("skip-back").setDisabled(!days.some((d) => d < at)).onClick(() => plugin.clock.set([...days].reverse().find((d) => d < at))));
		menu.addItem((i) => i.setTitle("Next event").setIcon("skip-forward").setDisabled(!days.some((d) => d > after)).onClick(() => plugin.clock.set(days.find((d) => d > after))));
		menu.addItem((i) => i.setTitle(lapsing() ? "Pause the timelapse" : `Play a ${clockStep.get()} at a time`).setIcon(lapsing() ? "pause" : "play").setDisabled(!days.length && !lapsing()).onClick(() => {
			if (lapsing()) return stopLapse();
			fromStart();
			startLapse(plugin, "step");
		}));
		menu.addItem((i) => i.setTitle("Play event to event").setIcon("fast-forward").setDisabled(!days.length).onClick(() => {
			fromStart();
			startLapse(plugin, "event");
		}));
		menu.addItem((i) => i.setTitle("What changed between two dates…").setIcon("git-compare").onClick(() => plugin.runAction("date-diff")));
		// A step either way needs a date to count from.
		const unit = clockStep.get();
		if (now !== undefined) {
			menu.addItem((i) => i.setTitle(`Back a ${unit}`).setIcon("chevron-left").onClick(() => plugin.clock.set(stepBy(now, unit, plugin.calendars.get(), -1))));
			menu.addItem((i) => i.setTitle(`Forward a ${unit}`).setIcon("chevron-right").onClick(() => plugin.clock.set(stepBy(now, unit, plugin.calendars.get(), 1))));
		}
		// How far a step, the play and the wheel move: the same for every view's clock.
		menu.addItem((i) => i.setTitle(`Step: a ${unit} at a time`).setIcon("ruler").onClick(() => {
			const pick = uvMenu();
			for (const [u, name] of STEP_UNITS) pick.addItem((j) => j.setTitle(name).setChecked(u === unit).onClick(() => clockStep.set(u)));
			pick.showAtMouseEvent(evt);
		}));
		menu.addSeparator();
		const moments = plugin.settings.moments ?? [];
		const keep = (list: Moment[]) => {
			plugin.settings.moments = list;
			void plugin.saveSettings();
		};
		for (const m of moments) menu.addItem((i) => i.setTitle(`${m.name}, ${clockText(plugin, m.day)}`).setIcon("bookmark").setChecked(momentOn(moments, now)?.name === m.name).onClick(() => plugin.clock.set(m.day)));
		if (now !== undefined) menu.addItem((i) => i.setTitle("Save this moment…").setIcon("bookmark-plus").onClick(() => new TextPrompt(plugin, "Name this moment", "", (v) => keep(saveMoment(moments, v, now))).open()));
		if (moments.length) menu.addItem((i) => i.setTitle("Delete a moment…").setIcon("bookmark-minus").onClick(() => {
			const forget = uvMenu();
			for (const m of moments) forget.addItem((j) => j.setTitle(m.name).onClick(() => keep(forgetMoment(moments, m.name))));
			forget.showAtMouseEvent(evt);
		}));
		menu.showAtMouseEvent(evt);
	}
}
