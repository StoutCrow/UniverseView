import { realmsWord } from "../../houses";
import { journeyOf } from "../../../index/journey";
import * as L from "leaflet";
import { Notice } from "obsidian";
import { brushShape, cutFrom, mergeInto, pocketsBetween, untangle } from "../../../index/merge";
import { formatDate } from "../../../dates/parser";
import { activeAt } from "../../../index/EntityIndex";
import { motionMs } from "../../../appearance";
import { el, entityColor, icon, openEntity } from "../../common";
import { Pt, Raster, simplifyOpen, simplifyRing } from "../../fill";
import { labelOutlines, partitionLand } from "../../fill";
import { detectCoast, detectLines, edgeColor, lineColorAt, traceBetween, wetMask } from "../../trace";
import { chainOf } from "../../../index/realms";
import { boxOf, labelSpot, nearestOnRing, ringArea, snapToNeighbour, type P2 } from "../../../index/geometry";
import { checkBorders, spikesOf, withoutCorners, type BorderArea, type BorderIssue, type BorderIssueKind } from "../../../index/bordercheck";
import { ColourImportModal, findColourAreas } from "../../colourimport";
import { newLandSheet } from "../../../ui/territoryactions";
import { lightTile, panelSection, panelTile } from "../../../ui/toolpanel";
import { EntityPickerModal } from "../../../ui/suggest";
import { writePoints } from "../../../index/reader";
import type { MapNote } from "../../../settings";
import { weldBorders } from "../../../index/weld";
import { COVER_KEY, COVER_KINDS, MARKERS_KEY, MARKER_KINDS, applyStroke, writeCover, writeMarkers } from "../../../index/mapmaking";
import { coverSwatch } from "../../mapmaking";
import { matchTemplate } from "../../imageread";
import { CoverImportModal } from "../../../ui/coverimport";
import type { MapRenderer } from "../renderer";
import { ROUTE_KINDS, round } from "../shared";

/** Thins a traced line to the points that matter. */
function simplifyOpenLine(pts: Pt[]): Pt[] {
	return simplifyOpen(pts, 1.2);
}

export async function wetForCheck(mr: MapRenderer): Promise<((p: P2) => boolean) | undefined> {
	if (!mr.isImageMap) return undefined;
	const key = mr.options.map;
	if (mr.wet?.map !== key) {
		const r = await mr.loadRaster().catch(() => null);
		if (!r || mr.options.map !== key) return undefined;
		mr.seaColor ??= edgeColor(r.img);
		mr.wet = { map: key, mask: wetMask(r.img, { sea: mr.seaColor }), w: r.img.width, h: r.img.height, scale: r.scale };
	}
	const wt = mr.wet;
	return ([x, y]) => {
		const px = Math.floor(x / wt.scale);
		const py = Math.floor(y / wt.scale);
		return px >= 0 && py >= 0 && px < wt.w && py < wt.h && !!wt.mask[py * wt.w + px];
	};
}

/**
 * Fills the small unclaimed pockets where lands meet (holes left between three or more of them,
 * which closing gaps pair by pair can't reach): each goes to the land nearest its middle. Pockets of
 * water (a lake between lands) are left alone. Returns how many were filled.
 */
export async function fillPockets(mr: MapRenderer, mapSize: number): Promise<number> {
	const tree = mr.realmTree ?? mr.plugin.realms(mr.options.at);
	const lands = mr.drawnAreas.filter((a) => tree.nodes.get(a.key)?.nature !== "region");
	const gap = Math.max(2, mapSize * 0.0015);
	// Gaps enclosed by lands, up to a small lake's size: a stretch of river between two lands counts
	// too (left between them, it shows as a bare patch). Bigger unclaimed land may be meant.
	const pockets = pocketsBetween(lands.map((a) => a.points as P2[]), (gap * 10) ** 2);
	let n = 0;
	for (const hole of pockets) {
		const mid = labelSpot(hole).p;
		let best: (typeof lands)[number] | undefined;
		let bestD = Infinity;
		for (const a of lands) {
			const d = nearestOnRing(mid, a.points).d;
			if (d < bestD) [best, bestD] = [a, d];
		}
		if (!best) continue;
		const res = mergeInto(best.points, [hole]);
		if (!res) continue;
		await mr.plugin.saveTerritory(best.key, mr.options.map, best.n, res.ring);
		best.points = res.ring;
		n++;
	}
	return n;
}

/**
 * Borders that run side by side, a few pixels apart, are moved onto one line (see weldBorders), and saved: each land that
 * changed is one undo step. Returns how many lands changed.
 */
export async function weldAll(mr: MapRenderer, mapSize: number): Promise<number> {
	const tree = mr.realmTree ?? mr.plugin.realms(mr.options.at);
	const lands = mr.drawnAreas.filter((a) => tree.nodes.get(a.key)?.nature !== "region");
	// How close two borders must run to count as one (about 12 px on a 16,000 px map): further apart than that may be a river or a strait.
	const tol = Math.max(4, Math.min(14, mapSize * 0.00075));
	const id = (a: { key: string; n: number }) => `${a.key}#${a.n}`;
	const welded = weldBorders(lands.map((a) => ({ id: id(a), ring: a.points })), tol);
	let changed = 0;
	// One undo step for the whole weld, and the rings written exactly as welded (a drawn border's own clean-up would move them again).
	await mr.plugin.undoGroup("Weld shared borders", async () => {
		for (const a of lands) {
			// Welding can bring a corner onto one the border already passes: untangle takes such loops and spikes off,
			// and moves no other corner.
			const raw = welded.get(id(a));
			const ring = raw && untangle(raw, 0.05);
			if (!ring || (ring.length === a.points.length && ring.every((p, i) => Math.hypot(p[0] - a.points[i][0], p[1] - a.points[i][1]) < 0.05))) continue;
			await mr.plugin.saveTerritory(a.key, mr.options.map, a.n, ring, [], true);
			a.points = ring;
			changed++;
		}
	});
	return changed;
}

/** Takes the spikes and loops out of an area's border and saves it. */
export async function untangleArea(mr: MapRenderer, key: string, n: number) {
	const area = mr.drawnAreas.find((a) => a.key === key && a.n === n);
	if (!area) return;
	const fixed = untangle(area.points, 0.05);
	await mr.plugin.saveTerritory(key, mr.options.map, n, fixed);
}

