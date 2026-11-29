import { Modal, Notice, Platform, Setting, TFile } from "obsidian";
import type UniverseViewPlugin from "../main";
import type { Entity } from "../types";
import { el } from "../render/common";
import { ARMORIA_KEYS, armoriaUrl, readArms } from "../render/heraldry";
import { afterIndexed } from "./arms";

/**
 * Armoria (https://github.com/Azgaar/Armoria, by Azgaar, MIT) is a heraldry editor that runs in the browser.
 * On the desktop it opens inside Obsidian in a web view, on the house's current design; "Use this design"
 * copies the shield out as a standalone SVG (everything it refers to included), saved beside the house note.
 * Phones and tablets can't host a web view: Armoria opens in the browser and its saved SVG is chosen from the files.
 */

/** Runs inside Armoria's page: the shield being edited as a standalone SVG, and its design. Null outside the editor. */
const COPY_DESIGN = `(() => {
	const src = document.getElementById("coaEdit");
	if (!src) return null;
	const NS = "http://www.w3.org/2000/svg";
	const svg = src.cloneNode(true);
	svg.removeAttribute("id");
	svg.setAttribute("xmlns", NS);
	svg.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
	svg.setAttribute("width", "200");
	svg.setAttribute("height", "200");
	const defs = document.createElementNS(NS, "defs");
	svg.prepend(defs);
	const refs = (root) => {
		const out = [];
		for (const n of [root, ...root.querySelectorAll("*")]) for (const a of n.attributes) {
			if ((a.name === "href" || a.name === "xlink:href") && a.value.startsWith("#")) out.push(a.value.slice(1));
			for (const m of a.value.matchAll(/url\\(#([^)]+)\\)/g)) out.push(m[1]);
		}
		return out;
	};
	const seen = new Set();
	const queue = refs(svg);
	while (queue.length) {
		const id = queue.shift();
		if (seen.has(id)) continue;
		seen.add(id);
		if (svg.querySelector("#" + CSS.escape(id))) continue;
		const t = document.getElementById(id);
		if (!t) continue;
		const c = t.cloneNode(true);
		defs.append(c);
		queue.push(...refs(c));
	}
	return { svg: new XMLSerializer().serializeToString(svg), coa: src.getAttribute("data-coa") };
})()`;

interface WebView extends HTMLElement {
	executeJavaScript(code: string): Promise<unknown>;
}

/**
 * Saves a picture of a house's arms beside its note and points `arms-image:` at it (replacing the picture it
 * already uses, so other links to it keep working). `coa` is Armoria's design, kept so it opens again as it was.
 */
export async function saveArmsPicture(p: UniverseViewPlugin, e: Entity, data: string | ArrayBuffer, ext: string, coa?: string) {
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
		if (coa) f[ARMORIA_KEYS.coa] = coa;
		else delete f[ARMORIA_KEYS.coa];
	}, `Coat of arms for ${e.name}`);
}

/** Lets the user pick a picture of the arms (an SVG saved from Armoria, or any image) and uses it. */
export function chooseArmsFile(p: UniverseViewPlugin, e: Entity, onDone?: () => void) {
	const input = createEl("input", { attr: { type: "file", accept: ".svg,.png,.jpg,.jpeg,.webp,image/svg+xml,image/png,image/jpeg,image/webp" } });
	input.addEventListener("change", () => {
		const f = input.files?.[0];
		if (!f) return;
		const ext = (f.name.split(".").pop() ?? "png").toLowerCase();
		const read = ext === "svg" ? f.text() : f.arrayBuffer();
		void read.then((data) => saveArmsPicture(p, e, data, ext === "jpeg" ? "jpg" : ext)).then(() => {
			new Notice(`${e.name} has new arms.`);
			onDone?.();
		});
	});
	input.click();
}

/** Armoria inside Obsidian (desktop), on a design; "Use this design" brings it back. */
export class ArmoriaModal extends Modal {
	constructor(private plugin: UniverseViewPlugin, private e: Entity, private coa: Record<string, unknown>, private onSaved?: () => void) {
		super(plugin.app);
	}

	onOpen() {
		const { plugin, e } = this;
		this.titleEl.setText(`Armoria: ${e.name}`);
		this.modalEl.addClass("universeview-scope", "uv-armoria-modal");
		const url = armoriaUrl(this.coa);
		const done = () => {
			afterIndexed(plugin, this.onSaved);
			this.close();
		};
		const foot = new Setting(this.contentEl);
		foot.settingEl.addClass("uv-armoria-foot");
		foot.setDesc("Armoria is by Azgaar (MIT) and runs from azgaar.github.io. Some detailed charges are for non-commercial use only.");
		if (!Platform.isDesktopApp) {
			el("p", { cls: "uv-armoria-note", text: "On a phone or tablet Armoria opens in your browser. Save the design there as SVG (the save button), then choose that file here." }, this.contentEl).before(foot.settingEl);
			foot.addButton((b) => b.setButtonText("Open Armoria").setCta().onClick(() => window.open(url)));
			foot.addButton((b) => b.setButtonText("Choose the saved file…").onClick(() => chooseArmsFile(plugin, e, done)));
			return;
		}
		const view = createEl("webview" as keyof HTMLElementTagNameMap, { cls: "uv-armoria-frame", attr: { src: url } }) as unknown as WebView;
		foot.settingEl.before(view);
		let ready = false;
		view.addEventListener("dom-ready", () => (ready = true));
		foot.addButton((b) => b.setButtonText("Choose a file instead…").onClick(() => chooseArmsFile(plugin, e, done)));
		foot.addButton((b) => b.setButtonText("Use this design").setCta().onClick(() => {
			if (!ready) return void new Notice("Armoria is still loading.");
			void view.executeJavaScript(COPY_DESIGN).then(async (got) => {
				const r = got as { svg: string; coa: string | null } | null;
				if (!r?.svg) return void new Notice("Open a design in Armoria's editor first (click a shield in its gallery).");
				await saveArmsPicture(plugin, e, r.svg, "svg", r.coa ?? undefined);
				new Notice(`${e.name} has new arms.`);
				done();
			}, () => new Notice("Couldn't read the design from Armoria."));
		}));
		// A web view that never starts (an Obsidian without them) leaves the way through a file.
		window.setTimeout(() => {
			if (!ready && view.isConnected) new Notice("Armoria didn't open here. Open it in your browser, save the design as SVG and choose that file.");
		}, 15000);
	}

	onClose() {
		this.contentEl.empty();
	}
}
