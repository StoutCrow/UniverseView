import * as L from "leaflet";
import { GROUP_KINDS } from "../houses";
import type { Entity } from "../../types";
import { motionMs } from "../../appearance";
import { bindHover, svg, el, entityColor, icon } from "../common";
import { nameAt } from "../../index/renames";
import { rankRealms, realmStats, sampleDays, sparkPath, type StatKey } from "../../index/realmstats";
import { timeBoundaries } from "../../index/timesteps";
import { drawArms, emblemOf } from "../../ui/arms";
import type { MapRenderer } from "./renderer";
import { WORLD_MAP } from "./shared";

/**
 * A small panel under the zoom buttons ranking the top realms on this map, as a strategy game does. When
 * the date changes, rows climb and fall to their new places and bars grow and shrink; each row has a
 * line of its share across the world's history, with a dot at the date on show.
 */
export function drawRanking(mr: MapRenderer) {
	const map = mr.map;
	if (!map) return;
	const o = mr.options;
	if (o.showRanking === false || o.showTerritories === false) {
		mr.ranking?.remove();
		mr.ranking = undefined;
		mr.rankingParts = undefined;
		mr.rankingSig = "";
		return;
	}
	const by: StatKey = o.rankBy ?? "area";
	const idx = mr.plugin.index;
	// Every measure reads the date only through the realm tree and the borders' dates, so the figures
	// change only on the map's change days (`mapStep`).
	const idOf = (at: number | undefined) => [o.map, by, idx.mapStep(at), idx.version].join("|");
	// Worked out again only when what it counts changes: the notes, the stretch of time, the measure.
	const sig = idOf(o.at);
	const mapKey = mr.isImageMap ? o.map : WORLD_MAP;
	const rankAt = (at: number | undefined) => {
		const id = idOf(at);
		const kept = mr.rankCache.get(id);
		if (kept) return kept;
		const tree = mr.realmTree && idx.mapStep(at) === idx.mapStep(o.at) ? mr.realmTree : mr.plugin.realms(at);
		const tops = [...tree.nodes.values()].filter((n) => n.depth === 0 && n.nature !== "region");
		const ranked = rankRealms(tops.map((n) => ({ key: n.key, stats: realmStats(mr.plugin, n.key, mapKey, at) })).filter((r) => r.stats.area > 0), by);
		if (mr.rankCache.size > 200) mr.rankCache.clear();
		mr.rankCache.set(id, ranked);
		return ranked;
	};
	if (sig === mr.rankingSig && mr.ranking) {
		// Same figures: only the dot on each line follows the date.
		mr.drawRankingHistory(rankAt);
		return;
	}
	window.clearTimeout(mr.rankingTimer);
	// Folded away: nothing to show, so nothing is worked out until it's opened again.
	if (mr.rankingCollapsed && mr.ranking) {
		mr.rankingSig = "";
		return;
	}
	// Not worked out for this stretch of time yet: done just after the map is drawn, so the map
	// (a step of the time slider, a save) never waits for the panel.
	if (!mr.rankCache.has(sig) && mr.ranking) {
		mr.rankingTimer = window.setTimeout(() => {
			if (!mr.map || mr.options !== o || idOf(o.at) !== sig) return;
			rankAt(o.at);
			mr.drawRanking();
		}, 30);
		return;
	}
	mr.rankingSig = sig;
	const ranked = rankAt(o.at).slice(0, 12);
	if (!ranked.length) {
		mr.ranking?.remove();
		mr.ranking = undefined;
		mr.rankingParts = undefined;
		return;
	}
	if (!mr.ranking || !mr.rankingParts) mr.buildRanking();
	const parts = mr.rankingParts!;
	parts.measures.querySelectorAll("button").forEach((b) => {
		b.toggleClass("is-on", b.dataset.by === by);
		b.setAttribute("aria-pressed", String(b.dataset.by === by));
	});
	// FLIP: where each row was, then put them in their new order, then slide each from there.
	const before = new Map([...parts.rows].map(([k, r]) => [k, r.row.getBoundingClientRect().top]));
	const keep = new Set(ranked.map((r) => r.key));
	for (const [k, r] of parts.rows) {
		if (keep.has(k)) continue;
		r.row.remove();
		parts.rows.delete(k);
	}
	ranked.forEach((r, i) => {
		const e = mr.plugin.index.get(r.key);
		if (!e) return;
		const parts2 = parts.rows.get(r.key) ?? mr.rankingRow(e);
		parts.rows.set(r.key, parts2);
		parts2.place.setText(String(i + 1));
		parts2.name.setText(nameAt(e, o.at));
		parts2.value.setText(r.value === undefined ? "–" : by === "area" ? `${r.share < 0.01 ? "<1" : Math.round(r.share * 100)}%` : Math.round(r.value).toLocaleString());
		parts2.value.title = by === "area" && r.stats.km2 ? `${Math.round(r.stats.km2).toLocaleString()} km²` : "";
		parts2.fill.style.setProperty("--share", `${Math.round(r.share * 100)}%`);
		parts.list.appendChild(parts2.row);
	});
	const ms = motionMs(mr.plugin.settings, 450);
	for (const [k, r] of parts.rows) {
		const was = before.get(k);
		if (was === undefined || !ms) continue;
		const dy = was - r.row.getBoundingClientRect().top;
		if (Math.abs(dy) < 1) continue;
		r.row.animate([{ transform: `translateY(${dy}px)` }, { transform: "translateY(0)" }], { duration: ms, easing: "cubic-bezier(.2,.7,.2,1)" });
	}
	mr.drawRankingHistory(rankAt);
}

