/**
 * The sounds of UniverseView, made with Web Audio so nothing is downloaded or stored. This file imports
 * nothing from Obsidian, so the plugin and the showcase videos (dev/showcase) play exactly the same sounds.
 * Every voice is scheduled at a time you give it; it never reads the context's clock itself.
 */

/** The sounds of writing and of the interface: all made here, one family per set. */
export const SOUND_SETS: { id: string; name: string; note: string }[] = [
	{ id: "typewriter", name: "Typewriter", note: "Clack, thud and a bell" },
	{ id: "keyboard", name: "Keyboard", note: "A soft key tick" },
	{ id: "retro", name: "Retro", note: "1980s computer beeps" },
	{ id: "synth", name: "Synth", note: "Short synth blips" },
	{ id: "pop", name: "Bubble", note: "Soft pops" },
	{ id: "thud", name: "Thud", note: "A dull, heavy tap" },
];

/** What each theme sounds like when the set is "theme". */
export const THEME_SOUND: Record<string, string> = {
	notebook: "keyboard", journal: "keyboard", manuscript: "keyboard", archive: "keyboard", scholar: "keyboard", watercolor: "pop", atelier: "keyboard", woodcut: "thud",
	typewriter: "typewriter", desktop: "retro", neon: "synth", cosmos: "keyboard", synth: "synth", glass: "pop", neumorph: "pop", brutalist: "thud", obsidian: "keyboard",
};

/**
 * Writing: key, space, enter, back, stroke, click.
 * Interface: move (to another big tab), tick (a small tab, or a caption), open (a panel), pin (a map pin),
 * card (a card picked), chapter (a new part begins).
 */
export type Kind = "key" | "space" | "enter" | "back" | "click" | "stroke" | "move" | "tick" | "open" | "pin" | "card" | "chapter";

/** Where sounds go: a context, the node they play into, and a second of noise for the short clicks. */
export interface Bus { ctx: BaseAudioContext; out: AudioNode; noise: AudioBuffer }

export function makeBus(ctx: BaseAudioContext, out?: AudioNode): Bus {
	const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
	const d = noise.getChannelData(0);
	for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
	return { ctx, out: out ?? ctx.destination, noise };
}

/** A short burst of filtered noise: a click or a tap, never a sweep. */
function burst(b: Bus, at: number, dur: number, type: BiquadFilterType, freq: number, q: number, gain: number) {
	const src = b.ctx.createBufferSource();
	src.buffer = b.noise;
	src.loop = true;
	const f = b.ctx.createBiquadFilter();
	f.type = type;
	f.frequency.value = freq * (0.9 + Math.random() * 0.2);
	f.Q.value = q;
	const g = b.ctx.createGain();
	g.gain.setValueAtTime(0.0001, at);
	g.gain.exponentialRampToValueAtTime(gain, at + Math.min(0.01, dur / 3));
	g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
	src.connect(f).connect(g).connect(b.out);
	src.start(at, Math.random());
	src.stop(at + dur + 0.02);
}

function tone(b: Bus, at: number, wave: OscillatorType, from: number, to: number, dur: number, gain: number) {
	const o = b.ctx.createOscillator();
	o.type = wave;
	o.frequency.setValueAtTime(from, at);
	o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + dur);
	const g = b.ctx.createGain();
	g.gain.setValueAtTime(gain, at);
	g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
	o.connect(g).connect(b.out);
	o.start(at);
	o.stop(at + dur + 0.02);
}

