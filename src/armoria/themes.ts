// How coats of arms and flags are drawn in each UniverseView theme: the colours their tinctures take and the finish.
// Kept general (no period look forced on a modern or futuristic world): the default is clean and plain; paper-and-ink
// themes get muted inks with a dark ink edge; dark, glowing themes get vivid colours; Brutalist gets flat colour.
// Exports and "Copy as SVG" don't use this: a saved picture keeps the standard colours.
import { DEFAULT_COLORS } from "./data";

export interface EmblemStyle {
	/** The family plus the render choices, which pictures are cached under. */
	id: string;
	palette: Record<string, string>;
	border: string;
	/** The light across the shield. */
	gradient: boolean;
	/** Where the light comes from (percent across and down), how strong it is (1 = Armoria's) and the edge's width. */
	light?: [number, number];
	strength?: number;
	edgeWidth?: number;
}

/** Armoria's render choices, kept in the settings and laid over the theme's finish. */
export interface EmblemRender {
	light?: keyof typeof LIGHTS;
	/** 0 to 2; 1 is Armoria's own. */
	strength?: number;
	/** The outline's width, 0 to 4 (1 is Armoria's). */
	edge?: number;
	/** The outline's colour; unset: the theme's. */
	edgeColor?: string;
}

/** Where the light falls from, as the centre of the shine (percent across, down). */
export const LIGHTS = {
	br: [100, 100], b: [50, 100], bl: [0, 100], r: [100, 50], c: [50, 50], l: [0, 50], tr: [100, 0], t: [50, 0], tl: [0, 0], none: [100, 100],
} as const;
export const LIGHT_NAMES: Record<keyof typeof LIGHTS, string> = {
	tl: "Top left", t: "Top", tr: "Top right", l: "Left", c: "Centre", r: "Right", bl: "Bottom left", b: "Bottom", br: "Bottom right (Armoria's)", none: "No light",
};

const INK: Record<string, string> = {
	...DEFAULT_COLORS,
	argent: "#f4ecd8", or: "#d4a437", gules: "#a83a32", sable: "#2e2924", azure: "#335f8c", vert: "#4f7c41",
	purpure: "#5e3a62", carnation: "#dcb08e", celeste: "#8fb3cf", "cendrée": "#7d776d", murrey: "#7a2a48", sanguine: "#933329", "tenné": "#b26a24",
};
const VIVID: Record<string, string> = {
	...DEFAULT_COLORS,
	argent: "#f6f8ff", or: "#ffd43b", gules: "#ff3d5a", sable: "#1b1b26", azure: "#2f8bff", vert: "#1fd67c",
	purpure: "#9b4dff", carnation: "#ffc4a6", celeste: "#7cd3ff", "cendrée": "#8a8aa0", murrey: "#d6247a", sanguine: "#ff5a4a", "tenné": "#ff9a1f",
};

const FAMILY: Record<string, EmblemStyle["id"]> = {
	archive: "ink", scholar: "ink", atelier: "ink", manuscript: "ink", notebook: "ink", journal: "ink",
	typewriter: "ink", woodcut: "ink", watercolor: "ink",
	cosmos: "vivid", neon: "vivid", synth: "vivid", glass: "vivid",
	brutalist: "flat",
};

const STYLES: Record<string, EmblemStyle> = {
	default: { id: "default", palette: DEFAULT_COLORS, border: "#333333", gradient: true },
	ink: { id: "ink", palette: INK, border: "#3b2a1c", gradient: true },
	vivid: { id: "vivid", palette: VIVID, border: "#0d0d14", gradient: true },
	flat: { id: "flat", palette: DEFAULT_COLORS, border: "#000000", gradient: false },
};

export const emblemStyleFor = (theme: string | undefined): EmblemStyle => STYLES[FAMILY[theme ?? ""] ?? "default"];

/** The theme's finish with the user's render choices on top. */
export function styleWith(theme: string | undefined, r: EmblemRender = {}): EmblemStyle {
	const base = emblemStyleFor(theme);
	const hex = r.edgeColor && /^#[\da-f]{6}$/i.test(r.edgeColor) ? r.edgeColor : undefined;
	const light = r.light ?? (base.gradient ? "br" : "none");
	return {
		...base,
		id: `${base.id}|${light}|${r.strength ?? 1}|${r.edge ?? 1}|${hex ?? ""}`,
		gradient: light !== "none",
		light: [...LIGHTS[light]],
		strength: r.strength ?? 1,
		edgeWidth: r.edge ?? 1,
		border: hex ?? base.border,
	};
}

let current = styleWith(undefined);
const listeners = new Set<() => void>();

/** The style shields are drawn in now. */
export const emblemStyle = (): EmblemStyle => current;

/** Follows the theme and the render choices; pictures already on screen are redrawn by whoever listens. */
export function setEmblemTheme(theme: string | undefined, render?: EmblemRender) {
	const next = styleWith(theme, render);
	if (next.id === current.id) return;
	current = next;
	listeners.forEach((f) => f());
}

export function onEmblemStyle(f: () => void): () => void {
	listeners.add(f);
	return () => listeners.delete(f);
}
