import { el } from "../render/common";
import { tIf } from "../i18n";
import type UniverseViewPlugin from "../main";
import { panelSection, panelTile, toolPanel } from "./toolpanel";
import { GROUP_LABELS, allTools, type ToolGroup } from "./tools";

/** The Tools tab: every tool in one place, in titled groups (Make, Ask, Check, Tidy, Share), each tile naming its area, with a search box. */
export function drawToolsPage(host: HTMLElement, plugin: UniverseViewPlugin, run: (id: string) => void): void {
	host.addClass("uv-tools-page-host");
	const box = el("input", { cls: "uv-settings-search", attr: { type: "search", placeholder: "Search tools", "aria-label": "Search tools" } }, host);
	const panel = toolPanel(host, { cls: "uv-tools-page" });
	const all = allTools((m) => plugin.moduleOn(m));
	const groups = Object.keys(GROUP_LABELS) as ToolGroup[];
	const matching = (q: string) => all.filter(({ tool, area }) => !q || `${tIf(`action.${tool.id}`, tool.name)} ${area}`.toLowerCase().includes(q));
	const draw = () => {
		panel.empty();
		const q = box.value.trim().toLowerCase();
		const shown = matching(q);
		for (const group of groups) {
			const list = shown.filter((x) => x.tool.group === group);
			if (!list.length) continue;
			const grid = panelSection(panel, GROUP_LABELS[group], "rows");
			for (const { tool, area } of list) panelTile(grid, { icon: tool.icon, label: tIf(`action.${tool.id}`, tool.name), hint: q ? area : undefined, tip: `${tIf(`action.${tool.id}`, tool.name)}: ${area}`, run: () => run(tool.id) });
		}
		if (!shown.length) el("p", { cls: "uv-hub-lead", text: `No tool matches “${box.value.trim()}”.` }, panel);
		if (q) return;
		const grid = panelSection(panel, "Settings", "rows");
		panelTile(grid, { icon: "settings", label: "All settings", run: () => plugin.openSettings() });
	};
	box.addEventListener("input", draw);
	// Enter runs the first tool shown, as in a command palette.
	box.addEventListener("keydown", (evt) => {
		const q = box.value.trim().toLowerCase();
		if (evt.key !== "Enter" || evt.isComposing || !q) return;
		const shown = matching(q);
		const first = groups.flatMap((g) => shown.filter((x) => x.tool.group === g))[0];
		if (!first) return;
		evt.preventDefault();
		run(first.tool.id);
	});
	draw();
}
