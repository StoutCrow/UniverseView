import { ROW_INFO } from "../../index/membership";
import * as L from "leaflet";
import { PinColorBy } from "../../settings";
import { bindHover, el, glyph, helpTip, icon } from "../common";
import { GROUP_KINDS, realmWord } from "../houses";
import { STAT_NAMES } from "../../index/realmstats";
import { coverSwatch } from "../mapmaking";
import type { MapRenderer } from "./renderer";
import { Group, paintModes } from "./shared";
import { isolate, legendRows } from "../../index/mapmodes";
import { settingWords } from "../../index/worldsetting";
import { SIDE_COLORS, STANDING_COLORS } from "../../index/dipmap";
import { watchLedger } from "./ranking";

// ---- Legend -----------------------------------------------------------------------------------

export function drawLegend(mr: MapRenderer) {
	if (!mr.map) return;
	drawModeBar(mr);
	mr.legend?.remove();
	mr.legend = undefined;
	mr.keyHost = undefined;
	const groups = new Map<string, Group>();
	const idx = mr.plugin.index;
	for (const place of mr.colorBy === "type" ? [] : idx.all("place")) {
		if (!mr.toLatLng(place)) continue;
		if (mr.options.folder && !place.path.startsWith(mr.options.folder + "/")) continue;
		const g = mr.groupOf(place);
		const cur = groups.get(g.id) ?? g;
		cur.count++;
		groups.set(g.id, cur);
	}
	const pinsKey = mr.colorBy !== "type" && (groups.size >= 2 || (mr.options.hidden ?? []).length > 0);
	const cover = mr.coverKey();
	if (!pinsKey && !mr.paintKey.size && !cover.length) return;
	const hidden = new Set(mr.options.hidden ?? []);
	const legend = new L.Control({ position: "bottomleft" });
	legend.onAdd = () => {
		const box = el("div", { cls: "universeview-legend universeview-scope" + (mr.legendCollapsed ? " is-collapsed" : "") });
		L.DomEvent.disableClickPropagation(box);
		L.DomEvent.disableScrollPropagation(box);
		const head = el("div", { cls: "universeview-legend-head" }, box);
		const titles: Record<PinColorBy, string> = { realm: GROUP_KINDS.realm.plural, region: GROUP_KINDS.realm.plural, liege: "Held under", house: `Held by ${GROUP_KINDS.house.label.toLowerCase()}`, culture: "Societies", category: "Kinds of place", type: "" };
		el("span", { text: pinsKey ? titles[mr.colorBy] : "Map key" }, head);
		const legendHelp: Record<PinColorBy, string> = {
			realm: `Pins and areas coloured by the ${realmWord()} they belong to: the highest title above them that someone holds. Each row says who holds it; click a row to hide or show it (Alt-click shows only it), or the target to zoom there.`,
			region: `Pins and areas coloured by the ${realmWord()} they belong to.`,
			liege: "Pins coloured by the title directly above each place, with who holds it.",
			house: `Pins coloured by the ${GROUP_KINDS.house.label.toLowerCase()} holding each place: its holder's ${GROUP_KINDS.house.label.toLowerCase()}, or the one the note names.`,
			culture: "Pins coloured by the first group each place lists.",
			category: "Pins coloured by kind of place (city, fort, temple…), from `kind:` or a tag like #City.",
			type: "",
		};
		if (pinsKey && legendHelp[mr.colorBy]) helpTip(head, legendHelp[mr.colorBy]);
		const chev = el("span", { cls: "universeview-legend-chev" }, head);
		icon(chev, "chevron-down");
		head.addEventListener("click", () => {
			mr.legendCollapsed = !mr.legendCollapsed;
			box.toggleClass("is-collapsed", mr.legendCollapsed);
		});
		const list = el("div", { cls: "universeview-legend-list" }, box);
		// The lands' colours in the culture and faith modes, and the land cover, under the pins' own key.
		mr.keyHost = el("div", { cls: "uv-key-sections" }, box);
		mr.fillPaintKey();
		if (cover.length) mr.keySection(box, "Land cover", cover);
		for (const g of pinsKey ? [...groups.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)) : []) {
			const row = el("button", { cls: "universeview-legend-row" + (hidden.has(g.id) ? " is-off" : "") }, list);
			const sw = el("span", { cls: "universeview-legend-swatch" }, row);
			sw.style.setProperty("--pin-color", g.color);
			if (g.icon) glyph(sw, g.icon);
			const text = el("span", { cls: "universeview-legend-label" }, row);
			el("span", { text: g.label }, text);
			if (g.detail) el("span", { cls: "universeview-legend-detail", text: g.detail }, text);
			el("span", { cls: "universeview-legend-count", text: String(g.count) }, row);
			if (g.target) {
				const key = g.target;
				bindHover(mr.plugin, text, key, mr.root);
				const go = el("span", { cls: "universeview-legend-go clickable-icon", attr: { "aria-label": `Show ${g.label}` } }, row);
				icon(go, "locate-fixed");
				go.addEventListener("click", (evt) => {
					evt.stopPropagation();
					if (mr.tierBounds.has(key)) mr.drillTo(key);
					else mr.focusOn(key);
				});
			}
			row.addEventListener("click", (evt) => {
				const set = new Set(mr.options.hidden ?? []);
				// Alt-click shows only this group.
				if (evt.altKey) {
					set.clear();
					for (const other of groups.keys()) if (other !== g.id) set.add(other);
				} else if (set.has(g.id)) set.delete(g.id);
				else set.add(g.id);
				mr.options.hidden = [...set];
				mr.onOptionsChange?.();
				mr.draw();
			});
		}
		return box;
	};
	legend.addTo(mr.map);
	mr.legend = legend;
	watchLedger(mr);
}

