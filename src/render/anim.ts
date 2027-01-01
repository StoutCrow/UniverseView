import type UniverseViewPlugin from "../main";
import { motionMs } from "../appearance";

/** A wax seal that breaks in two, over the middle of the window. */
export function breakSeal(plugin: UniverseViewPlugin) {
	const ms = motionMs(plugin.settings, 900);
	if (!ms) return;
	const seal = activeDocument.body.createDiv({ cls: "uv-seal", attr: { "aria-hidden": "true" } });
	const halves = ["uv-seal-left", "uv-seal-right"].map((cls) => seal.createDiv({ cls }));
	halves.forEach((half, i) => {
		const side = i ? 1 : -1;
		half.animate([
			{ transform: "none", opacity: 1, offset: 0 },
			{ transform: "none", opacity: 1, offset: 0.4 },
			{ transform: `translate(${side * 46}px, 30px) rotate(${side * 24}deg)`, opacity: 0 },
		], { duration: ms, easing: "ease-in", fill: "forwards" });
	});
	window.setTimeout(() => seal.remove(), ms + 50);
}

/** One ring spreading from a found pin. */
export function ringOnce(plugin: UniverseViewPlugin, host: HTMLElement | undefined) {
	const ms = motionMs(plugin.settings, 900);
	if (!ms || !host) return;
	const ring = host.createDiv({ cls: "uv-ring", attr: { "aria-hidden": "true" } });
	ring.animate([{ transform: "scale(0.4)", opacity: 0.9 }, { transform: "scale(2.6)", opacity: 0 }], { duration: ms, easing: "ease-out" });
	window.setTimeout(() => ring.remove(), ms);
}

export type Spots = Map<string, [number, number]>;

/** Too many cards to move at once without stutter: above this they just appear. */
const MOST = 150;

/** Where each card is before a redraw; `at` reads one element's place in the drawing. */
export function spots(cards: ArrayLike<Element>, at: (card: Element) => [number, number] | undefined): Spots {
	const out: Spots = new Map();
	if (cards.length > MOST) return out;
	for (const card of Array.from(cards)) {
		const key = card.getAttribute("data-key");
		const p = at(card);
		if (key && p && !out.has(key)) out.set(key, p);
	}
	return out;
}

/** After the redraw, each card that was there before glides from its old place to its new one. */
export function glide(plugin: UniverseViewPlugin, cards: ArrayLike<Element>, before: Spots, at: (card: Element) => [number, number] | undefined, frames: (from: [number, number], to: [number, number]) => Keyframe[]) {
	const ms = motionMs(plugin.settings, 320);
	if (!ms || !before.size || cards.length > MOST) return;
	for (const card of Array.from(cards)) {
		const from = before.get(card.getAttribute("data-key") ?? "");
		const to = at(card);
		if (from && to && (from[0] !== to[0] || from[1] !== to[1])) card.animate(frames(from, to), { duration: ms, easing: "ease-out" });
	}
}