/** What the border check finds on the lands drawn right now. */
export async function borderIssues(mr: MapRenderer): Promise<{ areas: BorderArea[]; issues: BorderIssue[]; mapSize: number } | undefined> {
	const isWater = await mr.wetForCheck();
	if (!mr.map) return undefined;
	const idx = mr.plugin.index;
	const tree = mr.realmTree ?? mr.plugin.realms(mr.options.at);
	const areas: BorderArea[] = mr.drawnAreas.map((a) => {
		const node = tree.nodes.get(a.key);
		return { key: a.key, n: a.n, points: a.points, name: idx.get(a.key)?.name ?? a.key, chain: node ? chainOf(tree, a.key) : [a.key], region: !node || node.nature === "region" };
	});
	const all = areas.flatMap((a) => a.points);
	const box = all.length ? boxOf(all) : { x0: 0, y0: 0, x1: 1, y1: 1 };
	const mapSize = mr.isImageMap && mr.imageWidth ? Math.max(mr.imageWidth, mr.imageHeight) : Math.hypot(box.x1 - box.x0, box.y1 - box.y0);
	return { areas, issues: checkBorders(areas, { mapSize, isWater }), mapSize };
}

export async function checkMapBorders(mr: MapRenderer, open = true) {
	if (!open) {
		mr.checkPanel?.remove();
		mr.checkPanel = undefined;
		mr.checkMark?.remove();
		return;
	}
	const map = mr.map;
	if (!map) return;
	const found = await mr.borderIssues();
	if (!found || !mr.map) return;
	const idx = mr.plugin.index;
	const { areas, issues, mapSize } = found;
	mr.checkPanel?.remove();
	const panel = el("div", { cls: "uv-check-panel universeview-scope" }, mr.root);
	mr.checkPanel = panel;
	L.DomEvent.disableClickPropagation(panel);
	L.DomEvent.disableScrollPropagation(panel);
	const head = el("div", { cls: "uv-check-head" }, panel);
	icon(el("span", { cls: "uv-check-head-icon" }, head), issues.length ? "shield-alert" : "shield-check");
	const titles = el("div", { cls: "uv-check-titles" }, head);
	el("div", { cls: "uv-check-title", text: "Border check" }, titles);
	el("div", { cls: "uv-check-sub", text: issues.length ? `${issues.length} thing${issues.length === 1 ? "" : "s"} to look at, across ${areas.length} areas` : `All ${areas.length} areas fit together` }, titles);
	// Everything that can be fixed without a choice: borders untangled, thin overlaps trimmed, gaps closed.
	const canFix = (x: BorderIssue) => x.kind === "crossed" || x.kind === "gap" || x.kind === "spike" || (x.kind === "overlap" && !!x.thin);
	const fixable = issues.filter(canFix);
	if (fixable.length) {
		const all = el("button", { cls: "mod-cta uv-check-fixall", text: `Fix all (${fixable.length})`, attr: { title: "Untangle crossed borders, trim borders pushed into a neighbour and close the gaps; Undo puts each back" } }, head);
		all.addEventListener("click", () => void (async () => {
			all.disabled = true;
			// Fixing one border can show the next (a closed gap leaves a neighbour's crossing, say), so it goes round again
			// while that helps, up to four times.
			const fixableIn = (list: BorderIssue[]) => list.filter(canFix);
			let todo = fixable;
			let fixed = 0;
			let filled = 0;
			let welded = 0;
			let passes = 0;
			while (todo.length && passes < 4) {
				passes++;
				for (const i of todo.filter((x) => x.kind === "crossed")) await mr.untangleArea(i.key, i.n);
				for (const i of todo.filter((x) => x.kind === "spike")) await mr.simplifySpikes(i, mapSize, true);
				for (const i of todo.filter((x) => x.kind === "overlap")) await mr.trimOverlap(i, mapSize, true);
				for (const i of todo.filter((x) => x.kind === "gap")) await mr.closeGap(i, true);
				fixed += todo.length;
				filled += await mr.fillPockets(mapSize);
				// Borders left side by side a few pixels apart go onto one shared line; the next round tidies what that leaves.
				welded += await mr.weldAll(mapSize);
				// Wait for the map to redraw with the new borders, then look again.
				await new Promise((done) => window.setTimeout(done, 900));
				const next = fixableIn((await mr.borderIssues())?.issues ?? []);
				if (next.length >= todo.length) break;
				todo = next;
			}
			new Notice(`Fixed ${fixed} border problem${fixed === 1 ? "" : "s"}${passes > 1 ? ` in ${passes} rounds` : ""}${filled ? `, filled ${filled} pocket${filled === 1 ? "" : "s"} where lands meet` : ""}${welded ? `, and welded the borders of ${welded} land${welded === 1 ? "" : "s"}` : ""}. Undo puts them back one at a time.`);
			window.setTimeout(() => mr.checkPanel && void mr.checkBorders(), 300);
		})());
	}
	// Borders drawn side by side that never quite meet look like two lines: this puts each pair on one.
	const tools = el("div", { cls: "uv-check-tools" }, panel);
	const weld = el("button", { cls: "uv-check-weld", text: "Weld shared borders", attr: { title: "Move borders that run side by side, a few pixels apart, onto one shared line. Bigger lands stay as they are; one Undo puts it all back" } }, tools);
	el("span", { cls: "uv-check-sub", text: "One line where two lands meet" }, tools);
	weld.addEventListener("click", () => void (async () => {
		weld.disabled = true;
		const changed = await mr.weldAll(mapSize);
		new Notice(changed ? `Welded the borders of ${changed} land${changed === 1 ? "" : "s"}. One Undo puts them all back.` : "Nothing to weld: the borders already share their lines.");
		window.setTimeout(() => mr.checkPanel && void mr.checkBorders(), 700);
	})());
	const again = el("button", { cls: "clickable-icon", attr: { "aria-label": "Check again" } }, head);
	icon(again, "refresh-cw");
	again.addEventListener("click", () => void mr.checkBorders());
	const close = el("button", { cls: "clickable-icon", attr: { "aria-label": "Close" } }, head);
	icon(close, "x");
	close.addEventListener("click", () => void mr.checkBorders(false));
	if (!issues.length) {
		el("div", { cls: "uv-check-empty", text: "No overlaps, gaps, stray pieces or crossed borders. Lands fit inside the lands they're part of." }, panel);
		return;
	}
	const KIND: Record<BorderIssueKind, [string, string]> = {
		crossed: ["Crossed borders", "git-merge"],
		overlap: ["Overlaps", "layers"],
		outside: ["Sticking out", "square-dashed-bottom"],
		gap: ["Gaps", "move-horizontal"],
		spike: ["Spikes", "triangle"],
		partial: ["Partly covered", "square-dashed"],
		sliver: ["Slivers", "minus"],
	};
	// Filter chips by kind, with counts.
	const kinds = [...new Set(issues.map((i) => i.kind))];
	let only: BorderIssueKind | undefined;
	const chips = el("div", { cls: "uv-check-chips" }, panel);
	const list = el("div", { cls: "uv-check-list" }, panel);
	const show = (i: BorderIssue) => {
		const ll = mr.pointToLatLng(i.at);
		const mine = mr.areaPolys.filter((a) => (a.owner === i.key || a.owner === i.other?.key) && a.poly.getElement());
		const bounds = mine.length ? mine.map((a) => a.poly.getBounds()).reduce((b, x) => b.extend(x)) : L.latLngBounds(ll, ll);
		map.flyToBounds(bounds.pad(0.15), { duration: motionMs(mr.plugin.settings, 500) / 1000, maxZoom: map.getMaxZoom() });
		mr.checkMark?.remove();
		mr.checkMark = L.marker(ll, { icon: L.divIcon({ html: el("div", { cls: "uv-check-mark" }), className: "universeview-vertex-wrap", iconSize: [0, 0] }), interactive: false }).addTo(map);
		for (const a of mine) {
			const p = a.poly.getElement() as HTMLElement;
			p.removeClass("uv-check-flash");
			void p.getBoundingClientRect();
			p.addClass("uv-check-flash");
		}
	};
	const fixFor = (i: BorderIssue): [string, string, () => void] | undefined => {
		const e = idx.get(i.key);
		if (!e) return undefined;
		if (i.kind === "gap") return ["Close the gap", "expand", () => void mr.closeGap(i)];
		if (i.kind === "spike") return ["Simplify", "wand-sparkles", () => void mr.simplifySpikes(i, mapSize).then(() => window.setTimeout(() => mr.checkPanel && void mr.checkBorders(), 600))];
		if (i.kind === "overlap" && i.thin) return ["Trim to one border", "scissors", () => void mr.trimOverlap(i, mapSize).then(() => window.setTimeout(() => mr.checkPanel && void mr.checkBorders(), 600))];
	if (i.kind === "crossed") return ["Untangle", "wand-sparkles", () => void mr.untangleArea(i.key, i.n).then(() => window.setTimeout(() => mr.checkPanel && void mr.checkBorders(), 600))];
		if (i.kind === "sliver") return ["Delete it", "trash-2", () => void mr.plugin.deleteArea(i.key, mr.options.map, i.n).then(() => window.setTimeout(() => mr.checkPanel && void mr.checkBorders(), 600))];
		if (i.kind === "partial") return ["New land within", "plus-square", () => newLandSheet(mr.plugin, e, (file) => void mr.plugin.drawOnMap(file.path, "paint", 0, mr.options.map))];
		return ["Reshape", "pencil", () => (mr.modes ? mr.modes.reshape(e.key, i.n) : mr.openTerritoryEditor(e, i.n))];
	};
	const draw = () => {
		chips.empty();
		const chip = (label: string, count: number, k: BorderIssueKind | undefined, ic?: string) => {
			const b = el("button", { cls: "uv-check-chip" + (only === k ? " is-active" : "") }, chips);
			if (ic) icon(el("span", {}, b), ic);
			el("span", { text: label }, b);
			el("span", { cls: "uv-check-count", text: String(count) }, b);
			b.addEventListener("click", () => {
				only = k;
				draw();
			});
		};
		chip("All", issues.length, undefined);
		for (const k of kinds) chip(KIND[k][0], issues.filter((i) => i.kind === k).length, k, KIND[k][1]);
		list.empty();
		for (const i of issues.filter((x) => !only || x.kind === only)) {
			const row = el("div", { cls: `uv-check-row is-${i.kind}` }, list);
			icon(el("span", { cls: "uv-check-row-icon" }, row), KIND[i.kind][1]);
			const main = el("div", { cls: "uv-check-row-main" }, row);
			el("div", { cls: "uv-check-row-title", text: i.title }, main);
			el("div", { cls: "uv-check-row-detail", text: i.detail }, main);
			const acts = el("div", { cls: "uv-check-row-actions" }, main);
			const b = el("button", {}, acts);
			icon(el("span", {}, b), "crosshair");
			el("span", { text: "Show" }, b);
			b.addEventListener("click", () => show(i));
			const fix = fixFor(i);
			if (fix) {
				const f = el("button", { cls: i.kind === "sliver" ? "mod-warning" : "" }, acts);
				icon(el("span", {}, f), fix[1]);
				el("span", { text: fix[0] }, f);
				f.addEventListener("click", () => {
					show(i);
					fix[2]();
				});
			}
			row.addEventListener("dblclick", () => show(i));
		}
	};
	draw();
}

