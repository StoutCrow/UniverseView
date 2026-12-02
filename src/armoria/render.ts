/*! Based on Armoria by Azgaar (https://github.com/Azgaar/Armoria), MIT License: Copyright (c) Azgaar. Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files, to deal in the Software without restriction (see the MIT License). */
/**
 * Draws a coat of arms described the way Armoria describes it (its "coa") as one standalone SVG: Armoria's
 * drawing (Shield, Ordinary and Charge in its source) without its editor. A coa read from a note is untrusted,
 * so `normalizeCoa` keeps only known names, valid colours and clamped numbers before anything is drawn.
 * Pure: no DOM, so node can test it. UniverseView shows the result as an image, which keeps its ids and styles
 * to itself.
 */
import type { Charge, Coa, Divided, Ordinary, Outside } from "./types";
import { DEFAULT_COLORS, divisions, lines, patterns } from "./data";
import { ordinaries } from "./ordinaries";
import { shields } from "./shields";
import { CHARGE_NAMES, chargeText } from "./charges/index";

export const DEFAULT_SHIELD = "heater";
const SIZE_MODS: Record<string, number> = { small: 0.8, smaller: 0.5, smallest: 0.25, big: 1.6, bigger: 2 };

// ---- Reading a design --------------------------------------------------------------------------------

const HEX = /^#[\da-f]{3,8}$/i;
/** An own property, never one inherited ("constructor", "toString"…). */
const has = (o: object, k: string): boolean => Reflect.getOwnPropertyDescriptor(o, k) !== undefined;
const num = (v: unknown, min: number, max: number): number | undefined => {
	const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN;
	return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : undefined;
};
const flag = (v: unknown) => (v === true || v === 1 || v === "1" || v === "true" ? 1 : undefined);
const oneOf = <T extends string>(v: unknown, list: readonly T[]) => (list.includes(v as T) ? (v as T) : undefined);
const DIVIDED = ["field", "division", "counter"] as const;
const OUTSIDE = ["above", "below", "around"] as const;

/** A charge Armoria can draw: a bundled picture, or an inescutcheon in a known shield's shape. */
export function isCharge(name: unknown): name is string {
	if (typeof name !== "string") return false;
	if (CHARGE_NAMES.has(name)) return true;
	if (name === "inescutcheon") return true;
	if (!name.startsWith("inescutcheon")) return false;
	const s = name.charAt(12).toLowerCase() + name.slice(13);
	return has(shields.data, s);
}

const isColour = (t: string, palette: Record<string, string>) => has(palette, t) || HEX.test(t);

/** A tincture: a palette name, a hex colour, or a pattern ("chequy-or-azure", "semy_of_mullet-gules-or-small"). */
export function isTincture(t: unknown, palette: Record<string, string> = DEFAULT_COLORS): t is string {
	if (typeof t !== "string" || t.length > 120) return false;
	if (isColour(t, palette)) return true;
	const [name, t1, t2, size, extra] = t.split("-");
	if (extra !== undefined || !t1 || !t2 || !isColour(t1, palette) || !isColour(t2, palette)) return false;
	if (size !== undefined && !(size in SIZE_MODS)) return false;
	const semy = /^semy_of_(\w+)$/.exec(name)?.[1];
	return semy ? isCharge(semy) : has(patterns, name) && name !== "semy";
}

/**
 * A design read from a note (JSON text or a structure), with everything unknown left out and numbers held in
 * range; null when its field isn't a tincture. Nothing from the note reaches the drawing any other way.
 */
