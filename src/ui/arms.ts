import { Modal, Notice, Setting, TFile, setIcon } from "obsidian";
import type UniverseViewPlugin from "../main";
import type { Entity } from "../types";
import { valueLink, valueAt } from "../index/renames";
import { EMBLEM_CHOICE_KEY, LOGO_KEYS, emblemOrder, type EmblemChoice } from "../index/emblems";
export { EMBLEM_CHOICE_KEY, LOGO_KEYS, emblemOrder, type EmblemChoice };
import { MOD_KEY, cultureColor, el, emptyState, helpTip, icon, resourceUrl, svg, uvMenu } from "../render/common";
import { GROUP_KINDS, groupKind } from "../render/houses";
import { ARMORIA_KEYS, ARMS_KEYS, readArms, toCoa } from "../render/heraldry";
import type { Charge, Coa, Ordinary } from "../armoria/types";
import { DEFAULT_COLORS, divisions, lines, patterns } from "../armoria/data";
import { ordinaries } from "../armoria/ordinaries";
import { shields } from "../armoria/shields";
import { charges, chargeSets } from "../armoria/chargedata";
import { chargeCredit, isCharge, normalizeCoa, renderCoa } from "../armoria/render";
import { generate, sizeFor } from "../armoria/generate";
import { chargeAt, copyCentre, fromShield, placesOf, toShield } from "../armoria/forge";
import { nameMatches, sortGroupKeys } from "../index/emblemgroups";
import { exportAll, exportEmblem, exportFolder, type ExportFormat } from "./armsexport";
import { panelSection, panelTile } from "./toolpanel";
import { LIGHTS, LIGHT_NAMES, emblemStyle, onEmblemStyle, setEmblemTheme, type EmblemRender, type EmblemStyle } from "../armoria/themes";
import { allDocuments } from "./windows";
import { EntityPickerModal, pickLogo } from "./suggest";

// A theme change redraws every shield on screen in the new colours.
onEmblemStyle(() => {
	for (const doc of allDocuments()) {
		doc.querySelectorAll("image[data-uv-coa]").forEach((img) => {
			const coa = normalizeCoa(JSON.parse(img.getAttribute("data-uv-coa") ?? "null"));
			if (coa) img.setAttribute("href", armsUrl(coa));
		});
	}
});

/** The modules' ids: switched off, no shield (or flag) is drawn anywhere. */
export const ARMS_MODULE = "arms";
export const FLAGS_MODULE = "flags";

/** A coat of arms, or a flag: the same Armoria design, on a shield or on a flag's shape. */
export type EmblemKind = "arms" | "flag";

/** Where each kind keeps its design. */
export const FLAG_KEY = "flag-coa";
const keyOf = (kind: EmblemKind) => (kind === "flag" ? FLAG_KEY : ARMORIA_KEYS.coa);

/** The shapes a flag can take (Armoria's banner set), the first being a new flag's. */
export const FLAG_SHAPES = ["flag", "banner", "gonfalon", "pennon", "pennant", "guidon", "dovetail"];

/** What is drawn for a society's arms or flag: its design, or a picture of it. */
export interface ShownArms {
	kind?: EmblemKind;
	coa?: Coa;
	imageUrl?: string;
	/** `arms-image:` as written, when a picture is set. */
	image?: string;
}

/** A society's design: `arms-coa:` (or `flag-coa:`); for arms, else the older simple properties as one. */
export function coaOf(p: UniverseViewPlugin, e: Entity, kind: EmblemKind = "arms"): Coa | null {
	const own = normalizeCoa(e.props[keyOf(kind)]);
	if (own || kind === "flag") return own;
	const simple = readArms(e.props, e.color ?? cultureColor(p, e.key));
	return simple ? normalizeCoa(toCoa(simple)) : null;
}

/** A society's coat of arms, when it has one and the module is on. */
export function armsOf(p: UniverseViewPlugin, e: Entity | undefined): ShownArms | null {
	if (!e || !p.moduleOn(ARMS_MODULE)) return null;
	const image = readArms(e.props)?.image;
	if (image) {
		const file = p.app.metadataCache.getFirstLinkpathDest(image, e.path);
		const imageUrl = /^https?:\/\//.test(image) ? image : file ? resourceUrl(p, file.path) : undefined;
		if (imageUrl) return { kind: "arms", image, imageUrl, coa: coaOf(p, e) ?? undefined };
	}
	const coa = coaOf(p, e);
	return coa ? { kind: "arms", coa } : null;
}

/** Whether a note may have a flag: a realm (a society of that kind, or a land ruled as one in the realm tree). */
export function flies(p: UniverseViewPlugin, e: Entity): boolean {
	if (e.props[FLAG_KEY]) return true;
	if (e.type === "culture") return groupKind(p, e) === "realm";
	return e.type === "place" && p.realms().nodes.get(e.key)?.nature === "realm";
}

/**
 * The flag a `flags:` row names: a link to a note (its own flag design, else its arms) or to an image file. The row's
 * value is just a name, written like a `names:` row, so no new row format.
 */
function namedFlag(p: UniverseViewPlugin, e: Entity, raw: string): ShownArms | null {
	const name = valueLink(raw);
	const target = p.index.findByName(name);
	if (target) {
		const flag = coaOf(p, target, "flag");
		if (flag) return { kind: "flag", coa: flag };
		const arms = coaOf(p, target);
		return arms ? { kind: "arms", coa: arms } : null;
	}
	const file = p.app.metadataCache.getFirstLinkpathDest(name, e.path);
	const imageUrl = /^https?:\/\//.test(name) ? name : file ? resourceUrl(p, file.path) : undefined;
	return imageUrl ? { kind: "flag", image: name, imageUrl } : null;
}

/**
 * A realm's flag, when it has one and the Flags module is on. With a day, the `flags:` row that applies on it names the
 * flag shown; with no row for that day (or no day) it is the note's own `flag-coa:`, as before.
 */
export function flagOf(p: UniverseViewPlugin, e: Entity | undefined, at?: number): ShownArms | null {
	if (!e || !p.moduleOn(FLAGS_MODULE)) return null;
	const dated = at === undefined ? undefined : valueAt(e.flags, at);
	const named = dated ? namedFlag(p, e, dated) : null;
	if (named) return named;
	const coa = coaOf(p, e, "flag");
	return coa ? { kind: "flag", coa } : null;
}


/** A note's logo (or sigil, crest, emblem picture), drawn like a pictured coat of arms. */
export function logoOf(p: UniverseViewPlugin, e: Entity): ShownArms | null {
	const imageUrl = resourceUrl(p, e.logo);
	return e.logo && imageUrl ? { kind: "arms", image: e.logo, imageUrl } : null;
}

/** What stands for a note in small: its choice (`shown-emblem:`), else as `emblemOrder` says. */
export function emblemOf(p: UniverseViewPlugin, e: Entity | undefined, at?: number): ShownArms | null {
	if (!e) return null;
	const ruled = e.type === "culture" && groupKind(p, e) === "realm";
	for (const k of emblemOrder(e.props[EMBLEM_CHOICE_KEY], e.type, ruled)) {
		const shown = k === "arms" ? armsOf(p, e) : k === "flag" ? flagOf(p, e, at) : logoOf(p, e);
		if (shown) return shown;
	}
	return null;
}

/**
 * A person's crest: the coat of arms of the first house they belong to that has one, worn as a small badge on
 * their picture (inspector, cards), so you see whose house they are at a glance. Null for anyone else.
 */
export function crestOf(p: UniverseViewPlugin, e: Entity | undefined): ShownArms | null {
	if (e?.type !== "person" || !p.moduleOn(ARMS_MODULE) || p.settings.heraldryOnCards === false) return null;
	for (const c of e.cultures) {
		const g = p.index.get(c.ref.key);
		if (g?.type !== "culture" || groupKind(p, g) !== "house") continue;
		const a = armsOf(p, g);
		if (a) return a;
	}
	return null;
}

/** Puts a person's crest on the corner of their picture box, when they have one. */
export function addCrest(p: UniverseViewPlugin, pic: HTMLElement, e: Entity, size = 16) {
	const crest = crestOf(p, e);
	if (!crest) return;
	const badge = el("span", { cls: "uv-crest", attr: { "aria-hidden": "true" } }, pic);
	badge.style.setProperty("--crest", `${size}px`);
	drawArms(badge, crest, { width: size, height: size * 1.2 });
}

/** What renderCoa takes from the style in force: its colours, edge and light. */
const renderOf = (st: EmblemStyle) => ({ gradient: st.gradient, palette: st.palette, border: st.border, light: st.light, strength: st.strength, edgeWidth: st.edgeWidth });

