import { panelSection, panelTile, toolPanel } from "./toolpanel";

/** One choice: its value, its label and its tooltip (the longer description). */
export type TileOption = [value: string, label: string, tip?: string];

/**
 * A row of tiles in place of a dropdown: the chosen one lit, the longer words in tooltips. Calls back with
 * the picked value and lights it. Wrapped in a flat tool panel so the tiles get the shared look.
 */
export function tileSet(parent: HTMLElement, options: TileOption[], current: string, pick: (v: string) => void, o: { label?: string; cls?: string } = {}): HTMLElement {
	const panel = toolPanel(parent, { cls: o.cls, label: o.label });
	const grid = panelSection(panel, undefined, "pics");
	const tiles: [string, HTMLElement][] = [];
	for (const [v, label, tip] of options) {
		const tile = panelTile(grid, {
			label,
			tip: tip ?? label,
			on: v === current,
			run: () => {
				for (const [tv, t] of tiles) {
					t.toggleClass("is-on", tv === v);
					t.setAttribute("aria-pressed", String(tv === v));
				}
				pick(v);
			},
		});
		tiles.push([v, tile]);
	}
	return panel;
}