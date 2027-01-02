import * as L from "leaflet";
import { Notice, debounce } from "obsidian";
import { simplifyShared } from "../../../index/simplify";
import { MOD_KEY, el, entityColor } from "../../common";
import { Pt } from "../../fill";
import type { MapRenderer } from "../renderer";
import { SnapAt, round } from "../shared";

function segmentDistance(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
	const dx = bx - ax;
	const dy = by - ay;
	const t = dx || dy ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) : 0;
	return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/**
 * Simplify, tried on first: corners within a few screen pixels of the line through their neighbours go, shown over
 * the old outline (dashed) as you move the strength, and nothing is saved until Apply. One area (its neighbours'
 * shared corners go with it, so borders stay matched), or every area on the map at once, which is what speeds up a
 * map weighed down by detail.
 */
export function startSimplify(mr: MapRenderer, ownerKey: string, n: number) {
	const map = mr.map;
	const owner = mr.plugin.index.get(ownerKey);
	const area = owner && mr.areasHere(owner).find((a) => a.n === n);
	if (!map || !owner || !area || !mr.toolLayer) return;
	mr.endMode();
	const layer = mr.toolLayer;
	const before = area.t.points as Pt[];
	const k = mr.unitsPerPx(map.getCenter());
	let px = mr.plugin.settings.simplifyPx ?? 3;
	let all = false;
	const pool = mr.drawnAreas.map((a) => ({ key: a.key, n: a.n, points: a.points }));
	let me = pool.findIndex((a) => a.key === ownerKey && a.n === n);
	if (me < 0) {
		pool.push({ key: ownerKey, n, points: before });
		me = pool.length - 1;
	}
	/** Each area that would change, with its new ring. Areas are taken one after another, each seeing what the last left. */
	const compute = () => {
		const work = pool.map((a) => a.points);
		for (const i of all ? pool.map((_, j) => j) : [me]) {
			const rest = pool.map((_, j) => j).filter((j) => j !== i);
			const res = simplifyShared(work[i], rest.map((j) => work[j]), px * k);
			work[i] = res.ring;
			res.others.forEach((o, x) => {
				if (o) work[rest[x]] = o;
			});
		}
		return pool.map((a, i) => ({ key: a.key, n: a.n, before: a.points, ring: work[i] })).filter((p) => p.ring !== p.before);
	};
	let plan = compute();
	const preview = L.layerGroup().addTo(layer);
	const count = el("span", { cls: "uv-simplify-count" });
	const redraw = () => {
		plan = compute();
		preview.clearLayers();
		if (!all) L.polygon(before.map((p) => mr.pointToLatLng(p)), { className: "uv-simplify-orig", fill: false, interactive: false }).addTo(preview);
		for (const p of plan) {
			const shape = L.polygon(p.ring.map((q) => mr.pointToLatLng(q)), { className: "universeview-territory is-draft", weight: 2, fillOpacity: 0.2, interactive: false }).addTo(preview);
			const ent = mr.plugin.index.get(p.key);
			if (ent) (shape.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", entityColor(mr.plugin, ent));
			// Its corners, so it's clear how few are left to edit (one area; on a whole map they would be a crowd).
			if (!all && p.key === ownerKey && p.n === n) for (const q of p.ring) L.circleMarker(mr.pointToLatLng(q), { radius: 3, className: "uv-simplify-corner", interactive: false }).addTo(preview);
		}
		const was = plan.reduce((s, p) => s + p.before.length, 0);
		const now = plan.reduce((s, p) => s + p.ring.length, 0);
		count.setText(
			!plan.length
				? "Nothing to simplify at this strength"
				: all
					? `${plan.length} area${plan.length === 1 ? "" : "s"} · ${was} → ${now} corners`
					: `${before.length} → ${plan.find((p) => p.key === ownerKey && p.n === n)?.ring.length ?? before.length} corners${plan.length > 1 ? ` · ${plan.length - 1} neighbour${plan.length === 2 ? "" : "s"} matched` : ""}`,
		);
	};
	const slow = debounce(redraw, 120, true);
	const done = async () => {
		if (!plan.length) return mr.endMode();
		mr.endMode();
		const r = (p: Pt[]) => p.map(([x, y]) => [round(x, 1), round(y, 1)] as Pt);
		const was = plan.reduce((s, p) => s + p.before.length, 0);
		const now = plan.reduce((s, p) => s + p.ring.length, 0);
		for (const p of plan) await mr.plugin.saveShapes("territory", p.key, mr.options.map, p.n, r(p.ring));
		new Notice(all ? `Simplified ${plan.length} area${plan.length === 1 ? "" : "s"}: ${was} → ${now} corners. Undo puts them back.` : `Simplified ${owner.name}: ${before.length} → ${plan.find((p) => p.key === ownerKey && p.n === n)?.ring.length ?? before.length} corners. Undo puts it back.`);
	};
	mr.beginMode("simplify", (evt) => {
		if (evt.key === "Escape") mr.endMode();
		else if (evt.key === "Enter") void done();
		else return;
		evt.stopPropagation();
	});
	mr.showBanner(`Trying out simplify on ${owner.name}: corners that barely change the border go, real detail such as a coast stays · the old outline stays dashed · nothing is saved until Apply`, [
		{ label: "Cancel", run: () => mr.endMode() },
		{ label: "Apply", cta: true, run: () => void done() },
	], (b) => {
		const controls = el("div", { cls: "universeview-fill-controls" }, b);
		b.addClass("has-fill-controls");
		mr.slider(controls, "Strength", "How far off the line, in screen pixels, a corner may sit and still go", 1, 15, px, (v) => {
			px = v;
			mr.plugin.settings.simplifyPx = v;
			mr.saveSoon();
			if (all) slow();
			else redraw();
		});
		controls.appendChild(count);
		mr.brushSwitch(b, "Every area on this map", "Try the same strength on every area at once, shared borders kept matched", false, (v) => {
			all = v;
			redraw();
		});
	});
	redraw();
}

/**
 * Fewer corners in a ring about to be saved, by the "Simplify as I draw" strength (fill, brush and expand). Corners
 * a neighbour shares stay, so no border is left parted from its neighbour.
 */
export function tidyRingFor(mr: MapRenderer, ring: Pt[], own?: { key: string; n: number }): Pt[] {
	const px = mr.plugin.settings.makeSimplifyPx ?? 2;
	if (px <= 0 || ring.length <= 6 || !mr.map) return ring;
	const others = mr.drawnAreas.filter((a) => !(own && a.key === own.key && a.n === own.n)).map((a) => a.points);
	const out = simplifyShared(ring, others, px * mr.unitsPerPx(mr.map.getCenter()), true).ring;
	return out.length >= 3 ? out : ring;
}

/** The "Simplify as I draw" slider for a drawing tool's banner. */
export function makeSimplifySlider(mr: MapRenderer, controls: HTMLElement, onChange?: () => void) {
	mr.slider(controls, "Simplify", "Fewer corners in what you draw, so borders stay light: how far off the line, in screen pixels, a corner may sit and be dropped. 0 keeps every corner.", 0, 12, mr.plugin.settings.makeSimplifyPx ?? 2, (v) => {
		mr.plugin.settings.makeSimplifyPx = v;
		mr.saveSoon();
		onChange?.();
	});
}

/** Drag the corners of an existing area; click a midpoint to add a corner, right-click a corner to remove it. */
/**
 * Edit a shape's corners: a note's area or route, or (with `line`) any line drawn on the map, such
 * as a coastline, which saves through its own callback.
 */
export function startEdit(mr: MapRenderer, ownerKey: string, n: number, what: "territory" | "route" = "territory", line?: { name: string; points: Pt[]; color: string; save: (points: Pt[]) => Promise<void> }) {
	const map = mr.map;
	const owner = line ? undefined : mr.plugin.index.get(ownerKey);
	const area = owner && mr.areasHere(owner, what).find((a) => a.n === n);
	if (!map || (!line && (!owner || !area)) || !mr.toolLayer) return;
	mr.endMode();
	const isRoute = !!line || what === "route";
	const name = line?.name ?? owner!.name;
	const color = line?.color ?? entityColor(mr.plugin, owner!);
	const pts = (line?.points ?? area!.t.points).map((p) => mr.pointToLatLng(p));
	const layer = mr.toolLayer;
	const shape = (isRoute
		? L.polyline(pts, { className: line ? "universeview-map-line is-draft" : `universeview-route kind-${area!.t.kind ?? "road"} is-draft`, weight: 4 })
		: L.polygon(pts, { className: "universeview-territory is-draft", weight: 2, fillOpacity: 0.2 })) as unknown as L.Polyline;
	shape.addTo(layer);
	(shape.getElement() as HTMLElement | undefined)?.style.setProperty("--route-color", color);
	(shape.getElement() as HTMLElement | undefined)?.style.setProperty("--note-color", color);
	const handles = L.layerGroup().addTo(layer);
	const targets = isRoute ? [] : mr.snapTargets({ key: owner!.key, n });
	const ghost = mr.snapGhost(layer);
	// Corners several are moved at once: Shift-click to pick them, then drag any one of them.
	const selected = new Set<number>();
	// Shared borders: a neighbour's corner sitting on one of these moves with it (unless turned off).
	let together = mr.plugin.settings.moveSharedBorders !== false;
	const neighbours = new Map<string, { key: string; n: number; pts: L.LatLng[]; poly?: L.Polygon; moved: boolean }>();
	const linked = new Map<number, { area: string; j: number }[]>();
	if (!isRoute) {
		// The same spot in the note's own numbers (not merely close on screen, which zoomed out is everything).
		const mine = area!.t.points;
		const eps = mr.isImageMap ? 0.75 : 1e-6;
		for (const a of mr.drawnAreas) {
			if (a.key === owner!.key && a.n === n) continue;
			const id = `${a.key}|${a.n}`;
			const theirs = a.points.map((q) => mr.pointToLatLng(q));
			a.points.forEach((q, j) => {
				const i = mine.findIndex((m) => Math.abs(m[0] - q[0]) <= eps && Math.abs(m[1] - q[1]) <= eps);
				if (i < 0) return;
				if (!neighbours.has(id)) neighbours.set(id, { key: a.key, n: a.n, pts: theirs, poly: mr.areaPolys.find((x) => x.points === a.points)?.poly, moved: false });
				linked.set(i, [...(linked.get(i) ?? []), { area: id, j }]);
			});
		}
	}
	/** After a corner is added (+1 at i) or removed (-1 at i): the picked and shared corners keep their places. */
	const reindex = (at: number, delta: 1 | -1) => {
		const shift = (k: number) => (k >= at ? k + delta : k);
		const sel = [...selected].filter((k) => !(delta < 0 && k === at)).map(shift);
		selected.clear();
		sel.forEach((k) => selected.add(k));
		const links = [...linked].filter(([k]) => !(delta < 0 && k === at)).map(([k, v]) => [shift(k), v] as const);
		linked.clear();
		for (const [k, v] of links) linked.set(k, v);
	};
	/** Moves corner i (and, with it, the neighbours' corners on it) to a position. */
	const moveCorner = (i: number, to: L.LatLng) => {
		pts[i] = to;
		if (!together) return;
		for (const l of linked.get(i) ?? []) {
			const nb = neighbours.get(l.area)!;
			nb.pts[l.j] = to;
			nb.moved = true;
			nb.poly?.setLatLngs(nb.pts);
		}
	};
	// ---- Shared corners: adding, removing and joining corners keeps neighbours' borders matched ----
	const targetAreas = isRoute ? [] : mr.drawnAreas.filter((a) => !(a.key === owner!.key && a.n === n));
	const ensureNeighbour = (a: { key: string; n: number; points: Pt[] }) => {
		const id = `${a.key}|${a.n}`;
		let nb = neighbours.get(id);
		if (!nb) {
			nb = { key: a.key, n: a.n, pts: a.points.map((q) => mr.pointToLatLng(q)), poly: mr.areaPolys.find((x) => x.points === a.points)?.poly, moved: false };
			neighbours.set(id, nb);
		}
		return { id, nb };
	};
	/** A neighbour gained (+1) or lost (-1) a corner at j: every link into it past there moves along. */
	const shiftLinks = (id: string, j: number, delta: 1 | -1) => {
		for (const list of linked.values()) for (const l of list) if (l.area === id && (delta > 0 ? l.j >= j : l.j > j)) l.j += delta;
	};
	const px = (ll: L.LatLng) => map.latLngToContainerPoint(ll);
	/** Puts a new corner at `at` in this shape; where both ends of that edge are corners a neighbour shares, it gets the corner too. */
	const insertCorner = (at: number, ll: L.LatLng) => {
		const count = pts.length;
		const la = linked.get((at - 1 + count) % count) ?? [];
		const lb = linked.get(at % count) ?? [];
		pts.splice(at, 0, ll);
		reindex(at, 1);
		if (!together) return;
		for (const x of la) {
			const y = lb.find((l) => l.area === x.area);
			const nb = neighbours.get(x.area);
			if (!y || !nb) continue;
			const m = nb.pts.length;
			const ins = y.j === (x.j + 1) % m ? x.j + 1 : x.j === (y.j + 1) % m ? y.j + 1 : -1;
			if (ins < 0) continue;
			nb.pts.splice(ins, 0, ll);
			shiftLinks(x.area, ins, 1);
			linked.set(at, [...(linked.get(at) ?? []), { area: x.area, j: ins }]);
			nb.moved = true;
			nb.poly?.setLatLngs(nb.pts);
		}
	};
	/** Takes a corner out of this shape, and out of the neighbours that share it (so the border stays matched). */
	const removeCorner = (i: number): boolean => {
		if (pts.length <= (isRoute ? 2 : 3)) return false;
		if (together) {
			for (const l of linked.get(i) ?? []) {
				const nb = neighbours.get(l.area);
				if (!nb || nb.pts.length <= 3) continue;
				nb.pts.splice(l.j, 1);
				shiftLinks(l.area, l.j, -1);
				nb.moved = true;
				nb.poly?.setLatLngs(nb.pts);
			}
		}
		pts.splice(i, 1);
		reindex(i, -1);
		return true;
	};
	/** A corner dropped on a neighbour's corner or border becomes shared with it (the border gets the corner too). */
	const joinTo = (i: number, s: SnapAt | null) => {
		if (!together || !s || s.shape === undefined || (s.kind !== "vertex" && s.kind !== "edge")) return;
		const a = targetAreas[s.shape];
		if (!a) return;
		const { id, nb } = ensureNeighbour(a);
		if ((linked.get(i) ?? []).some((l) => l.area === id)) return;
		const here = px(pts[i]);
		const dist = (q: L.LatLng) => Math.hypot(px(q).x - here.x, px(q).y - here.y);
		if (s.kind === "vertex") {
			let best = -1;
			nb.pts.forEach((q, j) => {
				if (dist(q) < 2 && (best < 0 || dist(q) < dist(nb.pts[best]))) best = j;
			});
			if (best >= 0) linked.set(i, [...(linked.get(i) ?? []), { area: id, j: best }]);
			return;
		}
		let at = -1;
		let bestD = 14;
		for (let x = 0; x < nb.pts.length; x++) {
			const p = px(nb.pts[x]);
			const q = px(nb.pts[(x + 1) % nb.pts.length]);
			const d = segmentDistance(here.x, here.y, p.x, p.y, q.x, q.y);
			if (d < bestD) [at, bestD] = [x, d];
		}
		if (at < 0) return;
		nb.pts.splice(at + 1, 0, pts[i]);
		shiftLinks(id, at + 1, 1);
		linked.set(i, [...(linked.get(i) ?? []), { area: id, j: at + 1 }]);
		nb.moved = true;
		nb.poly?.setLatLngs(nb.pts);
	};
	// ---- Undo and redo while editing ----
	type EditState = { pts: L.LatLng[]; nbs: [string, L.LatLng[], boolean][]; linked: [number, { area: string; j: number }[]][] };
	const take = (): EditState => ({
		pts: [...pts],
		nbs: [...neighbours].map(([id, nb]) => [id, [...nb.pts], nb.moved]),
		linked: [...linked].map(([k, v]) => [k, v.map((l) => ({ ...l }))]),
	});
	const put = (s: EditState) => {
		pts.splice(0, pts.length, ...s.pts);
		for (const [id, nb] of neighbours) {
			if (!s.nbs.some(([i]) => i === id)) {
				const a = mr.drawnAreas.find((x) => `${x.key}|${x.n}` === id);
				if (a) nb.pts = a.points.map((q) => mr.pointToLatLng(q));
				nb.moved = false;
				nb.poly?.setLatLngs(nb.pts);
			}
		}
		for (const [id, p, moved] of s.nbs) {
			const a = mr.drawnAreas.find((x) => `${x.key}|${x.n}` === id);
			const nb = neighbours.get(id) ?? (a ? ensureNeighbour(a).nb : undefined);
			if (!nb) continue;
			nb.pts = [...p];
			nb.moved = moved;
			nb.poly?.setLatLngs(nb.pts);
		}
		linked.clear();
		for (const [k, v] of s.linked) linked.set(k, v.map((l) => ({ ...l })));
		selected.clear();
	};
	const initial = take();
	const past: EditState[] = [];
	const future: EditState[] = [];
	const record = () => {
		past.push(take());
		if (past.length > 100) past.shift();
		future.length = 0;
	};
	const undo = () => {
		const s = past.pop();
		if (!s) return;
		future.push(take());
		put(s);
		redraw();
	};
	const redo = () => {
		const s = future.pop();
		if (!s) return;
		past.push(take());
		put(s);
		redraw();
	};
	const reset = () => {
		if (!past.length) return;
		record();
		put(initial);
		redraw();
	};
	let hovered = -1;
	let lastNudge = 0;
	/** Moves the picked corners (or the one under the pointer) by screen pixels. */
	const nudge = (dx: number, dy: number) => {
		const which = selected.size ? [...selected] : hovered >= 0 ? [hovered] : [];
		if (!which.length) return false;
		if (Date.now() - lastNudge > 700) record();
		lastNudge = Date.now();
		for (const k of which) {
			const p = px(pts[k]);
			moveCorner(k, map.containerPointToLatLng(L.point(p.x + dx, p.y + dy)));
		}
		place(which);
		return true;
	};
	const removePicked = () => {
		const which = selected.size ? [...selected] : hovered >= 0 ? [hovered] : [];
		if (!which.length) return false;
		record();
		for (const k of which.sort((a, b) => b - a)) removeCorner(k);
		hovered = -1;
		redraw();
		return true;
	};
	const save = () => {
		const points = pts.map((ll) => mr.fromLatLng(ll));
		mr.endMode();
		if (line) {
			void line.save(points).then(() => new Notice(`Saved ${name}`));
			return;
		}
		void (async () => {
			await mr.plugin.saveShapes(what, owner!.key, mr.options.map, n, points);
			const moved = [...neighbours.values()].filter((nb) => nb.moved);
			for (const nb of moved) await mr.plugin.saveShapes("territory", nb.key, mr.options.map, nb.n, nb.pts.map((ll) => mr.fromLatLng(ll)));
			new Notice(`Saved ${name}'s ${isRoute ? "route" : "area"}${moved.length ? ` and the shared border with ${moved.map((nb) => mr.plugin.index.get(nb.key)?.name).filter(Boolean).join(", ")}` : ""}`);
		})();
	};
	/** The neighbours that move with this border are outlined, and the switch names them, so it is clear what a drag will touch. */
	let sharedText: HTMLElement | undefined;
	const markLinked = () => {
		const names: string[] = [];
		for (const [id, nb] of neighbours) {
			const on = together && [...linked.values()].some((list) => list.some((l) => l.area === id));
			(nb.poly?.getElement() as SVGElement | undefined)?.classList.toggle("is-linked", on);
			const nm = mr.plugin.index.get(nb.key)?.name;
			if (on && nm && !names.includes(nm)) names.push(nm);
		}
		sharedText?.setText(names.length ? `Shared borders move with ${names.slice(0, 3).join(", ")}${names.length > 3 ? ` +${names.length - 3}` : ""}` : "No shared borders here");
	};
	mr.modeCleanup.push(() => {
		for (const nb of neighbours.values()) (nb.poly?.getElement() as SVGElement | undefined)?.classList.remove("is-linked");
	});
	/** The handles as drawn, by corner: moving corners moves theirs only, as building a detailed border's again stalls. */
	let corners: L.Marker[] = [];
	let mids: (L.Marker | undefined)[] = [];
	const midpoint = (i: number) => {
		const [a, b] = [pts[i], pts[(i + 1) % pts.length]];
		return L.latLng((a.lat + b.lat) / 2, (a.lng + b.lng) / 2);
	};
	const place = (moved: readonly number[]) => {
		markLinked();
		shape.setLatLngs(pts);
		for (const i of moved) {
			corners[i]?.setLatLng(pts[i]);
			(corners[i]?.getElement()?.firstElementChild as HTMLElement | null)?.classList.toggle("is-shared", together && linked.has(i));
			for (const k of [i, (i - 1 + pts.length) % pts.length]) mids[k]?.setLatLng(midpoint(k));
		}
	};
	const redraw = () => {
		markLinked();
		shape.setLatLngs(pts);
		(shape.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", color);
		handles.clearLayers();
		corners = [];
		mids = [];
		pts.forEach((p, i) => {
			const d = el("div", { cls: "universeview-vertex is-handle" + (selected.has(i) ? " is-selected" : "") + (together && linked.has(i) ? " is-shared" : "") });
			d.style.setProperty("--terr-color", color);
			const h = L.marker(p, { icon: L.divIcon({ html: d, className: "universeview-vertex-wrap", iconSize: [0, 0] }), draggable: true }).addTo(handles);
			corners[i] = h;
			h.on("click", (evt: L.LeafletMouseEvent) => {
				if (!evt.originalEvent.shiftKey) return;
				L.DomEvent.stop(evt);
				if (selected.has(i)) selected.delete(i);
				else selected.add(i);
				redraw();
			});
			let start: L.LatLng | undefined;
			let starts: Map<number, L.LatLng> | undefined;
			let snappedTo: SnapAt | null = null;
			h.on("mouseover", () => (hovered = i));
			h.on("mouseout", () => {
				if (hovered === i) hovered = -1;
			});
			h.on("dragstart", () => {
				record();
				snappedTo = null;
				start = pts[i];
				starts = selected.has(i) ? new Map([...selected].map((k) => [k, pts[k]])) : undefined;
			});
			h.on("drag", (evt: L.LeafletEvent) => {
				// Several picked: they all move by the same amount, without snapping.
				if (starts && start) {
					const dLat = h.getLatLng().lat - start.lat;
					const dLng = h.getLatLng().lng - start.lng;
					for (const [k, s0] of starts) moveCorner(k, L.latLng(s0.lat + dLat, s0.lng + dLng));
					shape.setLatLngs(pts);
					return;
				}
				const s = mr.snapLatLng(h.getLatLng(), targets, (evt as L.LeafletEvent & { originalEvent?: MouseEvent }).originalEvent, !isRoute);
				ghost(s);
				snappedTo = s;
				if (s) h.setLatLng(s.ll);
				moveCorner(i, h.getLatLng());
				shape.setLatLngs(pts);
			});
			h.on("dragend", () => {
				ghost(null);
				if (!starts) joinTo(i, snappedTo);
				place(starts ? [...starts.keys()] : [i]);
			});
			h.on("contextmenu", (evt: L.LeafletMouseEvent) => {
				L.DomEvent.stop(evt);
				if (pts.length <= (isRoute ? 2 : 3)) return;
				record();
				removeCorner(i);
				redraw();
			});
			// A route has no segment from its last point back to the first.
			if (isRoute && i === pts.length - 1) return;
			// Midpoint: click to insert a corner.
			const md = el("div", { cls: "universeview-vertex is-mid" });
			md.style.setProperty("--terr-color", color);
			mids[i] = L.marker(midpoint(i), { icon: L.divIcon({ html: md, className: "universeview-vertex-wrap", iconSize: [0, 0] }) })
				.on("click", (evt: L.LeafletMouseEvent) => {
					L.DomEvent.stop(evt);
					record();
					insertCorner(i + 1, midpoint(i));
					redraw();
				})
				.addTo(handles);
		});
	};
	mr.beginMode("edit", (evt) => {
		const mod = evt.ctrlKey || evt.metaKey;
		const step = evt.shiftKey ? 10 : 1;
		if (evt.key === "Escape") mr.endMode();
		else if (evt.key === "Enter") save();
		else if (mod && evt.key.toLowerCase() === "z") (evt.shiftKey ? redo : undo)();
		else if (mod && evt.key.toLowerCase() === "y") redo();
		else if (evt.key === "Delete" || evt.key === "Backspace") {
			if (!removePicked()) return;
		} else if (evt.key.startsWith("Arrow")) {
			const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[evt.key] ?? [0, 0];
			if (!nudge(d[0], d[1])) return;
		} else return;
		evt.preventDefault();
		evt.stopPropagation();
	});
	mr.root.addClass("is-editing");
	// Double-click the border to add a corner right there (shared with a neighbour where the border is shared).
	shape.on("dblclick", (evt: L.LeafletMouseEvent) => {
		const c = map.latLngToContainerPoint(evt.latlng);
		let at = -1;
		let bestD = 12;
		let proj: L.LatLng | undefined;
		const last = isRoute ? pts.length - 1 : pts.length;
		for (let x = 0; x < last; x++) {
			const a = px(pts[x]);
			const b = px(pts[(x + 1) % pts.length]);
			const d = segmentDistance(c.x, c.y, a.x, a.y, b.x, b.y);
			if (d >= bestD) continue;
			const len2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1;
			const t = Math.max(0, Math.min(1, ((c.x - a.x) * (b.x - a.x) + (c.y - a.y) * (b.y - a.y)) / len2));
			[at, bestD, proj] = [x, d, map.containerPointToLatLng(L.point(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t))];
		}
		if (at < 0 || !proj) return;
		L.DomEvent.stop(evt);
		record();
		insertCorner(at + 1, proj);
		redraw();
	});
	const buttons: { label: string; cta?: boolean; run: () => void }[] = [
		{ label: "Undo", run: undo },
		{ label: "Redo", run: redo },
		{ label: "Reset", run: reset },
		{ label: "Cancel", run: () => mr.endMode() },
		{ label: "Save", cta: true, run: save },
	];
	// Shared borders move together by default; a neighbour's corners can be left where they are.
	// Shared borders move together by default: a switch leaves the neighbours' corners where they are.
	const sharedSwitch = (b: HTMLElement) => {
		if (isRoute) return;
		const sw = el("label", { cls: "uv-banner-switch", attr: { "aria-label": "Corners shared with a neighbour move both borders" } }, b);
		const box = el("input", { attr: { type: "checkbox" } }, sw);
		box.checked = together;
		el("span", { cls: "uv-banner-switch-track" }, sw);
		sharedText = el("span", { cls: "uv-banner-switch-text", text: "Shared borders" }, sw);
		box.addEventListener("change", () => {
			together = box.checked;
			mr.plugin.settings.moveSharedBorders = together ? undefined : false;
			mr.saveSoon();
			redraw();
		});
	};
	mr.showBanner(isRoute
		? `Editing ${line ? name : `${name}'s route`}: drag a point · click a + to add one · right-click removes · ${MOD_KEY}+Z undoes`
			: `Editing ${name}: drag a corner · click a + to add one · right-click removes · Shift-click picks several · ${MOD_KEY}+Z undoes`, buttons, (b) => {
		sharedSwitch(b);
		if (!isRoute) mr.waterSwitch(b);
	});
	if (!isRoute) mr.prepareWater();
	redraw();
}
