/**
 * Joins the pure change list (`changes.ts`) to the index: reads groups, events and the lands' own parents, computes the changes
 * once per index pass, and puts the heirs in as deduced "successors" ties (role "Became", so they stay apart from a title's next holder).
 * Nothing here is written to a note; the inspector's Keep button does that.
 */
import type { ChronDate, Entity, Ref, TimedRef } from "../types";
import { CHANGE_DEFAULTS, changesOf, successorTies, type Change, type ChangeOpts } from "./changes";
import type { RealmTree } from "./realms";
import { relInverse } from "./relkinds";

export interface PolityIndex {
	all(type?: Entity["type"]): Entity[];
	get(key: string | undefined): Entity | undefined;
	relationsOf: Map<string, TimedRef[]>;
}

/** The latest result, by group key, for the Story card (shortcut: module state; moves onto the index when more views read it). */
export const storyOf = new Map<string, Change[]>();
/** Events by key, for the "What changed" card. */
export const eventChanges = new Map<string, { group: string; change: Change }[]>();

export function deducePolities(idx: PolityIndex, opts: { isHouse: (e: Entity) => boolean; earlyTree: () => RealmTree; settings?: Partial<ChangeOpts> }) {
	storyOf.clear();
	eventChanges.clear();
	const events = idx.all("event").filter((e) => e.start && (e.transfers?.length || e.sides?.length));
	const groups = idx.all("culture").filter((g) => !opts.isHouse(g));
	if (!events.length && !groups.length) return;
	const initial = new Map<string, string>();
	if (events.some((e) => e.transfers?.length)) for (const n of opts.earlyTree().nodes.values()) if (n.under) initial.set(n.key, n.under);
	const result = changesOf(
		groups.map((g) => ({ key: g.key, name: g.name, start: g.start?.start, end: g.end?.end, holders: g.holders?.filter((h) => h.ref.resolved).map((h) => ({ key: h.ref.key, from: h.from?.start, to: h.to?.end })) })),
		events.map((e) => ({
			key: e.key, name: e.name, day: e.start!.start,
			transfers: (e.transfers ?? []).map((t) => ({ land: t.land.key, from: t.from?.key, to: t.to?.key })),
			sides: (e.sides ?? []).map((s) => ({ party: s.party.key, side: s.side, outcome: s.outcome })),
		})),
		{ ...CHANGE_DEFAULTS, ...opts.settings },
		initial,
	);
	for (const [k, list] of result) {
		storyOf.set(k, list);
		for (const c of list) if (c.event) eventChanges.set(c.event, [...(eventChanges.get(c.event) ?? []), { group: k, change: c }]);
	}
	const ref = (e: Entity): Ref => ({ key: e.key, name: e.name, resolved: true, inferred: true });
	const put = (key: string, link: TimedRef) => {
		const list = idx.relationsOf.get(key) ?? [];
		if (!list.some((l) => l.ref.key === link.ref.key && l.kind === link.kind)) list.push(link);
		idx.relationsOf.set(key, list);
	};
	const written = (key: string) => (idx.relationsOf.get(key) ?? []).filter((r) => r.via !== "succession" && r.via !== "deduced");
	for (const t of successorTies(result)) {
		const a = idx.get(t.from);
		if (!a) continue;
		const stamp = t.day === undefined ? undefined : ({ start: t.day, end: t.day, precision: "day", approx: false, calendar: a.calendar, raw: "" } as ChronDate);
		for (const to of t.to) {
			const b = idx.get(to);
			if (!b || written(a.key).some((r) => r.ref.key === b.key) || written(b.key).some((r) => r.ref.key === a.key)) continue;
			const extra = { via: "deduced", why: t.why, maybe: t.certainty === "probably", from: stamp, role: "Became" };
			put(a.key, { ref: ref(b), kind: "successors", ...extra });
			put(b.key, { ref: ref(a), kind: relInverse("successors") ?? "predecessors", ...extra });
		}
	}
}
