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
import { SHAPE_TOOLS as S, shapeKeyOfLabel, toolTip } from "../../../index/mapkeys";

/** Select is the map at rest: a click picks a land and shows its card (territories' selectRealm). */
export function selectTool(): MapTool {
	return { id: "select", letter: "v", icon: "mouse-pointer-2", label: "Select", open: () => undefined };
}

interface Tile { icon: string; label: string; hint: string; key?: string; run: (mr: MapRenderer, e: Entity | undefined, n: number) => void; on?: boolean; section?: string; image?: boolean; making?: boolean; needsLand?: boolean }

export function tileTools(host: ModeHost): MapTool[] {
	const { env } = host;
	const plugin = env.plugin;
	const picker = (types: ("place" | "culture" | "person")[] | undefined, title: string, run: (e: Entity) => void) => new EntityPickerModal(plugin, types, run, title).open();

	const mode = (id: ModeId, letter: string, icon: string, label: string, tiles: () => Tile[], dated = false, pics = false): MapTool => {
		// The tiles this map offers now, and the land they work on.
		const shown = () => {
			const image = env.options().map !== WORLD_MAP;
			const making = plugin.moduleOn(MAPMAKING_MODULE);
			const picked = host.land;
			const e = picked ? plugin.index.get(picked.key) : undefined;
			// Each key as the writer set it (Settings, or Map shortcut keys).
			const own = plugin.settings.mapKeys;
			const list = tiles().filter((t) => (!t.image || image) && (!t.making || making)).map((t) => (t.key ? { ...t, key: shapeKeyOfLabel(own, t.label) ?? t.key } : t));
			return { list, e, picked };
		};
		const runTile = (t: Tile, e: Entity | undefined, n: number) => {
			const mr = env.renderer();
			if (!mr) return;
			mr.endMode();
			env.setPlacing(false);
			t.run(mr, e, n);
		};
		return {
			id,
			dated,
			letter,
			icon,
			label,
			open(panel) {
				const { list, e, picked } = shown();
				if (list.some((t) => t.needsLand)) el("div", { cls: "uv-tp-sub", text: e ? e.name : "Pick a land first: Select (V), then click it." }, panel);
				for (const section of [...new Set(list.map((t) => t.section))]) {
					const grid = panelSection(panel, section, pics ? "pics" : "rows");
					for (const t of list.filter((x) => x.section === section)) {
						const b = panelTile(grid, { icon: t.icon, label: t.label, hint: t.hint, tip: toolTip(t), on: t.on, run: () => runTile(t, e, picked?.n ?? 0) });
						if (t.needsLand && !e) b.disabled = true;
					}
				}
			},
			// A tool's key (on its tip) runs it while this is the mode and no tool is running.
			onKey(key) {
				const { list, e, picked } = shown();
				const t = list.find((x) => x.key === key);
				const mr = env.renderer();
				if (!t || !mr || mr.mode !== "none" || (t.needsLand && !e) || mr.root.doc.querySelector(".modal-container")) return false;
				runTile(t, e, picked?.n ?? 0);
				return true;
			},
			close: () => {
				env.setPlacing(false);
				env.renderer()?.endMode();
			},
		};
	};

	return [
		// Icon rows of at most five, named by their tooltips: the whole list fits without scrolling.
		mode("shape", "r", "pencil-ruler", "Shape", () => [
			{ section: "Outline", ...S.reshape, needsLand: true, run: (mr, e, n) => mr.startEdit(e!.key, n) },
			{ section: "Outline", ...S.simplify, needsLand: true, run: (mr, e, n) => mr.startSimplify(e!.key, n) },
			{ section: "Outline", ...S.smooth, needsLand: true, run: (mr, e, n) => void smoothArea(mr, e!, n) },
			{ section: "Outline", ...S.move, needsLand: true, run: (mr, e, n) => moveArea(mr, e!, n) },
			{ section: "Outline", ...S.takeIn, needsLand: true, run: (mr, e, n) => takeIn(mr, e!, n) },
			{ section: "Split and grow", ...S.split, needsLand: true, run: (mr, e) => mr.startSplit(e!.key) },
			{ section: "Split and grow", ...S.cut, needsLand: true, run: (mr, e, n) => cutSeveral(mr, e!, n) },
			{ section: "Split and grow", ...S.grow, needsLand: true, run: (mr, e, n) => mr.startGrow(e!.key, n) },
			{ section: "Split and grow", ...S.expand, needsLand: true, run: (mr, e, n) => mr.startExpand(e!.key, n) },
			{ section: "Split and grow", ...S.newLand, needsLand: true, run: (mr, e) => newLandSheet(plugin, e!, (file) => mr.startPaint(file.path)) },
			{ section: "More ground", ...S.brush, needsLand: true, run: (mr, e, n) => mr.startBrush(e!.key, n) },
			{ section: "More ground", ...S.newArea, needsLand: true, run: (mr, e) => mr.startPaint(e!.key) },
			{ section: "More ground", ...S.fill, needsLand: true, image: true, run: (mr, e, n) => void mr.startFill(e!.key, n) },
			{ section: "More ground", ...S.occupied, needsLand: true, run: (mr, e) => mr.startPaint(e!.key, true) },
			// One home for each kind of erasing: the brush, the box, and the whole area.
			{ section: "Take away", ...S.erase, needsLand: true, run: (mr, e, n) => mr.startBrush(e!.key, n, true) },
			{ section: "Take away", ...S.box, run: (mr) => mr.startErase() },
			{ section: "Take away", ...S.remove, needsLand: true, run: (mr, e, n) => {
				host.land = undefined;
				deleteAreaFlow(plugin, e!, mr.options.map, n, mr.areasHere(e!));
				host.show("shape");
			} },
			{ section: "Over time", ...S.borders, needsLand: true, run: (mr, e, n) => mr.bordersFrom(e!, n) },
			{ section: "Over time", ...S.end, needsLand: true, run: (mr, e, n) => endAreaSheet(plugin, e!, mr.options.map, n, mr.areasHere(e!).find((a) => a.n === n)?.t) },
			{ section: "Over time", ...S.dates, needsLand: true, run: (mr, e, n) => areaDatesSheet(plugin, e!, mr.options.map, n, mr.areasHere(e!).find((a) => a.n === n)?.t) },
			{ section: "Over time", ...S.check, run: (mr) => void mr.checkBorders(!mr.checkingBorders) },
		], true, true),		mode("draw", "d", "pen-line", "Draw", () => [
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