export function normalizeCoa(raw: unknown, palette: Record<string, string> = DEFAULT_COLORS): Coa | null {
	let v: unknown = raw;
	if (typeof raw === "string") {
		if (raw.length > 32768) return null;
		try {
			v = JSON.parse(raw);
		} catch {
			return null;
		}
	}
	if (!v || typeof v !== "object" || Array.isArray(v)) return null;
	const o = v as Record<string, unknown>;
	const t = (x: unknown) => (isTincture(x, palette) ? x : undefined);
	if (!t(o.t1)) return null;
	const coa: Coa = { t1: o.t1 as string };
	if (typeof o.shield === "string" && has(shields.data, o.shield)) coa.shield = o.shield;
	const zoom = num(o.zoom, 0.5, 2);
	if (zoom !== undefined && zoom !== 1) coa.zoom = zoom;
	if (typeof o.seed === "string" || typeof o.seed === "number") coa.seed = String(o.seed).replace(/[^\w-]/g, "").slice(0, 40);
	const d = o.division as Record<string, unknown> | undefined;
	if (d && typeof d === "object" && typeof d.division === "string" && has(divisions.data, d.division) && t(d.t)) {
		coa.division = { division: d.division, t: d.t as string };
		if (typeof d.line === "string" && has(lines.data, d.line)) coa.division.line = d.line;
	}
	const ords: Ordinary[] = [];
	for (const x of Array.isArray(o.ordinaries) ? (o.ordinaries as unknown[]).slice(0, 16) : []) {
		if (!x || typeof x !== "object") continue;
		const r = x as Record<string, unknown>;
		if (typeof r.ordinary !== "string" || !has(ordinaries.data, r.ordinary) || !t(r.t)) continue;
		const item: Ordinary = { ordinary: r.ordinary, t: r.t as string };
		if (t(r.t2)) item.t2 = r.t2 as string;
		if (typeof r.line === "string" && has(lines.data, r.line)) item.line = r.line;
		item.divided = oneOf<Divided>(r.divided, DIVIDED);
		item.above = flag(r.above);
		item.size = num(r.size, 0.1, 5);
		item.x = num(r.x, -200, 200);
		item.y = num(r.y, -200, 200);
		item.angle = num(r.angle, -360, 360);
		item.strokeWidth = num(r.strokeWidth, 0, 10);
		item.gyronny = num(r.gyronny, 0, 24);
		if (typeof r.stroke === "string" && HEX.test(r.stroke)) item.stroke = r.stroke;
		ords.push(clean(item));
	}
	if (ords.length) coa.ordinaries = ords;
	const chs: Charge[] = [];
	for (const x of Array.isArray(o.charges) ? (o.charges as unknown[]).slice(0, 32) : []) {
		if (!x || typeof x !== "object") continue;
		const r = x as Record<string, unknown>;
		if (!isCharge(r.charge) || !t(r.t)) continue;
		const p = typeof r.p === "string" ? r.p.replace(/[^a-zA-Z]/g, "").slice(0, 30) : "";
		const item: Charge = { charge: r.charge, t: r.t as string, p: p || "e" };
		if (t(r.t2)) item.t2 = r.t2 as string;
		if (t(r.t3)) item.t3 = r.t3 as string;
		item.divided = oneOf<Divided>(r.divided, DIVIDED);
		item.outside = oneOf<Outside>(r.outside, OUTSIDE);
		item.size = num(r.size, 0.05, 5);
		item.stretch = num(r.stretch, -1, 1);
		item.x = num(r.x, -200, 200);
		item.y = num(r.y, -200, 200);
		item.angle = num(r.angle, -360, 360);
		item.sinister = flag(r.sinister);
		item.reversed = flag(r.reversed);
		item.layered = flag(r.layered);
		if (typeof r.stroke === "string" && HEX.test(r.stroke)) item.stroke = r.stroke;
		chs.push(clean(item));
	}
	if (chs.length) coa.charges = chs;
	return coa;
}

/** Leaves out the properties that came out undefined, so a design is written back tidily. */
function clean<T extends object>(o: T): T {
	for (const k of Object.keys(o) as (keyof T)[]) if (o[k] === undefined) delete o[k];
	return o;
}

// ---- Drawing -----------------------------------------------------------------------------------------

const round = (n: number) => Math.round(n * 100) / 100;

