import * as L from "leaflet";
import { Platform, TFile } from "obsidian";
import { savePhoneCopy, tooBigForPhone } from "../phonecopy";
import type UniverseViewPlugin from "../../main";
import type { Entity } from "../../types";
import { PinColorBy } from "../../settings";
import { Pt } from "../fill";
import { getPyramid, levelFor, type Pyramid } from "../bigimage";
import { tierName } from "../../index/realms";
import { GROUP_KINDS, realmWord, realmsWord } from "../houses";
import { type StatKey } from "../../index/realmstats";

export const WORLD_MAP = "world";

export type PaintMode = "realm" | "title" | "house" | "culture" | "faith" | "terrain" | "diplomacy" | "war";

/** The ways to colour lands, in the world setting's words (tier names, what a family is called). */
export const paintModes = (): [PaintMode, string, string, string][] => [
	["realm", GROUP_KINDS.realm.plural, "crown", `Each land in the colour of the realm it shows as (its ${tierName(2).toLowerCase()} from afar, its ${tierName(4).toLowerCase()} close up)`],
	["title", "Titles", "layers", `Every title in its own colour, whatever ${realmWord()} it's in`],
	["house", GROUP_KINDS.house.plural, GROUP_KINDS.house.icon, `Coloured by the ${GROUP_KINDS.house.label.toLowerCase()} that holds each ${realmWord()}`],
	["culture", "Cultures", "languages", `Coloured by each ${realmWord()}'s culture or people`],
	["faith", "Faiths", "sparkles", `Coloured by each ${realmWord()}'s faith`],
	["diplomacy", "Diplomacy", "handshake", `Pick a ${realmWord()}: every other one is tinted by how it stands with it at the clock's date`],
	["war", "War", "swords", `The ${realmsWord()} at war at the clock's date, in a tint for each side`],
	["terrain", "Terrain", "mountain", "No colour: the map itself, with borders"],
];

export interface MapOptions {
	/** Hold the realm tiers at one level (1 empires … 5 baronies, 9 every land); unset: by zoom. */
	tierLevel?: number;
	/** Shade each realm as it shows by a statistic (area, population…), light to dark; unset: its own colour. */
	shadeBy?: StatKey;
	/** "world" for the real-world tile map, otherwise the key of a `type: map` note. */
	map: string;
	focus?: string;
	/** Universal day: only places that exist and events that happened by then. */
	at?: number;
	/** Person whose journey (places of their events, in order) is drawn. */
	trace?: string;
	folder?: string;
	onlyWithEvents: boolean;
	editable: boolean;
	/** What decides a pin's color (and the legend). Defaults to the plugin setting. */
	colorBy?: PinColorBy;
	showTerritories: boolean;
	showLabels: boolean;
	/** Hide places on higher layers (villages, buildings) until you zoom in. */
	useLayers?: boolean;
	/** Roads, rivers and sea lanes drawn on the map. */
	showRoutes?: boolean;
	/** A glow where events happened (respects the time slider). */
	heatmap?: boolean;
	showPins?: boolean;
	/** Only these notes (the rows of a base): their pins, and the places their events happened at. */
	only?: Set<string>;
	/** Narrowed to one place and everything inside it (the key of a place note): only its pins, events and people show. */
	within?: string;
	/** Where each person is on the time slider's date: at an event, on the road, or at home. Off unless asked for. */
	showPeople?: boolean;
	/** Arrows for wars, campaigns, migrations and voyages that cross several places. */
	showMovements?: boolean;
	/** Crowded pins merge into numbered bubbles when zoomed out. */
	cluster?: boolean;
	/** Places with a picture show it in their pin. */
	photoPins?: boolean;
	/** Sticky notes, arrows and lines drawn on the map. */
	showNotes?: boolean;
	/** Battles as crossed swords coloured by who won, and each war's campaign through them. */
	showWars?: boolean;
	/** Map making (image maps, its module on): land cover, its symbols, lettering and markers. */
	showCover?: boolean;
	coverSymbols?: boolean;
	showLettering?: boolean;
	showMarkers?: boolean;
	/** In the culture and faith modes, a line round each group's lands where it meets another. */
	groupBorders?: boolean;
	/** In the Diplomacy and War modes, thin lines between realms (allied, at war, rivals) and, in War, front lines; on unless switched off. */
	showRelLines?: boolean;
	/** Each realm shown whole flies its flag (or arms) on its land; off unless chosen. */
	showFlags?: boolean;
	/** A panel ranking the top realms on the map, and what by. */
	showRanking?: boolean;
	rankBy?: StatKey;
	/**
	 * strategy (the default): a grand-strategy look, with solid political colours from afar, one
	 * thick border round each realm, and realm names curved across their land. atlas: the lighter
	 * hand-drawn look, each area outlined and named on its own.
	 */
	style?: "strategy" | "atlas";
	/** What the lands are coloured by: their realm, their own title, the ruling house, culture or faith; or not at all (terrain). */
	paint?: PaintMode;
	/** House, culture and faith modes: colour each smallest area by its own (unset), or whole realms. */
	smallest?: boolean;
	/** Territories too small to make out fade away as you zoom out (size from the settings). */
	fadeSmall?: boolean;
	/** Realms show whole from afar and split into duchies and counties as you zoom in (or double-click them); a click picks one. */
	tiers?: boolean;
	/** Fog of war: only what this person knows about (by the time slider's date). */
	pov?: string;
	/** Pins below this importance or certainty are left off (lands and borders always show). */
	minImportance?: number;
	minLegitimacy?: number;
	/** Legend groups switched off. */
	hidden?: string[];
	/** Last viewport per map: [lat, lng, zoom]. */
	views?: Record<string, [number, number, number]>;
}

