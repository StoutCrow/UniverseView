/** A note's properties as they were before a step: only the ones it changed, undefined for one it added. */
export interface UndoNote {
	path: string;
	before: Record<string, unknown>;
	/** The text below the properties, when a step changed it (tags written in the text). */
	body?: { before: string; after: string };
}

export interface UndoStep {
	label: string;
	at: number;
	notes: UndoNote[];
	/** Notes the step made: Undo removes them whole (to the trash), so nothing half-made is left. */
	created?: string[];
	/** Notes the step removed (to the trash), with their text, so Undo can make them again. */
	removed?: { path: string; text: string }[];
	/** Notes and folders the step renamed or moved, in order: Undo moves them back, newest first. */
	moved?: { from: string; to: string }[];
}

export const MAX_UNDO = 50;

/** Each property an edit changed, as it was. */
export function changesBetween(before: Record<string, unknown>, after: Record<string, unknown>): Record<string, unknown> {
	const out: Record<string, unknown> = {};
	for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) {
		if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) out[k] = before[k];
	}
	return out;
}

/** Notes a change in a step. A note edited twice keeps the earliest value of each property. */
export function addToStep(step: UndoStep, path: string, changes: Record<string, unknown>) {
	const note = step.notes.find((n) => n.path === path);
	if (!note) step.notes.push({ path, before: changes });
	else for (const [k, v] of Object.entries(changes)) if (!(k in note.before)) note.before[k] = v;
}

/** Notes a change to a note's text in a step: the earliest text before, the latest after. */
export function addBodyToStep(step: UndoStep, path: string, before: string, after: string) {
	let note = step.notes.find((n) => n.path === path);
	if (!note) step.notes.push((note = { path, before: {} }));
	note.body = { before: note.body?.before ?? before, after };
}

/** The text that splits off the properties: [properties block, the rest]. */
export function splitBody(text: string): [string, string] {
	const m = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/.exec(text);
	return m ? [m[0], text.slice(m[0].length)] : ["", text];
}

/**
 * Puts back what a step changed, leaving everything else on the note as it now stands. Returns what was there instead
 * (undefined for a property that was not), which is exactly what Redo has to put back.
 */
export function restoreFront(front: Record<string, unknown>, before: Record<string, unknown>): Record<string, unknown> {
	const was: Record<string, unknown> = {};
	for (const [k, v] of Object.entries(before)) {
		was[k] = structuredClone(front[k]);
		if (v === undefined) delete front[k];
		else front[k] = structuredClone(v);
	}
	return was;
}

/** Whether a step changed anything worth keeping. */
export function stepHasChanges(step: UndoStep): boolean {
	return !!(step.notes.length || step.created?.length || step.removed?.length || step.moved?.length);
}

export function remember(history: UndoStep[], step: UndoStep) {
	history.push(step);
	while (history.length > MAX_UNDO) history.shift();
}

/** The steps as text for the history file. JSON has no undefined, so properties a step added are listed by name. */
export function writeHistory(steps: UndoStep[], maxChars = 2_000_000): string {
	const stored = steps.map((s) => ({
		...s,
		notes: s.notes.map((n) => ({ path: n.path, before: n.before, ...(n.body ? { body: n.body } : {}), added: Object.keys(n.before).filter((k) => n.before[k] === undefined) })),
	}));
	let text = JSON.stringify(stored);
	// Borders can be long: the oldest steps go first.
	while (text.length > maxChars && stored.length) {
		stored.shift();
		text = JSON.stringify(stored);
	}
	return text;
}

/** Steps from the history file; anything unreadable is left out. */
export function readHistory(text: string): UndoStep[] {
	let data: unknown;
	try {
		data = JSON.parse(text);
	} catch {
		return [];
	}
	if (!Array.isArray(data)) return [];
	const out: UndoStep[] = [];
	for (const s of data as { label?: unknown; at?: unknown; notes?: unknown }[]) {
		if (typeof s?.label !== "string" || typeof s.at !== "number" || !Array.isArray(s.notes)) continue;
		const notes = (s.notes as { path?: unknown; before?: unknown; added?: unknown; body?: { before?: unknown; after?: unknown } }[]).flatMap((n) => {
			if (typeof n?.path !== "string" || !n.before || typeof n.before !== "object") return [];
			const before = { ...(n.before as Record<string, unknown>) };
			for (const k of Array.isArray(n.added) ? n.added : []) if (typeof k === "string") before[k] = undefined;
			const body = typeof n.body?.before === "string" && typeof n.body.after === "string" ? { before: n.body.before, after: n.body.after } : undefined;
			return [{ path: n.path, before, ...(body ? { body } : {}) }];
		});
		const made = (s as { created?: unknown }).created;
		const gone = (s as { removed?: unknown }).removed;
		const went = (s as { moved?: unknown }).moved;
		const created = Array.isArray(made) ? made.filter((p): p is string => typeof p === "string") : [];
		const removed = Array.isArray(gone) ? (gone as { path?: unknown; text?: unknown }[]).flatMap((r) => (typeof r?.path === "string" && typeof r.text === "string" ? [{ path: r.path, text: r.text }] : [])) : [];
		const moved = Array.isArray(went) ? (went as { from?: unknown; to?: unknown }[]).flatMap((m) => (typeof m?.from === "string" && typeof m.to === "string" ? [{ from: m.from, to: m.to }] : [])) : [];
		if (notes.length || created.length || removed.length || moved.length) out.push({ label: s.label, at: s.at, notes, ...(created.length ? { created } : {}), ...(removed.length ? { removed } : {}), ...(moved.length ? { moved } : {}) });
	}
	return out.slice(-MAX_UNDO);
}

/** Keeps steps pointing at notes that were renamed or moved, alone or with their folder. */
export function renameInSteps(steps: UndoStep[], from: string, to: string) {
	const move = (p: string) => (p === from ? to : p.startsWith(`${from}/`) ? to + p.slice(from.length) : p);
	for (const s of steps) {
		for (const n of s.notes) n.path = move(n.path);
		if (s.created) s.created = s.created.map(move);
		for (const r of s.removed ?? []) r.path = move(r.path);
		for (const m of s.moved ?? []) m.to = move(m.to);
	}
}
