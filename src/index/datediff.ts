/**
 * What changed between two dates: events that happened, notes that took a new name, and groups that merged, split
 * or broke away. Read from what the notes already say. Pure, so it is testable.
 */
import type { Entity } from "../types";
import { renamings } from "./renames";
import { storyOf } from "./polities";

export interface DiffLine {
	day: number;
	kind: "event" | "name" | "change";
	text: string;
	key: string;
	importance: number;
}

const PHRASE: Partial<Record<string, string>> = { founded: "founded", ended: "ends", "formed-from": "formed from", absorbed: "absorbs", "merged-into": "merges into", "split-from": "splits from", "split-into": "splits into", "broke-away": "breaks away from", "continues-as": "continues as", united: "unites with", "conquered-by": "conquered by" };

/** Everything from `a` to `b` (universal days, either order), oldest first, the most important kept when there are many. */
export function diffBetween(all: Entity[], a: number, b: number, nameOf: (key: string) => string, max = 80): DiffLine[] {
	const [from, to] = a <= b ? [a, b] : [b, a];
	const out: DiffLine[] = [];
	for (const e of all) {
		if (e.type === "event" && e.start && e.start.start >= from && e.start.start <= to) out.push({ day: e.start.start, kind: "event", text: e.name, key: e.key, importance: e.importance ?? 3 });
		for (const r of renamings(e)) if (r.day >= from && r.day <= to) out.push({ day: r.day, kind: "name", text: r.before ? `${r.before} becomes ${r.name}` : `${e.name} is named ${r.name}`, key: e.key, importance: 2 });
		for (const c of storyOf.get(e.key) ?? []) {
			const verb = PHRASE[c.kind];
			if (!verb || c.day === undefined || c.day < from || c.day > to) continue;
			const others = c.others.map(nameOf).join(", ");
			out.push({ day: c.day, kind: "change", text: `${e.name} ${verb}${others ? ` ${others}` : ""}`, key: c.event ?? e.key, importance: 4 });
		}
	}
	const kept = out.length > max ? [...out].sort((x, y) => y.importance - x.importance || x.day - y.day).slice(0, max) : out;
	return kept.sort((x, y) => x.day - y.day);
}