/** Takes the spikes off a land's border where it meets its neighbours (the border check's "Simplify"). Undo puts them back. */
export async function simplifySpikes(mr: MapRenderer, issue: BorderIssue, mapSize: number, quiet = false) {
	const mine = mr.drawnAreas.find((a) => a.key === issue.key && a.n === issue.n);
	if (!mine) return;
	const neighbours = mr.drawnAreas.filter((a) => a.key !== mine.key);
	const { ring, dropped, at } = spikesOf(mine.points, neighbours.map((a) => a.points), mapSize);
	if (!dropped) return;
	// One undo for the land and every neighbour that shared a corner it lost, so their border stays one line.
	await mr.plugin.undoGroup(`Simplified ${mr.plugin.index.get(mine.key)?.name ?? mine.key}`, async () => {
		await mr.plugin.saveTerritory(mine.key, mr.options.map, mine.n, ring);
		mine.points = ring;
		for (const a of neighbours) {
			const theirs = withoutCorners(a.points, at);
			if (theirs.length === a.points.length) continue;
			await mr.plugin.saveTerritory(a.key, mr.options.map, a.n, theirs);
			a.points = theirs;
		}
	});
	if (!quiet) new Notice(`Took ${dropped} spike${dropped === 1 ? "" : "s"} off ${mr.plugin.index.get(mine.key)?.name ?? mine.key}. Undo puts ${dropped === 1 ? "it" : "them"} back.`);
}

/**
 * Trims a thin overlap the border check found: the smaller land is cut back to the bigger one's border, so the two
 * share one line. The bigger land stays as drawn; pieces of the smaller one left on the far side are dropped when
 * they are slivers. Undo puts it back.
 */
