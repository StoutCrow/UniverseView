import * as L from "leaflet";
import { Menu, Notice, TFile } from "obsidian";
import { warningItem } from "../common";
import { placeNameDice } from "../../ui/languages";
import { type P2 } from "../../index/geometry";
import { toolSheet } from "../../ui/toolsheet";
import { COVER_KEY, LABELS_KEY, LABEL_KINDS, LABEL_SIZES, MARKERS_KEY, MARKER_KINDS, coverSummary, markerKind, markerLink, readCover, readLabels, readMarkers, writeLabels, writeMarkers, type CoverArea, type MapLabel, type MapMarker } from "../../index/mapmaking";
import { drawCover, drawLettering, markerIcon, sizeLettering } from "../mapmaking";
import type { MapRenderer } from "./renderer";

export function mapProps(mr: MapRenderer): Record<string, unknown> {
	return mr.plugin.index.get(mr.options.map)?.props ?? {};
}

export function coverHere(mr: MapRenderer): CoverArea[] {
	return readCover(mr.mapProps()[COVER_KEY]);
}

export function labelsHere(mr: MapRenderer): MapLabel[] {
	return readLabels(mr.mapProps()[LABELS_KEY]);
}

export function markersHere(mr: MapRenderer): MapMarker[] {
	return readMarkers(mr.mapProps()[MARKERS_KEY]);
}

/** Saves one of map making's lists into the map note, as one undo step. */
export async function saveMaking(mr: MapRenderer, key: string, value: Record<string, unknown>[], label: string) {
	const file = mr.plugin.app.vault.getAbstractFileByPath(mr.options.map);
	if (!(file instanceof TFile)) return;
	await mr.plugin.editFrontmatter(file, (f) => {
		if (value.length) f[key] = value;
		else delete f[key];
	}, label);
}

export function drawMapMaking(mr: MapRenderer) {
	if (!mr.map || !mr.coverLayer || !mr.letterLayer || !mr.markerLayer) return;
	const o = mr.options;
	const on = mr.makingOn;
	const p = on ? mr.mapProps() : {};
	const sig = on ? JSON.stringify([o.map, mr.imageWidth, mr.imageHeight, o.showCover !== false && p[COVER_KEY], o.coverSymbols !== false, o.showLettering !== false && p[LABELS_KEY], o.showMarkers !== false && p[MARKERS_KEY], !!o.editable]) : "";
	if (sig === mr.makingSig) return;
	mr.makingSig = sig;
	const toLL = (q: P2) => mr.pointToLatLng(q);
	drawCover(mr.coverLayer, on && o.showCover !== false ? mr.coverHere() : [], toLL, o.coverSymbols !== false);
	mr.drawnLabels = drawLettering(mr.letterLayer, on && o.showLettering !== false ? mr.labelsHere() : [], toLL, Math.max(mr.imageWidth, mr.imageHeight), (i, evt) => mr.labelMenu(i, evt));
	mr.sizeLabels();
	mr.markerLayer.clearLayers();
	if (on && o.showMarkers !== false) mr.markersHere().forEach((m, i) => mr.drawMarker(m, i));
}

/** Lettering too small to read, or too big to be a name, hides as the zoom changes. */
export function sizeLabels(mr: MapRenderer) {
	const map = mr.map;
	if (!map || !mr.drawnLabels.length) return;
	const a = map.latLngToContainerPoint(mr.pointToLatLng([0, 0]));
	const b = map.latLngToContainerPoint(mr.pointToLatLng([1000, 0]));
	sizeLettering(mr.drawnLabels, a.distanceTo(b) / 1000);
}

export function drawMarker(mr: MapRenderer, m: MapMarker, i: number) {
	const kind = markerKind(m.kind);
	const mk = L.marker(mr.pointToLatLng(m.at), { icon: markerIcon(m), keyboard: false, riseOnHover: true, draggable: !!mr.options.editable }).addTo(mr.markerLayer!);
	const tip = [m.name ? `${m.name} (${kind.label.toLowerCase()})` : kind.label, m.text].filter(Boolean).join(" · ");
	mk.bindTooltip(tip, { direction: "top", offset: [0, -14], className: "uv-marker-tip" });
	const link = markerLink(m.note);
	mk.on("click", () => {
		if (mr.mode !== "none") return;
		if (link) void mr.plugin.app.workspace.openLinkText(link, mr.options.map);
		else mr.editMarker(i);
	});
	mk.on("dragend", () => {
		const next = mr.markersHere();
		if (!next[i]) return;
		next[i] = { ...next[i], at: mr.fromLatLng(mk.getLatLng()) };
		void mr.saveMaking(MARKERS_KEY, writeMarkers(next), "Move a marker");
	});
	mk.on("contextmenu", (evt: L.LeafletMouseEvent) => {
		L.DomEvent.stop(evt);
		const menu = new Menu();
		menu.addItem((it) => it.setTitle("Edit the marker…").setIcon("pencil").onClick(() => mr.editMarker(i)));
		if (link) menu.addItem((it) => it.setTitle(`Open ${link}`).setIcon("file-text").onClick(() => void mr.plugin.app.workspace.openLinkText(link, mr.options.map)));
		menu.addItem((it) => it.setTitle("Move it").setIcon("move").onClick(() => {
			mk.dragging?.enable();
			new Notice("Drag the marker where it goes.");
		}));
		menu.addSeparator();
		warningItem(menu, "Delete this marker", "trash-2", () => void mr.saveMaking(MARKERS_KEY, writeMarkers(mr.markersHere().filter((_, j) => j !== i)), "Delete a marker"));
		menu.showAtMouseEvent(evt.originalEvent);
	});
}

