/**
 * Coats of arms, drawn from a note's properties: `arms-field` (the field's tincture), `arms-division`
 * (plain, per pale, per fess, quarterly, per bend), `arms-field-2` (the second tincture of a divided field),
 * `arms-charge` (the figure on it) and `arms-charge-colour`. Pure: it reads values and returns shapes,
 * and `ui/arms.ts` turns them into SVG.
 */

export const DIVISIONS = ["plain", "per-pale", "per-fess", "quarterly", "per-bend"] as const;
export type Division = (typeof DIVISIONS)[number];
export const CHARGES = ["none", "cross", "saltire", "chevron", "lion", "eagle", "star", "crown", "tower"] as const;
export type Charge = (typeof CHARGES)[number];

export const DIVISION_LABELS: Record<Division, string> = { plain: "Plain", "per-pale": "Per pale (split down the middle)", "per-fess": "Per fess (split across)", quarterly: "Quarterly", "per-bend": "Per bend (split corner to corner)" };
export const CHARGE_LABELS: Record<Charge, string> = { none: "None", cross: "Cross", saltire: "Saltire", chevron: "Chevron", lion: "Lion", eagle: "Eagle", star: "Star", crown: "Crown", tower: "Tower" };

/** The heraldic tinctures, by their heraldic names. */
export const TINCTURES: Record<string, string> = {
	or: "#d9a81e", argent: "#f1efe9", gules: "#b8282e", azure: "#2457a6", vert: "#2d7d46", purpure: "#6e3b8f", sable: "#1f1f22",
};
export const TINCTURE_LABELS: Record<string, string> = { or: "Or (gold)", argent: "Argent (silver)", gules: "Gules (red)", azure: "Azure (blue)", vert: "Vert (green)", purpure: "Purpure (purple)", sable: "Sable (black)" };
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
	/** Its address to show, worked out by the caller (the vault resolves the link). */
	imageUrl?: string;
}

/** The properties a full design keeps: its picture, and Armoria's own description of it to open again. */
export const ARMORIA_KEYS = { image: "arms-image", coa: "arms-coa" } as const;

/** Armoria's editor, which runs in the browser and opens a design from its `coa` address parameter. */
export const ARMORIA_URL = "https://azgaar.github.io/Armoria/";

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

/** These arms as Armoria's design ("coa"), to open in its editor. */
export function toCoa(a: Arms): Record<string, unknown> {
	const coa: Record<string, unknown> = { t1: nearestTincture(a.field), shield: "heater" };
	const division = ARMORIA_DIVISIONS[a.division];
	if (division) coa.division = { division, t: nearestTincture(a.field2), line: "straight" };
	const t = nearestTincture(a.chargeColour);
	if (ARMORIA_ORDINARIES[a.charge]) coa.ordinaries = [{ ordinary: ARMORIA_ORDINARIES[a.charge], t }];
	if (ARMORIA_CHARGES[a.charge]) coa.charges = [{ charge: ARMORIA_CHARGES[a.charge], t, p: "e", size: 1.5 }];
	return coa;
}

/** A design kept in `arms-coa:` (JSON text, or a structure), or undefined when it doesn't read as one. */
export function readCoa(v: unknown): Record<string, unknown> | undefined {
	let o: unknown = v;
	if (typeof v === "string") {
		try {
			o = JSON.parse(v);
		} catch {
			return undefined;
		}
	}
	return o && typeof o === "object" && !Array.isArray(o) && "t1" in o ? (o) : undefined;
}