export const DEFAULT_MAP_OPTIONS: MapOptions = { map: WORLD_MAP, onlyWithEvents: false, editable: false, showTerritories: true, showLabels: true, useLayers: true, showRoutes: true, heatmap: false, showPins: true };

export const ROUTE_KINDS: [string, string][] = [["road", "Road"], ["path", "Path or trail"], ["river", "River"], ["sea", "Sea lane"], ["trade", "Trade route"], ["rail", "Railway"], ["border", "Border line"]];

export interface Pin {
	place: Entity;
	latlng: L.LatLngExpression;
	events: Entity[];
	marker: L.Marker;
	group: string;
	layer: number;
	/** The layer came from the note or the settings (not a built-in guess), so it always applies. */
	explicitLayer: boolean;
}

export interface Group {
	id: string;
	label: string;
	/** Who holds it ("James II · House Whitmore"). */
	detail?: string;
	color: string;
	icon?: string;
	count: number;
	/** A title the legend row can zoom to. */
	target?: string;
}

export type MapMode = "none" | "paint" | "expand" | "brush" | "simplify" | "grow" | "fill" | "import" | "edit" | "measure" | "route" | "notes" | "rings" | "journey" | "borders" | "coast" | "trace" | "erase" | "cover" | "lettering" | "markers" | "symbols" | "lands"
	/** Never a running mode: names the border check's menu entry. */
	| "check";

export type Mode = MapMode;

/** What Grow would do: the area's new outline, and the neighbours' borders with the matching corners added. */
export interface GrowPlan {
	points: [number, number][];
	rings: { key: string; n: number; ring: [number, number][] }[];
	moved: number;
	names: string[];
}

/** An area as drawn right now, in stored coordinates (used for snapping and as a fill barrier). */
export interface DrawnArea {
	key: string;
	n: number;
	points: Pt[];
}

/** Coast and river pixels: `w`×`h`, each `scale` map units across, starting at `ox`,`oy` on the map. */
export interface WaterMask {
	map: string;
	mask: Uint8Array;
	w: number;
	h: number;
	scale: number;
	ox: number;
	oy: number;
}

/** Where a point snapped: onto a neighbour (which one, and how far along its border) or onto water. */
export interface SnapAt {
	ll: L.LatLng;
	kind: "vertex" | "edge" | "water";
	shape?: number;
	at?: number;
}

/**
 * A huge map image as 256 px tiles, drawn from the shared, capped copies in `bigimage` so
 * zoomed-out views don't resample the largest copy for every tile. `w` × `h` is the area it covers
 * in map coordinates (an era's image is stretched over the main one's).
 */
export class TiledImageLayer extends L.GridLayer {
	private constructor(readonly pyramid: Pyramid, private w: number, private h: number) {
		super({ tileSize: 256, bounds: L.latLngBounds([0, 0], [h, w]), noWrap: true, keepBuffer: 4, updateWhenZooming: false, className: "universeview-map-image", minZoom: -5, maxZoom: 4 });
	}

