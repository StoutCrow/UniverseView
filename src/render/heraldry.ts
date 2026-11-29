/**
 * The older, simple coats of arms (5.1's first form): `arms-field`, `arms-division`, `arms-field-2`, `arms-charge`
 * and `arms-charge-colour`, read loosely and turned into an Armoria design (`toCoa`), which is what is drawn.
 * Arms are now written as one Armoria design (`arms-coa`); these are still read so older notes keep their arms.
 */

export const DIVISIONS = ["plain", "per-pale", "per-fess", "quarterly", "per-bend"] as const;
export type Division = (typeof DIVISIONS)[number];
export const CHARGES = ["none", "cross", "saltire", "chevron", "lion", "eagle", "star", "crown", "tower"] as const;
export type Charge = (typeof CHARGES)[number];

/** The heraldic tinctures, by their heraldic names. */
export const TINCTURES: Record<string, string> = {
	or: "#d9a81e", argent: "#f1efe9", gules: "#b8282e", azure: "#2457a6", vert: "#2d7d46", purpure: "#6e3b8f", sable: "#1f1f22",
};
const PLAIN_WORDS: Record<string, string> = { gold: "or", yellow: "or", silver: "argent", white: "argent", red: "gules", blue: "azure", green: "vert", purple: "purpure", black: "sable" };

/** The property names, as UniverseView writes them. */
export const ARMS_KEYS = { field: "arms-field", field2: "arms-field-2", division: "arms-division", charge: "arms-charge", chargeColour: "arms-charge-colour" } as const;

export interface Arms {
	field: string;
	field2: string;
	division: Division;
	charge: Charge;
	chargeColour: string;
	/** A picture of the arms (`arms-image:`, an Armoria design or any image), drawn instead of the shapes. */
	image?: string;
}

/** The properties a full design keeps: its picture, and Armoria's own description of it to open again. */
export const ARMORIA_KEYS = { image: "arms-image", coa: "arms-coa" } as const;

/** The heraldic tincture nearest to a colour (Armoria knows tinctures, not hex). */
export function nearestTincture(colour: string): string {
	const named = Object.keys(TINCTURES).find((t) => TINCTURES[t] === colour);
	if (named) return named;
	const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(colour.trim())?.[1];
	if (!hex) return isLight(colour) ? "argent" : "azure";
	const full = hex.length === 3 ? [...hex].map((x) => x + x).join("") : hex;
	const rgb = (h: string) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
	const [r, g, b] = rgb(full);
	let best = "azure";
	let dist = Infinity;
	for (const [name, value] of Object.entries(TINCTURES)) {
		const [r2, g2, b2] = rgb(value.slice(1));
		const d = (r - r2) ** 2 + (g - g2) ** 2 + (b - b2) ** 2;
		if (d < dist) [best, dist] = [name, d];
	}
	return best;
}

const ARMORIA_DIVISIONS: Partial<Record<Division, string>> = { "per-pale": "perPale", "per-fess": "perFess", quarterly: "perCross", "per-bend": "perBend" };
/** Cross, saltire and chevron are Armoria's ordinaries; the rest are its charges. */
const ARMORIA_ORDINARIES: Partial<Record<Charge, string>> = { cross: "cross", saltire: "saltire", chevron: "chevron" };
const ARMORIA_CHARGES: Partial<Record<Charge, string>> = { lion: "lionRampant", eagle: "eagle", star: "mullet", crown: "crown", tower: "tower" };

/** A colour for Armoria: its tincture's name, the colour itself when it is a hex colour, else the nearest tincture. */
const armoriaTincture = (c: string) => Object.keys(TINCTURES).find((t) => TINCTURES[t] === c) ?? (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c) ? c : nearestTincture(c));