/** Each design drawn once, as a picture (which keeps its ids and styles to itself). */
const pictures = new Map<string, string>();
export function armsUrl(coa: Coa, gradient = true): string {
	// Drawn in the theme's colours and finish (exports use renderCoa's standard colours instead).
	const st = emblemStyle();
	const key = JSON.stringify(coa) + gradient + st.id;
	let url = pictures.get(key);
	if (!url) {
		if (pictures.size > 400) pictures.clear();
		url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(renderCoa(coa, { ...renderOf(st), gradient: gradient && st.gradient }));
		pictures.set(key, url);
	}
	return url;
}

/** Draws a coat of arms into an SVG or HTML parent, in a box of the given size. A picture of the arms wins. */
export function drawArms(parent: Element, a: ShownArms, box: { x?: number; y?: number; width: number; height?: number; cls?: string }): SVGSVGElement {
	const h = box.height ?? box.width * 1.2;
	const root = svg("svg", { viewBox: `0 0 ${box.width} ${h}`, x: box.x, y: box.y, width: box.width, height: h, class: "uv-arms" + (box.cls ? " " + box.cls : ""), role: "img" }, parent);
	const href = a.imageUrl ?? (a.coa ? armsUrl(a.coa) : undefined);
	if (href) {
		const img = svg("image", { href, x: 0, y: 0, width: box.width, height: h, preserveAspectRatio: "xMidYMid meet" }, root);
		// Remembered, so the picture can be redrawn when the theme changes.
		if (!a.imageUrl && a.coa) img.setAttribute("data-uv-coa", JSON.stringify(a.coa));
	}
	return root;
}

/** Writes a society's design (undoable); arms drop the older simple properties. `null` removes it. */
export async function saveArms(p: UniverseViewPlugin, e: Entity, coa: Coa | null, kind: EmblemKind = "arms") {
	const file = p.app.vault.getAbstractFileByPath(e.path);
	if (!(file instanceof TFile)) return;
	const what = kind === "flag" ? "flag" : "coat of arms";
	await p.editFrontmatter(file, (f) => {
		if (kind === "flag") {
			if (coa) f[FLAG_KEY] = JSON.stringify(coa);
			else delete f[FLAG_KEY];
			return;
		}
		for (const k of Object.values(ARMS_KEYS)) delete f[k];
		if (coa) f[ARMORIA_KEYS.coa] = JSON.stringify(coa);
		else for (const k of Object.keys(f)) if (/^arms[-_]/i.test(k)) delete f[k];
	}, coa ? `${what.charAt(0).toUpperCase() + what.slice(1)} for ${e.name}` : `Remove ${e.name}'s ${what}`);
}

/** Runs `fn` once the index has read the next change (a save that has just been written). */
export function afterIndexed(p: UniverseViewPlugin, fn?: () => void) {
	if (!fn) return;
	const ref = p.index.on("changed", () => {
		p.index.offref(ref);
		fn();
	});
}

/** Saves a picture of a society's arms beside its note (replacing the one it uses) and points `arms-image:` at it. */
export async function saveArmsPicture(p: UniverseViewPlugin, e: Entity, data: string | ArrayBuffer, ext: string) {
	const note = p.app.vault.getAbstractFileByPath(e.path);
	if (!(note instanceof TFile)) return;
	const { vault } = p.app;
	const was = readArms(e.props)?.image;
	const old = was ? p.app.metadataCache.getFirstLinkpathDest(was, e.path) : null;
	let file: TFile;
	if (old && old.extension.toLowerCase() === ext) {
		if (typeof data === "string") await vault.modify(old, data);
		else await vault.modifyBinary(old, data);
		file = old;
	} else {
		const path = await p.app.fileManager.getAvailablePathForAttachment(`${e.name} arms.${ext}`, e.path);
		file = typeof data === "string" ? await vault.create(path, data) : await vault.createBinary(path, data);
	}
	await p.editFrontmatter(note, (f) => {
		f[ARMORIA_KEYS.image] = `[[${p.app.metadataCache.fileToLinktext(file, note.path, false)}]]`;
	}, `Picture of ${e.name}'s arms`);
}

/** Lets the user pick a picture of the arms (SVG or any image) and uses it. */
export function chooseArmsFile(p: UniverseViewPlugin, e: Entity, onDone?: () => void) {
	const input = createEl("input", { attr: { type: "file", accept: ".svg,.png,.jpg,.jpeg,.webp,image/svg+xml,image/png,image/jpeg,image/webp" } });
	input.addEventListener("change", () => {
		const f = input.files?.[0];
		if (!f) return;
		const ext = (f.name.split(".").pop() ?? "png").toLowerCase();
		const read = ext === "svg" ? f.text() : f.arrayBuffer();
		void read.then((data) => saveArmsPicture(p, e, data, ext === "jpeg" ? "jpg" : ext)).then(() => onDone?.());
	});
	input.click();
}

// ---- Words for Armoria's names ---------------------------------------------------------------------------

/** "perBendSinister" → "Per bend sinister". */
export const nameLabel = (s: string) => {
	const w = s.replace(/_/g, " ").replace(/([a-z])([A-Z0-9])/g, "$1 $2").toLowerCase();
	return w.charAt(0).toUpperCase() + w.slice(1);
};

const TINCTURE_WORDS: Record<string, string> = {
	or: "gold", argent: "silver", gules: "red", azure: "blue", vert: "green", purpure: "purple", sable: "black",
	murrey: "mulberry", sanguine: "blood red", tenné: "orange", carnation: "flesh", celeste: "sky blue", cendrée: "ash grey",
};
const tinctureLabel = (t: string) => (TINCTURE_WORDS[t] ? `${nameLabel(t)} (${TINCTURE_WORDS[t]})` : t.startsWith("#") ? `Its own colour (${t})` : nameLabel(t));

const POSITION_WORDS: Record<string, string> = {
	e: "In the centre", abc: "Three in chief", def: "Three across the middle", ghi: "Three in base", adg: "Three down the left", beh: "Three down the middle",
	cfi: "Three down the right", jln: "Three, two and one", jlh: "Three, two and one (wider)", jleh: "Four in a cross", kn: "Two, one above the other",
	pq: "Two side by side", bh: "Two, top and bottom", df: "Two, left and right", jo: "Two on a bend", lm: "Two on a bend sinister", y: "Top left corner",
	a: "Top left", b: "Top", c: "Top right", d: "Left", f: "Right", g: "Bottom left", h: "Bottom", i: "Bottom right", z: "Low centre",
	acegi: "Five in a saltire", bdefh: "Five in a cross", kenpq: "Five, one in the middle", abcpqh: "Six around", abcdefgzi: "Nine",
	bhdf: "Four around", jeo: "Three on a bend", kmo: "Three in base (wide)", peq: "Three across", lem: "Three on a bend sinister", ABCDEFGHIJKL: "Around the border",
};
const PRESETS = ["e", "abc", "def", "ghi", "adg", "beh", "cfi", "jln", "jleh", "kn", "pq", "bh", "df", "jo", "lm", "jeo", "lem", "bhdf", "acegi", "bdefh", "abcpqh", "abcdefgzi", "ABCDEFGHIJKL", "a", "b", "c", "d", "f", "g", "h", "i"];
const LICENCES: [RegExp, string][] = [[/by-nc-sa/, "CC BY-NC-SA"], [/by-sa/, "CC BY-SA"], [/\/by\//, "CC BY"], [/zero|publicdomain/, "CC0"], [/artlibre|lal/, "Free Art License"]];
export const licenceName = (url?: string) => LICENCES.find(([re]) => url && re.test(url))?.[1] ?? "see the file";

/** Who drew a charge and under which licence, in a line. */
export function creditLine(charge: string): string {
	const c = chargeCredit(charge.startsWith("inescutcheon") ? "" : charge);
	// Pictures without a named author credit where they come from (WappenWiki's say so in their source).
	const from = c.author ?? (/wappenwiki/i.test(c.source ?? "") ? "WappenWiki" : /wikimedia/i.test(c.source ?? "") ? "Wikimedia Commons" : c.source ?? "Azgaar");
	return `${nameLabel(charge)}: ${from}, ${licenceName(c.license)}`;
}

// ---- The editor ------------------------------------------------------------------------------------------

/** What the editor works on: a design, saved by `save` (a note's, or a new note's draft). */
export interface ArmsTarget {
	name: string;
	/** A flag keeps to flag shapes; arms (the default) may take any shield. */
	kind?: EmblemKind;
	coa: Coa | null;
	/** A picture shown instead of the design, and the ways to change it (only for a note that exists). */
	imageUrl?: string;
	pickFile?: () => void;
	clearImage?: () => void;
	save: (coa: Coa | null) => void | Promise<void>;
}

const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o)) as T;

