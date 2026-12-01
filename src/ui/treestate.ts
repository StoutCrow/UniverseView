import type { EntityType } from "../types";

/** What the Library and the Files panel show the same way: open folders, search, filters and the picked row. */
export interface SharedTree {
	expanded: string[];
	search: string;
	typeFilter?: EntityType;
	kindFilter?: string;
	selected?: string;
	isFolder?: boolean;
	/** A saved layout has already filled this in, so later ones don't overwrite it. */
	seeded: boolean;
}

export const SHARED_KEYS = ["expanded", "search", "typeFilter", "kindFilter", "selected", "isFolder"] as const;
type SharedKey = (typeof SHARED_KEYS)[number];

/** Workspace event: the shared tree state changed in one view, so the others redraw. */
export const TREE_SHARED_CHANGED = "universeview:tree-shared";

const byOwner = new WeakMap<object, SharedTree>();

/** The one state per plugin instance (a vault session), kept in memory. */
export function treeStateOf(owner: object): SharedTree {
	let s = byOwner.get(owner);
	if (!s) byOwner.set(owner, (s = { expanded: [], search: "", seeded: false }));
	return s;
}

/** The first saved layout to load fills the shared state; the rest keep what is already there. */
export function seedShared(shared: SharedTree, saved: Partial<Record<SharedKey, unknown>> | undefined) {
	if (shared.seeded || !saved) return;
	fillShared(shared, saved);
}

/** Copies the shared keys a (possibly partial) state has, wherever it came from. */
export function fillShared(shared: SharedTree, saved: Partial<Record<SharedKey, unknown>>) {
	shared.seeded = true;
	if (Array.isArray(saved.expanded)) shared.expanded = saved.expanded.filter((p): p is string => typeof p === "string");
	if (typeof saved.search === "string") shared.search = saved.search;
	if (typeof saved.typeFilter === "string") shared.typeFilter = saved.typeFilter as EntityType;
	if (typeof saved.kindFilter === "string") shared.kindFilter = saved.kindFilter;
	if (typeof saved.selected === "string") shared.selected = saved.selected;
	if (typeof saved.isFolder === "boolean") shared.isFolder = saved.isFolder;
}

/** A copy of a view's own state without the shared parts (those are linked, not copied). */
export function ownPart<T extends object>(state: T): Partial<T> {
	const out: Record<string, unknown> = {};
	for (const [k, v] of Object.entries(state)) if (!(SHARED_KEYS as readonly string[]).includes(k)) out[k] = v;
	return out as Partial<T>;
}

/** The view's own settings plus the shared keys as properties that read and write the shared object. */
export function linkTreeState<T extends object>(own: T, shared: SharedTree): T {
	const out = ownPart(own) as Record<string, unknown>;
	for (const k of SHARED_KEYS) {
		Object.defineProperty(out, k, {
			get: () => shared[k],
			set: (v: never) => {
				(shared as unknown as Record<string, unknown>)[k] = v;
			},
			enumerable: true,
			configurable: true,
		});
	}
	return out as T;
}

/** Changes whenever something shared changes; compare two to know if a view must redraw. */
export function sharedKey(s: SharedTree): string {
	return JSON.stringify([s.expanded, s.search, s.typeFilter ?? "", s.kindFilter ?? "", s.selected ?? "", !!s.isFolder]);
}
