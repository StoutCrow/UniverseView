import { MarkdownView, debounce } from "obsidian";
import type UniverseViewPlugin from "../main";
import { armsOf, drawArms, editArms, flagOf } from "./arms";
import { el } from "../render/common";

/**
 * Heraldry on the note itself: a small badge at the top right of a note's tab showing its coat of arms and its flag,
 * when it has them (any kind of note). Click it to open the forge. Switched by Settings, Heraldry, "Show on notes".
 */
export function noteHeraldry(plugin: UniverseViewPlugin) {
	const render = () => {
		for (const leaf of plugin.app.workspace.getLeavesOfType("markdown")) {
			const view = leaf.view as MarkdownView;
			view.contentEl.querySelector(":scope > .uv-note-heraldry")?.remove();
			if (plugin.settings.heraldryOnNotes === false || !view.file) continue;
			const e = plugin.index.get(view.file.path);
			if (!e) continue;
			const at = plugin.clock.get();
			const shown = [armsOf(plugin, e), flagOf(plugin, e, at)].filter((x): x is NonNullable<typeof x> => !!x);
			if (!shown.length) continue;
			const box = el("div", { cls: "uv-note-heraldry", attr: { "aria-label": "Edit this note's heraldry" } }, view.contentEl);
			for (const s of shown) drawArms(box, s, s.kind === "flag" ? { width: 48, height: 36 } : { width: 36 });
			box.addEventListener("click", () => editArms(plugin, e, render, shown[0].kind ?? "arms"));
		}
	};
	const later = debounce(render, 200, true);
	plugin.registerEvent(plugin.app.workspace.on("file-open", later));
	plugin.registerEvent(plugin.app.workspace.on("layout-change", later));
	plugin.registerEvent(plugin.index.on("changed", later));
	plugin.app.workspace.onLayoutReady(render);
	return render;
}