/** A plain icon that acts as a button (not a <button>, so Appearance's button styles don't frame it); lit while `on`. */
function iconTool(parent: HTMLElement, ic: string, label: string, run: (evt: MouseEvent) => void, on = false): HTMLElement {
	const b = el("div", { cls: "clickable-icon uv-forge-tool" + (on ? " is-on" : ""), attr: { role: "button", tabindex: "0", "aria-label": label, "aria-pressed": String(on) } }, parent);
	setIcon(b, ic);
	b.addEventListener("click", (evt) => run(evt));
	b.addEventListener("keydown", (evt) => {
		if (evt.key !== "Enter" && evt.key !== " ") return;
		evt.preventDefault();
		b.click();
	});
	return b;
}

/** A grid of picture tiles to choose from (shapes, divisions, ordinaries, places…), the current one lit. */
function tiles(parent: HTMLElement, items: { value: string; label: string; picture: () => string }[], current: string, onPick: (v: string) => void, cls = "") {
	const grid = el("div", { cls: "uv-tp-grid is-pics uv-forge-tiles" + (cls ? " " + cls : "") }, parent);
	for (const it of items) {
		panelTile(grid, {
			picture: (box) => el("img", { attr: { src: it.picture(), alt: "", loading: "lazy" } }, box),
			label: it.label,
			on: it.value === current,
			cls: "uv-forge-tile",
			run: () => onPick(it.value),
		});
	}
	return grid;
}

/** Small word buttons for a short choice (which part of a divided field, how big a pattern is). */
function chips(parent: HTMLElement, items: [string, string][], current: string, onPick: (v: string) => void) {
	const row = el("div", { cls: "uv-forge-chips" }, parent);
	for (const [v, label] of items) {
		const b = el("button", { cls: "uv-forge-chip" + (v === current ? " is-on" : ""), text: label, attr: { "aria-pressed": String(v === current) } }, row);
		b.addEventListener("click", () => onPick(v));
	}
	return row;
}

const TINCTURE_GROUPS: [string, string[]][] = [
	["Metals", ["or", "argent"]],
	["Colours", ["gules", "azure", "vert", "purpure", "sable"]],
	["Stains", ["murrey", "sanguine", "tenné"]],
];

/**
 * A tincture as swatches (metals, colours, stains, the rest, and your own colour), and for a field the
 * patterns as tiles (ermine, vair, chequy…); a pattern then takes its two tinctures and a size.
 */
function tincturePicker(parent: HTMLElement, value: string, onChange: (v: string) => void, allowPatterns = true, pickCharge?: (done: (charge: string) => void) => void) {
	const box = el("div", { cls: "uv-forge-tincture" }, parent);
	const isPattern = value.includes("-");
	const [kind, t1 = "argent", t2 = "azure", size = ""] = isPattern ? value.split("-") : [value];
	const all = Object.keys(DEFAULT_COLORS);
	const grouped = new Set(TINCTURE_GROUPS.flatMap(([, ts]) => ts));
	const swatches = (into: HTMLElement, cur: string, pick: (t: string) => void) => {
		const row = el("div", { cls: "uv-forge-swatches" }, into);
		for (const [, ts] of [...TINCTURE_GROUPS, ["Others", all.filter((t) => !grouped.has(t))] as [string, string[]]]) {
			const group = el("div", { cls: "uv-forge-swatch-group" }, row);
			for (const t of ts) {
				const b = el("button", { cls: "uv-forge-swatch" + (t === cur ? " is-on" : ""), attr: { "aria-label": tinctureLabel(t), "aria-pressed": String(t === cur) } }, group);
				b.style.setProperty("--swatch", emblemStyle().palette[t] ?? DEFAULT_COLORS[t]);
				b.addEventListener("click", () => pick(t));
			}
		}
		// Your own colour, beyond heraldry's.
		const own = el("input", { cls: "uv-forge-own", attr: { type: "color", "aria-label": "Your own colour" } }, row);
		own.value = cur.startsWith("#") ? cur : "#888888";
		own.addEventListener("change", () => pick(own.value));
	};
	swatches(box, isPattern ? "" : kind, (t) => onChange(t));
	if (!allowPatterns) return;
	const names = Object.keys(patterns).filter((n) => n !== "semy");
	// Plain colour or a pattern: two chips, not a fold-out.
	const mode = chips(box, [["colour", "Colour"], ["pattern", "Pattern"]], isPattern ? "pattern" : "colour", (v) => {
		mode.querySelectorAll("button").forEach((b, i) => b.toggleClass("is-on", (i === 1) === (v === "pattern")));
		pats.toggleClass("is-hidden", v !== "pattern");
	});
	mode.addClass("uv-forge-mode");
	box.prepend(mode);
	const pats = el("div", { cls: "uv-forge-patterns" + (isPattern ? "" : " is-hidden") }, box);
	tiles(pats, names.map((n) => ({ value: n, label: nameLabel(n), picture: () => armsUrl({ t1: `${n}-${t1}-${t2}`, shield: "square" }, false) })), isPattern ? kind : "", (n) => onChange(`${n}-${t1}-${t2}${size ? "-" + size : ""}`), "is-small");
	// Semy (powdered): a small charge strewn over the field, any charge.
	if (pickCharge) {
		const semy = /^semy_of_(\w+)$/.exec(kind)?.[1];
		chips(pats, [["semy", semy ? `Semy of ${nameLabel(semy).toLowerCase()} (another charge…)` : "Semy: strewn with a charge…"]], semy ? "semy" : "", () => pickCharge((ch) => onChange(`semy_of_${ch}-${t1}-${t2}${size ? "-" + size : ""}`)));
	}
	if (isPattern) {
		const join = (a: string, b: string, s: string) => onChange(`${kind}-${a}-${b}${s ? "-" + s : ""}`);
		el("div", { cls: "uv-forge-sub", text: "First tincture" }, pats);
		swatches(pats, t1, (t) => join(t, t2, size));
		el("div", { cls: "uv-forge-sub", text: "Second tincture" }, pats);
		swatches(pats, t2, (t) => join(t1, t, size));
		chips(pats, [["smallest", "Smallest"], ["smaller", "Smaller"], ["small", "Small"], ["", "Standard"], ["big", "Big"], ["bigger", "Bigger"]], size, (s) => join(t1, t2, s));
	}
}

/** Picks a charge from Armoria's pictures, a category at a time, each with its author and licence. */
class ChargePickModal extends Modal {
	private cat = "conventional";
	constructor(plugin: UniverseViewPlugin, private onPick: (charge: string) => void) {
		super(plugin.app);
	}

	onOpen() {
		this.titleEl.setText("Choose a charge");
		this.modalEl.addClass("universeview-scope", "uv-charge-pick", "uv-forge-modal");
		const cats = Object.keys(charges.types).filter((c) => c !== "uploaded" && chargeSets[c] && Object.keys(chargeSets[c]).length);
		const bar = el("div", { cls: "uv-charge-cats" }, this.contentEl);
		const search = el("input", { cls: "uv-charge-search", attr: { type: "search", placeholder: "Find a charge…" } }, bar);
		const tabs = el("div", { cls: "uv-subtabs" }, this.contentEl);
		const grid = panelSection(this.contentEl, undefined, "pics");
		grid.addClass("uv-charge-grid");
		const credit = el("div", { cls: "uv-charge-credit", text: "Pictures from Armoria, each under its own licence (shown on hover)." }, this.contentEl);
		const show = (names: string[]) => {
			grid.empty();
			for (const n of names.filter(isCharge)) {
				const line = creditLine(n);
				const b = panelTile(grid, {
					label: nameLabel(n),
					tip: `${nameLabel(n)}: ${line}`,
					cls: "uv-charge-tile",
					picture: (box) => void el("img", { attr: { src: armsUrl({ t1: "argent", shield: "heater", charges: [{ charge: n, t: "gules", p: "e", size: 1.5 }] }, false), alt: "", loading: "lazy" } }, box),
					run: () => {
						this.onPick(n);
						this.close();
					},
				});
				b.addEventListener("mouseenter", () => credit.setText(line));
			}
		};
		const open = (c: string) => {
			this.cat = c;
			tabs.querySelectorAll("button").forEach((x) => x.toggleClass("is-on", x.dataset.cat === c));
			show(Object.keys(chargeSets[c]));
		};
		for (const c of cats) el("button", { cls: "uv-subtab", text: nameLabel(c), attr: { "data-cat": c } }, tabs).addEventListener("click", () => open(c));
		search.addEventListener("input", () => {
			const q = search.value.trim().toLowerCase();
			if (!q) return open(this.cat);
			const all = [...new Set(cats.flatMap((c) => Object.keys(chargeSets[c])))];
			show(all.filter((n) => nameLabel(n).toLowerCase().includes(q)).slice(0, 80));
		});
		open(this.cat);
	}

