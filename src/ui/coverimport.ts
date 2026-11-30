import { Modal, Notice } from "obsidian";
import type UniverseViewPlugin from "../main";
import { el } from "../render/common";
import { hex, type ColourArea } from "../render/colours";
import { guessCover } from "../render/imageread";
import { COVER_KINDS } from "../index/mapmaking";

/** How closely a colour must match to count as the same area: the choices, and their tolerance. */
const CLOSENESS: [string, string, number][] = [["exact", "Exact (flat colours)", 20], ["normal", "Normal", 34], ["loose", "Loose (painted maps)", 50]];

export interface CoverReadOptions {
	tolerance: number;
	soften: boolean;
}

/**
 * Land cover from the picture's colours: each flat colour found, with the kind it seems to be (this
 * green is forest, this tan desert) to change or skip. Nothing is written until Add.
 */
export class CoverImportModal extends Modal {
	private picks: (string | undefined)[] = [];
	private replace = false;
	private opts: CoverReadOptions = { tolerance: 34, soften: false };
	private areas: ColourArea[] = [];

	constructor(
		plugin: UniverseViewPlugin,
		private read: (o: CoverReadOptions) => Promise<ColourArea[]>,
		private onAdd: (rows: { kind: string; area: ColourArea }[], replace: boolean) => Promise<void>,
	) {
		super(plugin.app);
	}

	onOpen() {
		this.containerEl.addClass("universeview-scope-host");
		this.modalEl.addClass("universeview-scope", "universeview-tool-modal", "uv-cimport", "uv-tp");
		this.titleEl.addClass("uv-tp-title");
		this.titleEl.setText("Land cover from the map's colours");
		void this.draw();
	}

	private async draw() {
		const { contentEl } = this;
		contentEl.empty();
		el("p", { cls: "universeview-dash-muted", text: "Reading the picture…" }, contentEl);
		this.areas = await this.read(this.opts);
		this.picks = this.areas.map((a) => guessCover(a.rgb));
		contentEl.empty();
		el("p", { cls: "universeview-dash-muted", text: `${this.areas.length} colour${this.areas.length === 1 ? "" : "s"} found. Each has the land cover it seems to be: change it, or skip it (the sea, open grassland). Works best on maps in flat colours; on a painted map, choose Loose and Soften, then tidy the edges with the brush.` }, contentEl);
		const bar = el("div", { cls: "uv-cimport-opts" }, contentEl);
		const close = el("select", { cls: "dropdown", attr: { "aria-label": "How close a colour must be" } }, bar);
		for (const [v, label, tol] of CLOSENESS) {
			const o = close.appendChild(new Option(label, v));
			o.selected = tol === this.opts.tolerance;
		}
		close.addEventListener("change", () => {
			this.opts.tolerance = CLOSENESS.find((c) => c[0] === close.value)?.[2] ?? 34;
			void this.draw();
		});
		const soft = el("label", { cls: "uv-cimport-opt" }, bar);
		const softBox = el("input", { attr: { type: "checkbox" } }, soft);
		softBox.checked = this.opts.soften;
		el("span", { text: "Soften texture first" }, soft);
		softBox.addEventListener("change", () => {
			this.opts.soften = softBox.checked;
			void this.draw();
		});
		el("div", { cls: "uv-tp-label", text: "Colours found" }, contentEl);
		const list = el("div", { cls: "uv-cimport-list" }, contentEl);
		if (!this.areas.length) el("p", { text: "No colour covers enough of the picture. Try Loose." }, list);
		this.areas.forEach((a, i) => {
			const row = el("div", { cls: "uv-cimport-row" }, list);
			el("span", { cls: "uv-cimport-swatch" }, row).style.background = hex(a.rgb);
			el("span", { cls: "uv-cimport-share", text: `${(a.share * 100).toFixed(1)}% · ${a.rings.length} part${a.rings.length === 1 ? "" : "s"}` }, row);
			const sel = el("select", { cls: "dropdown", attr: { "aria-label": "Land cover for this colour" } }, row);
			sel.add(new Option("Skip", ""));
			for (const k of COVER_KINDS) sel.add(new Option(k.label, k.id));
			sel.value = this.picks[i] ?? "";
			sel.addEventListener("change", () => (this.picks[i] = sel.value || undefined));
		});
		const opt = el("label", { cls: "uv-cimport-opt" }, contentEl);
		const box = el("input", { attr: { type: "checkbox" } }, opt);
		box.checked = this.replace;
		el("span", { text: "Replace the land cover already on this map" }, opt);
		box.addEventListener("change", () => (this.replace = box.checked));
		const footer = el("div", { cls: "modal-button-container uv-tp-foot" }, contentEl);
		el("button", { text: "Cancel" }, footer).addEventListener("click", () => this.close());
		const go = el("button", { cls: "mod-cta", text: "Add land cover" }, footer);
		go.addEventListener("click", () => void (async () => {
			const rows = this.areas.flatMap((area, i) => (this.picks[i] ? [{ kind: this.picks[i], area }] : []));
			if (!rows.length) {
				new Notice("Give at least one colour a land cover.");
				return;
			}
			go.disabled = true;
			await this.onAdd(rows, this.replace);
			this.close();
		})());
	}

	onClose() {
		this.contentEl.empty();
	}
}
