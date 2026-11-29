import { Modal, Setting, TFile } from "obsidian";
import type UniverseViewPlugin from "../main";
import type { Entity } from "../types";
import { cultureColor, el, emptyState, resourceUrl, svg } from "../render/common";
import { ArmoriaModal, chooseArmsFile } from "./armoria";
import { groupKind } from "../render/houses";
import {
	ARMORIA_KEYS, ARMS_KEYS, CHARGE_LABELS, DIVISION_LABELS, SHIELD, TINCTURES, TINCTURE_LABELS,
	armsChoice, armsProps, armsShapes, readArms, readCoa, toCoa, type Arms, type ArmsChoice,
} from "../render/heraldry";

/** The module's id: switched off, no shield is drawn anywhere. */
export const ARMS_MODULE = "arms";

/** A society's coat of arms, when it has one and the module is on. */
export function armsOf(p: UniverseViewPlugin, e: Entity | undefined): Arms | null {
	if (!e || e.type !== "culture" || !p.moduleOn(ARMS_MODULE)) return null;
	const a = readArms(e.props, e.color ?? cultureColor(p, e.key));
	if (a?.image) {
		const file = p.app.metadataCache.getFirstLinkpathDest(a.image, e.path);
		a.imageUrl = /^https?:\/\//.test(a.image) ? a.image : file ? resourceUrl(p, file.path) : undefined;
	}
	return a;
}

let seq = 0;

/** Draws a shield into an SVG or HTML parent, at the given size (the shield is 5:6). A picture of the arms wins. */
export function drawArms(parent: Element, a: Arms, box: { x?: number; y?: number; width: number; height?: number; cls?: string }): SVGSVGElement {
	const id = `uv-arms-${++seq}`;
	const root = svg("svg", { viewBox: "0 0 100 120", x: box.x, y: box.y, width: box.width, height: box.height ?? box.width * 1.2, class: "uv-arms" + (box.cls ? " " + box.cls : ""), role: "img" }, parent);
	if (a.imageUrl) {
		svg("image", { href: a.imageUrl, x: 0, y: 0, width: 100, height: 120, preserveAspectRatio: "xMidYMid meet" }, root);
		return root;
	}
	svg("path", { d: SHIELD }, svg("clipPath", { id }, svg("defs", {}, root)));
	const g = svg("g", { "clip-path": `url(#${id})` }, root);
	for (const s of armsShapes(a)) svg(s.tag, s.attrs, g);
	svg("path", { d: SHIELD, class: "uv-arms-edge" }, root);
	return root;
}

const tinctureOptions = (auto: string, current?: string): Record<string, string> => {
	const out: Record<string, string> = { "": auto };
	for (const t of Object.keys(TINCTURES)) out[t] = TINCTURE_LABELS[t];
	if (current && !(current in out)) out[current] = current;
	return out;
};

/**
 * The arms rows of an edit form, with a live preview: division, field, second tincture, charge and its colour.
 * `colour` is the note's own colour, which an automatic field takes.
 */
export function armsFields(box: HTMLElement, start: ArmsChoice, colour: string, onChange: (c: ArmsChoice) => void) {
	const choice: ArmsChoice = { ...start };
	const wrap = el("div", { cls: "uv-arms-fields" }, box);
	const preview = el("div", { cls: "uv-arms-preview" }, wrap);
	const rows = el("div", { cls: "uv-arms-rows" }, wrap);
	const draw = () => {
		preview.empty();
		const a = readArms({ ...armsProps(choice), [ARMS_KEYS.division]: choice.division || "plain" }, colour);
		if (a) drawArms(preview, a, { width: 60 });
	};
	const set = (k: keyof ArmsChoice, v: string) => {
		choice[k] = v;
		draw();
		second.settingEl.toggle(!!choice.division && choice.division !== "plain");
		onChange({ ...choice });
	};
	new Setting(rows).setName("Division").addDropdown((d) => d.addOptions(DIVISION_LABELS).setValue(choice.division || "plain").onChange((v) => set("division", v)));
	new Setting(rows).setName("Field").addDropdown((d) => d.addOptions(tinctureOptions("Its own colour", choice.field)).setValue(choice.field ?? "").onChange((v) => set("field", v)));
	const second = new Setting(rows).setName("Second tincture").addDropdown((d) => d.addOptions(tinctureOptions("Automatic", choice.field2)).setValue(choice.field2 ?? "").onChange((v) => set("field2", v)));
	second.settingEl.toggle(!!choice.division && choice.division !== "plain");
	new Setting(rows).setName("Charge").addDropdown((d) => d.addOptions(CHARGE_LABELS).setValue(choice.charge || "none").onChange((v) => set("charge", v)));
	new Setting(rows).setName("Charge colour").addDropdown((d) => d.addOptions(tinctureOptions("Automatic", choice.chargeColour)).setValue(choice.chargeColour ?? "").onChange((v) => set("chargeColour", v)));
	draw();
}