	onClose() {
		this.contentEl.empty();
	}
}

/**
 * Armoria's render choices as a panel: where the light falls from, how strong it is, and the outline's width and
 * colour. They are kept in the settings and apply to every shield and flag drawn (exports keep the standard finish).
 */
export function finishPanel(p: UniverseViewPlugin, parent: HTMLElement, sample: Coa, redraw: () => void) {
	const now = (): EmblemRender => p.settings.emblemRender ?? {};
	const put = (patch: EmblemRender | null) => {
		p.settings.emblemRender = patch ? { ...now(), ...patch } : undefined;
		setEmblemTheme(p.settings.theme, p.settings.emblemRender);
		void p.saveSettings();
		redraw();
	};
	const sub = (text: string) => el("div", { cls: "uv-forge-sub", text }, parent);
	const shape = sample.shield ?? "heater";
	const cur = emblemStyle();
	sub("Light");
	tiles(parent, (Object.keys(LIGHTS) as (keyof typeof LIGHTS)[]).map((k) => ({
		value: k,
		label: LIGHT_NAMES[k],
		picture: () => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(renderCoa({ t1: "azure", shield: shape }, { gradient: k !== "none", light: [...LIGHTS[k]], strength: 2, palette: cur.palette, border: cur.border })),
	})), now().light ?? (cur.gradient ? "br" : "none"), (v) => put({ light: v as keyof typeof LIGHTS }), "is-small");
	const slider = (label: string, min: number, max: number, step: number, value: number, set: (v: number) => void) => {
		sub(label);
		const s = el("input", { cls: "slider", attr: { type: "range", min: String(min), max: String(max), step: String(step), "aria-label": label } }, parent);
		s.value = String(value);
		s.addEventListener("change", () => set(Number(s.value)));
	};
	slider("Light strength", 0, 2, 0.1, cur.strength ?? 1, (v) => put({ strength: v }));
	slider("Outline width", 0, 4, 0.25, cur.edgeWidth ?? 1, (v) => put({ edge: v }));
	sub("Outline colour");
	const row = el("div", { cls: "uv-forge-swatches" }, parent);
	const own = el("input", { cls: "uv-forge-own", attr: { type: "color", "aria-label": "Outline colour" } }, row);
	own.value = /^#[\da-f]{6}$/i.test(cur.border) ? cur.border : "#333333";
	own.addEventListener("change", () => put({ edgeColor: own.value }));
	chips(parent, [["reset", "Back to the theme's finish"]], "", () => put(null));
}

/** Which layer of the design the forge is working on. */
type Layer = { kind: "finish" } | { kind: "shield" } | { kind: "field" } | { kind: "division" } | { kind: "ordinary"; i: number } | { kind: "charge"; i: number };

const ON_CHOICES: [string, string][] = [["", "Whole shield"], ["field", "Field only"], ["division", "Division only"], ["counter", "Counterchanged"]];

/**
 * The forge: the arms (or flag) large on the left, its layers as a strip of pictures beside it, and the
 * chosen layer's choices as swatches and picture tiles, never a dropdown. Click a charge on the big
 * picture to pick it, drag it to move it to another place. Every change shows at once; Undo steps back.
 */
export class ArmsModal extends Modal {
	private coa: Coa;
	private history: string[] = [];
	private layer: Layer = { kind: "field" };
	private preview!: HTMLImageElement;
	private stage!: HTMLElement;
	private strip!: HTMLElement;
	private panel!: HTMLElement;
	private credits!: HTMLElement;
	private handles!: HTMLElement;
	/** Which of a charge's colours the swatches change, and whether every arrangement shows. */
	private part: "t" | "t2" | "t3" = "t";
	private allPlaces = false;

	constructor(private plugin: UniverseViewPlugin, private target: ArmsTarget) {
		super(plugin.app);
		this.coa = clone(target.coa ?? { t1: "azure", shield: target.kind === "flag" ? FLAG_SHAPES[0] : "heater" });
	}

	private get what() {
		return this.target.kind === "flag" ? "flag" : "arms";
	}

	onOpen() {
		const { target } = this;
		this.titleEl.setText(`${target.kind === "flag" ? "Flag" : "Coat of arms"}: ${target.name}`);
		this.modalEl.addClass("universeview-scope", "uv-arms-modal", "uv-forge-modal");
		this.scope.register(["Mod"], "z", () => {
			this.undo();
			return false;
		});
		if (target.imageUrl) {
			const pic = new Setting(this.contentEl).setName("A picture is shown").setDesc("This note's arms are a picture (arms-image), drawn instead of the design below.");
			pic.settingEl.addClass("uv-arms-fullrow");
			el("img", { cls: "uv-arms-picture", attr: { src: target.imageUrl, alt: "" } }, pic.controlEl);
			if (target.clearImage) pic.addButton((b) => b.setButtonText("Use the design instead").onClick(() => target.clearImage?.()));
		}
		const wrap = el("div", { cls: "uv-forge" }, this.contentEl);
		const left = el("div", { cls: "uv-forge-left" }, wrap);
		this.stage = el("div", { cls: "uv-forge-stage" }, left);
		this.preview = el("img", { cls: "uv-arms-big", attr: { alt: "", draggable: "false" } }, this.stage);
		el("div", { cls: "uv-forge-hint", text: "Drag a charge to move it · its corner to resize · its dot to turn" }, left);
		// Whole-design actions under the picture, each with its word: nothing to guess.
		const tools = el("div", { cls: "uv-forge-tools", attr: { role: "toolbar", "aria-label": "Design" } }, left);
		const action = (ic: string, label: string, tip: string, run: (evt: MouseEvent) => void) => {
			const b = el("button", { cls: "universeview-chip uv-forge-action", attr: { "aria-label": tip } }, tools);
			icon(el("span", { cls: "universeview-chip-icon" }, b), ic);
			el("span", { text: label }, b);
			b.addEventListener("click", run);
		};
		action("dices", "Random", target.kind === "flag" ? "A random flag" : "Random arms", () => this.change(() => {
			const { seed: _seed, ...made } = generate();
			this.coa = { ...made, shield: this.coa.shield };
			this.layer = { kind: "field" };
		}));
		action("undo-2", "Undo", `Undo the last change (${MOD_KEY}+Z)`, () => this.undo());
		action("image-down", "Save image", "Save or copy as SVG or PNG", (evt) => this.exportMenu(evt));
		if (target.pickFile) action("image", "Use a picture", "Use a picture from your files instead of the drawn design", () => target.pickFile?.());
		this.strip = el("div", { cls: "uv-forge-layers", attr: { role: "tablist", "aria-label": "Layers" } }, wrap);
		this.panel = el("div", { cls: "uv-forge-panel" }, wrap);
		this.credits = el("div", { cls: "uv-arms-credits" }, this.contentEl);
		// Cancel and Save on the right; taking the design away is quiet and on the left.
		const foot = el("div", { cls: "uv-forge-foot" }, this.contentEl);
		if (target.coa) {
			const remove = el("button", { cls: "uv-forge-remove", text: target.kind === "flag" ? "Remove flag" : "Remove arms" }, foot);
			remove.addEventListener("click", () => void Promise.resolve(target.save(null)).then(() => this.close()));
		}
		el("button", { text: "Cancel" }, foot).addEventListener("click", () => this.close());
		el("button", { cls: "mod-cta", text: "Save" }, foot).addEventListener("click", () => void Promise.resolve(target.save(normalizeCoa(this.coa))).then(() => this.close()));
		this.dragOnStage();
		this.draw();
	}

	onClose() {
		this.contentEl.empty();
	}

	/** Makes a change, keeping the design before it for Undo. */
	private change(fn: () => void) {
		this.history.push(JSON.stringify(this.coa));
		if (this.history.length > 60) this.history.shift();
		fn();
		this.draw();
	}

	private undo() {
		const last = this.history.pop();
		if (!last) return void new Notice("Nothing to undo.");
		this.coa = JSON.parse(last) as Coa;
		this.fixLayer();
		this.draw();
	}

	/** A layer that no longer exists (a charge removed, undone) falls back to the field. */
	private fixLayer() {
		const l = this.layer;
		if ((l.kind === "charge" && !this.coa.charges?.[l.i]) || (l.kind === "ordinary" && !this.coa.ordinaries?.[l.i]) || (l.kind === "division" && !this.coa.division)) this.layer = { kind: "field" };
	}

