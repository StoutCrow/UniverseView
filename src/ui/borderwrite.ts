import { TFile } from "obsidian";
import type UniverseViewPlugin from "../main";
import { dropTransfer, eventProps, type ChangeRow, type ReasonKind } from "../index/borderchange";

export interface BorderWrite {
	rows: ChangeRow[];
	/** Lands handed back to whoever held them before the day: their row in the event is taken out. */
	undone?: string[];
	dateText: string;
	reason: ReasonKind;
	capital?: string;
	/** The event to write on; none makes a new one called `title`. */
	file?: TFile;
	title: string;
	/** The one change in its event is being edited: its date and kind follow. */
	redate?: boolean;
	retype?: boolean;
}

/**
 * Takes one land's change of hands out of an event (the inspector's Remove), as one undo step. The event's capital
 * move goes too when that land was the last one moved.
 */
export async function removeBorderChange(p: UniverseViewPlugin, event: TFile, landName: string) {
	await p.editFrontmatter(event, (fm) => {
		const rest = dropTransfer(fm.transfers, landName);
		if (rest === undefined) {
			delete fm.transfers;
			delete fm["moves-capital"];
		} else fm.transfers = rest;
	}, `${landName}: remove a change of hands`);
}

/**
 * Writes one change of borders on an event note. Call inside `plugin.undoGroup`, so a note made for it
 * goes again on Undo. Returns the event note.
 */
export async function writeBorderChange(p: UniverseViewPlugin, o: BorderWrite): Promise<TFile> {
	let file = o.file;
	if (!file) {
		file = await p.createEntityNote(o.title.replace(/[\\/:*?"<>|#^[\]]/g, "-"), p.settings.newNoteFolders.event ?? "", {}, "event", false, true);
		// Undo removes this note whole.
		if (p.openStep) (p.openStep.created ??= []).push(file.path);
	}
	const made = file;
	try {
		await p.editFrontmatter(made, (fm) => {
			const props = eventProps({ dateText: o.dateText, reason: o.reason, rows: o.rows, existing: fm, capital: o.capital });
			if (props["moves-capital"]) fm["moves-capital"] = props["moves-capital"];
			let transfers = props.transfers;
			for (const land of o.undone ?? []) transfers = dropTransfer(transfers, land);
			if (Array.isArray(transfers) && transfers.length) fm.transfers = transfers;
			else delete fm.transfers;
			// An existing event keeps its own date and kind, unless its only row is being edited.
			if (!fm.date || o.redate) fm.date = props.date;
			if (props.kind && (!fm.kind || o.retype)) fm.kind = props.kind;
		}, "Change hands");
	} catch (err) {
		// Nothing half-made: a note made for this change goes again.
		if (p.openStep?.created?.includes(made.path)) {
			p.openStep.created = p.openStep.created.filter((c) => c !== made.path);
			await p.app.fileManager.trashFile(made);
		}
		throw err;
	}
	return made;
}
