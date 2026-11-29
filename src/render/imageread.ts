/**
 * Reading land cover and symbols from a map picture, for map making: a soft copy of the picture so a
 * fill keeps to a textured forest rather than each leaf, a guess at what a flat colour stands for, and
 * "find all like this": every other place the picture shows the same stamp (a mountain, a tree, a
 * castle). Pure: rasters in, numbers out, so it runs in tests.
 */
import type { Pt, Raster } from "./fill";

/** The picture softened by a box blur `r` pixels wide each way (two passes, so near-Gaussian). Texture averages out; edges stay. */
export function blurRaster(img: Raster, r: number): Raster {
	if (r < 1) return img;
	const { width: w, height: h } = img;
	let src = new Float32Array(img.data);
	let out = new Float32Array(src.length);
	const pass = (horizontal: boolean) => {
		const len = horizontal ? w : h;
		const lines = horizontal ? h : w;
		for (let l = 0; l < lines; l++) {
			for (let c = 0; c < 3; c++) {
				let sum = 0;
				let n = 0;
				const at = (k: number) => ((horizontal ? l * w + k : k * w + l) * 4) + c;
				for (let k = 0; k <= Math.min(r, len - 1); k++) {
					sum += src[at(k)];
					n++;
				}
				for (let k = 0; k < len; k++) {
					out[at(k)] = sum / n;
					const add = k + r + 1;
					const drop = k - r;
					if (add < len) {
						sum += src[at(add)];
						n++;
					}
					if (drop >= 0) {
						sum -= src[at(drop)];
						n--;
					}
				}
			}
		}
		for (let i = 3; i < src.length; i += 4) out[i] = src[i];
		[src, out] = [out, src];
	};
	for (let i = 0; i < 2; i++) {
		pass(true);
		pass(false);
	}
	return { width: w, height: h, data: Uint8ClampedArray.from(src) };
}

/** What a flat colour most likely means on a map, or undefined (water, or nothing it looks like). */
export function guessCover(rgb: [number, number, number]): string | undefined {
	const [r, g, b] = rgb;
	const hi = Math.max(r, g, b);
	const lo = Math.min(r, g, b);
	const sat = hi ? (hi - lo) / hi : 0;
	if (lo > 215 && sat < 0.12) return "ice";
	// Blue above everything: water, not land cover.
	if (b > r + 20 && b >= g) return undefined;
	if (sat < 0.15) return hi < 170 ? "mountains" : undefined;
	if (g >= r && g >= b) return hi < 110 ? "jungle" : g - r > 40 ? "forest" : "steppe";
	if (r >= g && g > b + 25) return r > 190 && g > 150 ? "desert" : hi < 150 ? "hills" : "farmland";
	return undefined;
}

/** A gray copy of the picture, as numbers 0–255, shrunk by `step` (each output pixel the mean of a step×step block). */
export function grayOf(img: Raster, step = 1): { g: Float32Array; w: number; h: number } {
	const w = Math.floor(img.width / step);
	const h = Math.floor(img.height / step);
	const g = new Float32Array(w * h);
	const d = img.data;
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			let s = 0;
			for (let dy = 0; dy < step; dy++) {
				for (let dx = 0; dx < step; dx++) {
					const i = ((y * step + dy) * img.width + x * step + dx) * 4;
					s += d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
				}
			}
			g[y * w + x] = s / (step * step);
		}
	}
	return { g, w, h };
}

export interface Match {
	/** The match's middle, in the raster's pixels. */
	at: Pt;
	/** Normalised cross-correlation, -1 to 1 (1: the same picture). */
	score: number;
}

/**
 * Every place the picture shows what's in `box` (one stamp: a mountain, a tree, a castle), by
 * normalised cross-correlation of the gray picture, so a stamp drawn lighter or darker still counts.
 * Searched on a copy shrunk until the stamp is about 12 pixels across, then each hit is refined at
 * full size. Matches closer than the stamp's size to a better one are dropped. `min` is the lowest
 * score kept (0.6 loose … 0.9 strict). `limit` caps how many come back, best first.
 */
