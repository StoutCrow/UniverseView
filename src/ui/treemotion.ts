/**
 * What moves in UniverseView's Files panel. The tree is rebuilt on every change, so this notes the
 * rows before and compares after: only what actually changed moves.
 */
import { TFile } from "obsidian";
import type UniverseViewPlugin from "../main";
import { motionMs } from "../appearance";
import { stamp } from "../render/anim";
import { el } from "../render/common";

interface Row {
	el: HTMLElement;
	counts: number[];
	wax: boolean;
}

const ROW = ".universeview-dash-row[data-path]";
/** More than this at once is a search, a filter or a sync, not something to watch. */
const FEW = 3;

const countsOf = (row: HTMLElement) => Array.from(row.querySelectorAll(".universeview-dash-count"), (c) => Number(c.textContent));

export class TreeMotion {
	private before = new Map<string, Row>();
	private order: string[] = [];
	private renamed = new Map<string, string>();

	constructor(private plugin: UniverseViewPlugin, private list: HTMLElement) {}

	followRename(to: string, from: string) {
		this.renamed.set(to, from);
	}

	/** Call before the rows are emptied. */
	note() {
		this.before.clear();
		this.order = [];
		for (const row of Array.from(this.list.querySelectorAll<HTMLElement>(ROW))) {
			const path = row.dataset.path ?? "";
			this.before.set(path, { el: row, counts: countsOf(row), wax: !!row.querySelector(".uv-wax") });
			this.order.push(path);
		}
	}

	/** Call once the rows are drawn again. */
	play() {
		const ms = motionMs(this.plugin.settings, 340);
		const renamed = this.renamed;
		this.renamed = new Map();
		if (!ms || !this.before.size) return;
		const vault = this.plugin.app.vault;
		const rows = new Map(Array.from(this.list.querySelectorAll<HTMLElement>(ROW), (r) => [r.dataset.path ?? "", r]));
		const added: HTMLElement[] = [];
		for (const [path, row] of rows) {
			const was = this.before.get(renamed.get(path) ?? path);
			if (renamed.has(path)) row.animate([{ background: "color-mix(in srgb, var(--interactive-accent) 45%, transparent)" }, { background: "transparent" }], { duration: ms * 3, easing: "ease-out" });
			else if (!was) {
				const file = vault.getAbstractFileByPath(path);
				if (file instanceof TFile && Date.now() - file.stat.ctime < 10_000) added.push(row);
			}
			if (!was) continue;
			countsOf(row).forEach((n, i) => {
				const old = was.counts[i];
				if (old !== undefined && old !== n) row.querySelectorAll(".universeview-dash-count")[i].animate([{ translate: n > old ? "0 80%" : "0 -80%", opacity: 0 }, { translate: "0 0", opacity: 1 }], { duration: ms, easing: "ease-out" });
			});
			// A secret given to the players: its seal cracks off.
			if (was.wax && !row.querySelector(".uv-wax")) this.crack(row, ms);
		}
		if (added.length <= FEW) for (const row of added) stamp(this.plugin, row);

		const renamedFrom = new Set(renamed.values());
		const gone = this.order.filter((p) => !rows.has(p) && !renamedFrom.has(p) && !vault.getAbstractFileByPath(p));
		if (gone.length > FEW) return;
		for (const path of gone) {
			const ghost = this.before.get(path)!.el;
			const next = this.order.slice(this.order.indexOf(path) + 1).find((p) => rows.has(p));
			this.list.insertBefore(ghost, next ? rows.get(next)! : null);
			ghost.removeAttribute("data-path");
			ghost.setAttribute("aria-hidden", "true");
			ghost.addClass("is-leaving");
			ghost.animate([{ maxHeight: `${ghost.offsetHeight}px`, opacity: 1 }, { maxHeight: "0px", opacity: 0, minHeight: "0px", paddingTop: 0, paddingBottom: 0, marginTop: 0, marginBottom: 0, translate: "-12px 0" }], { duration: ms, easing: "ease-in", fill: "forwards" });
			window.setTimeout(() => ghost.remove(), ms + 40);
		}
	}

	private crack(row: HTMLElement, ms: number) {
		const wax = el("span", { cls: "uv-wax is-cracking", attr: { "aria-hidden": "true" } });
		row.querySelector(".universeview-dash-row-name")?.after(wax);
		["-1", "1"].forEach((side) => {
			el("span", {}, wax).animate([{ translate: "0 0", rotate: "0deg", opacity: 1 }, { translate: "0 0", opacity: 1, offset: 0.35 }, { translate: `${Number(side) * 9}px 8px`, rotate: `${Number(side) * 40}deg`, opacity: 0 }], { duration: ms * 3, easing: "ease-in", fill: "forwards" });
		});
		window.setTimeout(() => wax.remove(), ms * 3 + 40);
	}
}