/** The panel itself, once per map: its title (folds it), the measures, and an empty list. */
export function buildRanking(mr: MapRenderer) {
	const map = mr.map!;
	const o = mr.options;
	mr.ranking?.remove();
	const box = el("div", { cls: "uv-ranking universeview-scope" + (mr.rankingCollapsed ? " is-collapsed" : "") });
	L.DomEvent.disableClickPropagation(box);
	L.DomEvent.disableScrollPropagation(box);
	const head = el("button", { cls: "uv-ranking-head", attr: { "aria-expanded": String(!mr.rankingCollapsed) } }, box);
	el("span", { text: `${GROUP_KINDS.realm.label} ranking` }, head);
	icon(el("span", { cls: "uv-ranking-chev" }, head), "chevron-down");
	head.addEventListener("click", () => {
		mr.rankingCollapsed = !mr.rankingCollapsed;
		box.toggleClass("is-collapsed", mr.rankingCollapsed);
		head.setAttribute("aria-expanded", String(!mr.rankingCollapsed));
		// Not kept up to date while folded: catch up on opening.
		if (!mr.rankingCollapsed) mr.drawRanking();
	});
	const measures = el("div", { cls: "uv-ranking-by" }, box);
	for (const [k, label] of [["area", "Land"], ["population", "People living"], ["places", "Places"], ["people", "Notables"]] as [StatKey, string][]) {
		const b = el("button", { cls: "uv-ranking-measure", text: label, attr: { "data-by": k } }, measures);
		b.addEventListener("click", () => {
			o.rankBy = k;
			mr.onOptionsChange?.();
			mr.drawRanking();
		});
	}
	const list = el("ol", { cls: "uv-ranking-list" }, box);
	// Bottom left, folded to its head by default, like a strategy game's ledger button.
	const ctl = new L.Control({ position: "bottomleft" });
	ctl.onAdd = () => box;
	ctl.addTo(map);
	mr.ranking = ctl;
	mr.rankingParts = { box, list, measures, rows: new Map() };
	watchLedger(mr);
}

/** The window at the top left stops above the ranking and the key (bottom left), however far they're opened. */
export function watchLedger(mr: MapRenderer) {
	const corner = mr.root.querySelector<HTMLElement>(".leaflet-bottom.leaflet-left");
	if (!corner || mr.ledgerWatched === corner) return;
	mr.rankingObs?.disconnect();
	mr.ledgerWatched = corner;
	mr.rankingObs = new ResizeObserver(() => mr.root.setCssProps({ "--uv-ledger-h": `${Math.round(corner.offsetHeight)}px` }));
	mr.rankingObs.observe(corner);
}