	private exportMenu(evt: MouseEvent) {
		const coa = normalizeCoa(this.coa);
		if (!coa) return;
		const kind = this.what;
		const m = uvMenu();
		for (const f of ["svg", "png"] as ExportFormat[]) {
			m.addItem((i) => i.setTitle(`Save as ${f.toUpperCase()} in ${exportFolder(this.plugin)}`).setIcon(f === "svg" ? "file-code" : "file-image").onClick(() => void exportEmblem(this.plugin, this.target.name, coa, kind, f, creditLine)));
		}
		m.addItem((i) => i.setTitle("Copy as SVG").setIcon("copy").onClick(() => {
			void navigator.clipboard?.writeText(renderCoa(coa, { size: 500 })).then(() => new Notice("Copied the picture as SVG."));
		}));
		m.showAtMouseEvent(evt);
	}

	/** Draws the design as it is right now, without caching: for a drag, every frame. */
	private drawLive() {
		const st = emblemStyle();
		const coa = normalizeCoa(this.coa) ?? { t1: "argent" };
		this.preview.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(renderCoa(coa, renderOf(st)));
		this.placeHandles();
	}

	/**
	 * The chosen charge's frame on the big picture: drag inside it to move it anywhere, its corner to resize it, the dot
	 * above it to turn it. Every move shows at once; one Undo step per drag.
	 */
	private placeHandles() {
		const l = this.layer;
		const c = l.kind === "charge" ? this.coa.charges?.[l.i] : undefined;
		const place = c ? placesOf(this.coa.shield)[[...c.p][0]] : undefined;
		this.handles.toggleClass("is-hidden", !c || !place);
		if (!c || !place) return;
		const [cx, cy] = copyCentre(c, place);
		const r = 40 * (c.size ?? 1) * (shields.data[this.coa.shield ?? "heater"]?.size ?? 1);
		const img = this.preview.getBoundingClientRect();
		const box = this.stage.getBoundingClientRect();
		const px = (x: number, y: number) => {
			const [fx, fy] = fromShield(this.coa, x, y);
			return [img.left - box.left + fx * img.width, img.top - box.top + fy * img.height];
		};
		const [x0, y0] = px(cx - r, cy - r);
		const [x1, y1] = px(cx + r, cy + r);
		this.handles.setCssProps({ "--hx": `${x0}px`, "--hy": `${y0}px`, "--hw": `${x1 - x0}px`, "--hh": `${y1 - y0}px` });
	}

	/** Click the big picture to pick the charge under the pointer (or the field); drag it, or its frame's knobs, live. */
	private dragOnStage() {
		const stage = this.stage;
		this.handles = el("div", { cls: "uv-forge-frame is-hidden" }, stage);
		el("div", { cls: "uv-forge-knob is-size", attr: { "data-mode": "size", title: "Drag to resize" } }, this.handles);
		el("div", { cls: "uv-forge-knob is-turn", attr: { "data-mode": "turn", title: "Drag to turn" } }, this.handles);
		type Drag = { mode: "move" | "size" | "turn"; i: number; start: [number, number]; before: string; base: { x: number; y: number; size: number; angle: number }; moved: boolean };
		let drag: Drag | undefined;
		const at = (evt: PointerEvent): [number, number] => {
			const r = this.preview.getBoundingClientRect();
			return toShield(this.coa, (evt.clientX - r.left) / r.width, (evt.clientY - r.top) / r.height);
		};
		stage.addEventListener("pointerdown", (evt) => {
			if (evt.button !== 0 || (evt.target as HTMLElement).closest(".uv-forge-tools")) return;
			const p = at(evt);
			const knob = (evt.target as HTMLElement).closest<HTMLElement>(".uv-forge-knob");
			const l = this.layer;
			const i = knob && l.kind === "charge" ? l.i : chargeAt(this.coa, p[0], p[1]);
			if (i < 0) {
				this.layer = { kind: "field" };
				this.draw();
				return;
			}
			if (!(l.kind === "charge" && l.i === i)) {
				this.layer = { kind: "charge", i };
				this.draw();
			}
			const c = this.coa.charges?.[i];
			if (!c) return;
			evt.preventDefault();
			drag = { mode: (knob?.dataset.mode as Drag["mode"]) ?? "move", i, start: p, before: JSON.stringify(this.coa), base: { x: c.x ?? 0, y: c.y ?? 0, size: c.size ?? 1, angle: c.angle ?? 0 }, moved: false };
			stage.setPointerCapture(evt.pointerId);
		});
		stage.addEventListener("pointermove", (evt) => {
			const c = drag && this.coa.charges?.[drag.i];
			if (!drag || !c) return;
			const [x, y] = at(evt);
			const [sx, sy] = drag.start;
			if (!drag.moved && Math.hypot(x - sx, y - sy) < 2) return;
			drag.moved = true;
			const place = placesOf(this.coa.shield)[[...c.p][0]] ?? [100, 100];
			const tenth = (n: number) => Math.round(n * 10) / 10;
			if (drag.mode === "move") {
				c.x = tenth(drag.base.x + x - sx);
				c.y = tenth(drag.base.y + y - sy);
			} else if (drag.mode === "size") {
				const [cx, cy] = copyCentre({ ...c, x: drag.base.x, y: drag.base.y }, place);
				const k = Math.hypot(x - cx, y - cy) / Math.max(1, Math.hypot(sx - cx, sy - cy));
				c.size = Math.round(Math.min(5, Math.max(0.1, drag.base.size * k)) * 100) / 100;
			} else {
				// Armoria turns a charge round the shield's middle, so the knob does too.
				const turn = (Math.atan2(y - 100, x - 100) - Math.atan2(sy - 100, sx - 100)) * (180 / Math.PI);
				c.angle = Math.round(((drag.base.angle + turn + 540) % 360) - 180);
			}
			this.drawLive();
		});
		const end = () => {
			const d = drag;
			drag = undefined;
			if (!d?.moved) return;
			this.history.push(d.before);
			if (this.history.length > 60) this.history.shift();
			this.draw();
		};
		stage.addEventListener("pointerup", end);
		stage.addEventListener("pointercancel", end);
		stage.addEventListener("lostpointercapture", end);
	}

	private draw() {
		this.fixLayer();
		const coa = this.coa;
		this.preview.src = armsUrl(normalizeCoa(coa) ?? { t1: "argent" });
		window.requestAnimationFrame(() => this.placeHandles());
		this.drawStrip();
		this.drawPanel();
		// Credit for every picture the design uses, as their licences ask.
		const used = [...new Set((coa.charges ?? []).map((c) => c.charge).filter((n) => !n.startsWith("inescutcheon")))];
		this.credits.setText(`Drawn with Armoria by Azgaar (MIT).${used.length ? " Charges: " + used.map(creditLine).join("; ") + "." : ""}`);
	}