/** Armoria's transform of an ordinary, or of a charge as a whole (from its drag.js). */
function transform(c: { x?: number; y?: number; angle?: number; size?: number; stretch?: number; p?: string }): string {
	let { x = 0, y = 0, size = 1, stretch = 0 } = c;
	const angle = c.angle ?? 0;
	if (c.p) {
		size = 1;
		stretch = 0;
	}
	let sx = size;
	let sy = size;
	if (stretch < 0) sx = round(sx * (1 - stretch));
	else if (stretch > 0) sy = round(sy * (1 + stretch));
	x = round(x - 100 * (sx - 1));
	y = round(y - 100 * (sy - 1));
	let t = "";
	if (x || y) t += `translate(${x} ${y})`;
	if (angle) t += ` rotate(${angle} ${sx * 100} ${sy * 100})`;
	if (sx !== 1 || sy !== 1) t += sx === sy ? ` scale(${sx})` : ` scale(${sx} ${sy})`;
	return t.trim();
}

/** Armoria's transform of one copy of a charge at one of the shield's places. */
function placeTransform(c: Charge, p: string, shield: string): string {
	const data = shields.data[shield];
	const places = data.positions ?? shields.data.spanish.positions ?? {};
	const size = round((c.size ?? 1) * (data.size ?? 1));
	const stretch = c.stretch ?? 0;
	let sx = c.sinister ? -size : size;
	let sy = c.reversed ? -size : size;
	if (stretch < 0) sx = round(sx * (1 - stretch));
	else if (stretch > 0) sy = round(sy * (1 + stretch));
	let [x, y] = places[p];
	x = round(x - 100 * (sx - 1));
	y = round(y - 100 * (sy - 1));
	let t = "";
	if (x || y) t += `translate(${x} ${y})`;
	if (sx !== 1 || sy !== 1) t += sx === sy ? ` scale(${sx})` : ` scale(${sx} ${sy})`;
	return t.trim();
}

const templateOf = (obj: { template?: string; templateLined?: (line: string) => string } | undefined, line?: string) =>
	!obj ? "" : !line || line === "straight" || !obj.templateLined ? obj.template ?? "" : obj.templateLined(lines.data[line]);

/** A charge's picture as a definition: its outer group from the bundled file (keeping its licence), or an inescutcheon. */
function chargeDef(name: string, shield: string): string {
	if (name.startsWith("inescutcheon")) {
		const s = name.length > 12 ? name.charAt(12).toLowerCase() + name.slice(13) : shield;
		return `<g id="${chargeId(name, shield)}"><path transform="translate(67 67) scale(.33)" d="${shields.data[s].path}"/></g>`;
	}
	const text = chargeText(name) ?? "";
	const a = text.indexOf("<g");
	const b = text.lastIndexOf("</g>");
	return a < 0 || b < a ? "" : text.slice(a, b + 4);
}

