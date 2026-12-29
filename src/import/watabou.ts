/**
 * Pure Watabou Medieval Fantasy City Generator (MFCG) GeoJSON importer.
 * Zero external or Obsidian dependencies so it stays 100% unit-testable.
 */
import type { ImportedNoteDraft } from "./azgaar";

export type { ImportedNoteDraft } from "./azgaar";

export type GeoJsonPosition = number[];

export interface GeoJsonPoint {
	type: "Point";
	coordinates: GeoJsonPosition;
}

export interface GeoJsonMultiPoint {
	type: "MultiPoint";
	coordinates: GeoJsonPosition[];
}

export interface GeoJsonLineString {
	type: "LineString";
	coordinates: GeoJsonPosition[];
}

export interface GeoJsonMultiLineString {
	type: "MultiLineString";
	coordinates: GeoJsonPosition[][];
}

export interface GeoJsonPolygon {
	type: "Polygon";
	coordinates: GeoJsonPosition[][];
}

export interface GeoJsonMultiPolygon {
	type: "MultiPolygon";
	coordinates: GeoJsonPosition[][][];
}

export interface GeoJsonGeometryCollection {
	type: "GeometryCollection";
	geometries: GeoJsonGeometry[];
}

export type GeoJsonGeometry =
	| GeoJsonPoint
	| GeoJsonMultiPoint
	| GeoJsonLineString
	| GeoJsonMultiLineString
	| GeoJsonPolygon
	| GeoJsonMultiPolygon
	| GeoJsonGeometryCollection;

export interface GeoJsonFeature {
	type: "Feature";
	id?: string | number;
	geometry: GeoJsonGeometry | null;
	properties: Record<string, unknown> | null;
}

export interface GeoJsonFeatureCollection {
	type: "FeatureCollection";
	name?: string;
	features: GeoJsonFeature[];
}

export interface WatabouImportResult {
	cityName: string;
	notes: ImportedNoteDraft[];
	featureCounts: Record<string, number>;
	skipped: number;
}

export type WatabouParseResult =
	| { ok: true; data: WatabouImportResult }
	| { ok: false; error: string };

const CATEGORY_ALIASES: Record<string, string> = {
	districts: "district",
	district: "district",
	ward: "district",
	wards: "district",
	quarter: "district",
	quarters: "district",
	buildings: "building",
	building: "building",
	prisms: "building",
	walls: "wall",
	wall: "wall",
	gates: "gate",
	gate: "gate",
	towers: "tower",
	tower: "tower",
	rivers: "river",
	river: "river",
	roads: "road",
	road: "road",
	streets: "road",
	street: "road",
	pois: "poi",
	poi: "poi",
	landmarks: "landmark",
	landmark: "landmark",
	temples: "temple",
	temple: "temple",
	markets: "market",
	market: "market",
	plazas: "plaza",
	plaza: "plaza",
	squares: "plaza",
	square: "plaza",
	trees: "park",
	greens: "park",
	fields: "field",
	water: "water",
};

