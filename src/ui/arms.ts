import { Modal, Notice, Setting, TFile } from "obsidian";
import type UniverseViewPlugin from "../main";
import type { Entity } from "../types";
import { cultureColor, el, emptyState, iconButton, resourceUrl, svg } from "../render/common";
import { groupKind } from "../render/houses";
import { ARMORIA_KEYS, ARMS_KEYS, readArms, toCoa } from "../render/heraldry";
import type { Charge, Coa, Ordinary } from "../armoria/types";
import { DEFAULT_COLORS, divisions, lines, patterns } from "../armoria/data";
import { ordinaries } from "../armoria/ordinaries";
import { shields } from "../armoria/shields";
import { charges, chargeSets } from "../armoria/chargedata";
import { chargeCredit, isCharge, normalizeCoa, renderCoa } from "../armoria/render";
import { generate, sizeFor } from "../armoria/generate";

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

/** Each design drawn once, as a picture (which keeps its ids and styles to itself). */
const pictures = new Map<string, string>();
export function armsUrl(coa: Coa, gradient = true): string {
	const key = JSON.stringify(coa) + gradient;
	let url = pictures.get(key);
	if (!url) {
		if (pictures.size > 400) pictures.clear();
		url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(renderCoa(coa, { gradient }));
		pictures.set(key, url);
	}
	return url;
}

