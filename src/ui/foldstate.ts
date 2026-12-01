/** Small panels and toolbars that can be folded to their arrow keep that choice in `settings.foldedPanels`. */
export function isFolded(list: string[] | undefined, id: string): boolean {
	return (list ?? []).includes(id);
}

/** The list with `id` flipped: added when it was open, removed when it was folded. */
export function toggleFolded(list: string[] | undefined, id: string): string[] {
	const now = list ?? [];
	return now.includes(id) ? now.filter((x) => x !== id) : [...now, id];
}

/** The fold choice for panel `id`, as `panelHead` wants it: where it stands now, and how to keep a change. */
export function foldState(plugin: { settings: { foldedPanels?: string[] }; saveSettings(): Promise<void> }, id: string): { folded: boolean; save: (folded: boolean) => void } {
	return {
		folded: isFolded(plugin.settings.foldedPanels, id),
		save: (folded) => {
			if (isFolded(plugin.settings.foldedPanels, id) !== folded) plugin.settings.foldedPanels = toggleFolded(plugin.settings.foldedPanels, id);
			void plugin.saveSettings();
		},
	};
}
