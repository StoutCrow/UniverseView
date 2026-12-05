/**
 * What happened to each group over time, worked out from what the vault already says (spec 2026-12-04-time-polities-design.md):
 * a group founded, merged into another, split, broke away, ended, conquered, or joined to another under one ruler. Pure: no Obsidian,
 * keys and universal days only. It changes nothing; an inferred change is "probably" or "sure" and only a written one ("written")
 * counts as fact, so nothing here changes who exists on a day.
 */

export type ChangeKind =
	| "founded" | "formed-from" | "absorbed" | "merged-into" | "split-from" | "split-into" | "broke-away"
	| "continues-as" | "conquered-by" | "ended" | "united";
export type Certainty = "written" | "sure" | "probably";

export interface Change {
	day: number | undefined;
	kind: ChangeKind;
	/** Keys of the other groups in it. */
	others: string[];
	/** Key of the event it was read from. */
	event?: string;
	certainty: Certainty;
	/** "worked out from …" */
	why: string;
}

export interface PolityGroup {
	key: string;
	name: string;
	start?: number;
	end?: number;
	holders?: { key: string; from?: number; to?: number }[];
}
export interface PolityEvent {
	key: string;
	name: string;
	day?: number;
	transfers: { land: string; from?: string; to?: string }[];
	sides: { party: string; side: string; outcome?: string }[];
}
export interface ChangeOpts {
	/** Days within which events and starts count as the same moment (default 30). */
	window: number;
	/** Share of lands that must carry over for "continues as" instead of a merge (default 0.8). */
	same: number;
}
export const CHANGE_DEFAULTS: ChangeOpts = { window: 30, same: 0.8 };

const WON = /\b(won|victor|victory|winner|conquer)/i;
const LOST = /\b(lost|defeat|loser|surrender|fell)/i;

interface Move { day: number; from?: string; to?: string; event: string }

