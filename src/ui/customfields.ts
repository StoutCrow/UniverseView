import { Notice, Setting } from "obsidian";
import type UniverseViewPlugin from "../main";
import type { EntityType } from "../types";
import { TYPE_LABELS, el, helpTip } from "../render/common";
import { buildFieldAliases } from "../settings";
import { CATEGORY_KEYS } from "../index/reader";
import { relKind } from "../index/relkinds";
import { CUSTOM_INPUTS, addCustomFieldLine, fieldsFor, loadCustomFields, propName, suggestFields } from "../import/fieldschema";
import type { CreatorField } from "../import/quickadd";

/** Properties UniverseView reads or writes itself, besides the fields: never offered as fields of your own. */
const OWN = ["tags", "descent", "tag", "type", "aliases", "alias", "cssclasses", "cssclass", "publish", "icon", "pin-size", "layer", "territory", "territories", "routes", "annotations", "names", "ranks", "flags", "holders", "transfers", "sides", "images", "image-size", "inherits", "under", "polity", "demonym", "ruler-title", "nickname", "land-cover", "map-labels", "markers", "occupied", "occupied-areas", "kind", "created", "updated", "modified", "shown-emblem", "flag-coa", "logo", "sigil", "crest", "emblem"];

/** Whether something in UniverseView already reads a property on this type. */
export function knownProp(p: UniverseViewPlugin, type: EntityType): (prop: string) => boolean {
	const aliases = buildFieldAliases(p.settings.fieldAliases);
	const known = new Set<string>([...OWN, ...CATEGORY_KEYS, ...Object.values(aliases).flat(), ...fieldsFor(type).map((f) => f.prop)].map((k) => k.toLowerCase()));
	return (prop) => known.has(prop.toLowerCase()) || !!relKind(prop) || /^(arms|flag)[-_]|-coa$/i.test(prop);
}

/** Adds a field of your own to a type, for the creator and the inspector alike. */
async function adopt(p: UniverseViewPlugin, type: EntityType, prop: string, label: string, input: CreatorField["input"]) {
	p.settings.customFields = addCustomFieldLine(p.settings.customFields ?? "", type, prop, label, input);
	loadCustomFields(p.settings.customFields);
	await p.saveSettings();
	new Notice(`Every ${TYPE_LABELS[type].toLowerCase()} now has ${label}.`);
}

/**
 * "Add a field": a name and a box, for every note of this type; then the properties your notes of this type
 * already use that no field asks (one click adopts one); and a link to manage them in the settings.
 */
export function customFieldControls(p: UniverseViewPlugin, parent: HTMLElement, type: EntityType, redraw: () => void, beforeLeaving?: () => void) {
	const typeWord = TYPE_LABELS[type].toLowerCase();
	let label = "";
	let input: CreatorField["input"] = "text";
	const add = new Setting(parent).setName("Add a field");
	add.settingEl.addClass("uv-add-field");
	helpTip(add.nameEl, `A field of your own, asked for every ${typeWord} here and in the New note window. Written as its own property (a label "Coat colour" becomes coat-colour).`);
	add.addText((t) => t.setPlaceholder("Name").onChange((v) => (label = v.trim())));
	add.addDropdown((d) => {
		for (const [v, name] of CUSTOM_INPUTS) d.addOption(v, name);
		d.setValue(input).onChange((v) => (input = v as CreatorField["input"]));
	});
	add.addButton((b) => b.setButtonText("Add").onClick(() => {
		const prop = propName(label);
		if (!prop) return void new Notice("Name the field first.");
		void adopt(p, type, prop, label, input).then(redraw);
	}));
	// Properties several notes of this type use that nothing asks yet.
	const found = suggestFields(p.index.all(type).map((e) => e.props), knownProp(p, type));
	if (found.length) {
		const s = new Setting(parent).setName("Found in your notes");
		helpTip(s.nameEl, `Properties several of your ${typeWord} notes use that no field asks. Click one to ask it for every ${typeWord}.`);
		const box = el("div", { cls: "uv-qe-offers" }, s.controlEl);
		for (const f of found) {
			const b = el("button", { cls: "universeview-chip", text: `+ ${f.label}`, attr: { "aria-label": `Add ${f.label} as a field (${f.count} notes use ${f.prop})` } }, box);
			b.addEventListener("click", () => void adopt(p, type, f.prop, f.label, f.input).then(redraw));
		}
	}
	const manage = el("a", { cls: "uv-create-link", text: "Manage fields…" }, el("div", { cls: "setting-item-description" }, parent));
	manage.addEventListener("click", () => {
		beforeLeaving?.();
		p.openSettings("notes");
	});
}