	/** The layers as a list down the middle: shape, field, division, each ordinary and charge, then the Add rows. */
	private drawStrip() {
		const s = this.strip;
		s.empty();
		const coa = this.coa;
		const shield = coa.shield ?? "heater";
		const same = (a: Layer) => a.kind === this.layer.kind && (!("i" in a) || ("i" in this.layer && a.i === this.layer.i));
		const row = (l: Layer, label: string, picture: string) => {
			const on = same(l);
			const b = el("button", { cls: "uv-forge-layer" + (on ? " is-on" : ""), attr: { role: "tab", "aria-selected": String(on) } }, s);
			el("img", { attr: { src: picture, alt: "" } }, b);
			el("span", { cls: "uv-forge-layer-name", text: label }, b);
			b.addEventListener("click", () => {
				this.layer = l;
				this.draw();
			});
		};
		row({ kind: "shield" }, this.target.kind === "flag" ? "Shape" : "Shield", armsUrl({ t1: "argent", shield }, false));
		row({ kind: "field" }, "Field", armsUrl({ t1: coa.t1, shield }, false));
		if (coa.division) row({ kind: "division" }, nameLabel(coa.division.division), armsUrl({ t1: coa.t1, shield, division: coa.division }, false));
		(coa.ordinaries ?? []).forEach((o, i) => row({ kind: "ordinary", i }, nameLabel(o.ordinary), armsUrl({ t1: "argent", shield, ordinaries: [{ ...o, t: o.t }] }, false)));
		(coa.charges ?? []).forEach((c, i) => row({ kind: "charge", i }, nameLabel(c.charge), armsUrl({ t1: "argent", shield, charges: [{ ...c, p: "e", size: 1.4 }] }, false)));
		row({ kind: "finish" }, "Finish", armsUrl({ t1: coa.t1, shield }, true));
		const add = el("div", { cls: "uv-forge-add" }, s);
		el("div", { cls: "uv-forge-sub", text: "Add" }, add);
		const addBtn = (label: string, ic: string, run: () => void) => {
			const b = el("button", { cls: "uv-forge-add-btn" }, add);
			icon(el("span", { cls: "uv-forge-add-icon" }, b), ic);
			el("span", { text: label }, b);
			b.addEventListener("click", run);
		};
		if (!coa.division) addBtn("Division", "split", () => this.change(() => {
			coa.division = { division: "perPale", t: coa.t1 === "argent" ? "gules" : "argent" };
			this.layer = { kind: "division" };
		}));
		addBtn("Ordinary", "minus", () => this.change(() => {
			coa.ordinaries = [...(coa.ordinaries ?? []), { ordinary: "fess", t: coa.t1 === "or" ? "gules" : "or" }];
			this.layer = { kind: "ordinary", i: coa.ordinaries.length - 1 };
		}));
		addBtn("Charge", "plus", () => new ChargePickModal(this.plugin, (n) => this.change(() => {
			coa.charges = [...(coa.charges ?? []), { charge: n, t: coa.t1 === "or" ? "sable" : "or", p: "e", size: sizeFor("e") }];
			this.layer = { kind: "charge", i: coa.charges.length - 1 };
		})).open());
	}
	/** The chosen layer's choices. */
	private drawPanel() {
		const p = this.panel;
		p.empty();
		const coa = this.coa;
		const shield = coa.shield ?? "heater";
		const l = this.layer;
		const head = (title: string, remove?: () => void) => {
			const h = el("div", { cls: "uv-forge-head" }, p);
			el("span", { text: title }, h);
			const tools = el("div", { cls: "uv-forge-head-tools" }, h);
			if (remove) iconTool(tools, "trash-2", "Remove", () => this.change(remove));
			return tools;
		};
		const sub = (text: string) => el("div", { cls: "uv-forge-sub", text }, p);
		// A slider: live while sliding, one Undo step when let go.
		const slider = (label: string, min: number, max: number, step: number, value: number, put: (v: number) => void) => {
			sub(label);
			const s = el("input", { cls: "slider", attr: { type: "range", min: String(min), max: String(max), step: String(step), "aria-label": label } }, p);
			s.value = String(value);
			let before = "";
			s.addEventListener("pointerdown", () => (before = JSON.stringify(this.coa)));
			s.addEventListener("input", () => {
				put(Number(s.value));
				this.drawLive();
			});
			s.addEventListener("change", () => {
				if (before) this.history.push(before);
				before = "";
				this.draw();
			});
		};
		// An outline colour, or the usual one.
		const outline = (label: string, current: string | undefined, usual: string, put: (v: string | undefined) => void) => {
			sub(label);
			const row = el("div", { cls: "uv-forge-chips" }, p);
			const pick = el("input", { cls: "uv-forge-own", attr: { type: "color", "aria-label": label } }, row);
			pick.value = current ?? (usual.startsWith("#") ? usual : "#000000");
			pick.addEventListener("change", () => this.change(() => put(pick.value)));
			const reset = el("button", { cls: "uv-forge-chip" + (current ? "" : " is-on"), text: usual.startsWith("#") ? "Usual" : "None" }, row);
			reset.addEventListener("click", () => this.change(() => put(undefined)));
		};
		const lineTiles = (current: string | undefined, apply: (v: string) => void, base: Coa) => {
			sub("Line");
			tiles(p, Object.keys(lines.data).map((ln) => ({ value: ln, label: nameLabel(ln), picture: () => armsUrl({ ...base, ...(base.division ? { division: { ...base.division, line: ln } } : {}), ...(base.ordinaries ? { ordinaries: base.ordinaries.map((o) => ({ ...o, line: ln })) } : {}) }, false) })), current ?? "straight", (v) => this.change(() => apply(v)), "is-small");
		};
		if (l.kind === "finish") {
			head("Finish");
			helpTip(el("div", { cls: "uv-forge-hint", text: "How every shield and flag is lit and edged. " }, p), "Kept in the settings; exported pictures keep the standard finish.");
			finishPanel(this.plugin, p, coa, () => this.draw());
			return;
		}
		if (l.kind === "shield") {
			head(this.target.kind === "flag" ? "Shape" : "Shield");
			const shapes = this.target.kind === "flag" ? FLAG_SHAPES : Object.keys(shields.data).filter((s) => s !== "no");
			tiles(p, shapes.map((s) => ({ value: s, label: nameLabel(s), picture: () => armsUrl({ t1: coa.t1, shield: s }, false) })), shield, (v) => this.change(() => (coa.shield = v)));
			return;
		}
		if (l.kind === "field") {
			head("Field");
			tincturePicker(p, coa.t1, (v) => this.change(() => (coa.t1 = v)), true, (done) => new ChargePickModal(this.plugin, done).open());
			// Zoom: the whole design drawn larger or smaller inside its shape.
			slider("Zoom the whole design", 0.5, 2, 0.05, coa.zoom ?? 1, (v) => (coa.zoom = v === 1 ? undefined : v));
			return;
		}
		if (l.kind === "division" && coa.division) {
			const d = coa.division;
			head("Division", () => (coa.division = undefined));
			tiles(p, Object.keys(divisions.data).map((dv) => ({ value: dv, label: nameLabel(dv), picture: () => armsUrl({ t1: coa.t1, shield, division: { division: dv, t: d.t } }, false) })), d.division, (v) => this.change(() => (d.division = v)));
			sub("Tincture");
			tincturePicker(p, d.t, (v) => this.change(() => (d.t = v)), true, (done) => new ChargePickModal(this.plugin, done).open());
			if (divisions.data[d.division]?.templateLined) lineTiles(d.line, (v) => (d.line = v), { t1: coa.t1, shield, division: d });
			return;
		}
		if (l.kind === "ordinary") {
			const o = coa.ordinaries?.[l.i];
			if (!o) return;
			head(nameLabel(o.ordinary), () => coa.ordinaries?.splice(l.i, 1));
			tiles(p, Object.keys(ordinaries.data).map((n) => ({ value: n, label: nameLabel(n), picture: () => armsUrl({ t1: coa.t1, shield, ordinaries: [{ ordinary: n, t: o.t }] }, false) })), o.ordinary, (v) => this.change(() => (o.ordinary = v)));
			sub("Tincture");
			tincturePicker(p, o.t, (v) => this.change(() => (o.t = v)), true, (done) => new ChargePickModal(this.plugin, done).open());
			if (ordinaries.data[o.ordinary]?.templateLined) lineTiles(o.line, (v) => (o.line = v), { t1: coa.t1, shield, ordinaries: [o] });
			if (coa.division) {
				sub("Lies on");
				chips(p, ON_CHOICES, o.divided ?? "", (v) => this.change(() => (o.divided = (v || undefined) as Ordinary["divided"])));
			}
			chips(p, [["below", "Below the charges"], ["above", "Above the charges"]], o.above ? "above" : "below", (v) => this.change(() => (o.above = v === "above" ? 1 : undefined)));
			outline("Outline", o.stroke, "none", (v) => (o.stroke = v));
			if (o.stroke) slider("Outline width", 0.5, 6, 0.5, o.strokeWidth ?? 1, (v) => (o.strokeWidth = v === 1 ? undefined : v));
			return;
		}
		if (l.kind === "charge") {
			const c = coa.charges?.[l.i];
			if (!c) return;
			const tools = head(nameLabel(c.charge), () => coa.charges?.splice(l.i, 1));
			// Mirror and flip as two icons, lit while on, before the bin.
			const bin = tools.firstElementChild;
			iconTool(tools, "flip-horizontal-2", "Mirror (face the other way)", () => this.change(() => (c.sinister = c.sinister ? undefined : 1)), !!c.sinister);
			iconTool(tools, "flip-vertical-2", "Upside down", () => this.change(() => (c.reversed = c.reversed ? undefined : 1)), !!c.reversed);
			if (bin) tools.append(bin);
			const swap = el("button", { cls: "uv-forge-swap", attr: { title: creditLine(c.charge) } }, p);
			el("img", { attr: { src: armsUrl({ t1: "argent", shield: "heater", charges: [{ charge: c.charge, t: c.t, p: "e", size: 1.5 }] }, false), alt: "" } }, swap);
			el("span", { text: "Another charge…" }, swap);
			swap.addEventListener("click", () => new ChargePickModal(this.plugin, (n) => this.change(() => (c.charge = n))).open());
			const colours = Math.min(3, charges.data[c.charge]?.colors ?? 1);
			if (this.part === "t3" && colours < 3) this.part = "t";
			if (this.part === "t2" && colours < 2) this.part = "t";
			sub("Tincture");
			if (colours > 1) {
				const parts: [string, string][] = [["t", "Main"], ["t2", "Second"], ["t3", "Third"]];
				chips(p, parts.slice(0, colours), this.part, (v) => {
					this.part = v as "t" | "t2" | "t3";
					this.drawPanel();
				});
			}
			const part = this.part;
			tincturePicker(p, (part === "t" ? c.t : c[part]) ?? c.t, (v) => this.change(() => (c[part] = v)), false);
			sub("Arrangement (or drag it anywhere on the shield)");
			const usual = PRESETS.slice(0, 6);
			const shownPlaces = this.allPlaces ? PRESETS : [...usual, ...(usual.includes(c.p) || !PRESETS.includes(c.p) ? [] : [c.p])];
			tiles(p, shownPlaces.map((x) => ({ value: x, label: POSITION_WORDS[x] ?? x, picture: () => armsUrl({ t1: "argent", shield, charges: [{ charge: "roundel", t: "sable", p: x, size: sizeFor(x) * 0.8 }] }, false) })), c.p, (v) => this.change(() => {
				c.p = v;
				c.size = sizeFor(v, coa.ordinaries?.[0]?.ordinary ?? null, coa.division?.division ?? null);
			}), "is-small");
			chips(p, [["more", this.allPlaces ? "Fewer" : `All ${PRESETS.length} arrangements`]], "", () => {
				this.allPlaces = !this.allPlaces;
				this.drawPanel();
			});
			sub("Size");
			const size = el("input", { cls: "slider", attr: { type: "range", min: "0.1", max: "3", step: "0.05", "aria-label": "Size" } }, p);
			size.value = String(c.size ?? 1);
			// Live while sliding; one Undo step when let go.
			let before = "";
			size.addEventListener("pointerdown", () => (before = JSON.stringify(this.coa)));
			size.addEventListener("input", () => {
				c.size = Number(size.value);
				this.drawLive();
			});
			size.addEventListener("change", () => {
				if (before) this.history.push(before);
				before = "";
				this.draw();
			});
			if (coa.division) {
				sub("Lies on");
				chips(p, ON_CHOICES, c.divided ?? "", (v) => this.change(() => (c.divided = (v || undefined) as Charge["divided"])));
			}
			// Narrower (left) or taller (right) than it is drawn.
			slider("Stretch", -1, 1, 0.05, c.stretch ?? 0, (v) => (c.stretch = v === 0 ? undefined : v));
			sub("Placed");
			chips(p, [["", "On the shield"], ["above", "Over the edge"], ["below", "Behind the shield"], ["around", "Around it"]], c.outside ?? "", (v) => this.change(() => (c.outside = (v || undefined) as Charge["outside"])));
			if (charges.data[c.charge]?.layered || c.layered) chips(p, [["layered", "Drawn in layers (lines over the colours)"]], c.layered ? "layered" : "", () => this.change(() => (c.layered = c.layered ? undefined : 1)));
			outline("Outline", c.stroke, "#000000", (v) => (c.stroke = v));
		}
	}
}