export function markerSheet(mr: MapRenderer, m: Partial<MapMarker>, isNew: boolean, done: (m: Omit<MapMarker, "at">) => void) {
	const at = m.at;
	toolSheet(mr.plugin, {
		title: isNew ? "A new marker" : "Edit the marker",
		icon: markerKind(m.kind ?? "ruin").icon,
		intro: "A pin for a spot worth marking (a ruin, a mine, a shrine), with no note of its own needed. It's kept in the map note.",
		fields: [
			{ key: "kind", kind: "choice", label: "Kind", value: m.kind ?? "ruin", options: MARKER_KINDS.map((k) => [k.id, k.label] as [string, string]), icons: Object.fromEntries(MARKER_KINDS.map((k) => [k.id, k.icon])) },
			{ key: "name", kind: "text", label: "Name", value: m.name ?? "", placeholder: "e.g. Bosworth Field", dice: placeNameDice(mr.plugin, () => (at ? mr.landUnder(at) : undefined), mr.options.at) },
			{ key: "text", kind: "text", label: "Description", value: m.text ?? "", placeholder: "What's there (shown on hover)" },
			{ key: "note", kind: "text", label: "Linked note", value: markerLink(m.note) ?? "", placeholder: "A note to open on click (optional)", hint: "The name of any note. Clicking the marker opens it." },
		],
		submit: isNew ? "Place it" : "Save",
		run: (v) => done({ kind: v.kind, name: v.name.trim() || undefined, text: v.text.trim() || undefined, note: v.note.trim() ? `[[${v.note.trim()}]]` : undefined }),
	});
}

export function editMarker(mr: MapRenderer, i: number) {
	const m = mr.markersHere()[i];
	if (!m) return;
	mr.markerSheet(m, false, (v) => {
		const next = mr.markersHere();
		next[i] = { ...v, at: m.at };
		void mr.saveMaking(MARKERS_KEY, writeMarkers(next), "Edit a marker");
	});
}

export function addMarker(mr: MapRenderer, at: P2, kind: string) {
	mr.markerSheet({ kind, at }, true, (v) => void mr.saveMaking(MARKERS_KEY, writeMarkers([...mr.markersHere(), { ...v, at }]), "Add a marker"));
}

export function labelSheet(mr: MapRenderer, l: Partial<MapLabel>, isNew: boolean, done: (l: Omit<MapLabel, "points">) => void) {
	toolSheet(mr.plugin, {
		title: isNew ? "A new name on the map" : "Edit the name",
		icon: "type",
		intro: "Lettering for a sea, a mountain range or a region: drawn along its line, and growing with the map as you zoom.",
		fields: [
			{ key: "text", kind: "text", label: "Name", value: l.text ?? "", placeholder: "e.g. The North Sea" },
			{ key: "kind", kind: "choice", label: "Kind", value: l.kind ?? "sea", options: LABEL_KINDS.map((k) => [k.id, k.label] as [string, string]) },
			{ key: "size", kind: "choice", label: "Size", value: String(l.size ?? 1), options: LABEL_SIZES },
		],
		check: (v) => (!v.text.trim() ? "Write the name." : undefined),
		submit: isNew ? "Place it" : "Save",
		run: (v) => done({ text: v.text.trim(), kind: v.kind, size: Number(v.size) || 1 }),
	});
}

export function labelMenu(mr: MapRenderer, i: number, evt: MouseEvent) {
	if (mr.mode !== "none") return;
	const l = mr.labelsHere()[i];
	if (!l) return;
	const save = (next: MapLabel[], label: string) => void mr.saveMaking(LABELS_KEY, writeLabels(next), label);
	const menu = new Menu();
	menu.addItem((it) => it.setTitle("Edit the name…").setIcon("pencil").onClick(() => mr.labelSheet(l, false, (v) => {
		const next = mr.labelsHere();
		next[i] = { ...v, points: l.points };
		save(next, "Edit a map name");
	})));
	if (l.points.length > 1) {
		menu.addItem((it) => it.setTitle("Edit its line").setIcon("spline").onClick(() => mr.startEdit("", i, "route", {
			name: l.text,
			points: l.points,
			color: "#3b3226",
			save: async (points) => {
				const next = mr.labelsHere();
				if (next[i]) next[i] = { ...next[i], points };
				await mr.saveMaking(LABELS_KEY, writeLabels(next), "Edit a map name's line");
			},
		})));
	}
	menu.addSeparator();
	warningItem(menu, "Delete this name", "trash-2", () => save(mr.labelsHere().filter((_, j) => j !== i), "Delete a map name"));
	menu.showAtMouseEvent(evt);
}

/** The map key's land cover rows: each kind on this map, its swatch and how many areas. */
export function coverKey(mr: MapRenderer): { label: string; color: string; count: number; cover: string }[] {
	if (!mr.makingOn || mr.options.showCover === false) return [];
	return coverSummary(mr.coverHere()).map(({ kind, count }) => ({ label: kind.label, color: kind.color, count, cover: kind.id }));
}
