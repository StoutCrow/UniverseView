import { Notice, TFile } from "obsidian";
import { clickNotice } from "../render/common";
import { addBodyToStep, addToStep, changesBetween, readHistory, splitBody, remember, restoreFront, type UndoNote, type UndoStep } from "../index/undo";
import type UniverseViewPlugin from "../main";

/** The history is kept beside the plugin, on this device only: it isn't a setting, and Sync leaves it alone. */
export function historyPath(plugin: UniverseViewPlugin) {
		return `${plugin.manifest.dir}/undo-history.json`;
	}

export function redoPath(plugin: UniverseViewPlugin) {
		return `${plugin.manifest.dir}/redo-history.json`;
	}

export async function loadHistory(plugin: UniverseViewPlugin) {
		if (!(await plugin.app.vault.adapter.exists(plugin.historyPath))) return;
		plugin.history = [...readHistory(await plugin.app.vault.adapter.read(plugin.historyPath)), ...plugin.history];
		// What was undone survives a restart too, so Redo still works after one.
		if (await plugin.app.vault.adapter.exists(plugin.redoPath)) plugin.redoSteps = [...readHistory(await plugin.app.vault.adapter.read(plugin.redoPath)), ...plugin.redoSteps];
	}

export function historyChanged(plugin: UniverseViewPlugin, fromHistory = false) {
		if (!fromHistory) plugin.redoSteps.length = 0;
		plugin.app.workspace.trigger("universeview:history-changed");
		plugin.saveHistorySoon();
	}

/** Every UniverseView edit to a note's properties goes through here, so it can be undone. */
export async function editFrontmatter(plugin: UniverseViewPlugin, file: TFile, fn: (front: Record<string, unknown>) => void, label = "Edit") {
		await plugin.app.fileManager.processFrontMatter(file, (front: Record<string, unknown>) => {
			const before = structuredClone(front);
			fn(front);
			const changes = changesBetween(before, front);
			if (!Object.keys(changes).length) return;
			if (plugin.openStep) addToStep(plugin.openStep, file.path, changes);
			else remember(plugin.history, { label, at: Date.now(), notes: [{ path: file.path, before: changes }] });
		});
		historyChanged(plugin);
	}

/** An edit to a note's text below its properties (tags written in the text), undoable like the rest. */
export async function editBody(plugin: UniverseViewPlugin, file: TFile, fn: (body: string) => string, label = "Edit") {
		let changed = false;
		await plugin.app.vault.process(file, (text) => {
			const [front, body] = splitBody(text);
			const next = fn(body);
			if (next === body) return text;
			changed = true;
			const step = plugin.openStep ?? { label, at: Date.now(), notes: [] };
			addBodyToStep(step, file.path, body, next);
			if (!plugin.openStep) remember(plugin.history, step);
			return front + next;
		});
		if (changed) historyChanged(plugin);
	}

/** Runs several edits as one undo step. */
export async function undoGroup(plugin: UniverseViewPlugin, label: string, run: () => Promise<void>) {
		const step: UndoStep = { label, at: Date.now(), notes: [] };
		plugin.openStep = step;
		try {
			await run();
		} finally {
			plugin.openStep = undefined;
			if (step.notes.length) remember(plugin.history, step);
			historyChanged(plugin);
		}
	}

/** The undo steps, newest first: what each did, when, and which notes it touched. */
export function undoSteps(plugin: UniverseViewPlugin): { label: string; at: number; paths: string[] }[] {
		return [...plugin.history].reverse().map((s) => ({ label: s.label, at: s.at, paths: s.notes.map((n) => n.path) }));
	}

/** Undoes the last count steps, newest first. */
export async function undoMany(plugin: UniverseViewPlugin, count: number) {
		let done = 0;
		for (let i = 0; i < count && plugin.history.length; i++) {
			await plugin.undo(true);
			done++;
		}
		if (done) clickNotice(`Undid ${done} change${done === 1 ? "" : "s"}. Click here to redo ${done === 1 ? "it" : "them"}.`, 10000, () => void plugin.redoMany(done));
	}

