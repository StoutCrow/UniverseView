/**
 * Maps inside maps: a place names the map of its inside in `map-inside:` (a castle's floors, a city inside a
 * region). The way back up is worked out from the same property, so nothing else is stored.
 */
import { TFile, type Menu } from "obsidian";
import type UniverseViewPlugin from "../main";
import type { Entity } from "../types";
import { EntityPickerModal } from "./suggest";

const PROP = "map-inside";

/** The map of this place's inside, when it names one. */
export function mapInside(plugin: UniverseViewPlugin, place: Entity): Entity | undefined {
	const raw = place.props[PROP];
	const name = typeof raw === "string" ? /^\s*\[?\[?([^\]|#]+)/.exec(raw)?.[1].trim() : undefined;
	const ref = name ? plugin.index.resolveLink(name, place.path) : undefined;
	const map = ref ? plugin.index.get(ref.key) : undefined;
	return map?.type === "map" ? map : undefined;
}

/** The place this map is the inside of. */
export function placeAround(plugin: UniverseViewPlugin, mapKey: string): Entity | undefined {
	return plugin.index.all("place").find((p) => p.props[PROP] !== undefined && mapInside(plugin, p)?.key === mapKey);
}

export function innerMapItems(plugin: UniverseViewPlugin, menu: Menu, place: Entity) {
	const inside = mapInside(plugin, place);
	if (inside) menu.addItem((i) => i.setTitle(`Go inside: ${inside.name}`).setIcon("door-open").onClick(() => void plugin.openMap(inside.key)));
	menu.addItem((i) => i.setTitle(inside ? "Change the map inside…" : "Map inside this place…").setIcon("map-plus").onClick(() => {
		new EntityPickerModal(plugin, ["map"], (map) => {
			const file = plugin.app.vault.getAbstractFileByPath(place.path);
			if (file instanceof TFile) void plugin.editFrontmatter(file, (f) => (f[PROP] = `[[${map.name}]]`), "Map inside a place");
		}, "Which map shows the inside?").open();
	}));
}
