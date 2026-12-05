import * as L from "leaflet";
import { isFrontArc, landSide, relationLines, type RelLine } from "../../index/dipmap";
import { linesByClass, type Topology } from "../../index/arcs";
import { settingWords } from "../../index/worldsetting";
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
export function drawRelationLines(mr: MapRenderer, arcs: () => Topology) {
	const mode = mr.options.paint;
	mr.relKey = [];
	const map = mr.map;
	if (!map || (mode !== "diplomacy" && mode !== "war") || mr.options.showTerritories === false || mr.options.showRelLines === false) return clear(mr);
	const words = settingWords(mr.plugin.settings.worldSetting).standing;
	const pts: { cls: string; a: L.LatLng; b: L.LatLng }[] = [];
	const counts = { allied: 0, war: 0, rivals: 0 };
		for (const l of linesFor(mr, mr.options.at)) {
		if (mode === "war" && l.state === "rivals") continue;
		const a = mr.tierBounds.get(l.a)?.getCenter();
		const b = mr.tierBounds.get(l.b)?.getCenter();
		if (!a || !b) continue;
		counts[l.state]++;
		pts.push({ cls: `uv-rel-line uv-rel-${l.state}`, a, b });
	}
	for (const s of ["allied", "war", "rivals"] as const) if (counts[s]) mr.relKey.push({ id: s, label: words[s], count: counts[s] });
	const front = mode === "war" ? frontLines(mr, arcs) : [];
	if (front.length) mr.relKey.push({ id: "front", label: `${words.war}: front`, count: front.length });
	const sig = [...pts.map((p) => `${p.cls}${p.a.lat},${p.a.lng},${p.b.lat},${p.b.lng}`), ...front.map((l) => `f${l.length}${l[0]?.lat},${l[0]?.lng}`)].join("|");
	if (sig === mr.relSig) return;
	clear(mr);
	mr.relSig = sig;
	const style = { pane: "uv-realm-edges", interactive: false, fill: false } as const;
	for (const l of front) mr.relEdges.push(L.polyline(l, { ...style, className: "uv-front-line", smoothFactor: 1.5 }).addTo(map));
	for (const p of pts) mr.relEdges.push(L.polyline([p.a, p.b], { ...style, className: p.cls }).addTo(map));
}

/** Border runs between lands on opposite sides of a war, joined into lines. Cheap: the arcs are shared and cached, and one pass reads their ends. */
function frontLines(mr: MapRenderer, arcs: () => Topology): L.LatLng[][] {
	const side = mr.warSideOf;
	if (!side?.size) return [];
	const idx = mr.plugin.index;
	// The arcs change with the shapes, not the day: rebuilt only when the index does.
	const ver = `${idx.version}|${mr.options.map}|${mr.areaPolys.length}`;
	if (mr.frontTopo?.ver !== ver) mr.frontTopo = { ver, topo: arcs() };
	const sideOfOwner = new Map<string, 0 | 1 | undefined>();
	for (const a of mr.areaPolys) if (!sideOfOwner.has(a.owner)) sideOfOwner.set(a.owner, landSide([a.owner, ...[...a.chain].reverse()], side)?.side);
	const sideOf = (ring: string) => sideOfOwner.get(ring.slice(0, ring.lastIndexOf("#")));
	const lines = linesByClass(mr.frontTopo.topo, (arc) => (isFrontArc(arc, sideOf) ? "front" : undefined)).get("front") ?? [];
	return lines.map((l) => l.map((p) => mr.pointToLatLng(p)));
}
