/**
 * Colours of a place, in one pure module (no Obsidian, no DOM) so every view reads them the same way:
 * parsing a colour (hex, rgb(), hsl(), var(--token)), contrast, the order a place's colours are chosen in,
 * and palettes. The screens call `resolvePlaceColours`; tests check it here.
 */

export type Rgb = [number, number, number];
export type SecondaryStyle = "none" | "ring" | "stripe" | "gradient" | "glow";

export const SECONDARY_STYLES: [SecondaryStyle, string][] = [
	["none", "None"],
	["ring", "Ring"],
	["stripe", "Stripe"],
	["gradient", "Gradient"],
	["glow", "Glow"],
];

/** The three colours a place can have, and how the second one is used. Every part is optional. */
export interface PlaceColours {
	/** The pin and the land's fill. */
	color?: string;
	/** The ring, stripe, gradient end or glow. */
	color2?: string;
	/** The icon on the pin. */
	iconColor?: string;
	style?: SecondaryStyle;
}

/** Looks up a CSS variable (`--color-red`) in the current theme. */
export type VarLookup = (name: string) => string | undefined;

/** Below this ratio an icon is hard to see on its fill (WCAG's bar for graphics and large text). */
export const LOW_CONTRAST = 3;

const NAMED: Record<string, Rgb> = {
	black: [0, 0, 0], white: [255, 255, 255], red: [255, 0, 0], green: [0, 128, 0], blue: [0, 0, 255],
	yellow: [255, 255, 0], orange: [255, 165, 0], purple: [128, 0, 128], gray: [128, 128, 128], grey: [128, 128, 128],
};

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Splits "255 0 0 / 50%" and "255, 0, 0" alike into its number parts. */
function parts(inner: string): string[] {
	return inner.split(/[\s,/]+/).filter(Boolean);
}

function channel(p: string): number {
	return p.endsWith("%") ? (parseFloat(p) / 100) * 255 : parseFloat(p);
}

/** A CSS colour as red, green, blue (0 to 255), or undefined when it can't be read (color-mix, currentColor). */
export function parseColour(text: string | undefined, vars?: VarLookup, depth = 0): Rgb | undefined {
	if (!text || depth > 4) return undefined;
	const t = text.trim().toLowerCase();
	const hexm = t.match(/^#([0-9a-f]{3,8})$/);
	if (hexm) {
		let h = hexm[1];
		if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
		if (h.length !== 6 && h.length !== 8) return undefined;
		return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
	}
	const fn = t.match(/^(rgba?|hsla?)\((.*)\)$/);
	if (fn) {
		const p = parts(fn[2]);
		if (p.length < 3) return undefined;
		if (fn[1].startsWith("rgb")) {
			const rgb = p.slice(0, 3).map(channel);
			return rgb.some((n) => !Number.isFinite(n)) ? undefined : (rgb.map((n) => Math.round(clamp(n, 0, 255))) as Rgb);
		}
		const h = parseFloat(p[0]);
		const s = parseFloat(p[1]) / 100;
		const l = parseFloat(p[2]) / 100;
		return [h, s, l].some((n) => !Number.isFinite(n)) ? undefined : fromHsl(h, s, l);
	}
	const v = t.match(/^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/);
	if (v) {
		const got = vars?.(v[1]);
		return parseColour(got || v[2], vars, depth + 1);
	}
	return NAMED[t];
}

export function toHex(rgb: Rgb): string {
	return "#" + rgb.map((n) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, "0")).join("");
}

/** Hue 0 to 360, saturation and lightness 0 to 1. */
export function toHsl([r, g, b]: Rgb): [number, number, number] {
	const R = r / 255, G = g / 255, B = b / 255;
	const hi = Math.max(R, G, B), lo = Math.min(R, G, B);
	const l = (hi + lo) / 2;
	if (hi === lo) return [0, 0, l];
	const d = hi - lo;
	const s = l > 0.5 ? d / (2 - hi - lo) : d / (hi + lo);
	const h = hi === R ? (G - B) / d + (G < B ? 6 : 0) : hi === G ? (B - R) / d + 2 : (R - G) / d + 4;
	return [h * 60, s, l];
}

export function fromHsl(h: number, s: number, l: number): Rgb {
	const hh = (((h % 360) + 360) % 360) / 360;
	const ss = clamp(s, 0, 1);
	const ll = clamp(l, 0, 1);
	if (ss === 0) return [ll * 255, ll * 255, ll * 255].map(Math.round) as Rgb;
	const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
	const p = 2 * ll - q;
	const f = (t0: number) => {
		const t = t0 < 0 ? t0 + 1 : t0 > 1 ? t0 - 1 : t0;
		return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p;
	};
	return [f(hh + 1 / 3), f(hh), f(hh - 1 / 3)].map((n) => Math.round(n * 255)) as Rgb;
}

