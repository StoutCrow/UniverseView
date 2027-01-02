import type { Keyed } from "../ui/bondlines";
import { revealState, setRevealed } from "../ui/reveal";
import { MeanwhileModal } from "../ui/MeanwhileModal";
import { innerMapItems } from "../ui/innermap";
import { Keymap, Menu, MenuItem, Notice, Platform, TFile, TFolder, WorkspaceLeaf, setIcon } from "obsidian";
import type UniverseViewPlugin from "../main";
import { ConfirmPrompt, TextPrompt } from "../ui/TextPrompt";
import { isFolderNote } from "../ui/foldernotes";
import type { Entity, EntityType } from "../types";
import { kindLabel } from "../index/reader";
import { resolvePlaceColours } from "../index/placecolour";

export const HOVER_SOURCE = "universeview";
const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * SVG elements from fixed markup (an arrowhead, a hatching pattern), parsed as XML and imported
 * rather than written in with innerHTML. Returns the parsed children, to append where they go.
 */
export function svgMarkup(markup: string): Element[] {
	const doc = new DOMParser().parseFromString(`<svg xmlns="${SVG_NS}">${markup}</svg>`, "image/svg+xml");
	if (doc.getElementsByTagName("parsererror").length) return [];
	return Array.from(doc.documentElement.children).map((c) => activeDocument.importNode(c, true));
}

export function svg<K extends keyof SVGElementTagNameMap>(
	tag: K,
	attrs: Record<string, string | number | undefined> = {},
	parent?: Element,
): SVGElementTagNameMap[K] {
	const el = activeDocument.createElementNS(SVG_NS, tag);
	for (const [k, v] of Object.entries(attrs)) if (v !== undefined) el.setAttribute(k, String(v));
	parent?.appendChild(el);
	return el;
}

export function el<K extends keyof HTMLElementTagNameMap>(
	tag: K,
	opts: { cls?: string; text?: string; attr?: Record<string, string>; title?: string } = {},
	parent?: HTMLElement,
): HTMLElementTagNameMap[K] {
	const e = createEl(tag);
	if (opts.cls) e.className = opts.cls;
	if (opts.text !== undefined) e.textContent = opts.text;
	if (opts.title) e.setAttribute("aria-label", opts.title);
	for (const [k, v] of Object.entries(opts.attr ?? {})) e.setAttribute(k, v);
	parent?.appendChild(e);
	return e;
}

/** Lucide renamed several icons; Obsidian versions ship different sets, so try older names too. */
const ICON_FALLBACKS: Record<string, string[]> = {
	"user-round": ["user"],
	"users-round": ["users"],
	"user-round-search": ["search"],
	"user-round-plus": ["user-plus"],
	"map-pin-plus": ["map-pin"],
	"triangle-alert": ["alert-triangle"],
	"circle-x": ["x-circle"],
	"circle-check": ["check-circle"],
	"calendar-clock": ["calendar"],
	"image-off": ["image"],
	palmtree: ["tree-palm"],
	"tree-palm": ["palmtree"],
	"layout-dashboard": ["layout-grid", "layout"],
	"grip-horizontal": ["grip", "move"],
	"paintbrush": ["brush", "pencil"],
	"paint-bucket": ["droplet", "palette"],
	"undo-2": ["undo", "rotate-ccw"],
	"land-plot": ["map", "hexagon"],
	"radar": ["locate", "circle-dot"],
	"columns-2": ["columns", "layout"],
	"sticky-note": ["file-text"],
	"move-right": ["arrow-right"],
	"group": ["layers"],
	"ghost": ["eye-off"],
	"dices": ["dice-5", "shuffle"],
	"git-compare": ["git-merge", "users"],
	"book-open-check": ["book-open"],
	"bar-chart-3": ["bar-chart", "chart-column"],
	"navigation": ["navigation-2", "compass"],
	"scale": ["equal"],
	"cake": ["gift"],
	"bookmark-plus": ["bookmark"],
	"rows-3": ["rows", "align-justify"],
	"image-down": ["image", "download"],
	"file-output": ["file-down", "download"],
	"route": ["spline", "waypoints"],
	"flame": ["sun", "circle"],
	"panels-top-left": ["layout-panel-top", "layout-dashboard", "layout"],
	"gantt-chart": ["chart-gantt", "calendar-range"],
	"folder-cog": ["folder-cog-2", "folder"],
	"network": ["share-2", "git-fork"],
	"chevrons-down-up": ["chevron-up"],
	"chevrons-up-down": ["chevron-down"],
	"pie-chart": ["chart-pie", "bar-chart"],
	"shield-alert": ["alert-triangle"],
	"check": ["check-small"],
	"ruler": ["move-horizontal"],
	"locate-fixed": ["locate", "crosshair"],
	"swatch-book": ["palette"],
};

