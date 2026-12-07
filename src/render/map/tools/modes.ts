/** Select, and the modes that are a row of tools: Shape, Draw, Pins, Travel (spec 10.2). */
import { Notice } from "obsidian";
import { MAPMAKING_MODULE } from "../../../index/mapmaking";
import { EntityPickerModal } from "../../../ui/suggest";
import { areaDatesSheet, newLandSheet } from "../../../ui/territoryactions";
import { panelSection, panelTile } from "../../../ui/toolpanel";
import type { Entity } from "../../../types";
import { el } from "../../common";
import type { MapTool, ModeHost, ModeId } from "../modehost";
import type { MapRenderer } from "../renderer";
import { WORLD_MAP } from "../shared";

/** Select is the map at rest: a click picks a land and shows its card (territories' selectRealm). */
export function selectTool(): MapTool {
	return { id: "select", letter: "v", icon: "mouse-pointer-2", label: "Select", open: () => undefined };
}

interface Tile { icon: string; label: string; hint: string; run: (mr: MapRenderer, e: Entity | undefined, n: number) => void; on?: boolean; section?: string; image?: boolean; making?: boolean; needsLand?: boolean; fold?: boolean }

export function tileTools(host: ModeHost): MapTool[] {
	const { env } = host;
	const plugin = env.plugin;
	const picker = (types: ("place" | "culture" | "person")[] | undefined, title: string, run: (e: Entity) => void) => new EntityPickerModal(plugin, types, run, title).open();

	const mode = (id: ModeId, letter: string, icon: string, label: string, tiles: () => Tile[]): MapTool => ({
		id,
		letter,
		icon,
		label,
		open(panel) {
			const image = env.options().map !== WORLD_MAP;
			const making = plugin.moduleOn(MAPMAKING_MODULE);
			const picked = host.land;
			const e = picked ? plugin.index.get(picked.key) : undefined;
			const all = tiles().filter((t) => (!t.image || image) && (!t.making || making));
			if (all.some((t) => t.needsLand)) el("div", { cls: "uv-tp-sub", text: e ? e.name : "Click a land to change its shape." }, panel);
			// A land's own tools only once there is a land, and the rarer ones folded away.
			const list = all.filter((t) => !t.needsLand || e);
			const rows = (parent: HTMLElement, section: string | undefined, of: Tile[]) => {
				const grid = panelSection(parent, section, "rows");
				for (const t of of) panelTile(grid, { icon: t.icon, label: t.label, hint: t.hint, on: t.on, run: () => {
					const mr = env.renderer();
					if (!mr) return;
					mr.endMode();
					env.setPlacing(false);
					t.run(mr, e, picked?.n ?? 0);
				} });
			};
			for (const section of [...new Set(list.filter((t) => !t.fold).map((t) => t.section))]) rows(panel, section, list.filter((t) => !t.fold && t.section === section));
			const folded = list.filter((t) => t.fold);
			if (folded.length) {
				const more = el("details", { cls: "uv-mode-more" }, panel);
				el("summary", { text: id === "draw" ? "Read the picture" : "More" }, more);
				rows(more, undefined, folded);
			}
		},
		close: () => {
			env.setPlacing(false);
			env.renderer()?.endMode();
		},
	});

	return [
		mode("shape", "r", "pencil-ruler", "Shape", () => [
			{ icon: "pencil", label: "Reshape", hint: "Drag its corners", needsLand: true, run: (mr, e, n) => mr.startEdit(e!.key, n) },
			{ fold: true, icon: "spline", label: "Simplify", hint: "Fewer corners", needsLand: true, run: (mr, e, n) => mr.startSimplify(e!.key, n) },
			{ icon: "scissors", label: "Cut", hint: "Split a land off along a line", needsLand: true, run: (mr, e) => mr.startSplit(e!.key) },
			{ fold: true, icon: "expand", label: "Grow", hint: "Out to its neighbours", needsLand: true, run: (mr, e, n) => mr.startGrow(e!.key, n) },
			{ icon: "lasso", label: "Expand", hint: "Circle new ground into it", needsLand: true, run: (mr, e, n) => mr.startExpand(e!.key, n) },
			{ icon: "brush", label: "Brush", hint: "Add, push or rub out", needsLand: true, run: (mr, e, n) => mr.startBrush(e!.key, n) },
			{ fold: true, icon: "square-plus", label: "New area", hint: "An island or exclave", needsLand: true, run: (mr, e) => mr.startPaint(e!.key) },
			{ fold: true, icon: "paint-bucket", label: "Fill", hint: "Up to the picture's borders", needsLand: true, image: true, run: (mr, e, n) => void mr.startFill(e!.key, n) },
			{ fold: true, icon: "flag", label: "Occupied area", hint: "Held for a while, with dates", needsLand: true, run: (mr, e) => mr.startPaint(e!.key, true) },
			{ fold: true, icon: "square-plus", label: "New land inside", hint: "Name it, then draw it", needsLand: true, run: (mr, e) => newLandSheet(plugin, e!, (file) => mr.startPaint(file.path)) },
			{ section: "Over time", icon: "calendar-range", label: "Dates", hint: "When this area applies", needsLand: true, run: (mr, e, n) => areaDatesSheet(plugin, e!, mr.options.map, n, mr.areasHere(e!).find((a) => a.n === n)?.t) },
			{ section: "Over time", icon: "history", label: "New borders", hint: "Another outline from a date", needsLand: true, run: (mr, e, n) => mr.bordersFrom(e!, n) },
			{ section: "Remove", icon: "trash-2", label: "Delete this area", hint: "Undo puts it back", needsLand: true, run: (mr, e, n) => {
				host.land = undefined;
				void plugin.deleteArea(e!.key, mr.options.map, n);
				host.show("shape");
			} },
			{ fold: true, icon: "trash", label: "Delete all its areas", hint: "On this map; Undo puts them back", needsLand: true, run: (mr, e) => {
				host.land = undefined;
				void mr.deleteAreas(e!.key, mr.areasHere(e!).map((a) => a.n));
				host.show("shape");
			} },
			{ icon: "box-select", label: "Erase in a box", hint: "Lines, notes, areas", run: (mr) => mr.startErase() },
			{ icon: "shield-check", label: "Check borders", hint: "Overlaps, gaps, stray pieces", run: (mr) => void mr.checkBorders(!mr.checkingBorders) },
		]),
		mode("draw", "d", "pen-line", "Draw", () => [
			{ icon: "route", label: "Route", hint: "A road, river or sea lane", run: (mr) => picker(undefined, "Whose route?", (x) => mr.startRoute(x.key)) },
			{ icon: "sticky-note", label: "Notes", hint: "Sticky notes, arrows, lines", run: (mr) => mr.startAnnotate() },
			{ icon: "trees", label: "Land cover", hint: "Forest, desert, mountains…", making: true, image: true, run: (mr) => mr.startCover() },
			{ icon: "type", label: "Names", hint: "Seas, ranges, regions", making: true, image: true, run: (mr) => mr.startLettering() },
			{ icon: "map-pin-plus", label: "Markers", hint: "Ruins, mines, shrines, ports…", making: true, image: true, run: (mr) => mr.startMarkers() },
			{ fold: true, icon: "image-down", label: "Lands from colours", hint: "A coloured political map", image: true, run: (mr) => void mr.importColours() },
			{ fold: true, icon: "land-plot", label: "Lands from seats", hint: "Share the land between seats", image: true, run: (mr) => void mr.startBorders() },
			{ fold: true, icon: "swatch-book", label: "Cover from colours", hint: "Land cover", image: true, making: true, run: (mr) => void mr.importCover() },
			{ fold: true, icon: "scan-eye", label: "Find all like this", hint: "Box one symbol", image: true, making: true, run: (mr) => void mr.startSymbols() },
			{ fold: true, icon: "waves", label: "Coasts", hint: "As areas or lines", image: true, run: (mr) => void mr.startCoast() },
			{ fold: true, icon: "spline", label: "Roads and rivers", hint: "As routes", image: true, run: (mr) => void mr.startTraceLines() },
		]),
		mode("pins", "n", "map-pin", "Pins", () => [
			{ icon: "map-pin-plus", label: "Place a pin", hint: "Click where a place goes", run: () => env.setPlacing(true) },
			{ icon: "plus", label: "New place", hint: "A new note, then its pin", run: () => void plugin.createEntityPrompt({ type: "place", map: env.options().map !== WORLD_MAP ? plugin.index.get(env.options().map)?.name : undefined }) },
			{ icon: "move", label: "Move pins", hint: "Drag them; positions are saved", on: !!env.options().editable, run: () => {
				env.options().editable = !env.options().editable;
				env.update();
				host.show("pins");
			} },
		]),
		mode("travel", "t", "navigation", "Travel", () => [
			{ icon: "ruler", label: "Measure", hint: "Distance and travel time", run: (mr) => mr.startMeasure() },
			{ icon: "navigation", label: "Journey", hint: "Along roads, rivers, sea lanes", run: (mr) => picker(["place"], "Journey from which place?", (x) => mr.journeyFrom(x.key)) },
			{ icon: "radar", label: "Rings", hint: "1, 3, 7 and 14 days", run: (mr) => picker(["place"], "Rings around which place?", (x) => {
				const ll = mr.latLngOf(x.key);
				if (ll) mr.startRings(ll, x.name);
				else new Notice(`${x.name} isn't on this map.`);
			}) },
		]),
	];
}
