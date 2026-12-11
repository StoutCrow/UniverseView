import type UniverseViewPlugin from "../main";
import type { Entity } from "../types";
import { formatDate } from "../dates/parser";
import { el } from "../render/common";
import { groupKind } from "../render/houses";
import { fitsMember } from "../import/quickadd";
import type { FieldDef } from "../import/fieldschema";
import { LinkList, choiceRow } from "./CreateEntityModal";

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
}

/** The picture names the vault has, newest first. */
export function imageNames(p: UniverseViewPlugin): string[] {
	return p.app.vault.getFiles().filter((f) => /^(png|jpe?g|webp|gif|svg|avif)$/i.test(f.extension)).sort((a, b) => b.stat.mtime - a.stat.mtime).slice(0, 300).map((f) => f.name);
}

/**
 * The box for one field, the same wherever it is asked (the Quick creator, the inspector): a date box that
 * says how it reads, tiles or a menu for a choice, a colour with None, chips for links, a list of words,
 * a picture from the vault. `set` gets every change; a link list is returned for hosts that hook into it.
 */
export function fieldWidget(p: UniverseViewPlugin, cell: HTMLElement, f: Pick<FieldDef, "input" | "label" | "hint" | "options" | "types" | "row" | "wide">, value: string | string[], set: (v: string | string[]) => void, host: WidgetHost): LinkList | undefined {
	const text = Array.isArray(value) ? value.join(", ") : value;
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
		pick.value = /^#[0-9a-f]{6}$/i.test(text) ? text : "#7c5cff";
		const none = el("button", { cls: "uv-creator-clear", text: "None", attr: { "aria-label": `No ${f.label.toLowerCase()}` } }, wrap);
		pick.addEventListener("input", () => {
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
	if (f.input === "words") {
		input.addEventListener("input", () => set(input.value.split(",").map((x) => x.trim()).filter(Boolean)));
		return;
	}
	const check = () => {
		if (f.input !== "date" || !host.dateNote) return;
		const v = input.value.trim();
		const d = v ? p.parseDate(v, host.calendar) : null;
		host.dateNote(!v ? "" : d ? formatDate(d, p.calendars.get(host.calendar)) : "Not a date yet", !!v && !d);
	};
	check();
	input.addEventListener("input", () => {
		check();
		set(input.value);
	});
	return;
}