/** The finish alone, in a window of its own (the "Heraldry finish" tool), with a sample shield and flag. */
export class FinishModal extends Modal {
	constructor(private plugin: UniverseViewPlugin) {
		super(plugin.app);
	}

	onOpen() {
		this.titleEl.setText("Heraldry finish");
		this.modalEl.addClass("universeview-scope", "uv-forge-modal");
		this.draw();
	}

	private draw() {
		this.contentEl.empty();
		const box = el("div", { cls: "uv-finish-sample" }, this.contentEl);
		const sample: Coa = { t1: "azure", shield: "heater", ordinaries: [{ ordinary: "fess", t: "or" }], charges: [{ charge: "roundel", t: "gules", p: "e", size: 1 }] };
		drawArms(box, { coa: normalizeCoa(sample) ?? { t1: "azure" } }, { width: 110 });
		drawArms(box, { coa: { t1: "gules", shield: "flag", ordinaries: [{ ordinary: "pale", t: "argent" }] } }, { width: 130, height: 110 });
		finishPanel(this.plugin, this.contentEl, sample, () => this.draw());
	}

	onClose() {
		this.contentEl.empty();
	}
}

/** Opens the editor on a society's arms or flag; `onSaved` runs once the index has read the change. */
export function editArms(p: UniverseViewPlugin, e: Entity, onSaved?: () => void, kind: EmblemKind = "arms") {
	if (kind === "flag") {
		new ArmsModal(p, {
			name: e.name,
			kind,
			coa: coaOf(p, e, "flag"),
			save: async (coa) => {
				afterIndexed(p, onSaved);
				await saveArms(p, e, coa, "flag");
			},
		}).open();
		return;
	}
	const shown = armsOf(p, e);
	const modal: ArmsModal = new ArmsModal(p, {
		name: e.name,
		coa: coaOf(p, e),
		imageUrl: shown?.imageUrl,
		pickFile: () => chooseArmsFile(p, e, () => {
			modal.close();
			afterIndexed(p, onSaved);
		}),
		clearImage: () => {
			const file = p.app.vault.getAbstractFileByPath(e.path);
			if (!(file instanceof TFile)) return;
			afterIndexed(p, onSaved);
			void p.editFrontmatter(file, (f) => {
				delete f[ARMORIA_KEYS.image];
			}, "Use the drawn arms").then(() => modal.close());
		},
		save: async (coa) => {
			afterIndexed(p, onSaved);
			await saveArms(p, e, coa);
		},
	});
	modal.open();
}

/** Every design a tab shows as a picture (a drawn image is left out), for "Save all" in the page's Options. */
export function emblemRows(p: UniverseViewPlugin, kind: EmblemKind): { e: Entity; coa: Coa }[] {
	const list = kind === "flag" ? flagEntities(p) : armsEntities(p);
	const rows = kind === "flag" ? list.map((e) => ({ e, coa: coaOf(p, e, "flag") })) : list.flatMap((e) => (readArms(e.props)?.image ? [] : [{ e, coa: coaOf(p, e) }]));
	return rows.filter((r): r is { e: Entity; coa: Coa } => !!r.coa);
}

/** Saves every design of a tab in the export folder, as SVG or PNG. */
export function exportEmblems(p: UniverseViewPlugin, kind: EmblemKind, format: ExportFormat) {
	const rows = emblemRows(p, kind);
	if (!rows.length) return void new Notice(`No ${kind === "flag" ? "flags" : "coats of arms"} to save yet.`);
	void exportAll(p, rows, kind, format, creditLine);
}

/** The card the page has picked (a click); a double click or Enter opens it. */
let pickedKey = "";

/**
 * Shields or flags laid out in groups named with the vault's own words for each kind of society (Realms, Houses…),
 * places last, and the ones still without a design gathered at the end, so a page never opens on empty tiles.
 * Plain pictures with their names, no boxes. A click picks one, a double click (or Enter) edits it, Alt+click inspects it.
 */
function emblemGroups(p: UniverseViewPlugin, host: HTMLElement, list: Entity[], kind: EmblemKind, redraw: () => void) {
	const shownOf = (e: Entity) => (kind === "flag" ? flagOf(p, e) : armsOf(p, e));
	const groups = new Map<string, Entity[]>();
	const without: Entity[] = [];
	for (const e of list) {
		if (!shownOf(e)) {
			without.push(e);
			continue;
		}
		const k = e.type === "culture" ? groupKind(p, e) : e.type;
		groups.set(k, [...(groups.get(k) ?? []), e]);
	}
	const keys = sortGroupKeys([...groups.keys()], (k) => k in GROUP_KINDS);
	const title = (k: string) => GROUP_KINDS[k as keyof typeof GROUP_KINDS]?.plural ?? (k === "place" ? "Places" : `${k.charAt(0).toUpperCase()}${k.slice(1)}s`);
	const section = (heading: string, items: Entity[], empty: boolean) => {
		const box = el("section", { cls: "uv-emblem-group" + (empty ? " is-without" : "") }, host);
		el("h3", { cls: "uv-emblem-group-head", text: heading }, box);
		const grid = el("div", { cls: "uv-arms-gallery" + (kind === "flag" ? " is-flags" : "") }, box);
		for (const e of items) {
			const shown = shownOf(e);
			const card = el("div", { cls: "uv-arms-card" + (e.key === pickedKey ? " is-picked" : ""), attr: { role: "button", tabindex: "0", "aria-label": `${e.name}: double-click to edit its ${kind === "flag" ? "flag" : "arms"}, Alt+click to inspect` } }, grid);
			const pic = el("div", { cls: "uv-arms-card-pic" + (shown ? "" : " is-empty") }, card);
			const size = empty ? 40 : kind === "flag" ? 104 : 88;
			if (shown) drawArms(pic, shown, kind === "flag" ? { width: size, height: size } : { width: size });
			else svg("path", { d: shields.data[kind === "flag" ? "flag" : "heater"].path, class: "uv-arms-blank" }, svg("svg", { viewBox: "0 0 200 200", width: size, height: size }, pic));
			el("span", { cls: "uv-arms-card-name", text: e.name }, card);
			const open = () => editArms(p, e, () => host.isConnected && redraw(), kind);
			card.addEventListener("click", (evt) => {
				if (evt.altKey) return void p.inspect(e.key, "about");
				pickedKey = e.key;
				host.querySelectorAll(".uv-arms-card.is-picked").forEach((c) => c.removeClass("is-picked"));
				card.addClass("is-picked");
			});
			card.addEventListener("dblclick", open);
			card.addEventListener("keydown", (evt) => {
				if (evt.key !== "Enter" && evt.key !== " ") return;
				evt.preventDefault();
				open();
			});
		}
	};
	for (const k of keys) section(title(k), groups.get(k) ?? [], false);
	if (without.length) section(kind === "flag" ? "No flag yet" : "No arms yet", without, true);
}

