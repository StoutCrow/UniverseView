import { Modal } from "obsidian";
import type UniverseViewPlugin from "../main";
import { panelSection, panelTile } from "./toolpanel";

/** The four tag tools behind one entry, "Tidy tags and kinds": pick one, and its own window opens. */
const CHOICES: { id: string; icon: string; label: string; hint: string }[] = [
	{ id: "normalise-tags", icon: "tags", label: "Normalise all tags", hint: "Bring every note's tags to the scheme the vault already uses" },
	{ id: "tag-scheme", icon: "tags", label: "Fix kinds and tags", hint: "Move tags to the tag scheme (#Place_County…)" },
	{ id: "standardise-land-tags", icon: "tag", label: "Standardise land tags", hint: "Title or region, tier and size for each land" },
	{ id: "tidy-kinds-tags", icon: "tag", label: "Rename or merge kinds and tags", hint: "Change a kind or tag on every note at once" },
];

export class TidyTagsChooser extends Modal {
	constructor(private plugin: UniverseViewPlugin) {
		super(plugin.app);
	}

	onOpen() {
		this.containerEl.addClass("universeview-scope-host");
		this.modalEl.addClass("universeview-scope", "uv-tp", "uv-tidy-tags");
		this.titleEl.addClass("uv-tp-title");
		this.titleEl.setText("Tidy tags and kinds");
		const grid = panelSection(this.contentEl, undefined, "rows");
		for (const c of CHOICES) panelTile(grid, {
			icon: c.icon,
			label: c.label,
			hint: c.hint,
			run: () => {
				this.close();
				this.plugin.runAction(c.id);
			},
		});
	}

	onClose() {
		this.contentEl.empty();
	}
}