export function icon(target: HTMLElement, name: string) {
	setIcon(target, name);
	if (target.querySelector("svg")) return;
	for (const alt of ICON_FALLBACKS[name] ?? []) {
		setIcon(target, alt);
		if (target.querySelector("svg")) return;
	}
}

/** A Lucide icon by name, or the text itself for emoji and other symbols. Returns false if nothing rendered. */
export function glyph(target: HTMLElement, name: string): boolean {
	// No name draws nothing (Obsidian's setIcon throws on one, and that took a whole settings page with it).
	if (!name) return false;
	if (!/^[a-z0-9-]+$/.test(name)) {
		target.setText(name);
		target.addClass("is-text-glyph");
		return true;
	}
	icon(target, name);
	return !!target.querySelector("svg");
}

/** The built-in icon of each type, never changed: a setting that's cleared goes back to it. */
export const BUILT_IN_TYPE_ICONS: Readonly<Record<EntityType, string>> = Object.freeze({
	event: "calendar-clock",
	person: "user-round",
	culture: "flag",
	place: "map-pin",
	map: "map",
	object: "gem",
});

/** The icon each type shows: the built-in one, or the one chosen in the settings. */
export const TYPE_ICONS: Record<EntityType, string> = { ...BUILT_IN_TYPE_ICONS };

export const TYPE_LABELS: Record<EntityType, string> = {
	event: "Event",
	person: "Person",
	culture: "Society",
	place: "Place",
	map: "Map",
	object: "Object",
};

/** Default color per type: a CSS variable Style Settings can override. */
export function typeColorVar(type: EntityType): string {
	return `var(--universeview-${type}-color)`;
}

const PALETTE = ["--color-blue", "--color-purple", "--color-green", "--color-orange", "--color-pink", "--color-cyan", "--color-yellow", "--color-red"];

export function hashColor(key: string): string {
	let h = 0;
	for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
	return `var(${PALETTE[Math.abs(h) % PALETTE.length]})`;
}

/** A culture's own color, falling back to a stable palette color. */
export function cultureColor(plugin: UniverseViewPlugin, key: string): string {
	return plugin.index.get(key)?.color ?? hashColor(key);
}

/** What the current theme gives a CSS variable, for the colour code. */
export function cssVar(name: string): string | undefined {
	return getComputedStyle(activeDocument.body).getPropertyValue(name).trim() || undefined;
}

export const isDarkTheme = (): boolean => activeDocument.body.classList.contains("theme-dark");

/**
 * The colours a place wears: its note, else its kind (Settings), else the setting-wide default. The one place this
 * order lives (index/placecolour.ts), so pins, land fills, labels, the Library and the timeline agree.
 */
export function placeColours(plugin: UniverseViewPlugin, e: Entity): ReturnType<typeof resolvePlaceColours> {
	const s = plugin.settings;
	return resolvePlaceColours({
		note: { color: e.color, color2: e.color2, iconColor: e.iconColor, style: e.colorStyle },
		kind: e.category ? s.kindColours?.[e.category] : undefined,
		setting: s.placeColours,
	});
}

/** Color for an entity: explicit color → first culture's color → type color. */
/** A colour as #rrggbb (what a colour picker takes), or undefined for anything else (a CSS variable, a name). */
export function toHex(c?: string): string | undefined {
	return c && /^#[0-9a-f]{6}$/i.test(c) ? c : c && /^#[0-9a-f]{3}$/i.test(c) ? "#" + [...c.slice(1)].map((x) => x + x).join("") : undefined;
}

/** What a colour picker for a note starts on: its own colour, else the one it is drawn in now. */
export function pickerColor(plugin: UniverseViewPlugin, e: Entity): string {
	return toHex(e.color) ?? toHex(entityColor(plugin, e)) ?? "#7c5cff";
}

export function entityColor(plugin: UniverseViewPlugin, e: Entity): string {
	if (e.color) return e.color;
	if (e.type === "place") {
		const own = placeColours(plugin, e).color;
		if (own) return own;
	}
	if (e.type === "culture") return hashColor(e.key);
	const c = e.cultures[0];
	if (c) return cultureColor(plugin, c.ref.key);
	return typeColorVar(e.type);
}

/** How long to rest on a "?" before its tip opens; set from the settings. */
export let helpDelayMs = 350;
export function setHelpDelay(ms: number) {
	helpDelayMs = Math.max(0, ms);
}

/**
 * A small "?" that explains something when you rest on it (or tab to it), instead of a paragraph of
 * help that's always in the way. Paragraphs are split by blank lines; `backticks` show as code.
 */
