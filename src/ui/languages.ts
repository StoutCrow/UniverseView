import { Menu, Notice, TFile } from "obsidian";
import type UniverseViewPlugin from "../main";
import type { Entity } from "../types";
import { el, emptyState, icon, uvMenu } from "../render/common";
import { tileSet } from "./tileset";
import { FANTASY_LISTS, splitBases, styleFromId, styleId } from "../language/styletiles";
import { groupKind } from "../render/houses";
import { chainOf } from "../index/realms";
import { nameBases } from "../language/markov";
import { namesInStyle, readStyle, styleLabel, styleProps, type NamingStyle } from "../language/style";

/**
 * The Languages module: a naming style for each language (or any society): names that sound like one of the Fantasy
 * Map Generator's name lists (Elven, Nordic…), or an invented language of its own. "Name ideas" then speaks it.
 */

export const LANGUAGES_MODULE = "languages";

/** A society's naming style: its own, else the first language it belongs to that has one. */
export function styleOf(p: UniverseViewPlugin, e: Entity | undefined): NamingStyle | null {
	if (!e) return null;
	const own = readStyle(e.props);
	if (own) return own;
	for (const m of e.cultures) {
		const g = p.index.get(m.ref.key);
		const s = g && groupKind(p, g) === "language" ? readStyle(g.props) : null;
		if (s) return s;
	}
	return null;
}

/**
 * A dice for a place's name box: a name in the language of `land` (its own style, else its cultures', else
 * the nearest liege's), skipping names a note already has. Undefined when the Languages module is off.
 */
export function placeNameDice(p: UniverseViewPlugin, land: () => Entity | undefined, at?: number): (() => string | undefined) | undefined {
	if (!p.moduleOn(LANGUAGES_MODULE)) return undefined;
	return () => {
		const e = land();
		const tree = e && p.realms(at);
		const keys = e ? (tree?.nodes.has(e.key) ? chainOf(tree, e.key).reverse() : [e.key]) : [];
		for (const k of keys) {
			const s = styleOf(p, p.index.get(k));
			if (!s) continue;
			const names = namesInStyle(s, 5, Math.random, "place");
			return names.find((n) => !p.index.findByName(n)) ?? names[0];
		}
		new Notice(e ? `No language for ${e.name} yet: give it or its realm a naming style in Languages.` : "Pick the land it's inside to name it in that land's language.");
		return undefined;
	};
}

/** A dice button after a name box: fills it with `roll`'s name. */
export function diceButton(parent: HTMLElement, input: HTMLInputElement, roll: () => string | undefined, onFill?: () => void) {
	const b = el("button", { cls: "clickable-icon uv-name-dice", attr: { "aria-label": "Name idea", type: "button" } }, parent);
	icon(b, "dices");
	b.addEventListener("click", (evt) => {
		evt.preventDefault();
		const n = roll();
		if (!n) return;
		input.value = n;
		onFill?.();
		input.focus();
	});
	return b;
}

/** Writes a note's naming style (undoable); `null` removes it. */
export async function setStyle(p: UniverseViewPlugin, e: Entity, s: NamingStyle | null) {
	const file = p.app.vault.getAbstractFileByPath(e.path);
	if (!(file instanceof TFile)) return;
	await p.editFrontmatter(file, (f) => {
		for (const [k, v] of Object.entries(styleProps(s))) {
			if (v === null) delete f[k];
			else f[k] = v;
		}
	}, s ? `Naming style for ${e.name}` : `Remove ${e.name}'s naming style`);
}

/** A new invented language's seed. */
const newSeed = () => Math.floor(Math.random() * 1e6);

/** A menu of styles: a new invented language, or a name list (real-world ones, then fantasy ones). */
export function styleMenu(evt: MouseEvent, onPick: (s: NamingStyle | null) => void, current?: NamingStyle | null) {
	const menu = uvMenu();
	menu.addItem((i) => i.setTitle("An invented language").setIcon("sparkles").onClick(() => onPick({ kind: "invented", seed: newSeed() })));
	const lists = nameBases();
	const group = (title: string, fantasy: boolean) => menu.addItem((i) => {
		i.setTitle(title).setIcon("list");
		const sub = (i as unknown as { setSubmenu?: () => Menu }).setSubmenu?.();
		lists.forEach((b, k) => {
			if (FANTASY_LISTS.has(b.name) === fantasy) (sub ?? menu).addItem((j) => j.setTitle(`Sounds like ${b.name}`).setChecked(current?.kind === "list" && current.base === k).onClick(() => onPick({ kind: "list", base: k })));
		});
	});
	group("Real-world sounds", false);
	group("Fantasy sounds", true);
	if (current) menu.addItem((i) => i.setTitle("No naming style").setIcon("x").onClick(() => onPick(null)));
	menu.showAtMouseEvent(evt);
}

