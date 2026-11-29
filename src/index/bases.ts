import type { Entity, EntityType } from "../types";

/** Properties that say what a note is, or that a table has no use for. */
const SKIP = /^(type|cr_type|tags?|aliases|alias|cssclasses?|banner|image|icon)$/i;

const text = (v: string) => JSON.stringify(v);

type Lookup = { get(key: string): Entity | undefined };

/** The map most of a base's places (and the places of its events) are on; undefined when none is on an image map. */
export function baseMap(rows: string[], idx: Lookup): string | undefined {
	const counts = new Map<string, number>();
	const count = (e: Entity | undefined) => {
		if (e?.map) counts.set(e.map.key, (counts.get(e.map.key) ?? 0) + 1);
	};
	for (const k of rows) {
		const e = idx.get(k);
		if (e?.type === "place") count(e);
		else for (const p of e?.places ?? []) count(idx.get(p.key));
	}
	let best: string | undefined;
	let n = 0;
	for (const [k, c] of counts) if (c > n) [best, n] = [k, c];
	return best;
}

/** Whose family tree a base draws: the person named (if there is one), else the first person among its rows. */
export function baseRoot(name: string, rows: string[], idx: Lookup & { findByName(name: string): Entity | undefined }): string | undefined {
	const named = name.trim() ? idx.findByName(name.trim().replace(/^\[\[|\]\]$/g, "")) : undefined;
	if (named?.type === "person") return named.key;
	return rows.find((k) => idx.get(k)?.type === "person");
}

/**
 * An Obsidian Bases file (.base) listing every note of one type, with the properties those notes most often have as
 * columns. How a note is marked as that type (a `type` property, or a tag) is read from the notes themselves, so the
 * filter finds the same notes UniverseView does. `tagType` says which type a tag stands for. Null when nothing marks them.
 */
export function baseFor(name: string, type: EntityType, entities: Iterable<Entity>, tagType: (tag: string) => EntityType | null): string | null {
	const mine = [...entities].filter((e) => e.type === type);
	const filters = new Set<string>();
	const keys = new Map<string, number>();
	for (const e of mine) {
		for (const key of ["type", "cr_type"]) {
			const v = e.props[key];
			if (typeof v === "string" && v.trim()) filters.add(`${key} == ${text(v.trim())}`);
		}
		for (const t of e.tags) if (tagType(t) === type) filters.add(`file.hasTag(${text(t.replace(/^#/, ""))})`);
		for (const k of Object.keys(e.props)) if (!SKIP.test(k) && /^[\w-]+$/.test(k)) keys.set(k, (keys.get(k) ?? 0) + 1);
	}
	if (!filters.size) return null;
	const columns = [...keys].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k]) => `note.${k}`);
	return [
		"filters:",
		"  or:",
		...[...filters].sort().map((f) => `    - ${text(f)}`),
		"views:",
		"  - type: table",
		`    name: ${text(name)}`,
		"    order:",
		...["file.name", ...columns].map((c) => `      - ${c}`),
		"",
	].join("\n");
}
