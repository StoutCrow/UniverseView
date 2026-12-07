/** The events a time-lapse frame names under its date: those since the frame before. No Obsidian here. */
export function frameNote(events: { name: string; day: number; importance: number }[], after: number, upTo: number): string {
	const hit = events.filter((e) => e.day > after && e.day <= upTo);
	const top = [...hit].sort((a, b) => b.importance - a.importance || a.day - b.day).slice(0, 2).sort((a, b) => a.day - b.day);
	const rest = hit.length - top.length;
	return top.map((e) => e.name).join(", ") + (rest > 0 ? ` and ${rest} more` : "");
}
