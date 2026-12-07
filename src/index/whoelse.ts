/**
 * "Who else knows?": after someone learns of a note, what to offer next. No Obsidian here, so it's testable.
 * Nothing is assumed: every line is a question the user ticks or leaves.
 */
import type { Entity, Ref, Scene, TimedRef } from "../types";
import { boxMeet, boxOf, distToRing, inRing } from "./geometry";

export type AskSection = "linked" | "neighbours" | "routes" | "passing";

export interface Ask {
	section: AskSection;
	/** For `linked`: another note the knower may know too. Otherwise: someone else who may know the note. */
	key: string;
	why: string;
}

export interface AskIndex {
	all(type?: Entity["type"]): Entity[];
	get(key: string): Entity | undefined;
	knowledgeOf: Map<string, TimedRef[]>;
	scenes: Scene[];
}

type P2 = [number, number];
interface Land { key: string; map: string; ring: P2[] }

const YEARISH = 366;

export function whoElse(idx: AskIndex, noteKey: string, knowerKey: string, at?: number): Ask[] {
	const note = idx.get(noteKey);
	const knower = idx.get(knowerKey);
	if (!note || !knower) return [];
	const day = at ?? note.start?.start;
	const live = (r: { from?: { start: number }; to?: { end: number } }) => day === undefined || ((r.from?.start ?? -Infinity) <= day && (r.to?.end ?? Infinity) >= day);
	const knows = (who: string, what: string) => (idx.knowledgeOf.get(who) ?? []).some((k) => k.ref.key === what);
	const out: Ask[] = [];
	const asked = new Set<string>();
	const ask = (section: AskSection, key: string | undefined, why: string) => {
		const e = key ? idx.get(key) : undefined;
		if (!e || e.type === "map" || e.key === noteKey || e.key === knowerKey) return;
		if (section === "linked" ? knows(knowerKey, e.key) : knows(e.key, noteKey)) return;
		// A person born after, or dead before, can't have heard it then.
		if (section !== "linked" && e.type === "person" && day !== undefined && ((e.start?.start ?? -Infinity) > day || (e.end?.end ?? Infinity) < day)) return;
		const id = `${section === "linked" ? "note" : "who"}|${e.key}`;
		if (asked.has(id)) return;
		asked.add(id);
		out.push({ section, key: e.key, why });
	};

	// 1. What the note links to.
	const link = (refs: (Ref | undefined)[], why: string) => refs.forEach((r) => ask("linked", r?.key, why));
	link(note.participants, "took part");
	link(note.places, note.type === "event" ? "where it happened" : "a place of it");
	link(note.cultures.filter(live).map((c) => c.ref), "involved");
	link(note.causes, "led to it");
	link(note.effects, "came of it");
	link(note.relations.filter(live).map((r) => r.ref), "tied to it");
	link([note.locatedIn], "where it lies");

	// The places in question: the note's own, or the note itself when it is a place.
	const here = new Set<string>(note.type === "place" ? [note.key] : note.places.map((p) => p.key));
	const places = idx.all("place");
	const holders = (p: Entity) => p.cultures.filter(live).map((c) => c.ref.key);

	// Land held: a group's own borders, and the areas of the places it holds.
	const lands: Land[] = [];
	const add = (key: string, e: Entity) => {
		for (const t of e.territories) if (live(t) && t.points.length > 2) lands.push({ key, map: t.map, ring: t.points });
	};
	for (const c of idx.all("culture")) add(c.key, c);
	for (const p of places) {
		add(p.key, p);
		for (const h of holders(p)) add(h, p);
	}

	// 2. Neighbours of the knower's land and of where it happened, and the knower's friends.
	const seeds = new Set([knowerKey, ...here]);
	for (const a of lands.filter((l) => seeds.has(l.key))) {
		const box = boxOf(a.ring);
		for (const b of lands) {
			if (seeds.has(b.key) || b.map !== a.map) continue;
			const other = boxOf(b.ring);
			const reach = 0.04 * Math.min(Math.hypot(box.x1 - box.x0, box.y1 - box.y0), Math.hypot(other.x1 - other.x0, other.y1 - other.y0));
			if (!boxMeet(box, other, reach)) continue;
			if (!b.ring.some((p) => distToRing(p, a.ring) <= reach) && !a.ring.some((p) => distToRing(p, b.ring) <= reach)) continue;
			const name = idx.get(a.key)?.name ?? "";
			const nb = idx.get(b.key);
			if (nb?.type === "place") for (const h of holders(nb)) ask("neighbours", h, `holds ${nb.name}, next to ${name}`);
			else ask("neighbours", b.key, `borders ${name}`);
		}
	}
	for (const r of knower.relatedCultures.filter(live)) ask("neighbours", r.ref.key, `${r.kind ?? "tied"} with ${knower.name}`);

	// 3. Routes that run past the place: who is at the other stops.
	// shortcut: places written from the bottom of the image (Charted Roots) are not matched to routes, until that is asked for.
	const spot = (p: Entity, map: string): P2 | undefined => (map === "world" ? p.coords : p.positionFromBottom ? undefined : p.position);
	const routes = [...places, ...idx.all("culture"), ...idx.all("map")].flatMap((owner) => owner.routes.filter(live).map((r) => ({ owner, r })));
	for (const { owner, r } of routes) {
		const xs = r.points.map((p) => p[0]), ys = r.points.map((p) => p[1]);
		const reach = 0.04 * Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
		const passes = (p: Entity) => {
			const at = spot(p, r.map);
			if (at && distToLine(at, r.points) <= reach) return true;
			return p.territories.some((t) => t.map === r.map && r.points.some((q) => inRing(q, t.points)));
		};
		if (![...here].some((k) => { const p = idx.get(k); return p && passes(p); })) continue;
		const road = r.name ?? (owner.type === "map" ? r.kind ?? "a route" : owner.name);
		for (const stop of places) {
			if (here.has(stop.key) || !passes(stop)) continue;
			for (const h of holders(stop)) ask("routes", h, `holds ${stop.name}, along ${road}`);
			for (const who of idx.all("person")) if (who.residences.some((x) => x.ref.key === stop.key && live(x))) ask("routes", who.key, `lived at ${stop.name}, along ${road}`);
		}
	}

	// 4. People there around the time.
	const near = (d?: { start: number }) => day === undefined || !d || Math.abs(d.start - day) <= YEARISH;
	const nameOf = (k: string) => idx.get(k)?.name ?? "";
	for (const who of idx.all("person")) {
		for (const x of who.residences) if (here.has(x.ref.key) && live(x)) ask("passing", who.key, `lived at ${nameOf(x.ref.key)}`);
	}
	for (const ev of idx.all("event")) {
		if (ev.key === noteKey || !near(ev.start)) continue;
		const there = ev.places.find((p) => here.has(p.key));
		if (there) for (const p of ev.participants) ask("passing", p.key, `at ${nameOf(there.key)} for ${ev.name}`);
	}
	for (const s of idx.scenes) {
		if (!near(s.date)) continue;
		const there = s.places.find((p) => here.has(p.key));
		if (there) for (const p of s.cast) ask("passing", p.key, `at ${nameOf(there.key)} in ${s.name}`);
	}
	return out;
}

/** How far a point is from an open line. */
function distToLine(p: P2, line: P2[]): number {
	let best = Infinity;
	for (let i = 1; i < line.length; i++) {
		const [ax, ay] = line[i - 1], [bx, by] = line[i];
		const dx = bx - ax, dy = by - ay;
		const t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy || 1)));
		best = Math.min(best, Math.hypot(p[0] - ax - t * dx, p[1] - ay - t * dy));
	}
	return best;
}
