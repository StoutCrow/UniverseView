import { type ViewStateResult } from "obsidian";
import { optionsButton, type OptionEntry } from "../render/optionsmenu";
import { EntityPickerModal } from "../ui/suggest";
import type { EntityType } from "../types";
import { DEFAULT_NETWORK_OPTIONS, NetworkOptions, NetworkRenderer } from "../render/network";
import { iconButton } from "../render/common";
import { UniverseViewBase, TimeSlider } from "./base";

export const VIEW_NETWORK = "chronicle-network";

const TYPE_CHIPS: [EntityType, string, string][] = [
	["person", "People", "user-round"],
	["culture", "Societies", "flag"],
	["place", "Places", "map-pin"],
	["event", "Events", "calendar-clock"],
	["object", "Objects", "gem"],
];

export class NetworkView extends UniverseViewBase {
	protected exportable = true;
	private options: NetworkOptions = structuredClone(DEFAULT_NETWORK_OPTIONS);
	private renderer?: NetworkRenderer;
	private slider?: TimeSlider;

	getViewType() {
		return VIEW_NETWORK;
	}
	getDisplayText() {
		return "Connections";
	}
	getIcon() {
		return "waypoints";
	}

	getState(): Record<string, unknown> {
		return { options: this.options };
	}

	async setState(state: unknown, result: ViewStateResult) {
		const s = state as { options?: Partial<NetworkOptions> } | undefined;
		if (s?.options) {
			this.options = { ...this.options, ...s.options };
			if (this.isBuilt) {
				this.fillToolbar();
				this.update(false);
			}
		}
		await super.setState(state, result);
	}

	protected build() {
		this.options.filter.folder ??= this.defaultScope();
		this.fillToolbar();
		this.renderer = new NetworkRenderer(this.body, this.plugin, this.options, false, this.hoverHost);
		this.renderer.onToggleLinks = (group, show) => {
			const hidden = new Set(this.options.hiddenLinks ?? []);
			if (show) hidden.delete(group);
			else hidden.add(group);
			this.options.hiddenLinks = [...hidden];
			this.update();
		};
		this.renderer.onPinned = () => {
			this.app.workspace.requestSaveLayout();
			this.fillToolbar();
		};
	}

	private update(save = true) {
		if (!this.renderer) return;
		this.renderer.options = this.options;
		this.renderer.refresh();
		if (save) this.app.workspace.requestSaveLayout();
	}

	private fillToolbar() {
		this.rebuildToolbar((s) => {
			const o = this.options;
				const left = s.subject;
				this.modeSwitch(s.mode, VIEW_NETWORK);
				this.searchBox(left, o.filter.search ?? "", "Filter…", (v) => {
					o.filter.search = v || undefined;
					this.update();
				});
				this.entityPicker(left, undefined, o.focus, "Focus on…", (k) => {
					o.focus = k;
					this.update();
				});
				this.scopePicker(left, o.filter.folder, (v) => {
					o.filter.folder = v;
					this.slider?.updateRange();
					this.update();
				});
				optionsButton(s.options, () => {
					// Kinds of link are switched in the key under the graph; kinds of note here, with how it is drawn.
					const list: OptionEntry[] = [{ type: "heading", label: "Notes shown" }];
					for (const [type, label] of TYPE_CHIPS) {
						list.push({ type: "toggle", label, get: () => o.types.includes(type), set: (v) => {
							o.types = v ? [...o.types, type] : o.types.filter((t) => t !== type);
							this.update();
						} });
					}
					list.push({ type: "heading", label: "Drawing" });
					list.push({ type: "choice", label: "Steps from the focus", options: [["1", "1 step"], ["2", "2 steps"], ["3", "3 steps"], ["4", "4 steps"]], get: () => String(o.depth), set: (v) => { o.depth = +v; this.update(); } });
					list.push({ type: "toggle", label: "Names on the dots", get: () => o.labels, set: (v) => { o.labels = v; this.update(); } });
					list.push({
						type: "toggle", label: "Draw links (or hold Alt and drag)", get: () => !!this.renderer?.linkMode, set: (v) => {
							if (this.renderer) this.renderer.linkMode = v;
						},
					});
					list.push({ type: "toggle", label: "Fade other times instead of hiding them", get: () => !!o.fade, set: (v) => { o.fade = v; this.update(); } });
					list.push({
						type: "action", label: "The web as one person knows it…", icon: "eye", run: () => new EntityPickerModal(this.plugin, ["person"], (p) => {
							o.pov = p.key;
							this.fillToolbar();
							this.update();
						}, "Seen by whom?").open(),
					});
					const pins = Object.keys(o.pinned ?? {}).length;
					if (pins) list.push({ type: "action", label: `Unpin the ${pins} placed notes`, icon: "pin-off", run: () => this.renderer?.unpin() });
					return list;
				});
				const chips = s.subject;
				if (o.pov) this.povChip(chips, o.pov, "The web as this viewpoint knows it: click to show everything again", () => {
					o.pov = undefined;
					this.fillToolbar();
					this.update();
				});
				else this.viewpointButton(chips, o.pov, (next) => {
					o.pov = next;
					this.fillToolbar();
					this.update();
				});
				// A toolbar drawn again makes a new slider: the old one stops and leaves the clock.
				this.slider?.destroy();
				this.slider = new TimeSlider(
					s.time,
					this.plugin,
					() => this.plugin.index.dominantCalendar(o.filter.folder),
					() => o.filter.folder,
					o.at,
					(day) => {
						const idx = this.plugin.index;
						const same = idx.timeStep(day) === idx.timeStep(o.at);
						o.at = day;
						if (same) this.app.workspace.requestSaveLayout();
						else this.update();
					},
				);
				iconButton(s.zoom, "zoom-out", "Zoom out", () => this.renderer?.zoomBy(1 / 1.25));
				iconButton(s.zoom, "zoom-in", "Zoom in", () => this.renderer?.zoomBy(1.25));
				iconButton(s.zoom, "maximize", "Fit everything", () => this.renderer?.fit());
				// Last, as in every view: New (the window asks which kind of note).
				iconButton(s.create, "plus", "New note", () => this.plugin.createEntityPrompt(), "mod-cta-icon");
		});
	}

	protected onIndexChanged() {
		// The "Seen by" chip names a note, which may only now be in the index (or renamed).
		if (this.options.pov) {
			this.slider?.destroy();
			this.fillToolbar();
		}
		this.slider?.updateRange();
		this.renderer?.refresh();
	}

	async onClose() {
		this.slider?.destroy();
		this.renderer?.destroy();
	}
}
