/** What the land palette does when it is asked to open, and which colour a new land gets. Pure, so it is tested. */

export const NEW_LAND_COLOURS = ["#3d6fb5", "#b5503d", "#5aa05a", "#8e6bb8", "#d99a2b", "#2a9d8f", "#c0577e", "#6b8e23", "#7a5c3e", "#4f6d7a", "#b8860b", "#5b5ea6"];

/**
 * How the palette is asked for: the Land palette tile (`toggle`: a second press closes it), the Paint a new land tile
 * (`new`), or Paint with no land picked (`paint`). The last two never close it.
 */
export type PaletteHow = "toggle" | "new" | "paint";

export interface PaletteOpening {
	action: "open" | "close" | "keep";
	/** Whether the New land form is open, name box focused. */
	form: boolean;
}

export function paletteOpening(isOpen: boolean, how: PaletteHow): PaletteOpening {
	if (isOpen) return how === "toggle" ? { action: "close", form: false } : { action: "keep", form: true };
	return { action: "open", form: true };
}

/** A colour no land on this map has yet (colours are compared as lower-case #rrggbb). */
export function nextLandColour(used: Iterable<string>, palette: readonly string[] = NEW_LAND_COLOURS): string {
	const taken = new Set([...used].map((c) => c.toLowerCase()));
	return palette.find((c) => !taken.has(c)) ?? palette[taken.size % palette.length];
}
