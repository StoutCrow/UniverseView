import * as L from "leaflet";
import { isFrontArc, landSide, relationLines, type RelLine } from "../../index/dipmap";
import { linesByClass, type Arc, type Topology } from "../../index/arcs";
import { capitalHistory, realmSeats } from "../../index/capitals";
import { ringKey, type P2 } from "../../index/geometry";
import { curveBetween, pickAnchor, shortenToEdges, spreadBends, stopAtBox } from "../../index/relanchor";
import { settingWords } from "../../index/worldsetting";
import { groupKind } from "../houses";
import type { MapRenderer } from "./renderer";

/** What the Diplomacy and War modes add on top of the tinted lands: thin lines between realm centres, and front lines in War. */

/** The standing lines for a day, kept per index version so scrubbing the story clock does not recompute a day twice. */
function linesFor(mr: MapRenderer, day: number | undefined): RelLine[] {
	const idx = mr.plugin.index;
	if (mr.relCache?.version !== idx.version) mr.relCache = { version: idx.version, byDay: new Map() };
	const key = String(day ?? "");
	const hit = mr.relCache.byDay.get(key);
	if (hit) return hit;
	if (mr.relCache.byDay.size > 64) mr.relCache.byDay.clear();
	const lines = relationLines(idx.relationsOf, (k) => idx.get(k)?.type === "culture", day);
	mr.relCache.byDay.set(key, lines);
	return lines;
}

/** Takes the lines off the map. */
function clear(mr: MapRenderer) {
	for (const l of mr.relEdges) l.remove();
	mr.relEdges = [];
	mr.relSig = "";
}

/**
 * Thin lines from realm to realm at the story clock's date (allied solid, rivals dashed, at war crossed), in the Diplomacy mode;
 * the War mode shows its wars and alliances. The War mode also thickens the border between lands of opposing sides (a front line),
 * reusing the shared arcs. Redrawn only when what they show changes.
 */
export function drawRelationLines(mr: MapRenderer, arcs: () => Topology, pointsOf?: (arc: Arc) => P2[]) {
	const mode = mr.options.paint;
	mr.relKey = [];
	const map = mr.map;
	if (!map || (mode !== "diplomacy" && mode !== "war") || mr.options.showTerritories === false || mr.options.showRelLines === false) return clear(mr);
	const words = settingWords(mr.plugin.settings.worldSetting).standing;
	const counts = { allied: 0, war: 0, rivals: 0 };
	// Each realm's anchor (its seat on land, else deep inside its largest land) and its land, once per draw.
	const land = new Map<string, P2[][]>();
	const anchors = new Map<string, P2 | undefined>();
	const landOf = (k: string) => {
		let r = land.get(k);
		if (!r) land.set(k, (r = mr.areaPolys.filter((a) => a.chain.includes(k) || a.owner === k).map((a) => a.shown as P2[])));
		return r;
	};
	const anchorOf = (k: string) => {
		if (!anchors.has(k)) anchors.set(k, pickAnchor(seatPoint(mr, k), landOf(k)));
		return anchors.get(k);
	};
	const drawn: { cls: string; a: P2; b: P2; ka: string; kb: string }[] = [];
	for (const l of linesFor(mr, mr.options.at)) {
		if (mode === "war" && l.state === "rivals") continue;
		const a = anchorOf(l.a);
		const b = anchorOf(l.b);
		if (!a || !b) continue;
		counts[l.state]++;
		drawn.push({ cls: `uv-rel-line uv-rel-${l.state}`, a, b, ka: l.a, kb: l.b });
	}
	for (const s of ["allied", "war", "rivals"] as const) if (counts[s]) mr.relKey.push({ id: s, label: words[s], count: counts[s] });
	const box = mr.isImageMap ? { x0: 0, y0: 0, x1: mr.imageWidth, y1: mr.imageHeight } : { x0: -90, y0: -180, x1: 90, y1: 180 };
	const bends = spreadBends(drawn);
	const curves = drawn.map((d, i) => {
		const c = stopAtBox(shortenToEdges(curveBetween(d.a, d.b, bends[i]), landOf(d.ka), landOf(d.kb)), box);
		return { cls: d.cls, pts: c };
	});
	const front = mode === "war" ? frontLines(mr, arcs, pointsOf) : [];
	if (front.length) mr.relKey.push({ id: "front", label: `${words.war}: front`, count: front.length });
	const sig = [...curves.map((c) => `${c.cls}${ringKey(c.pts)}`), ...front.map((l) => `f${ringKey(l)}`)].join("|");
	if (sig === mr.relSig) return;
	clear(mr);
	mr.relSig = sig;
	fadeWithZoom(mr, map);
	const style = { pane: "uv-realm-edges", interactive: false, fill: false } as const;
	const ll = (l: P2[]) => l.map((p) => mr.pointToLatLng(p));
	// A front line is a band on the border with hatching across it; both follow the borders as drawn (roughened alike).
	for (const l of front) {
		mr.relEdges.push(L.polyline(ll(l), { ...style, className: "uv-front-band", smoothFactor: 1 }).addTo(map));
		mr.relEdges.push(L.polyline(ll(l), { ...style, className: "uv-front-line", smoothFactor: 1 }).addTo(map));
	}
	for (const c of curves) if (c.pts.length > 1) mr.relEdges.push(L.polyline(ll(c.pts), { ...style, className: c.cls, smoothFactor: 1 }).addTo(map));
}