/** Armoria's editor opened on a design. */
export function armoriaUrl(coa: Record<string, unknown>): string {
	return `${ARMORIA_URL}?coa=${encodeURIComponent(JSON.stringify(coa))}`;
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

/** One shape of a drawing, in a 100 × 120 box. */
export interface Shape {
	tag: "path" | "rect" | "circle" | "ellipse" | "polygon";
	attrs: Record<string, string | number>;
}

/** The shield's outline (a heater shield), in the same box. */
export const SHIELD = "M6 6H94V56C94 88 72 106 50 114C28 106 6 88 6 56Z";

const star = (cx: number, cy: number, points: number, outer: number, inner: number) =>
	Array.from({ length: points * 2 }, (_, i) => {
		const r = i % 2 ? inner : outer;
		const a = -Math.PI / 2 + (i * Math.PI) / points;
		return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
	}).join(" ");

/** One wing of the eagle, and its mirror. */
const WING = [[50, 50], [14, 32], [20, 42], [10, 46], [20, 53], [13, 60], [25, 62], [50, 68]];
const wing = (mirror: boolean) => WING.map(([x, y]) => `${mirror ? 100 - x : x},${y}`).join(" ");

/** The charge's shapes, centred on the shield's heart. `field` fills the holes (the tower's door, the lion's face). */
function chargeShapes(charge: Charge, c: string, field: string): Shape[] {
	const fill = (tag: Shape["tag"], attrs: Shape["attrs"]): Shape => ({ tag, attrs: { ...attrs, fill: c } });
	const line = (d: string, w: number): Shape => ({ tag: "path", attrs: { d, fill: "none", stroke: c, "stroke-width": w } });
	switch (charge) {
		case "cross": return [fill("path", { d: "M42 0H58V46H100V62H58V120H42V62H0V46H42Z" })];
		case "saltire": return [line("M0 0L100 120M100 0L0 120", 15)];
		case "chevron": return [line("M4 92L50 44L96 92", 15)];
		case "star": return [fill("polygon", { points: star(50, 56, 5, 27, 11) })];
		case "crown": return [fill("path", { d: "M26 74L22 40L37 54L50 32L63 54L78 40L74 74Z" }), fill("rect", { x: 26, y: 77, width: 48, height: 9 })];
		case "tower": return [fill("path", { d: "M30 90V44H26V30H35V37H42V30H58V37H65V30H74V44H70V90Z" }), { tag: "path", attrs: { d: "M44 90V76A6 6 0 0 1 56 76V90Z", fill: field } }];
		case "lion": return [
			fill("polygon", { points: star(50, 56, 12, 31, 23) }),
			{ tag: "circle", attrs: { cx: 50, cy: 57, r: 17, fill: field } },
			fill("circle", { cx: 50, cy: 57, r: 13 }),
			{ tag: "circle", attrs: { cx: 45, cy: 53, r: 2.2, fill: field } },
			{ tag: "circle", attrs: { cx: 55, cy: 53, r: 2.2, fill: field } },
			{ tag: "path", attrs: { d: "M46 61L54 61L50 66Z", fill: field } },
		];
		case "eagle": return [
			fill("polygon", { points: wing(false) }),
			fill("polygon", { points: wing(true) }),
			fill("ellipse", { cx: 50, cy: 62, rx: 9, ry: 20 }),
			fill("circle", { cx: 50, cy: 37, r: 8 }),
			fill("path", { d: "M42 78L50 96L58 78Z" }),
		];
		default: return [];
	}
}

/** Everything inside the shield, in drawing order: the field, its second tincture, then the charge. */
export function armsShapes(a: Arms): Shape[] {
	const out: Shape[] = [{ tag: "rect", attrs: { x: 0, y: 0, width: 100, height: 120, fill: a.field } }];
	const second = (attrs: Shape["attrs"], tag: Shape["tag"] = "rect") => out.push({ tag, attrs: { ...attrs, fill: a.field2 } });
	switch (a.division) {
		case "per-pale": second({ x: 50, y: 0, width: 50, height: 120 }); break;
		case "per-fess": second({ x: 0, y: 58, width: 100, height: 62 }); break;
		case "quarterly": second({ x: 50, y: 0, width: 50, height: 58 }); second({ x: 0, y: 58, width: 50, height: 62 }); break;
		case "per-bend": second({ points: "0,0 100,120 0,120" }, "polygon"); break;
	}
	out.push(...chargeShapes(a.charge, a.chargeColour, a.field));
	return out;
}

export type ArmsChoice = Partial<Record<keyof typeof ARMS_KEYS, string>>;

/** The choices a note's properties hold, as the edit forms show them ("" = automatic). */
export function armsChoice(props: Record<string, unknown>): ArmsChoice {
	const a = readArms(props);
	const raw = (keys: string[]) => {
		const v = first(props, keys);
		const w = word(v);
		return tincture(v) ? (Object.keys(TINCTURES).find((t) => TINCTURES[t] === tincture(v)) ?? w) : "";
	};
	return {
		field: raw(["arms-field", "arms_field"]),
		field2: raw(["arms-field-2", "arms-field2", "arms_field_2"]),
		division: a?.division ?? "plain",
		charge: a?.charge ?? "none",
		chargeColour: raw(["arms-charge-colour", "arms-charge-color", "arms_charge_colour", "arms_charge_color"]),
	};
}

/** The properties to write for these choices; "" (automatic) removes one. */
export function armsProps(choice: ArmsChoice): Record<string, string> {
	const out: Record<string, string> = {};
	for (const [k, prop] of Object.entries(ARMS_KEYS) as [keyof typeof ARMS_KEYS, string][]) if (k in choice) out[prop] = choice[k] ?? "";
	return out;
}
