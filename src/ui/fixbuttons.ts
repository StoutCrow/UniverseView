import { foldAway } from "../render/anim";
import { Notice, TFile } from "obsidian";
import type UniverseViewPlugin from "../main";
import { readAliases } from "../index/aliases";
import type { Issue } from "../index/validate";
import { el, icon } from "../render/common";

/** The one-click fix for a check, where the fix is clear. */
export function fixButtons(plugin: UniverseViewPlugin, issue: Issue, acts: HTMLElement, close: () => void, redraw: () => void) {
	const draw = redraw;
	redraw = () => foldAway(plugin, acts.parentElement?.parentElement, draw);
		const btn = (ic: string, text: string, run: (b: HTMLButtonElement) => void | Promise<void>, cls = "") => {
			const b = el("button", { cls }, acts);
			icon(el("span", {}, b), ic);
			el("span", { text }, b);
			b.addEventListener("click", () => {
				b.disabled = true;
				void Promise.resolve(run(b)).finally(() => (b.disabled = false));
			});
		};
		const fix = issue.fix;
		if (fix?.kind === "create") {
			const n = fix.items.length;
			btn("file-plus", n === 1 ? `Create ${fix.items[0].name}` : `Create the ${n} notes`, async () => {
				const from = plugin.app.vault.getAbstractFileByPath(issue.key);
				const folder = from?.parent?.path ?? "";
				for (const it of fix.items) {
					if (plugin.index.findByName(it.name)) continue;
					const target = plugin.settings.newNoteFolders?.[it.type] || folder;
					await plugin.createEntityNote(it.name, target, { type: it.type }, it.type);
				}
				new Notice(`Created ${n === 1 ? fix.items[0].name : `${n} notes`}${folder ? ` in ${folder}` : ""}.`);
				window.setTimeout(() => redraw(), 600);
			});
		} else if (fix?.kind === "place") {
			btn("map-pin-plus", "Place it on the map", () => {
				close();
				void plugin.placeOnMap(issue.key);
			});
		} else if (fix?.kind === "alias") {
			const target = plugin.index.get(fix.target);
			btn("tag", `Make it an alias of ${target?.name ?? "that note"}`, async () => {
				const file = plugin.app.vault.getAbstractFileByPath(fix.target);
				if (!(file instanceof TFile)) return;
				await plugin.editFrontmatter(file, (front) => {
					const key = "alias" in front && !("aliases" in front) ? "alias" : "aliases";
					front[key] = [...readAliases(front[key], file.basename), fix.name];
				}, "Add an alias");
				new Notice(`${fix.name} now finds ${file.basename}.`);
				window.setTimeout(() => redraw(), 600);
			});
		} else if (fix?.kind === "create-map") {
			btn("map", `Create the map note “${fix.name}”`, async () => {
				const from = plugin.app.vault.getAbstractFileByPath(issue.key);
				await plugin.createEntityNote(fix.name, plugin.settings.newNoteFolders?.map || from?.parent?.path || "", { type: "map" }, "map");
				new Notice(`Created the map note ${fix.name}: add its picture with image: in the note.`);
				window.setTimeout(() => redraw(), 600);
			});
		}
}
