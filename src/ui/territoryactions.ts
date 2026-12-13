import { Notice, TFile } from "obsidian";
import type UniverseViewPlugin from "../main";
import type { Entity, Territory } from "../types";
import { formatDay } from "../dates/parser";
import { toolSheet } from "./toolsheet";
import { placeNameDice } from "./languages";
import { areaSpanWords } from "../index/outlines";
import { penOf } from "../plugin/mapedit";
import { keyNote } from "../render/common";
import { landKinds } from "../import/fieldschema";
import { settingWords } from "../index/worldsetting";

/**
 * The territory tools, each as one form, the same whether you start from a right-click on the map or
 * from the inspector's Borders card. Things that need the map on screen (reshaping, growing to the
 * neighbours, splitting) are handed a callback that does them there.
 */

const dateOf = (p: UniverseViewPlugin, v: string, cal: string) => (v.trim() ? p.parseDate(v.trim(), cal) : null);

/** Why a new land's name can't be a note's file name; undefined when it can. */
const landNameProblem = (name: string): string | undefined => (/[\\/:*?"<>|#^[\]]/.test(name) ? "A name can't hold \\ / : * ? \" < > | # ^ [ or ]." : undefined);

/** New borders from a date (or between two): the area as it is ends then, and a copy from then is reshaped. */
export function bordersFromSheet(p: UniverseViewPlugin, e: Entity, mapKey: string, n: number, at: number | undefined, reshape: (newN: number, day: number) => void, t?: Territory) {
	const cal = p.calendars.get(e.calendar);
	toolSheet(p, {
		title: `New borders for ${e.name}`,
		icon: "history",
		intro: "Borders that change over time. The area as it is now ends on this date, and a copy starts then for you to reshape. Give an end date too and today's borders come back after it. The time slider shows whichever applies.",
		fields: [{ key: "date", kind: "date", label: "From", value: at !== undefined ? formatDay(at, cal, "year") : "", calendar: cal.id, hint: "The first day of the new borders" }, { key: "until", kind: "date", label: "To", value: "", calendar: cal.id, optional: true, hint: "Leave empty if the change is for good" }],
		check: (v) => {
			const d = dateOf(p, v.date, cal.id);
			if (!d) return "Give the date the borders change.";
			// Inside the area's own time, or the copy would start before it began or after it ended.
			if (t?.from && d.start <= t.from.start) return "That is not after the area begins.";
			if (t?.to && d.start > t.to.end) return "That is after the area ends.";
			if (!v.until.trim()) return undefined;
			const u = dateOf(p, v.until, cal.id);
			if (!u) return "To isn't a date yet.";
			if (t?.to && u.start > t.to.end) return "That is after the area ends.";
			return u.start <= d.start ? "To must come after From." : undefined;
		},
		preview: (v) => (v.until.trim() ? `New borders from ${v.date.trim()} to ${v.until.trim()}, ready to reshape; the current ones hold before and after.` : `${e.name}'s current borders end ${v.date.trim()}; new ones start then, ready to reshape.`),
		submit: "Change the borders",
		run: async (v) => {
			const m = await p.shapeDates(e.key, mapKey, n, { change: v.date.trim(), until: v.until.trim() || undefined });
			const d = dateOf(p, v.date, cal.id);
			if (m !== undefined && d) {
				new Notice(`New borders for ${e.name} from ${v.date.trim()}${v.until.trim() ? ` to ${v.until.trim()}` : ""}: reshape them now.`);
				reshape(m, d.start);
			}
		},
	});
}

/** When one area applies: from, to, or always. */
export function areaDatesSheet(p: UniverseViewPlugin, e: Entity, mapKey: string, n: number, t: Territory | undefined) {
	const cal = p.calendars.get(e.calendar);
	toolSheet(p, {
		title: `When this area of ${e.name} applies`,
		icon: "calendar-range",
		intro: "Borders can hold for a stretch of time: before From and after To, this area isn't drawn. Leave a side empty for open-ended.",
		fields: [
			{ key: "from", kind: "date", label: "From", value: t?.fromText ?? "", calendar: cal.id, optional: true },
			{ key: "to", kind: "date", label: "To", value: t?.toText ?? "", calendar: cal.id, optional: true },
		],
		check: (v) => {
			if (v.from.trim() && !dateOf(p, v.from, cal.id)) return "From isn't a date yet.";
			if (v.to.trim() && !dateOf(p, v.to, cal.id)) return "To isn't a date yet.";
			const a = dateOf(p, v.from, cal.id);
			const b = dateOf(p, v.to, cal.id);
			return a && b && b.end < a.start ? "To comes before From." : undefined;
		},
		preview: (v) => (!v.from.trim() && !v.to.trim() ? "Always drawn." : `Drawn ${v.from.trim() ? `from ${v.from.trim()}` : "from the start"} ${v.to.trim() ? `until ${v.to.trim()}` : "on, with no end"}.`),
		submit: "Save the dates",
		run: (v) => void p.shapeDates(e.key, mapKey, n, { dates: [v.from, v.to] }),
	});
}

/**
 * ENDED: the land stops existing from a date. The area is hidden after it, stays in the history, and shows as a faint
 * ghost when Ghost borders is on. Writes the area's `to:`; nothing is removed.
 */
export function endAreaSheet(p: UniverseViewPlugin, e: Entity, mapKey: string, n: number, t: Territory | undefined) {
	const cal = p.calendars.get(e.calendar);
	toolSheet(p, {
		title: `End this area of ${e.name}`,
		icon: "calendar-x",
		intro: `This area of ${e.name} stops existing after the date you give. It is hidden after that, but stays in the history before it. Nothing is deleted, and you can change the date later (Dates). Other areas of ${e.name} are not touched. For different borders instead, use New borders. To remove it altogether, use Delete.`,
		fields: [{ key: "to", kind: "date", label: "Last drawn on", value: t?.toText ?? "", calendar: cal.id, hint: "The last day or year it is drawn; gone the day after" }],
		check: (v) => {
			const d = dateOf(p, v.to, cal.id);
			if (!v.to.trim() || !d) return "Give the date it ends.";
			return t?.from && d.end < t.from.start ? "That is before the area begins." : undefined;
		},
		preview: (v) => (v.to.trim() ? `Drawn until ${v.to.trim()}, then gone from the map. Kept in the history.` : ""),
		submit: "End it",
		run: (v) => void p.shapeDates(e.key, mapKey, n, { dates: [t?.fromText ?? "", v.to] }).then(() => new Notice(`${e.name} ends after ${v.to.trim()}. It stays in the history. Undo${keyNote(p, "undo")} puts it back.`)),
	});
}

/**
 * DELETED: removed from the map completely, as if never drawn, dates and history of those areas with it. Undoable.
 * One undated area with nothing else goes at once; anything with dates, or several areas, asks first, because the
 * person may have meant End (it stops existing from a date) or New borders (it changes).
 */
export function deleteAreaFlow(p: UniverseViewPlugin, e: Entity, mapKey: string, n: number, areas: { n: number; t: Territory }[], done?: () => void) {
	const here = areas.find((a) => a.n === n);
	// With the story clock set, "gone from this date" is the likelier meaning: always ask, and offer End first.
	const pen = penOf(p, e.calendar);
	if (areas.length <= 1 && !here?.t.fromText && !here?.t.toText && !pen) {
		void p.deleteArea(e.key, mapKey, n);
		done?.();
		return;
	}
	const when = areaSpanWords(here?.t.fromText, here?.t.toText);
	// End needs the clock inside the area's time: after it begins.
	const canEnd = !!pen && !!here && !here.t.to && (!here.t.from || pen.day > here.t.from.start);
	const options: [string, string][] = [];
	if (canEnd) options.push(["end", `End it: gone from ${pen.text}, kept in the history`]);
	options.push(["one", `Delete only this area (${n + 1}, ${when}), with its history`]);
	if (areas.length > 1) options.push(["all", `Delete all ${areas.length} areas on this map, the whole history of its borders`]);
	toolSheet(p, {
		title: `Delete ${areas.length > 1 ? "areas" : "an area"} of ${e.name}`,
		icon: "trash-2",
		danger: true,
		intro: `Delete removes the area from the map for good, with its dates and its place in ${e.name}'s history, as if it had never been drawn. Undo${keyNote(p, "undo")} puts it back.\n\nIf you meant that it stops existing from a date, pick End. If its borders change from a date, cancel and use New borders. Both keep the history.`,
		fields: [{ key: "which", kind: "choice", label: "What to do", value: options[0][0], options }],
		submit: "Do it",
		run: (v) => {
			if (v.which === "end" && pen && here) void p.shapeDates(e.key, mapKey, n, { dates: [here.t.fromText ?? "", pen.before ?? pen.text] }).then(() => new Notice(`${e.name} ends after ${pen.before ?? pen.text}. It stays in the history. Undo${keyNote(p, "undo")} puts it back.`));
			else if (v.which === "all") void p.saveShapes("territory", e.key, mapKey, areas.map((a) => a.n), null, [], undefined, false, true).then(() => new Notice(`Deleted ${areas.length} areas of ${e.name}, with their history. Undo${keyNote(p, "undo")} puts them back.`));
			else void p.deleteArea(e.key, mapKey, n);
			done?.();
		},
	});
}
/** A new land under this one, named, with its tier one below; then drawn. */
export function newLandSheet(p: UniverseViewPlugin, e: Entity, draw: (file: TFile) => void) {
	const ruled = settingWords(p.settingFor()).realm;
	toolSheet(p, {
		title: `A new land inside ${e.name}`,
		icon: "plus-square",
		intro: `Makes a note for the land, a tier below this one and filed inside its folder note, then lets you draw its borders. Zoomed out it shows as part of this one.\n\n${landKinds(ruled).all}`,
		fields: [{ key: "name", kind: "text", label: "Name", placeholder: "e.g. Los Angeles County", dice: placeNameDice(p, () => e) }],
		check: (v) => (!v.name.trim() ? "Name the land." : landNameProblem(v.name) ?? (p.index.findByName(v.name.trim()) ? `There's already a note called ${v.name.trim()}.` : undefined)),
		preview: (v) => `${v.name.trim()} will sit under ${e.name}.`,
		submit: "Make it and draw",
		run: async (v) => {
			const file = await p.createChildLand(e.key, v.name.trim());
			if (file) window.setTimeout(() => draw(file), 400);
		},
	});
}

/** Names something new to paint with: a land, a culture or a faith. */
export function newOwnerSheet(p: UniverseViewPlugin, what: string, intro: string, make: (name: string) => void | Promise<void>) {
	toolSheet(p, {
		title: `A new ${what}`,
		icon: "plus",
		intro,
		fields: [{ key: "name", kind: "text", label: "Name" }],
		check: (v) => (!v.name.trim() ? "Give it a name." : landNameProblem(v.name) ?? (p.index.findByName(v.name.trim()) ? `There's already a note called ${v.name.trim()}.` : undefined)),
		preview: (v) => `Makes the note ${v.name.trim()}, ready to paint with.`,
		submit: "Make it",
		run: (v) => make(v.name.trim()),
	});
}

/** Names the land a split takes off. */
export function splitNameSheet(p: UniverseViewPlugin, owner: Entity, done: (name: string) => void) {
	toolSheet(p, {
		title: `The land split off ${owner.name}`,
		icon: "scissors",
		intro: `The part you picked becomes a land of its own, under ${owner.name}, which keeps the rest.`,
		fields: [{ key: "name", kind: "text", label: "Name", placeholder: "e.g. the March of England" }],
		check: (v) => (!v.name.trim() ? "Name the land." : landNameProblem(v.name) ?? (p.index.findByName(v.name.trim()) ? `There's already a note called ${v.name.trim()}.` : undefined)),
		preview: (v) => `${v.name.trim()} takes the picked part; ${owner.name} keeps the other.`,
		submit: "Split it",
		run: (v) => done(v.name.trim()),
	});
}

/** The colours a map note can take. */
export const NOTE_COLOURS: [string, string][] = [["#e8b33a", "Amber"], ["#e05252", "Red"], ["#3d8fd1", "Blue"], ["#3bb273", "Green"], ["#9b59b6", "Purple"], ["#333333", "Ink"]];

/** A map note's text (or a line's label) and colour. */
export function mapNoteSheet(p: UniverseViewPlugin, o: { kind: "note" | "arrow" | "line"; text?: string; color?: string; isNew?: boolean }, done: (text: string, color: string) => void) {
	const what = o.kind === "note" ? "sticky note" : o.kind;
	toolSheet(p, {
		title: o.isNew ? `A new ${what}` : o.kind === "note" ? "Edit the note" : `Label the ${what}`,
		icon: o.kind === "note" ? "sticky-note" : o.kind === "arrow" ? "move-up-right" : "spline",
		intro: o.kind === "note" ? "A note pinned to this spot, for planning: it's kept in the map note, not shown anywhere else." : `Text shown along the ${what}. Leave it empty for none.`,
		fields: [
			{ key: "text", kind: "text", label: o.kind === "note" ? "Text" : "Label", value: o.text ?? "", placeholder: o.kind === "note" ? "e.g. the army camps here" : "e.g. the march north" },
			{ key: "color", kind: "choice", label: "Colour", value: o.color ?? NOTE_COLOURS[0][0], options: NOTE_COLOURS },
		],
		check: (v) => (o.kind === "note" && !v.text.trim() ? "Write the note." : undefined),
		preview: (v) => (v.text.trim() ? `“${v.text.trim()}” in ${NOTE_COLOURS.find((c) => c[0] === v.color)?.[1].toLowerCase() ?? "colour"}.` : ""),
		submit: o.isNew ? "Place it" : "Save",
		run: (v) => done(v.text.trim(), v.color),
	});
}

/** Moves everything on a map: for a picture swapped for one of another size, or cropped. */
export function moveMapSheet(p: UniverseViewPlugin, mapKey: string, start: { sx: number; sy: number }, size: [number, number] | undefined, title = "Move everything on this map") {
	const name = p.index.get(mapKey)?.name ?? "this map";
	toolSheet(p, {
		title,
		icon: "move",
		intro: `Every pin, area, route and map note on ${name} is scaled, then shifted: for a picture that was resized, cropped or extended.`,
		fields: [
			{ key: "sx", kind: "number", label: "Scale across", value: Number(start.sx.toFixed(4)), min: 0.1, max: 10, step: 0.0001, unit: "×" },
			{ key: "sy", kind: "number", label: "Scale down", value: Number(start.sy.toFixed(4)), min: 0.1, max: 10, step: 0.0001, unit: "×" },
			{ key: "dx", kind: "number", label: "Shift right", value: 0, min: -20000, max: 20000, step: 1, unit: "px" },
			{ key: "dy", kind: "number", label: "Shift down", value: 0, min: -20000, max: 20000, step: 1, unit: "px" },
		],
		check: (v) => (!(Number(v.sx) > 0 && Number(v.sy) > 0) ? "Scales must be above 0." : undefined),
		preview: (v) => `A point at 100, 100 moves to ${Math.round(100 * Number(v.sx) + Number(v.dx))}, ${Math.round(100 * Number(v.sy) + Number(v.dy))}.`,
		submit: "Move everything",
		run: (v) => void p.rescaleMap(mapKey, Number(v.sx), Number(v.sy), Number(v.dx) || 0, Number(v.dy) || 0, size),
	});
}
