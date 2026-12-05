/**
 * The story clock (time spec 2.2): the one day every view with a time slider looks at. Per device and per session for now
 * (shortcut: not saved to a file yet, and one clock for the whole vault, not per world). `undefined` means no date chosen.
 * Scrubbing never edits a note.
 */
export type ClockListener = (day: number | undefined, source?: object) => void;

export class StoryClock {
	private day: number | undefined;
	private listeners = new Set<ClockListener>();

	get(): number | undefined {
		return this.day;
	}

	/** Sets the day and tells everyone but `source` (the slider that was moved). A repeat of the same day tells nobody. */
	set(day: number | undefined, source?: object) {
		if (day === this.day) return;
		this.day = day;
		for (const l of [...this.listeners]) l(day, source);
	}

	/** Listens until the returned function is called. */
	on(listener: ClockListener): () => void {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}
}