const chargeId = (name: string, shield: string) => (name === "inescutcheon" ? "inescutcheon" + shield.charAt(0).toUpperCase() + shield.slice(1) : name);
const patternId = (t: string) => t.replace(/#/g, "");

/** Who drew a charge, where it comes from and under which licence, from its file. */
export function chargeCredit(name: string): { author?: string; source?: string; license?: string } {
	const text = chargeText(name);
	if (!text) return { author: "Azgaar", license: "https://creativecommons.org/publicdomain/zero/1.0" };
	const meta = /<metadata\b([^>]*)>/.exec(text)?.[1] ?? "";
	const attr = (k: string) => new RegExp(`\\b${k}="([^"]*)"`).exec(meta)?.[1];
	return { author: attr("author"), source: attr("source"), license: attr("license") };
}

export interface RenderOptions {
	/** Tincture colours (Armoria's defaults unless given). */
	palette?: Record<string, string>;
	/** Width and height of the picture. */
	size?: number;
	/** The light falling across the shield (Armoria's "backlight"). */
	gradient?: boolean;
	border?: string;
	/** Where the shine is centred (percent across, down; Armoria's is 100, 100), how strong (1 = Armoria's) and the edge's width (1 = Armoria's). */
	light?: [number, number];
	strength?: number;
	edgeWidth?: number;
}

/** The coat of arms as a standalone SVG. Draws nothing (an empty string) for a design that doesn't read. */
export function renderCoa(raw: unknown, o: RenderOptions = {}): string {
	const palette = o.palette ?? DEFAULT_COLORS;
	const coa = normalizeCoa(raw, palette);
	if (!coa) return "";
	const shield = coa.shield ?? DEFAULT_SHIELD;
	const shieldPath = shields.data[shield].path;
	const { division } = coa;
	const ords = coa.ordinaries ?? [];
	const chs = coa.charges ?? [];
	const below = ords.filter((x) => !x.above);
	const above = ords.filter((x) => x.above);

	// Definitions: the charges used, the patterns and the semy charges inside them.
	const used = new Set(chs.map((c) => c.charge));
	const pats = new Set<string>();
	const clr = (t?: string): string => {
		if (!t) return "";
		if (has(palette, t)) return palette[t];
		if (HEX.test(t)) return t;
		pats.add(t);
		const semy = /^semy_of_(\w+)-/.exec(t)?.[1];
		if (semy) used.add(semy);
		return `url(#${patternId(t)})`;
	};
	const fill = (t: string) => clr(t);

	const charge = (c: Charge, t: string, hideBackground = false, t2?: string, t3?: string): string => {
		const places = shields.data[shield].positions ?? shields.data.spanish.positions ?? {};
		const id = chargeId(c.charge, shield);
		const uses = [...new Set(c.p)].filter((p) => places[p]).map((p) => {
			const tr = placeTransform(c, p, shield);
			return `<use href="#${id}"${tr ? ` transform="${tr}"` : ""}/>`;
		}).join("");
		const tr = transform(c);
		const stroke = c.stroke ?? "#000";
		return `<g class="charge" fill="${t}"${tr ? ` transform="${tr}"` : ""} stroke="${stroke}" style="--secondary: ${t2 || t}; --tertiary: ${t3 || t}; --stroke: ${stroke}; --background: ${hideBackground ? "none" : "block"}">${uses}</g>`;
	};
	const ordinary = (x: Ordinary, t: string, t2?: string): string => {
		const tr = transform(x);
		let width = x.strokeWidth ?? 1;
		let inner: string;
		if (x.ordinary === "bordure" || x.ordinary === "orle") {
			const sub = x.ordinary === "orle" ? ` transform="translate(15 15) scale(.85)"` : "";
			width = x.ordinary === "bordure" ? 33.3 : 10;
			inner = `<path d="${shieldPath}" fill="none" stroke="${t}"${sub}/>`;
			const gyronny = Math.round((x.gyronny ?? 0) / 2) * 2;
			if (gyronny && t2) {
				const a = (2 * Math.PI) / gyronny;
				const pts = (i: number) => `100,100 ${100 + Math.cos(2 * i * a) * 200},${100 + Math.sin(2 * i * a) * 200} ${100 + Math.cos((2 * i + 1) * a) * 200},${100 + Math.sin((2 * i + 1) * a) * 200}`;
				inner += `<mask id="mask_${x.ordinary}"><path d="${shieldPath}" fill="none" stroke="white"${sub}/></mask><g fill="${t2}" mask="url(#mask_${x.ordinary})"${sub}>${Array.from({ length: gyronny / 2 }, (_, i) => `<polygon points="${pts(i)}"/>`).join("")}</g>`;
			}
		} else inner = `<g>${templateOf(ordinaries.data[x.ordinary], x.line)}</g>`;
		return `<g class="ordinary" fill="${t}"${tr ? ` transform="${tr}"` : ""} stroke="${x.stroke ?? "none"}" stroke-width="${width}">${inner}</g>`;
	};
	const ch = (c: Charge, hide = false) => charge(c, fill(c.t), hide, clr(c.t2), clr(c.t3));

	let body = "";
	for (const c of chs) if (c.outside === "below" || c.outside === "around") body += ch(c);
	for (const c of chs) if (c.outside === "below" && c.layered) body += ch(c, true);
	body += `<g clip-path="url(#shield)"><rect class="field" x="0" y="0" width="200" height="200" fill="${fill(coa.t1)}"/>`;
	if (division) {
		// The field's part, then the division's own part (counterchanged things swap tinctures).
		for (const x of below) body += x.divided === "field" ? ordinary(x, fill(x.t), clr(x.t2)) : x.divided === "counter" ? ordinary(x, fill(division.t)) : "";
		for (const c of chs) body += c.divided === "field" ? ch(c) : c.divided === "counter" ? charge(c, fill(division.t)) : "";
		for (const c of chs) if (c.layered) body += c.divided === "field" ? ch(c, true) : c.divided === "counter" ? charge(c, fill(division.t), true) : "";
		for (const x of above) body += x.divided === "field" ? ordinary(x, fill(x.t), clr(x.t2)) : x.divided === "counter" ? ordinary(x, fill(division.t)) : "";
		body += `<g class="division" clip-path="url(#division)"><rect x="0" y="0" width="200" height="200" fill="${fill(division.t)}"/>`;
		for (const x of below) body += x.divided === "division" ? ordinary(x, fill(x.t), clr(x.t2)) : x.divided === "counter" ? ordinary(x, fill(coa.t1)) : "";
		for (const c of chs) body += c.divided === "division" ? ch(c) : c.divided === "counter" ? charge(c, fill(coa.t1)) : "";
		for (const c of chs) if (c.layered) body += c.divided === "division" ? ch(c, true) : c.divided === "counter" ? charge(c, fill(coa.t1), true) : "";
		for (const x of above) body += x.divided === "division" ? ordinary(x, fill(x.t), clr(x.t2)) : x.divided === "counter" ? ordinary(x, fill(coa.t1)) : "";
		body += "</g>";
	}
	for (const x of below) if (!x.divided) body += ordinary(x, fill(x.t), clr(x.t2));
	for (const c of chs) if (!c.outside && (!c.divided || !division)) body += ch(c);
	for (const c of chs) if (!c.outside && (!c.divided || !division) && c.layered) body += ch(c, true);
	for (const x of above) if (!x.divided) body += ordinary(x, fill(x.t), clr(x.t2));
	body += "</g>";
	body += `<path class="grad" d="${shieldPath}" fill="${o.gradient === false ? "none" : "url(#backlight)"}" stroke="${o.border ?? "#333333"}" stroke-width="${round(o.edgeWidth ?? 1)}"/>`;
	for (const c of chs) if (c.outside === "above") body += ch(c);
	for (const c of chs) if ((c.outside === "above" && c.layered) || c.outside === "around") body += ch(c, true);

	// Definitions last-in-mind, first in the file: each pattern may add a semy charge, so they are built first.
	const patternDefs = [...pats].map((p) => {
		const [name, t1, t2, size] = p.split("-");
		const semy = /^semy_of_(\w+)$/.exec(name)?.[1];
		const c1 = clr(t1);
		const c2 = clr(t2);
		return semy ? patterns.semy(patternId(p), c1, c2, SIZE_MODS[size] ?? 1, chargeId(semy, shield)) : patterns[name](patternId(p), c1, c2, SIZE_MODS[size] ?? 1);
	}).join("");
	const chargeDefs = [...used].map((c) => chargeDef(c, shield)).join("");
	const defs = `<clipPath id="shield"><path d="${shieldPath}"/></clipPath>`
		+ (division ? `<clipPath id="division">${templateOf(divisions.data[division.division], division.line)}</clipPath>` : "")
		+ chargeDefs + patternDefs
		+ `<radialGradient id="backlight" cx="${o.light?.[0] ?? 100}%" cy="${o.light?.[1] ?? 100}%" r="150%"><stop stop-color="#fff" stop-opacity="${round(Math.min(1, 0.3 * (o.strength ?? 1)))}" offset="0"/><stop stop-color="#fff" stop-opacity="${round(Math.min(1, 0.15 * (o.strength ?? 1)))}" offset=".25"/><stop stop-color="#000" stop-opacity="0" offset="1"/></radialGradient>`
		+ `<style>.secondary{fill:var(--secondary)}.tertiary{fill:var(--tertiary)}.pseudostroke{fill:var(--stroke)}.background{display:var(--background)}</style>`;

	const [x0, y0, w0, h0] = (shields.data[shield].box ?? "0 0 200 200").split(" ").map(Number);
	const zoom = coa.zoom ?? 1;
	const w = Math.round(w0 / zoom);
	const h = Math.round(h0 / zoom);
	const size = o.size ?? 200;
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0 - w / 2 + 100} ${y0 - h / 2 + 100} ${w} ${h}" width="${size}" height="${size}"><defs>${defs}</defs>${body}</svg>`;
}
