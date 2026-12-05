/** Saved moments: a named day on the story clock ("the coronation"). Pure list logic; the plugin stores the list per vault. */
export interface Moment {
	name: string;
	day: number;
}

/** Adds a moment, or moves the one with the same name (any case) to the new day. Oldest first. A blank name changes nothing. */
export function saveMoment(list: Moment[], name: string, day: number): Moment[] {
	const n = name.trim();
	if (!n || !Number.isFinite(day)) return list;
	return [...list.filter((m) => m.name.toLowerCase() !== n.toLowerCase()), { name: n, day }].sort((a, b) => a.day - b.day || a.name.localeCompare(b.name));
}

/** Drops the moment with this name. */
export function forgetMoment(list: Moment[], name: string): Moment[] {
	return list.filter((m) => m.name.toLowerCase() !== name.trim().toLowerCase());
}

/** The moment saved on exactly this day, if any (so the menu can mark the one the clock is on). */
export function momentOn(list: Moment[], day: number | undefined): Moment | undefined {
	return day === undefined ? undefined : list.find((m) => m.day === day);
}
