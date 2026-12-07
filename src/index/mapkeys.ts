/** The map's shortcut keys and the writer's own choices for them. Pure: no Obsidian. */
export const MAP_KEYS = [
	{ id: "select", label: "Select", key: "v" },
	{ id: "paint", label: "Paint", key: "p" },
	{ id: "shape", label: "Shape", key: "r" },
	{ id: "draw", label: "Draw", key: "d" },
	{ id: "pins", label: "Pins", key: "n" },
	{ id: "travel", label: "Travel", key: "t" },
	{ id: "prev", label: "Previous change", key: "," },
	{ id: "next", label: "Next change", key: "." },
	{ id: "before", label: "Earlier outlines (hold)", key: "o" },
] as const;

export type MapKeyId = (typeof MAP_KEYS)[number]["id"];

/** Taken by Paint's own tools and the brush size: they win inside Paint. */
const PAINT_KEYS = ["b", "f", "l", "e", "i", "[", "]"];

export function keyFor(own: Record<string, string> | undefined, id: MapKeyId): string {
	return own?.[id] || MAP_KEYS.find((k) => k.id === id)!.key;
}

/** Why this key can't be used for this action; undefined when it can. */
export function keyProblem(own: Record<string, string> | undefined, id: MapKeyId, key: string): string | undefined {
	const k = key.toLowerCase();
	if (k.length !== 1 || !k.trim()) return "One letter, number or sign.";
	if (PAINT_KEYS.includes(k)) return `Paint already uses ${k.toUpperCase()}.`;
	const other = MAP_KEYS.find((x) => x.id !== id && keyFor(own, x.id) === k);
	return other ? `${other.label} already uses ${k.toUpperCase()}.` : undefined;
}
