import { ROW_INFO } from "../../index/membership";
import * as L from "leaflet";
import { PinColorBy } from "../../settings";
import { bindHover, el, glyph, helpTip, icon } from "../common";
import { GROUP_KINDS } from "../houses";
import { STAT_NAMES } from "../../index/realmstats";
import { coverSwatch } from "../mapmaking";
import type { MapRenderer } from "./renderer";
import { Group } from "./shared";

// ---- Legend -----------------------------------------------------------------------------------

export function drawLegend(mr: MapRenderer) {
	if (!mr.map) return;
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
			realm: "Pins and areas coloured by the realm they belong to: the highest title above them that someone holds. Each row says who holds it; click a row to hide or show it (Alt-click shows only it), or the target to zoom there.",
			region: "Pins and areas coloured by the realm they belong to.",
			liege: "Pins coloured by the title directly above each place, with who holds it.",
			house: "Pins coloured by the house holding each place: its holder's house, or the one the note names.",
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
}

/** A plain section of the map key: a title, then a swatch, a name and a count per row. */
export function keySection(mr: MapRenderer, parent: HTMLElement, title: string, rows: { label: string; color: string; count: number; cover?: string }[]) {
	const sec = el("div", { cls: "uv-key-section" }, parent);
	el("div", { cls: "uv-key-title", text: title }, sec);
	for (const r of rows) {
		const row = el("div", { cls: "universeview-legend-row is-static" }, sec);
		if (r.cover) row.appendChild(coverSwatch(r.cover, 18, 13));
		else el("span", { cls: "universeview-legend-swatch is-land" }, row).style.setProperty("--pin-color", r.color);
		el("span", { cls: "universeview-legend-label", text: r.label }, row);
		el("span", { cls: "universeview-legend-count", text: String(r.count) }, row);
	}
}

export function fillPaintKey(mr: MapRenderer) {
	const host = mr.keyHost;
	if (!host) return;
	host.empty();
	const mode = mr.options.paint ?? "realm";
	if (!mr.paintKey.size || (mode !== "culture" && mode !== "faith")) return;
	const rows = [...mr.paintKey].sort(([a, x], [b, y]) => (a === "" ? 1 : b === "" ? -1 : y.lands.size - x.lands.size || x.label.localeCompare(y.label))).map(([, r]) => ({ label: r.label, color: r.color, count: r.lands.size }));
	mr.keySection(host, `Lands by ${ROW_INFO[mode].label.toLowerCase()}`, rows);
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