/** Lines between realms grow fainter the further the map is zoomed out (a variable on the map's element that the style reads). */
const fading = new WeakSet<L.Map>();
function fadeWithZoom(mr: MapRenderer, map: L.Map) {
	const set = () => mr.root.style.setProperty("--uv-rel-fade", String(0.3 + 0.7 * Math.max(0, Math.min(1, (map.getZoom() - map.getMinZoom()) / 3))));
	set();
	if (fading.has(map)) return;
	fading.add(map);
	map.on("zoomend", set);
}

/** Where a realm's capital is on the map at the shown day (its seat places, dated or not), if it has one placed. */
function seatPoint(mr: MapRenderer, key: string): P2 | undefined {
	const e = mr.plugin.index.get(key);
	if (!e || (!e.places.length && !e.capitals?.length) || groupKind(mr.plugin, e) !== "realm") return undefined;
	const terms = capitalHistory({ seats: realmSeats(e.capitals ?? [], e.places), holderSeats: [], moves: [], transfers: [] }, mr.options.at);
	const term = terms.find((t) => t.now) ?? terms[terms.length - 1];
	const place = term && mr.plugin.index.get(term.place.key);
	const at = place && mr.toLatLng(place);
	if (!at) return undefined;
	const ll = L.latLng(at);
	return mr.isImageMap ? [ll.lng, mr.imageHeight - ll.lat] : [ll.lat, ll.lng];
}

/** Border runs between lands on opposite sides of a war, joined into lines. Cheap: the arcs are shared and cached, and one pass reads their ends. */
function frontLines(mr: MapRenderer, arcs: () => Topology, pointsOf?: (arc: Arc) => P2[]): P2[][] {
	const side = mr.warSideOf;
	if (!side?.size) return [];
	const idx = mr.plugin.index;
	// The arcs change with the shapes, not the day: rebuilt only when the index does.
	const ver = `${idx.version}|${mr.options.map}|${mr.areaPolys.length}`;
	if (mr.frontTopo?.ver !== ver) mr.frontTopo = { ver, topo: arcs() };
	const sideOfOwner = new Map<string, 0 | 1 | undefined>();
	for (const a of mr.areaPolys) if (!sideOfOwner.has(a.owner)) sideOfOwner.set(a.owner, landSide([a.owner, ...[...a.chain].reverse()], side)?.side);
	const sideOf = (ring: string) => sideOfOwner.get(ring.slice(0, ring.lastIndexOf("#")));
	// The same roughened arcs the borders are drawn from, so the band sits exactly on the visible border.
	return linesByClass(mr.frontTopo.topo, (arc) => (isFrontArc(arc, sideOf) ? "front" : undefined), pointsOf).get("front") ?? [];
}