/** Relative luminance (WCAG): 0 black to 1 white. */
export function luminance([r, g, b]: Rgb): number {
	const lin = (n: number) => {
		const c = n / 255;
		return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
	};
	return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Contrast ratio of two colours, 1 (none) to 21 (black on white). */
export function contrast(a: Rgb, b: Rgb): number {
	const la = luminance(a), lb = luminance(b);
	return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Black or white, whichever reads better on `fill`. */
export function readableOn(fill: Rgb): string {
	return contrast(fill, [0, 0, 0]) >= contrast(fill, [255, 255, 255]) ? "#000000" : "#ffffff";
}

/**
 * A colour nudged in lightness so it shows on the current theme: not too dark on a dark one, not too pale on a
 * light one. Hue and saturation stay, and a colour that already shows is returned as it is.
 */
export function forTheme(rgb: Rgb, dark: boolean): string {
	const [h, s, l] = toHsl(rgb);
	const next = dark ? Math.max(l, 0.42) : Math.min(l, 0.72);
	return next === l ? toHex(rgb) : toHex(fromHsl(h, s, next));
}

/** How well an icon colour reads on a fill; undefined when either can't be read. `ok` is false below `LOW_CONTRAST`. */
export function iconContrast(icon: string | undefined, fill: string | undefined, vars?: VarLookup): { ratio: number; ok: boolean } | undefined {
	const a = parseColour(icon, vars), b = parseColour(fill, vars);
	if (!a || !b) return undefined;
	const ratio = contrast(a, b);
	return { ratio, ok: ratio >= LOW_CONTRAST };
}

const clean = (c: string | undefined) => (typeof c === "string" && c.trim() ? c.trim() : undefined);

export type ColourSource = "note" | "kind" | "setting";

/**
 * Which colours a place wears. For each part the first source that has it wins: the note's own property, then its
 * kind's default (Settings), then the setting-wide default. What none gives stays undefined, so the caller falls
 * back to what it always did (the society's colour, the theme's place colour). A second colour with no style
 * means a ring.
 */
export function resolvePlaceColours(layers: { note?: PlaceColours; kind?: PlaceColours; setting?: PlaceColours }): PlaceColours & { from: Partial<Record<"color" | "color2" | "iconColor", ColourSource>> } {
	const order: [ColourSource, PlaceColours | undefined][] = [["note", layers.note], ["kind", layers.kind], ["setting", layers.setting]];
	const out: PlaceColours & { from: Partial<Record<"color" | "color2" | "iconColor", ColourSource>> } = { from: {} };
	for (const key of ["color", "color2", "iconColor"] as const) {
		for (const [source, l] of order) {
			const v = clean(l?.[key]);
			if (v) {
				out[key] = v;
				out.from[key] = source;
				break;
			}
		}
	}
	const style = order.map(([, l]) => l?.style).find((s) => s !== undefined);
	out.style = style ?? (out.color2 ? "ring" : "none");
	if (!out.color2) out.style = "none";
	return out;
}

/** Reads a "color-style:" value back to a known style. */
export function readStyle(v: unknown): SecondaryStyle | undefined {
	const s = typeof v === "string" ? v.trim().toLowerCase() : "";
	return SECONDARY_STYLES.some(([id]) => id === s) ? (s as SecondaryStyle) : undefined;
}

/** Colour sets to pick from. `theme` entries are the theme's own tokens; the others are fixed and colour-blind-safe. */
export const PALETTES: { id: string; label: string; colours: string[] }[] = [
	{ id: "theme", label: "Theme colours", colours: ["var(--color-red)", "var(--color-orange)", "var(--color-yellow)", "var(--color-green)", "var(--color-cyan)", "var(--color-blue)", "var(--color-purple)", "var(--color-pink)"] },
	{ id: "okabe-ito", label: "Colour-blind safe (Okabe-Ito)", colours: ["#e69f00", "#56b4e9", "#009e73", "#f0e442", "#0072b2", "#d55e00", "#cc79a7", "#999999"] },
	{ id: "tol-bright", label: "Colour-blind safe (Tol bright)", colours: ["#4477aa", "#ee6677", "#228833", "#ccbb44", "#66ccee", "#aa3377", "#bbbbbb"] },
];
