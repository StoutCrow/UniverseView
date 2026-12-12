import type UniverseViewPlugin from "../main";
import type { Entity } from "../types";
import { dateReading } from "../dates/parser";
import { el, importanceControl } from "../render/common";
import { groupKind } from "../render/houses";
import { fitsMember } from "../import/quickadd";
import { FIELD_HELP, type FieldDef } from "../import/fieldschema";
import { LinkList, choiceRow } from "./CreateEntityModal";
import { TFile, type Setting } from "obsidian";
import { descentOf } from "../index/lineage";

/** How a host lays a field out around the box this draws. */
export interface WidgetHost {
	/** Where a date's reading goes ("= 12 May 1066", or that it can't be read). */
	dateNote?: (text: string, bad: boolean) => void;
	/** The calendar dates are read in. */
	calendar?: string;
	/** Words offered for a text box (a kind's known words). */
	suggestions?: string[];
	/** A unique id prefix for the box's suggestion lists. */
	id: string;
	/** The colour a colour box shows while it has none of its own (the one inherited from its type or group). */
	defaultColour?: string;
	/** Report text and colour only when the box is left or the pick is done, not on every key (hosts that write at once). */
	onCommit?: boolean;
}


/** The importance field every type has (only events ask it when made; the editors ask it of all). Written as a number. */
export const IMPORTANCE_FIELD: FieldDef = { key: "importance", label: "Importance", input: "number", section: "identity", prop: "importance", help: FIELD_HELP.Importance, custom: true };
/** The colour field every type has. */
export const COLOUR_FIELD: FieldDef = { key: "color", label: "Colour", input: "color", section: "look", prop: "color", help: FIELD_HELP.Colour, custom: true };

/** The picture names the vault has, newest first. */
export function imageNames(p: UniverseViewPlugin): string[] {
	return p.app.vault.getFiles().filter((f) => /^(png|jpe?g|webp|gif|svg|avif)$/i.test(f.extension)).sort((a, b) => b.stat.mtime - a.stat.mtime).slice(0, 300).map((f) => f.name);
}

/**
 * The box for one field, the same wherever it is asked (the Quick creator, the inspector): a date box that
 * says how it reads, tiles or a menu for a choice, a colour with None, chips for links, a list of words,
 * a picture from the vault. `set` gets every change; a link list is returned for hosts that hook into it.
 */
