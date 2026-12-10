import { BasesView, debounce, type BasesAllOptions, type BasesViewConfig, type QueryController } from "obsidian";
import type UniverseViewPlugin from "./main";
import type { Renderer } from "./codeblocks";
import { DEFAULT_TIMELINE_OPTIONS, TimelineRenderer, type TimelineOptions } from "./render/timeline";
import { DEFAULT_MAP_OPTIONS, MapRenderer, WORLD_MAP, type MapOptions } from "./render/map";
import { DEFAULT_FAMILY_OPTIONS, FamilyTreeRenderer } from "./render/family";
import { el, emptyState } from "./render/common";
import { baseMap, baseRoot } from "./index/bases";

type Kind = "timeline" | "map" | "family";

/**
 * A UniverseView view inside a base: the base's rows (notes, filtered and sorted by the base) are drawn by
 * the same renderer as the full view, narrowed to those notes. Rows UniverseView doesn't read drop out.
 */
class UniverseBasesView extends BasesView {
	type: string;
	private host: HTMLElement;
	private renderer?: Renderer;
	private keys = new Set<string>();
	/** What the renderer was built for; a change of it (another map, another root) builds it again. */
	private built = "";
	private timeline?: TimelineOptions;
	private map?: MapOptions;

	constructor(controller: QueryController, containerEl: HTMLElement, private plugin: UniverseViewPlugin, private kind: Kind) {
		super(controller);
		this.type = `universeview-${kind}`;
		containerEl.addClass("universeview-scope", "universeview-bases");
		this.host = el("div", { cls: "universeview-block-host universeview-bases-host" }, containerEl);
		const refresh = debounce(() => void this.renderer?.refresh(), 300, true);
		this.registerEvent(this.plugin.index.on("changed", () => (this.renderer ? refresh() : this.onDataUpdated())));
	}

	onDataUpdated() {
		if (!this.plugin.index.ready) return;
		const idx = this.plugin.index;
		const rows = (this.data?.data ?? []).map((r) => r.file?.path).filter((p): p is string => !!p && !!idx.get(p));
		this.keys.clear();
		for (const p of rows) this.keys.add(p);
		const opt = (k: string) => {
			const v = this.config?.get(k);
			return typeof v === "string" ? v : "";
		};
		const sig = this.kind === "map" ? opt("map") || baseMap(rows, idx) || WORLD_MAP : this.kind === "family" ? baseRoot(opt("root"), rows, idx) ?? "" : opt("group");
		if (!rows.length || (this.kind === "family" && !sig)) {
			this.destroyRenderer();
			this.host.empty();
			emptyState(this.host, "users", this.kind === "family" ? "No person here" : "No UniverseView notes here", this.kind === "family"
				? "This base has no person note in it. Add one, or name a person in the view's options."
				: "None of this base's notes is a person, place, event, group or other note UniverseView reads.");
			return;
		}
		if (this.renderer && sig === this.built) {
			void this.renderer.refresh();
			return;
		}
		this.destroyRenderer();
		this.host.empty();
		this.built = sig;
		const p = this.plugin;
		if (this.kind === "timeline") {
			const group = (["none", "category", "realm", "culture", "place", "person", "tag", "type"] as const).find((g) => g === sig) ?? "category";
			this.timeline = { ...structuredClone(DEFAULT_TIMELINE_OPTIONS), filter: { keys: this.keys }, group, lifespans: true, scenes: true };
			this.renderer = new TimelineRenderer(this.host, p, this.timeline, true);
		} else if (this.kind === "map") {
			this.map = { ...DEFAULT_MAP_OPTIONS, map: sig, only: this.keys };
			this.renderer = new MapRenderer(this.host, p, this.map, true);
		} else {
			this.renderer = new FamilyTreeRenderer(this.host, p, { ...DEFAULT_FAMILY_OPTIONS, root: sig }, true);
		}
	}

	private destroyRenderer() {
		this.renderer?.destroy();
		this.renderer = undefined;
		this.built = "";
	}

	onunload() {
		this.destroyRenderer();
	}
}

/** Registers UniverseView's views with Obsidian's Bases. Nothing happens when Bases is turned off. */
export function registerBasesViews(plugin: UniverseViewPlugin) {
	const make = (kind: Kind) => (controller: QueryController, containerEl: HTMLElement) => new UniverseBasesView(controller, containerEl, plugin, kind);
	try {
		plugin.registerBasesView("universeview-timeline", {
			name: "UniverseView timeline",
			icon: "calendar-range",
			factory: make("timeline"),
			options: (): BasesAllOptions[] => [{
				type: "dropdown", key: "group", displayName: "Lanes", default: "category",
				options: { category: "By category", none: "One lane", realm: "By realm", culture: "By society", place: "By place", person: "By person", type: "By type" },
			}],
		});
		plugin.registerBasesView("universeview-map", {
			name: "UniverseView map",
			icon: "map",
			factory: make("map"),
			options: (_c: BasesViewConfig): BasesAllOptions[] => [{
				type: "dropdown", key: "map", displayName: "Map", default: "",
				options: { "": "The one most of its places are on", [WORLD_MAP]: "World map", ...Object.fromEntries(plugin.index.all("map").map((m) => [m.key, m.name])) },
			}],
		});
		plugin.registerBasesView("universeview-family", {
			name: "UniverseView family tree",
			icon: "git-fork",
			factory: make("family"),
			options: (): BasesAllOptions[] => [{ type: "text", key: "root", displayName: "Tree of", placeholder: "First person in the base" }],
		});
	} catch {
		// Bases isn't there (an older Obsidian): the views simply aren't offered.
	}
}
