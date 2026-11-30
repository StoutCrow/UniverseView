import type UniverseViewPlugin from "../main";
import { mainDocument, onEachDocument } from "./windows";
import { THEMES } from "../appearance";
import { SOUND_SETS, THEME_SOUND, makeBus, playVoice, PadPlayer, type Bus, type Kind } from "./soundvoices";

export { SOUND_SETS };

/** Interface sounds, by what was pressed (the first that matches wins). */
const INTERFACE_CUES: [string, Kind][] = [
	[".uv-hub-section", "move"],
	[".uv-hub-tab", "tick"],
	[".uv-options-btn", "open"],
	[".universeview-pin-dot", "pin"],
	[".uv-card-html, .universeview-card", "card"],
];

/**
 * Every sound in UniverseView (Settings → Theme settings → Sounds): writing and typing, interface cues
 * and a soft background pad. The voices themselves are in soundvoices.ts, which the showcase videos also use.
 * Silent until a set is chosen, or until interface sounds or the pad are switched on.
 */
export class Sounds {
	private ctx?: AudioContext;
	private bus?: Bus;
	private pad?: PadPlayer;
	private last = 0;

	constructor(private plugin: UniverseViewPlugin) {
		const on = <K extends keyof DocumentEventMap>(type: K, fn: (e: DocumentEventMap[K]) => void) => onEachDocument((doc) => plugin.registerDomEvent(doc, type, fn, true));
		on("keydown", (e) => this.onKey(e));
		on("pointerdown", (e) => this.onPointer(e));
		on("animationstart", (e) => this.onAnimation(e));
		// The pad rests while Obsidian is hidden and returns with it.
		on("visibilitychange", () => this.syncPad());
		plugin.register(() => this.destroy());
	}

	/** The set in force for writing: the chosen one, or the theme's own; undefined when silent. */
	current(): string | undefined {
		const s = this.plugin.settings;
		if (!s.soundSet || s.soundSet === "off") return undefined;
		return s.soundSet === "theme" ? THEME_SOUND[s.theme] ?? "keyboard" : s.soundSet;
	}

	/** The set for interface cues and the pad: the chosen one, or else the theme's own. */
	private interfaceSet(): string {
		const s = this.plugin.settings;
		const chosen = s.soundSet && s.soundSet !== "off" && s.soundSet !== "theme" ? s.soundSet : undefined;
		return chosen ?? THEME_SOUND[s.theme] ?? "keyboard";
	}

	private onKey(e: KeyboardEvent) {
		this.syncPad();
		const s = this.plugin.settings;
		if (!s.soundTyping || e.ctrlKey || e.metaKey || e.key.length > 1 && !["Enter", "Backspace", "Delete", "Tab"].includes(e.key)) return;
		const t = e.target as HTMLElement | null;
		if (!t || !(t.matches("input, textarea, [contenteditable='true'], .cm-content") || t.closest(".cm-content"))) return;
		this.play(e.key === " " ? "space" : e.key === "Enter" ? "enter" : e.key === "Backspace" || e.key === "Delete" ? "back" : "key");
	}

	private onPointer(e: PointerEvent) {
		this.syncPad();
		const s = this.plugin.settings;
		const t = e.target as HTMLElement | null;
		if (!t?.closest) return;
		if (s.soundInterface) {
			// Pressed, never hovered: hovering fires constantly and would wear on the ear.
			const hit = INTERFACE_CUES.find(([sel]) => t.closest(sel));
			if (hit) return this.cue(hit[1]);
		}
		if (s.soundClicks && t.closest(".universeview-chip, .universeview-icon-btn, .uv-hub-tab, .universeview-segment, .universeview-theme-card, .universeview-ov-action, .universeview-ov-tile")) this.play("click");
	}

	/** Titles being written (a scratch every so often) or typed (a tick for each letter). */
	private onAnimation(e: AnimationEvent) {
		if (!this.plugin.settings.soundWriting) return;
		if (e.animationName === "uv-caret") return;
		const typed = (e.target as HTMLElement | null)?.style.length !== undefined && getComputedStyle(e.target as HTMLElement).borderRightWidth !== "0px";
		if (e.animationName !== "uv-write") return;
		const set = this.current();
		if (!set) return;
		const count = typed ? 20 : 6;
		const every = typed ? 60 : 220;
		for (let i = 0; i < count; i++) window.setTimeout(() => this.play(typed ? "key" : "stroke", true), i * every);
	}

	/** Plays a writing sound now (the settings' "Try it" uses this). */
	play(kind: Kind, force = false) {
		const set = this.current();
		if (set) this.sound(set, kind, force);
	}

	/** Plays an interface sound now, if interface sounds are on (or when forced, for the settings' "Try it"). */
	cue(kind: Kind, force = false) {
		if (force || this.plugin.settings.soundInterface) this.sound(this.interfaceSet(), kind, force);
	}

	private sound(set: string, kind: Kind, force: boolean) {
		const now = performance.now();
		if (!force && now - this.last < 18) return;
		this.last = now;
		const ctx = this.context();
		const vol = Math.max(0, Math.min(1, (this.plugin.settings.soundVolume ?? 40) / 100));
		playVoice(this.bus!, ctx.currentTime, set, kind, vol);
	}

	private context() {
		if (!this.ctx) {
			this.ctx = new AudioContext();
			this.bus = makeBus(this.ctx);
		}
		void this.ctx.resume();
		return this.ctx;
	}

	/** Starts, retunes or stops the pad to match the settings. The first start waits for a press or key (browsers insist). */
	syncPad() {
		const s = this.plugin.settings;
		const want = !!s.soundPad && mainDocument().visibilityState === "visible";
		if (want && !this.pad?.playing) {
			this.pad ??= new PadPlayer(this.context());
			this.pad.start(this.interfaceSet(), this.padLevel());
		} else if (!want) this.pad?.stop();
		else this.pad?.setLevel(this.padLevel());
	}

	private padLevel() {
		return Math.max(0, Math.min(1, (this.plugin.settings.soundPadVolume ?? 30) / 100)) * 0.15;
	}

	/** Called when the theme or the set changes while the pad plays, so it can change key. */
	retunePad() {
		if (!this.pad?.playing) return;
		this.pad.stop();
		this.syncPad();
	}

	destroy() {
		this.pad?.stop();
		const ctx = this.ctx;
		this.ctx = undefined;
		this.bus = undefined;
		this.pad = undefined;
		if (ctx) window.setTimeout(() => void ctx.close(), 3500);
	}
}

export const themeSoundName = (theme: string) => SOUND_SETS.find((s) => s.id === THEME_SOUND[theme])?.name ?? "Keyboard";
export const knownThemes = THEMES.length;