export function fieldWidget(p: UniverseViewPlugin, cell: HTMLElement, f: Pick<FieldDef, "input" | "label" | "hint" | "options" | "types" | "row" | "wide"> & { key?: string }, value: string | string[], set: (v: string | string[]) => void, host: WidgetHost): LinkList | undefined {
	const text = Array.isArray(value) ? value.join(", ") : value;
	if (f.key === "importance") {
		// The same scale everywhere: 1 to 5, Higher stays visible when zoomed out or filtered.
		cell.addClass("universeview-importance-setting");
		importanceControl(cell, Number(text) || 3, (v) => set(String(v)));
		return;
	}
	if (f.input === "map") {
		const maps = p.index.all("map");
		if (maps.length < 6) {
			choiceRow(cell, [["", "World map"], ...maps.map((m): [string, string] => [m.name, m.name])], text, set, f.label);
			return;
		}
		const select = el("select", { cls: "dropdown", attr: { "aria-label": f.label } }, cell);
		el("option", { text: "World map", attr: { value: "" } }, select);
		for (const m of maps) el("option", { text: m.name, attr: { value: m.name } }, select);
		select.value = text;
		select.addEventListener("change", () => set(select.value));
		return;
	}
	if (f.input === "links" || f.input === "link") {
		const single = f.input === "link";
		const start = Array.isArray(value) ? value : value ? [value] : [];
		const row = f.row;
		const filter = row ? (e: Entity) => fitsMember(row, groupKind(p, e)) : undefined;
		const list = new LinkList(cell, p, f.types, single ? start.slice(0, 1) : start, "Type to search…", single, undefined, "relation", filter);
		list.onChange = () => set(single ? list.values[0] ?? "" : [...list.values]);
		return list;
	}
	if (f.input === "choice") {
		const options = f.options ?? [];
		if (options.length <= 6) {
			choiceRow(cell, options, text, set, f.label);
			return;
		}
		const select = el("select", { cls: "dropdown", attr: { "aria-label": f.label } }, cell);
		for (const [v, label] of options) el("option", { text: label, attr: { value: v } }, select);
		select.value = text;
		select.addEventListener("change", () => set(select.value));
		return;
	}
	if (f.input === "color") {
		// No colour until one is picked; "None" takes it away again.
		const wrap = el("div", { cls: "uv-creator-color" + (text ? "" : " is-unset") }, cell);
		const pick = el("input", { attr: { type: "color", "aria-label": f.label } }, wrap);
		const fallback = host.defaultColour && /^#[0-9a-f]{6}$/i.test(host.defaultColour) ? host.defaultColour : "#7c5cff";
		pick.value = /^#[0-9a-f]{6}$/i.test(text) ? text : fallback;
		// With a colour to fall back on, taking its own away goes back to that one.
		const none = el("button", { cls: "uv-creator-clear", text: host.defaultColour ? "Default" : "None", attr: { "aria-label": host.defaultColour ? "Use the default colour" : `No ${f.label.toLowerCase()}` } }, wrap);
		none.addEventListener("click", () => (pick.value = fallback));
		pick.addEventListener(host.onCommit ? "change" : "input", () => {
			wrap.removeClass("is-unset");
			set(pick.value);
		});
		none.addEventListener("click", () => {
			wrap.addClass("is-unset");
			set("");
		});
		return;
	}
	// A long text (a summary) gets two lines.
	const input = f.wide && f.input === "text"
		? el("textarea", { attr: { rows: "2", "aria-label": f.label, ...(f.hint ? { placeholder: f.hint } : {}) } }, cell)
		: el("input", { attr: { type: "text", "aria-label": f.label, ...(f.hint ? { placeholder: f.hint } : {}), ...(f.input === "number" ? { inputmode: "numeric" } : {}) } }, cell);
	input.value = text;
	const offer = (id: string, names: string[]) => {
		input.setAttribute("list", id);
		const dl = el("datalist", { attr: { id } }, cell);
		for (const n of names) el("option", { attr: { value: n } }, dl);
	};
	if (f.input === "image") offer(`${host.id}-images`, imageNames(p));
	else if (host.suggestions?.length) offer(`${host.id}-words`, host.suggestions);
	const report = host.onCommit ? "change" : "input";
	if (f.input === "words") {
		input.addEventListener(report, () => set(input.value.split(",").map((x) => x.trim()).filter(Boolean)));
		return;
	}
	const check = () => {
		if (f.input !== "date" || !host.dateNote) return;
		const v = input.value.trim();
		const d = v ? p.parseDate(v, host.calendar) : null;
		host.dateNote(!v ? "" : d ? dateReading(d, p.calendars.get(host.calendar)) : "Not a date yet", !!v && !d);
	};
	check();
	input.addEventListener("input", check);
	input.addEventListener(report, () => set(input.value));
	return;
}

/**
 * Under the "How it descends" row of a society with parents and no `descent:`: UniverseView's guess from the dates,
 * and one click to write it, so the guess becomes the note's own word.
 */
export function descentGuess(p: UniverseViewPlugin, e: Entity, row: Setting) {
	const d = descentOf(e, (n) => p.index.findByName(n));
	if (!d?.guessed) return;
	const parents = e.parentCultures.map((x) => x.name).join(" and ");
	row.setDesc(d.kind === "continues" ? `Guess: continues ${parents} (it had ended when this began)` : `Guess: splits off ${parents}, which goes on`);
	const ok = row.descEl.createEl("button", { cls: "uv-descent-confirm", text: "Confirm", attr: { "aria-label": "Write this guess into the note" } });
	ok.addEventListener("click", () => {
		const file = p.app.vault.getAbstractFileByPath(e.path);
		if (file instanceof TFile) void p.editFrontmatter(file, (f) => (f.descent = d.kind), `${e.name}: ${d.kind === "continues" ? "continues" : "splits off"}`);
	});
}