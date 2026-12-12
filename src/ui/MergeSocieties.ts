import { Modal, Notice, TFile } from "obsidian";
import type UniverseViewPlugin from "../main";
import { el, helpTip } from "../render/common";
import { groupKind } from "../render/houses";
import { LinkList, inheritBoxes } from "./CreateEntityModal";

/**
 * "Merge societies": two or more societies become one successor. It writes the successor with
 * `parent-cultures:` (all of them) and `inherits:` (what it takes from them), and can end each
 * predecessor on the founding date so the old ones stop showing next to the new one.
 */
export class MergeSocietiesModal extends Modal {
	private name = "";
	private date = "";
	private inherits: string[] = ["lands"];
	private endParents = true;
	private parents!: LinkList;
	private boxes!: HTMLElement;

	constructor(private plugin: UniverseViewPlugin, private start: string[] = []) {
		super(plugin.app);
	}

	onOpen() {
		this.containerEl.addClass("universeview-scope-host");
		this.modalEl.addClass("universeview-scope");
		const { contentEl } = this;
		helpTip(el("h2", { text: "Merge societies" }, contentEl), "Two or more societies become one new one. The new society descends from all of them.");

		const row = (label: string) => {
			const r = el("div", { cls: "uv-merge-row" }, contentEl);
			el("label", { text: label }, r);
			return r;
		};
		this.parents = new LinkList(row("Merging"), this.plugin, ["culture"], this.start, "Add a society…");
		this.parents.onChange = () => this.paint();
		const name = el("input", { attr: { type: "text", "aria-label": "Name of the new society", placeholder: "Name of the new society" } }, row("Becomes"));
		name.addEventListener("input", () => (this.name = name.value));
		const date = el("input", { attr: { type: "text", "aria-label": "Founded", placeholder: "When it begins, e.g. 1707" } }, row("Founded"));
		date.addEventListener("input", () => (this.date = date.value));
		this.boxes = el("div", { cls: "uv-inherits-host" }, contentEl);
		const end = el("label", { cls: "uv-inherit-row" }, contentEl);
		const cb = el("input", { attr: { type: "checkbox" } }, end);
		cb.checked = this.endParents;
		el("span", { text: "End the societies it replaces on the founding date" }, end);
		cb.addEventListener("change", () => (this.endParents = cb.checked));
		const go = el("button", { cls: "mod-cta", text: "Merge" }, el("div", { cls: "uv-merge-actions" }, contentEl));
		go.addEventListener("click", () => void this.merge());
		this.paint();
		name.focus();
	}

	private paint() {
		this.boxes.empty();
		const n = this.parents.values.length;
		if (n >= 2) inheritBoxes(this.boxes, n, this.inherits, (v) => (this.inherits = v));
	}

	private async merge() {
		// A second click while the first merge is still writing would make the society twice.
		if (this.busy) return;
		this.busy = true;
		try {
			await this.mergeOnce();
		} finally {
			this.busy = false;
		}
	}

	private busy = false;

	private async mergeOnce() {
		const p = this.plugin;
		const names = this.parents.values;
		const name = this.name.trim();
		if (names.length < 2) return void new Notice("Pick at least two societies to merge.");
		if (!name) return void new Notice("Name the new society.");
		const found = names.map((n) => p.index.findByName(n));
		if (found.some((e) => !e)) return void new Notice("One of those societies has no note.");
		const date = this.date.trim();
		const first = found[0]!;
		const fm: Record<string, unknown> = { type: "culture" };
		const kind = first.category ?? groupKind(p, first);
		if (kind && kind !== "group") fm.kind = kind;
		if (date) fm.founded = date;
		fm["parent-cultures"] = names.map((n) => `[[${n}]]`);
		if (this.inherits.length) fm.inherits = this.inherits;
		let ended = 0;
		await p.undoGroup(`Merge into ${name}`, async () => {
			await p.createEntityNote(name.replace(/[\\/:*?"<>|#^[\]]/g, "-"), p.settings.newNoteFolders.culture ?? "", fm, "culture", true, true);
			if (!this.endParents || !date) return;
			for (const e of found) {
				// Only those with no end of their own: a society that already ended keeps its date.
				if (!e || e.end) continue;
				const file = p.app.vault.getAbstractFileByPath(e.path);
				if (!(file instanceof TFile)) continue;
				await p.editFrontmatter(file, (f) => {
					f.dissolved = date;
				}, "End society");
				ended++;
			}
		});
		new Notice(`Merged ${names.length} societies into ${name}${ended ? `; ended ${ended}` : ""}.`);
		this.close();
	}

	onClose() {
		this.contentEl.empty();
	}
}