/** These simple arms as an Armoria design ("coa"), which is what is drawn. */
export function toCoa(a: Arms): Record<string, unknown> {
	const coa: Record<string, unknown> = { t1: armoriaTincture(a.field), shield: "heater" };
	const division = ARMORIA_DIVISIONS[a.division];
	if (division) coa.division = { division, t: armoriaTincture(a.field2), line: "straight" };
	const t = armoriaTincture(a.chargeColour);
	if (ARMORIA_ORDINARIES[a.charge]) coa.ordinaries = [{ ordinary: ARMORIA_ORDINARIES[a.charge], t }];
	if (ARMORIA_CHARGES[a.charge]) coa.charges = [{ charge: ARMORIA_CHARGES[a.charge], t, p: "e", size: 1.5 }];
	return coa;
}

const word = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "").trim().toLowerCase().replace(/[\s_]+/g, "-");

/** A tincture's colour: a heraldic name (gules), a plain one (red) or a hex colour. Undefined for anything else. */
export function tincture(v: unknown): string | undefined {
	const w = word(v);
	if (!w) return undefined;
	if (TINCTURES[w]) return TINCTURES[w];
	if (PLAIN_WORDS[w]) return TINCTURES[PLAIN_WORDS[w]];
	return /^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(w) ? w : undefined;
}

/** Whether a colour (hex, rgb() or hsl()) is light, so what goes on it should be dark. */
export function isLight(colour: string): boolean {
	const c = colour.trim().toLowerCase();
	let hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(c)?.[1];
	if (hex) {
		if (hex.length === 3) hex = [...hex].map((x) => x + x).join("");
		const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex!.slice(i, i + 2), 16) / 255);
		return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55;
	}
	const hsl = /^hsla?\(\s*[\d.]+(?:deg)?[\s,]+[\d.]+%[\s,]+([\d.]+)%/.exec(c);
	if (hsl) return Number(hsl[1]) > 62;
	const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(c);
	if (rgb) return (0.2126 * +rgb[1] + 0.7152 * +rgb[2] + 0.0722 * +rgb[3]) / 255 > 0.55;
	return false;
}

/** A metal on a colour, a colour on a metal: the tincture that reads best on this one. */
export function contrastOf(colour: string): string {
	return isLight(colour) ? TINCTURES.sable : TINCTURES.or;
}

const first = (props: Record<string, unknown>, keys: string[]) => keys.map((k) => props[k]).find((v) => v !== undefined && v !== null && v !== "");

/**
 * A note's coat of arms, or null when it has none (no `arms-` property). The field defaults to the note's own
 * colour, a divided field's second half to a tincture that stands out from it, and the charge to one that reads on the field.
 */
export function readArms(props: Record<string, unknown>, colour?: string): Arms | null {
	if (!Object.keys(props).some((k) => /^arms[-_]/i.test(k))) return null;
	const own = colour && !colour.includes("var(") ? colour : undefined;
	const field = tincture(first(props, ["arms-field", "arms_field"])) ?? own ?? TINCTURES.azure;
	const div = word(first(props, ["arms-division", "arms_division"])).replace(/^party-/, "");
	const division = DIVISIONS.find((d) => d === div) ?? "plain";
	const ch = word(first(props, ["arms-charge", "arms_charge"])).replace(/^an?-/, "");
	const charge = CHARGES.find((c) => c === ch || c + "s" === ch) ?? "none";
	const field2 = tincture(first(props, ["arms-field-2", "arms-field2", "arms_field_2"])) ?? (isLight(field) ? TINCTURES.gules : TINCTURES.argent);
	const chargeColour = tincture(first(props, ["arms-charge-colour", "arms-charge-color", "arms_charge_colour", "arms_charge_color"])) ?? contrastOf(field);
	const img = first(props, ["arms-image", "arms_image"]);
	const image = typeof img === "string" ? img.trim().replace(/^!?\[\[|\]\]$/g, "").split("|")[0].trim() || undefined : undefined;
	return { field, field2, division, charge, chargeColour, image };
}
