/**
 * Where things are on a drawn coat of arms or flag, for the forge (the arms editor): a click on the big
 * picture finds the charge under it, and a charge dragged to a spot lands on the nearest of Armoria's
 * places for that shield. Plus the names exported pictures get. Pure: no DOM.
 */
import type { Coa } from "./types";
import { shields } from "./shields";

/** The picture's viewBox as renderCoa writes it: [x, y, width, height] in shield units. */
export function viewBoxOf(coa: Coa): [number, number, number, number] {
	const [x0, y0, w0, h0] = (shields.data[coa.shield ?? "heater"]?.box ?? "0 0 200 200").split(" ").map(Number);
	const zoom = coa.zoom ?? 1;
	const w = Math.round(w0 / zoom);
	const h = Math.round(h0 / zoom);
	return [x0 - w / 2 + 100, y0 - h / 2 + 100, w, h];
}

/**
 * A point on the shown picture (as a share of its square box, 0–1 each way) in shield units: the
 * picture is square and its viewBox drawn centred inside it ("meet").
 */
export function toShield(coa: Coa, fx: number, fy: number): [number, number] {
	const [vx, vy, w, h] = viewBoxOf(coa);
	const s = Math.max(w, h);
	return [vx - (s - w) / 2 + fx * s, vy - (s - h) / 2 + fy * s];
}

/** The inverse of toShield: a point in shield units as a share (0–1 each way) of the shown square picture. */
export function fromShield(coa: Coa, x: number, y: number): [number, number] {
	const [vx, vy, w, h] = viewBoxOf(coa);
	const s = Math.max(w, h);
	return [(x - vx + (s - w) / 2) / s, (y - vy + (s - h) / 2) / s];
}

/**
 * Where a copy of a charge drawn at a place ends up once the charge is moved (x, y) and turned (angle): Armoria turns
 * a charge around the shield's middle, then moves it.
 */
export function copyCentre(c: { x?: number; y?: number; angle?: number }, at: [number, number]): [number, number] {
	const a = ((c.angle ?? 0) * Math.PI) / 180;
	const dx = at[0] - 100;
	const dy = at[1] - 100;
	return [100 + dx * Math.cos(a) - dy * Math.sin(a) + (c.x ?? 0), 100 + dx * Math.sin(a) + dy * Math.cos(a) + (c.y ?? 0)];
}
/** The shield's places in shield units (Armoria keeps them relative to the middle, 100,100). */
export function placesOf(shield = "heater"): Record<string, [number, number]> {
	const raw = (shields.data[shield]?.positions ?? shields.data.spanish.positions ?? {});
	const out: Record<string, [number, number]> = {};
	for (const [k, [x, y]] of Object.entries(raw)) out[k] = [100 + x, 100 + y];
	return out;
}

/** The single place nearest a point (the ones a charge can be dropped on: a–q and y–z, not the border ring). */
export function nearestPlace(shield: string | undefined, x: number, y: number): string {
	let best = "e";
	let bestD = Infinity;
	for (const [k, [px, py]] of Object.entries(placesOf(shield))) {
		if (!/^[a-q]$/.test(k)) continue;
		const d = Math.hypot(px - x, py - y);
		if (d < bestD) [best, bestD] = [k, d];
	}
	return best;
}

/** The charge drawn at a point (any of its copies), or -1. `reach` is how far from a copy's middle counts, at size 1. */
export function chargeAt(coa: Coa, x: number, y: number, reach = 28): number {
	const places = placesOf(coa.shield);
	let best = -1;
	let bestD = Infinity;
	(coa.charges ?? []).forEach((c, i) => {
		for (const k of new Set(c.p)) {
			if (!places[k]) continue;
			const at = copyCentre(c, places[k]);
			const d = Math.hypot(at[0] - x, at[1] - y);
			if (d <= reach * Math.max(0.4, c.size ?? 1) && d < bestD) [best, bestD] = [i, d];
		}
	});
	return best;
}

/** An exported picture's file name: the society's name (made safe for a file) and what it is. */
export function emblemFileName(name: string, kind: "arms" | "flag", ext: "svg" | "png"): string {
	const safe = name.replace(/[\\/:*?"<>|#^[\]]/g, "-").replace(/\s+/g, " ").trim() || "Untitled";
	return `${safe} ${kind}.${ext}`;
}

/** Writes who drew a picture's charges into the SVG, as their licences ask, so the credit travels with the file. */
export function withCredits(svgText: string, credits: string[]): string {
	if (!credits.length) return svgText;
	const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
	return svgText.replace(/^<svg([^>]*)>/, (m) => `${m}<desc>${esc(`Drawn with Armoria by Azgaar (MIT). Charges: ${credits.join("; ")}.`)}</desc>`);
}
