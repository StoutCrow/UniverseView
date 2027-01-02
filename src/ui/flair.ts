import { startBonds } from "./bondlines";
/** Small touches of motion that belong to no one view, the switch for all motion, and the watch for a slow PC. */
import { Notice } from "obsidian";
import type UniverseViewPlugin from "../main";
import { motionMs } from "../appearance";
import { isStruggling } from "../index/slow";

export async function setAnimations(plugin: UniverseViewPlugin, on: boolean) {
	const s = plugin.settings;
	if (on === (s.motion !== "off")) return;
	if (on) s.motion = s.motionBefore ?? "smooth";
	else {
		s.motionBefore = s.motion;
		s.motion = "off";
	}
	await plugin.saveSettings();
	new Notice(on ? "Animations are on." : "Animations are off. Turn them back on under Tools or in the settings.");
}

/** Says UniverseView is running slowly, with a way out and a way never to be asked again. */
export function warnSlow(plugin: UniverseViewPlugin) {
	let notice: Notice | undefined;
	const frag = createFragment((f) => {
		f.createDiv({ text: "This computer is struggling while UniverseView is on screen. Turning animations off may help." });
		const row = f.createDiv({ cls: "uv-slow-actions" });
		const button = (text: string, run: () => void, cls = "") => {
			row.createEl("button", { text, cls }).addEventListener("click", () => {
				run();
				notice?.hide();
			});
		};
		button("Turn animations off", () => void setAnimations(plugin, false), "mod-cta");
		button("Not now", () => {});
		button("Dismiss and don't show again", () => {
			plugin.settings.slowWarningOff = true;
			void plugin.saveSettings();
		});
	});
	notice = new Notice(frag, 0);
}

/**
 * Every 45 seconds, two seconds of frame times while a view is on screen. Two bad samples in a row
 * and it says so, once a session. Nothing runs between samples.
 */
function watchSpeed(plugin: UniverseViewPlugin) {
	let strikes = 0;
	let asked = false;
	plugin.registerInterval(window.setInterval(() => {
		const s = plugin.settings;
		if (asked || s.slowWarningOff || s.motion === "off" || activeDocument.hidden || !activeDocument.hasFocus() || !activeDocument.querySelector(".universeview-view")) return;
		const gaps: number[] = [];
		let last = window.performance.now();
		const end = last + 2000;
		const frame = (now: number) => {
			gaps.push(now - last);
			last = now;
			if (now < end) return void window.requestAnimationFrame(frame);
			strikes = isStruggling(gaps) ? strikes + 1 : 0;
			if (strikes < 2) return;
			asked = true;
			warnSlow(plugin);
		};
		window.requestAnimationFrame(frame);
	}, 45_000));
}

export function startFlair(plugin: UniverseViewPlugin) {
	// A saved field in the inspector glows once.
	plugin.registerDomEvent(activeDocument, "change", (evt) => {
		const field = (evt.target as HTMLElement).closest?.<HTMLElement>(".universeview-inspector :is(input, select, textarea)");
		const ms = motionMs(plugin.settings, 800);
		if (field && ms) field.animate([{ boxShadow: "0 0 0 3px var(--interactive-accent)" }, { boxShadow: "0 0 0 3px transparent" }], { duration: ms, easing: "ease-out" });
	}, true);
	// A switch that has just gone on pops.
	plugin.registerDomEvent(activeDocument, "click", (evt) => {
		const button = (evt.target as HTMLElement).closest?.<HTMLElement>(".universeview-scope button");
		if (!button || button.hasClass("is-active")) return;
		window.setTimeout(() => {
			const ms = motionMs(plugin.settings, 260);
			if (ms && button.isConnected && button.hasClass("is-active")) button.animate([{ scale: "1" }, { scale: "1.14" }, { scale: "1" }], { duration: ms, easing: "ease-out" });
		}, 0);
	}, true);
	watchSpeed(plugin);
	startBonds(plugin);
}
