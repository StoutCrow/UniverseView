/** Choose the map's shortcut keys. */
import { Modal, Setting } from "obsidian";
import { keyFor, keyProblem, MAP_KEYS, SHAPE_KEYED, SHAPE_TOOLS, shapeKey, shapeKeyProblem } from "../index/mapkeys";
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
		new Setting(this.contentEl).setHeading().setName("Shape tools");
		shapeKeyRows(this.contentEl, this.plugin, () => this.changed?.());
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

/**
 * One row per Shape tool with a key: type a key over it, or put that tool's key back. Shared by Settings and the
 * Map shortcut keys window; the tips in the Shape panel show whatever is set here.
 */
export function shapeKeyRows(parent: HTMLElement, plugin: UniverseViewPlugin, changed?: () => void) {
	const s = plugin.settings;
	for (const id of SHAPE_KEYED) {
		const tool = SHAPE_TOOLS[id];
		const row = new Setting(parent).setName(tool.label).setDesc(tool.hint);
		const hint = tool.hint;
		row.addText((text) => {
			text.setValue((shapeKey(s.mapKeys, id) ?? "").toUpperCase());
			text.inputEl.maxLength = 1;
			text.inputEl.size = 3;
			text.inputEl.setAttr("aria-label", `Key for ${tool.label}`);
			text.inputEl.addEventListener("focus", () => text.inputEl.select());
			text.onChange((value) => {
				if (!value) return;
				const problem = shapeKeyProblem(s.mapKeys, id, value);
				row.setDesc(problem ?? hint);
				row.descEl.toggleClass("mod-warning", !!problem);
				if (!problem) s.mapKeys = { ...s.mapKeys, [`shape:${id}`]: value.toLowerCase() };
				text.inputEl.value = (shapeKey(s.mapKeys, id) ?? "").toUpperCase();
				text.inputEl.select();
				if (!problem) {
					void plugin.saveSettings();
					changed?.();
				}
			});
			row.addExtraButton((b) => b.setIcon("rotate-ccw").setTooltip(`Put back ${(tool as { key?: string }).key?.toUpperCase() ?? ""}`).onClick(() => {
				if (s.mapKeys) {
					const next = { ...s.mapKeys };
					delete next[`shape:${id}`];
					s.mapKeys = next;
				}
				text.inputEl.value = (shapeKey(s.mapKeys, id) ?? "").toUpperCase();
				row.setDesc(hint);
				void plugin.saveSettings();
				changed?.();
			}));
		});
	}
}