/** One sound of a set, at time `at` (the context's own clock), at loudness v (0 to 1). */
export function playVoice(b: Bus, at: number, set: string, kind: Kind, v: number) {
	const big = kind === "space" || kind === "enter";
	const t = (wave: OscillatorType, from: number, to: number, dur: number, gain: number, delay = 0) => tone(b, at + delay, wave, from, to, dur, gain * v);
	const n = (dur: number, type: BiquadFilterType, freq: number, q: number, gain: number, delay = 0) => burst(b, at + delay, dur, type, freq, q, gain * v);
	switch (set) {
		case "typewriter": {
			const clack = (d = 0, f = 1800) => { n(0.015, "highpass", f, 0.7, 0.3, d); t("sine", 150, 60, 0.05, 0.22, d); };
			switch (kind) {
				case "move": for (let i = 0; i < 4; i++) n(0.012, "highpass", 2200 - i * 150, 0.7, 0.18, i * 0.045); return t("sine", 110, 60, 0.07, 0.2, 0.2);
				case "pin": t("sine", 2300, 2290, 0.6, 0.09); return t("sine", 4600, 4580, 0.25, 0.02);
				case "card": t("sine", 120, 70, 0.1, 0.2); return t("sine", 1800, 1790, 0.4, 0.05, 0.05);
				case "tick": return clack();
				case "open": clack(); return t("sine", 2300, 2290, 0.35, 0.05, 0.07);
				case "chapter": t("sine", 90, 60, 0.12, 0.2); t("sine", 2300, 2290, 0.9, 0.08); return t("sine", 2300, 2290, 0.9, 0.06, 0.28);
				default:
					n(0.015, "highpass", 1800, 0.7, 0.3);
					t("sine", big ? 90 : 150, 60, 0.05, 0.22);
					if (kind === "enter") t("sine", 2300, 2290, 0.7, 0.07, 0.06);
					return;
			}
		}
		case "keyboard": {
			const tap = (d = 0, f = 4200, low = 230) => { n(0.012, "bandpass", f, 2, 0.16, d); t("sine", low, low * 0.56, 0.03, 0.1, d); };
			switch (kind) {
				case "move": tap(0); return tap(0.07, 3500, 200);
				case "pin": n(0.014, "bandpass", 5200, 2, 0.14); return t("sine", 340, 260, 0.06, 0.08);
				case "card": tap(0, 3800, 170); return tap(0.08, 4600, 260);
				case "tick": return tap();
				case "open": return tap(0, 3200, 180);
				case "chapter": tap(0, 3600); tap(0.1, 4200); return tap(0.2, 5000, 300);
				// A dry click: a bright tap, a hiss of a key edge, and only a short, high knock under it (a low falling
				// tone read as a wet thup at typing speed).
				default:
					n(0.01, "bandpass", 4200, 2, 0.16); n(0.006, "highpass", 7000, 0.7, 0.05);
					return t("sine", big ? 340 : 560, big ? 240 : 420, 0.018, big ? 0.06 : 0.04);
			}
		}
		case "retro": {
			const blip = (f: number, d = 0, len = 0.045, g = 0.06) => t("square", f, f, len, g, d);
			switch (kind) {
				case "move": blip(440); blip(660, 0.05); return blip(880, 0.1);
				case "pin": return blip(1320, 0, 0.06);
				case "card": blip(660, 0, 0.05); return blip(880, 0.06, 0.07);
				case "tick": return blip(880, 0, 0.035);
				case "open": return t("square", 660, 880, 0.07, 0.06);
				case "chapter": [440, 554, 659, 880].forEach((f, i) => blip(f, i * 0.07, 0.07)); return;
				default: return t("square", kind === "back" ? 440 : kind === "enter" ? 1320 : 880, kind === "back" ? 440 : 880, 0.045, 0.06);
			}
		}
		case "synth": {
			switch (kind) {
				case "move": t("triangle", 300, 700, 0.2, 0.08); return t("sawtooth", 150, 350, 0.2, 0.025);
				case "pin": return t("sawtooth", 660, 640, 0.09, 0.05);
				case "card": t("sawtooth", 330, 320, 0.09, 0.05); return t("sawtooth", 495, 480, 0.12, 0.05, 0.07);
				case "tick": return t("sawtooth", 440, 300, 0.05, 0.04);
				case "open": return t("triangle", 400, 800, 0.12, 0.07);
				case "chapter": [262, 330, 392].forEach((f, i) => t("triangle", f, f, 0.9, 0.05, i * 0.08)); return;
				default: return t("sawtooth", kind === "back" ? 220 : 330 * (1 + Math.random() * 0.5), 200, 0.07, 0.05);
			}
		}
		case "pop": {
			const pop = (a: number, z: number, d = 0, len = 0.07, g = 0.14) => t("sine", a, z, len, g, d);
			switch (kind) {
				case "move": pop(380, 900); return pop(500, 1000, 0.08);
				case "pin": return pop(600, 1100);
				case "card": pop(300, 600); return pop(450, 900, 0.07);
				case "tick": return pop(380, 700, 0, 0.04, 0.1);
				case "open": return pop(300, 800, 0, 0.09);
				case "chapter": [400, 500, 640].forEach((f, i) => pop(f, f * 2, i * 0.1, 0.08)); return;
				default: return pop(380, 900);
			}
		}
		case "thud": {
			// A wooden block or marimba bar: a round note with a short, bright overtone, no noise. The notes are the
			// A major pentatonic, so they sit inside the pad's chords, and the cues move in short rhythms.
			const wood = (f: number, d = 0, g = 0.2, len = 0.16) => { t("sine", f, f * 0.99, len, g, d); t("sine", f * 3.9, f * 3.85, 0.05, g * 0.16, d); };
			switch (kind) {
				case "move": wood(330); return wood(247, 0.15, 0.16);
				case "pin": return wood(440, 0, 0.13, 0.12);
				case "card": wood(220); return wood(330, 0.1, 0.16);
				case "tick": return wood(370, 0, 0.1, 0.07);
				case "open": return wood(277, 0, 0.17);
				case "chapter": wood(220); wood(277, 0.15, 0.18); return wood(330, 0.3, 0.2, 0.34);
				default: return wood(big ? 110 : 150 + Math.random() * 30, 0, 0.22, 0.09);
			}
		}		default: return t("sine", 500, 400, 0.04, 0.1);
	}
}

