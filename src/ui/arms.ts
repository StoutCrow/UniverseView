import { Menu, Modal, Notice, Setting, TFile } from "obsidian";
import type UniverseViewPlugin from "../main";
import type { Entity } from "../types";
import { cultureColor, el, emptyState, iconButton, resourceUrl, svg } from "../render/common";
import { GROUP_KINDS, groupKind } from "../render/houses";
import { ARMORIA_KEYS, ARMS_KEYS, readArms, toCoa } from "../render/heraldry";
import type { Charge, Coa, Ordinary } from "../armoria/types";
import { DEFAULT_COLORS, divisions, lines, patterns } from "../armoria/data";
import { ordinaries } from "../armoria/ordinaries";
import { shields } from "../armoria/shields";
import { charges, chargeSets } from "../armoria/chargedata";
import { chargeCredit, isCharge, normalizeCoa, renderCoa } from "../armoria/render";
import { generate, sizeFor } from "../armoria/generate";
import { chargeAt, nearestPlace, toShield } from "../armoria/forge";
import { exportAll, exportEmblem, exportFolder, type ExportFormat } from "./armsexport";
import { panelTile } from "./toolpanel";
import { emblemStyle, onEmblemStyle } from "../armoria/themes";
import { allDocuments } from "./windows";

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
	if (!e || e.type !== "culture" || !p.moduleOn(ARMS_MODULE)) return null;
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

/** A realm's flag, when it has one and the Flags module is on. */
export function flagOf(p: UniverseViewPlugin, e: Entity | undefined): ShownArms | null {
	if (!e || (e.type !== "culture" && e.type !== "place") || !p.moduleOn(FLAGS_MODULE)) return null;
	const coa = coaOf(p, e, "flag");
	return coa ? { kind: "flag", coa } : null;
}

/** What stands for a society in small: a realm's flag before its arms, anyone else's arms before a flag. */
export function emblemOf(p: UniverseViewPlugin, e: Entity | undefined): ShownArms | null {
	if (e?.type === "place") return flagOf(p, e);
	if (!e || e.type !== "culture") return null;
	return groupKind(p, e) === "realm" ? flagOf(p, e) ?? armsOf(p, e) : armsOf(p, e) ?? flagOf(p, e);
}

/**
 * A person's crest: the coat of arms of the first house they belong to that has one, worn as a small badge on
 * their picture (inspector, cards), so you see whose house they are at a glance. Null for anyone else.
 */
