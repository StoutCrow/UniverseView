import type { Entity, HolderSpan } from "../types";
import { asNames } from "./lineage";
import { HOLDER_KINDS } from "./realms";

/**
 * Holders written from the person's side: a membership with a ruler's role and its dates, as the help shows it,
 * `realm: "[[Kingdom of England]] (king, 1509 – 1547)"`. Each one joins the title's `holders` as an inferred row
 * (cleared by `clearInferred` before each rebuild), so the realm tree, the leadership chain, reigns and deduced
 * succession read the same whichever note says it. Pure, so it is testable.
 *
 * What the title says wins: a person already in its own rows for an overlapping (or undated) time is not added again,
 * and a title that names its holder another way (`holder:`, `owner:`, `ruler:`…) gets no rows, which would hide that.
 * Houses are not titles: a head of the house is not given its `holders`.
 */
export function foldPersonHolders(people: Iterable<Entity>, get: (key: string) => Entity | undefined) {
	const touched = new Set<Entity>();
	for (const p of people) {
		if (p.type !== "person") continue;
		for (const c of p.cultures) {
			if (c.ref.inferred || !HOLDS.test((c.role ?? "").trim())) continue;
			const t = get(c.ref.key);
			if (!t || t.key === p.key || (t.type !== "culture" && t.type !== "place") || HOUSE.test(`${t.category ?? ""} ${t.tags.join(" ")}`) || namesHolder(t)) continue;
			const row: HolderSpan = { ref: { key: p.key, name: p.name, resolved: true, inferred: true }, from: c.from, to: c.to };
			if ((t.holders ?? []).some((h) => h.ref.key === p.key && overlaps(h, row))) continue;
			(t.holders ??= []).push(row);
			touched.add(t);
		}
	}
	for (const t of touched) t.holders!.sort((a, b) => (a.from?.start ?? -Infinity) - (b.from?.start ?? -Infinity));
}

/**
 * The whole role says they hold the group itself ("king", "the Queen", "ruler"). A rank inside it does not: a duke or a lord
 * of a kingdom, a Lord Chancellor or an admiral serve in it.
 */
const HOLDS = /^(the\s+)?(ruler|monarch|sovereign|leader|head|holder|owner|king|queen|emperor|empress|president)$/i;
/** As the houses chart tells a family by its kind or tags (render/houses.ts). */
const HOUSE = /\b(house|family|dynasty|clan|lineage|line|kin|kindred|tribe|bloodline)\b/i;

/** Whether the title names its holder in a way `holders` would hide (realms.ts reads these when it has no rows). */
function namesHolder(t: Entity): boolean {
	if (t.holders?.length && t.holders.some((h) => !h.ref.inferred)) return false;
	return ["holder", "owner"].some((k) => asNames(t.props[k]).length > 0) || t.relations.some((r) => HOLDER_KINDS.includes(r.kind ?? ""));
}

function overlaps(a: HolderSpan, b: HolderSpan): boolean {
	return (a.from?.start ?? -Infinity) <= (b.to?.end ?? Infinity) && (b.from?.start ?? -Infinity) <= (a.to?.end ?? Infinity);
}
