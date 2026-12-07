/** Who held the picked land or group, as bars along time under the map: drag their ends, add, remove. */
import { Notice, TFile } from "obsidian";
import { formatDay } from "../../dates/parser";
import { holdersProperty } from "../../index/periods";
import { addReign, moveEnd, readReigns, reignProblems, removeReign, writeReigns, type Reign } from "../../index/reigns";
import { EntityPickerModal } from "../../ui/suggest";
import { TextPrompt } from "../../ui/TextPrompt";
import type { Entity } from "../../types";
import { el, icon } from "../common";
import type { ModeHost } from "./modehost";

export function holderLane(box: HTMLElement, host: ModeHost, e: Entity) {
	const plugin = host.env.plugin;
	const cal = plugin.calendars.get(host.env.calendar());
	const read = (s: string) => plugin.parseDate(s, cal.id);
	const rows = readReigns(holdersProperty(e.props), read);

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
	const days = [...rows.flatMap((r) => [r.from ? read(r.from)?.start : undefined, r.to ? read(r.to)?.end : undefined]), e.start?.start, e.end?.end, host.day()].filter((d): d is number => d !== undefined);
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
	el("strong", { text: `Holders of ${e.name}` }, head);
	const problems = reignProblems(rows, read);
	if (problems.length) {
		const warn = el("span", { cls: "uv-reign-warn", attr: { role: "status" } }, head);
		icon(el("span", {}, warn), "triangle-alert");
		el("span", { text: problems.map((p) => (p.kind === "gap" ? `No holder from ${p.from} to ${p.to}` : `${p.after} and ${p.before} both from ${p.from} to ${p.to}`)).join(" · ") }, warn);
	}
	const add = el("button", { cls: "uv-reign-add", text: "Add a holder…" }, head);
	add.addEventListener("click", () => new EntityPickerModal(plugin, ["person"], (p) => {
		const from = (date: string) => {
			if (!read(date)) return void new Notice("Couldn't read that date.");
			save((r) => addReign(r, p.name, date, read), `${p.name} holds ${e.name}`);
		};
		const day = host.day();
		if (day !== undefined) from(host.dayText(day));
		else new TextPrompt(plugin, `${p.name} holds it from which date?`, "", from).open();
	}, "Who held it?").open());

	if (!rows.length) return void el("div", { cls: "universeview-dash-muted", text: "No one is recorded as holding it. Set the story clock, then add a holder." }, box);

	// Bars that would cover each other go on their own line.
	const lines: number[] = [];
	const track = el("div", { cls: "uv-reign-track" }, box);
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
		const x = el("button", { cls: "clickable-icon uv-reign-x", attr: { "aria-label": `Remove ${r.holder}` } }, bar);
		icon(x, "x");
		x.addEventListener("click", () => save((all) => removeReign(all, i), `Remove ${r.holder} from ${e.name}`));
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
	track.style.setProperty("--lines", String(lines.length));
	const day = host.day();
	if (day !== undefined) el("div", { cls: "uv-reign-now" }, track).style.setProperty("--at", pct(day));
}
