import { Modal, Notice } from "obsidian";
import type UniverseViewPlugin from "../main";
import { formatDay } from "../dates/parser";
import { diffBetween } from "../index/datediff";
import { el, openEntity } from "../render/common";
import { TextPrompt } from "./TextPrompt";

/** Asks for two dates, then lists what changed between them. */
export function askDateDiff(plugin: UniverseViewPlugin) {
	const cal = plugin.calendars.get();
	const read = (title: string, then: (day: number) => void) => new TextPrompt(plugin, title, "", (v) => {
		const d = plugin.parseDate(v, cal.id);
		if (d) then(d.start);
		else new Notice("Couldn't read that date.");
	}).open();
	read("What changed: from which date?", (a) => read("…to which date?", (b) => new DateDiffModal(plugin, a, b).open()));
}

class DateDiffModal extends Modal {
	constructor(private plugin: UniverseViewPlugin, private a: number, private b: number) {
		super(plugin.app);
	}
	onOpen() {
		this.modalEl.addClass("universeview-scope");
		const { plugin } = this;
		const cal = plugin.calendars.get();
		const lines = diffBetween(plugin.index.all(), this.a, this.b, (k) => plugin.index.get(k)?.name ?? k);
		this.titleEl.setText(`What changed, ${formatDay(Math.min(this.a, this.b), cal, "year")} to ${formatDay(Math.max(this.a, this.b), cal, "year")}`);
		if (!lines.length) el("p", { text: "Nothing is recorded between these dates." }, this.contentEl);
		for (const l of lines) {
			const row = el("div", { cls: "uv-diff-row" }, this.contentEl);
			el("span", { cls: "uv-diff-day", text: formatDay(l.day, cal, "year") }, row);
			const link = el("a", { text: l.text }, row);
			link.addEventListener("click", (evt) => {
				openEntity(plugin, l.key, evt);
				this.close();
			});
		}
	}
}