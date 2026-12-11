import { Setting } from "obsidian";
import type UniverseViewPlugin from "../main";
import { el, helpTip } from "../render/common";
import { ARMS_MODULE, FLAGS_MODULE, drawArms, type EmblemChoice, type ShownArms } from "./arms";
import { fieldWidget } from "./fieldwidget";
import { FIELD_HELP } from "../import/fieldschema";

/** What the emblem tabs show and change: the same for a note being made and one being edited. */
export interface EmblemHost {
	/** Its coat of arms and flag as drawn now (null for none). */
	arms: ShownArms | null;
	flag: ShownArms | null;
	/** Its logo picture, as written (a file name or link). */
	logo: string;
	/** `shown-emblem:` as written ("" for automatic). */
	shown: string;
	/** Opens the forge on its arms or flag. */
	design: (kind: "arms" | "flag") => void;
	setLogo: (v: string) => void;
	setShown: (v: string) => void;
}

const LABEL: Record<EmblemChoice, string> = { arms: "Coat of arms", flag: "Flag", logo: "Logo" };
/** The tab last looked at, so the next note opens on it. */
let lastTab: EmblemChoice = "arms";

/**
 * A note's emblems, for any type: a tab per kind (coat of arms, flag, logo), each with its picture and a button
 * to design or change it, and which one stands for the note in small (cards, pins, the hover card).
 */
export function emblemTabs(p: UniverseViewPlugin, parent: HTMLElement, host: EmblemHost, id: string) {
	const kinds = (["arms", "flag", "logo"] as EmblemChoice[]).filter((k) => (k === "arms" ? p.moduleOn(ARMS_MODULE) : k === "flag" ? p.moduleOn(FLAGS_MODULE) : true));
	const head = new Setting(parent).setName("Emblems");
	helpTip(head.nameEl, "Any note can have a coat of arms, a flag and a logo. Design arms and flags in the forge; a logo is a picture from your vault. Shown in small picks the one on cards, pins and hover cards.");
	head.setDesc("Shown in small:");
	head.addDropdown((d) => {
		d.addOption("", "Automatic");
		for (const k of kinds) d.addOption(k, LABEL[k]);
		d.setValue(kinds.includes(host.shown as EmblemChoice) ? host.shown : "").onChange((v) => host.setShown(v));
	});
	const box = el("div", { cls: "uv-emblem-tabs" }, parent);
	// One kind (the arms and flag modules off): no tabs to pick between.
	const bar = el("div", { cls: "uv-emblem-tabbar" + (kinds.length < 2 ? " is-hidden" : ""), attr: { role: "tablist" } }, box);
	const page = el("div", { cls: "uv-emblem-page", attr: { role: "tabpanel" } }, box);
	const show = (k: EmblemChoice) => {
		lastTab = k;
		for (const b of Array.from(bar.children)) b.toggleClass("is-active", (b as HTMLElement).dataset.kind === k);
		page.empty();
		if (k === "logo") {
			const row = new Setting(page).setName("Logo");
			helpTip(row.nameEl, FIELD_HELP.Logo);
			fieldWidget(p, row.controlEl, { input: "image", label: "Logo" }, host.logo, (v) => host.setLogo(String(v)), { id: `${id}-logo`, onCommit: true });
			return;
		}
		const shown = k === "arms" ? host.arms : host.flag;
		const row = new Setting(page).setName(LABEL[k]).setDesc(shown ? "Shown on its bars, cards, hover card and note." : k === "arms" ? "A shield, designed in the forge." : "A flag, designed like a coat of arms.");
		if (shown) drawArms(row.controlEl, shown, k === "flag" ? { width: 40, height: 40, cls: "uv-arms-inline" } : { width: 36, cls: "uv-arms-inline" });
		row.addButton((b) => b.setButtonText(shown ? "Edit…" : "Design…").onClick(() => host.design(k)));
	};
	for (const k of kinds) {
		const b = el("button", { cls: "uv-emblem-tab", text: LABEL[k], attr: { role: "tab", "data-kind": k } }, bar);
		b.addEventListener("click", () => show(k));
	}
	show(kinds.includes(lastTab) ? lastTab : kinds[0]);
}
