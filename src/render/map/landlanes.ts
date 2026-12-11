/**
 * The picked land's other lanes under its holders (time design, step 5): what it belonged to, its outlines on this
 * map and its occupations, as bars on the holders' scale. Ends drag (a shared end moves both; Alt moves one), and
 * clicking a bar goes to its start.
 */
import { Notice, TFile } from "obsidian";
import { formatDay } from "../../dates/parser";
import { landChanges } from "../../index/borderchange";
import { belongsBars, setOccupiedEnd, type Bar } from "../../index/lanes";
import { moveEnd } from "../../index/reigns";
import { occupationsByLand } from "../../index/wars";
import type { Entity } from "../../types";
import { el, openEntity } from "../common";
import type { LaneSpan } from "./holderlane";
import type { ModeHost } from "./modehost";
import { nationChangesOf, renderNationChanges } from "../../ui/nationchanges";

interface Drawn extends Bar {
	/** Moves one end to a day; `alone` is Alt held. Undefined: that end doesn't drag. */
	move?: (end: "from" | "to", day: number, alone: boolean) => void;
}

/** What each lane holds for this land. */
function lanesOf(host: ModeHost, e: Entity) {
	const plugin = host.env.plugin;
	const idx = plugin.index;
	const mr = host.env.renderer();
	const nameOf = (k?: string) => (k ? idx.get(k)?.name ?? k : undefined);
	// Belongs to: before the first change, then each change of hands.
	const events = idx.all("event").map((v) => ({ key: v.path, name: v.name, day: v.start?.start, transfers: (v.transfers ?? []).map((t) => ({ land: t.land.key, from: t.from?.key, to: t.to?.key })) }));
	const changes = landChanges(events, e.key);
	const before = plugin.realms(changes.length ? changes[0].day - 1 : host.day()).nodes.get(e.key)?.under;
	const belongs: Drawn[] = changes.length || before ? belongsBars(nameOf(before), changes.map((c) => ({ day: c.day, to: nameOf(c.to), event: c.event }))) : [];
	// Outlines on this map, oldest first.
	const outlines = (mr?.areasHere(e) ?? []).map(({ t, n }) => ({ n, from: t.fromText ?? "", to: t.toText ?? "", a: t.from?.start, b: t.to?.end }));
	outlines.sort((x, y) => (x.a ?? -Infinity) - (y.a ?? -Infinity));
	const occupied = occupationsByLand(idx).get(e.key) ?? [];
	return { belongs, outlines: outlines.some((o) => o.from || o.to) || outlines.length > 1 ? outlines : [], occupied };
}

/** Every day the lanes show, so the holders lane can share one scale with them. */
export function laneDays(host: ModeHost, e: Entity): number[] {
	const { belongs, outlines, occupied } = lanesOf(host, e);
	return [...belongs.flatMap((b) => [b.from, b.to]), ...outlines.flatMap((o) => [o.a, o.b]), ...occupied.flatMap((o) => [o.firstDay, o.lastDay])].filter((d): d is number => d !== undefined && Number.isFinite(d));
}

export function landLanes(box: HTMLElement, host: ModeHost, e: Entity, span: LaneSpan) {
	const plugin = host.env.plugin;
	const cal = plugin.calendars.get(host.env.calendar());
	const { first, last } = span;
	const precision = last - first > 365 * 30 ? "year" : "day";
	const text = (day: number) => formatDay(day, cal, precision);
	const { belongs, outlines, occupied } = lanesOf(host, e);
	const mapKey = host.env.renderer()?.options.map;

	if (belongs.length) lane(box, "Belongs to", belongs, span, host);
	if (outlines.length && mapKey) {
		lane(box, "Outline on this map", outlines.map((o, i) => ({
			label: o.from || o.to ? `${o.from || "…"} – ${o.to || "…"}` : "Always",
			from: o.a,
			to: o.b,
			move: (end, day, alone) => {
				const moved = moveEnd(outlines, i, end, text(day), alone);
				const changed = moved.filter((m, j) => m.from !== outlines[j].from || m.to !== outlines[j].to).map((m) => ({ n: m.n, from: m.from, to: m.to }));
				void plugin.areaDates(e.key, mapKey, changed, `${e.name}: outline ${end === "from" ? "starts" : "ends"} ${text(day)}`);
			},
		})), span, host);
	}
	// A nation: its lands changing hands, each linked.
	if (nationChangesOf(plugin, e.key).length) {
		el("strong", { text: "Lands gained and lost" }, el("div", { cls: "uv-reign-head" }, box));
		renderNationChanges(plugin, box, e.key, (k) => openEntity(plugin, k));
	}
	if (occupied.length) {
		lane(box, "Occupied", occupied.map((o) => ({
			label: o.by.name,
			from: o.firstDay,
			to: o.lastDay,
			source: o.event.path,
			move: (end, day) => {
				const file = plugin.app.vault.getAbstractFileByPath(o.event.path);
				if (!(file instanceof TFile)) return;
				void plugin.editFrontmatter(file, (fm) => {
					const next = setOccupiedEnd(fm.occupied, o.land.name, end, text(day));
					if (next !== undefined) fm.occupied = next;
				}, `${o.land.name}: occupation ${end === "from" ? "starts" : "ends"} ${text(day)}`).catch((err: Error) => new Notice(`Couldn't change it: ${err.message}`));
			},
		})), span, host);
	}
}