/** A plain section of the map key: a title, then a swatch, a name and a count per row. */
export function keySection(mr: MapRenderer, parent: HTMLElement, title: string, rows: { id?: string; label: string; color: string; count: number; cover?: string }[]) {
	const sec = el("div", { cls: "uv-key-section" }, parent);
	el("div", { cls: "uv-key-title", text: title }, sec);
	for (const r of rows) {
		const row = el("div", { cls: "universeview-legend-row is-static" }, sec);
		if (r.cover) row.appendChild(coverSwatch(r.cover, 18, 13));
		else el("span", { cls: "universeview-legend-swatch is-land" }, row).style.setProperty("--pin-color", r.color);
		// A row with an id isolates its group when clicked (click again to show all).
		if (r.id !== undefined) {
			const id = r.id;
			row.addClass("is-filter");
			row.toggleClass("is-isolated", mr.isolated === id);
			row.tabIndex = 0;
			row.setAttribute("role", "button");
			row.setAttribute("aria-pressed", String(mr.isolated === id));
			const pick = () => {
				mr.isolated = isolate(mr.isolated, id);
				mr.draw();
			};
			row.addEventListener("click", pick);
			row.addEventListener("keydown", (evt) => {
				if (evt.key === "Enter" || evt.key === " ") {
					evt.preventDefault();
					pick();
				}
			});
		}
		el("span", { cls: "universeview-legend-label", text: r.label }, row);
		el("span", { cls: "universeview-legend-count", text: String(r.count) }, row);
	}
}

export function fillPaintKey(mr: MapRenderer) {
	const host = mr.keyHost;
	if (!host) return;
	host.empty();
	const mode = mr.options.paint ?? "realm";
	if (!mr.paintKey.size || (mode !== "culture" && mode !== "faith" && mode !== "house" && mode !== "diplomacy" && mode !== "war")) return;
	if (mode === "diplomacy" || mode === "war") {
		const picked = mr.plugin.diplomacyFocus ? mr.plugin.index.get(mr.plugin.diplomacyFocus)?.name : undefined;
		mr.keySection(host, mode === "war" ? settingWords(mr.plugin.settings.worldSetting).standing.war : picked ? `Diplomacy with ${picked}` : "Diplomacy", legendRows(mr.paintKey));
		// What the thin lines between realms mean (and the war's front), when they are drawn.
		if (mr.relKey.length) mr.keySection(host, "Lines", mr.relKey.map((r) => ({ label: r.label, color: r.id === "front" ? SIDE_COLORS[0] : STANDING_COLORS[r.id as "allied" | "war" | "rivals"], count: r.count })));
		return;
	}
	mr.keySection(host, `Lands by ${ROW_INFO[mode].label.toLowerCase()}`, legendRows(mr.paintKey));
}

/**
 * The map modes bar: one button per way to colour the lands (the setting's own words), over the lands at the story clock's date.
 * Each mode brings its own key, and a click on a swatch in that key isolates one group.
 */
export function drawModeBar(mr: MapRenderer) {
	mr.root.querySelector(".uv-modebar")?.remove();
	if (mr.embedded || mr.options.showTerritories === false || !mr.map) return;
	const bar = el("div", { cls: "uv-modebar universeview-scope", attr: { role: "toolbar", "aria-label": "Map modes" } }, mr.root);
	L.DomEvent.disableClickPropagation(bar);
	const now = mr.options.paint ?? "realm";
	for (const [id, label, ic, hint] of paintModes()) {
		const b = el("button", { cls: "uv-modebar-btn clickable-icon" + (id === now ? " is-active" : ""), attr: { "aria-label": `${label}: ${hint}`, "aria-pressed": String(id === now) } }, bar);
		icon(b, ic);
		el("span", { text: label }, b);
		b.addEventListener("click", () => {
			if (id === now) return;
			mr.options.paint = id;
			mr.isolated = undefined;
			mr.onOptionsChange?.();
			mr.draw();
			// An open tool follows the mode: the painter paints people in Cultures and Faiths.
			mr.onDrawn?.();
		});
	}
	// Diplomacy and War: switch the thin lines between realms on or off.
	if (now === "diplomacy" || now === "war") {
		const on = mr.options.showRelLines !== false;
		const each = settingWords(mr.plugin.settings.worldSetting).realms.toLowerCase();
		const b = el("button", { cls: "uv-modebar-btn uv-modebar-lines clickable-icon" + (on ? " is-active" : ""), attr: { "aria-label": `Lines between ${each}: allied, at war and rivals at the story clock's date`, "aria-pressed": String(on) } }, bar);
		icon(b, "spline");
		el("span", { text: "Lines" }, b);
		b.addEventListener("click", () => {
			mr.options.showRelLines = !on;
			mr.onOptionsChange?.();
			mr.draw();
		});
	}
}

/** What the shading means: the statistic, and its lowest and highest among the realms shown. */
export function drawShadeLegend(mr: MapRenderer) {
	mr.root.querySelector(".uv-shade-legend")?.remove();
	const by = mr.options.shadeBy;
	if (!by || !mr.shadeRange) return;
	const box = el("div", { cls: "uv-shade-legend" }, mr.root);
	el("div", { cls: "uv-shade-title", text: `Shaded by ${(STAT_NAMES.find((s) => s[0] === by)?.[1] ?? by).toLowerCase()}` }, box);
	el("div", { cls: "uv-shade-ramp" }, box);
	const row = el("div", { cls: "uv-shade-ends" }, box);
	const fmt = (n: number) => (by === "area" ? Math.round(n).toLocaleString() : Math.round(n).toLocaleString());
	el("span", { text: fmt(mr.shadeRange[0]) }, row);
	el("span", { text: fmt(mr.shadeRange[1]) }, row);
}
