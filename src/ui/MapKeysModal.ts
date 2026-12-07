/** Choose the map's shortcut keys. */
import { Modal, Setting } from "obsidian";
import { keyFor, keyProblem, MAP_KEYS } from "../index/mapkeys";
import type UniverseViewPlugin from "../main";

export class MapKeysModal extends Modal {
	constructor(private plugin: UniverseViewPlugin, private changed?: () => void) {
		super(plugin.app);
	}

	onOpen() {
		this.containerEl.addClass("universeview-scope-host");
		this.modalEl.addClass("universeview-scope");
		this.titleEl.setText("Map shortcut keys");
		this.draw();
	}

	private draw() {
		this.contentEl.empty();
		const s = this.plugin.settings;
		const save = () => {
			void this.plugin.saveSettings();
			this.changed?.();
		};
		for (const action of MAP_KEYS) {
			const row = new Setting(this.contentEl).setName(action.label);
			row.addText((text) => {
				text.setValue(keyFor(s.mapKeys, action.id).toUpperCase());
				text.inputEl.maxLength = 1;
				text.inputEl.size = 3;
				// Typing over the old key: select it first.
				text.inputEl.addEventListener("focus", () => text.inputEl.select());
				text.onChange((value) => {
					if (!value) return;
					const problem = keyProblem(s.mapKeys, action.id, value);
					row.setDesc(problem ?? "");
					if (!problem) s.mapKeys = { ...s.mapKeys, [action.id]: value.toLowerCase() };
					// Show the key in force, selected: the next keypress replaces it.
					text.inputEl.value = keyFor(s.mapKeys, action.id).toUpperCase();
					text.inputEl.select();
					if (!problem) save();
				});
			});
		}
		new Setting(this.contentEl).addButton((b) => b.setButtonText("Put the keys back").onClick(() => {
			delete s.mapKeys;
			save();
			this.draw();
		}));
	}

	onClose() {
		this.contentEl.empty();
	}
}
