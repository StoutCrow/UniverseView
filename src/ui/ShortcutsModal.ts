import { Modal, Platform } from "obsidian";
import type UniverseViewPlugin from "../main";
import { el, helpTip, keyFor } from "../render/common";

/** Every key and click UniverseView knows, in one place. Hotkeys that can be changed say so. */
export class ShortcutsModal extends Modal {
	constructor(private plugin: UniverseViewPlugin) {
		super(plugin.app);
	}

	onOpen() {
		this.containerEl.addClass("universeview-scope-host");
		this.modalEl.addClass("universeview-scope", "uv-shortcuts");
		this.titleEl.setText("Shortcuts");
		const mod = Platform.isMacOS ? "Cmd" : "Ctrl";
		const alt = Platform.isMacOS ? "Option" : "Alt";
		// Command shortcuts are whatever is set here: the suggested ones are off by default.
		const key = (id: string) => keyFor(this.plugin, id) || "No shortcut set";
		const sections: [string, [string, string][]][] = [
			["Open and inspect", [
				["Double-click", "Open the note (a single click in an embed). A single click only picks it"],
				[`${alt}+click`, "Open anything with a hover card (a card, a pin, a bar, a row) in the inspector"],
				[`${mod}+click`, "Open the note itself (with Shift, beside this view)"],
				[key("inspector"), "Open the inspector for the open note"],
				[key("quick-add"), "New note: a line or a form, into a linked note"],
				["Right-click", "The same menu everywhere: Inspect, Open, Show in, Find out, then this view's own actions (centre the tree here, put it at the top, focus the graph)"],
			]],
			["In a view (not while typing)", [
				["N", "New: make one of what this view shows"],
				["/", "Search or pick in the toolbar"],
				["T", "This tab's tools"],
				["O", "Options for how it is drawn"],
				["F", "Fit everything in view"],
			]],
			["Undo", [
				[key("undo"), "Undo the last change UniverseView made"],
				[key("redo"), "Redo it (kept across restarts)"],
				[key("undo-history"), "Undo history: go back to any point, or redo"],
			]],
			["Hover cards", [
				["Rest the pointer", "A card opens after the delay in Settings; the ring shows it coming"],
				[alt, "Held while hovering, the card opens at once"],
				["P / I / E / O", "On an open card: pin it, inspect, edit, open the note"],
				["Esc", "Close the card"],
			]],
			["Drawing on the map", [
				["Enter / Esc", "Save or cancel the tool you are in"],
				[`${mod}+Z / ${mod}+Y`, "Undo or redo a step inside the tool"],
				["Shift+click", "Pick several corners to move together"],
				["Double-click a border", "Add a corner there"],
				["Right-click a corner", "Remove it"],
			]],
		];
		for (const [title, rows] of sections) {
			el("h4", { cls: "uv-shortcuts-head", text: title }, this.contentEl);
			const list = el("div", { cls: "uv-shortcuts-list" }, this.contentEl);
			for (const [keys, what] of rows) {
				el("kbd", { text: keys }, list);
				el("span", { text: what }, list);
			}
		}
		helpTip(this.titleEl, "Set or change these in Settings → Hotkeys, under UniverseView, or turn on Suggested shortcuts in UniverseView's settings.");
	}

	onClose() {
		this.contentEl.empty();
	}
}