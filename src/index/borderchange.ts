/**
 * Changing borders over time (5.2): what the "Change borders" window writes. A change of hands is a row of `transfers:`
 * on an event note with a date, so the map, Story and What changed cards read it with no hand-written period lines.
 * Pure: names and days only, no Obsidian.
 */
import { ROW_FORMATS } from "./periods";

export const REASON_KINDS = ["conquest", "treaty", "marriage", "inheritance", "secession", "other"] as const;
export type ReasonKind = (typeof REASON_KINDS)[number];

/** One land changing hands, by note name. No `to` means it became independent. */
export interface ChangeRow { land: string; from?: string; to?: string }

/** Why a change cannot be saved yet, or undefined when it can. */
export function checkChange(i: { lands: string[]; to?: string; independent: boolean; day: number | undefined }): string | undefined {
	if (!i.lands.length) return "Choose at least one land.";
	if (!i.independent && !i.to?.trim()) return "Choose who holds them after.";
	if (i.day === undefined || !Number.isFinite(i.day)) return "Couldn't read that date.";
	if (!i.independent && i.lands.some((l) => l.toLowerCase() === i.to?.trim().toLowerCase())) return "A land can't be handed to itself.";
	return undefined;
}

/** The rows for these lands going to `to` (none: independent). A land already held by `to` is left out. */
export function changeRows(lands: { name: string; from?: string }[], to: string | undefined): ChangeRow[] {
	const seen = new Set<string>();
	const out: ChangeRow[] = [];
	for (const l of lands) {
		const k = l.name.toLowerCase();
		if (seen.has(k) || (to && l.from?.toLowerCase() === to.toLowerCase())) continue;
		seen.add(k);
		out.push({ land: l.name, ...(l.from ? { from: l.from } : {}), ...(to ? { to } : {}) });
	}
	return out;
}

/** An event's `transfers:` with these rows in it: a row for a land it already moves is replaced, the others are kept. */
export function mergeTransfers(existing: unknown, rows: ChangeRow[]): unknown {
	const fmt = ROW_FORMATS.transfers;
	const kept = fmt.read(existing).filter((r) => !rows.some((n) => n.land.toLowerCase() === (r.land ?? "").toLowerCase()));
	return fmt.write([...kept, ...rows.map((r) => ({ land: r.land, from: r.from ?? "", to: r.to ?? "" }))]);
}

/** An event's `transfers:` without one land, or undefined when nothing is left (the property is then removed). */
export function dropTransfer(existing: unknown, land: string): unknown {
	const fmt = ROW_FORMATS.transfers;
	const left = fmt.read(existing).filter((r) => (r.land ?? "").toLowerCase() !== land.toLowerCase());
	return left.length ? fmt.write(left) : undefined;
}

/** A name for a new event: "Kent, Sussex to Wessex (conquest)". */
export function changeTitle(rows: ChangeRow[], to: string | undefined, reason: string): string {
	const lands = rows.map((r) => r.land);
	const list = lands.length > 2 ? `${lands[0]} and ${lands.length - 1} more` : lands.join(", ");
	return `${list} ${to ? `to ${to}` : "independent"} (${reason.toLowerCase()})`;
}

/** The properties a change writes on its event note (new or existing): the date, the reason and the moved lands. */
export function eventProps(o: { dateText: string; reason: ReasonKind; rows: ChangeRow[]; existing?: Record<string, unknown>; capital?: string }): Record<string, unknown> {
	const out: Record<string, unknown> = { date: o.dateText, transfers: mergeTransfers(o.existing?.transfers, o.rows) };
	// A new capital for the holder is written as the event's `moves-capital:` property, which beats any name matching.
	if (o.capital?.trim()) out["moves-capital"] = `[[${o.capital.trim()}]]`;
	// The reason names the kind of event; "other" leaves a kind already there alone.
	if (o.reason !== "other") out.kind = o.reason;
	return out;
}

/** "Before: A held Kent, Sussex. B held Essex. After: C holds Kent, Sussex, Essex." */
export function beforeAfter(rows: ChangeRow[], to: string | undefined, none = "no one"): string {
	if (!rows.length) return "";
	const by = new Map<string, string[]>();
	for (const r of rows) by.set(r.from ?? none, [...(by.get(r.from ?? none) ?? []), r.land]);
	const before = [...by].map(([who, lands]) => `${who} held ${lands.join(", ")}.`).join(" ");
	const after = to ? `${to} holds ${rows.map((r) => r.land).join(", ")}.` : `${rows.map((r) => r.land).join(", ")} ${rows.length > 1 ? "are" : "is"} independent.`;
	return `Before: ${before} After: ${after}`;
}

/** One dated change of one land, for the land's change list. */
export interface LandChange { event: string; eventName: string; day: number; from?: string; to?: string }

/** Every change of hands of a land (by key), oldest first. Events with no date are left out: they change nothing on the map. */
export function landChanges(events: { key: string; name: string; day?: number; transfers: { land: string; from?: string; to?: string }[] }[], land: string): LandChange[] {
	const out: LandChange[] = [];
	for (const e of events) {
		if (e.day === undefined) continue;
		for (const t of e.transfers) if (t.land === land) out.push({ event: e.key, eventName: e.name, day: e.day, from: t.from, to: t.to });
	}
	return out.sort((a, b) => a.day - b.day);
}

/**
 * An event's `occupied:` with these lands held by `by` from a date. A finished occupation of one of them is
 * kept; a running one ends here, or is replaced when it began on this same date.
 */
export function mergeOccupied(existing: unknown, lands: string[], by: string, from: string): unknown {
	const fmt = ROW_FORMATS.occupied;
	const taken = new Set(lands.map((l) => l.toLowerCase()));
	const kept = fmt.read(existing).flatMap((r) => (!taken.has(r.land.toLowerCase()) ? [r] : r.from === from ? [] : r.to ? [r] : r.from ? [{ ...r, to: from }] : []));
	return fmt.write([...kept, ...lands.map((land) => ({ land, by, from, to: "" }))]);
}

/**
 * Ends the occupation of these lands on a date: a row that began that day goes, the others get it as their end.
 * Returns undefined when nothing is left (the property is then removed).
 */
export function endOccupied(existing: unknown, lands: string[], on: string): unknown {
	const fmt = ROW_FORMATS.occupied;
	const ended = new Set(lands.map((l) => l.toLowerCase()));
	const rows = fmt.read(existing).flatMap((r) => (!ended.has(r.land.toLowerCase()) ? [r] : r.from === on ? [] : [{ ...r, to: on }]));
	return rows.length ? fmt.write(rows) : undefined;
}

/**
 * Which event a stroke at a day goes into: the one used last while it is still on that day, else the only
 * event there that already changes borders. Undefined means make a new one.
 */
export function changeEventFor(events: { path: string; start?: { start: number }; transfers?: unknown[]; occupied?: unknown[] }[], remembered: string | undefined, day: number): string | undefined {
	const there = events.filter((e) => e.start?.start === day);
	if (remembered && there.some((e) => e.path === remembered)) return remembered;
	const changes = there.filter((e) => e.transfers?.length || e.occupied?.length);
	return changes.length === 1 ? changes[0].path : undefined;
}