/** One realm's row: place, flag or colour, name (click to go there), share-over-time line, figure, share bar. */
export function rankingRow(mr: MapRenderer, e: Entity) {
	const row = el("li", { cls: "uv-ranking-row" });
	const place = el("span", { cls: "uv-ranking-place" }, row);
	const mark = el("span", { cls: "uv-ranking-mark" }, row);
	const emblem = mr.plugin.settings.heraldryOnMap === false ? null : emblemOf(mr.plugin, e, mr.options.at);
	if (emblem) drawArms(mark, emblem, { width: 16, height: 16 });
	else mark.style.setProperty("--mark", entityColor(mr.plugin, e));
	const name = el("button", { cls: "uv-ranking-name" }, row);
	bindHover(mr.plugin, name, e.key, mr.root);
	name.addEventListener("click", () => (mr.tierBounds.has(e.key) ? mr.drillTo(e.key) : mr.focusOn(e.key)));
	const spark = el("span", { cls: "uv-ranking-spark" }, row);
	const value = el("span", { cls: "uv-ranking-value" }, row);
	const fill = el("span", { cls: "uv-ranking-fill" }, el("span", { cls: "uv-ranking-bar" }, row));
	return { row, place, name, value, fill, spark };
}

/**
 * Each row's line: its share at up to 32 days spread over the world's changes, worked out a moment
 * after the panel shows (so a step of the time slider is never held up), then kept until the map,
 * the measure or the drawing changes. The dot marks the date on show.
 */
export function drawRankingHistory(mr: MapRenderer, rankAt: (at: number | undefined) => { key: string; share: number }[]) {
	const parts = mr.rankingParts;
	if (!parts) return;
	const o = mr.options;
	// The rows shown count too: a realm that climbs into the list needs its own line (the figures themselves are in `rankCache`).
	const sig = [o.map, o.rankBy ?? "area", mr.plugin.index.version, [...parts.rows.keys()].sort().join(",")].join("|");
	const paint = () => {
		const h = mr.rankingHistory;
		if (!h || h.sig !== sig) return;
		const max = Math.max(0.01, ...[...h.shares.values()].flat());
		const i = o.at === undefined ? h.days.length - 1 : Math.max(0, h.days.findIndex((d, j) => d <= o.at! && (h.days[j + 1] === undefined || h.days[j + 1] > o.at!)));
		for (const [k, r] of parts.rows) {
			r.spark.empty();
			const values = h.shares.get(k);
			const d = values ? sparkPath(values, max, 44, 14) : "";
			if (!d) continue;
			const s = svg("svg", { viewBox: "0 0 44 14", width: 44, height: 14, "aria-hidden": "true" }, r.spark);
			svg("path", { d, class: "uv-ranking-line" }, s);
			if (values && i >= 0) svg("circle", { cx: ((i * 44) / Math.max(1, values.length - 1)).toFixed(1), cy: (14 - (Math.max(0, values[i]) / max) * 13 - 0.5).toFixed(1), r: 1.8, class: "uv-ranking-dot" }, s);
		}
	};
	if (mr.rankingHistory?.sig === sig) return paint();
	window.clearTimeout(mr.rankingHistoryTimer);
	mr.rankingHistoryTimer = window.setTimeout(() => {
		if (!mr.rankingParts) return;
		const days = sampleDays(timeBoundaries(mr.plugin.index.all().filter((e) => e.territories.length)), 32);
		if (days.length < 2) return;
		const shares = new Map<string, number[]>([...parts.rows.keys()].map((k) => [k, []]));
		for (const day of days) {
			const at = new Map(rankAt(day).map((r) => [r.key, r.share]));
			for (const [k, list] of shares) list.push(at.get(k) ?? 0);
		}
		mr.rankingHistory = { sig, days, shares };
		paint();
	}, 120);
}
