/** Select, and the modes that are a row of tools: Shape, Draw, Pins, Travel (spec 10.2). */
import { Notice } from "obsidian";
import { MAPMAKING_MODULE } from "../../../index/mapmaking";
import { ReadPictureModal } from "../../../ui/ReadPictureModal";
import { EntityPickerModal } from "../../../ui/suggest";
import { areaDatesSheet, deleteAreaFlow, endAreaSheet, newLandSheet } from "../../../ui/territoryactions";
import { panelSection, panelTile } from "../../../ui/toolpanel";
import type { Entity } from "../../../types";
import { el } from "../../common";
import type { MapTool, ModeHost, ModeId } from "../modehost";
import type { MapRenderer } from "../renderer";
import { cutSeveral, moveArea, smoothArea, takeIn } from "./areaedit";
import { WORLD_MAP } from "../shared";

/** Select is the map at rest: a click picks a land and shows its card (territories' selectRealm). */
export function selectTool(): MapTool {
	return { id: "select", letter: "v", icon: "mouse-pointer-2", label: "Select", open: () => undefined };
}

interface Tile { icon: string; label: string; hint: string; run: (mr: MapRenderer, e: Entity | undefined, n: number) => void; on?: boolean; section?: string; image?: boolean; making?: boolean; needsLand?: boolean }

