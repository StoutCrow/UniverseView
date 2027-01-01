import { Modal } from "obsidian";
import type UniverseViewPlugin from "../main";
import { dayDate, formatDate } from "../dates/parser";
import { meanwhile } from "../index/meanwhile";
import { el, openEntity } from "../render/common";

const SAID = { event: "", born: " is born", died: " dies" };

export class MeanwhileModal extends Modal {
	constructor(private plugin: UniverseViewPlugin, private key: string) {
		super(plugin.app);
	}

	onOpen() {
		this.modalEl.addClass("universeview-scope", "universeview-tool-modal");
		const idx = this.plugin.index;
		const e = idx.get(this.key);
		if (!e) return;
		this.titleEl.setText(`Meanwhile: ${e.name}`);
		const cal = this.plugin.calendars.get(e.calendar);
		const pov = this.plugin.povOf(undefined);
		const known = pov ? this.plugin.knownTo(pov) : undefined;
		const rows = meanwhile(idx.all().filter((x) => !known || known.has(x.key)), e);
		if (!rows.length) el("div", { cls: "universeview-dash-muted", text: "Nothing else is dated within a year of this." }, this.contentEl);
		for (const r of rows) {
			const row = el("div", { cls: "uv-meanwhile-row" }, this.contentEl);
			el("span", { cls: "uv-meanwhile-date", text: formatDate(dayDate(r.day, cal.id), cal) }, row);
			el("a", { cls: "internal-link", text: r.name + SAID[r.what] }, row).addEventListener("click", (evt) => {
				openEntity(this.plugin, r.key, evt);
				this.close();
			});
		}
	}

	onClose() {
		this.contentEl.empty();
	}
}