/** Every group's changes at once (one pass over the events). */
export function changesOf(groups: PolityGroup[], events: PolityEvent[], opts: ChangeOpts = CHANGE_DEFAULTS, initial: Map<string, string> = new Map()): Map<string, Change[]> {
	const out = new Map<string, Change[]>();
	const by = new Map(groups.map((g) => [g.key, g]));
	const add = (key: string, c: Change) => {
		const list = out.get(key) ?? [];
		if (!list.some((x) => x.kind === c.kind && x.day === c.day && x.others.join() === c.others.join())) list.push(c);
		out.set(key, list);
	};
	const has = (key: string, ...kinds: ChangeKind[]) => (out.get(key) ?? []).some((c) => kinds.includes(c.kind));

	// Each land's moves, in date order.
	const moves = new Map<string, Move[]>();
	for (const ev of events) {
		if (ev.day === undefined) continue;
		for (const t of ev.transfers) moves.set(t.land, [...(moves.get(t.land) ?? []), { day: ev.day, from: t.from, to: t.to, event: ev.key }]);
	}
	for (const list of moves.values()) list.sort((a, b) => a.day - b.day);
	/** Who held a land: just before `day` (strict) or on it. */
	const holderAt = (land: string, day: number, strict: boolean): string | undefined => {
		const list = moves.get(land) ?? [];
		// Before its first move: the land's own parent, unless the first move says it was taken from someone else (map spec 5.1).
		const own = initial.get(land), first = list[0]?.from;
		let cur: string | undefined = own !== undefined && (first === undefined || first === own) ? own : first ?? own;
		for (const m of list) { if (strict ? m.day < day : m.day <= day) cur = m.to; else break; }
		return cur;
	};
	const allLands = [...new Set([...initial.keys(), ...moves.keys()])];
	const landsHeld = (key: string, day: number, strict: boolean) => allLands.filter((l) => holderAt(l, day, strict) === key);

	const sorted = events.filter((e) => e.day !== undefined && e.transfers.length).sort((a, b) => a.day! - b.day!);
	for (const ev of sorted) {
		const d = ev.day!, after = d + opts.window;
		const losers = new Set(ev.transfers.map((t) => t.from).filter((k): k is string => !!k && by.has(k)));
		for (const g of losers) {
			const before = landsHeld(g, d, true);
			if (!before.length || landsHeld(g, after, false).length) continue;
			const heirs = new Set(before.map((l) => holderAt(l, after, false) ?? ""));
			if (heirs.size === 1) {
				const x = [...heirs][0];
				if (!x || !by.has(x) || x === g) continue;
				const xs = by.get(x)!;
				const formed = xs.start !== undefined && Math.abs(xs.start - d) <= opts.window;
				const carried = before.filter((l) => holderAt(l, after, false) === x).length;
				const xLands = landsHeld(x, after, false);
				const sole = [...losers].filter((o) => o !== g && landsHeld(o, after, false).length === 0).length === 0;
				if (formed && sole && by.get(g)!.name !== xs.name && carried / before.length >= opts.same && xLands.length <= before.length * 1.25) {
					add(g, { day: d, kind: "continues-as", others: [x], event: ev.key, certainty: "probably", why: `${ev.name}: ${carried} of ${before.length} lands carried over to a new name` });
				} else {
					add(g, { day: d, kind: "merged-into", others: [x], event: ev.key, certainty: "sure", why: `${ev.name}: all ${before.length} lands moved to one group` });
					const peers = [...losers].filter((o) => o !== g && landsHeld(o, after, false).length === 0 && landsHeld(o, d, true).length);
					if (formed) add(x, { day: d, kind: "formed-from", others: [g, ...peers].filter((v, i, a) => a.indexOf(v) === i), event: ev.key, certainty: "sure", why: `${ev.name}: lands of ${g} and others arrived` });
					else add(x, { day: d, kind: "absorbed", others: [g], event: ev.key, certainty: "sure", why: `${ev.name}: all lands of ${g} arrived` });
				}
			} else {
				const parts = [...heirs].filter((h) => h && by.has(h));
				if (parts.length > 1) add(g, { day: d, kind: "split-into", others: parts, event: ev.key, certainty: "sure", why: `${ev.name}: its lands went to ${parts.length} groups` });
			}
		}
	}
	// A "formed-from" listing several groups: keep the full list on one change.
	for (const [k, list] of out) {
		const f = list.filter((c) => c.kind === "formed-from");
		if (f.length > 1) out.set(k, [...list.filter((c) => c.kind !== "formed-from"), { ...f[0], others: [...new Set(f.flatMap((c) => c.others))] }]);
	}

	// Broke away / split from: a group's first lands all come from one group around its start.
	for (const g of groups) {
		if (g.start === undefined) continue;
		const arrivals = [...moves.entries()].flatMap(([land, list]) => list.filter((m) => m.to === g.key && Math.abs(m.day - g.start!) <= opts.window).map((m) => ({ land, m })));
		const froms = new Set(arrivals.map((a) => a.m.from ?? ""));
		if (arrivals.length && froms.size === 1 && [...froms][0] && by.has([...froms][0]) && !has(g.key, "formed-from", "continues-as") && !(out.get([...froms][0]) ?? []).some((c) => ["merged-into", "continues-as"].includes(c.kind) && c.others.includes(g.key))) {
			const y = [...froms][0], first = arrivals.map((a) => a.m).sort((a, b) => a.day - b.day)[0];
			const yEmpty = landsHeld(y, g.start + opts.window, false).length === 0;
			add(g.key, { day: first.day, kind: yEmpty ? "split-from" : "broke-away", others: [y], event: first.event, certainty: "sure", why: `its first lands came from ${y} at once` });
		}
	}

	// Ended (written, else the last land left) and conquered by the winners of a war it lost.
	for (const g of groups) {
		const list = out.get(g.key) ?? [];
		const gone = list.some((c) => ["merged-into", "split-into", "continues-as"].includes(c.kind));
		let endDay = g.end, cert: Certainty = "written", why = "its end date";
		if (endDay === undefined && !gone) {
			const mine = [...moves.values()].flat().filter((m) => m.from === g.key).sort((a, b) => b.day - a.day)[0];
			if (mine && landsHeld(g.key, mine.day, false).length === 0 && [...moves.keys()].some((l) => holderAt(l, mine.day, true) === g.key)) { endDay = mine.day; cert = "probably"; why = "the day its last land left it"; }
		}
		if (endDay === undefined || gone) continue;
		add(g.key, { day: endDay, kind: "ended", others: [], certainty: cert, why });
		for (const ev of events) {
			if (ev.day === undefined || Math.abs(ev.day - endDay) > opts.window) continue;
			const me = ev.sides.find((s) => s.party === g.key);
			if (!me || !LOST.test(me.outcome ?? "")) continue;
			const winners = ev.sides.filter((s) => s.party !== g.key && s.side !== me.side && WON.test(s.outcome ?? "")).map((s) => s.party);
			if (winners.length) add(g.key, { day: endDay, kind: "conquered-by", others: winners, event: ev.key, certainty: "probably", why: `${ev.name}: it lost, and it ended within ${opts.window} days` });
		}
	}

	for (const [k, list] of out) { const cont = list.find((c) => c.kind === "continues-as"); if (cont) for (const x of cont.others) add(x, { day: cont.day, kind: "founded", others: [k], event: cont.event, certainty: "probably", why: `it continues ${k} under a new name` }); }
	// Founded: starts, and nothing says where from.
	for (const g of groups) if (g.start !== undefined && !has(g.key, "formed-from", "broke-away", "split-from", "founded")) add(g.key, { day: g.start, kind: "founded", others: [], certainty: "written", why: "its start date" });

	// United under one ruler: the same holder from the same day, and no land moved between the two.
	for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
		const a = groups[i], b = groups[j];
		for (const ha of a.holders ?? []) {
			const hb = (b.holders ?? []).find((h) => h.key === ha.key && h.from !== undefined && h.from === ha.from);
			if (!hb || ha.from === undefined || has(a.key, "merged-into", "absorbed") || has(b.key, "merged-into", "absorbed")) continue;
			add(a.key, { day: ha.from, kind: "united", others: [b.key], certainty: "sure", why: `the same holder, ${ha.key}, from the same day` });
			add(b.key, { day: ha.from, kind: "united", others: [a.key], certainty: "sure", why: `the same holder, ${ha.key}, from the same day` });
		}
	}
	for (const list of out.values()) list.sort((x, y) => (x.day ?? Infinity) - (y.day ?? Infinity));
	return out;
}