/** Writes a society's arms as properties (undoable). `null` removes them. */
export async function saveArms(p: UniverseViewPlugin, e: Entity, choice: ArmsChoice | null) {
	const file = p.app.vault.getAbstractFileByPath(e.path);
	if (!(file instanceof TFile)) return;
	const props = choice ? armsProps({ division: "plain", ...choice }) : Object.fromEntries(Object.values(ARMS_KEYS).map((k) => [k, ""]));
	await p.editFrontmatter(file, (f) => {
		for (const [k, v] of Object.entries(props)) {
			if (v) f[k] = v;
			else delete f[k];
		}
		if (!choice) for (const k of Object.keys(f)) if (/^arms[-_]/i.test(k)) delete f[k];
	}, choice ? "Set a coat of arms" : "Remove a coat of arms");
}

/** Runs `fn` once the index has read the next change (a save that has just been written). */
export function afterIndexed(p: UniverseViewPlugin, fn?: () => void) {
	if (!fn) return;
	const ref = p.index.on("changed", () => {
		p.index.offref(ref);
		fn();
	});
}

/** A window to set one society's arms. */
export class ArmsModal extends Modal {
	/** `onSaved` runs once the index has read the change. */
	constructor(private plugin: UniverseViewPlugin, private e: Entity, private onSaved?: () => void) {
		super(plugin.app);
	}

	onOpen() {
		const { e, plugin } = this;
		this.titleEl.setText(`Coat of arms: ${e.name}`);
		this.modalEl.addClass("universeview-scope", "uv-arms-modal");
		let choice: ArmsChoice = armsChoice(e.props);
		const colour = e.color ?? cultureColor(plugin, e.key);
		const done = (c: ArmsChoice | null) => {
			afterIndexed(plugin, this.onSaved);
			void saveArms(plugin, e, c).then(() => this.close());
		};
		// A full design: drawn in Armoria, or any picture of the arms.
		const current = armsOf(plugin, e);
		const full = new Setting(this.contentEl).setName("Full design").setDesc(current?.image
			? "A picture of the arms, drawn instead of the simple shield below."
			: "Design detailed arms in Armoria (by Azgaar; needs an internet connection), or choose a picture of them from your files.");
		full.settingEl.addClass("uv-arms-fullrow");
		if (current?.imageUrl) drawArms(full.controlEl, current, { width: 44, cls: "uv-arms-full" });
		full.addButton((b) => b.setButtonText("Design in Armoria").setCta().onClick(() => {
			this.close();
			const coa = readCoa(e.props[ARMORIA_KEYS.coa]) ?? toCoa(readArms({ ...armsProps({ division: "plain", ...choice }) }, colour)!);
			new ArmoriaModal(plugin, e, coa, this.onSaved).open();
		}));
		full.addButton((b) => b.setButtonText("Choose a picture…").onClick(() => chooseArmsFile(plugin, e, () => {
			this.close();
			afterIndexed(plugin, this.onSaved);
		})));
		if (current?.image) full.addButton((b) => b.setButtonText("Use the simple shield").onClick(() => {
			const file = plugin.app.vault.getAbstractFileByPath(e.path);
			if (!(file instanceof TFile)) return;
			afterIndexed(plugin, this.onSaved);
			void plugin.editFrontmatter(file, (f) => {
				for (const k of Object.values(ARMORIA_KEYS)) delete f[k];
			}, "Use the simple shield").then(() => this.close());
		}));
		new Setting(this.contentEl).setName("Simple shield").setDesc(current?.image ? "Drawn when there is no picture." : "Drawn from these choices.").setHeading();
		armsFields(this.contentEl, choice, colour, (c) => (choice = c));
		const s = new Setting(this.contentEl);
		if (readArms(e.props)) s.addButton((b) => b.setButtonText("Remove arms").setDestructive().onClick(() => done(null)));
		s.addButton((b) => b.setButtonText("Save").setCta().onClick(() => done(choice)));
	}

	onClose() {
		this.contentEl.empty();
	}
}

/** The module's page: every house's shield, and the ones still without arms. A click sets them. */
export function renderArmsGallery(p: UniverseViewPlugin, host: HTMLElement) {
	host.empty();
	const houses = p.index.all("culture").filter((c) => groupKind(p, c) === "house" || readArms(c.props)).sort((a, b) => a.name.localeCompare(b.name));
	if (!houses.length) {
		emptyState(host, "shield", "No houses yet", "Houses (and any society with arms-… properties) show their coats of arms here.");
		return;
	}
	const grid = el("div", { cls: "uv-arms-gallery" }, host);
	for (const h of houses) {
		const card = el("button", { cls: "uv-arms-card", attr: { title: `Set the arms of ${h.name}` } }, grid);
		const a = armsOf(p, h);
		const pic = el("div", { cls: "uv-arms-card-pic" + (a ? "" : " is-empty") }, card);
		if (a) drawArms(pic, a, { width: 64 });
		else svg("path", { d: SHIELD, class: "uv-arms-blank" }, svg("svg", { viewBox: "0 0 100 120", width: 64, height: 77 }, pic));
		el("span", { cls: "uv-arms-card-name", text: h.name }, card);
		if (!a) el("span", { cls: "uv-arms-card-hint", text: "No arms yet" }, card);
		card.addEventListener("click", () => new ArmsModal(p, h, () => host.isConnected && renderArmsGallery(p, host)).open());
	}
}