export async function trimOverlap(mr: MapRenderer, issue: BorderIssue, mapSize: number, quiet = false) {
	const mine = mr.drawnAreas.find((a) => a.key === issue.key && a.n === issue.n);
	const other = issue.other && mr.drawnAreas.find((a) => a.key === issue.other!.key && a.n === issue.other!.n);
	if (!mine || !other) return;
	const sliver = (mapSize * mapSize) / 40000;
	const res = cutFrom(mine.points, [other.points], sliver);
	const name = mr.plugin.index.get(mine.key)?.name ?? mine.key;
	if (!res || res.ring.length < 3) {
		if (!quiet) new Notice(`Trimming ${name} would leave nothing of it: reshape it instead.`);
		return;
	}
	const ring = res.ring.map(([x, y]) => [round(x, 1), round(y, 1)] as Pt);
	await mr.plugin.saveTerritory(mine.key, mr.options.map, mine.n, ring, res.detached.map((d) => d.map(([x, y]) => [round(x, 1), round(y, 1)] as Pt)));
	// The drawn copy follows at once, so several fixes in a row see each other's results.
	mine.points = ring;
	if (!quiet) new Notice(`Trimmed ${name} to ${mr.plugin.index.get(other.key)?.name ?? other.key}'s border. Undo puts it back.`);
}

/**
 * Closes one gap the border check found: only the land's corners in the gap move, onto the
 * neighbour's border, following it between them, so the two share one line. The neighbour stays
 * as drawn, and nothing beyond the gap's width moves. Undo puts it back.
 */
export async function closeGap(mr: MapRenderer, issue: BorderIssue, quiet = false) {
	let mine = mr.drawnAreas.find((a) => a.key === issue.key && a.n === issue.n);
	let other = issue.other && mr.drawnAreas.find((a) => a.key === issue.other!.key && a.n === issue.other!.n);
	if (!mine || !other) return;
	const reach = (issue.width ?? 4) * 1.25 + 1;
	let { ring, moved } = snapToNeighbour(mine.points, other.points, reach);
	// Nothing of the one can move onto the other: try it the other way round.
	if (!moved) {
		const back = snapToNeighbour(other.points, mine.points, reach);
		if (back.moved) [mine, other, ring, moved] = [other, mine, back.ring, back.moved];
	}
	const name = mr.plugin.index.get(mine.key)?.name ?? mine.key;
	if (!moved) {
		if (!quiet) new Notice(`Nothing of ${name} lies close enough to move.`);
		return;
	}
	await mr.plugin.saveTerritory(mine.key, mr.options.map, mine.n, ring);
	// The drawn copy follows at once, so several fixes in a row see each other's results.
	mine.points = untangle(ring, 0.05);
	if (quiet) return;
	new Notice(`Closed the gap: ${moved} corner${moved === 1 ? "" : "s"} of ${name} now on the shared border. Undo puts them back.`);
	window.setTimeout(() => mr.checkPanel && void mr.checkBorders(), 600);
}

/**
 * Borders from a political map painted in flat colours: each colour found becomes one note's area
 * (matched by the note's `color:`, or picked), traced from the picture's pixels.
 */
export async function importColours(mr: MapRenderer) {
	if (!mr.isImageMap) {
		new Notice("Importing borders reads a map picture's colours, so it works on image maps.");
		return;
	}
	const mapKey = mr.options.map;
	const wait = new Notice("Reading the map's colours…", 0);
	let raster: { img: Raster; scale: number } | null = null;
	try {
		raster = await mr.loadRaster();
	} catch (err) {
		console.error("UniverseView colour import:", err);
	}
	if (!raster) {
		wait.hide();
		new Notice("Couldn't read this map picture's pixels.");
		return;
	}
	// Give the notice a frame to show before the heavy part.
	await new Promise((r) => window.setTimeout(r, 30));
	const areas = findColourAreas(raster.img, raster.scale);
	wait.hide();
	if (!areas.length) {
		new Notice(`No flat colours big enough to be ${realmsWord()} were found in this picture.`);
		return;
	}
	new ColourImportModal(mr.plugin, areas, async (rows, replace) => {
		let n = 0;
		for (const { e, area } of rows) {
			if (replace) {
				const mine = mr.areasHere(e).map((a) => a.n);
				if (mine.length) await mr.deleteAreas(e.key, mine);
			}
			const [first, ...more] = area.rings.sort((a, b) => ringArea(b) - ringArea(a));
			await mr.plugin.saveTerritory(e.key, mapKey, null, first, more);
			n++;
		}
		new Notice(`Imported borders for ${n} note${n === 1 ? "" : "s"}. Undo puts them back.`);
	}, mr.options.folder || (mapKey.includes("/") ? mapKey.split("/")[0] : undefined)).open();
}

// ---- Borders drawn from seats of power --------------------------------------------------------

/**
 * Shares the land out between the groups holding places on this map: each group's land is
 * everything nearer (over land) to its places than to anyone else's. A first draft to refine.
 */
