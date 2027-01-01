import { Platform } from "obsidian";
import { seasonOf, weatherFor } from "../../dates/calendars";
import type { MapRenderer } from "./renderer";

/**
 * Snow or leaves over the map for the shown date. Nothing runs per frame: one element, two tiled
 * layers moved by CSS. It exists only while there is weather, and rests while the map is moved.
 */
export function drawWeather(mr: MapRenderer) {
	const { settings, calendars, index } = mr.plugin;
	const at = mr.options.at;
	const wanted = settings.mapSeasons === true && at !== undefined && !mr.embedded && !Platform.isMobile;
	const cal = wanted ? calendars.get(index.dominantCalendar(mr.options.folder)) : undefined;
	const kind = cal ? weatherFor(seasonOf(cal, at!)?.name) : undefined;
	let sky = mr.root.querySelector<HTMLElement>(":scope > .uv-weather");
	if (!kind) return sky?.remove();
	if (!sky) {
		sky = mr.root.createDiv({ cls: "uv-weather", attr: { "aria-hidden": "true" } });
		sky.createDiv();
		sky.createDiv();
	}
	sky.toggleClass("is-snow", kind === "snow");
	sky.toggleClass("is-leaves", kind === "leaves");
}