// ---- The pad: soft chords behind everything -------------------------------------------------------------

/** The key of each set's pad, as a MIDI note (48 is the C below middle C). */
export const PAD_ROOT: Record<string, number> = { typewriter: 48, keyboard: 55, retro: 50, synth: 53, pop: 52, thud: 45 };
/** I, V, vi, IV: the root of each chord and its triad, in semitones above the key. */
export const PROGRESSION: [number, number[]][] =[[0, [0, 4, 7]], [7, [0, 4, 7]], [9, [0, 3, 7]], [5, [0, 4, 7]]];
export const PAD_BAR = 8;
const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

/** One chord: a low root and its triad, as slow sines and triangles that swell in and fade out, overlapping the next. */
export function padBar(b: Bus, out: AudioNode, at: number, root: number, bar: number, len = PAD_BAR, prog = PROGRESSION) {
	const [offset, triad] = prog[bar % prog.length];
	const notes = [root + offset - 12, ...triad.map((s) => root + offset + s)];
	const lp = b.ctx.createBiquadFilter();
	lp.type = "lowpass"; lp.frequency.value = 900; lp.Q.value = 0.3;
	lp.connect(out);
	notes.forEach((m, i) => {
		for (const [wave, cents] of [["sine", -4], ["triangle", 4]] as [OscillatorType, number][]) {
			const o = b.ctx.createOscillator(), g = b.ctx.createGain();
			o.type = wave; o.frequency.value = hz(m); o.detune.value = cents;
			const peak = (i === 0 ? 0.5 : 0.28) * (wave === "sine" ? 1 : 0.5);
			g.gain.setValueAtTime(0.0001, at);
			g.gain.exponentialRampToValueAtTime(peak, at + 2.2);
			g.gain.setValueAtTime(peak, at + len - 0.5);
			g.gain.exponentialRampToValueAtTime(0.0001, at + len + 2.4);
			o.connect(g).connect(lp);
			o.start(at); o.stop(at + len + 2.5);
		}
	});
}

/** A whole pad from `at` for `dur` seconds, for a video (the showcase render, dev/showcase/video.html, plays it): it fades in and out over 1.5 s at the edges. `prog` swaps the chords (a video varies them by section). */
export function schedulePad(b: Bus, at: number, dur: number, set: string, level: number, prog = PROGRESSION) {
	const root = PAD_ROOT[set] ?? PAD_ROOT.keyboard;
	const master = b.ctx.createGain();
	master.gain.setValueAtTime(0.0001, at);
	master.gain.exponentialRampToValueAtTime(level, at + 1.5);
	master.gain.setValueAtTime(level, Math.max(at + 1.5, at + dur - 1.5));
	master.gain.exponentialRampToValueAtTime(0.0001, at + dur);
	master.connect(b.out);
	for (let i = 0; at + i * PAD_BAR < at + dur; i++) padBar(b, master, at + i * PAD_BAR, root, i, PAD_BAR, prog);
}

/** The pad for a person using the plugin: it plays until stopped, scheduling each chord just ahead. */
export class PadPlayer {
	private master?: GainNode;
	private timer?: number;
	private bar = 0;
	private next = 0;
	private bus?: Bus;
	constructor(private ctx: AudioContext) {}

	get playing() { return this.timer !== undefined; }

	start(set: string, level: number) {
		if (this.playing) return this.setLevel(level);
		void this.ctx.resume();
		this.master = this.ctx.createGain();
		this.master.gain.setValueAtTime(0.0001, this.ctx.currentTime);
		this.master.gain.exponentialRampToValueAtTime(Math.max(0.0001, level), this.ctx.currentTime + 2);
		this.master.connect(this.ctx.destination);
		this.bus = makeBus(this.ctx, this.master);
		this.bar = 0;
		this.next = this.ctx.currentTime + 0.1;
		const root = PAD_ROOT[set] ?? PAD_ROOT.keyboard;
		const fill = () => {
			while (this.next < this.ctx.currentTime + 3 && this.bus && this.master) { padBar(this.bus, this.master, this.next, root, this.bar++); this.next += PAD_BAR; }
		};
		fill();
		this.timer = window.setInterval(fill, 1000);
	}

	setLevel(level: number) {
		if (this.master) this.master.gain.setTargetAtTime(Math.max(0.0001, level), this.ctx.currentTime, 0.3);
	}

	stop() {
		if (this.timer === undefined) return;
		window.clearInterval(this.timer);
		this.timer = undefined;
		const m = this.master;
		if (!m) return;
		m.gain.cancelScheduledValues(this.ctx.currentTime);
		m.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.4);
		window.setTimeout(() => m.disconnect(), 3000);
		this.master = undefined;
	}
}
