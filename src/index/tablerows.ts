import type { Entity, EntityType } from "../types";

/** What the Table can list: the note types, and creatures, which the index reads as a kind of person but which are not people. */
export type TableKind = EntityType | "creature";

/** The notes one Table lists: People leaves the creatures out, Creatures lists only them, every other type is as it is. */
export function tableRows(all: Entity[], kind: TableKind): Entity[] {
	if (kind === "creature") return all.filter((e) => e.type === "person" && e.creature);
	if (kind === "person") return all.filter((e) => !e.creature);
	return all;
}
