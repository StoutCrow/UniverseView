/**
 * Shared importance / layer-of-detail scale (1–5) used across UniverseView views
 * so major events, realms, and people stand out over minor details. Pure and testable.
 */

export type ImportanceLevel = 1 | 2 | 3 | 4 | 5;

export interface ImportanceTier {
	level: ImportanceLevel;
	id: "detail" | "minor" | "standard" | "notable" | "major";
	label: string;
	desc: string;
	words: string[];
}

export const IMPORTANCE_TIERS: ImportanceTier[] = [
	{ level: 1, id: "detail", label: "Detail", desc: "Background colour or minor flavour.", words: ["1", "detail", "trivial", "flavour", "flavor", "background", "tiny"] },
	{ level: 2, id: "minor", label: "Minor", desc: "Local or secondary note.", words: ["2", "minor", "low", "local", "secondary"] },
	{ level: 3, id: "standard", label: "Standard", desc: "Default weight for ordinary notes.", words: ["3", "standard", "normal", "medium", "moderate", "default"] },
	{ level: 4, id: "notable", label: "Notable", desc: "Important enough to stay visible when zoomed out.", words: ["4", "notable", "high", "significant", "important"] },
	{ level: 5, id: "major", label: "Major", desc: "World-defining; shown at every level of detail.", words: ["5", "major", "critical", "key", "epic", "famous", "world"] },
];

/** Presets for filter menus (History reader, Timeline, Map, Continuity). */
export const IMPORTANCE_FILTERS: { id: "all" | "notable" | "major"; label: string; min: ImportanceLevel }[] = [
	{ id: "major", label: "Major only", min: 5 },
	{ id: "notable", label: "Major & notable", min: 4 },
	{ id: "all", label: "Everything", min: 1 },
];

/** Parse a number or word into a clamped importance level (1–5, default 3). */
export function importanceLevel(value: unknown): ImportanceLevel {
	if (typeof value === "number" && Number.isFinite(value)) {
		return Math.max(1, Math.min(5, Math.round(value))) as ImportanceLevel;
	}
	const w = typeof value === "string" ? value.trim().toLowerCase() : "";
	if (!w) return 3;
	const n = Number(w);
	if (Number.isFinite(n)) return Math.max(1, Math.min(5, Math.round(n))) as ImportanceLevel;
	const hit = IMPORTANCE_TIERS.find((t) => t.words.includes(w));
	return hit ? hit.level : 3;
}

/** Human-readable label for a numeric importance level. */
export function importanceLabel(level: number): string {
	const clamped = importanceLevel(level);
	return IMPORTANCE_TIERS[clamped - 1].label;
}

/** Whether an entity meets the active minimum importance threshold. */
export function meetsImportance(entity: { importance: number }, minLevel: number): boolean {
	return (entity.importance ?? 3) >= minLevel;
}

/** Suggested minimum importance to show at a given zoom level (e.g. map or timeline LOD). */
export function minImportanceForZoom(zoom: number, density: "low" | "normal" | "high" = "normal"): ImportanceLevel {
	const shift = density === "low" ? 1 : density === "high" ? -1 : 0;
	let base = 1;
	if (zoom < -2) base = 5;
	else if (zoom < -0.5) base = 4;
	else if (zoom < 1) base = 3;
	else if (zoom < 2.2) base = 2;
	return Math.max(1, Math.min(5, base + shift)) as ImportanceLevel;
}