export function crestOf(p: UniverseViewPlugin, e: Entity | undefined): ShownArms | null {
	if (e?.type !== "person" || !p.moduleOn(ARMS_MODULE)) return null;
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

/** Each design drawn once, as a picture (which keeps its ids and styles to itself). */
const pictures = new Map<string, string>();
export function armsUrl(coa: Coa, gradient = true): string {
	// Drawn in the theme's colours and finish (exports use renderCoa's standard colours instead).
	const st = emblemStyle();
	const key = JSON.stringify(coa) + gradient + st.id;
	let url = pictures.get(key);
	if (!url) {
		if (pictures.size > 400) pictures.clear();
		url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(renderCoa(coa, { gradient: gradient && st.gradient, palette: st.palette, border: st.border }));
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
function tincturePicker(parent: HTMLElement, value: string, onChange: (v: string) => void, allowPatterns = true) {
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
				const b = el("button", { cls: "uv-forge-swatch" + (t === cur ? " is-on" : ""), attr: { "aria-label": tinctureLabel(t), title: tinctureLabel(t), "aria-pressed": String(t === cur) } }, group);
				b.style.setProperty("--swatch", emblemStyle().palette[t] ?? DEFAULT_COLORS[t]);
				b.addEventListener("click", () => pick(t));
			}
		}
		// Your own colour, beyond heraldry's.
		const own = el("input", { cls: "uv-forge-own", attr: { type: "color", "aria-label": "Your own colour", title: "Your own colour" } }, row);
		own.value = cur.startsWith("#") ? cur : "#888888";
		own.addEventListener("change", () => pick(own.value));
	};
	swatches(box, isPattern ? "" : kind, (t) => onChange(t));
	if (!allowPatterns) return;
	const names = Object.keys(patterns).filter((n) => n !== "semy");
	const pats = el("details", { cls: "uv-forge-patterns" }, box);
	pats.open = isPattern;
	el("summary", { text: isPattern ? `Pattern: ${nameLabel(kind)}` : "Patterns (ermine, vair, chequy…)" }, pats);
	tiles(pats, names.map((n) => ({ value: n, label: nameLabel(n), picture: () => armsUrl({ t1: `${n}-${t1}-${t2}`, shield: "square" }, false) })), isPattern ? kind : "", (n) => onChange(`${n}-${t1}-${t2}${size ? "-" + size : ""}`), "is-small");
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
		const grid = el("div", { cls: "uv-charge-grid" }, this.contentEl);
		const credit = el("div", { cls: "uv-charge-credit", text: "Pictures from Armoria, each under its own licence (shown on hover)." }, this.contentEl);
		const show = (names: string[]) => {
			grid.empty();
			for (const n of names.filter(isCharge)) {
				const line = creditLine(n);
				const b = el("button", { cls: "uv-charge-tile", attr: { title: line, "aria-label": nameLabel(n) } }, grid);
				el("img", { attr: { src: armsUrl({ t1: "argent", shield: "heater", charges: [{ charge: n, t: "gules", p: "e", size: 1.5 }] }, false), alt: "", loading: "lazy" } }, b);
				el("span", { text: nameLabel(n) }, b);
				b.addEventListener("mouseenter", () => credit.setText(line));
				b.addEventListener("click", () => {
					this.onPick(n);
					this.close();
				});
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

/** Which layer of the design the forge is working on. */
type Layer = { kind: "shield" } | { kind: "field" } | { kind: "division" } | { kind: "ordinary"; i: number } | { kind: "charge"; i: number };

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
		this.modalEl.addClass("universeview-scope", "uv-arms-modal", "uv-forge-modal", "uv-tp");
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
		el("div", { cls: "uv-forge-hint", text: "Click a charge to pick it · drag it to move it" }, left);
		const tools = el("div", { cls: "uv-arms-tools" }, left);
		iconButton(tools, "dices", target.kind === "flag" ? "Random flag" : "Random arms", () => this.change(() => {
			const { seed: _seed, ...made } = generate();
			this.coa = { ...made, shield: this.coa.shield };
			this.layer = { kind: "field" };
		}));
		iconButton(tools, "undo-2", "Undo (Ctrl+Z)", () => this.undo());
		iconButton(tools, "download", "Export as a picture", (evt) => this.exportMenu(evt));
		if (target.pickFile) iconButton(tools, "image", "Use a picture from your files", () => target.pickFile?.());
		const right = el("div", { cls: "uv-forge-right" }, wrap);
		this.strip = el("div", { cls: "uv-forge-strip uv-tp-grid is-pics", attr: { role: "tablist", "aria-label": "Layers" } }, right);
		this.panel = el("div", { cls: "uv-forge-panel" }, right);
		this.credits = el("div", { cls: "uv-arms-credits" }, this.contentEl);
		const foot = new Setting(this.contentEl);
		if (target.coa) foot.addButton((b) => b.setButtonText(target.kind === "flag" ? "Remove flag" : "Remove arms").setDestructive().onClick(() => void Promise.resolve(target.save(null)).then(() => this.close())));
		foot.addButton((b) => b.setButtonText("Save").setCta().onClick(() => void Promise.resolve(target.save(normalizeCoa(this.coa))).then(() => this.close())));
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
		const m = new Menu();
		for (const f of ["svg", "png"] as ExportFormat[]) {
			m.addItem((i) => i.setTitle(`Save as ${f.toUpperCase()} in ${exportFolder(this.plugin)}`).setIcon(f === "svg" ? "file-code" : "file-image").onClick(() => void exportEmblem(this.plugin, this.target.name, coa, kind, f, creditLine)));
		}
		m.addItem((i) => i.setTitle("Copy as SVG").setIcon("copy").onClick(() => {
			void navigator.clipboard?.writeText(renderCoa(coa, { size: 500 })).then(() => new Notice("Copied the picture as SVG."));
		}));
		m.showAtMouseEvent(evt);
	}

	/** Click the big picture to pick the charge under the pointer (or the field); drag a charge to another place. */
	private dragOnStage() {
		const stage = this.stage;
		let drag: { i: number; x: number; y: number; moved: boolean; dot?: HTMLElement } | undefined;
		const at = (evt: PointerEvent): [number, number] => {
			const r = this.preview.getBoundingClientRect();
			return toShield(this.coa, (evt.clientX - r.left) / r.width, (evt.clientY - r.top) / r.height);
		};
		stage.addEventListener("pointerdown", (evt) => {
			if (evt.button !== 0) return;
			const [x, y] = at(evt);
			const i = chargeAt(this.coa, x, y);
			if (i < 0) {
				this.layer = { kind: "field" };
				this.draw();
				return;
			}
			this.layer = { kind: "charge", i };
			this.draw();
			drag = { i, x: evt.clientX, y: evt.clientY, moved: false };
			stage.setPointerCapture(evt.pointerId);
		});
		stage.addEventListener("pointermove", (evt) => {
			if (!drag) return;
			if (!drag.moved && Math.hypot(evt.clientX - drag.x, evt.clientY - drag.y) < 6) return;
			drag.moved = true;
			drag.dot ??= el("div", { cls: "uv-forge-drag" }, stage);
			const r = stage.getBoundingClientRect();
			drag.dot.style.setProperty("--x", `${evt.clientX - r.left}px`);
			drag.dot.style.setProperty("--y", `${evt.clientY - r.top}px`);
		});
		stage.addEventListener("pointerup", (evt) => {
			const d = drag;
			drag = undefined;
			d?.dot?.remove();
			if (!d?.moved) return;
			const [x, y] = at(evt);
			const place = nearestPlace(this.coa.shield, x, y);
			this.change(() => {
				const c = this.coa.charges?.[d.i];
				if (c) c.p = place;
			});
		});
	}

	private draw() {
		this.fixLayer();
		const coa = this.coa;
		this.preview.src = armsUrl(normalizeCoa(coa) ?? { t1: "argent" });
		this.drawStrip();
		this.drawPanel();
		// Credit for every picture the design uses, as their licences ask.
		const used = [...new Set((coa.charges ?? []).map((c) => c.charge).filter((n) => !n.startsWith("inescutcheon")))];
		this.credits.setText(`Drawn with Armoria by Azgaar (MIT).${used.length ? " Charges: " + used.map(creditLine).join("; ") + "." : ""}`);
	}

	/** The layers as pictures: shape, field, division, each ordinary and charge alone, then Add buttons. */
	private drawStrip() {
		const s = this.strip;
		s.empty();
		const coa = this.coa;
		const shield = coa.shield ?? "heater";
		const same = (a: Layer) => a.kind === this.layer.kind && (!("i" in a) || ("i" in this.layer && a.i === this.layer.i));
		const tab = (l: Layer, label: string, picture: string) => {
			const b = panelTile(s, {
				picture: (box) => el("img", { attr: { src: picture, alt: "" } }, box),
				label,
				on: same(l),
				cls: "uv-forge-layer",
				run: () => {
					this.layer = l;
					this.draw();
				},
			});
			b.setAttribute("role", "tab");
			b.setAttribute("aria-selected", String(same(l)));
			b.removeAttribute("aria-pressed");
		};
		tab({ kind: "shield" }, this.target.kind === "flag" ? "Shape" : "Shield", armsUrl({ t1: "argent", shield }, false));
		tab({ kind: "field" }, "Field", armsUrl({ t1: coa.t1, shield }, false));
		if (coa.division) tab({ kind: "division" }, nameLabel(coa.division.division), armsUrl({ t1: coa.t1, shield, division: coa.division }, false));
		(coa.ordinaries ?? []).forEach((o, i) => tab({ kind: "ordinary", i }, nameLabel(o.ordinary), armsUrl({ t1: "argent", shield, ordinaries: [{ ...o, t: o.t }] }, false)));
		(coa.charges ?? []).forEach((c, i) => tab({ kind: "charge", i }, nameLabel(c.charge), armsUrl({ t1: "argent", shield, charges: [{ ...c, p: "e", size: 1.4 }] }, false)));
		const add = el("div", { cls: "uv-forge-add uv-tp-grid is-pics" }, s);
		const addBtn = (label: string, ic: string, run: () => void) => {
			panelTile(add, { icon: ic, label, cls: "uv-forge-add-btn", run });
		};
		if (!coa.division) addBtn("Divide", "split", () => this.change(() => {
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
			if (remove) iconButton(h, "trash-2", "Remove", () => this.change(remove));
		};
		const sub = (text: string) => el("div", { cls: "uv-forge-sub", text }, p);
		const lineTiles = (current: string | undefined, apply: (v: string) => void, base: Coa) => {
			sub("Line");
			tiles(p, Object.keys(lines.data).map((ln) => ({ value: ln, label: nameLabel(ln), picture: () => armsUrl({ ...base, ...(base.division ? { division: { ...base.division, line: ln } } : {}), ...(base.ordinaries ? { ordinaries: base.ordinaries.map((o) => ({ ...o, line: ln })) } : {}) }, false) })), current ?? "straight", (v) => this.change(() => apply(v)), "is-small");
		};
		if (l.kind === "shield") {
			head(this.target.kind === "flag" ? "Shape" : "Shield");
			const shapes = this.target.kind === "flag" ? FLAG_SHAPES : Object.keys(shields.data).filter((s) => s !== "no");
			tiles(p, shapes.map((s) => ({ value: s, label: nameLabel(s), picture: () => armsUrl({ t1: coa.t1, shield: s }, false) })), shield, (v) => this.change(() => (coa.shield = v)));
			return;
		}
		if (l.kind === "field") {
			head("Field");
			tincturePicker(p, coa.t1, (v) => this.change(() => (coa.t1 = v)));
			return;
		}
		if (l.kind === "division" && coa.division) {
			const d = coa.division;
			head("Division", () => (coa.division = undefined));
			tiles(p, Object.keys(divisions.data).map((dv) => ({ value: dv, label: nameLabel(dv), picture: () => armsUrl({ t1: coa.t1, shield, division: { division: dv, t: d.t } }, false) })), d.division, (v) => this.change(() => (d.division = v)));
			sub("Tincture");
			tincturePicker(p, d.t, (v) => this.change(() => (d.t = v)));
			if (divisions.data[d.division]?.templateLined) lineTiles(d.line, (v) => (d.line = v), { t1: coa.t1, shield, division: d });
			return;
		}
		if (l.kind === "ordinary") {
			const o = coa.ordinaries?.[l.i];
			if (!o) return;
			head(nameLabel(o.ordinary), () => coa.ordinaries?.splice(l.i, 1));
			tiles(p, Object.keys(ordinaries.data).map((n) => ({ value: n, label: nameLabel(n), picture: () => armsUrl({ t1: coa.t1, shield, ordinaries: [{ ordinary: n, t: o.t }] }, false) })), o.ordinary, (v) => this.change(() => (o.ordinary = v)));
			sub("Tincture");
			tincturePicker(p, o.t, (v) => this.change(() => (o.t = v)));
			if (ordinaries.data[o.ordinary]?.templateLined) lineTiles(o.line, (v) => (o.line = v), { t1: coa.t1, shield, ordinaries: [o] });
			if (coa.division) {
				sub("Lies on");
				chips(p, ON_CHOICES, o.divided ?? "", (v) => this.change(() => (o.divided = (v || undefined) as Ordinary["divided"])));
			}
			chips(p, [["below", "Below the charges"], ["above", "Above the charges"]], o.above ? "above" : "below", (v) => this.change(() => (o.above = v === "above" ? 1 : undefined)));
			return;
		}
		if (l.kind === "charge") {
			const c = coa.charges?.[l.i];
			if (!c) return;
			head(nameLabel(c.charge), () => coa.charges?.splice(l.i, 1));
			const swap = el("button", { cls: "uv-forge-swap", attr: { title: creditLine(c.charge) } }, p);
			el("img", { attr: { src: armsUrl({ t1: "argent", shield: "heater", charges: [{ charge: c.charge, t: c.t, p: "e", size: 1.5 }] }, false), alt: "" } }, swap);
			el("span", { text: "Another charge…" }, swap);
			swap.addEventListener("click", () => new ChargePickModal(this.plugin, (n) => this.change(() => (c.charge = n))).open());
			const colours = charges.data[c.charge]?.colors ?? 1;
			sub("Tincture");
			tincturePicker(p, c.t, (v) => this.change(() => (c.t = v)), false);
			if (colours > 1) {
				sub("Second tincture");
				tincturePicker(p, c.t2 ?? c.t, (v) => this.change(() => (c.t2 = v)), false);
			}
			if (colours > 2) {
				sub("Third tincture");
				tincturePicker(p, c.t3 ?? c.t, (v) => this.change(() => (c.t3 = v)), false);
			}
			sub("Where (or drag it on the shield)");
			tiles(p, PRESETS.map((x) => ({ value: x, label: POSITION_WORDS[x] ?? x, picture: () => armsUrl({ t1: "argent", shield, charges: [{ charge: "roundel", t: "sable", p: x, size: sizeFor(x) * 0.8 }] }, false) })), c.p, (v) => this.change(() => {
				c.p = v;
				c.size = sizeFor(v, coa.ordinaries?.[0]?.ordinary ?? null, coa.division?.division ?? null);
			}), "is-small");
			sub("Size");
			const size = el("input", { cls: "slider", attr: { type: "range", min: "0.1", max: "3", step: "0.05", "aria-label": "Size" } }, p);
			size.value = String(c.size ?? 1);
			size.addEventListener("change", () => this.change(() => (c.size = Number(size.value))));
			chips(p, [["", "Facing right"], ["sinister", "Facing left"]], c.sinister ? "sinister" : "", (v) => this.change(() => (c.sinister = v ? 1 : undefined)));
			chips(p, [["", "Upright"], ["reversed", "Upside down"]], c.reversed ? "reversed" : "", (v) => this.change(() => (c.reversed = v ? 1 : undefined)));
			if (coa.division) {
				sub("Lies on");
				chips(p, ON_CHOICES, c.divided ?? "", (v) => this.change(() => (c.divided = (v || undefined) as Charge["divided"])));
			}
		}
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

/** A gallery's bar: save every design shown as pictures in the export folder. */
function exportBar(p: UniverseViewPlugin, host: HTMLElement, rows: { e: Entity; coa: Coa }[], kind: EmblemKind) {
	if (!rows.length) return;
	const bar = el("div", { cls: "uv-forge-exportbar" }, host);
	el("span", { cls: "universeview-dash-muted", text: `${rows.length} ${kind === "flag" ? "flag" : "coat"}${rows.length === 1 ? "" : "s"}${kind === "flag" ? "" : " of arms"} · save them all in ${exportFolder(p)}:` }, bar);
	for (const f of ["svg", "png"] as ExportFormat[]) {
		el("button", { text: `As ${f.toUpperCase()}` }, bar).addEventListener("click", () => void exportAll(p, rows, kind, f, creditLine));
	}
}

/**
 * Shields or flags laid out in groups named with the vault's own words for each kind of society (Realms, Houses…),
 * places last, and the ones still without a design gathered at the end, so a page never opens on empty tiles.
 * Plain pictures with their names, no boxes; a click (or Enter) edits one.
 */
function emblemGroups(p: UniverseViewPlugin, host: HTMLElement, list: Entity[], kind: EmblemKind, redraw: () => void) {
	const shownOf = (e: Entity) => (kind === "flag" ? flagOf(p, e) : armsOf(p, e));
	const groups = new Map<string, Entity[]>();
	const without: Entity[] = [];
	const ORDER = ["realm", "house"];
	for (const e of list) {
		if (!shownOf(e)) {
			without.push(e);
			continue;
		}
		const k = e.type === "culture" ? groupKind(p, e) : "place";
		groups.set(k, [...(groups.get(k) ?? []), e]);
	}
	const keys = [...groups.keys()].sort((a, b) => (a === "place" ? 1 : 0) - (b === "place" ? 1 : 0) || ((ORDER.indexOf(a) + 1 || 9) - (ORDER.indexOf(b) + 1 || 9)) || a.localeCompare(b));
	const title = (k: string) => (k === "place" ? "Places" : GROUP_KINDS[k as keyof typeof GROUP_KINDS]?.plural ?? "Other societies");
	const section = (heading: string, items: Entity[], empty: boolean) => {
		const box = el("section", { cls: "uv-emblem-group" + (empty ? " is-without" : "") }, host);
		el("h3", { cls: "universeview-module-title uv-emblem-group-head", text: heading }, box);
		const grid = el("div", { cls: "uv-arms-gallery" + (kind === "flag" ? " is-flags" : "") }, box);
		for (const e of items) {
			const shown = shownOf(e);
			const card = el("div", { cls: "uv-arms-card", attr: { role: "button", tabindex: "0", title: `Edit the ${kind === "flag" ? "flag" : "arms"} of ${e.name}` } }, grid);
			const pic = el("div", { cls: "uv-arms-card-pic" + (shown ? "" : " is-empty") }, card);
			const size = empty ? 40 : kind === "flag" ? 104 : 88;
			if (shown) drawArms(pic, shown, kind === "flag" ? { width: size, height: size } : { width: size });
			else svg("path", { d: shields.data[kind === "flag" ? "flag" : "heater"].path, class: "uv-arms-blank" }, svg("svg", { viewBox: "0 0 200 200", width: size, height: size }, pic));
			el("span", { cls: "uv-arms-card-name", text: e.name }, card);
			const open = () => editArms(p, e, () => host.isConnected && redraw(), kind);
			card.addEventListener("click", open);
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

/** The module's page: every house's shield (and any society with arms), grouped by kind. A click edits them. */
export function renderArmsGallery(p: UniverseViewPlugin, host: HTMLElement) {
	host.empty();
	const houses = p.index.all("culture").filter((c) => groupKind(p, c) === "house" || readArms(c.props) || c.props[ARMORIA_KEYS.coa]).sort((a, b) => a.name.localeCompare(b.name));
	if (!houses.length) {
		emptyState(host, "shield", "No houses yet", "Houses (and any society with a coat of arms) show their shields here.");
		return;
	}
	exportBar(p, host, houses.flatMap((e) => (readArms(e.props)?.image ? [] : [{ e, coa: coaOf(p, e) }])).filter((r): r is { e: Entity; coa: Coa } => !!r.coa), "arms");
	emblemGroups(p, host, houses, "arms", () => renderArmsGallery(p, host));
}

/** The Flags module's page: every realm's flag (and any society with one), grouped by kind. A click edits them. */
export function renderFlagsGallery(p: UniverseViewPlugin, host: HTMLElement) {
	host.empty();
	// Societies that are realms, the top lands of the realm tree, and anything that already has a flag.
	const tree = p.realms();
	const tops = [...tree.nodes.values()].filter((n) => n.depth === 0 && n.nature === "realm").map((n) => p.index.get(n.key));
	const realms = [...new Set([...p.index.all("culture").filter((c) => flies(p, c)), ...tops, ...p.index.all("place").filter((x) => x.props[FLAG_KEY])])]
		.filter((x): x is Entity => !!x)
		.sort((a, b) => a.name.localeCompare(b.name));
	if (!realms.length) {
		emptyState(host, "flag", "No realms yet", "Realms (and any society with a flag) show their flags here.");
		return;
	}
	exportBar(p, host, realms.map((e) => ({ e, coa: coaOf(p, e, "flag") })).filter((r): r is { e: Entity; coa: Coa } => !!r.coa), "flag");
	emblemGroups(p, host, realms, "flag", () => renderFlagsGallery(p, host));
}
/** Which Heraldry tab was last open (for the session). */
let heraldryTab: EmblemKind = "arms";

/**
 * The Heraldry page: coats of arms and flags on one page, a tab for each module that is on (each module
 * keeps its own switch). Each tab is the gallery it used to be a page for.
 */
export function renderHeraldry(p: UniverseViewPlugin, host: HTMLElement) {
	host.empty();
	const kinds = ([["arms", "Coats of arms", "shield", ARMS_MODULE], ["flag", "Flags", "flag", FLAGS_MODULE]] as const).filter(([, , , m]) => p.moduleOn(m));
	if (!kinds.length) return;
	if (!kinds.some(([k]) => k === heraldryTab)) heraldryTab = kinds[0][0];
	if (kinds.length > 1) {
		// The dashboard's own sub-tabs (as in Settings), so every tab style in Appearance applies.
		const bar = el("div", { cls: "uv-subtabs uv-heraldry-tabs", attr: { role: "tablist" } }, host);
		for (const [k, label] of kinds) {
			const b = el("button", { cls: "uv-subtab" + (k === heraldryTab ? " is-on" : ""), text: label, attr: { role: "tab", "aria-selected": String(k === heraldryTab) } }, bar);
			b.addEventListener("click", () => {
				heraldryTab = k;
				renderHeraldry(p, host);
			});
		}
	}
	const page = el("div", { cls: "uv-heraldry-page" }, host);
	if (heraldryTab === "flag") renderFlagsGallery(p, page);
	else renderArmsGallery(p, page);
}
