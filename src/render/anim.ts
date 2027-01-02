import { setIcon } from "obsidian";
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

const HERE = "\u0000drawn";

/** Something new lands: it comes down from a little large, once. Opacity alone for SVG, whose transform is its place. */
export function stamp(plugin: UniverseViewPlugin, node: Element | null | undefined) {
	const ms = motionMs(plugin.settings, 360);
	if (!ms || !node) return;
	const frames: Keyframe[] = 'ownerSVGElement' in node ? [{ opacity: 0 }, { opacity: 1 }] : [{ scale: "1.6", opacity: 0 }, { scale: "0.94", opacity: 1, offset: 0.7 }, { scale: "1", opacity: 1 }];
	node.animate(frames, { duration: ms, easing: "ease-out" });
}

/** A puff of cloud that parts, where players have just learned of something. */
export function partClouds(plugin: UniverseViewPlugin, host: HTMLElement | undefined) {
	const ms = motionMs(plugin.settings, 1100);
	if (!ms || !host) return;
	for (const side of [-1, 1]) {
		const cloud = host.createDiv({ cls: "uv-cloud", attr: { "aria-hidden": "true" } });
		cloud.animate([{ transform: `translate(${side * 6}px, 0)`, opacity: 0.95 }, { transform: `translate(${side * 42}px, -4px) scale(1.3)`, opacity: 0 }], { duration: ms, easing: "ease-in-out", fill: "forwards" });
		window.setTimeout(() => cloud.remove(), ms + 50);
	}
}

/** A crown that drops onto someone who has just taken a seat. */
export function dropCrown(plugin: UniverseViewPlugin, host: HTMLElement) {
	const ms = motionMs(plugin.settings, 1600);
	if (!ms) return;
	const crown = host.createDiv({ cls: "uv-crown", attr: { "aria-hidden": "true" } });
	setIcon(crown, "crown");
	crown.animate([{ translate: "0 -36px", opacity: 0 }, { translate: "0 3px", opacity: 1, offset: 0.25 }, { translate: "0 0", opacity: 1, offset: 0.35 }, { translate: "0 0", opacity: 1, offset: 0.85 }, { translate: "0 0", opacity: 0 }], { duration: ms, easing: "ease-in", fill: "forwards" });
	window.setTimeout(() => crown.remove(), ms + 50);
}

/** A number that counts up to itself, keeping the words around it ("42 events"). */
export function countUp(plugin: UniverseViewPlugin, node: HTMLElement) {
	const text = node.textContent ?? "";
	const m = /\d+/.exec(text);
	const ms = motionMs(plugin.settings, 700);
	if (!m || !ms || Number(m[0]) < 2) return;
	const end = Number(m[0]);
	const began = window.performance.now();
	const step = (now: number) => {
		const t = Math.min(1, Math.max(0, (now - began) / ms));
		node.setText(text.replace(m[0], String(Math.round(end * (1 - (1 - t) ** 3)))));
		if (t < 1) window.requestAnimationFrame(step);
	};
	window.requestAnimationFrame(step);
	// A hidden window runs no frames: the true number is there either way.
	window.setTimeout(() => node.setText(text), ms + 100);
}

/** Bars draw out from their start date. Not for a crowd: hundreds at once would stutter. */
export function growBars(plugin: UniverseViewPlugin, bars: ArrayLike<Element>) {
	const ms = motionMs(plugin.settings, 600);
	if (!ms || bars.length > 300) return;
	for (const bar of Array.from(bars)) bar.animate([{ clipPath: "inset(-20px 100% -20px 0)" }, { clipPath: "inset(-20px -40px)" }], { duration: ms, easing: "ease-out" });
}

/** What a search found lights once. Not for a crowd. */
export function flash(plugin: UniverseViewPlugin, found: ArrayLike<Element>) {
	const ms = motionMs(plugin.settings, 700);
	if (!ms || found.length > 60) return;
	for (const node of Array.from(found)) node.animate([{ filter: "brightness(1.6) drop-shadow(0 0 6px var(--interactive-accent))" }, { filter: "none" }], { duration: ms, easing: "ease-out" });
}

/** A fixed problem folds away before the list is drawn again. */
export function foldAway(plugin: UniverseViewPlugin, row: HTMLElement | null | undefined, then: () => void) {
	const ms = motionMs(plugin.settings, 320);
	if (!ms || !row?.isConnected) return then();
	row.addClass("is-fixed");
	row.animate([{ maxHeight: `${row.offsetHeight}px`, opacity: 1 }, { maxHeight: `${row.offsetHeight}px`, opacity: 1, offset: 0.45 }, { maxHeight: "0px", opacity: 0, paddingTop: 0, paddingBottom: 0 }], { duration: ms * 2, easing: "ease-in", fill: "forwards" });
	window.setTimeout(then, ms * 2);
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
	// Marks that there was a drawing before, so a first draw stamps nothing.
	if (out.size) out.set(HERE, [0, 0]);
	return out;
}

/** After the redraw, each card that was there before glides from its old place to its new one. */
export function glide(plugin: UniverseViewPlugin, cards: ArrayLike<Element>, before: Spots, at: (card: Element) => [number, number] | undefined, frames: (from: [number, number], to: [number, number]) => Keyframe[]) {
	const ms = motionMs(plugin.settings, 320);
	if (!ms || !before.size || cards.length > MOST) return;
	let arrived = 0;
	let first: Element | undefined;
	for (const card of Array.from(cards)) {
		const from = before.get(card.getAttribute("data-key") ?? "");
		const to = at(card);
		if (from && to && (from[0] !== to[0] || from[1] !== to[1])) card.animate(frames(from, to), { duration: ms, easing: "ease-out" });
		else if (!from && before.has(HERE)) {
			if (!arrived++) first = card;
			else slideIn(card, ms);
		}
	}
	if (arrived === 1) stamp(plugin, first);
	else if (first) slideIn(first, ms);
}

/** A branch unfolding slides down into place. The `translate` property, so an SVG card's own place is left alone. */
function slideIn(node: Element, ms: number) {
	node.animate([{ translate: "0 -12px", opacity: 0 }, { translate: "0 0", opacity: 1 }], { duration: ms, easing: "ease-out" });
}
