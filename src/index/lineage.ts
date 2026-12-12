/**
 * Succession (5.3): a society, house or place that carries on from another one that ended (Wessex to England), as
 * against an offshoot that splits from a parent that goes on (England to its colonies). A succession is written as
 * `predecessors:` / `successors:` on either note, or worked out when a `parent-cultures:` parent had ended by the
 * time the child began. Two predecessors make a merger: the successor takes over from both. Pure: names and days.
 */
import type { Entity } from "../types";
/** Names written as links or text, from one value or a list ([[A]], [[A|a]], A). */
export function asNames(v: unknown): string[] {
	return ([] as unknown[]).concat(v ?? []).filter((x): x is string => typeof x === "string" && !!x.trim()).map((x) => x.replace(/^\[\[|\]\]$/g, "").split("|")[0].trim());
}

export interface Succession {
	/** The one that ended. */
	from: string;
	/** The one that carries on. */
	to: string;
	/** The day it took over: the successor's start, else the predecessor's end. Undefined when neither is dated. */
	day: number | undefined;
	/** Written outright, rather than worked out from dates. */
	written: boolean;
	/** The successor's `inherits:` words (lands, vassals); undefined when it says none, which means everything. */
	inherits?: string[];
}

/** Whether a succession passes this option on (an `inherits:` list names what; none means all). */
export function passes(s: Succession, option: string): boolean {
	return !s.inherits || s.inherits.includes(option);
}

export type Descent = "continues" | "splits-off";

/** A `descent:` value as one of the two kinds ("continues", "splits off", "successor", "offshoot"…); undefined when unset. */
export function descentKind(v: unknown): Descent | undefined {
	const s = typeof v === "string" ? v.trim().toLowerCase().replace(/[\s_]+/g, "-") : "";
	if (["continues", "continue", "successor", "succession", "carries-on"].includes(s)) return "continues";
	if (["splits-off", "split-off", "splits", "offshoot", "branch"].includes(s)) return "splits-off";
	return undefined;
}

/** The guess for a note with no `descent:`: it carries on from a parent that had ended by the time it began, or one it says it inherits from. */
function guessContinues(e: Entity, parent: Entity | undefined): boolean {
	if (!parent) return false;
	if (asNames(e.props.inherits).length > 0) return true;
	return !!(parent.end && !parent.end.openEnded && e.start && parent.end.end <= e.start.start);
}

/**
 * How a society descends from its parents: written in `descent:`, or guessed from the dates (`guessed`, which the
 * inspector and the Library show with a one-click confirm). Undefined when it has no parents.
 */
export function descentOf(e: Entity, findByName: (name: string) => Entity | undefined): { kind: Descent; guessed: boolean } | undefined {
	if (!e.parentCultures.length) return undefined;
	const said = descentKind(e.props.descent);
	if (said) return { kind: said, guessed: false };
	const parents = e.parentCultures.map((p) => (p.resolved ? findByName(p.name) : undefined));
	return { kind: parents.some((p) => guessContinues(e, p)) ? "continues" : "splits-off", guessed: true };
}

const PREDECESSOR_KEYS = ["predecessors", "predecessor", "preceded-by"];
const SUCCESSOR_KEYS = ["successors", "successor", "succeeded-by", "succeeded"];

/** Every succession among these notes, earliest first. */
export function successions(all: Entity[], findByName: (name: string) => Entity | undefined): Succession[] {
	const seen = new Map<string, Succession>();
	const add = (from: Entity | undefined, to: Entity | undefined, written: boolean) => {
		const inherits = to ? asNames(to.props.inherits).map((w) => w.toLowerCase()) : [];
		if (!from || !to || from.key === to.key || from.type === "person" || to.type === "person") return;
		const id = `${from.key}>${to.key}`;
		const day = to.start?.start ?? from.end?.end;
		const prev = seen.get(id);
		if (!prev || (written && !prev.written)) seen.set(id, { from: from.key, to: to.key, day, written, ...(inherits.length ? { inherits } : {}) });
	};
	for (const e of all) {
		if (e.type === "person") continue;
		for (const k of PREDECESSOR_KEYS) for (const n of asNames(e.props[k])) add(findByName(n), e, true);
		for (const k of SUCCESSOR_KEYS) for (const n of asNames(e.props[k])) add(e, findByName(n), true);
		// `descent:` says outright how it comes from its parents; with none, UniverseView guesses (descentOf).
		const kind = descentKind(e.props.descent);
		if (kind === "splits-off") continue;
		for (const p of e.parentCultures) {
			const parent = p.resolved ? findByName(p.name) : undefined;
			if (kind === "continues") add(parent, e, true);
			else if (guessContinues(e, parent)) add(parent, e, asNames(e.props.inherits).length > 0);
		}
	}
	return [...seen.values()].sort((a, b) => (a.day ?? -Infinity) - (b.day ?? -Infinity));
}

/** Whether a succession has happened by the day (undated ones always have; no day means the latest state). */
export function tookOver(s: Succession, at: number | undefined): boolean {
	return at === undefined || s.day === undefined || s.day <= at;
}

/** One link from a house (or society) to the one it comes from. */
export interface HouseTie {
	/** The house it comes from. */
	key: string;
	/** True: the old one ended and this carries on ("continues as"). False: a cadet branch of a house that goes on. */
	continues: boolean;
}

/**
 * The houses a house comes from, each as a continuation or a cadet branch: every `parent-cultures:` link, plus
 * any succession written the other way (`predecessors:`, `successors:`, `inherits:`) with no parent link. Two
 * predecessors (a merger) give two continuation ties.
 */
export function houseTies(e: { key: string; parentCultures: { key: string }[] }, list: Succession[]): HouseTie[] {
	const cont = new Set(list.filter((s) => s.to === e.key).map((s) => s.from));
	const out: HouseTie[] = e.parentCultures.map((p) => ({ key: p.key, continues: cont.has(p.key) }));
	for (const k of cont) if (!out.some((t) => t.key === k)) out.push({ key: k, continues: true });
	return out;
}

/** Whether `to` continues `from` (as against branching off it). */
export function continues(list: Succession[], from: string, to: string): boolean {
	return list.some((s) => s.from === from && s.to === to);
}