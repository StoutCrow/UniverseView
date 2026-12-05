import type UniverseViewPlugin from "../main";
import type { MapRenderer } from "../render/map/renderer";
import { el } from "../render/common";

/** What the map views offer these tools (kept as shapes, so this file doesn't pull the views in). */
type MapLike = { mapRenderer?: MapRenderer };
type HubLike = { hostedMaps?: () => MapLike[] };

/** The map drawings that are open: the one in the most recently used view first. */
export function openMapRenderers(plugin: UniverseViewPlugin): MapRenderer[] {
	const ws = plugin.app.workspace;
	const views = [ws.getMostRecentLeaf()?.view, ...ws.getLeavesOfType("chronicle-map").map((l) => l.view), ...ws.getLeavesOfType("chronicle-hub").map((l) => l.view)];
	const out: MapRenderer[] = [];
	for (const v of views) {
		const maps = (v as HubLike | undefined)?.hostedMaps?.() ?? [v as MapLike | undefined];
		for (const m of maps) if (m?.mapRenderer && !out.includes(m.mapRenderer)) out.push(m.mapRenderer);
	}
	return out;
}

/** The land selected on the map in front, if the most recently used view is a map. */
export function selectedLand(plugin: UniverseViewPlugin): string | undefined {
	const v = plugin.app.workspace.getMostRecentLeaf()?.view;
	const maps = (v as HubLike | undefined)?.hostedMaps?.() ?? [v as MapLike | undefined];
	return maps[0]?.mapRenderer?.selectedRealm;
}

/**
 * "Pick on map": the person clicks lands on the open map; a bar shows how many are chosen. Done hands back the keys,
 * Cancel (or Esc) hands back undefined. Clicking a chosen land again takes it out. Returns false when no map is open.
 */
export function pickLandsOnMap(plugin: UniverseViewPlugin, start: string[], done: (keys: string[] | undefined) => void): boolean {
	const mr = openMapRenderers(plugin)[0];
	if (!mr) return false;
	const chosen = new Set(start);
	const bar = el("div", { cls: "uv-land-pick", attr: { role: "group", "aria-label": "Pick lands on the map" } }, mr.root);
	el("span", { cls: "uv-land-pick-text", text: "Click lands on the map" }, bar);
	const count = el("span", { cls: "universeview-linkchip uv-land-pick-count", attr: { "aria-live": "polite" } }, bar);
	const ok = el("button", { cls: "mod-cta", text: "Done" }, bar);
	const no = el("button", { text: "Cancel" }, bar);
	const paint = () => {
		count.setText(`${chosen.size} chosen`);
		for (const a of mr.areaPolys) a.poly.getElement()?.toggleClass("uv-land-chosen", chosen.has(a.owner) || a.chain.some((c) => chosen.has(c)));
	};
	const end = (keys: string[] | undefined) => {
		mr.landPick = undefined;
		mr.root.doc.removeEventListener("keydown", onKey, true);
		for (const a of mr.areaPolys) a.poly.getElement()?.removeClass("uv-land-chosen");
		bar.remove();
		done(keys);
	};
	const onKey = (evt: KeyboardEvent) => {
		if (evt.key !== "Escape") return;
		evt.preventDefault();
		evt.stopPropagation();
		end(undefined);
	};
	mr.landPick = (key) => {
		if (!chosen.delete(key)) chosen.add(key);
		paint();
	};
	ok.addEventListener("click", () => end([...chosen]));
	no.addEventListener("click", () => end(undefined));
	mr.root.doc.addEventListener("keydown", onKey, true);
	paint();
	window.setTimeout(() => ok.focus(), 10);
	return true;
}
