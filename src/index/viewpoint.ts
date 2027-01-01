/**
 * Unified "Seen by / What is known" Viewpoint model (6.0 fog-of-war overhaul).
 * Supports Omniscient, Players, Person, Culture, Faith, and Realm viewpoints at an optional story-clock day,
 * honouring `secret:`, `known-from:`, `known-by:`, and `perspectives:`. Pure and testable.
 */
import type { Entity } from "../types";
import { canonOf } from "./canon";
import { knownTo, type KnowledgeIndex, type KnowledgeOptions } from "./knowledge";
import { perspectivesOf, type Perspective } from "./perspectives";
import { asText } from "./text";

export type ViewpointKind = "omniscient" | "players" | "person" | "culture" | "faith" | "realm";

export interface Viewpoint {
	kind: ViewpointKind;
	/** Note key when kind is person / culture / faith / realm. */
	key?: string;
	/** Display name used to match `perspectives:` and `known-by:` text entries. */
	name?: string;
	/** Universal day on the story clock (undefined = everything they ever learn). */
	at?: number;
}

export const OMNISCIENT_VIEWPOINT: Viewpoint = { kind: "omniscient" };

const stripLink = (s: string) => s.replace(/^\s*!?\[\[|\]\]\s*$/g, "").split("|")[0].trim();

function stringList(value: unknown): string[] {
	const raw = Array.isArray(value) ? value : value !== undefined && value !== null ? [value] : [];
	return raw.map((v) => stripLink(asText(v)).toLowerCase()).filter(Boolean);
}

/** True when a note is explicitly flagged `secret: true` (or `secret: yes` / `hidden: true`). */
export function isSecretNote(entity: Pick<Entity, "props">): boolean {
	const v = entity.props?.secret;
	if (v === true) return true;
	const s = asText(v).trim().toLowerCase();
	return s === "true" || s === "yes" || s === "1" || s === "secret";
}

/** Lower-cased names/keys explicitly granted knowledge via `known-by:` (or `seen-by:`). */
export function knownByNames(entity: Pick<Entity, "props">): string[] {
	return [...stringList(entity.props?.["known-by"]), ...stringList(entity.props?.["seen-by"])];
}

function truthyDay(value: unknown): number | undefined {
	if (typeof value === "number" && Number.isFinite(value)) return value;
	return undefined;
}

function matchesViewpointToken(tokens: string[], vp: Viewpoint, groupNames?: Set<string>): boolean {
	if (!tokens.length) return false;
	if (vp.kind === "players" && tokens.some((t) => t === "players" || t === "player" || t === "party" || t === "public")) return true;
	const target = new Set<string>();
	if (vp.name) target.add(vp.name.trim().toLowerCase());
	if (vp.key) {
		target.add(vp.key.toLowerCase());
		const leaf = vp.key.split("/").pop()?.replace(/\.md$/i, "");
		if (leaf) target.add(leaf.toLowerCase());
	}
	if (groupNames) for (const g of groupNames) target.add(g.toLowerCase());
	return tokens.some((t) => target.has(t));
}

function noteRevealedAt(entity: Entity, at: number | undefined): boolean {
	if (at === undefined) return true;
	const from = truthyDay(entity.props?.["known-from-day"]);
	if (from !== undefined && from > at) return false;
	return true;
}

/** True when a note is shared with this viewpoint by name (`known-by:` / `seen-by:`), even if secret. */
export function sharedWith(entity: Pick<Entity, "props">, vp: Viewpoint): boolean {
	return matchesViewpointToken(knownByNames(entity), vp);
}

/**
 * Resolve the active `Perspective` override on a note for a given `Viewpoint`.
 * Returns `undefined` when omniscient or when no matching perspective exists (caller falls back to base text).
 */
export function perspectiveFor(perspectives: Perspective[], vp: Viewpoint): Perspective | undefined {
	if (vp.kind === "omniscient" || !perspectives.length) return undefined;
	const targets: string[] = [];
	if (vp.kind === "players") targets.push("players", "player", "party");
	if (vp.name) targets.push(vp.name.trim().toLowerCase());
	if (vp.key) {
		const leaf = vp.key.split("/").pop()?.replace(/\.md$/i, "");
		if (leaf) targets.push(leaf.toLowerCase());
		targets.push(vp.key.toLowerCase());
	}
	return perspectives.find((p) => {
		const by = p.by.trim().toLowerCase();
		return targets.includes(by);
	});
}

/**
 * Return the set of entity keys known to `vp`, or `null` when `vp` is `omniscient` (no filtering).
 */
export function knownForViewpoint(idx: KnowledgeIndex, vp: Viewpoint, opts: KnowledgeOptions = {}): Set<string> | null {
	if (vp.kind === "omniscient") return null;
	const at = vp.at ?? opts.at;
	const by = (d?: { start: number }) => at === undefined || !d || d.start <= at;
	const out = new Set<string>();

	if (vp.kind === "players") {
		for (const e of idx.all()) {
			if (!by(e.start) || !noteRevealedAt(e, at)) continue;
			const tokens = knownByNames(e);
			const explicitlyShared = matchesViewpointToken(tokens, vp);
			if (explicitlyShared) {
				out.add(e.key);
				continue;
			}
			if (isSecretNote(e)) continue;
			if (canonOf(e.props?.canon)?.id === "draft") continue;
			out.add(e.key);
		}
		return out;
	}

	if (!vp.key) return out;
	const me = idx.get(vp.key);
	const groupNames = new Set<string>();

	if (vp.kind === "person") {
		for (const k of knownTo(idx, vp.key, { ...opts, at })) out.add(k);
		if (me) for (const c of me.cultures) groupNames.add(c.ref.name.toLowerCase());
	} else {
		// Group viewpoints: culture / faith / realm
		if (me) {
			out.add(me.key);
			groupNames.add(me.name.toLowerCase());
			for (const m of idx.members(me.key)) {
				if (at === undefined || !m.link.from || m.link.from.start <= at) out.add(m.key);
			}
		}
		for (const k of idx.knowledgeOf.get(vp.key) ?? []) {
			if (at === undefined || !k.from || k.from.start <= at) out.add(k.ref.key);
		}
		for (const e of idx.all("event")) {
			if (!by(e.start)) continue;
			if (e.cultures.some((c) => c.ref.key === vp.key)) {
				out.add(e.key);
				for (const p of e.places) out.add(p.key);
				for (const p of e.participants) out.add(p.key);
			} else if (opts.famous !== false && e.importance >= 5 && e.start) {
				out.add(e.key);
			}
		}
		for (const e of idx.all()) {
			if (!e.props?.perspectives || !by(e.start)) continue;
			const ps = perspectivesOf(e.props, []);
			if (ps.some((v) => v.stance !== "unaware" && matchesViewpointToken([v.by.toLowerCase()], vp, groupNames))) {
				out.add(e.key);
			}
		}
	}

	// Honour explicit `known-by:` / `seen-by:`, `known-from-day:`, and `secret:` on every note.
	for (const e of idx.all()) {
		if (!noteRevealedAt(e, at)) {
			out.delete(e.key);
			continue;
		}
		const explicit = matchesViewpointToken(knownByNames(e), vp, groupNames);
		if (explicit && by(e.start)) {
			out.add(e.key);
		} else if (isSecretNote(e)) {
			out.delete(e.key);
		}
	}

	return out;
}

/** Check whether one specific note is visible to `vp`. */
export function isKnownToViewpoint(known: Set<string> | null, key: string): boolean {
	return known === null || known.has(key);
}
