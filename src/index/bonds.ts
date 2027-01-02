/**
 * What is tied to the note under the pointer, on a given day. Pure, so it is testable: the view
 * decides what of this is on screen and draws it (`ui/bondlines.ts`).
 */
import type { Entity, Ref, TimedRef } from "../types";
import { spanAt } from "../dates/at";

export type BondKind = "family" | "ally" | "enemy" | "rival" | "liege" | "vassal" | "nation" | "side-a" | "side-b" | "here" | "owner" | "cause" | "effect" | "path";

export interface Bond {
	from: string;
	to: string;
	kind: BondKind;
	/** Which wave it arrives in: vassals by tier, owners in order. */
	step: number;
}

export interface BondSource {
	get(key: string | undefined): Entity | undefined;
	all(type?: Entity["type"]): Entity[];
	relationsOf: Map<string, TimedRef[]>;
	parentsOf(key: string): Ref[];
	children(key: string): string[];
	partners(key: string): TimedRef[];
	siblings(key: string): string[];
}

export interface BondOptions {
	/** The story clock's date; without one every tie counts. */
	day?: number;
	/** Who a realm answers to and who answers to it, from the realm tree. */
	realm?: { under(key: string): string | undefined; below(key: string): string[] };
	/** Under "Seen by", only what that viewpoint knows. */
	known?: (key: string) => boolean;
}

export const MOST_BONDS = 30;

const now = (t: { from?: TimedRef["from"]; to?: TimedRef["to"] }, day?: number) => day === undefined || spanAt(t.from, t.to, day) !== "no";

const KINDS: [RegExp, BondKind][] = [
	[/^all(y|ies)$/, "ally"],
	[/^(enemies|enemy|nemeses)$/, "enemy"],
	[/^rivals?$/, "rival"],
	[/^liege$/, "liege"],
	[/^vassals$/, "vassal"],
	[/^(relatives|siblings|half-siblings|step-siblings)$/, "family"],
];
const kindOf = (kind: string | undefined) => KINDS.find(([re]) => re.test(kind ?? ""))?.[1];

function familyOf(src: BondSource, key: string, day?: number): string[] {
	return [
		...src.parentsOf(key).map((r) => r.key),
		...src.children(key),
		...src.partners(key).filter((p) => now(p, day)).map((p) => p.ref.key),
		...src.siblings(key),
	];
}

/** Everything one step from `key`. */
export function bondsFor(src: BondSource, key: string, opts: BondOptions = {}): Bond[] {
	const e = src.get(key);
	if (!e) return [];
	const { day, realm } = opts;
	const known = opts.known ?? (() => true);
	const out: Bond[] = [];
	const seen = new Set<string>();
	const add = (to: string | undefined, kind: BondKind, from = key, step = 0) => {
		if (!to || to === from || seen.has(`${from}>${to}`) || !known(to) || !known(from)) return;
		seen.add(`${from}>${to}`);
		seen.add(`${to}>${from}`);
		out.push({ from, to, kind, step });
	};

	// Enmities first: they are what is hardest to see, so the limit should not cut them.
	const ties = (src.relationsOf.get(key) ?? []).filter((t) => now(t, day));
	for (const kind of ["enemy", "rival", "ally"] as const) for (const t of ties) if (kindOf(t.kind) === kind) add(t.ref.key, kind);

	if (e.type === "person") {
		for (const k of familyOf(src, key, day)) add(k, "family");
		// Their nation and house, and one line on up to whom that answers to.
		for (const c of e.cultures.filter((c) => now(c, day))) {
			add(c.ref.key, "nation");
			add(realm?.under(c.ref.key), "liege", c.ref.key, 1);
		}
	}
	for (const t of ties) {
		const kind = kindOf(t.kind);
		if (kind) add(t.ref.key, kind);
	}

	if (e.type === "culture" || realm?.below(key).length) {
		add(realm?.under(key), "liege");
		// Vassals, then theirs, a wave at a time.
		let ring = [key];
		for (let step = 0; ring.length && step < 4 && out.length < MOST_BONDS; step++) {
			const next: string[] = [];
			for (const lord of ring) {
				for (const v of realm?.below(lord) ?? []) {
					add(v, "vassal", lord, step);
					next.push(v);
				}
			}
			ring = next;
		}
	}

	// A battle or war: its two sides in two colours.
	if (e.sides?.length) {
		const first = e.sides[0].side;
		for (const s of e.sides) add(s.party.key, s.side === first ? "side-a" : "side-b");
	}
	for (const c of e.causes) add(c.key, "cause");
	for (const c of e.effects) add(c.key, "effect", key, 1);

	if (e.type === "place") {
		for (const p of src.all("person")) {
			const here = p.birthPlace?.key === key || p.deathPlace?.key === key || p.residences.some((r) => r.ref.key === key && now(r, day));
			if (here) add(p.key, "here");
		}
	}

	// Who has held it, one after another.
	const holders = [...(e.holders ?? [])].filter((h) => day === undefined || !h.from || h.from.start <= day).sort((a, b) => (a.from?.start ?? -Infinity) - (b.from?.start ?? -Infinity));
	holders.forEach((h, i) => {
		const from = i ? holders[i - 1].ref.key : key;
		if (known(h.ref.key) && known(from) && h.ref.key !== from) out.push({ from, to: h.ref.key, kind: "owner", step: i });
	});

	return out.slice(0, MOST_BONDS);
}

/** The shortest chain of ties from one note to another, as the keys along it. */
export function chainBetween(src: BondSource, a: string, b: string, opts: BondOptions = {}, furthest = 8): string[] | undefined {
	const known = opts.known ?? (() => true);
	if (a === b || !known(a) || !known(b)) return undefined;
	const came = new Map<string, string>([[a, ""]]);
	let ring = [a];
	for (let depth = 0; ring.length && depth < furthest; depth++) {
		const next: string[] = [];
		for (const k of ring) {
			const near = [...familyOf(src, k, opts.day), ...(src.relationsOf.get(k) ?? []).filter((t) => now(t, opts.day)).map((t) => t.ref.key), ...(src.get(k)?.cultures.filter((c) => now(c, opts.day)).map((c) => c.ref.key) ?? [])];
			for (const n of near) {
				if (came.has(n) || !known(n)) continue;
				came.set(n, k);
				if (n === b) {
					const path = [b];
					while (path[0] !== a) path.unshift(came.get(path[0])!);
					return path;
				}
				next.push(n);
			}
		}
		ring = next;
	}
	return undefined;
}
