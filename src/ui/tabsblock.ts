import { MarkdownRenderChild, MarkdownRenderer } from "obsidian";
import type UniverseViewPlugin from "../main";
import { legitimacyOf } from "../index/canon";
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
			const active = tabs[i];
			buttons.forEach((b, k) => {
				b.toggleClass("is-active", k === i);
				b.setAttribute("aria-selected", String(k === i));
			});
			panel.empty();
			panel.className = `uv-tabs-panel${active.canon ? ` is-canon-${active.canon}` : ""}`;
			if (active.by) panel.setAttribute("data-by", active.by);
			else panel.removeAttribute("data-by");
			void MarkdownRenderer.render(plugin.app, active.text || "*Nothing written yet.*", panel, ctx.sourcePath, child);
		};
		tabs.forEach((t, i) => {
			const leg = t.canon ? legitimacyOf(t.canon) : undefined;
			const b = bar.createEl("button", {
				cls: `uv-tabs-tab${t.canon ? ` is-canon-${t.canon}` : ""}`,
				text: t.title,
				attr: {
					role: "tab",
					...(t.by ? { "data-by": t.by } : {}),
					...(leg && leg.id !== "canon" ? { title: leg.desc } : {}),
				},
			});
			if (leg && leg.id !== "canon") {
				b.createSpan({ cls: `uv-tabs-legitimacy is-canon-${leg.id}`, text: ` · ${leg.label}` });
			}
			b.addEventListener("click", () => show(i));
			buttons.push(b);
		});
		show(Math.min(open.get(id) ?? 0, tabs.length - 1));
	});
}