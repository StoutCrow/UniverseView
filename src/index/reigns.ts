/**
 * Editing who held a land or group when (`holders:`), for the lane under the map. Rows stay as the writer's
 * own text; only the dates that are changed are rewritten. Pure: no Obsidian.
 */
import type { ChronDate } from "../types";
import { isShortHolders, ROW_FORMATS } from "./periods";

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
	return isShortHolders(value) ? out.map((r, i) => ({ ...r, to: out[i + 1]?.from ?? "" })) : out;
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
export function moveEnd<T extends { from: string; to: string }>(rows: T[], i: number, end: "from" | "to", text: string, alone = false): T[] {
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

/**
 * A line of holders typed one per line: "1509 Henry VIII", "Henry VIII 1509", "1509: Henry VIII", "Henry VIII (1509)",
 * in any date the calendar reads ("c. 1550 Mary"). Links lose their brackets. Lines with no date are handed back.
 */
export function parseReignList(text: string, read: ReadDate): { rows: { holder: string; from: string }[]; unread: string[] } {
	const rows: { holder: string; from: string }[] = [];
	const unread: string[] = [];
	const clean = (s: string) => s.replace(/\[\[|\]\]/g, "").split("|")[0].replace(/^[\s:,–—-]+|[\s:,–—-]+$/g, "").trim();
	const isDate = (s: string) => !!s.trim() && !!read(s.trim());
	for (const raw of text.split(/\r?\n/)) {
		const line = raw.replace(/^\s*[-*•]\s+/, "").trim();
		if (!line) continue;
		let hit: { holder: string; from: string } | undefined;
		const paren = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(line);
		const colon = /^(.+?)\s*:\s+(.+)$/.exec(line);
		if (paren && isDate(paren[2])) hit = { holder: paren[1], from: paren[2] };
		else if (colon && isDate(colon[1])) hit = { holder: colon[2], from: colon[1] };
		else if (colon && isDate(colon[2])) hit = { holder: colon[1], from: colon[2] };
		else {
			const words = line.split(/\s+/);
			// The longest run of words at the start that reads as a date, else at the end.
			for (let i = words.length - 1; i >= 1 && !hit; i--) if (isDate(words.slice(0, i).join(" "))) hit = { from: words.slice(0, i).join(" "), holder: words.slice(i).join(" ") };
			for (let i = 1; i < words.length && !hit; i++) if (isDate(words.slice(i).join(" "))) hit = { from: words.slice(i).join(" "), holder: words.slice(0, i).join(" ") };
		}
		const holder = hit ? clean(hit.holder) : "";
		if (hit && holder) rows.push({ holder, from: hit.from.trim() });
		else unread.push(line);
	}
	return { rows, unread };
}

/** Adds several holders at once, each from its date, each ending the one before. */
export function addReigns(rows: Reign[], list: { holder: string; from: string }[], read: ReadDate): Reign[] {
	return list.reduce((all, r) => addReign(all, r.holder, r.from, read), rows);
}

/** Closes a gap (the one before runs on until the next) or an overlap (the one before hands over when the next begins). */
export function fixReign(rows: Reign[], p: ReignProblem): Reign[] {
	const [end, next] = p.kind === "gap" ? [p.from, p.to] : [p.to, p.from];
	const i = rows.findIndex((r) => r.holder === p.after && r.to === end);
	return i < 0 ? rows : moveEnd(rows, i, "to", next, true);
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
