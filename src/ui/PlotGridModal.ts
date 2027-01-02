import { Modal, Setting, TFile } from "obsidian";
import type UniverseViewPlugin from "../main";
import { chapterLookup, chapterOf, ownChapter, type Chapter } from "../index/chapters";
import { movePlotline, plotlinesOf } from "../index/plotlines";
import { formatDate } from "../dates/parser";
import { el, uvMenu } from "../render/common";

interface Card {
	file: TFile;
	name: string;
	line: string;
	sub: string;
	plot: unknown;
	chapter?: Chapter;
}

/** Cards share a row when their chapters have the same number (or, unnumbered, the same name). */
const rowOf = (c?: Chapter) => (!c ? "" : Number.isFinite(c.order) ? `#${c.order}` : c.label.toLowerCase());

/**
 * The plot grid: chapters down the side, plotlines as tracks across, a card for each scene. Moving a card
 * writes the note's `plotline:` (and `chapter:` when it changes row); the notes stay the only record.
 */
export class PlotGridModal extends Modal {
	/** Plotlines added here that no scene belongs to yet. */
	private added: string[] = [];
	private dragged?: { card: Card; line: string };

	constructor(private plugin: UniverseViewPlugin) {
		super(plugin.app);
	}

	onOpen() {
		this.modalEl.addClass("uv-plot-modal");
		this.titleEl.setText("Plot grid");
		this.draw();
	}

	onClose() {
		this.contentEl.empty();
	}

	/** Every scene (a note with a story date) and any other note given a plotline, in reading order. */
	private cards(): Card[] {
		const idx = this.plugin.index;
		const lookup = chapterLookup(idx.scenes, (n) => {
			const e = idx.findByName(n);
			return e && { key: e.key, name: e.name, props: e.props };
		});
		const scenes = new Map(idx.scenes.map((s) => [s.path, s]));
		const out: (Card & { when: number })[] = [];
		for (const file of this.app.vault.getMarkdownFiles()) {
			const fm: Record<string, unknown> = this.app.metadataCache.getFileCache(file)?.frontmatter ?? {};
			const s = scenes.get(file.path);
			if (!s && fm.plotline === undefined) continue;
			const note = { key: file.path, name: file.basename, props: fm };
			const chapter = idx.get(file.path)?.type === "event" ? chapterOf(fm.chapter, lookup) : ownChapter(note, lookup);
			const sub = s ? [formatDate(s.date, this.plugin.calendars.get(idx.calendarFor(file.parent?.path === "/" ? "" : file.parent?.path ?? "", fm.calendar))), ...s.cast.map((r) => r.name), ...s.places.map((r) => r.name)].join(" · ") : "";
			for (const line of plotlinesOf(fm.plotline).length ? plotlinesOf(fm.plotline) : [""]) out.push({ file, name: file.basename, line, sub, plot: fm.plotline, chapter, when: s?.date.start ?? Infinity });
		}
		return out.sort((a, b) => a.when - b.when || a.name.localeCompare(b.name, undefined, { numeric: true }));
	}

	private draw() {
		const box = this.contentEl;
		box.empty();
		const cards = this.cards();
		if (!cards.length) {
			el("p", { text: "No scenes yet. Give a note a story-date: (or a plotline:) and it shows here." }, box);
			return;
		}
		const lines = [...new Set([...cards.map((c) => c.line), ...this.added])].filter(Boolean).sort((a, b) => a.localeCompare(b));
		if (cards.some((c) => !c.line) || !lines.length) lines.push("");
		const rows = new Map<string, Chapter | undefined>();
		for (const c of [...cards].sort((a, b) => (a.chapter?.order ?? Infinity) - (b.chapter?.order ?? Infinity) || Number(!a.chapter) - Number(!b.chapter))) if (!rows.has(rowOf(c.chapter))) rows.set(rowOf(c.chapter), c.chapter);

		const table = el("table", { cls: "uv-plot" }, el("div", { cls: "uv-plot-scroll" }, box));
		const head = el("tr", {}, el("thead", {}, table));
		el("th", {}, head);
		for (const line of lines) el("th", { text: line || "No plotline", attr: { scope: "col" } }, head);
		const body = el("tbody", {}, table);
		for (const [row, chapter] of rows) {
			const tr = el("tr", {}, body);
			// A numbered row takes the name of the chapter note in it, when there is one.
			const named = cards.find((c) => rowOf(c.chapter) === row && c.name === c.chapter?.label && /^(chapter|session|part|episode)\b/i.test(c.name))?.name;
			const label = !chapter ? "No chapter" : named ?? (Number.isFinite(chapter.order) ? `Chapter ${chapter.order}` : chapter.label);
			el("th", { text: label, attr: { scope: "row" } }, tr);
			for (const line of lines) {
				const cell = el("td", {}, tr);
				cell.addEventListener("dragover", (evt) => {
					if (this.dragged) evt.preventDefault();
				});
				cell.addEventListener("drop", (evt) => {
					evt.preventDefault();
					if (this.dragged) void this.move(this.dragged.card, this.dragged.line, line, chapter);
				});
				for (const card of cards.filter((c) => c.line === line && rowOf(c.chapter) === row)) this.card(cell, card, lines);
			}
		}

		let name = "";
		const add = () => {
			if (!name) return;
			this.added.push(name);
			this.draw();
		};
		new Setting(box)
			.setName("New plotline")
			.setDesc("Drag a card into its column, or right-click a card to move it.")
			.addText((t) => t.setPlaceholder("Such as the heist").onChange((v) => (name = v.trim())))
			.addButton((b) => b.setButtonText("Add").onClick(add));
	}

	private card(cell: HTMLElement, card: Card, lines: string[]) {
		const node = el("button", { cls: "uv-plot-card", attr: { draggable: "true" } }, cell);
		el("strong", { text: card.name }, node);
		if (card.sub) el("span", { text: card.sub }, node);
		node.addEventListener("dragstart", () => (this.dragged = { card, line: card.line }));
		node.addEventListener("dragend", () => (this.dragged = undefined));
		node.addEventListener("click", () => {
			this.close();
			void this.app.workspace.getLeaf(false).openFile(card.file);
		});
		node.addEventListener("contextmenu", (evt) => {
			evt.preventDefault();
			const menu = uvMenu();
			for (const to of [...lines.filter(Boolean), ""]) {
				if (to === card.line) continue;
				menu.addItem((i) => i.setTitle(to ? `Move to ${to}` : "Take off its plotline").setIcon(to ? "git-branch" : "x").onClick(() => void this.move(card, card.line, to, card.chapter)));
			}
			menu.showAtMouseEvent(evt);
		});
	}

	private async move(card: Card, from: string, to: string, chapter: Chapter | undefined) {
		this.dragged = undefined;
		const newRow = rowOf(chapter) !== rowOf(card.chapter);
		if (from === to && !newRow) return;
		// A column keeps its place while the grid is open, even when its last card leaves.
		if (from && !this.added.includes(from)) this.added.push(from);
		await this.plugin.editFrontmatter(card.file, (f) => {
			if (from !== to) {
				const next = movePlotline(f.plotline, from, to);
				if (next === undefined) delete f.plotline;
				else f.plotline = next;
			}
			if (!newRow) return;
			if (!chapter) delete f.chapter;
			else f.chapter = Number.isFinite(chapter.order) ? chapter.order : chapter.key ? `[[${chapter.label}]]` : chapter.label;
		}, "Plot grid");
		// The index reads the change a moment after the file is written.
		window.setTimeout(() => this.draw(), 400);
	}
}