/** One lane: a title and its bars, on the shared scale. */
function lane(box: HTMLElement, title: string, bars: Drawn[], span: LaneSpan, host: ModeHost) {
	const plugin = host.env.plugin;
	const cal = plugin.calendars.get(host.env.calendar());
	const { first, last } = span;
	const pct = (day: number) => `${(((day - first) / (last - first)) * 100).toFixed(3)}%`;
	const precision = last - first > 365 * 30 ? "year" : "day";
	el("strong", { text: title }, el("div", { cls: "uv-reign-head" }, box));
	const track = el("div", { cls: "uv-reign-track" }, box);
	const lines: number[] = [];
	for (const b of bars) {
		const a = Math.max(first, b.from ?? first);
		const z = Math.min(last, b.to ?? last);
		let line = lines.findIndex((end) => end <= a);
		if (line < 0) line = lines.push(z) - 1;
		else lines[line] = z;
		const bar = el("div", { cls: "uv-reign" + (b.to === undefined ? " is-open" : ""), attr: { title: `${b.label}: ${b.from !== undefined ? formatDay(b.from, cal, precision) : "…"} – ${b.to !== undefined ? formatDay(b.to, cal, precision) : "…"}` } }, track);
		bar.style.setProperty("--at", pct(a));
		bar.style.setProperty("--len", `${((Math.max(0, z - a) / (last - first)) * 100).toFixed(3)}%`);
		bar.style.setProperty("--line", String(line));
		el("button", { cls: "uv-reign-name", text: b.label }, bar).addEventListener("click", () => {
			if (b.from !== undefined) plugin.clock.set(b.from);
		});
		if (!b.move) continue;
		for (const end of ["from", "to"] as const) {
			const grip = el("span", { cls: `uv-reign-grip is-${end}`, attr: { role: "slider", tabindex: "0", "aria-label": `${end === "from" ? "Start" : "End"} of ${b.label}. Arrow keys move it; Alt moves it alone` } }, bar);
			const dayAt = (x: number) => {
				const r = track.getBoundingClientRect();
				return Math.round(first + Math.min(1, Math.max(0, (x - r.left) / r.width)) * (last - first));
			};
			let moved: number | undefined;
			grip.addEventListener("pointerdown", (evt) => {
				evt.preventDefault();
				grip.setPointerCapture(evt.pointerId);
				moved = undefined;
			});
			grip.addEventListener("pointermove", (evt) => {
				if (!grip.hasPointerCapture(evt.pointerId)) return;
				moved = dayAt(evt.clientX);
				grip.setAttribute("data-date", formatDay(moved, cal, precision));
			});
			grip.addEventListener("pointerup", (evt) => {
				grip.removeAttribute("data-date");
				if (moved !== undefined) b.move!(end, moved, evt.altKey);
			});
			grip.addEventListener("keydown", (evt) => {
				if (evt.key !== "ArrowLeft" && evt.key !== "ArrowRight") return;
				const now = end === "from" ? b.from : b.to;
				if (now === undefined) return;
				evt.preventDefault();
				b.move!(end, now + (evt.key === "ArrowLeft" ? -(precision === "year" ? 365 : 1) : precision === "year" ? 366 : 1), evt.altKey);
			});
		}
	}
	track.style.setProperty("--lines", String(lines.length));
	const day = host.day();
	if (day !== undefined) el("div", { cls: "uv-reign-now" }, track).style.setProperty("--at", pct(day));
}