export function helpTip(parent: HTMLElement, text: string, delay?: number): HTMLElement {
	const q = el("span", { cls: "universeview-help", text: "?", attr: { tabindex: "0", role: "button" } }, parent);
	// Kept on the mark too, for where the mark itself can't go (a settings section's heading).
	q.dataset.help = text;
	let pop: HTMLElement | undefined;
	let timer = 0;
	const show = () => {
		window.clearTimeout(timer);
		timer = window.setTimeout(() => {
			pop?.remove();
			const box = el("div", { cls: "universeview-help-pop universeview-scope" }, activeDocument.body);
			pop = box;
			for (const para of text.split(/\n\s*\n/)) {
				const p = el("p", {}, box);
				for (const part of para.split(/(`[^`]+`)/)) {
					if (part.startsWith("`") && part.endsWith("`") && part.length > 1) el("code", { text: part.slice(1, -1) }, p);
					else if (part) p.append(activeDocument.createTextNode(part));
				}
			}
			const r = q.getBoundingClientRect();
			const w = box.offsetWidth;
			const h = box.offsetHeight;
			const below = r.bottom + 6 + h < window.innerHeight - 8;
			box.style.top = `${below ? r.bottom + 6 : Math.max(8, r.top - 6 - h)}px`;
			box.style.left = `${Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
			window.setTimeout(() => box.addClass("is-visible"), 16);
		}, delay ?? helpDelayMs);
	};
	const hide = () => {
		window.clearTimeout(timer);
		const box = pop;
		pop = undefined;
		box?.removeClass("is-visible");
		window.setTimeout(() => box?.remove(), 130);
	};
	q.addEventListener("mouseenter", show);
	q.addEventListener("mouseleave", hide);
	// Only when it was tabbed to: a dialog's first focus lands on its "?" by itself and must not open the help.
	q.addEventListener("focus", () => { if (q.matches(":focus-visible")) show(); });
	q.addEventListener("blur", hide);
	q.addEventListener("click", (evt) => evt.stopPropagation());
	return q;
}

/**
 * Who a title answers to and who holds it, as linked lines: "Under California › United States" and
 * "Held by James II · House Whitmore". Nothing for notes that aren't titles. Returns whether it added any.
 */
export function ownershipLines(plugin: UniverseViewPlugin, parent: HTMLElement, key: string, at?: number, cls = "universeview-owner"): boolean {
	const tree = plugin.realms(at);
	const node = tree.nodes.get(key);
	if (!node) return false;
	const link = (into: HTMLElement, r: { key: string; name: string; resolved?: boolean }) => {
		const a = el("a", { cls: "universeview-owner-link" + (r.resolved === false ? " is-unresolved" : ""), text: r.name }, into);
		if (r.resolved === false) return;
		bindHover(plugin, a, r.key, into);
		a.addEventListener("click", (evt) => openEntity(plugin, r.key, evt));
	};
	let added = false;
	const above: string[] = [];
	for (let k = node.under, i = 0; k && i < 20; k = tree.nodes.get(k)?.under, i++) above.push(k);
	if (above.length) {
		const row = el("div", { cls }, parent);
		el("span", { cls: "universeview-owner-key", text: "Under " }, row);
		above.forEach((k, i) => {
			if (i) el("span", { cls: "universeview-owner-sep", text: " › " }, row);
			link(row, { key: k, name: plugin.index.get(k)?.name ?? k });
		});
		added = true;
	}
	if (node.holder || node.house) {
		const row = el("div", { cls }, parent);
		el("span", { cls: "universeview-owner-key", text: "Held by " }, row);
		if (node.holder) link(row, node.holder);
		if (node.holder && node.house) el("span", { cls: "universeview-owner-sep", text: " · " }, row);
		if (node.house) link(row, node.house);
		if (node.ruler && node.ruler.key !== node.holder?.key) {
			el("span", { cls: "universeview-owner-sep", text: node.ownRuler ? " · ruled by " : " · answers to " }, row);
			link(row, node.ruler);
		}
		added = true;
	}
	return added;
}

export function openEntity(plugin: UniverseViewPlugin, key: string, evt?: MouseEvent | KeyboardEvent) {
	const file = plugin.app.vault.getAbstractFileByPath(key);
	if (!(file instanceof TFile)) return;
	const { workspace } = plugin.app;
	const mod = evt ? Keymap.isModEvent(evt) : false;
	let leaf: WorkspaceLeaf;
	if (mod || plugin.settings.openInNewTab) leaf = workspace.getLeaf(mod || "tab");
	else {
		// Never replace the UniverseView view itself: reuse the most recent note tab, or open a new one.
		const notes = workspace.getLeavesOfType("markdown");
		const recent = workspace.getMostRecentLeaf();
		leaf = notes.find((l) => l === recent) ?? notes[0] ?? workspace.getLeaf("tab");
	}
	void leaf.openFile(file).then(() => workspace.setActiveLeaf(leaf, { focus: true }));
}

/**
 * How long a first click waits for a second before it acts alone. Most systems count two clicks within 500ms as a
 * double-click; a shorter wait let a slower double-click do both (open the note, then centre on it).
 */
export const DOUBLE_CLICK_MS = 450;

/** The click that opens anything with a hover card in the inspector (see HoverCards), named for this computer. */
export const INSPECT_CLICK = Platform.isMacOS ? "Option-click" : "Alt+click";
/** Ctrl+click, or Cmd-click on a Mac: the click that opens a note or another dashboard. */
export const MOD_CLICK = Platform.isMacOS ? "Cmd-click" : "Ctrl+click";
/** Ctrl, or Cmd on a Mac: the key held with Z to undo inside a tool. */
export const MOD_KEY = Platform.isMacOS ? "Cmd" : "Ctrl";

/**
 * The shortcut that runs one of UniverseView's commands on this computer ("Ctrl + Alt + Z"), or "" when it has none:
 * the suggested shortcuts are off by default, and anyone can set their own in Settings → Hotkeys.
 */
export function keyFor(plugin: UniverseViewPlugin, id: string): string {
	const hotkeys = (plugin.app as unknown as { hotkeyManager?: { printHotkeyForCommand?(id: string): string } }).hotkeyManager;
	const shown = hotkeys?.printHotkeyForCommand?.(`${plugin.manifest.id}:${id}`);
	if (typeof shown === "string") return shown;
	const hk = plugin.actions.get(id)?.hotkeys?.[0];
	if (!hk) return "";
	const word = (m: string) => (m === "Mod" ? (Platform.isMacOS ? "⌘" : "Ctrl") : m === "Alt" ? (Platform.isMacOS ? "⌥" : "Alt") : m === "Shift" ? (Platform.isMacOS ? "⇧" : "Shift") : m === "Ctrl" ? (Platform.isMacOS ? "⌃" : "Ctrl") : m);
	return [...hk.modifiers.map(word), hk.key.toUpperCase()].join(Platform.isMacOS ? "" : "+");
}

/** " (Ctrl+Alt+Z)" after a label, or nothing when the command has no shortcut here. */
export function keyNote(plugin: UniverseViewPlugin, id: string): string {
	const k = keyFor(plugin, id);
	return k ? ` (${k})` : "";
}

/**
 * Separates single from double clicks so a double-click does only the double action. `pressed` runs at once on the
 * first click (to mark what was clicked), so the wait for a possible second click never looks like nothing happened.
 */
export function clickOrDouble(target: Element, single: (evt: MouseEvent) => void, double: (evt: MouseEvent) => void, guard: () => boolean = () => false, pressed?: (evt: MouseEvent) => void) {
	let timer = 0;
	target.addEventListener("click", (evt: MouseEvent) => {
		// Alt+click belongs to the inspector (HoverCards takes it first).
		if (guard() || evt.altKey) return;
		window.clearTimeout(timer);
		// The second click of a double-click: the dblclick event right after it does the work.
		if (evt.detail > 1) return;
		pressed?.(evt);
		timer = window.setTimeout(() => single(evt), DOUBLE_CLICK_MS);
	});
	target.addEventListener("dblclick", (evt: MouseEvent) => {
		window.clearTimeout(timer);
		evt.preventDefault();
		evt.stopPropagation();
		if (!guard() && !evt.altKey) double(evt);
	});
}

/**
 * Resting the pointer on an item shows UniverseView's hover card; with Ctrl/Cmd held it triggers
 * Obsidian's Page Preview (and Hover Editor, if installed) instead.
 */
/** `key` may be a function, for targets whose note changes (a map area shown as its realm when zoomed out). */
export function bindHover(plugin: UniverseViewPlugin, target: Element, key: string | (() => string), hoverParent: { hoverPopover: unknown } | HTMLElement) {
	plugin.hoverCards?.attach(target, key);
	// What the tie lines find it by.
	(target as Keyed).uvKey = key;
	target.setAttribute("data-uv-k", "");
	target.addEventListener("mouseover", (evt) => {
		plugin.app.workspace.trigger("hover-link", {
			event: evt,
			source: HOVER_SOURCE,
			hoverParent,
			targetEl: target,
			linktext: (typeof key === "function" ? key() : key).replace(/\.md$/, ""),
			sourcePath: "",
		});
	});
}

export interface EntityMenuOptions {
	/** The main thing to do with it where it was clicked (edit a territory, say), right under the note's own items. */
	top?: (menu: Menu) => void;
	/** Tools for it in this view (plan a journey, paint a territory…), after the other views. */
	extra?: (menu: Menu) => void;
	/** What is used now and then, folded into one "More" entry after Show in and Find out. */
	more?: (menu: Menu) => void;
	/** Removing things: always last, set apart, in red. */
	danger?: (menu: Menu) => void;
	/** Rename and Delete note for a folder's own note too (the tree, when it lists it as a plain file). Elsewhere they are left out: the file explorer keeps the folder and its note in step. */
	folderNoteToo?: boolean;
}

/** A notice that does something when its message is clicked (open the file just saved, copy a link). */
export function clickNotice(message: string, duration: number, onClick: () => void): Notice {
	// The whole notice runs it, padding included: a click there closes the notice too.
	const notice = new Notice(message, duration);
	notice.containerEl.addEventListener("click", onClick);
	return notice;
}

/**
 * Long explanations under a setting's name clutter the page: each one moves behind a "?" beside the name, and shows
 * when the pointer rests on the "?" or on the name itself. Short ones, and any with a link or control in them, stay.
 * (Obsidian's settings search reads the definitions, so a hidden description is still searched.)
 */
export function tuckDescriptions(root: HTMLElement, max = 64) {
	for (const desc of Array.from(root.querySelectorAll<HTMLElement>(".setting-item-info > .setting-item-description"))) {
		if (desc.hasClass("is-tucked") || desc.querySelector("a, button, input, select, textarea")) continue;
		const name = desc.parentElement?.querySelector<HTMLElement>(":scope > .setting-item-name");
		if (!name) continue;
		const copy = desc.cloneNode(true) as HTMLElement;
		copy.querySelectorAll("code").forEach((c) => c.replaceWith(`\`${c.textContent ?? ""}\``));
		const text = (copy.textContent ?? "").trim();
		if (text.length <= max) continue;
		desc.addClass("is-tucked");
		const q = helpTip(name, text);
		// The name opens it too, so the whole label is the target.
		name.addClass("has-tucked-help");
		name.addEventListener("mouseenter", () => q.dispatchEvent(new Event("mouseenter")));
		name.addEventListener("mouseleave", () => q.dispatchEvent(new Event("mouseleave")));
	}
}

/** Copies a link to a note, written the way Obsidian writes one (short when the name is unique, with the folder when not). */
export function copyLink(plugin: UniverseViewPlugin, key: string) {
	const file = plugin.app.vault.getAbstractFileByPath(key);
	if (!(file instanceof TFile)) return;
	const link = plugin.app.fileManager.generateMarkdownLink(file, "");
	void navigator.clipboard?.writeText(link).then(() => new Notice(createFragment((f) => {
		icon(f.createSpan({ cls: "uv-tick" }), "check");
		f.append(`Copied ${link}`);
	})));
}

/** A menu entry in red, for removing things. */
export function warningItem(menu: Menu, title: string, iconName: string, run: () => void) {
	menu.addItem((i) => {
		i.setTitle(title).setIcon(iconName).onClick(run);
		(i as unknown as { setWarning?: (w: boolean) => void }).setWarning?.(true);
	});
}

/** Asks for a new name for a note or folder and renames it in place: links follow, and Undo puts it back. */
export function renamePrompt(plugin: UniverseViewPlugin, path: string) {
	const target = plugin.app.vault.getAbstractFileByPath(path);
	if (!target) return;
	const base = target instanceof TFile ? target.basename : target.name;
	new TextPrompt(plugin, `Rename ${base}`, base, (value) => {
		const name = value.trim().replace(/[\\/:*?"<>|#^[\]]/g, "-");
		if (!name || name === base) return;
		const dir = target.parent && !target.parent.isRoot() ? `${target.parent.path}/` : "";
		void plugin.renameFile(target, `${dir}${name}${target instanceof TFile ? `.${target.extension}` : ""}`, `Rename ${base}`);
	}, "", "Rename").open();
}

/** Deleting asks first, and goes to the trash the way Obsidian is set to; a note can also be brought back with Undo. */
export function deletePrompt(plugin: UniverseViewPlugin, path: string) {
	const target = plugin.app.vault.getAbstractFileByPath(path);
	if (!target) return;
	const what = target instanceof TFile ? target.basename : target.name;
	new ConfirmPrompt(plugin, `Delete ${what}?`, target instanceof TFolder ? "The folder and everything in it goes to the trash." : "It goes to the trash.", "Delete", () => void (target instanceof TFile ? plugin.trashNote(target, `Delete ${what}`) : plugin.app.fileManager.trashFile(target))).open();
}

/** Puts UniverseView's theme on a menu: a bare Obsidian menu sits outside it. */
function themeMenu(menu: Menu): Menu {
	(menu as unknown as { dom?: HTMLElement }).dom?.addClass("universeview-scope", "uv-menu");
	return menu;
}

/** Every menu UniverseView opens comes from here, so none of them is left in another look. */
export function uvMenu(): Menu {
	return themeMenu(new Menu());
}

/**
 * A menu entry that opens a submenu. Where Obsidian has no submenus, its items are listed flat, each titled
 * "<flatPrefix>: <title>", so nothing is lost and nothing reads the same as something else.
 */
export function addSubmenu(menu: Menu, title: string, iconName: string, build: (m: Menu) => void, flatPrefix?: string, section?: string) {	const native = typeof (MenuItem.prototype as unknown as { setSubmenu?: unknown }).setSubmenu === "function";
	if (native) {
		let sub: Menu | undefined;
		menu.addItem((i) => {
			i.setTitle(title).setIcon(iconName);
			if (section) i.setSection(section);
			sub = (i as unknown as { setSubmenu: () => Menu }).setSubmenu();
		});
		if (sub) {
			themeMenu(sub);
			build(sub);
		}
		return;
	}
	const prefix = flatPrefix ?? title;
	const flat = Object.create(menu) as Menu;
	flat.addItem = (cb) =>
		menu.addItem((i) => {
			if (section) i.setSection(section);
			cb(i);
			// The title the caller set gets the heading put in front of it.
			const titleEl = (i as unknown as { titleEl?: HTMLElement }).titleEl;
			if (titleEl?.textContent) titleEl.textContent = `${prefix}: ${titleEl.textContent}`;
		});
	build(flat);
}

type Shortcut = [title: string, icon: string, run: () => void];

/**
 * What can be done with a note, in two kinds that were once mixed in one long list: the views it can be shown in
 * ("Show in"), and the questions it can answer ("Find out"). Every menu that offers them uses this, so the words
 * and icons are the same everywhere.
 */
export function entityShortcuts(plugin: UniverseViewPlugin, e: Entity): { views: Shortcut[]; asks: Shortcut[] } {
	const key = e.key;
	const views: Shortcut[] = [];
	if (e.start || e.end || e.type === "person" || e.type === "culture") views.push(["Timeline", "calendar-range", () => void plugin.openTimeline({ focus: key })]);
	if (e.type === "person") views.push(["Family tree", "git-fork", () => void plugin.openFamilyTree(key)]);
	if (e.type === "culture") views.push(["Lineage", "git-branch", () => void plugin.openLineage(key)]);
	if (e.type === "culture") views.push(["Organisation", "network", () => void plugin.openOrgChart(key)]);
	if (e.type === "place" || e.type === "map" || e.places.length || e.birthPlace) views.push(["Map", "map", () => void plugin.openMap(key)]);
	views.push(["Connections", "waypoints", () => void plugin.openNetwork(key)]);
	views.push(["Library", "panels-top-left", () => void plugin.openDashboard(key)]);
	const asks: Shortcut[] = [];
	if (e.type === "person") asks.push([`How is ${e.name.split(" ")[0]} related to…`, "git-compare", () => plugin.openKinship(key)]);
	if (e.type === "person" || e.type === "culture") asks.push(["Line of succession", "crown", () => plugin.openSuccession(key)]);
	if (e.type === "event") asks.push(["Why did this happen?", "git-pull-request-arrow", () => plugin.openCauses(key)]);
	return { views, asks };
}

/** The combined Explore submenu (Show in + Find out) of {@link entityShortcuts}, added to a menu. */
export function addShortcutMenus(menu: Menu, plugin: UniverseViewPlugin, e: Entity, section?: string) {
	const { views, asks } = entityShortcuts(plugin, e);
	if (!views.length && !asks.length) return;
	addSubmenu(menu, "Explore", "compass", (m) => {
		views.forEach(([t, ic, run]) => m.addItem((i) => i.setTitle(t).setIcon(ic).onClick(run)));
		if (views.length && asks.length) m.addSeparator();
		asks.forEach(([t, ic, run]) => m.addItem((i) => i.setTitle(t).setIcon(ic).onClick(run)));
	}, "Explore", section);
}

/**
 * The right-click menu for a note anywhere in UniverseView, in the same order everywhere: its name;
 * Inspect & Open note; Note actions submenu (Open beside, Copy link, Rename…); what this view does;
 * Explore (Show in + Find out); this view's tools; and, set apart at the bottom, anything that removes.
 */
export function showEntityMenu(plugin: UniverseViewPlugin, key: string, evt: MouseEvent, opts: EntityMenuOptions = {}) {
	const e = plugin.index.get(key);
	const menu = uvMenu();
	// Renaming and deleting, as the file tree does, for any note that is a file here.
	const file = plugin.app.vault.getAbstractFileByPath(key);
	const ownFile = file instanceof TFile && (opts.folderNoteToo || !isFolderNote(file));
	if (e) {
		menu.addItem((i) => {
			i.setTitle(`${e.name}${e.category ? ` · ${kindLabel(e.category)}` : ""}`).setIcon(TYPE_ICONS[e.type] ?? "file").setDisabled(true);
			(i as unknown as { setIsLabel?: (v: boolean) => void }).setIsLabel?.(true);
		});
		menu.addItem((i) => i.setTitle("Inspect").setIcon("panel-right").onClick(() => void plugin.inspect(key)));
		const reveal = revealState(e);
		if (reveal) menu.addItem((i) => i.setTitle(reveal === "reveal" ? "Reveal to players" : "Hide from players again").setIcon(reveal === "reveal" ? "stamp" : "eye-off").onClick(() => void setRevealed(plugin, e, reveal === "reveal")));
		if (e.start) menu.addItem((i) => i.setTitle("Meanwhile…").setIcon("history").onClick(() => new MeanwhileModal(plugin, key).open()));
		menu.addItem((i) => i.setTitle("Open note").setIcon("file-text").onClick(() => openEntity(plugin, key)));
		if (e.type === "place") innerMapItems(plugin, menu, e);
		addSubmenu(menu, "Note", "file-cog", (m) => {
			m.addItem((i) =>
				i.setTitle("Open beside").setIcon("columns-2").onClick(() => {
					const f = plugin.app.vault.getAbstractFileByPath(key);
					if (f instanceof TFile) void plugin.app.workspace.getLeaf("split").openFile(f);
				}),
			);
			m.addItem((i) => i.setTitle("Copy link").setIcon("link").onClick(() => copyLink(plugin, key)));
			if (ownFile) m.addItem((i) => i.setTitle("Rename…").setIcon("pencil").onClick(() => renamePrompt(plugin, key)));
		});
		if (opts.top) {
			menu.addSeparator();
			opts.top(menu);
		}
		menu.addSeparator();
		addShortcutMenus(menu, plugin, e);
		if (opts.more) addSubmenu(menu, "More", "ellipsis", opts.more);
	} else {
		const name = plugin.index.ghostName(key) ?? (key.startsWith("?") ? key.slice(1) : key);
		menu.addItem((i) =>
			i.setTitle(`Create note "${name}"`).setIcon("file-plus").onClick(() => plugin.createEntityPrompt({ name })),
		);
	}
	if (opts.extra) {
		menu.addSeparator();
		opts.extra(menu);
	}
	if (opts.danger || ownFile) menu.addSeparator();
	opts.danger?.(menu);
	// A menu with its own remove item (an area, a pin, a route) keeps to it: deleting the whole note from there is a trap.
	if (ownFile && !opts.danger) warningItem(menu, "Delete note…", "trash-2", () => deletePrompt(plugin, key));
	menu.showAtMouseEvent(evt);
}
/** Makes a clickable element that isn't a real button reachable with Tab and pressed with Enter or Space. */
export function pressWithKeys(b: HTMLElement): HTMLElement {
	b.tabIndex = 0;
	if (!b.getAttribute("role")) b.setAttribute("role", "button");
	b.addEventListener("keydown", (evt) => {
		if (evt.key !== "Enter" && evt.key !== " ") return;
		evt.preventDefault();
		evt.stopPropagation();
		b.click();
	});
	return b;
}

export function iconButton(parent: HTMLElement, iconName: string, label: string, onClick: (evt: MouseEvent) => void, cls = ""): HTMLElement {
	const b = el("div", { cls: `clickable-icon universeview-icon-btn ${cls}`.trim() }, parent);
	b.setAttribute("aria-label", label);
	// Reachable with Tab and pressed with Enter or Space, like a real button; a menu it opens shows under it.
	b.setAttribute("role", "button");
	b.tabIndex = 0;
	icon(b, iconName);
	b.addEventListener("click", (evt) => {
		evt.preventDefault();
		onClick(evt);
	});
	b.addEventListener("keydown", (evt) => {
		if (evt.key !== "Enter" && evt.key !== " ") return;
		evt.preventDefault();
		const r = b.getBoundingClientRect();
		onClick(new MouseEvent("click", { clientX: r.left, clientY: r.bottom }));
	});
	return b;
}

export function dropdown(parent: HTMLElement, options: [string, string][], value: string, onChange: (v: string) => void, label?: string): HTMLSelectElement {
	const s = el("select", { cls: "dropdown universeview-select" }, parent);
	if (label) s.setAttribute("aria-label", label);
	for (const [v, text] of options) {
		const o = el("option", { text }, s);
		o.value = v;
	}
	s.value = value;
	s.addEventListener("change", () => onChange(s.value));
	return s;
}

/** Marks an on/off button as on or off: filled when on, for sight and for screen readers. */
export function setPressed(b: HTMLElement, on: boolean) {
	b.toggleClass("is-active", on);
	b.setAttribute("aria-pressed", String(on));
}

/** The five levels of importance, with the words the quick creator and the timeline filter use. */
export const IMPORTANCE_LEVELS: [number, string, string][] = [
	[1, "Footnote", "Only shows when the timeline is fully zoomed in or unfiltered."],
	[2, "Minor", "Shown when you are zoomed in."],
	[3, "Normal", "The default: shown unless you filter the timeline down."],
	[4, "Major", "Stays visible when the timeline is filtered or zoomed out."],
	[5, "Key event", "Always stays: it counts as common knowledge once it has happened."],
];

/** Five named steps in place of a bare 1–5 slider: the level is named, the default is marked, and each step says what it does on hover. */
export function importanceControl(parent: HTMLElement, value: number, onChange: (v: number) => void): HTMLElement {
	const box = el("div", { cls: "universeview-importance", attr: { role: "radiogroup", "aria-label": "Importance" } }, parent);
	const buttons: [number, HTMLElement][] = [];
	const show = (v: number) => {
		for (const [n, b] of buttons) {
			b.toggleClass("is-active", n === v);
			b.setAttribute("aria-checked", String(n === v));
		}
	};
	for (const [n, name, tip] of IMPORTANCE_LEVELS) {
		const b = el("button", { cls: "universeview-importance-step", attr: { role: "radio", "aria-label": `${name}: ${tip}`, title: `${name}: ${tip}` } }, box);
		el("span", { cls: "universeview-importance-num", text: String(n) }, b);
		el("span", { text: name }, b);
		b.addEventListener("click", () => {
			show(n);
			onChange(n);
		});
		buttons.push([n, b]);
	}
	show(Math.round(value) || 3);
	return box;
}

/** What a toolbar switch does, added to its tooltip. */
const CHIP_TIPS: Record<string, string> = {
	"Linked": "Follow the other panels: this one shows whatever they are focused on",
	"Lock layout": "Stop the dashboard's panels being moved or resized",
	"UniverseView notes only": "Hide notes UniverseView does not use",
	"Move together": "Pan and zoom both maps as one",
};

export function toggleChip(parent: HTMLElement, label: string, iconName: string, value: boolean, onChange: (v: boolean) => void): HTMLElement {
	const chip = el("button", { cls: "universeview-chip is-toggle", title: label }, parent);
	const ic = el("span", { cls: "universeview-chip-icon" }, chip);
	icon(ic, iconName);
	el("span", { text: label }, chip);
	// A check mark that slides in when the chip is on.
	const check = el("span", { cls: "universeview-chip-check" }, chip);
	icon(check, "check");
	const sync = (v: boolean) => {
		setPressed(chip, v);
		chip.setAttribute("aria-label", `${label}: ${v ? "on" : "off"}${CHIP_TIPS[label] ? `. ${CHIP_TIPS[label]}` : ""}`);
	};
	sync(value);
	chip.addEventListener("click", () => {
		value = !value;
		sync(value);
		onChange(value);
	});
	return chip;
}

/** Reads a numeric CSS variable (set via Style Settings) with a fallback. */
export function cssNumber(elm: Element, name: string, fallback: number): number {
	const v = parseFloat(getComputedStyle(elm).getPropertyValue(name));
	return Number.isFinite(v) && v > 0 ? v : fallback;
}

export function emptyState(parent: HTMLElement, iconName: string, title: string, body: string, action?: { label: string; onClick: () => void }) {
	const box = el("div", { cls: "universeview-empty" }, parent);
	const ic = el("div", { cls: "universeview-empty-icon" }, box);
	icon(ic, iconName);
	el("div", { cls: "universeview-empty-title", text: title }, box);
	el("div", { cls: "universeview-empty-body", text: body }, box);
	if (action) {
		const b = el("button", { cls: "mod-cta", text: action.label }, box);
		b.addEventListener("click", action.onClick);
	}
	return box;
}

export function resourceUrl(plugin: UniverseViewPlugin, pathOrUrl: string | undefined): string | undefined {
	if (!pathOrUrl) return undefined;
	if (/^https?:\/\//.test(pathOrUrl)) return pathOrUrl;
	const f = plugin.app.vault.getAbstractFileByPath(pathOrUrl);
	return f instanceof TFile ? plugin.app.vault.getResourcePath(f) : undefined;
}

/** Two letters for a name with no picture: its first and last capitalised words ("Henry VII Tudor" → HT), leaving out anything in brackets. */
export function initials(name: string): string {
	const parts = name.replace(/\(.*?\)/g, "").trim().split(/\s+/).filter((p) => /^[A-Za-zÀ-ɏ]/.test(p));
	const sig = parts.filter((p) => p[0] === p[0].toUpperCase());
	const use = sig.length ? sig : parts;
	return ((use[0]?.[0] ?? "?") + (use.length > 1 ? use[use.length - 1][0] : "")).toUpperCase();
}

/**
 * Brings a view's names up to date after it changed what it shows: Obsidian's updateHeader renames the tab, but
 * the header line above the view keeps the old title unless it is set too.
 */
export function retitle(view: { leaf: WorkspaceLeaf; getDisplayText(): string }) {
	(view.leaf as unknown as { updateHeader?: () => void }).updateHeader?.();
	(view as unknown as { titleEl?: HTMLElement }).titleEl?.setText(view.getDisplayText());
}
