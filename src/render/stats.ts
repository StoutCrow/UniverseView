import { Notice } from "obsidian";
import type UniverseViewPlugin from "../main";
import { aliveAt as aliveAtDate } from "../dates/at";
import type { Entity } from "../types";
import { givenNames } from "../index/names";
import { activeAt } from "../index/EntityIndex";
import { aliveRuns, livesIn, readYears, type DayRange } from "../index/lifestats";
import { clockChip, clockText } from "../ui/clockchip";
import { TextPrompt } from "../ui/TextPrompt";
import { bindHover, cultureColor, dropdown, el, emptyState, icon, iconButton, openEntity, svg } from "./common";

const YEAR = 365.25;

/** Numbers about a world, worked out from its notes. No drawing here. */
export function worldStats(plugin: UniverseViewPlugin, scope?: string, range?: DayRange) {
	const idx = plugin.index;
	const inScope = (e: Entity) => !scope || e.path.startsWith(scope + "/");
	const people = idx.all("person").filter((p) => inScope(p) && livesIn(p, range));
	const cultures = idx.all("culture").filter(inScope);
	const dated = people.filter((p) => p.start);
	const cal = plugin.calendars.get(idx.dominantCalendar(scope));
	// Time range: from the earliest birth to the latest death (or birth + 60 years).
	const lo = Math.max(range?.from ?? -Infinity, Math.min(...dated.map((p) => p.start!.start)));
	const hi = Math.min(range?.to ?? Infinity, Math.max(...dated.map((p) => p.end?.end ?? p.start!.start + 60 * YEAR)));
	const steps = 60;
	const days = Number.isFinite(lo) && hi > lo ? Array.from({ length: steps + 1 }, (_, i) => lo + ((hi - lo) * i) / steps) : [];
	const aliveAt = (p: Entity, d: number) => !!p.start && aliveAtDate(p, d) === "yes";
	const alive = days.map((d) => ({ d, n: dated.filter((p) => aliveAt(p, d)).length }));

	// Groups by recorded members alive at each step (the six biggest).
	const sizes = cultures.map((c) => ({ c, members: idx.members(c.key).map((m) => ({ p: idx.get(m.key), link: m.link })).filter((m): m is { p: Entity; link: typeof m.link } => m.p?.type === "person" && livesIn(m.p, range)) }));
	const balance = sizes
		.filter((s) => s.members.length >= 2)
		.sort((a, b) => b.members.length - a.members.length)
		.slice(0, 6)
		.map((s) => ({ key: s.c.key, name: s.c.name, color: cultureColor(plugin, s.c.key), values: days.map((d) => s.members.filter((m) => aliveAt(m.p, d) && activeAt(m.link, d) && plugin.index.existsAt(s.c, d)).length) }));

	// Average lifespan per group (only people with both dates).
	const lifespans = sizes
		.map((s) => {
			const ages = s.members.filter((m) => m.p.start && m.p.end).map((m) => (m.p.end!.start - m.p.start!.start) / YEAR);
			return { key: s.c.key, name: s.c.name, value: ages.length ? ages.reduce((a, b) => a + b, 0) / ages.length : 0, n: ages.length };
		})
		.filter((x) => x.n >= 2)
		.sort((a, b) => b.value - a.value)
		.slice(0, 8);
	const everyone = dated.filter((p) => p.end).map((p) => (p.end!.start - p.start!.start) / YEAR);
	const avgLife = everyone.length ? everyone.reduce((a, b) => a + b, 0) / everyone.length : undefined;

	const nameCounts = new Map<string, number>();
	for (const n of givenNames(people.map((p) => p.name))) nameCounts.set(n, (nameCounts.get(n) ?? 0) + 1);
	const names = [...nameCounts.entries()].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8).map(([name, value]) => ({ name, value }));

	const families = people
		.map((p) => ({ key: p.key, name: p.name, value: idx.children(p.key, false).length }))
		.filter((x) => x.value >= 2)
		.sort((a, b) => b.value - a.value || a.name.localeCompare(b.name))
		.slice(0, 8);

	return { people: people.length, cal, alive, aliveOn: (d: number) => dated.filter((p) => aliveAt(p, d)).length, balance, lifespans, avgLife, names, families };
}

const fmtYear = (plugin: UniverseViewPlugin, d: number, calId: string) => {
	const cal = plugin.calendars.get(calId);
	return cal.formatYear(cal.fromDays(d).y);
};

