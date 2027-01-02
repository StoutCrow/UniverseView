/**
 * `## Seen by <group>` sections read one at a time: a row of chips picks the account, the note's own
 * text is what shows without one. Reading view hides block by block (it draws them lazily); the
 * Library's note card renders the whole note at once and is sorted from its headings.
 */
import { MarkdownRenderChild, type MarkdownPostProcessorContext } from "obsidian";
import type UniverseViewPlugin from "../main";
import { groupOfHeading, perspectiveLines } from "../index/perspectives";
import { el } from "../render/common";

/** Every account at once. */
const ALL = "*";

interface Block {
	node: HTMLElement;
	/** The group whose account this is part of; none for the note's own text. */
	by?: string;
	names: string[];
	/** The block that carries the chips: it hides what else is in it, never the chips. */
	chips?: boolean;
	/** Part of a note card (rendered whole), which is replaced when the card is drawn again. */
	card?: boolean;
}

export function seenBy(plugin: UniverseViewPlugin) {
	const picked = new Map<string, string>();
	const notes = new Map<string, Set<Block>>();

	/** The pick for a note; under "Preview as players", the players' own account when there is one. */
	const current = (path: string, names: string[]) => (plugin.previewPlayers ? (names.find((n) => /^players$/i.test(n)) ?? "") : (picked.get(path) ?? ""));

	const apply = (path: string) => {
		for (const block of notes.get(path) ?? []) {
			const now = current(path, block.names);
			const off = now !== ALL && (block.by ?? "").toLowerCase() !== now.toLowerCase();
			block.node.toggleClass("uv-seen-off", off);
			if (block.chips) for (const chip of Array.from(block.node.querySelectorAll<HTMLElement>(".uv-seenby > button"))) chip.toggleClass("is-active", chip.dataset.by?.toLowerCase() === now.toLowerCase());
		}
	};

	const chips = (block: Block, path: string) => {
		block.chips = true;
		const row = el("div", { cls: "uv-seenby", attr: { role: "group", "aria-label": "Seen by" } });
		block.node.prepend(row);
		// A player preview offers no other accounts: they are what the players must not see.
		if (plugin.previewPlayers) return;
		for (const [by, label] of [["", "The note"], ...block.names.map((n) => [n, n]), [ALL, "All"]]) {
			const chip = el("button", { text: label, attr: { "data-by": by } }, row);
			chip.addEventListener("click", () => {
				picked.set(path, by);
				apply(path);
			});
		}
	};

	const add = (path: string, block: Block) => {
		const set = notes.get(path) ?? new Set<Block>();
		set.add(block);
		notes.set(path, set);
		return () => set.delete(block);
	};

	plugin.registerEvent(plugin.index.on("changed", () => {
		for (const path of notes.keys()) apply(path);
	}));

	return {
		/** One block of a note in reading view. */
		block(node: HTMLElement, ctx: MarkdownPostProcessorContext) {
			const info = ctx.getSectionInfo(node);
			if (!info) return;
			const { lines, names, first } = perspectiveLines(info.text);
			if (!names.length || lines[info.lineStart] === null) return;
			const block: Block = { node, by: lines[info.lineStart] ?? undefined, names };
			if (info.lineStart === first) chips(block, ctx.sourcePath);
			const drop = add(ctx.sourcePath, block);
			const child = new MarkdownRenderChild(node);
			child.register(() => void drop());
			ctx.addChild(child);
			apply(ctx.sourcePath);
		},
		/** A whole note rendered into one box. */
		whole(box: HTMLElement, path: string) {
			let by: string | undefined;
			let level = 7;
			const blocks: Block[] = [];
			let start: Block | undefined;
			for (const node of Array.from(box.children) as HTMLElement[]) {
				const heading = /^H([1-6])$/.exec(node.tagName);
				if (heading) {
					const group = groupOfHeading(node.textContent ?? "");
					if (group) [by, level] = [group, Number(heading[1])];
					else if (by && Number(heading[1]) <= level) by = undefined;
				}
				const block: Block = { node, by, names: [] };
				blocks.push(block);
				if (by) start ??= block;
			}
			if (!start) return;
			box.addClass("uv-module-note-whole");
			const names = [...new Set(blocks.flatMap((b) => (b.by ? [b.by] : [])))];
			// A heading cannot hold the chips without hiding them with it, so they get a block of their own.
			const holder: Block = { node: createDiv("uv-seenby-holder"), names, card: true };
			start.node.before(holder.node);
			chips(holder, path);
			// Drops the blocks of a card drawn before; a reading view of the same note keeps its own.
			for (const b of notes.get(path) ?? []) if (b.card && !b.node.isConnected) notes.get(path)!.delete(b);
			for (const b of blocks) add(path, { ...b, names, card: true });
			add(path, holder);
			apply(path);
		},
	};
}
