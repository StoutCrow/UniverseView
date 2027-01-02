/** Plotlines: the `plotline:` property of a scene or chapter note, one name or a list. Pure, so it can be tested. */

/** The plotlines a value names, each once. Links keep their note's name. */
export function plotlinesOf(value: unknown): string[] {
	const list: unknown[] = Array.isArray(value) ? value : [value];
	const names = list.map((v) => (typeof v === "string" || typeof v === "number" ? String(v).trim().replace(/^\[\[|\]\]$/g, "").split("|")[0].trim() : ""));
	return [...new Set(names.filter(Boolean))];
}

/**
 * The property after a card is moved from one plotline's column to another's ("" is no plotline): the others
 * it belongs to are kept, and nothing is left when it belongs to none.
 */
export function movePlotline(value: unknown, from: string, to: string): string | string[] | undefined {
	const list: unknown[] = Array.isArray(value) ? value : value === undefined || value === null ? [] : [value];
	const out: string[] = [];
	for (const raw of list) {
		const name = plotlinesOf(raw)[0];
		// What isn't being moved stays as written, links and all.
		if (name && name !== from) out.push(String(raw));
	}
	if (to && !plotlinesOf(out).includes(to)) out.push(to);
	return out.length > 1 ? out : out[0];
}