/** A small multi-series line chart over time with a crosshair tooltip. One y-axis, starting at zero. */
function lineChart(plugin: UniverseViewPlugin, parent: HTMLElement, calId: string, series: { name: string; color: string; values: number[] }[], days: number[], unit: string) {
	const wrap = el("div", { cls: "universeview-stat-chart" }, parent);
	const plot = el("div", { cls: "universeview-stat-plot" }, wrap);
	const legend = series.length > 1 ? el("div", { cls: "universeview-stat-legend" }, wrap) : undefined;
	for (const [i, sr] of series.entries()) {
		if (!legend) break;
		const item = el("span", { cls: "universeview-stat-legend-item" }, legend);
		el("span", { cls: "universeview-stat-swatch" }, item).style.background = sr.color;
		el("span", { text: sr.name }, item);
		// Groups can have colours close to each other: pointing at a name picks its line out.
		const pick = (on: boolean) => plot.querySelectorAll(".universeview-stat-line").forEach((l) => l.classList.toggle("is-dim", on && (l as SVGElement).dataset.series !== String(i)));
		item.addEventListener("mouseenter", () => pick(true));
		item.addEventListener("mouseleave", () => pick(false));
	}
	// Drawn at its real width, so the figures on the axes keep their size; a block in a note has no width until it is shown.
	let drawn = 0;
	const seen = new ResizeObserver(() => {
		if (drawn && !plot.isConnected) return seen.disconnect();
		const w = Math.round(plot.clientWidth);
		if (!w || w === drawn) return;
		drawn = w;
		plot.empty();
		drawLines(plugin, plot, w, calId, series, days, unit);
	});
	seen.observe(plot);
}