export function matchTemplate(img: Raster, box: { x: number; y: number; w: number; h: number }, min: number, limit = 400): Match[] {
	const bw = Math.max(3, Math.round(box.w));
	const bh = Math.max(3, Math.round(box.h));
	const step = Math.max(1, Math.floor(Math.min(bw, bh) / 12));
	const coarse = search(grayOf(img, step), { x: box.x / step, y: box.y / step, w: bw / step, h: bh / step }, min - 0.12);
	const full = grayOf(img, 1);
	const tpl = template(full, { x: box.x, y: box.y, w: bw, h: bh });
	if (!tpl) return [];
	const found: Match[] = [];
	// The best coarse hits only (they come best first): refining is the costly part.
	for (const c of coarse.slice(0, limit * 2)) {
		// Refine: the best full-size spot within one coarse pixel either way.
		let best: Match | undefined;
		const cx = Math.round(c.at[0] * step - bw / 2);
		const cy = Math.round(c.at[1] * step - bh / 2);
		for (let y = cy - step; y <= cy + step; y++) {
			for (let x = cx - step; x <= cx + step; x++) {
				const s = ncc(full, tpl, x, y);
				if (s !== null && (!best || s > best.score)) best = { at: [x + bw / 2, y + bh / 2], score: s };
			}
		}
		if (best && best.score >= min) found.push(best);
	}
	return suppress(found, Math.min(bw, bh) * 0.8).slice(0, limit);
}

interface Tpl {
	v: Float32Array;
	w: number;
	h: number;
	/** Its values less their mean, and the square root of their sum of squares. */
	norm: number;
}

function template(gray: { g: Float32Array; w: number; h: number }, box: { x: number; y: number; w: number; h: number }): Tpl | null {
	const x0 = Math.round(box.x);
	const y0 = Math.round(box.y);
	const tw = Math.max(2, Math.round(box.w));
	const th = Math.max(2, Math.round(box.h));
	if (x0 < 0 || y0 < 0 || x0 + tw > gray.w || y0 + th > gray.h) return null;
	const v = new Float32Array(tw * th);
	let mean = 0;
	for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) mean += v[y * tw + x] = gray.g[(y0 + y) * gray.w + x0 + x];
	mean /= v.length;
	let ss = 0;
	for (let i = 0; i < v.length; i++) {
		v[i] -= mean;
		ss += v[i] * v[i];
	}
	// A flat patch (plain ground) matches everything: nothing to look for.
	return ss / v.length < 25 ? null : { v, w: tw, h: th, norm: Math.sqrt(ss) };
}

/** How alike the window at x, y is to the template; null when it runs off the picture or is flat. */
function ncc(gray: { g: Float32Array; w: number; h: number }, t: Tpl, x: number, y: number): number | null {
	if (x < 0 || y < 0 || x + t.w > gray.w || y + t.h > gray.h) return null;
	let sum = 0;
	let sum2 = 0;
	let cross = 0;
	for (let j = 0; j < t.h; j++) {
		const row = (y + j) * gray.w + x;
		for (let i = 0; i < t.w; i++) {
			const p = gray.g[row + i];
			sum += p;
			sum2 += p * p;
			cross += p * t.v[j * t.w + i];
		}
	}
	const n = t.w * t.h;
	const varSum = sum2 - (sum * sum) / n;
	if (varSum < n * 4) return null;
	// The template's values sum to zero, so the window's own mean drops out of the cross term.
	return cross / (Math.sqrt(varSum) * t.norm);
}

function search(gray: { g: Float32Array; w: number; h: number }, box: { x: number; y: number; w: number; h: number }, min: number): Match[] {
	const t = template(gray, box);
	if (!t) return [];
	const gw = gray.w - t.w + 1;
	const gh = gray.h - t.h + 1;
	if (gw < 1 || gh < 1) return [];
	const score = new Float32Array(gw * gh).fill(-2);
	for (let y = 0; y < gh; y++) {
		for (let x = 0; x < gw; x++) {
			const s = ncc(gray, t, x, y);
			if (s !== null) score[y * gw + x] = s;
		}
	}
	// Only peaks: a spot that beats its eight neighbours (on a painted map, thousands of spots near each peak pass the bar).
	const out: Match[] = [];
	for (let y = 0; y < gh; y++) {
		for (let x = 0; x < gw; x++) {
			const s = score[y * gw + x];
			if (s < min) continue;
			let peak = true;
			for (let dy = -1; dy <= 1 && peak; dy++) {
				for (let dx = -1; dx <= 1; dx++) {
					const nx = x + dx;
					const ny = y + dy;
					if ((dx || dy) && nx >= 0 && ny >= 0 && nx < gw && ny < gh && score[ny * gw + nx] > s) {
						peak = false;
						break;
					}
				}
			}
			if (peak) out.push({ at: [x + t.w / 2, y + t.h / 2], score: s });
		}
	}
	return suppress(out, Math.min(t.w, t.h) * 0.8);
}

/** Best first, dropping any match within `r` of a better one. */
function suppress(ms: Match[], r: number): Match[] {
	const kept: Match[] = [];
	for (const m of [...ms].sort((a, b) => b.score - a.score)) if (!kept.some((k) => Math.hypot(k.at[0] - m.at[0], k.at[1] - m.at[1]) < r)) kept.push(m);
	return kept;
}
