import type { Plugin } from "obsidian";

// Popout windows: UniverseView's looks are classes and CSS variables on the main window's body. Each popout gets a copy
// that follows every change, and listeners that must hear every window are added to each window's document.

/** The main window's document and body, where the looks are written. */
export const mainDocument = () => window.document;
export const mainBody = () => mainDocument().body;

const popouts = new Set<Document>();
const forEachNew: ((doc: Document) => void)[] = [];
const OURS = /^(universeview-|uv-)/;

/** The main window's document and every open popout's. */
export function allDocuments(): Document[] {
	return [mainDocument(), ...popouts];
}

/** Runs `fn` for the main window's document now and for each popout as it opens (listeners go away with the window). */
export function onEachDocument(fn: (doc: Document) => void) {
	fn(mainDocument());
	popouts.forEach(fn);
	forEachNew.push(fn);
}

/** Keeps popouts' bodies in step with the main body's UniverseView classes and variables. Call once, first thing on load. */
export function trackWindows(plugin: Plugin) {
	const copied = new WeakMap<HTMLElement, Set<string>>();
	const copy = (to: HTMLElement) => {
		const from = mainBody();
		for (const c of Array.from(to.classList)) if (OURS.test(c) && !from.classList.contains(c)) to.classList.remove(c);
		for (const c of Array.from(from.classList)) if (OURS.test(c)) to.classList.add(c);
		const mine = copied.get(to) ?? new Set<string>();
		copied.set(to, mine);
		for (const p of mine) if (!from.style.getPropertyValue(p)) {
			to.style.removeProperty(p);
			mine.delete(p);
		}
		for (const p of Array.from(from.style)) if (p.startsWith("--")) {
			to.style.setProperty(p, from.style.getPropertyValue(p));
			mine.add(p);
		}
	};
	const strip = (to: HTMLElement) => {
		for (const c of Array.from(to.classList)) if (OURS.test(c)) to.classList.remove(c);
		for (const p of copied.get(to) ?? []) to.style.removeProperty(p);
	};
	plugin.registerEvent(plugin.app.workspace.on("window-open", (_w, win) => {
		popouts.add(win.document);
		copy(win.document.body);
		for (const fn of forEachNew) fn(win.document);
	}));
	plugin.registerEvent(plugin.app.workspace.on("window-close", (_w, win) => popouts.delete(win.document)));
	const observer = new MutationObserver(() => popouts.forEach((d) => copy(d.body)));
	observer.observe(mainBody(), { attributes: true, attributeFilter: ["class", "style"] });
	plugin.register(() => {
		observer.disconnect();
		popouts.forEach((d) => strip(d.body));
		popouts.clear();
		forEachNew.length = 0;
	});
}