function drawLines(plugin: UniverseViewPlugin, wrap: HTMLElement, W: number, calId: string, series: { name: string; color: string; values: number[] }[], days: number[], unit: string) {
	const H = 200;
	const L = 34;
	const B = 22;
	const T = 8;
	const max = Math.max(1, ...series.flatMap((s) => s.values));
	// Round steps (1, 2, 5, 10…), at most five of them: "0 2 4 6", not "0 1 3 4 5".
	const unitStep = [1, 2, 5].flatMap((m) => [1, 10, 100, 1000, 10000, 100000].map((p) => m * p)).sort((a, b) => a - b).find((st) => max / st <= 5) ?? Math.ceil(max / 5);
	const nice = Math.ceil(max / unitStep) * unitStep;
	const x = (i: number) => L + ((W - L - 8) * i) / Math.max(1, days.length - 1);
	const y = (v: number) => T + (H - T - B) * (1 - v / nice);
	const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, class: "universeview-stat-svg", role: "img", "aria-label": `${series.map((x) => `${x.name}: up to ${Math.max(...x.values)} ${unit}`).join(", ")}, ${fmtYear(plugin, days[0], calId)} to ${fmtYear(plugin, days[days.length - 1], calId)}` }, wrap);
	for (let v = 0; v <= nice; v += unitStep) {
		svg("line", { x1: L, x2: W - 8, y1: y(v), y2: y(v), class: "universeview-stat-grid" }, s);
		const t = svg("text", { x: L - 6, y: y(v) + 4, "text-anchor": "end", class: "universeview-stat-tick" }, s);
		t.textContent = String(Math.round(v));
	}
	// Years on round numbers (every 25, 50, 100…), placed where they fall: not the first, middle and last step's odd years.
	const cal = plugin.calendars.get(calId);
	const first = days[0];
	const last = days[days.length - 1];
	if (days.length > 1 && last > first) {
		const y0 = cal.fromDays(first).y;
		const y1 = cal.fromDays(last).y;
		const yStep = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000].find((st) => (y1 - y0) / st <= 5) ?? Math.ceil((y1 - y0) / 5);
		const xAt = (d: number) => L + ((W - L - 8) * (d - first)) / (last - first);
		for (let yr = Math.ceil(y0 / yStep) * yStep; yr <= y1; yr += yStep) {
			const px = xAt(cal.toDays(yr, 1, 1));
			if (px < L - 1 || px > W - 8 + 1) continue;
			const anchor = px < L + 16 ? "start" : px > W - 24 ? "end" : "middle";
			svg("text", { x: px, y: H - 6, "text-anchor": anchor, class: "universeview-stat-tick" }, s).textContent = cal.formatYear(yr);
		}
	} else if (days.length) svg("text", { x: L, y: H - 6, "text-anchor": "start", class: "universeview-stat-tick" }, s).textContent = fmtYear(plugin, first, calId);
	series.forEach((sr, n) => {
		const d = aliveRuns(sr.values).map(([a, b]) => sr.values.slice(a, b + 1).map((v, i) => `${i ? "L" : "M"}${x(a + i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")).join(" ");
		const path = svg("path", { d, class: "universeview-stat-line", "data-series": n }, s);
		path.setAttribute("style", `--series: ${sr.color}`);
	});
	// The story clock's date, where it falls in these years.
	const clock = svg("line", { y1: T, y2: H - B, class: "universeview-stat-clock" }, s);
	const mark = (day: number | undefined) => {
		const inside = day !== undefined && day >= first && day <= last;
		clock.classList.toggle("is-off", !inside);
		if (!inside) return;
		const px = String(L + ((W - L - 8) * (day - first)) / Math.max(1, last - first));
		clock.setAttribute("x1", px);
		clock.setAttribute("x2", px);
	};
	mark(plugin.clock.get());
	const off = plugin.clock.on((day) => (s.isConnected ? mark(day) : off()));
	// Crosshair and tooltip.
	const cross = svg("line", { y1: T, y2: H - B, class: "universeview-stat-cross" }, s);
	const tip = el("div", { cls: "universeview-stat-tip" }, wrap);
	const hit = svg("rect", { x: L, y: T, width: W - L - 8, height: H - T - B, class: "universeview-stat-hit" }, s);
	const point = (evt: PointerEvent) => {
		const r = s.getBoundingClientRect();
		const px = ((evt.clientX - r.left) / r.width) * W;
		const i = Math.max(0, Math.min(days.length - 1, Math.round(((px - L) / (W - L - 8)) * (days.length - 1))));
		cross.setAttribute("x1", String(x(i)));
		cross.setAttribute("x2", String(x(i)));
		wrap.addClass("is-hover");
		tip.empty();
		el("div", { cls: "universeview-stat-tip-title", text: fmtYear(plugin, days[i], calId) }, tip);
		// Groups with nobody at that date are left out.
		for (const sr of series.filter((x) => series.length === 1 || x.values[i]).sort((a, b) => b.values[i] - a.values[i])) {
			const row = el("div", { cls: "universeview-stat-tip-row" }, tip);
			const sw = el("span", { cls: "universeview-stat-swatch" }, row);
			sw.style.background = sr.color;
			el("span", { text: sr.name }, row);
			el("strong", { text: String(sr.values[i]) }, row);
		}
		// Beside the line, on the side with room, never over it.
		const at = (x(i) / W) * r.width;
		tip.style.left = `${at + 12 + tip.offsetWidth <= r.width ? at + 12 : Math.max(0, at - 12 - tip.offsetWidth)}px`;
	};
	// A finger reads a date by tapping it.
	hit.addEventListener("pointermove", point);
	hit.addEventListener("pointerdown", point);
	hit.addEventListener("pointerleave", () => wrap.removeClass("is-hover"));
}

/** Horizontal bars, one hue, labelled with their values (a magnitude, not an identity). */
function barList(plugin: UniverseViewPlugin, parent: HTMLElement, rows: { name: string; value: number; key?: string }[], fmt: (v: number) => string, hoverParent: { hoverPopover: unknown } | HTMLElement) {
	const max = Math.max(1, ...rows.map((r) => r.value));
	// Bars that are all as long as each other compare nothing: the names and the value say it.
	const same = rows.every((r) => fmt(r.value) === fmt(rows[0].value));
	const list = el("div", { cls: "universeview-stat-bars" }, parent);
	for (const r of rows) {
		const row = el("div", { cls: "universeview-stat-bar-row" }, list);
		const name = el(r.key ? "a" : "span", { cls: "universeview-stat-bar-name" + (r.key ? " internal-link" : ""), text: r.name, attr: { "aria-label": `${r.name}: ${fmt(r.value)}` } }, row);
		if (r.key) {
			const key = r.key;
			name.addEventListener("click", (evt) => openEntity(plugin, key, evt as MouseEvent));
			bindHover(plugin, name, key, hoverParent);
		}
		const track = el("div", { cls: "universeview-stat-bar-track" }, row);
		if (!same) el("div", { cls: "universeview-stat-bar" }, track).style.setProperty("--uv-share", String(r.value / max));
		el("span", { cls: "universeview-stat-bar-value", text: fmt(r.value) }, track);
	}
}

/** The statistics panel: people alive over time, the balance of groups, lifespans, names, families. */
export function renderWorldStats(plugin: UniverseViewPlugin, host: HTMLElement, scope?: string, hoverParent: { hoverPopover: unknown } | HTMLElement = host, range?: DayRange) {
	host.empty();
	const st = worldStats(plugin, scope, range);
	if (!st.alive.length) {
		if (range) emptyState(host, "bar-chart-3", "Nobody in these years", "No one with a birth date lived then. Choose other years.");
		else emptyState(host, "bar-chart-3", "Not enough dates yet", "Statistics need people with birth dates.");
		return;
	}
	// Change over time first and widest, then the rankings.
	const charts = el("div", { cls: "universeview-stats-grid is-charts" }, host);
	const grid = el("div", { cls: "universeview-stats-grid" }, host);
	const panel = (title: string, sub?: string, into = grid) => {
		const p = el("section", { cls: "universeview-stat-panel" }, into);
		el("h4", { cls: "universeview-stat-title", text: title }, p);
		if (sub) el("div", { cls: "universeview-stat-sub", text: sub }, p);
		return p;
	};
	const days = st.alive.map((a) => a.d);
	const peak = st.alive.reduce((m, a) => (a.n > m.n ? a : m), st.alive[0]);
	const alive = panel("People alive", " ", charts);
	const sub = alive.querySelector<HTMLElement>(".universeview-stat-sub")!;
	// On the story clock's date when one is set, as the other views are.
	const tell = (day: number | undefined) => sub.setText([`${st.people} people recorded`, `most at once: ${peak.n}, around ${fmtYear(plugin, peak.d, st.cal.id)}`, day === undefined ? "" : `${st.aliveOn(day)} on ${clockText(plugin, day)}`].filter(Boolean).join(" · "));
	tell(plugin.clock.get());
	const off = plugin.clock.on((day) => (sub.isConnected ? tell(day) : off()));
	lineChart(plugin, alive, st.cal.id, [{ name: "People alive", color: "var(--interactive-accent)", values: st.alive.map((a) => a.n) }], days, "people");
	if (st.balance.length >= 2) lineChart(plugin, panel("Balance of groups", "Recorded members alive and belonging at each date", charts), st.cal.id, st.balance, days, "members");
	if (st.lifespans.length) barList(plugin, panel("Lifespan by group", st.avgLife ? `Everyone: ${Math.round(st.avgLife)} years on average` : undefined), st.lifespans, (v) => `${Math.round(v)} yrs`, hoverParent);
	if (st.names.length) barList(plugin, panel("Most common names"), st.names, (v) => `${v}`, hoverParent);
	if (st.families.length) barList(plugin, panel("Most children"), st.families, (v) => `${v}`, hoverParent);
}

/** What the Statistics page is showing, kept while Obsidian is open (the page is drawn anew when a note changes). */
const shown = new WeakMap<UniverseViewPlugin, { scope?: string; years?: { text: string; range: DayRange } }>();

/** The dashboard's Statistics page: the folder, the years and the story clock above the same charts the Library and notes show. */
export function renderStatsPage(plugin: UniverseViewPlugin, host: HTMLElement) {
	const state = shown.get(plugin) ?? {};
	shown.set(plugin, state);
	const bar = el("div", { cls: "uv-stats-bar" }, host);
	const body = el("div", {}, host);
	const draw = () => {
		bar.empty();
		const folders = plugin.index.topFolders();
		if (folders.length > 1) dropdown(bar, [["", "All folders"], ...folders.map((x) => [x, x] as [string, string])], state.scope ?? "", (v) => {
			state.scope = v || undefined;
			draw();
		}, "Folder");
		const years = el("button", { cls: "universeview-chip" + (state.years ? " is-active" : ""), attr: { "aria-label": "Choose the years the statistics cover" } }, bar);
		icon(el("span", { cls: "universeview-chip-icon" }, years), "calendar-range");
		el("span", { text: state.years?.text ?? "All years" }, years);
		years.addEventListener("click", () => new TextPrompt(plugin, "Show which years?", state.years?.text ?? "", (text) => {
			const range = readYears(text, (v) => plugin.parseDate(v, plugin.index.dominantCalendar(state.scope)));
			if (!range) return void new Notice("Couldn't read those years. Write them like 1480 to 1600.");
			state.years = { text, range };
			draw();
		}, "1480 to 1600", "Show").open());
		if (state.years) iconButton(bar, "x", "Show all years", () => {
			state.years = undefined;
			draw();
		});
		clockChip(bar, plugin);
		renderWorldStats(plugin, body, state.scope, body, state.years?.range);
	};
	draw();
}
