import * as L from "leaflet";
import { Notice, TFile } from "obsidian";
import { el, warningItem, uvMenu } from "../common";
import { mapNoteSheet } from "../../ui/territoryactions";
import { readPoints, writePoints } from "../../index/reader";
import type { MapNote } from "../../settings";
import type { MapRenderer } from "./renderer";

// ---- Map notes: sticky notes, arrows, lines ----------------------------------------------------

/** The world map is shared by every world in the vault, so its notes belong to the world they were drawn in. */
export function noteWorld(mr: MapRenderer): string {
	return mr.options.folder ?? "";
}

export function mapNotes(mr: MapRenderer): MapNote[] {
	if (!mr.isImageMap) return (mr.plugin.settings.worldNotes ?? []).filter((n) => n.world === undefined || n.world === mr.noteWorld());
	const raw = mr.plugin.index.get(mr.options.map)?.props.annotations;
	return Array.isArray(raw) ? (raw.filter((x) => x && typeof x === "object") as MapNote[]) : [];
}

/** Saves the map's notes: in the map note for image maps, in UniverseView's settings for the world map. */
export async function saveMapNotes(mr: MapRenderer, notes: MapNote[], label: string) {
	if (!mr.isImageMap) {
		// Other worlds' notes are kept; the ones shown here (older untagged ones too) now belong to this world.
		const scope = mr.noteWorld();
		const others = (mr.plugin.settings.worldNotes ?? []).filter((n) => n.world !== undefined && n.world !== scope);
		mr.plugin.settings.worldNotes = [...others, ...notes.map((n) => ({ ...n, world: n.world ?? scope }))];
		await mr.plugin.saveSettings();
		mr.drawNotes();
		return;
	}
	const file = mr.plugin.app.vault.getAbstractFileByPath(mr.options.map);
	if (!(file instanceof TFile)) return;
	await mr.plugin.editFrontmatter(file, (f) => {
		if (notes.length) f.annotations = notes;
		else delete f.annotations;
	}, label);
}

export function drawNotes(mr: MapRenderer) {
	const layer = mr.noteLayer;
	if (!mr.map || !layer) return;
	layer.clearLayers();
	if (mr.options.showNotes === false) return;
	const notes = mr.mapNotes();
	notes.forEach((n, i) => {
		const pts = readPoints(n.points).map((p) => mr.pointToLatLng(p));
		if (!pts.length) return;
		const color = n.color || "#e8b33a";
		const menu = (evt: L.LeafletMouseEvent) => {
			L.DomEvent.stop(evt);
			const m = uvMenu();
			{
				m.addItem((it) => it.setTitle(n.kind === "note" ? "Edit the note…" : "Label and colour…").setIcon("pencil").onClick(() => mapNoteSheet(mr.plugin, { kind: n.kind, text: n.text, color }, (text, c) => {
					const next = [...notes];
					next[i] = { ...n, text, color: c };
					void mr.saveMapNotes(next, "Edit a map note");
				})));
			}
			if (n.kind !== "note") {
				m.addItem((it) => it.setTitle("Edit its shape").setIcon("spline").onClick(() =>
					mr.startEdit("", i, "route", {
						name: n.text || (n.kind === "line" ? "the line" : "the arrow"),
						points: readPoints(n.points),
						color,
						save: async (points) => {
							const next = [...mr.mapNotes()];
							next[i] = { ...next[i], points: writePoints(points) };
							await mr.saveMapNotes(next, "Edit a map line");
						},
					}),
				));
			}
			m.addItem((it) => it.setTitle("Erase in a box…").setIcon("box-select").onClick(() => mr.startErase()));
			// Removing comes last, set apart and in red, so it's never clicked instead of an edit.
			m.addSeparator();
			warningItem(m, `Delete this ${n.kind === "note" ? "note" : n.kind}`, "trash-2", () => void mr.saveMapNotes(notes.filter((_, j) => j !== i), "Delete a map note"));
			// Coastlines and other lines drawn at once share a colour: take them all off together.
			const same = notes.filter((x) => x.kind === n.kind && (x.color || "#e8b33a") === color);
			if (same.length > 1) {
				warningItem(m, `Delete all ${same.length} ${n.kind === "note" ? "notes" : "lines"} of this colour`, "trash", () => {
					void mr.saveMapNotes(notes.filter((x) => !same.includes(x)), `Delete ${same.length} map lines`).then(() => new Notice(`Deleted ${same.length} map ${n.kind === "note" ? "notes" : "lines"}. Undo puts them back.`));
				});
			}
			const lines = notes.filter((x) => x.kind !== "note");
			if (n.kind !== "note" && lines.length > same.length) {
				warningItem(m, `Delete every map line (${lines.length})`, "trash", () => {
					void mr.saveMapNotes(notes.filter((x) => x.kind === "note"), `Delete ${lines.length} map lines`).then(() => new Notice(`Deleted ${lines.length} map lines. Undo puts them back.`));
				});
			}
			m.showAtMouseEvent(evt.originalEvent);
		};
		if (n.kind === "note") {
			const card = el("div", { cls: "universeview-map-note", text: n.text ?? "" });
			card.style.setProperty("--note-color", color);
			const mk = L.marker(pts[0], { icon: L.divIcon({ html: card, className: "universeview-map-note-wrap", iconSize: [0, 0] }), keyboard: false }).addTo(layer);
			mk.on("contextmenu", menu);
			return;
		}
		if (pts.length < 2) return;
		const line = L.polyline(pts, { className: `universeview-map-line kind-${n.kind}`, weight: n.kind === "arrow" ? 4 : 3 }).addTo(layer);
		(line.getElement() as HTMLElement | undefined)?.style.setProperty("--note-color", color);
		line.on("contextmenu", menu);
		if (n.text) line.bindTooltip(n.text, { permanent: true, direction: "center", className: "universeview-map-line-label" });
		if (n.kind === "arrow") mr.arrowHead(layer, pts[pts.length - 2], pts[pts.length - 1], color, "universeview-move-head is-note");
	});
}
