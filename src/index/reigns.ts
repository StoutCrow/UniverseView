/**
 * Editing who held a land or group when (`holders:`), for the lane under the map. Rows stay as the writer's
 * own text; only the dates that are changed are rewritten. Pure: no Obsidian.
 */
import type { ChronDate } from "../types";
import { ROW_FORMATS } from "./periods";

export interface Reign { holder: string; from: string; to: string }
export type ReadDate = (text: string) => ChronDate | null | undefined;

const start = (r: Reign, read: ReadDate) => (r.from ? read(r.from)?.start : undefined) ?? -Infinity;
const sorted = (rows: Reign[], read: ReadDate) => [...rows].sort((a, b) => start(a, read) - start(b, read));

/**
 * The rows of a `holders:` property, oldest first. The short form (`1220: "[[A]]"`) means each until the
 * next, so its ends are filled in: an edit may leave a gap, which that form can't hold.
 */
export function readReigns(value: unknown, read: ReadDate): Reign[] {
	const rows = ROW_FORMATS.holders.read(value) as unknown as Reign[];
	const out = sorted(rows.filter((r) => r.holder), read);
	const short = !!value && typeof value === "object" && !Array.isArray(value) && !("holder" in value);
	return short ? out.map((r, i) => ({ ...r, to: out[i + 1]?.from ?? "" })) : out;
}

/** The property to write; undefined when no one is left. Ends that say no more than "until the next" go back to the short form. */
export function writeReigns(rows: Reign[]): unknown {
	if (!rows.length) return undefined;
	const chain = rows.length > 1 && rows.every((r, i) => (i === rows.length - 1 ? !r.to : r.to === rows[i + 1].from));
	return ROW_FORMATS.holders.write((chain ? rows.map((r) => ({ ...r, to: "" })) : rows) as unknown as Record<string, string>[]);
}

/**
 * Moves one end of a reign. A handover (this start is the last one's end, or this end the next one's start)
 * moves both, unless `alone`.
 */
export function moveEnd(rows: Reign[], i: number, end: "from" | "to", text: string, alone = false): Reign[] {
	const out = rows.map((r) => ({ ...r }));
	const other = end === "from" ? i - 1 : i + 1;
	const across = end === "from" ? "to" : "from";
	if (!alone && out[other] && out[i][end] && out[other][across] === out[i][end]) out[other][across] = text;
	out[i][end] = text;
	return out;
}

/** A new reign from a date. Whoever held it then is ended there, and the new one runs until the next begins. */
export function addReign(rows: Reign[], holder: string, from: string, read: ReadDate): Reign[] {
	const day = read(from)?.start ?? -Infinity;
	const out = rows.map((r) => {
		const ends = r.to ? read(r.to)?.start ?? Infinity : Infinity;
		return start(r, read) < day && ends > day ? { ...r, to: from } : { ...r };
	});
	const next = sorted(rows, read).find((r) => start(r, read) > day);
	return sorted([...out, { holder, from, to: next?.from ?? "" }], read);
}

export function removeReign(rows: Reign[], i: number): Reign[] {
	return rows.filter((_, n) => n !== i);
}

export interface ReignProblem { kind: "gap" | "overlap"; from: string; to: string; after: string; before: string }

/** Where no one held it between two reigns, or two held it at once. A handover in the same year (or day) is neither. */
export function reignProblems(rows: Reign[], read: ReadDate): ReignProblem[] {
	const list = sorted(rows, read);
	const out: ReignProblem[] = [];
	for (let i = 1; i < list.length; i++) {
		const a = list[i - 1], b = list[i];
		const ends = a.to ? read(a.to) : undefined;
		const begins = b.from ? read(b.from) : undefined;
		if (!ends || !begins) continue;
		if (begins.start > ends.end + 1) out.push({ kind: "gap", from: a.to, to: b.from, after: a.holder, before: b.holder });
		else if (begins.start < ends.start) out.push({ kind: "overlap", from: b.from, to: a.to, after: a.holder, before: b.holder });
	}
	return out;
}
