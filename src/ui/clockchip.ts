import { Menu, Notice } from "obsidian";
import { formatDate, parseDate } from "../dates/parser";
import type { ChronDate } from "../types";
import type UniverseViewPlugin from "../main";
import { el, icon } from "../render/common";
import { TextPrompt } from "./TextPrompt";

const YEAR = 365.25;
const stamp = (day: number): ChronDate => ({ start: day, end: day, precision: "day", approx: false, calendar: "", raw: "" });

/** The story clock's date as text: "Now" when none is set. */
export function clockText(plugin: UniverseViewPlugin, day: number | undefined): string {
	return day === undefined ? "Now" : formatDate(stamp(day), plugin.calendars.get());
}

/** The days events start on, oldest first (for stepping from event to event). */
function eventDays(plugin: UniverseViewPlugin): number[] {
	return [...new Set(plugin.index.all("event").flatMap((e) => (e.start ? [e.start.start] : [])))].sort((a, b) => a - b);
}

/** One chip for the story clock in a view's toolbar: shows the date, and a menu to step, jump or go back to now. */
export function clockChip(parent: HTMLElement, plugin: UniverseViewPlugin): HTMLElement {
	const chip = el("button", { cls: "universeview-chip uv-clock-chip", attr: { "aria-haspopup": "menu", title: "The date every view shows (shared by the map, Library, inspector…)" } }, parent);
	icon(el("span", { cls: "universeview-chip-icon" }, chip), "clock");
	const label = el("span", {}, chip);
	const paint = (day: number | undefined) => {
		label.setText(clockText(plugin, day));
		chip.toggleClass("is-set", day !== undefined);
	};
	paint(plugin.clock.get());
	const off = plugin.clock.on((day) => (chip.isConnected ? paint(day) : off()));
	chip.addEventListener("click", (evt) => {
		const now = plugin.clock.get();
		const menu = new Menu();
		const go = (title: string, ic: string, to: () => number | undefined) => menu.addItem((i) => i.setTitle(title).setIcon(ic).onClick(() => plugin.clock.set(to())));
		const days = eventDays(plugin), at = now ?? Infinity;
		go("Back to now", "rotate-ccw", () => undefined);
		menu.addSeparator();
		menu.addItem((i) => i.setTitle("Set a date…").setIcon("calendar").onClick(() => new TextPrompt(plugin, "Show the world on this date", now === undefined ? "" : clockText(plugin, now), (v) => {
			const d = parseDate(v, plugin.calendars.get());
			if (d) plugin.clock.set(d.start);
			else new Notice("That date was not understood.");
		}).open()));
		menu.addItem((i) => i.setTitle("Previous event").setIcon("skip-back").setDisabled(!days.some((d) => d < at)).onClick(() => plugin.clock.set([...days].reverse().find((d) => d < at))));
		menu.addItem((i) => i.setTitle("Next event").setIcon("skip-forward").setDisabled(now === undefined || !days.some((d) => d > now)).onClick(() => plugin.clock.set(days.find((d) => d > (now ?? -Infinity)))));
		menu.addItem((i) => i.setTitle("Back a year").setIcon("chevron-left").setDisabled(now === undefined).onClick(() => plugin.clock.set(Math.round((now ?? 0) - YEAR))));
		menu.addItem((i) => i.setTitle("Forward a year").setIcon("chevron-right").setDisabled(now === undefined).onClick(() => plugin.clock.set(Math.round((now ?? 0) + YEAR))));
		menu.showAtMouseEvent(evt);
	});
	return chip;
}
