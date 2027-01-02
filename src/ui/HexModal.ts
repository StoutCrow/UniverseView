import { Modal, Setting, TFile } from "obsidian";
import type UniverseViewPlugin from "../main";
import { asText } from "../index/text";

/** A picture map's hex grid and its scale, both kept as properties of the map note. */
export class HexModal extends Modal {
	constructor(private plugin: UniverseViewPlugin, private path: string) {
		super(plugin.app);
	}

	onOpen() {
		const file = this.app.vault.getAbstractFileByPath(this.path);
		if (!(file instanceof TFile)) return this.close();
		const fm = this.app.metadataCache.getFileCache(file)?.frontmatter ?? {};
		let hex = asText(fm.hex ?? "");
		let scale = asText(fm.scale ?? "");
		this.titleEl.setText("Hex grid");
		new Setting(this.contentEl).setName("Hex width").setDesc("Across one hex, in your map's units (pixels if it has no scale). Empty for no grid.")
			.addText((t) => t.setValue(hex).onChange((v) => (hex = v.trim())));
		new Setting(this.contentEl).setName("Map scale").setDesc("Such as 100px = 20 miles. Used for distances and travel days too.")
			.addText((t) => t.setValue(scale).onChange((v) => (scale = v.trim())));
		new Setting(this.contentEl)
			.addButton((b) => b.setButtonText("Save").setCta().onClick(async () => {
				await this.plugin.editFrontmatter(file, (f) => {
					if (Number(hex) > 0) f.hex = Number(hex);
					else delete f.hex;
					if (scale) f.scale = scale;
					else delete f.scale;
				}, "Hex grid");
				this.close();
			}))
			.addButton((b) => b.setButtonText("Cancel").onClick(() => this.close()));
	}

	onClose() {
		this.contentEl.empty();
	}
}