export function tileTools(host: ModeHost): MapTool[] {
	const { env } = host;
	const plugin = env.plugin;
	const picker = (types: ("place" | "culture" | "person")[] | undefined, title: string, run: (e: Entity) => void) => new EntityPickerModal(plugin, types, run, title).open();

	const mode = (id: ModeId, letter: string, icon: string, label: string, tiles: () => Tile[], dated = false): MapTool => ({
		id,
		dated,
		letter,
		icon,
		label,
		open(panel) {
			const image = env.options().map !== WORLD_MAP;
			const making = plugin.moduleOn(MAPMAKING_MODULE);
			const picked = host.land;
			const e = picked ? plugin.index.get(picked.key) : undefined;
			const list = tiles().filter((t) => (!t.image || image) && (!t.making || making));
			if (list.some((t) => t.needsLand)) el("div", { cls: "uv-tp-sub", text: e ? e.name : "Pick a land first: Select (V), then click it." }, panel);
			for (const section of [...new Set(list.map((t) => t.section))]) {
				const grid = panelSection(panel, section, "rows");
				for (const t of list.filter((x) => x.section === section)) {
					const b = panelTile(grid, { icon: t.icon, label: t.label, hint: t.hint, on: t.on, run: () => {
						const mr = env.renderer();
						if (!mr) return;
						mr.endMode();
						env.setPlacing(false);
						t.run(mr, e, picked?.n ?? 0);
					} });
					if (t.needsLand && !e) b.disabled = true;
				}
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
			{ icon: "spline", label: "Simplify", hint: "Fewer corners", needsLand: true, run: (mr, e, n) => mr.startSimplify(e!.key, n) },
			{ icon: "scissors", label: "Split", hint: "Cut a land off along a line", needsLand: true, run: (mr, e) => mr.startSplit(e!.key) },
			{ icon: "layout-grid", label: "Cut into lands", hint: "Several lines, then name each piece", needsLand: true, run: (mr, e, n) => cutSeveral(mr, e!, n) },
			{ icon: "expand", label: "Grow", hint: "Out to its neighbours", needsLand: true, run: (mr, e, n) => mr.startGrow(e!.key, n) },
			{ icon: "lasso", label: "Expand", hint: "Circle new ground into it", needsLand: true, run: (mr, e, n) => mr.startExpand(e!.key, n) },
			{ section: "More ground", icon: "brush", label: "Brush", hint: "Add, push or rub out", needsLand: true, run: (mr, e, n) => mr.startBrush(e!.key, n) },
			{ section: "Less ground", icon: "eraser", label: "Erase", hint: "Brush or lasso land out of it", needsLand: true, run: (mr, e, n) => mr.startBrush(e!.key, n, true) },
			{ section: "More ground", icon: "square-plus", label: "New area", hint: "An island or exclave", needsLand: true, run: (mr, e) => mr.startPaint(e!.key) },
			{ section: "More ground", icon: "paint-bucket", label: "Fill", hint: "Up to the picture's borders", needsLand: true, image: true, run: (mr, e, n) => void mr.startFill(e!.key, n) },
			{ section: "More ground", icon: "flag", label: "Occupied", hint: "Paint ground this land holds for a while, with dates", needsLand: true, run: (mr, e) => mr.startPaint(e!.key, true) },
			{ section: "More ground", icon: "square-plus", label: "New land", hint: "Name it, then draw it", needsLand: true, run: (mr, e) => newLandSheet(plugin, e!, (file) => mr.startPaint(file.path)) },
			{ section: "Tidy the outline", icon: "git-merge", label: "Take in a neighbour", hint: "Click an area touching this one: it joins", needsLand: true, run: (mr, e, n) => takeIn(mr, e!, n) },
			{ section: "Tidy the outline", icon: "move", label: "Move area", hint: "Drag the whole outline", needsLand: true, run: (mr, e, n) => moveArea(mr, e!, n) },
			{ section: "Tidy the outline", icon: "wand-sparkles", label: "Smooth", hint: "Round the corners no neighbour shares", needsLand: true, run: (mr, e, n) => void smoothArea(mr, e!, n) },
			{ section: "Over time", icon: "history", label: "New borders", hint: "CHANGED: from a date on, different borders (the old ones stay in the history)", needsLand: true, run: (mr, e, n) => mr.bordersFrom(e!, n) },
			{ section: "Over time", icon: "calendar-x", label: "End", hint: "ENDED: from a date on, this land stops existing here (kept in the history)", needsLand: true, run: (mr, e, n) => endAreaSheet(plugin, e!, mr.options.map, n, mr.areasHere(e!).find((a) => a.n === n)?.t) },
			{ section: "Over time", icon: "calendar-range", label: "Dates", hint: "When this area applies: from, to, or always", needsLand: true, run: (mr, e, n) => areaDatesSheet(plugin, e!, mr.options.map, n, mr.areasHere(e!).find((a) => a.n === n)?.t) },
			{ section: "Remove", icon: "trash-2", label: "Delete", hint: "Off the map for good, with its history (Undo puts it back); End or New borders keep it", needsLand: true, run: (mr, e, n) => {
				host.land = undefined;
				deleteAreaFlow(plugin, e!, mr.options.map, n, mr.areasHere(e!));
				host.show("shape");
			} },
			{ icon: "box-select", label: "Erase in a box", hint: "Lines, notes, areas", run: (mr) => mr.startErase() },
			{ icon: "shield-check", label: "Check borders", hint: "Overlaps, gaps, stray pieces", run: (mr) => void mr.checkBorders(!mr.checkingBorders) },
		], true),
		mode("draw", "d", "pen-line", "Draw", () => [
			{ icon: "route", label: "Route", hint: "A road, river or sea lane", run: (mr) => picker(undefined, "Whose route?", (x) => mr.startRoute(x.key)) },
			{ icon: "sticky-note", label: "Notes", hint: "Sticky notes, arrows, lines", run: (mr) => mr.startAnnotate() },
			{ icon: "trees", label: "Land cover", hint: "Forest, desert, mountains…", making: true, image: true, run: (mr) => mr.startCover() },
			{ icon: "type", label: "Names", hint: "Seas, ranges, regions", making: true, image: true, run: (mr) => mr.startLettering() },
			{ icon: "map-pin-plus", label: "Markers", hint: "Ruins, mines, shrines, ports…", making: true, image: true, run: (mr) => mr.startMarkers() },
			{ section: "Read the picture", icon: "image", label: "Read the picture…", hint: "All of these in one window", image: true, run: (mr) => new ReadPictureModal(plugin, mr).open() },
			{ section: "Read the picture", icon: "image-down", label: "Lands from colours", hint: "A coloured political map", image: true, run: (mr) => void mr.importColours() },
			{ section: "Read the picture", icon: "land-plot", label: "Lands from seats", hint: "Share the land between seats", image: true, run: (mr) => void mr.startBorders() },
			{ section: "Read the picture", icon: "swatch-book", label: "Cover from colours", hint: "Land cover", image: true, making: true, run: (mr) => void mr.importCover() },
			{ section: "Read the picture", icon: "scan-eye", label: "Find all like this", hint: "Box one symbol", image: true, making: true, run: (mr) => void mr.startSymbols() },
			{ section: "Read the picture", icon: "waves", label: "Coasts", hint: "As areas or lines", image: true, run: (mr) => void mr.startCoast() },
			{ section: "Read the picture", icon: "spline", label: "Roads and rivers", hint: "As routes", image: true, run: (mr) => void mr.startTraceLines() },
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
