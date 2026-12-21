import type { ViewStateResult } from "obsidian";
import { el, icon, iconButton } from "../render/common";
import { optionsButton } from "../render/optionsmenu";
import { ANOTHER_WORDS, FinishModal, designForAnother, exportEmblems, heraldryTabs, renderHeraldryBody, setHeraldryTab } from "../ui/arms";
import type { EmblemChoice } from "../index/emblems";
import { UniverseViewBase } from "./base";

/** The Heraldry page's id in the dashboard (HUB_SECTIONS). */
export const VIEW_HERALDRY = "heraldry";

/**
 * Coats of arms, flags and logos on one page: the dashboard's usual toolbar (a tab for each, a name filter,
 * Options, New) over a gallery of pictures. A double click on one opens the forge.
 */
export class HeraldryView extends UniverseViewBase {
	private search = "";
	private page!: HTMLElement;

	getViewType() {
		return VIEW_HERALDRY;
	}
	getDisplayText() {
		return "Heraldry";
	}
	getIcon() {
		return "shield";
	}
	getState(): Record<string, unknown> {
		return { heraldry: { tab: heraldryTabs(this.plugin).tab } };
	}
	async setState(state: unknown, result: ViewStateResult) {
		const tab = (state as { heraldry?: { tab?: EmblemChoice } } | undefined)?.heraldry?.tab;
		if (tab) setHeraldryTab(tab);
		if (this.isBuilt) {
			this.fillToolbar();
			this.render();
		}
		await super.setState(state, result);
	}

	protected get settingsTab() {
		return "realms";
	}

	protected build() {
		this.fillToolbar();
		this.page = el("div", { cls: "uv-heraldry" }, this.body);
		this.render();
	}

	protected onIndexChanged() {
		this.fillToolbar();
		this.render();
	}

	private render() {
		if (!this.page) return;
		const { tab } = heraldryTabs(this.plugin);
		renderHeraldryBody(this.plugin, this.page, tab, this.search);
	}

	private fillToolbar() {
		this.rebuildToolbar((slots) => {
			const { tabs, tab } = heraldryTabs(this.plugin);
			const box = el("div", { cls: "universeview-segmented", attr: { role: "group", "aria-label": "Heraldry" } }, slots.subject);
			for (const [id, label, ic] of tabs) {
				const b = el("button", { cls: "universeview-segment" + (id === tab ? " is-active" : ""), attr: { "aria-pressed": String(id === tab) } }, box);
				icon(el("span", { cls: "universeview-chip-icon" }, b), ic);
				el("span", { text: label }, b);
				b.addEventListener("click", () => {
					setHeraldryTab(id);
					this.fillToolbar();
					this.render();
					this.app.workspace.requestSaveLayout();
				});
			}
			this.searchBox(slots.subject, this.search, "Filter…", (v) => {
				this.search = v;
				this.render();
			});
			optionsButton(slots.options, () => [
				{ type: "action", label: "Light and outline of every shield…", icon: "sun", run: () => new FinishModal(this.plugin).open() },
				...(tab === "logo" ? [] : [
					{ type: "action" as const, label: "Save all as SVG", icon: "file-code", run: () => exportEmblems(this.plugin, tab, "svg") },
					{ type: "action" as const, label: "Save all as PNG", icon: "file-image", run: () => exportEmblems(this.plugin, tab, "png") },
				]),
			]);
			const add = iconButton(slots.create, "plus", ANOTHER_WORDS[tab], () => designForAnother(this.plugin, tab, add, () => this.isBuilt && this.render()), "mod-cta-icon");
		});
	}
}
