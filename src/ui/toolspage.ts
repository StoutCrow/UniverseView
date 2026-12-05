import { hubText, t, tIf } from "../i18n";
import type UniverseViewPlugin from "../main";
import { pageLabel } from "./SettingsTab";
import { panelSection, panelTile, toolPanel } from "./toolpanel";
import { GROUP_LABELS, SETTINGS_FOR, TYPE_TOOLS, toolsFor, type ToolGroup } from "./tools";

/** A type tab's Tools page: its tools as tiles in titled sections, then a way to the type's settings. */
export function drawToolsPage(host: HTMLElement, plugin: UniverseViewPlugin, section: string, run: (id: string) => void): void {
	const panel = toolPanel(host, { cls: "uv-tools-page" });
	const tools = toolsFor(section, (m) => plugin.moduleOn(m));
	for (const group of Object.keys(GROUP_LABELS) as ToolGroup[]) {
		const list = tools.filter((t) => t.group === group);
		if (!list.length) continue;
		const grid = panelSection(panel, GROUP_LABELS[group], "rows");
		for (const t of list) panelTile(grid, { icon: t.icon, label: tIf(`action.${t.id}`, t.name), run: () => run(t.id) });
	}
	const page = SETTINGS_FOR[section as keyof typeof TYPE_TOOLS];
	if (!page) return;
	const grid = panelSection(panel, "Settings", "rows");
	panelTile(grid, { icon: "settings", label: t("settings.for", { name: hubText(section, section) }), hint: pageLabel(page), run: () => plugin.openSettings(page) });
}