/** Every house's shield and any society with arms. */
function armsEntities(p: UniverseViewPlugin): Entity[] {
	return p.index.all().filter((c) => (c.type === "culture" && groupKind(p, c) === "house") || readArms(c.props) || c.props[ARMORIA_KEYS.coa]).sort((a, b) => a.name.localeCompare(b.name));
}

/** Societies that are realms, the top lands of the realm tree, and anything that already has a flag. */
function flagEntities(p: UniverseViewPlugin): Entity[] {
	const tree = p.realms();
	const tops = [...tree.nodes.values()].filter((n) => n.depth === 0 && n.nature === "realm").map((n) => p.index.get(n.key));
	return [...new Set([...p.index.all("culture").filter((c) => flies(p, c)), ...tops, ...p.index.all().filter((x) => x.type !== "culture" && x.props[FLAG_KEY])])]
		.filter((x): x is Entity => !!x)
		.sort((a, b) => a.name.localeCompare(b.name));
}

/** The module's page: every house's shield (and any society with arms), grouped by kind. */
export function renderArmsGallery(p: UniverseViewPlugin, host: HTMLElement, filter = "") {
	host.empty();
	const all = armsEntities(p);
	if (!all.length) {
		emptyState(host, "shield", "No houses yet", "Houses (and any society with a coat of arms) show their shields here.");
		return;
	}
	const houses = all.filter((e) => nameMatches(e.name, filter));
	if (!houses.length) return void emptyState(host, "search", "Nothing matches", "Nothing here has a name like that.");
	emblemGroups(p, host, houses, "arms", () => renderArmsGallery(p, host, filter));
}

/** The Flags module's page: every realm's flag (and any society with one), grouped by kind. */
export function renderFlagsGallery(p: UniverseViewPlugin, host: HTMLElement, filter = "") {
	host.empty();
	const all = flagEntities(p);
	if (!all.length) {
		emptyState(host, "flag", `No ${GROUP_KINDS.realm.plural.toLowerCase()} yet`, `${GROUP_KINDS.realm.plural} (and any society with a flag) show their flags here.`);
		return;
	}
	const realms = all.filter((e) => nameMatches(e.name, filter));
	if (!realms.length) return void emptyState(host, "search", "Nothing matches", "Nothing here has a name like that.");
	emblemGroups(p, host, realms, "flag", () => renderFlagsGallery(p, host, filter));
}
/** Which Heraldry tab was last open (for the session). */
let heraldryTab: EmblemChoice = "arms";
/** Opens the Heraldry page on its Coats of arms or Flags tab next time it draws. */
export const showHeraldryTab = (k: EmblemKind) => void (heraldryTab = k);

/** The Heraldry page's tabs: coats of arms and flags, one for each module that is on, and logos. The tab open is kept to this one. */
export function heraldryTabs(p: UniverseViewPlugin): { tabs: [EmblemChoice, string, string][]; tab: EmblemChoice } {
	const tabs = ([["arms", "Coats of arms", "shield", ARMS_MODULE], ["flag", "Flags", "flag", FLAGS_MODULE], ["logo", "Logos", "image", ""]] as const).filter(([, , , m]) => !m || p.moduleOn(m)).map(([k, label, ic]) => [k, label, ic] as [EmblemChoice, string, string]);
	if (tabs.length && !tabs.some(([k]) => k === heraldryTab)) heraldryTab = tabs[0][0];
	return { tabs, tab: heraldryTab };
}

export function setHeraldryTab(k: EmblemChoice) {
	heraldryTab = k;
}

/** What the "New" button of the Heraldry page says for a tab. */
export const ANOTHER_WORDS: Record<EmblemChoice, string> = { arms: "Design arms for another note…", flag: "Design a flag for another note…", logo: "Give another note a logo…" };

/** The Heraldry page's body for a tab (its toolbar is the Heraldry view's). */
export function renderHeraldryBody(p: UniverseViewPlugin, host: HTMLElement, tab: EmblemChoice, filter: string) {
	host.empty();
	const page = el("div", { cls: "uv-heraldry-page" }, host);
	if (tab === "flag") renderFlagsGallery(p, page, filter);
	else if (tab === "logo") renderLogos(p, page, filter);
	else renderArmsGallery(p, page, filter);
}

/** Heraldry for anything: pick any note (a person, an event, an item, a place) and design its arms, flag or logo. */
export function designForAnother(p: UniverseViewPlugin, tab: EmblemChoice, at: HTMLElement, done: () => void) {
	new EntityPickerModal(p, undefined, (e) => (tab === "logo" ? logoMenu(p, e, at, done) : editArms(p, e, done, tab)), "Which note?").open();
}
/**
 * A logo for a note: a picture from the vault, or one drawn in the forge (saved as a picture in the export folder
 * and linked as its logo, so it draws the same everywhere a logo does).
 */
function logoMenu(p: UniverseViewPlugin, e: Entity, at: HTMLElement, done: () => void) {
	const menu = uvMenu();
	menu.addItem((i) => i.setTitle("Choose a picture…").setIcon("image").onClick(() => {
		afterIndexed(p, done);
		pickLogo(p, e.key);
	}));
	menu.addItem((i) => i.setTitle("Draw it in the forge…").setIcon("pencil-ruler").onClick(() => new ArmsModal(p, {
		name: `${e.name} logo`,
		coa: null,
		save: async (coa) => {
			if (!coa) return;
			const file = await exportEmblem(p, `${e.name} logo`, coa, "arms", "svg", creditLine);
			const note = p.app.vault.getAbstractFileByPath(e.path);
			if (!file || !(note instanceof TFile)) return;
			afterIndexed(p, done);
			await p.editFrontmatter(note, (f) => {
				const key = LOGO_KEYS.find((k) => k in f) ?? "logo";
				f[key] = `[[${p.app.metadataCache.fileToLinktext(file, note.path, false)}]]`;
			}, `Logo for ${e.name}`);
		},
	}).open()));
	const r = at.getBoundingClientRect();
	menu.showAtPosition({ x: r.left, y: r.bottom });
}

/** Every note with a logo picture; a click changes it (a picture from the vault, or drawn in the forge). */
function renderLogos(p: UniverseViewPlugin, host: HTMLElement, filter = "") {
	const all = p.index.all().filter((e) => logoOf(p, e)).sort((a, b) => a.name.localeCompare(b.name));
	const redraw = () => {
		if (!host.isConnected) return;
		host.empty();
		renderLogos(p, host, filter);
	};
	if (!all.length) return void emptyState(host, "image", "No logos yet", "Use the New button to give a note a logo: a picture from your files, or one drawn in the forge.");
	const list = all.filter((e) => nameMatches(e.name, filter));
	if (!list.length) return void emptyState(host, "search", "Nothing matches", "No note with a logo has a name like that.");
	const box = el("section", { cls: "uv-emblem-group" }, host);
	const grid = el("div", { cls: "uv-arms-gallery" }, box);
	for (const e of list) {
		const card = el("div", { cls: "uv-arms-card" + (e.key === pickedKey ? " is-picked" : ""), attr: { role: "button", tabindex: "0", "aria-label": `${e.name}: double-click to change its logo, Alt+click to inspect` } }, grid);
		drawArms(el("div", { cls: "uv-arms-card-pic" }, card), logoOf(p, e)!, { width: 88 });
		el("span", { cls: "uv-arms-card-name", text: e.name }, card);
		const open = () => logoMenu(p, e, card, redraw);
		card.addEventListener("click", (evt) => {
			if (evt.altKey) return void p.inspect(e.key, "about");
			pickedKey = e.key;
			grid.querySelectorAll(".uv-arms-card.is-picked").forEach((c) => c.removeClass("is-picked"));
			card.addClass("is-picked");
		});
		card.addEventListener("dblclick", open);
		card.addEventListener("keydown", (evt) => {
			if (evt.key !== "Enter" && evt.key !== " ") return;
			evt.preventDefault();
			open();
		});
	}
}