/** Draws a coat of arms into an SVG or HTML parent, in a box of the given size. A picture of the arms wins. */
export function drawArms(parent: Element, a: ShownArms, box: { x?: number; y?: number; width: number; height?: number; cls?: string }): SVGSVGElement {
	const h = box.height ?? box.width * 1.2;
	const root = svg("svg", { viewBox: `0 0 ${box.width} ${h}`, x: box.x, y: box.y, width: box.width, height: h, class: "uv-arms" + (box.cls ? " " + box.cls : ""), role: "img" }, parent);
	const href = a.imageUrl ?? (a.coa ? armsUrl(a.coa) : undefined);
	if (href) svg("image", { href, x: 0, y: 0, width: box.width, height: h, preserveAspectRatio: "xMidYMid meet" }, root);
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
const selectEl = (parent: HTMLElement, options: [string, string][], value: string, onChange: (v: string) => void, cls = "dropdown") => {
	const s = el("select", { cls }, parent);
	for (const [v, label] of options) el("option", { text: label, attr: { value: v } }, s);
	if (!options.some(([v]) => v === value)) el("option", { text: value, attr: { value } }, s);
	s.value = value;
	s.addEventListener("change", () => onChange(s.value));
	return s;
};

/** A tincture: a plain one, or a pattern of two (with its size). Semy patterns keep their charge. */
function tinctureControl(parent: HTMLElement, value: string, onChange: (v: string) => void, allowPatterns = true) {
	const box = el("span", { cls: "uv-arms-tincture" }, parent);
	const palette = Object.keys(DEFAULT_COLORS);
	const [kind, t1 = "argent", t2 = "azure", size = ""] = value.includes("-") ? value.split("-") : [value];
	const plain: [string, string][] = palette.map((t) => [t, tinctureLabel(t)]);
	if (!value.includes("-") && !palette.includes(value)) plain.unshift([value, tinctureLabel(value)]);
	const patternNames = Object.keys(patterns).filter((n) => n !== "semy");
	const options: [string, string][] = [...plain, ...(allowPatterns ? patternNames.map((n): [string, string] => [`~${n}`, `Pattern: ${nameLabel(n)}`]) : [])];
	if (kind.startsWith("semy_of_")) options.push([`~${kind}`, `Pattern: semy of ${nameLabel(kind.slice(8))}`]);
	const isPattern = value.includes("-");
	selectEl(box, options, isPattern ? `~${kind}` : kind, (v) => onChange(v.startsWith("~") ? `${v.slice(1)}-${t1}-${t2}${size ? "-" + size : ""}` : v));
	if (isPattern) {
		const join = (a: string, b: string, s: string) => onChange(`${kind}-${a}-${b}${s ? "-" + s : ""}`);
		selectEl(box, plain, t1, (v) => join(v, t2, size));
		selectEl(box, plain, t2, (v) => join(t1, v, size));
		selectEl(box, [["", "Standard size"], ["big", "Big"], ["bigger", "Bigger"], ["small", "Small"], ["smaller", "Smaller"], ["smallest", "Smallest"]], size, (v) => join(t1, t2, v));
	}
}

/** Picks a charge from Armoria's pictures, a category at a time, each with its author and licence. */
class ChargePickModal extends Modal {
	private cat = "conventional";
	constructor(private plugin: UniverseViewPlugin, private onPick: (charge: string) => void) {
		super(plugin.app);
	}

	onOpen() {
		this.titleEl.setText("Choose a charge");
		this.modalEl.addClass("universeview-scope", "uv-charge-pick");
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

/** Armoria's editor, reworked: the design on the left, its parts on the right, every change shown at once. */
export class ArmsModal extends Modal {
	private coa: Coa;
	private history: string[] = [];
	private preview!: HTMLImageElement;
	private parts!: HTMLElement;
	private credits!: HTMLElement;

	constructor(private plugin: UniverseViewPlugin, private target: ArmsTarget) {
		super(plugin.app);
		this.coa = clone(target.coa ?? { t1: "azure", shield: target.kind === "flag" ? FLAG_SHAPES[0] : "heater" });
	}

	onOpen() {
		const { target } = this;
		this.titleEl.setText(`${target.kind === "flag" ? "Flag" : "Coat of arms"}: ${target.name}`);
		this.modalEl.addClass("universeview-scope", "uv-arms-modal");
		if (target.imageUrl) {
			const pic = new Setting(this.contentEl).setName("A picture is shown").setDesc("This note's arms are a picture (arms-image), drawn instead of the design below.");
			pic.settingEl.addClass("uv-arms-fullrow");
			el("img", { cls: "uv-arms-picture", attr: { src: target.imageUrl, alt: "" } }, pic.controlEl);
			if (target.clearImage) pic.addButton((b) => b.setButtonText("Use the design instead").onClick(() => target.clearImage?.()));
		}
		const wrap = el("div", { cls: "uv-arms-editor" }, this.contentEl);
		const left = el("div", { cls: "uv-arms-stage" }, wrap);
		this.preview = el("img", { cls: "uv-arms-big", attr: { alt: "" } }, left);
		const tools = el("div", { cls: "uv-arms-tools" }, left);
		iconButton(tools, "dices", target.kind === "flag" ? "Random flag" : "Random arms", () => this.change(() => {
			const { seed: _seed, ...made } = generate();
			this.coa = { ...made, shield: this.coa.shield };
		}));
		iconButton(tools, "undo-2", "Undo", () => this.undo());
		if (target.pickFile) iconButton(tools, "image", "Use a picture from your files", () => target.pickFile?.());
		this.parts = el("div", { cls: "uv-arms-parts" }, wrap);
		this.credits = el("div", { cls: "uv-arms-credits" }, this.contentEl);
		const foot = new Setting(this.contentEl);
		if (target.coa) foot.addButton((b) => b.setButtonText(target.kind === "flag" ? "Remove flag" : "Remove arms").setDestructive().onClick(() => void Promise.resolve(target.save(null)).then(() => this.close())));
		foot.addButton((b) => b.setButtonText("Save").setCta().onClick(() => void Promise.resolve(target.save(normalizeCoa(this.coa))).then(() => this.close())));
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
		this.draw();
	}

	private draw() {
		this.preview.src = armsUrl(normalizeCoa(this.coa) ?? { t1: "argent" });
		const p = this.parts;
		p.empty();
		const coa = this.coa;
		const row = (parent: HTMLElement, name: string) => {
			const r = el("div", { cls: "uv-arms-row" }, parent);
			el("span", { cls: "uv-arms-label", text: name }, r);
			return el("span", { cls: "uv-arms-controls" }, r);
		};
		const section = (title: string, add?: [string, () => void]) => {
			const s = el("div", { cls: "uv-arms-section" }, p);
			const h = el("div", { cls: "uv-arms-section-head" }, s);
			el("span", { text: title }, h);
			if (add) el("button", { cls: "uv-arms-add", text: add[0] }, h).addEventListener("click", () => this.change(add[1]));
			return s;
		};

		const general = section(this.target.kind === "flag" ? "Flag" : "Shield");
		selectEl(row(general, "Shape"), (this.target.kind === "flag" ? FLAG_SHAPES : Object.keys(shields.data).filter((s) => s !== "no")).map((s): [string, string] => [s, nameLabel(s)]), coa.shield ?? "heater", (v) => this.change(() => (coa.shield = v)));
		tinctureControl(row(general, "Field"), coa.t1, (v) => this.change(() => (coa.t1 = v)));

		const div = section("Division");
		selectEl(row(div, "Divided"), [["", "Not divided"], ...Object.keys(divisions.data).map((d): [string, string] => [d, nameLabel(d)])], coa.division?.division ?? "", (v) => this.change(() => {
			coa.division = v ? { division: v, t: coa.division?.t ?? (coa.t1 === "argent" ? "gules" : "argent"), line: coa.division?.line } : undefined;
		}));
		if (coa.division) {
			const d = coa.division;
			tinctureControl(row(div, "Tincture"), d.t, (v) => this.change(() => (d.t = v)));
			if (divisions.data[d.division]?.templateLined) selectEl(row(div, "Line"), Object.keys(lines.data).map((l): [string, string] => [l, nameLabel(l)]), d.line ?? "straight", (v) => this.change(() => (d.line = v)));
		}

		const ords = section("Ordinaries", ["Add", () => (coa.ordinaries = [...(coa.ordinaries ?? []), { ordinary: "fess", t: coa.t1 === "or" ? "gules" : "or" }])]);
		(coa.ordinaries ?? []).forEach((o: Ordinary, i) => {
			const box = el("div", { cls: "uv-arms-item" }, ords);
			const head = row(box, `${i + 1}.`);
			selectEl(head, Object.keys(ordinaries.data).map((n): [string, string] => [n, nameLabel(n)]), o.ordinary, (v) => this.change(() => (o.ordinary = v)));
			iconButton(head, "trash-2", "Remove", () => this.change(() => coa.ordinaries?.splice(i, 1)));
			tinctureControl(row(box, "Tincture"), o.t, (v) => this.change(() => (o.t = v)));
			if (ordinaries.data[o.ordinary]?.templateLined) selectEl(row(box, "Line"), Object.keys(lines.data).map((l): [string, string] => [l, nameLabel(l)]), o.line ?? "straight", (v) => this.change(() => (o.line = v)));
			if (coa.division) selectEl(row(box, "On"), [["", "The whole shield"], ["field", "The field only"], ["division", "The division only"], ["counter", "Counterchanged"]], o.divided ?? "", (v) => this.change(() => (o.divided = (v || undefined) as Ordinary["divided"])));
			const above = el("label", { cls: "uv-arms-check" }, row(box, ""));
			const cb = el("input", { attr: { type: "checkbox" } }, above);
			cb.checked = !!o.above;
			el("span", { text: "Above the charges" }, above);
			cb.addEventListener("change", () => this.change(() => (o.above = cb.checked ? 1 : undefined)));
		});

		const chs = section("Charges", ["Add", () => new ChargePickModal(this.plugin, (n) => this.change(() => (coa.charges = [...(coa.charges ?? []), { charge: n, t: coa.t1 === "or" ? "sable" : "or", p: "e", size: sizeFor("e") }]))).open()]);
		(coa.charges ?? []).forEach((c: Charge, i) => {
			const box = el("div", { cls: "uv-arms-item" }, chs);
			const head = row(box, `${i + 1}.`);
			const pick = el("button", { cls: "uv-arms-charge", attr: { title: creditLine(c.charge) } }, head);
			el("img", { attr: { src: armsUrl({ t1: "argent", charges: [{ charge: c.charge, t: "gules", p: "e", size: 1.5 }] }, false), alt: "" } }, pick);
			el("span", { text: nameLabel(c.charge) }, pick);
			pick.addEventListener("click", () => new ChargePickModal(this.plugin, (n) => this.change(() => (c.charge = n))).open());
			iconButton(head, "trash-2", "Remove", () => this.change(() => coa.charges?.splice(i, 1)));
			const colours = charges.data[c.charge]?.colors ?? 1;
			tinctureControl(row(box, "Tincture"), c.t, (v) => this.change(() => (c.t = v)), false);
			if (colours > 1) tinctureControl(row(box, "Second"), c.t2 ?? c.t, (v) => this.change(() => (c.t2 = v)), false);
			if (colours > 2) tinctureControl(row(box, "Third"), c.t3 ?? c.t, (v) => this.change(() => (c.t3 = v)), false);
			selectEl(row(box, "Where"), PRESETS.map((x): [string, string] => [x, POSITION_WORDS[x] ?? x]), c.p, (v) => this.change(() => {
				c.p = v;
				c.size = sizeFor(v, coa.ordinaries?.[0]?.ordinary ?? null, coa.division?.division ?? null);
			}));
			const size = el("input", { cls: "slider", attr: { type: "range", min: "0.1", max: "3", step: "0.05", "aria-label": "Size" } }, row(box, "Size"));
			size.value = String(c.size ?? 1);
			size.addEventListener("change", () => this.change(() => (c.size = Number(size.value))));
			const flips = row(box, "");
			for (const [k, label] of [["sinister", "Facing the other way"], ["reversed", "Upside down"]] as const) {
				const l = el("label", { cls: "uv-arms-check" }, flips);
				const cb = el("input", { attr: { type: "checkbox" } }, l);
				cb.checked = !!c[k];
				el("span", { text: label }, l);
				cb.addEventListener("change", () => this.change(() => (c[k] = cb.checked ? 1 : undefined)));
			}
			if (coa.division) selectEl(row(box, "On"), [["", "The whole shield"], ["field", "The field only"], ["division", "The division only"], ["counter", "Counterchanged"]], c.divided ?? "", (v) => this.change(() => (c.divided = (v || undefined) as Charge["divided"])));
		});

		// Credit for every picture the design uses, as their licences ask.
		this.credits.empty();
		const used = [...new Set((coa.charges ?? []).map((c) => c.charge).filter((n) => !n.startsWith("inescutcheon")))];
		this.credits.setText(`Drawn with Armoria by Azgaar (MIT).${used.length ? " Charges: " + used.map(creditLine).join("; ") + "." : ""}`);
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

/** The module's page: every house's shield, and the ones still without arms. A click edits them. */
export function renderArmsGallery(p: UniverseViewPlugin, host: HTMLElement) {
	host.empty();
	const houses = p.index.all("culture").filter((c) => groupKind(p, c) === "house" || readArms(c.props) || c.props[ARMORIA_KEYS.coa]).sort((a, b) => a.name.localeCompare(b.name));
	if (!houses.length) {
		emptyState(host, "shield", "No houses yet", "Houses (and any society with a coat of arms) show their shields here.");
		return;
	}
	const grid = el("div", { cls: "uv-arms-gallery" }, host);
	for (const h of houses) {
		const card = el("button", { cls: "uv-arms-card", attr: { title: `Edit the arms of ${h.name}` } }, grid);
		const a = armsOf(p, h);
		const pic = el("div", { cls: "uv-arms-card-pic" + (a ? "" : " is-empty") }, card);
		if (a) drawArms(pic, a, { width: 64 });
		else svg("path", { d: shields.data.heater.path, class: "uv-arms-blank" }, svg("svg", { viewBox: "0 0 200 200", width: 64, height: 64 }, pic));
		el("span", { cls: "uv-arms-card-name", text: h.name }, card);
		if (!a) el("span", { cls: "uv-arms-card-hint", text: "No arms yet" }, card);
		card.addEventListener("click", () => editArms(p, h, () => host.isConnected && renderArmsGallery(p, host)));
	}
}

/** The Flags module's page: every realm's flag (and any society with one), the ones still without. A click edits them. */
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
	const grid = el("div", { cls: "uv-arms-gallery" }, host);
	for (const r of realms) {
		const card = el("button", { cls: "uv-arms-card", attr: { title: `Edit the flag of ${r.name}` } }, grid);
		const f = flagOf(p, r);
		const pic = el("div", { cls: "uv-arms-card-pic" + (f ? "" : " is-empty") }, card);
		if (f) drawArms(pic, f, { width: 72, height: 72 });
		else svg("path", { d: shields.data.flag.path, class: "uv-arms-blank" }, svg("svg", { viewBox: "0 0 200 200", width: 72, height: 72 }, pic));
		el("span", { cls: "uv-arms-card-name", text: r.name }, card);
		if (!f) el("span", { cls: "uv-arms-card-hint", text: "No flag yet" }, card);
		card.addEventListener("click", () => editArms(p, r, () => host.isConnected && renderFlagsGallery(p, host), "flag"));
	}
}
