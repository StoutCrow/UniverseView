/**
 * Connections grouped by what they connect to. One helper for the inspector, the Library and any list that mixes
 * kinds, so a nation or a group is never listed under People. Pure: it only asks for each linked note's type.
 */

export type ConnectionKind = "people" | "groups" | "places" | "events" | "other";

/** The order the groups are shown in. */
export const CONNECTION_KINDS: ConnectionKind[] = ["people", "groups", "places", "events", "other"];

/** One icon per group, the same everywhere. */
export const CONNECTION_ICONS: Record<ConnectionKind, string> = { people: "users", groups: "flag", places: "map-pin", events: "calendar-clock", other: "link" };

/** Which group a note's type belongs to. A note that does not exist yet, or any other type, is "other". */
export function connectionKind(type: string | undefined): ConnectionKind {
	return type === "person" ? "people" : type === "culture" ? "groups" : type === "place" ? "places" : type === "event" ? "events" : "other";
}

/**
 * A group's heading. `realms` is the setting pack's word for ruled countries (settingWords(...).realms), so "Groups
 * and nations" in a modern world and "Groups and realms" in a medieval one.
 */
export function connectionHeading(kind: ConnectionKind, country: string): string {
	return kind === "people" ? "People" : kind === "groups" ? `Groups and ${country.toLowerCase()}` : kind === "places" ? "Places" : kind === "events" ? "Events" : "Other notes";
}

/** Items split by what they connect to, in the fixed order, keeping each group's own order. Empty groups are left out. */
export function groupConnections<T extends { key: string }>(items: T[], typeOf: (key: string) => string | undefined): { kind: ConnectionKind; items: T[] }[] {
	const by = new Map<ConnectionKind, T[]>();
	for (const it of items) {
		const k = connectionKind(typeOf(it.key));
		by.set(k, [...(by.get(k) ?? []), it]);
	}
	return CONNECTION_KINDS.filter((k) => by.has(k)).map((kind) => ({ kind, items: by.get(kind)! }));
}
