/** Who held the picked land or group, as bars along time under the map: drag their ends, add, remove. */
import { Notice, TFile } from "obsidian";
import { formatDay } from "../../dates/parser";
import { holdersProperty } from "../../index/periods";
import { addReign, addReigns, fixReign, moveEnd, parseReignList, readReigns, reignProblems, removeReign, writeReigns, type Reign } from "../../index/reigns";
import { nextHeir } from "../../index/succession";
import { kinGraph } from "../../ui/people";
import { toolSheet } from "../../ui/toolsheet";
import { EntityPickerModal } from "../../ui/suggest";
import type { Entity } from "../../types";
import { el, icon } from "../common";
import type { ModeHost } from "./modehost";

/** The stretch of days the lanes share, so the holders and the other lanes line up. */
export interface LaneSpan { first: number; last: number }

/** Draws the holders lane; `extra` are the other lanes' days, so all share one scale (returned). */
export function holderLane(box: HTMLElement, host: ModeHost, e: Entity, extra: number[] = []): LaneSpan {
	const plugin = host.env.plugin;
	const cal = plugin.calendars.get(host.env.calendar());
	const read = (s: string) => plugin.parseDate(s, cal.id);
	const rows = readReigns(holdersProperty(e.props), read);
	// Holders written on the person's own note ("[[Kingdom of England]] (king, 1509 – 1547)"): shown, but edited there.
	const told = (e.holders ?? []).filter((h) => h.ref.inferred);

	const save = (change: (rows: Reign[]) => Reign[], label: string) => {
		const file = plugin.app.vault.getAbstractFileByPath(e.path);
		if (!(file instanceof TFile)) return;
		void plugin.editFrontmatter(file, (fm) => {
			// Written back where the note already keeps them.
			const key = "holders" in fm ? "holders" : "title-holders" in fm ? "title-holders" : holdersProperty(fm) !== undefined ? "succession" : "holders";
			const next = writeReigns(change(readReigns(holdersProperty(fm), read)));
			if (next === undefined) delete fm[key];
			else fm[key] = next;
		}, label).catch((err: Error) => new Notice(`Couldn't change the holders: ${err.message}`));
	};

	const today = plugin.todayFor(e.path, cal.id);
	const days = [...rows.flatMap((r) => [r.from ? read(r.from)?.start : undefined, r.to ? read(r.to)?.end : undefined]), ...told.flatMap((h) => [h.from?.start, h.to?.end]), e.start?.start, e.end?.end, host.day(), ...extra].filter((d): d is number => d !== undefined);
	let first = days.length ? Math.min(...days) : 0;
	let last = days.length ? Math.max(...days) : 365;
	if (today !== undefined && rows.some((r) => !r.to)) last = Math.max(last, today);
	const pad = Math.max(365, (last - first) * 0.06);
	first -= pad;
	last += pad;
	const pct = (day: number) => `${(((day - first) / (last - first)) * 100).toFixed(3)}%`;
	// Over centuries a year is as fine as a drag can mean.
	const precision = last - first > 365 * 30 ? "year" : "day";

	const head = el("div", { cls: "uv-reign-head" }, box);
	el("strong", { text: "Holders" }, head);
	const problems = reignProblems(rows, read);
	if (problems.length) {
		const warn = el("span", { cls: "uv-reign-warn", attr: { role: "status" } }, head);
		icon(el("span", {}, warn), "triangle-alert");
		el("span", { text: problems.map((p) => (p.kind === "gap" ? `No holder from ${p.from} to ${p.to}` : `${p.after} and ${p.before} both from ${p.from} to ${p.to}`)).join(" · ") }, warn);
		// One click closes each: the one before runs on to the next, or hands over when the next begins.
		for (const p of problems) {
			const fix = el("button", { cls: "uv-reign-fix", text: p.kind === "gap" ? `Stretch ${p.after} to ${p.to}` : `${p.after} hands over at ${p.from}` }, warn);
			fix.addEventListener("click", () => save((all) => fixReign(all, p), p.kind === "gap" ? `${p.after} until ${p.to}` : `${p.after} hands over at ${p.from}`));
		}
	}
	const add = el("button", { cls: "uv-reign-add", text: "Add a holder…" }, head);
	add.addEventListener("click", () => new EntityPickerModal(plugin, ["person"], (p) => {
		const from = (date: string) => {
			if (!read(date)) return void new Notice("Couldn't read that date.");
			save((r) => addReign(r, p.name, date, read), `${p.name} holds ${e.name}`);
		};
		const day = host.day();
		if (day !== undefined) from(host.dayText(day));
		else toolSheet(plugin, {
			title: `${p.name} holds ${e.name}`,
			icon: "crown",
			intro: "From this date until the next holder.",
			fields: [{ key: "from", kind: "date", label: "From", value: "", calendar: e.calendar }],
			check: (v) => (read(v.from) ? undefined : "Give the date they took over."),
			submit: "Add the holder",
			run: (v) => from(v.from.trim()),
		});
	}, "Who held it?").open());
	// Several at once: one per line, each from its date.
	const many = el("button", { cls: "uv-reign-add", text: "Add several…" }, head);
	many.addEventListener("click", () => toolSheet(plugin, {
		title: `Holders of ${e.name}`,
		icon: "list-ordered",
		intro: "One per line, with the date each one took over, in any way the calendar reads. Each ends the one before. Names with no note yet become links.",
		fields: [{ key: "lines", kind: "lines", label: "Holders", placeholder: "1485 Henry VII\n1509 Henry VIII\n1547 Edward VI" }],
		check: (v) => (!parseReignList(v.lines, read).rows.length ? "Write a date and a name on a line." : undefined),
		preview: (v) => {
			const { rows: got, unread } = parseReignList(v.lines, read);
			return `${got.map((r) => `${r.holder} from ${r.from}`).join(", ")}${unread.length ? `. No date read in: ${unread.join("; ")}` : ""}`;
		},
		submit: "Add them",
		run: (v) => save((all) => addReigns(all, parseReignList(v.lines, read).rows, read), `Holders of ${e.name}`),
	}));
	// The next in line, when the family tree says who: one click.
	const latest = rows[rows.length - 1];
	const lastKey = latest ? plugin.index.findByName(latest.holder)?.key : undefined;
	const died = lastKey ? plugin.index.get(lastKey)?.end : undefined;
	const endDay = latest?.to ? read(latest.to)?.start : died?.end;
	if (lastKey && endDay !== undefined) {
		const graph = kinGraph(plugin);
		const heir = nextHeir({
			children: (k) => plugin.index.children(k, false),
			parents: (k) => graph.parents(k),
			born: (k) => plugin.index.get(k)?.start?.start,
			died: (k) => plugin.index.get(k)?.end?.end,
			gender: (k) => graph.gender(k),
		}, lastKey, endDay);
		const who = heir ? plugin.index.get(heir) : undefined;
		if (who && !rows.some((r) => r.holder === who.name)) {
			const from = latest.to || died?.raw || formatDay(endDay, cal, precision);
			const next = el("button", { cls: "uv-reign-add mod-cta", text: `Next: ${who.name}` }, head);
			next.setAttribute("aria-label", `${who.name} holds it from ${from}, the first in line after ${latest.holder}`);
			next.addEventListener("click", () => save((r) => addReign(r, who.name, from, read), `${who.name} holds ${e.name}`));
		}
	}

	if (!rows.length && !told.length) {
		el("div", { cls: "universeview-dash-muted", text: "No one is recorded as holding it. Pick a date above, then add a holder." }, box);
		return { first, last };
	}

	// Who holds it, by name and dates: the bars below are for dragging, this is for reading (they are cramped over centuries).
	const nowDay = host.day();
	const list = el("ul", { cls: "uv-lw-holder-list" }, box);
	const held = (from?: number, to?: number) => nowDay !== undefined && (from === undefined || from <= nowDay) && (to === undefined || nowDay <= to);
	rows.forEach((r, i) => {
		const li = el("li", { cls: held(r.from ? read(r.from)?.start : undefined, r.to ? read(r.to)?.end : undefined) ? "is-now" : "" }, list);
		const name = el("button", { cls: "uv-lw-holder-name", text: r.holder, attr: { "aria-label": `${r.holder}: go to when they took it` } }, li);
		name.addEventListener("click", () => {
			const d = r.from ? read(r.from)?.start : undefined;
			if (d !== undefined) plugin.clock.set(d);
		});
		el("span", { cls: "uv-lw-holder-when", text: `${r.from || "…"} – ${r.to || ""}`.trim() }, li);
		const gone = el("button", { cls: "clickable-icon uv-lw-holder-x", attr: { "aria-label": `Remove ${r.holder}` } }, li);
		icon(gone, "x");
		gone.addEventListener("click", () => save((all) => removeReign(all, i), `Remove ${r.holder} from ${e.name}`));
	});
	for (const h of told) {
		const li = el("li", { cls: held(h.from?.start, h.to?.end) ? "is-now" : "", attr: { title: `Written on ${h.ref.name}'s note: edit it there` } }, list);
		el("span", { cls: "uv-lw-holder-name", text: h.ref.name }, li);
		el("span", { cls: "uv-lw-holder-when", text: `${h.from?.raw || "…"} – ${h.to?.raw || ""}`.trim() }, li);
	}

	// Bars that would cover each other go on their own line.
	const lines: number[] = [];
	// Closed by default: over centuries the bars are slivers, and the list says the same in words. Open it to drag an end.
	const fold = el("details", { cls: "uv-lw-fold" }, box);
	el("summary", { text: "Drag on a timeline" }, fold);
	const track = el("div", { cls: "uv-reign-track" }, fold);
	rows.forEach((r, i) => {
		const a = (r.from ? read(r.from)?.start : undefined) ?? first;
		const b = (r.to ? read(r.to)?.start : undefined) ?? (rows[i + 1]?.from ? read(rows[i + 1].from)?.start : undefined) ?? last;
		let line = lines.findIndex((end) => end <= a);
		if (line < 0) line = lines.push(b) - 1;
		else lines[line] = b;
		const bar = el("div", { cls: "uv-reign" + (r.to ? "" : " is-open"), attr: { title: `${r.holder}: ${r.from || "…"} – ${r.to || "…"}` } }, track);
		bar.style.setProperty("--at", pct(a));
		bar.style.setProperty("--len", `${((Math.max(0, b - a) / (last - first)) * 100).toFixed(3)}%`);
		bar.style.setProperty("--line", String(line));
		const name = el("button", { cls: "uv-reign-name", text: r.holder }, bar);
		// A click goes to when they took it.
		name.addEventListener("click", () => {
			const d = r.from ? read(r.from)?.start : undefined;
			if (d !== undefined) plugin.clock.set(d);
		});
		for (const end of ["from", "to"] as const) {
			const grip = el("span", { cls: `uv-reign-grip is-${end}`, attr: { role: "slider", tabindex: "0", "aria-label": `${end === "from" ? "Start" : "End"} of ${r.holder}'s time: ${r[end] || "none"}. Arrow keys move it` } }, bar);
			const dayAt = (x2: number) => {
				const rect = track.getBoundingClientRect();
				return Math.round(first + Math.min(1, Math.max(0, (x2 - rect.left) / rect.width)) * (last - first));
			};
			const commit = (day: number, alone: boolean) => {
				const text = formatDay(day, cal, precision);
				const other = end === "from" ? r.to : r.from;
				const limit = other ? read(other) : undefined;
				if (limit && (end === "from" ? day > limit.end : day < limit.start)) return void new Notice("A time can't end before it starts.");
				save((all) => moveEnd(all, i, end, text, alone), `${r.holder}: ${end === "from" ? "starts" : "ends"} ${text}`);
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
				// Alt moves this end on its own, leaving the neighbour's where it was.
				if (moved !== undefined) commit(moved, evt.altKey);
			});
			grip.addEventListener("keydown", (evt) => {
				if (evt.key !== "ArrowLeft" && evt.key !== "ArrowRight") return;
				const now = r[end] ? read(r[end]) : undefined;
				if (!now) return;
				evt.preventDefault();
				commit(evt.key === "ArrowLeft" ? now.start - 1 : now.end + 1, evt.altKey);
			});
		}
	});
	for (const h of told) {
		const a = h.from?.start ?? first;
		const b = h.to?.end ?? last;
		let line = lines.findIndex((end) => end <= a);
		if (line < 0) line = lines.push(b) - 1;
		else lines[line] = b;
		const bar = el("div", { cls: "uv-reign" + (h.to ? "" : " is-open"), attr: { title: `${h.ref.name}: ${h.from?.raw || "…"} – ${h.to?.raw || "…"}, written on ${h.ref.name}'s note` } }, track);
		bar.style.setProperty("--at", pct(a));
		bar.style.setProperty("--len", `${((Math.max(0, b - a) / (last - first)) * 100).toFixed(3)}%`);
		bar.style.setProperty("--line", String(line));
		const name = el("button", { cls: "uv-reign-name", text: h.ref.name }, bar);
		name.addEventListener("click", () => {
			if (h.from) plugin.clock.set(h.from.start);
		});
	}
	track.style.setProperty("--lines", String(lines.length));
	const day = host.day();
	if (day !== undefined) el("div", { cls: "uv-reign-now" }, track).style.setProperty("--at", pct(day));
	return { first, last };
}