const NOTE_KIND_MAP: Record<string, string> = {
	poi: "landmark",
	plaza: "landmark",
	market: "landmark",
	park: "landmark",
	field: "landmark",
	water: "river",
};

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sanitizeTitle(raw: unknown): string {
	if (typeof raw !== "string") return "";
	return raw.replace(/[\\/:*?"<>|#^[\]]/g, "-").replace(/\s+/g, " ").trim();
}

function cleanText(raw: unknown): string | undefined {
	if (typeof raw !== "string") return undefined;
	const trimmed = raw.replace(/\s+/g, " ").trim();
	return trimmed || undefined;
}

function roundCoord(value: number): number {
	return Math.round(value * 10000) / 10000;
}

function readCoord(pos: unknown): [number, number] | undefined {
	if (!Array.isArray(pos) || pos.length < 2) return undefined;
	const list: unknown[] = pos;
	const x = list[0];
	const y = list[1];
	if (typeof x !== "number" || typeof y !== "number") return undefined;
	if (!Number.isFinite(x) || !Number.isFinite(y)) return undefined;
	return [x, y];
}

function averageCoords(coords: [number, number][]): [number, number] | undefined {
	if (!coords.length) return undefined;
	let sumX = 0;
	let sumY = 0;
	for (const [x, y] of coords) {
		sumX += x;
		sumY += y;
	}
	return [roundCoord(sumX / coords.length), roundCoord(sumY / coords.length)];
}

function lineCentroid(points: unknown): { center: [number, number]; weight: number } | undefined {
	if (!Array.isArray(points)) return undefined;
	const pts = points.map(readCoord).filter((p): p is [number, number] => p !== undefined);
	if (!pts.length) return undefined;
	if (pts.length === 1) return { center: pts[0], weight: 1 };

	let totalLen = 0;
	let sumX = 0;
	let sumY = 0;
	for (let i = 0; i < pts.length - 1; i++) {
		const [x1, y1] = pts[i];
		const [x2, y2] = pts[i + 1];
		const segLen = Math.hypot(x2 - x1, y2 - y1);
		if (segLen > 0) {
			totalLen += segLen;
			sumX += ((x1 + x2) / 2) * segLen;
			sumY += ((y1 + y2) / 2) * segLen;
		}
	}
	if (totalLen > 0) {
		return { center: [sumX / totalLen, sumY / totalLen], weight: totalLen };
	}
	const avg = averageCoords(pts);
	return avg ? { center: avg, weight: 1 } : undefined;
}

function ringCentroid(ring: unknown): { center: [number, number]; area: number } | undefined {
	if (!Array.isArray(ring)) return undefined;
	const pts = ring.map(readCoord).filter((p): p is [number, number] => p !== undefined);
	if (!pts.length) return undefined;
	if (pts.length < 3) {
		const avg = averageCoords(pts);
		return avg ? { center: avg, area: 0 } : undefined;
	}

	let doubleArea = 0;
	let cx = 0;
	let cy = 0;
	for (let i = 0; i < pts.length; i++) {
		const [x0, y0] = pts[i];
		const [x1, y1] = pts[(i + 1) % pts.length];
		const cross = x0 * y1 - x1 * y0;
		doubleArea += cross;
		cx += (x0 + x1) * cross;
		cy += (y0 + y1) * cross;
	}
	const area = Math.abs(doubleArea) / 2;
	if (area > 1e-12) {
		return { center: [cx / (3 * doubleArea), cy / (3 * doubleArea)], area };
	}
	// Exclude duplicate closing vertex when falling back to vertex mean.
	const last = pts[pts.length - 1];
	const uniquePts = pts.length > 1 && last[0] === pts[0][0] && last[1] === pts[0][1] ? pts.slice(0, -1) : pts;
	const avg = averageCoords(uniquePts);
	return avg ? { center: avg, area: 0 } : undefined;
}

function weightedCentroid(items: Array<{ center: [number, number]; weight: number }>): [number, number] | undefined {
	if (!items.length) return undefined;
	let total = 0;
	let sumX = 0;
	let sumY = 0;
	for (const item of items) {
		total += item.weight;
		sumX += item.center[0] * item.weight;
		sumY += item.center[1] * item.weight;
	}
	if (total > 0) {
		return [roundCoord(sumX / total), roundCoord(sumY / total)];
	}
	return averageCoords(items.map((item) => item.center));
}

function computeCentroid(geometry: unknown): [number, number] | undefined {
	if (!isRecord(geometry) || typeof geometry.type !== "string") return undefined;

	switch (geometry.type) {
		case "Point": {
			const pt = readCoord(geometry.coordinates);
			return pt ? [roundCoord(pt[0]), roundCoord(pt[1])] : undefined;
		}
		case "MultiPoint": {
			if (!Array.isArray(geometry.coordinates)) return undefined;
			const pts = geometry.coordinates.map(readCoord).filter((p): p is [number, number] => p !== undefined);
			return averageCoords(pts);
		}
		case "LineString": {
			const line = lineCentroid(geometry.coordinates);
			return line ? [roundCoord(line.center[0]), roundCoord(line.center[1])] : undefined;
		}
		case "MultiLineString": {
			if (!Array.isArray(geometry.coordinates)) return undefined;
			const lines = geometry.coordinates
				.map(lineCentroid)
				.filter((l): l is { center: [number, number]; weight: number } => l !== undefined);
			return weightedCentroid(lines);
		}
		case "Polygon": {
			if (!Array.isArray(geometry.coordinates) || !geometry.coordinates.length) return undefined;
			const outer = ringCentroid(geometry.coordinates[0]);
			return outer ? [roundCoord(outer.center[0]), roundCoord(outer.center[1])] : undefined;
		}
		case "MultiPolygon": {
			if (!Array.isArray(geometry.coordinates)) return undefined;
			const polys: Array<{ center: [number, number]; weight: number }> = [];
			for (const poly of geometry.coordinates) {
				if (!Array.isArray(poly) || !poly.length) continue;
				const outer = ringCentroid(poly[0]);
				if (outer) polys.push({ center: outer.center, weight: outer.area > 0 ? outer.area : 1 });
			}
			return weightedCentroid(polys);
		}
		case "GeometryCollection": {
			if (!Array.isArray(geometry.geometries)) return undefined;
			const centers = geometry.geometries
				.map(computeCentroid)
				.filter((c): c is [number, number] => c !== undefined);
			return averageCoords(centers);
		}
		default:
			return undefined;
	}
}

function normalizeCategory(raw: unknown): string | undefined {
	const text = cleanText(raw)?.toLowerCase();
	if (!text) return undefined;
	return CATEGORY_ALIASES[text] ?? text;
}

function featureCategory(feature: Record<string, unknown>, props: Record<string, unknown>): string {
	for (const candidate of [props.kind, props.type, props.category, props.layer, props.id, feature.id]) {
		const norm = normalizeCategory(candidate);
		if (norm) return norm;
	}
	return "feature";
}

function allocateTitle(base: string, used: Set<string>): string {
	let candidate = base;
	let n = 2;
	while (used.has(candidate.toLowerCase())) {
		candidate = `${base} ${n++}`;
	}
	used.add(candidate.toLowerCase());
	return candidate;
}

function resolveCityMetadata(root: Record<string, unknown>, explicitCity?: string): {
	cityName: string;
	parentCity?: string;
} {
	const explicit = sanitizeTitle(explicitCity);
	if (explicit) return { cityName: explicit, parentCity: explicit };

	const rootProps = isRecord(root.properties) ? root.properties : undefined;
	const fromRoot = sanitizeTitle(root.name) || sanitizeTitle(root.cityName) || sanitizeTitle(rootProps?.name);
	if (fromRoot) return { cityName: fromRoot, parentCity: fromRoot };

	return { cityName: "Watabou City" };
}

/**
 * Converts a parsed Watabou MFCG GeoJSON FeatureCollection into UniverseView place drafts.
 */
export function importWatabouGeoJson(raw: unknown, cityName?: string): WatabouImportResult {
	const root = isRecord(raw) ? raw : {};
	const { cityName: resolvedCityName, parentCity } = resolveCityMetadata(root, cityName);
	const features = Array.isArray(root.features) ? root.features : [];

	const featureCounts: Record<string, number> = {};
	const notes: ImportedNoteDraft[] = [];
	const usedTitles = new Set<string>();
	let skipped = 0;

	const folder = parentCity ? `Places/${parentCity}` : "Places";

	for (const item of features) {
		if (!isRecord(item) || item.type !== "Feature") {
			skipped++;
			continue;
		}
		const props = isRecord(item.properties) ? item.properties : {};
		const category = featureCategory(item, props);
		featureCounts[category] = (featureCounts[category] ?? 0) + 1;

		const rawTitle = sanitizeTitle(props.name ?? props.label ?? props.title);
		if (!rawTitle) {
			skipped++;
			continue;
		}

		const title = allocateTitle(rawTitle, usedTitles);
		const kind = NOTE_KIND_MAP[category] ?? (category === "feature" ? "landmark" : category);
		const centroid = computeCentroid(item.geometry);
		const description = cleanText(props.description) ?? cleanText(props.summary);

		const fm: Record<string, unknown> = {
			type: "place",
			kind,
		};
		if (parentCity) {
			fm["located-in"] = `[[${parentCity}]]`;
			fm.map = `[[${parentCity}]]`;
		}
		if (centroid) {
			fm.coords = centroid;
			fm.position = centroid;
		}
		if (typeof props.population === "number" && Number.isFinite(props.population) && props.population > 0) {
			fm.population = Math.round(props.population);
		}
		if (description) fm.summary = description;
		fm.tags = kind === "watabou" ? ["watabou"] : ["watabou", kind];

		const bodyLines = [`# ${title}`];
		const summaryText = parentCity
			? `A ${kind} in [[${parentCity}]].`
			: `A ${kind} imported from a Watabou city map.`;
		bodyLines.push("", summaryText);
		if (description) bodyLines.push("", description);
		if (centroid) bodyLines.push("", `Coordinates: ${centroid[0]}, ${centroid[1]}`);

		notes.push({
			folder,
			title,
			type: "place",
			frontmatter: fm,
			body: bodyLines.join("\n"),
		});
	}

	return {
		cityName: resolvedCityName,
		notes,
		featureCounts,
		skipped,
	};
}

/**
 * Safely parses a Watabou GeoJSON string and extracts named features as place drafts.
 */
export function parseWatabouGeoJson(jsonText: string, cityName?: string): WatabouParseResult {
	if (typeof jsonText !== "string" || !jsonText.trim()) {
		return { ok: false, error: "Watabou GeoJSON input is empty." };
	}
	let parsed: unknown;
	try {
		parsed = JSON.parse(jsonText);
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);
		return { ok: false, error: `Invalid JSON: ${message}` };
	}
	if (!isRecord(parsed) || parsed.type !== "FeatureCollection" || !Array.isArray(parsed.features)) {
		return { ok: false, error: "Invalid Watabou GeoJSON: expected a FeatureCollection with a features array." };
	}
	return { ok: true, data: importWatabouGeoJson(parsed, cityName) };
}
