import { MarkdownRenderChild, MarkdownRenderer, type MarkdownPostProcessorContext } from "obsidian";
import type UniverseViewPlugin from "../main";
import { canonOf, legitimacyOf } from "../index/canon";
import { inWindow, knows, nameList, parseDated, parseFields } from "../index/blocks";
import { splitSpan } from "../index/text";

/** Blocks that depend on who is reading redraw when "Read notes as…" changes. */
const readers = new Set<() => void>();
export function readerChanged() {
	for (const r of [...readers]) r();
}

/** Draws now, and again whenever the story clock or the reader changes, until the note is closed. */
function live(plugin: UniverseViewPlugin, host: HTMLElement, ctx: MarkdownPostProcessorContext, draw: (child: MarkdownRenderChild) => void) {
	const child = new MarkdownRenderChild(host);
	ctx.addChild(child);
	const again = () => {
		host.empty();
		draw(child);
	};
	readers.add(again);
	child.register(() => readers.delete(again));
	child.register(plugin.clock.on(again));
	again();
}

function write(plugin: UniverseViewPlugin, text: string, into: HTMLElement, ctx: MarkdownPostProcessorContext, child: MarkdownRenderChild) {
	void MarkdownRenderer.render(plugin.app, text, into, ctx.sourcePath, child);
}

export function registerStoryBlocks(plugin: UniverseViewPlugin) {
	const day = (v: string | undefined, cal: string | undefined) => (v ? plugin.parseDate(v, cal)?.start : undefined);

	plugin.registerMarkdownCodeBlockProcessor("uv-when", (source, host, ctx) => {
		const { fields, body } = parseFields(source);
		live(plugin, host, ctx, (child) => {
			const from = day(fields.from, fields.calendar);
			const to = day(fields.to, fields.calendar);
			const at = plugin.clock.get();
			const shown = inWindow(at, from, to);
			host.toggleClass("uv-when-hidden", !shown);
			if (shown) return write(plugin, body, host.createDiv({ cls: "uv-when" }), ctx, child);
			host.createDiv({ cls: "uv-when-note", text: `Hidden at this date (shown ${fields.from || "always"} to ${fields.to || "always"}).` });
		});
	});

	plugin.registerMarkdownCodeBlockProcessor("uv-know", (source, host, ctx) => {
		const { fields, body } = parseFields(source);
		const leg = fields.canon ? legitimacyOf(fields.canon) : undefined;
		live(plugin, host, ctx, (child) => {
			const known = nameList(fields.for);
			const readAs = plugin.previewPlayers ? "Players" : plugin.settings.readAs;
			const ok = knows(readAs, known);
			host.toggleClass("uv-know-hidden", !ok);
			if (ok) {
				const cls = `uv-know${leg && leg.id !== "canon" ? ` is-canon-${leg.id}` : ""}`;
				const box = host.createDiv({ cls });
				if (leg && leg.id !== "canon") {
					box.createDiv({ cls: "uv-doc-head", text: leg.label, attr: { title: leg.desc } });
				}
				return write(plugin, body, box, ctx, child);
			}
			host.createDiv({ cls: "uv-when-note", text: `Not known to ${readAs}. Known to ${fields.for || "nobody"}.` });
		});
	});

	const card = (cls: string) => (source: string, host: HTMLElement, ctx: MarkdownPostProcessorContext) => {
		const { fields, body } = parseFields(source);
		const child = new MarkdownRenderChild(host);
		ctx.addChild(child);
		const canon = canonOf(fields.canon)?.id;
		host.addClass(cls, ...(canon ? [`is-canon-${canon}`] : []));
		const head = [fields.kind, fields.by && `by ${fields.by}`, fields.date, canon].filter(Boolean).join(" · ");
		if (head && cls === "uv-doc") host.createDiv({ cls: "uv-doc-head" }).setText(head.replace(/\[\[|\]\]/g, ""));
		write(plugin, body, host.createDiv({ cls: `${cls}-body` }), ctx, child);
		if (cls === "uv-quote" && (fields.by || fields.date)) write(plugin, `— ${[fields.by, fields.date].filter(Boolean).join(", ")}`, host.createDiv({ cls: "uv-quote-by" }), ctx, child);
	};
	plugin.registerMarkdownCodeBlockProcessor("uv-doc", card("uv-doc"));
	plugin.registerMarkdownCodeBlockProcessor("uv-quote", card("uv-quote"));

	plugin.registerMarkdownCodeBlockProcessor("uv-dated", (source, host, ctx) => {
		live(plugin, host, ctx, (child) => {
			const at = plugin.clock.get();
			const lines = parseDated(source, (s) => !!plugin.parseDate(splitSpan(s)[0], undefined));
			const list = host.createEl("ul", { cls: "uv-dated" });
			for (const l of lines) {
				const start = l.date ? plugin.parseDate(splitSpan(l.date)[0], undefined)?.start : undefined;
				const later = at !== undefined && start !== undefined && start > at;
				if (later) continue;
				const li = list.createEl("li");
				if (l.date) li.createSpan({ cls: "uv-dated-when", text: l.date });
				write(plugin, l.text, li.createSpan({ cls: "uv-dated-text" }), ctx, child);
			}
		});
	});
}
