/** One window for everything UniverseView can read off a map picture; each choice runs its own tool and preview. */
import { Modal } from "obsidian";
import { MAPMAKING_MODULE } from "../index/mapmaking";
import type UniverseViewPlugin from "../main";
import type { MapRenderer } from "../render/map/renderer";
import { panelSection, panelTile } from "./toolpanel";

export class ReadPictureModal extends Modal {
	constructor(private plugin: UniverseViewPlugin, private mr: MapRenderer) {
		super(plugin.app);
	}

	onOpen() {
		this.containerEl.addClass("universeview-scope-host");
		this.modalEl.addClass("universeview-scope", "uv-read-modal");
		this.titleEl.setText("Read the picture");
		this.contentEl.createEl("p", { text: "Pick what to read off this map. You see what was found before anything is saved, and Undo takes it back." });
		const mr = this.mr;
		const making = this.plugin.moduleOn(MAPMAKING_MODULE);
		const group = (label: string, rows: { icon: string; label: string; hint: string; making?: boolean; run: () => void }[]) => {
			const list = rows.filter((r) => !r.making || making);
			const grid = panelSection(this.contentEl, label, "rows");
			for (const r of list) {
				panelTile(grid, { icon: r.icon, label: r.label, hint: r.hint, run: () => {
					this.close();
					mr.endMode();
					r.run();
				} });
			}
		};
		group("Lands and borders", [
			{ icon: "image-down", label: "Lands from colours", hint: "A coloured political map: each colour becomes a land", run: () => void mr.importColours() },
			{ icon: "land-plot", label: "Lands from seats", hint: "Share the ground between the seats you have placed", run: () => void mr.startBorders() },
			{ icon: "waves", label: "Coasts", hint: "The shoreline, as areas or lines", run: () => void mr.startCoast() },
		]);
		group("Lines and features", [
			{ icon: "spline", label: "Roads and rivers", hint: "Drawn lines become routes", run: () => void mr.startTraceLines() },
			{ icon: "swatch-book", label: "Cover from colours", hint: "Forest, desert and other ground", making: true, run: () => void mr.importCover() },
			{ icon: "scan-eye", label: "Find all like this", hint: "Box one symbol to find the rest", making: true, run: () => void mr.startSymbols() },
		]);
	}

	onClose() {
		this.contentEl.empty();
	}
}