export async function startBorders(mr: MapRenderer) {
	if (!mr.map || !mr.isImageMap) {
		new Notice("Borders from seats work on image maps (they follow the coasts in the image).");
		return;
	}
	const idx = mr.plugin.index;
	const at = mr.options.at;
	const seats: { key: string; ll: L.LatLng }[] = [];
	for (const p of idx.all("place")) {
		const ll = mr.toLatLng(p);
		if (!ll) continue;
		const c = p.cultures.find((x) => at === undefined || activeAt(x, at)) ?? (at === undefined ? p.cultures[0] : undefined);
		if (c && idx.get(c.ref.key)) seats.push({ key: c.ref.key, ll: L.latLng(ll) });
	}
	const owners = [...new Set(seats.map((s) => s.key))];
	if (owners.length < 1) {
		new Notice("No places on this map belong to a group yet. Give places `cultures: [[Realm]]` first.");
		return;
	}
	let raster: { img: Raster; scale: number } | null = null;
	try {
		raster = await mr.loadRaster();
	} catch {
		raster = null;
	}
	const map = mr.map;
	if (!raster || !map || !mr.toolLayer) {
		new Notice("Couldn't read this map image's pixels.");
		return;
	}
	mr.endMode();
	const { img, scale } = raster;
	const layer = mr.toolLayer;
	let result: { key: string; rings: Pt[][] }[] = [];
	let replace = true;
	const compute = () => {
		const seeds = seats.map((s) => {
			const [x, y] = mr.fromLatLng(s.ll);
			return { x: x / scale, y: y / scale, label: owners.indexOf(s.key) + 1 };
		});
		const labels = partitionLand(img, seeds, { tolerance: mr.fillTolerance, seal: mr.fillGaps });
		result = owners.map((key, i) => ({
			key,
			rings: labelOutlines(labels, img.width, img.height, i + 1).map((r) => simplifyRing(r, 1.2).map(([x, y]) => [round(x * scale, 1), round(y * scale, 1)] as Pt)).filter((r) => r.length >= 3),
		}));
		layer.clearLayers();
		for (const r of result) {
			const owner = idx.get(r.key)!;
			for (const ring of r.rings) {
				const poly = L.polygon(ring.map((p) => mr.pointToLatLng(p)), { className: "universeview-territory is-draft is-fill", weight: 2, fillOpacity: 0.3, interactive: false }).addTo(layer);
				(poly.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", entityColor(mr.plugin, owner));
			}
		}
	};
	const save = () => {
		const out = result.filter((r) => r.rings.length);
		mr.endMode();
		void mr.plugin.undoGroup(`Borders for ${out.length} groups`, async () => {
			for (const r of out) await mr.plugin.setAreas(r.key, mr.options.map, r.rings, replace);
		}).then(() => new Notice(`Drew borders for ${out.length} groups. Edit any of them by right-clicking; Undo puts things back.`));
	};
	mr.beginMode("borders", (evt) => {
		if (evt.key === "Escape") mr.endMode();
		else if (evt.key === "Enter") save();
		else return;
		evt.stopPropagation();
	});
	mr.showBanner(`Borders from seats: the land is shared between ${owners.length} groups by who is nearest over land`, [
		{ label: "Cancel", run: () => mr.endMode() },
		{ label: "Save", cta: true, run: save },
	], (b) => {
		const controls = el("div", { cls: "universeview-fill-controls" }, b);
		b.addClass("has-fill-controls");
		const tol = el("label", { cls: "universeview-fill-control", title: "How different a colour can be and still count as land" }, controls);
		el("span", { text: "Tolerance" }, tol);
		const range = el("input", { attr: { type: "range", min: "2", max: "60", step: "1" } }, tol);
		range.value = String(mr.fillTolerance);
		range.addEventListener("change", () => {
			mr.fillTolerance = +range.value;
			compute();
		});
		const rep = el("button", { cls: "universeview-banner-toggle is-active", text: "Replace their areas on this map", attr: { "aria-pressed": "true" } }, controls);
		rep.addEventListener("click", (evt) => {
			evt.stopPropagation();
			replace = !replace;
			rep.toggleClass("is-active", replace);
			rep.setAttribute("aria-pressed", String(replace));
		});
	});
	compute();
}

/** Land cover from the picture's colours: find each flat colour, say what it is in a review window, then add it. */
export async function importCover(mr: MapRenderer) {
	const raster = await mr.rasterForTool("Land cover from colours");
	if (!raster) return;
	new CoverImportModal(
		mr.plugin,
		async (o) => {
			await new Promise((r) => window.setTimeout(r, 30));
			return findColourAreas(o.soften ? mr.softRaster(raster.img) : raster.img, raster.scale, { tolerance: o.tolerance, keepGreys: true, minShare: 0.002 });
		},
		async (rows, replace) => {
			let cover = replace ? [] : mr.coverHere();
			for (const { kind, area } of rows) cover = applyStroke(cover, kind, area.rings, false, raster.scale * raster.scale * 24);
			await mr.saveMaking(COVER_KEY, writeCover(cover), "Land cover from the map's colours");
			new Notice(`Added land cover for ${rows.length} colour${rows.length === 1 ? "" : "s"}. Undo takes it off; the brush tidies the edges.`);
		},
	).open();
}

/**
 * Find all like this: drag a box round one symbol drawn on the map (a mountain, a tree, a castle), and every
 * place the picture shows the same is found. Untick false finds, then make them markers or land cover.
 */
export async function startSymbols(mr: MapRenderer) {
	const map = mr.map;
	if (!map || !mr.toolLayer) return;
	const raster = await mr.rasterForTool("Find all like this");
	if (!raster) return;
	mr.endMode();
	const layer = mr.toolLayer;
	const s = mr.plugin.settings;
	let box: { x: number; y: number; w: number; h: number } | undefined;
	let found: { at: Pt; on: boolean }[] = [];
	let sensitivity = s.symbolMatch ?? 75;
	let make = "cover:mountains";
	let status: HTMLElement | undefined;
	const marks = L.layerGroup().addTo(layer);
	let drag: { start: L.LatLng; rect: L.Rectangle } | undefined;
	const draw = () => {
		marks.clearLayers();
		found.forEach((f) => {
			const c = L.circleMarker(mr.pointToLatLng(f.at), { radius: 9, className: "uv-match" + (f.on ? "" : " is-off"), weight: 2 }).addTo(marks);
			c.on("click", (evt: L.LeafletMouseEvent) => {
				L.DomEvent.stop(evt);
				f.on = !f.on;
				draw();
			});
		});
		const n = found.filter((f) => f.on).length;
		status?.setText(box ? `${n} found${found.length > n ? ` (${found.length - n} left out)` : ""}` : "Drag a box round one symbol");
	};
	const run = () => {
		if (!box) return;
		const sc = raster.scale;
		const t0 = performance.now();
		const ms = matchTemplate(raster.img, { x: box.x / sc, y: box.y / sc, w: box.w / sc, h: box.h / sc }, sensitivity / 100);
		console.debug(`UniverseView: matched a ${Math.round(box.w / sc)}×${Math.round(box.h / sc)} symbol in ${Math.round(performance.now() - t0)} ms`);
		found = ms.map((m) => ({ at: [Math.round(m.at[0] * sc), Math.round(m.at[1] * sc)] as Pt, on: true }));
		if (!found.length) new Notice("Nothing like it found. Draw the box tight round one symbol, or lower the sensitivity.");
		draw();
	};
	const save = async () => {
		const pts = found.filter((f) => f.on).map((f) => f.at);
		if (!box || !pts.length) return void new Notice("Nothing to save yet.");
		const [what, kind] = make.split(":");
		if (what === "marker") {
			await mr.saveMaking(MARKERS_KEY, writeMarkers([...mr.markersHere(), ...pts.map((at) => ({ kind, at }))]), `Add ${pts.length} markers`);
			new Notice(`Added ${pts.length} marker${pts.length === 1 ? "" : "s"}. Undo takes them off.`);
		} else {
			// A circle round each symbol, joined where they crowd together: a range of peaks becomes one area.
			// Big enough for neighbours at the usual spacing to touch (capped, so a lone far symbol stays a spot).
			const size = Math.max(box.w, box.h);
			const gaps = pts.map((p) => Math.min(...pts.filter((q) => q !== p).map((q) => Math.hypot(q[0] - p[0], q[1] - p[1])))).filter(Number.isFinite).sort((a, b) => a - b);
			const r = Math.min(size * 4, Math.max(size * 1.1, (gaps[Math.floor(gaps.length / 2)] ?? 0) * 0.6));
			const shapes = pts.flatMap((p) => brushShape([p], r));
			const cover = applyStroke(mr.coverHere(), kind, shapes, false, r * r);
			await mr.saveMaking(COVER_KEY, writeCover(cover), `Land cover from ${pts.length} symbols`);
			new Notice(`Made ${COVER_KINDS.find((k) => k.id === kind)?.label.toLowerCase() ?? kind} from ${pts.length} symbol${pts.length === 1 ? "" : "s"}. The brush tidies its edges.`);
		}
		mr.endMode();
	};
	mr.beginMode("symbols", (evt) => {
		if (evt.key === "Escape") mr.endMode();
		else if (evt.key === "Enter") void save();
		else return;
		evt.stopPropagation();
	});
	map.dragging.disable();
	mr.root.addClass("is-measuring");
	mr.showBanner("Find all like this: drag a box tight round one symbol drawn on the map (a mountain, a tree, a castle) · click a find to leave it out · zoom with the wheel or the + and − buttons", [
		{ label: "Cancel", run: () => mr.endMode() },
		{ label: "Save", cta: true, run: () => void save() },
	], (b) => {
		const controls = el("div", { cls: "universeview-fill-controls" }, b);
		b.addClass("has-fill-controls");
		status = el("span", { cls: "universeview-fill-status" }, controls);
		mr.slider(controls, "Sensitivity", "Lower finds more (and more wrongly); higher only near-copies", 50, 95, sensitivity, (v) => {
			sensitivity = v;
			s.symbolMatch = v;
			mr.saveSoon();
			run();
		});
		// What the finds become: the same picture tiles as the land cover and marker tools.
		const kinds = el("div", { cls: "uv-making-kinds is-strip" }, b);
		const grids = [panelSection(kinds, "Make them land cover", "pics"), panelSection(kinds, "Or markers", "pics")];
		const tile = (grid: HTMLElement, value: string, label: string, picture: (box: HTMLElement) => void) => {
			const t = panelTile(grid, {
				picture, label, on: value === make,
				run: () => {
					make = value;
					for (const g of grids) lightTile(g, t);
				},
			});
		};
		for (const k of COVER_KINDS) tile(grids[0], `cover:${k.id}`, k.label, (box) => box.appendChild(coverSwatch(k.id)));
		for (const k of MARKER_KINDS) tile(grids[1], `marker:${k.id}`, k.label, (box) => icon(el("span", { cls: "uv-marker-badge" }, box), k.icon));
	});
	draw();
	mr.onPointer({
		down: (ll) => {
			drag = { start: ll, rect: L.rectangle(L.latLngBounds(ll, ll), { className: "universeview-erase-box", weight: 2, dashArray: "6 4", fillOpacity: 0.05, interactive: false }).addTo(layer) };
			return true;
		},
		move: (ll, _pt, _evt, pressed) => {
			if (pressed && drag) drag.rect.setBounds(L.latLngBounds(drag.start, ll));
		},
		up: (ll) => {
			if (!drag) return;
			const a = mr.fromLatLng(drag.start);
			const z = mr.fromLatLng(ll);
			drag.rect.remove();
			drag = undefined;
			const w = Math.abs(z[0] - a[0]);
			const h = Math.abs(z[1] - a[1]);
			// A click (not a box) is left to the finds' own click.
			if (w < 4 || h < 4) return;
			box = { x: Math.min(a[0], z[0]), y: Math.min(a[1], z[1]), w, h };
			run();
		},
		cancel: () => {
			drag?.rect.remove();
			drag = undefined;
		},
	});
}

/**
 * Finds the coastline: the sea is taken from the image's edge (or where you click), wave patterns
 * and labels on it are smoothed over, and every landmass is outlined. Save the outlines as areas of
 * a place or group (an island, a continent), or as lines on the map.
 */
export async function startCoast(mr: MapRenderer) {
	const raster = await mr.rasterForTool("Finding coasts");
	const map = mr.map;
	if (!raster || !map || !mr.toolLayer) return;
	mr.endMode();
	const { img, scale } = raster;
	const mapKey = mr.options.map;
	const layer = mr.toolLayer;
	const seeds: Pt[] = [];
	const opts = { tolerance: 16, smooth: 3, minIsland: Math.round((img.width * img.height) / 4000) + 20 };
	let rings: Pt[][] = [];
	let status: HTMLElement | undefined;
	const compute = () => {
		mr.root.addClass("is-busy");
		window.setTimeout(() => {
			const res = detectCoast(img, opts, seeds);
			rings = res.rings.map((r) => r.map(([x, y]) => [round(x * scale, 1), round(y * scale, 1)] as Pt));
			layer.clearLayers();
			for (const r of rings) L.polygon(r.map((p) => mr.pointToLatLng(p)), { className: "universeview-trace-coast", weight: 2.5, fillOpacity: 0.08, interactive: false }).addTo(layer);
			const sea = Math.round(res.share * 100);
			status?.setText(rings.length ? `${rings.length} landmass${rings.length === 1 ? "" : "es"} · ${sea}% sea` : "No land found: click on the sea, or raise the tolerance");
			status?.toggleClass("is-warning", !rings.length || res.share < 0.05 || res.share > 0.97);
			mr.root.removeClass("is-busy");
		}, 16);
	};
	const asAreas = () => {
		if (!rings.length) return;
		const found = [...rings];
		new EntityPickerModal(mr.plugin, ["place", "culture"], (e) => {
			mr.endMode();
			void mr.plugin.setAreas(e.key, mapKey, found, false).then(() => new Notice(`Added ${found.length} area${found.length === 1 ? "" : "s"} to ${e.name}. Undo takes ${found.length === 1 ? "it" : "them"} off.`));
		}, "Whose land is this? (an island, a continent, a realm…)").open();
	};
	const asLines = () => {
		if (!rings.length) return;
		const lines: MapNote[] = rings.map((r) => ({ kind: "line", points: writePoints([...r, r[0]]), color: "#2878b5", text: undefined }));
		mr.endMode();
		void mr.saveMapNotes([...mr.mapNotes(), ...lines], "Add coastlines").then(() => new Notice(`Drew ${lines.length} coastline${lines.length === 1 ? "" : "s"} as map lines (right-click one to label or delete it).`));
	};
	mr.beginMode("coast", (evt) => {
		if (evt.key !== "Escape") return;
		evt.stopPropagation();
		mr.endMode();
	});
	mr.showBanner("Find coasts: the sea is read from the edge of the image · click on the sea if it picked the wrong colour", [
		{ label: "Cancel", run: () => mr.endMode() },
		{ label: "Save as map lines", run: asLines },
		{ label: "Save as areas…", cta: true, run: asAreas },
	], (b) => {
		const controls = el("div", { cls: "universeview-fill-controls" }, b);
		b.addClass("has-fill-controls");
		mr.slider(controls, "Tolerance", "How different a colour can be and still count as sea", 4, 60, opts.tolerance, (v) => {
			opts.tolerance = v;
			compute();
		});
		mr.slider(controls, "Smoothing", "Waves, grid lines and labels on the sea thinner than this are ignored", 0, 8, opts.smooth, (v) => {
			opts.smooth = v;
			compute();
		});
		mr.slider(controls, "Smallest island", "Islands smaller than this (in pixels of the image) are left out", 10, 2000, opts.minIsland, (v) => {
			opts.minIsland = v;
			compute();
		});
		status = el("span", { cls: "universeview-fill-status" }, controls);
	});
	const onClick = (evt: L.LeafletMouseEvent) => {
		const [x, y] = mr.fromLatLng(evt.latlng);
		const rx = x / scale;
		const ry = y / scale;
		if (rx < 0 || ry < 0 || rx >= img.width || ry >= img.height) return;
		// A click picks the sea; clicks after the first add more seas (lakes, a second ocean).
		seeds.push([Math.floor(rx), Math.floor(ry)]);
		compute();
	};
	map.on("click", onClick);
	mr.modeCleanup.push(() => map.off("click", onClick));
	compute();
}

/**
 * Traces roads and rivers drawn in the image, so journeys and travel times follow them. By default
 * you click along a road and the line between your clicks keeps to it round bends and across
 * dashes; or, for maps whose roads have a colour of their own, one click finds the whole network.
 */
export async function startTraceLines(mr: MapRenderer) {
	const raster = await mr.rasterForTool("Tracing roads and rivers");
	const map = mr.map;
	if (!raster || !map || !mr.toolLayer) return;
	mr.endMode();
	const { img, scale } = raster;
	const mapKey = mr.options.map;
	const layer = mr.toolLayer;
	const opts = { tolerance: 12, gap: 10, minLength: 24, connected: true };
	let kind = "road";
	let network = false;
	// Lines in image pixels: finished ones, and the one being followed (with where each click's part starts).
	const done: Pt[][] = [];
	let cur: Pt[] = [];
	let curColor: [number, number, number] | null = null;
	const parts: number[] = [];
	let status: HTMLElement | undefined;
	const toMap = (l: Pt[]) => l.map(([x, y]) => mr.pointToLatLng([round(x * scale, 1), round(y * scale, 1)]));
	const lengthOf = (l: Pt[]) => l.reduce((d, p, i) => (i ? d + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0) * scale;
	const draw = (note?: string) => {
		layer.clearLayers();
		done.forEach((l, k) => {
			const pl = L.polyline(toMap(l), { className: `universeview-trace-line kind-${kind}`, weight: 4 }).addTo(layer);
			pl.bindTooltip("Click to leave this one out", { sticky: true, className: "universeview-measure-tip" });
			pl.on("click", (evt: L.LeafletMouseEvent) => {
				L.DomEvent.stop(evt);
				done.splice(k, 1);
				draw();
			});
		});
		if (cur.length) {
			L.polyline(toMap(cur), { className: `universeview-trace-line is-current kind-${kind}`, weight: 4, interactive: false }).addTo(layer);
			L.circleMarker(toMap([cur[cur.length - 1]])[0], { radius: 5, className: "universeview-trace-end", interactive: false }).addTo(layer);
		}
		const all = cur.length > 1 ? [...done, cur] : done;
		const total = all.reduce((s, l) => s + lengthOf(l), 0);
		status?.setText(note ?? (all.length ? `${all.length} line${all.length === 1 ? "" : "s"} · ${mr.formatDistance(total)}` : ""));
		status?.toggleClass("is-warning", !!note);
	};
	const finishLine = () => {
		if (cur.length > 1) done.push(simplifyOpenLine(cur));
		cur = [];
		curColor = null;
		parts.length = 0;
		draw();
	};
	const undo = () => {
		if (cur.length) {
			const from = parts.pop() ?? 0;
			cur = cur.slice(0, from);
			if (!cur.length) curColor = null;
		} else done.pop();
		draw();
	};
	const save = () => {
		finishLine();
		if (!done.length) {
			new Notice("Trace a road or river first: click on it, then along it.");
			return;
		}
		const lines = done.map((l) => l.map(([x, y]) => [round(x * scale, 1), round(y * scale, 1)] as Pt));
		new EntityPickerModal(mr.plugin, undefined, (e) => {
			const [first, ...rest] = lines;
			mr.endMode();
			void mr.plugin.saveShapes("route", e.key, mapKey, null, first, rest, kind).then(() => new Notice(`Added ${lines.length} ${ROUTE_KINDS.find(([k]) => k === kind)?.[1].toLowerCase() ?? kind}${lines.length === 1 ? "" : "s"} to ${e.name}. Undo takes ${lines.length === 1 ? "it" : "them"} off.`));
		}, "Whose routes? (a realm's roads, a region's rivers…)").open();
	};
	mr.beginMode("trace", (evt) => {
		if (evt.key === "Escape") {
			if (cur.length) finishLine();
			else mr.endMode();
		} else if (evt.key === "Enter") {
			if (cur.length) finishLine();
			else save();
		} else if (evt.key === "Backspace") undo();
		else return;
		evt.stopPropagation();
	});
	mr.root.addClass("is-filling");
	map.doubleClickZoom.disable();
	const help = () => (network
		? "Find road networks: click a road or river and every line of its colour joined to it is found · click a found line to leave it out"
		: "Trace a road or river: click on it, then click further along it, and the line keeps to it · double-click or Enter ends a line");
	mr.showBanner(help(), [
		{ label: "Undo", run: undo },
		{ label: "Cancel", run: () => mr.endMode() },
		{ label: "Save as routes…", cta: true, run: save },
	], (b) => {
		const controls = el("div", { cls: "universeview-fill-controls" }, b);
		b.addClass("has-fill-controls");
		const sel = el("select", { cls: "universeview-fill-select", attr: { "aria-label": "What kind of route" } }, controls);
		for (const [v, t] of ROUTE_KINDS) if (v !== "border") sel.add(new Option(t, v));
		sel.value = kind;
		sel.addEventListener("change", () => {
			kind = sel.value;
			draw();
		});
		mr.slider(controls, "Tolerance", "How different a colour can be and still count as the line", 4, 40, opts.tolerance, (v) => {
			opts.tolerance = v;
		});
		mr.slider(controls, "Bridge gaps", "Whole-network mode: join dashes and breaks up to this many pixels wide", 0, 20, opts.gap, (v) => {
			opts.gap = v;
		});
		const net = el("button", { cls: "universeview-banner-toggle", text: "Find the whole network", attr: { "aria-pressed": "false", title: "One click finds every line of that colour joined to it. Best when roads have a colour nothing else uses." } }, controls);
		net.addEventListener("click", (evt) => {
			evt.stopPropagation();
			finishLine();
			network = !network;
			net.toggleClass("is-active", network);
			net.setAttribute("aria-pressed", String(network));
			b.querySelector(".universeview-banner-text")?.setText(help());
		});
		status = el("span", { cls: "universeview-fill-status" }, controls);
	});
	const imagePoint = (ll: L.LatLng): Pt | null => {
		const [x, y] = mr.fromLatLng(ll);
		const p: Pt = [x / scale, y / scale];
		return p[0] < 0 || p[1] < 0 || p[0] >= img.width || p[1] >= img.height ? null : p;
	};
	const onClick = (evt: L.LeafletMouseEvent) => {
		const p = imagePoint(evt.latlng);
		if (!p) return;
		mr.root.addClass("is-busy");
		window.setTimeout(() => {
			try {
				if (network) {
					const res = detectLines(img, p, opts);
					if (!res || !res.lines.length) draw(res?.tooMuch ? "That colour covers too much of the map to be a road: lower the tolerance, or trace it click by click" : "Nothing found there: click right on a road or river");
					else {
						done.push(...res.lines);
						draw();
					}
					return;
				}
				if (!cur.length) {
					const found = lineColorAt(img, Math.round(p[0]), Math.round(p[1]));
					if (!found) {
						draw("No line there: click right on a road or river");
						return;
					}
					curColor = found.color;
					parts.push(0);
					cur = [found.at.map((v) => v + 0.5) as Pt];
				} else {
					parts.push(cur.length);
					// The colour at this click too, if it's the same line (ink can fade along a road).
					const here = lineColorAt(img, Math.round(p[0]), Math.round(p[1]))?.color;
					const near = here && Math.hypot(here[0] - curColor![0], here[1] - curColor![1], here[2] - curColor![2]) < 90 ? here : undefined;
					const seg = traceBetween(img, cur[cur.length - 1], p, curColor!, opts.tolerance, near);
					cur.push(...seg.slice(1));
				}
				draw();
			} finally {
				mr.root.removeClass("is-busy");
			}
		}, 16);
	};
	const onDbl = (evt: L.LeafletMouseEvent) => {
		L.DomEvent.stop(evt);
		finishLine();
	};
	map.on("click", onClick);
	map.on("dblclick", onDbl);
	mr.modeCleanup.push(() => {
		map.off("click", onClick);
		map.off("dblclick", onDbl);
	});
}

// ---- Journeys ---------------------------------------------------------------------------------

export function drawTrace(mr: MapRenderer) {
	const key = mr.options.trace;
	if (!key || !mr.map || !mr.layers) return;
	const idx = mr.plugin.index;
	const person = idx.get(key);
	if (!person) return;
	const stops: { ll: L.LatLngExpression; label: string; key: string; day: number }[] = [];
	const at = mr.options.at;
	const cal = mr.plugin.calendars.get(person.calendar);
	const placed = (ref?: { key: string }) => {
		const p = ref && idx.get(ref.key);
		return p && mr.toLatLng(p) ? p : undefined;
	};
	if (person.type === "object") {
		// An object's journey: where it was kept and where each holder was while holding it, up to the date shown.
		for (const s of journeyOf(idx, person)) {
			const p = placed(s.place);
			const day = s.from?.start ?? -Infinity;
			if (!p || (at !== undefined && day > at)) continue;
			stops.push({ ll: mr.toLatLng(p)!, label: `${p.name}: ${s.why}${s.from ? ` from ${formatDate(s.from, cal)}` : ""}`, key: p.key, day });
		}
	}
	// Birth and death places bracket the journey when they're known.
	const birth = person.type === "object" ? undefined : placed(person.birthPlace);
	if (birth) stops.push({ ll: mr.toLatLng(birth)!, label: `Born${person.start ? ` ${formatDate(person.start, cal)}` : ""} in ${birth.name}`, key: birth.key, day: person.start?.start ?? -Infinity });
	for (const e of person.type === "object" ? [] : idx.events(key)) {
		if (e.type !== "event" || !e.start || (at !== undefined && e.start.start > at)) continue;
		const place = e.places.map((p) => idx.get(p.key)).find((p) => p && mr.toLatLng(p));
		if (place) stops.push({ ll: mr.toLatLng(place)!, label: `${e.name} (${formatDate(e.start, mr.plugin.calendars.get(e.calendar))})`, key: e.key, day: e.start.start });
	}
	const death = person.type === "object" ? undefined : placed(person.deathPlace);
	if (death && (at === undefined || !person.end || person.end.start <= at)) {
		stops.push({ ll: mr.toLatLng(death)!, label: `Died${person.end ? ` ${formatDate(person.end, cal)}` : ""} in ${death.name}`, key: death.key, day: person.end?.start ?? Infinity });
	}
	stops.sort((a, b) => a.day - b.day);
	if (!stops.length) return;
	const color = entityColor(mr.plugin, person);
	const group = (mr.traceGroup = L.layerGroup().addTo(mr.layers));
	// Dots flowing the way the journey went: one extra path, however long the journey.
	if (stops.length > 1) L.polyline(stops.map((s) => s.ll), { className: "uv-stream", color: "currentColor", weight: 7, interactive: false }).addTo(group);
	L.polyline(stops.map((s) => s.ll), { className: "universeview-trace", color: "currentColor", weight: 3, dashArray: "6 6" }).addTo(group);
	stops.forEach((s, i) => {
		const html = el("div", { cls: "universeview-trace-stop", text: String(i + 1) });
		html.style.setProperty("--pin-color", color);
		html.style.setProperty("--i", String(i));
		L.marker(s.ll, { icon: L.divIcon({ html, className: "universeview-pin-wrap", iconSize: [0, 0] }), zIndexOffset: 1000 })
			.bindTooltip(`${i + 1}. ${s.label}`, { direction: "top", offset: [0, -10] })
			.on("click", (evt: L.LeafletMouseEvent) => openEntity(mr.plugin, s.key, evt.originalEvent))
			.addTo(group);
	});
	mr.root.style.setProperty("--trace-color", color);
}
