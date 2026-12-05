import { MarkdownRenderChild, MarkdownRenderer } from "obsidian";
import type UniverseViewPlugin from "../main";
import { parseTabs } from "../index/tabs";

/** Which tab each block had open, so a redraw (typing in the note) keeps it. */
const open = new Map<string, number>();

export function registerTabsBlock(plugin: UniverseViewPlugin) {
	plugin.registerMarkdownCodeBlockProcessor("uv-tabs", (source, host, ctx) => {
		const tabs = parseTabs(source);
		const id = `${ctx.sourcePath}|${tabs.map((t) => t.title).join(",")}`;
		const child = new MarkdownRenderChild(host);
		ctx.addChild(child);
		host.addClass("uv-tabs-block");
		if (!tabs.length) return void host.createDiv({ cls: "uv-tabs-empty", text: "Start a tab with === name" });
		const bar = host.createDiv({ cls: "uv-tabs-bar", attr: { role: "tablist" } });
		const panel = host.createDiv({ cls: "uv-tabs-panel", attr: { role: "tabpanel" } });
		const buttons: HTMLElement[] = [];
		const show = (i: number) => {
			open.set(id, i);
			buttons.forEach((b, k) => {
				b.toggleClass("is-active", k === i);
				b.setAttribute("aria-selected", String(k === i));
			});
			panel.empty();
			panel.className = `uv-tabs-panel${tabs[i].canon ? ` is-canon-${tabs[i].canon}` : ""}`;
			void MarkdownRenderer.render(plugin.app, tabs[i].text || "*Nothing written yet.*", panel, ctx.sourcePath, child);
		};
		tabs.forEach((t, i) => {
			const b = bar.createEl("button", { cls: `uv-tabs-tab${t.canon ? ` is-canon-${t.canon}` : ""}`, text: t.title, attr: { role: "tab" } });
			b.addEventListener("click", () => show(i));
			buttons.push(b);
		});
		show(Math.min(open.get(id) ?? 0, tabs.length - 1));
	});
}