/** Name chips: a click copies the name. */
function sampleNames(parent: HTMLElement, names: string[]) {
	const grid = el("div", { cls: "universeview-names-grid" }, parent);
	for (const n of names) {
		const chip = el("button", { cls: "universeview-name-chip universeview-name-text", text: n, attr: { title: "Copy" } }, grid);
		chip.addEventListener("click", () => {
			void navigator.clipboard?.writeText(n);
			new Notice(`Copied “${n}”`);
		});
	}
}

/** Languages whose style tiles are open. */
const openStyles = new Set<string>();

/** The tiles that pick how a language sounds. */
function styleTiles(parent: HTMLElement, current: NamingStyle | null, pick: (s: NamingStyle | null) => void) {
	const { real, fantasy } = splitBases(nameBases().map((b) => b.name));
	const now = styleId(current);
	const group = (label: string, tiles: [string, string, string][]) => {
		el("div", { cls: "uv-language-label", text: label }, parent);
		tileSet(parent, tiles, now, (id) => pick(styleFromId(id, newSeed())), { label });
	};
	group("Invented", [["invented", "A language of its own", "An invented language: new sounds, kept with its seed"]]);
	group("Real-world sounds", real.map(([k, n]) => [`list:${k}`, n, `Sounds like ${n}`]));
	group("Fantasy sounds", fantasy.map(([k, n]) => [`list:${k}`, n, `Sounds like ${n}`]));
	if (current) group("None", [["", "No naming style", "Take the naming style off"]]);
}

/** The module's page: every language (and any society with a style) as a card of names it makes, and tiles to change how it sounds. */
export function renderLanguages(p: UniverseViewPlugin, host: HTMLElement) {
	host.empty();
	const redraw = () => renderLanguages(p, host);
	const langs = p.index.all("culture").filter((c) => groupKind(p, c) === "language" || readStyle(c.props)).sort((a, b) => a.name.localeCompare(b.name));
	if (!langs.length) {
		emptyState(host, "languages", "No languages yet", "Language notes (a society of the kind language) show here, each with names in its own style.");
		return;
	}
	const list = el("div", { cls: "uv-languages" }, host);
	for (const g of langs) {
		const s = readStyle(g.props);
		const card = el("div", { cls: "uv-language-card" }, list);
		const head = el("div", { cls: "uv-language-head" }, card);
		el("span", { cls: "uv-language-name", text: g.name }, head);
		if (s) el("span", { cls: "uv-language-sound", text: styleLabel(s) }, head);
		// The tiles stay folded until asked for, also for a language with no style yet (they are a wall of about forty).
		const choosing = openStyles.has(g.key);
		const change = el("button", { cls: "uv-language-style", text: choosing ? "Done" : s ? "Change how it sounds" : "Choose how it sounds", attr: { "aria-expanded": String(choosing) } }, head);
		change.addEventListener("click", () => {
			if (!openStyles.delete(g.key)) openStyles.add(g.key);
			redraw();
		});
		if (s?.kind === "invented") {
			const again = el("button", { cls: "clickable-icon", attr: { "aria-label": "New sounds (another invented language)" } }, head);
			icon(again, "dices");
			again.addEventListener("click", () => void setStyle(p, g, { kind: "invented", seed: newSeed() }).then(() => window.setTimeout(redraw, 300)));
		}
		if (!s) el("div", { cls: "uv-language-hint", text: "Give it a style to see names in it, and to use it in Name ideas." }, card);
		if (choosing) {
			styleTiles(card, s, (next) => {
				openStyles.delete(g.key);
				void setStyle(p, g, next).then(() => window.setTimeout(redraw, 300));
			});
		}
		if (!s) continue;
		for (const [kind, label] of [["person", "People"], ["place", "Places"]] as const) {
			el("div", { cls: "uv-language-label", text: label }, card);
			sampleNames(card, namesInStyle(s, 3, Math.random, kind));
		}
	}
}