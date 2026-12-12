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

/** One land tool: the same name, icon, tip and key wherever it shows (the Shape panel, the inspector, menus). */
export interface LandTool { label: string; icon: string; hint: string; key?: string }

/**
 * The Shape tools, in one place. Keys work while Shape is the mode and match Paint's where the tool is alike
 * (B brush, F fill, L lasso, E erase); none is a mode's letter except R, Shape's own.
 */
export const SHAPE_TOOLS = {
	tools: { label: "Shape tools", icon: "pencil-ruler", hint: "Every tool that changes this area's outline, in the Shape panel" },
	reshape: { label: "Reshape", icon: "pencil", hint: "Drag its corners; shared corners move both borders", key: "r" },
	simplify: { label: "Simplify", icon: "spline", hint: "Fewer corners where they make little difference", key: "s" },
	split: { label: "Split", icon: "scissors", hint: "Cut a land off along a line", key: "x" },
	cut: { label: "Cut into lands", icon: "layout-grid", hint: "Several lines, then name each piece", key: "k" },
	grow: { label: "Grow", icon: "expand", hint: "Out to its neighbours, filling the gaps between", key: "g" },
	expand: { label: "Expand", icon: "lasso", hint: "Circle new ground into it", key: "l" },
	brush: { label: "Brush", icon: "brush", hint: "Add ground, push a neighbour back, or rub it out", key: "b" },
	erase: { label: "Erase", icon: "eraser", hint: "Brush or lasso land out of it", key: "e" },
	newArea: { label: "New area", icon: "square-plus", hint: "Another, separate area for it: an island or exclave", key: "a" },
	fill: { label: "Fill", icon: "paint-bucket", hint: "Up to the picture's coasts, rivers and borders", key: "f" },
	occupied: { label: "Occupied", icon: "flag", hint: "Paint ground this land holds for a while, with dates" },
	newLand: { label: "New land", icon: "plus-square", hint: "A land inside it: name it, then draw it" },
	takeIn: { label: "Take in a neighbour", icon: "git-merge", hint: "Click an area touching this one: it joins" },
	move: { label: "Move area", icon: "move", hint: "Drag the whole outline", key: "m" },
	smooth: { label: "Smooth", icon: "wand-sparkles", hint: "Round the corners no neighbour shares" },
	borders: { label: "New borders", icon: "history", hint: "Different borders from a date, or between two dates (the old ones stay in the history)" },
	end: { label: "End", icon: "calendar-x", hint: "From a date on, this land stops existing here (kept in the history)" },
	dates: { label: "Dates", icon: "calendar-range", hint: "When this area applies: from, to, or always" },
	remove: { label: "Delete", icon: "trash-2", hint: "Off the map for good, with its history (Undo puts it back); End or New borders keep it" },
	box: { label: "Erase in a box", icon: "box-select", hint: "Lines, notes, areas" },
	check: { label: "Check borders", icon: "shield-check", hint: "Overlaps, gaps, stray pieces", key: "c" },
} as const satisfies Record<string, LandTool>;

export type ShapeToolId = keyof typeof SHAPE_TOOLS;
/** The Shape tools that have a key, in the panel's order. */
export const SHAPE_KEYED = (Object.keys(SHAPE_TOOLS) as ShapeToolId[]).filter((id) => (SHAPE_TOOLS[id] as LandTool).key);

/** A tool's tip: its name, its key (the writer's own, when given) and what it does. */
export function toolTip(t: LandTool, key = t.key): string {
	return `${t.label}${key ? ` (${key.toUpperCase()})` : ""}: ${t.hint}`;
}

/** A Shape tool's key: the writer's own choice (saved as `shape:<tool>` beside the mode keys), else its own. */
export function shapeKey(own: Record<string, string> | undefined, id: ShapeToolId): string | undefined {
	return own?.[`shape:${id}`] || (SHAPE_TOOLS[id] as LandTool).key;
}

/** The Shape tool with this label (the panel's tiles carry labels), for its key now. */
export function shapeKeyOfLabel(own: Record<string, string> | undefined, label: string): string | undefined {
	const id = (Object.keys(SHAPE_TOOLS) as ShapeToolId[]).find((x) => SHAPE_TOOLS[x].label === label);
	return id ? shapeKey(own, id) : undefined;
}

/** Keys Shape's tools take now, but for Shape's own letter (pressing it in Shape runs Reshape). */
function shapeKeysNow(own: Record<string, string> | undefined): string[] {
	const letter = keyFor(own, "shape");
	return SHAPE_KEYED.map((id) => shapeKey(own, id) ?? "").filter((k) => k && k !== letter);
}

/** Why this key can't be used for this Shape tool; undefined when it can. */
export function shapeKeyProblem(own: Record<string, string> | undefined, id: ShapeToolId, key: string): string | undefined {
	const k = key.toLowerCase();
	if (k.length !== 1 || !k.trim()) return "One letter, number or sign.";
	const mode = MAP_KEYS.find((x) => keyFor(own, x.id) === k && x.id !== "shape");
	if (mode) return `${mode.label} already uses ${k.toUpperCase()}.`;
	const other = SHAPE_KEYED.find((x) => x !== id && shapeKey(own, x) === k);
	return other ? `${SHAPE_TOOLS[other].label} already uses ${k.toUpperCase()}.` : undefined;
}

export function keyFor(own: Record<string, string> | undefined, id: MapKeyId): string {
	return own?.[id] || MAP_KEYS.find((k) => k.id === id)!.key;
}

/** Why this key can't be used for this action; undefined when it can. */
export function keyProblem(own: Record<string, string> | undefined, id: MapKeyId, key: string): string | undefined {
	const k = key.toLowerCase();
	if (k.length !== 1 || !k.trim()) return "One letter, number or sign.";
	if (PAINT_KEYS.includes(k)) return `Paint already uses ${k.toUpperCase()}.`;
	if (id !== "shape" && shapeKeysNow(own).includes(k)) return `Shape already uses ${k.toUpperCase()}.`;
	const other = MAP_KEYS.find((x) => x.id !== id && keyFor(own, x.id) === k);
	return other ? `${other.label} already uses ${k.toUpperCase()}.` : undefined;
}