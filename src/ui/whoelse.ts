import { Modal, Notice } from "obsidian";
import type UniverseViewPlugin from "../main";
import type { Entity } from "../types";
import { whoElse, type Ask, type AskSection } from "../index/whoelse";
import { el, icon, TYPE_ICONS } from "../render/common";
import { addLink } from "./relations";

const SECTIONS: Record<AskSection, (knower: string, note: string) => string> = {
	linked: (knower) => `Linked notes: does ${knower} know these too?`,
	neighbours: (_, note) => `Neighbours: do they know about ${note}?`,
	routes: (_, note) => `Along the routes: has word of ${note} travelled?`,
	passing: (_, note) => `There or passing through: did they hear of ${note}?`,
};

/** Asks who else knows, once `knower` knows `note`. Says nothing when there is nothing to ask. */
export function askWhoElse(p: UniverseViewPlugin, note: Entity, knower: Entity, from = "", done?: () => void): boolean {
	const asks = whoElse(p.index, note.key, knower.key).filter((a) => p.index.get(a.key));
	if (!asks.length) return false;
	new WhoElseModal(p, note, knower, asks, from, done).open();
	return true;
}

class WhoElseModal extends Modal {
	private picked = new Set<Ask>();

	constructor(private plugin: UniverseViewPlugin, private note: Entity, private knower: Entity, private asks: Ask[], private from: string, private done?: () => void) {
		super(plugin.app);
	}

	onOpen() {
		this.containerEl.addClass("universeview-scope-host");
		this.modalEl.addClass("universeview-scope", "uv-whoelse");
		this.titleEl.setText(`Who else knows about ${this.note.name}?`);
		el("div", { cls: "universeview-dash-muted", text: `${this.knower.name} knows it now. Tick any that apply${this.from ? ` (from ${this.from})` : ""}; the rest stay as they are.` }, this.contentEl);
		const list = el("div", { cls: "uv-whoelse-list" }, this.contentEl);
		const buttons = el("div", { cls: "modal-button-container" }, this.contentEl);
		const skip = el("button", { text: "Skip" }, buttons);
		const save = el("button", { cls: "mod-cta" }, buttons);
		const count = () => {
			save.setText(this.picked.size ? `Add ${this.picked.size}` : "Add");
			save.disabled = !this.picked.size;
		};
		for (const section of Object.keys(SECTIONS) as AskSection[]) {
			const rows = this.asks.filter((a) => a.section === section);
			if (!rows.length) continue;
			const head = el("div", { cls: "uv-whoelse-head" }, list);
			el("span", { text: SECTIONS[section](this.knower.name, this.note.name) }, head);
			const all = el("button", { text: "All" }, head);
			const boxes: [HTMLInputElement, Ask][] = [];
			for (const a of rows) {
				const e = this.plugin.index.get(a.key)!;
				const row = el("label", { cls: "uv-whoelse-row" }, list);
				const box = el("input", { attr: { type: "checkbox" } }, row);
				icon(el("span", {}, row), TYPE_ICONS[e.type]);
				el("span", { text: e.name }, row);
				el("span", { cls: "universeview-dash-muted", text: a.why }, row);
				boxes.push([box, a]);
				box.addEventListener("change", () => {
					if (box.checked) this.picked.add(a);
					else this.picked.delete(a);
					count();
				});
			}
			all.addEventListener("click", () => {
				const on = boxes.some(([b]) => !b.checked);
				for (const [b, a] of boxes) {
					b.checked = on;
					if (on) this.picked.add(a);
					else this.picked.delete(a);
				}
				count();
			});
		}
		count();
		skip.addEventListener("click", () => this.close());
		save.addEventListener("click", () => void this.save());
	}

	private async save() {
		const picks = [...this.picked];
		this.close();
		const extra: Record<string, string> = this.from ? { from: this.from } : {};
		await this.plugin.undoGroup(`Who knows about ${this.note.name}`, async () => {
			for (const a of picks) {
				const e = this.plugin.index.get(a.key);
				if (!e) continue;
				const [on, who] = a.section === "linked" ? [e, this.knower] : [this.note, e];
				await addLink(this.plugin, on.file, { field: "knownBy", objKey: "who" }, who.name, extra);
			}
		});
		new Notice(`Added ${picks.length}. Undo takes them back together.`);
		this.done?.();
	}

	onClose() {
		this.contentEl.empty();
	}
}