/** The heir ties worked out from changes (a state's heir, not a ruler's): [from, to, day, certainty]. */
export function successorTies(changes: Map<string, Change[]>): { from: string; to: string[]; day?: number; certainty: Certainty; why: string }[] {
	const out: { from: string; to: string[]; day?: number; certainty: Certainty; why: string }[] = [];
	for (const [k, list] of changes) for (const c of list) if (["merged-into", "split-into", "conquered-by", "continues-as"].includes(c.kind)) out.push({ from: k, to: c.others, day: c.day, certainty: c.certainty, why: c.why });
	return out;
}

/** One sentence per change, shared by the Story card, Legends and hover cards. `name` turns a key into a name. */
export function changeSentence(c: Change, name: (key: string) => string): string {
	const list = c.others.map(name);
	const who = list.length > 2 ? `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}` : list.join(" and ");
	const text: Record<ChangeKind, string> = {
		founded: "Founded", "formed-from": `Formed from ${who}`, absorbed: `Took in ${who}`, "merged-into": `Merged into ${who}`,
		"split-from": `Split from ${who}`, "split-into": `Split into ${who}`, "broke-away": `Broke away from ${who}`,
		"continues-as": `Continues as ${who}`, "conquered-by": `Conquered by ${who}`, ended: "Ended", united: `United under one ruler with ${who}`,
	};
	return c.certainty === "probably" ? `Probably: ${text[c.kind][0].toLowerCase()}${text[c.kind].slice(1)}` : text[c.kind];
}
