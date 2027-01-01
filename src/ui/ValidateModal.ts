import { fixButtons } from "./fixbuttons";
import { Modal } from "obsidian";
import type UniverseViewPlugin from "../main";
import type { Issue, Severity } from "../index/validate";
import { allChecks } from "./allchecks";
import { el, icon, openEntity } from "../render/common";
import { plural } from "./filetree";

const ICONS: Record<Severity, string> = { error: "circle-x", warning: "triangle-alert", info: "info" };

export class ValidateModal extends Modal {
	private filter: Severity | "all" | "where" | "time" = "all";

	constructor(private plugin: UniverseViewPlugin) {
		super(plugin.app);
	}

	onOpen() {
		this.modalEl.addClass("universeview-validate-modal", "universeview-scope");
		this.titleEl.setText("Check UniverseView data");
		this.render();
	}

	private render() {
		const { contentEl } = this;
		contentEl.empty();
		const issues = allChecks(this.plugin);
		const counts = { error: 0, warning: 0, info: 0 };
		issues.forEach((i) => counts[i.severity]++);
		const summary = el("div", { cls: "universeview-validate-summary" }, contentEl);
		const total = this.plugin.index.entities.size;
		el("span", { text: `Checked ${plural("note", total)}: notes with no type and templates are left out.` }, summary);
		const tabs = el("div", { cls: "universeview-validate-tabs" }, contentEl);
		const tab = (key: Severity | "all" | "where" | "time", label: string) => {
			const b = el("button", { cls: "universeview-chip" + (this.filter === key ? " is-active" : ""), text: label }, tabs);
			b.addEventListener("click", () => {
				this.filter = key;
				this.render();
			});
		};
		tab("all", `All ${issues.length}`);
		tab("error", `Errors ${counts.error}`);
		tab("warning", `Warnings ${counts.warning}`);
		tab("info", `Info ${counts.info}`);
		tab("where", `Place checks ${issues.filter((i) => i.group === "where").length}`);
		tab("time", `Time checks ${issues.filter((i) => i.group === "time").length}`);
		const list = el("div", { cls: "universeview-validate-list" }, contentEl);
		const shown = issues.filter((i) => this.filter === "all" || (this.filter === "where" || this.filter === "time" ? i.group === this.filter : i.severity === this.filter));
		if (!shown.length) {
			const ok = el("div", { cls: "universeview-validate-ok" }, list);
			const ic = el("span", {}, ok);
			icon(ic, "circle-check");
			el("span", { text: issues.length ? "Nothing in this category." : "Everything looks consistent." }, ok);
			return;
		}
		for (const issue of shown.slice(0, 500)) this.row(list, issue);
	}

	private row(list: HTMLElement, issue: Issue) {
		const row = el("div", { cls: `universeview-validate-row is-${issue.severity}` }, list);
		const ic = el("span", { cls: "universeview-validate-icon" }, row);
		icon(ic, ICONS[issue.severity]);
		const body = el("div", {}, row);
		const name = el("a", { cls: "internal-link", text: issue.name }, body);
		name.addEventListener("click", (evt) => {
			openEntity(this.plugin, issue.key, evt);
			this.close();
		});
		el("div", { cls: "universeview-validate-msg", text: issue.message }, body);
		// Inspect for anything; a one-click fix where the fix is clear.
		const acts = el("div", { cls: "universeview-validate-actions" }, body);
		fixButtons(this.plugin, issue, acts, () => this.close(), () => this.render());
		const inspect = el("button", {}, acts);
		icon(el("span", {}, inspect), "panel-right");
		el("span", { text: "Inspect" }, inspect);
		inspect.addEventListener("click", () => {
			this.close();
			void this.plugin.inspect(issue.key, "edit");
		});
	}

	onClose() {
		this.contentEl.empty();
	}
}