export function undoLabel(plugin: UniverseViewPlugin): string | undefined {
		return plugin.history[plugin.history.length - 1]?.label;
	}

/** What Redo would put back next. */
export function redoLabel(plugin: UniverseViewPlugin): string | undefined {
		return plugin.redoSteps[plugin.redoSteps.length - 1]?.label;
	}

/** The undone changes, in the order Redo takes them back (the one just undone first). */
export function redoList(plugin: UniverseViewPlugin): { label: string; at: number; paths: string[] }[] {
		return [...plugin.redoSteps].reverse().map((s) => ({ label: s.label, at: s.at, paths: s.notes.map((n) => n.path) }));
	}

/**
	 * Applies a step: puts back what it changed (properties, and text if it is as the step left it) and returns the step
	 * that would put things as they were just now, which is what Redo (or Undo, after a Redo) runs.
	 */
export async function applyStep(plugin: UniverseViewPlugin, step: UndoStep): Promise<{ inverse: UndoStep; missed: string[] }> {
		const missed: string[] = [];
		const inverse: UndoStep = { label: step.label, at: Date.now(), notes: [] };
		for (const n of [...step.notes].reverse()) {
			const f = plugin.app.vault.getAbstractFileByPath(n.path);
			const back: UndoNote = { path: n.path, before: {} };
			try {
				if (!(f instanceof TFile)) throw new Error("note not found");
				// The text goes back only if it's as the step left it: later writing is never overwritten.
				const body = n.body;
				if (body) {
					let kept = false;
					await plugin.app.vault.process(f, (text) => {
						const [front, now] = splitBody(text);
						if (now !== body.after) return text;
						kept = true;
						return front + body.before;
					});
					if (kept) back.body = { before: body.after, after: body.before };
					else missed.push(n.path.split("/").pop() ?? n.path);
				}
				if (Object.keys(n.before).length) {
					await plugin.app.fileManager.processFrontMatter(f, (front: Record<string, unknown>) => {
						back.before = restoreFront(front, n.before);
					});
				}
				if (Object.keys(back.before).length || back.body) inverse.notes.push(back);
			} catch (err) {
				console.error("UniverseView: couldn't undo", n.path, err);
				missed.push(n.path.split("/").pop() ?? n.path);
			}
		}
		return { inverse, missed };
	}

/** Puts back the properties of the notes changed by the last UniverseView edit; the notice offers Redo. */
export async function undo(plugin: UniverseViewPlugin, quiet = false) {
		const step = plugin.history.pop();
		if (!step) {
			new Notice("Nothing to undo.");
			return;
		}
		const { inverse, missed } = await applyStep(plugin, step);
		if (inverse.notes.length) plugin.redoSteps.push(inverse);
		if (missed.length) new Notice(`Undid: ${step.label}, except in ${missed.join(", ")}. Those notes couldn't be changed.`);
		else if (!quiet) clickNotice(`Undid: ${step.label}. Click here to redo it.`, 8000, () => void plugin.redo());
		historyChanged(plugin, true);
	}

/** Takes back the change just undone (and the one before it, when called again). */
export async function redo(plugin: UniverseViewPlugin, quiet = false) {
		const step = plugin.redoSteps.pop();
		if (!step) {
			new Notice("Nothing to redo.");
			return;
		}
		const { inverse, missed } = await applyStep(plugin, step);
		if (inverse.notes.length) remember(plugin.history, inverse);
		if (missed.length) new Notice(`Redid: ${step.label}, except in ${missed.join(", ")}. Those notes couldn't be changed.`);
		else if (!quiet) new Notice(`Redid: ${step.label}`);
		historyChanged(plugin, true);
	}

/** Redoes the next count undone changes. */
export async function redoMany(plugin: UniverseViewPlugin, count: number) {
		let done = 0;
		for (let i = 0; i < count && plugin.redoSteps.length; i++) {
			await plugin.redo(true);
			done++;
		}
		if (done) new Notice(`Redid ${done} change${done === 1 ? "" : "s"}.`);
	}