	static async load(plugin: UniverseViewPlugin, path: string, url: string, size: [number, number], w: number, h: number): Promise<TiledImageLayer | null> {
		const pyramid = await getPyramid(path, size[0], size[1], () => readBytes(plugin, path), url);
		// The computer has the picture decoded now: save the copy phones and tablets will show.
		if (pyramid && !Platform.isMobile && tooBigForPhone(size)) window.setTimeout(() => void savePhoneCopy(plugin, path, pyramid), 1500);
		return pyramid ? new TiledImageLayer(pyramid, w, h) : null;
	}

	/** Leaflet waits for `done` because this takes two arguments; close zooms draw from the full image, which may need decoding. */
	createTile(coords: L.Coords, done: L.DoneCallback): HTMLElement {
		const tile = createEl("canvas");
		// Leaflet must have stored the tile before it's reported ready.
		const ready = () => L.Util.requestAnimFrame(() => done(undefined, tile));
		const size = this.getTileSize();
		tile.width = size.x;
		tile.height = size.y;
		const ctx = tile.getContext("2d");
		// CRS.Simple: at zoom z one image pixel is 2^z screen pixels; the image's top edge is at y = -h.
		const s = Math.pow(2, coords.z);
		const sx = (coords.x * size.x) / s;
		const sy = (coords.y * size.y) / s + this.h;
		const sw = size.x / s;
		const sh = size.y / s;
		const x0 = Math.max(0, sx);
		const y0 = Math.max(0, sy);
		const x1 = Math.min(this.w, sx + sw);
		const y1 = Math.min(this.h, sy + sh);
		if (!ctx || x1 <= x0 || y1 <= y0) {
			ready();
			return tile;
		}
		ctx.imageSmoothingQuality = "high";
		const p = this.pyramid;
		const dest = [((x0 - sx) / sw) * size.x, ((y0 - sy) / sh) * size.y, ((x1 - x0) / sw) * size.x, ((y1 - y0) / sh) * size.y] as const;
		// The smallest copy that still has at least one pixel per screen pixel, or the full image.
		const ratio = (s * this.w) / p.width;
		if (p.full && ratio > p.levels[0].width / p.width) {
			const kx = p.width / this.w;
			const ky = p.height / this.h;
			p.full.draw(ctx, x0 * kx, y0 * ky, (x1 - x0) * kx, (y1 - y0) * ky, ...dest).catch(() => {}).finally(ready);
			return tile;
		}
		const level = levelFor(p, ratio);
		const fx = level.width / this.w;
		const fy = level.height / this.h;
		ctx.drawImage(level.src, x0 * fx, y0 * fy, (x1 - x0) * fx, (y1 - y0) * fy, ...dest);
		ready();
		return tile;
	}
}

export function round(n: number, d: number): number {
	const f = Math.pow(10, d);
	return Math.round(n * f) / f;
}

/** Ramer–Douglas–Peucker: drops points closer than `tolerance` pixels to the simplified line. */
export function simplify(points: L.Point[], tolerance: number): L.Point[] {
	if (points.length <= 3) return points;
	const keep = new Array(points.length).fill(false);
	keep[0] = keep[points.length - 1] = true;
	const stack: [number, number][] = [[0, points.length - 1]];
	while (stack.length) {
		const [a, b] = stack.pop()!;
		let maxD = 0;
		let idx = -1;
		for (let i = a + 1; i < b; i++) {
			const d = L.LineUtil.pointToSegmentDistance(points[i], points[a], points[b]);
			if (d > maxD) [maxD, idx] = [d, i];
		}
		if (maxD > tolerance && idx > 0) {
			keep[idx] = true;
			stack.push([a, idx], [idx, b]);
		}
	}
	const out = points.filter((_, i) => keep[i]);
	return out.length >= 3 ? out : points;
}

/** A vault file's bytes, or null when it can't be read that way. */
export async function readBytes(plugin: UniverseViewPlugin, path: string): Promise<ArrayBuffer | null> {
	const file = plugin.app.vault.getAbstractFileByPath(path);
	const vault = plugin.app.vault as { readBinary?: (f: TFile) => Promise<ArrayBuffer> };
	if (!(file instanceof TFile) || typeof vault.readBinary !== "function") return null;
	return vault.readBinary(file).catch(() => null);
}
