import { MarkdownView, debounce } from "obsidian";
import type UniverseViewPlugin from "../main";
import { armsOf, drawArms, editArms, flagOf } from "./arms";

const CLS = "uv-note-heraldry";

/**
 * Heraldry on the note itself: its coat of arms and flag, small, among the note's header buttons (top right, beside
 * the title bar, so it never covers the properties or a long title, on phones too). Click it to open the forge.
 * Switched by Settings, Heraldry, "Show on notes". Redrawn only for a note whose heraldry changed.
 */
export function noteHeraldry(plugin: UniverseViewPlugin) {
	const views = () => plugin.app.workspace.getLeavesOfType("markdown").map((l) => l.view).filter((v): v is MarkdownView => v instanceof MarkdownView);
	const badgeOf = (view: MarkdownView) => view.containerEl.querySelector<HTMLElement>(`.${CLS}`);
	const render = () => {
		for (const view of views()) {
			const old = badgeOf(view);
			const e = plugin.settings.heraldryOnNotes === false || !view.file ? undefined : plugin.index.get(view.file.path);
			const shown = e ? [armsOf(plugin, e), flagOf(plugin, e, plugin.clock.get())].filter((x): x is NonNullable<typeof x> => !!x) : [];
			const sig = shown.length && e ? `${e.path}|${JSON.stringify(shown)}` : "";
			if ((old?.dataset.sig ?? "") === sig) continue;
			old?.remove();
			if (!e || !sig) continue;
			const box = view.addAction("shield", "Edit this note's heraldry", () => editArms(plugin, e, render, shown[0].kind ?? "arms"));
			box.empty();
			box.addClass(CLS);
			box.dataset.sig = sig;
			for (const s of shown) drawArms(box, s, s.kind === "flag" ? { width: 24, height: 18 } : { width: 18, height: 20 });
		}
	};
	const later = debounce(render, 200, true);
	plugin.registerEvent(plugin.app.workspace.on("file-open", later));
	plugin.registerEvent(plugin.app.workspace.on("layout-change", later));
	plugin.registerEvent(plugin.index.on("changed", later));
	plugin.app.workspace.onLayoutReady(render);
	// Gone with the plugin.
	plugin.register(() => views().forEach((v) => badgeOf(v)?.remove()));
	return render;
}
