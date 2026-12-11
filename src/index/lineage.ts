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
		// A parent that had ended before the child began, or one the child says it inherits from: carried on, not split off.
		const says = asNames(e.props.inherits).length > 0;
		for (const p of e.parentCultures) {
			const parent = p.resolved ? findByName(p.name) : undefined;
			if (says || (parent?.end && !parent.end.openEnded && e.start && parent.end.end <= e.start.start)) add(parent, e, says);
		}
	}
	return [...seen.values()].sort((a, b) => (a.day ?? -Infinity) - (b.day ?? -Infinity));
}

/** Whether a succession has happened by the day (undated ones always have; no day means the latest state). */
export function tookOver(s: Succession, at: number | undefined): boolean {
	return at === undefined || s.day === undefined || s.day <= at;
}
