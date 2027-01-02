/**
 * A small GIF writer for the map time-lapse: one palette for all frames (median cut over the
 * colours they use), LZW, looping for ever. No browser APIs, so it is testable.
 */

/** [colour in 15 bits, how many pixels have it] */
type Used = [number, number];

const channel = (c: number, i: number) => ((c >> (10 - 5 * i)) & 31) * 8 + 4;

function palette(used: Used[]): number[][] {
	const boxes: Used[][] = [used];
	while (boxes.length < 256) {
		// The box with the widest spread, weighted by how much of the picture it is, splits next.
		let best = -1;
		let axis = 0;
		let score = 0;
		boxes.forEach((box, b) => {
			if (box.length < 2) return;
			const weight = Math.sqrt(box.reduce((s, u) => s + u[1], 0));
			for (let i = 0; i < 3; i++) {
				let lo = 255;
				let hi = 0;
				for (const [c] of box) [lo, hi] = [Math.min(lo, channel(c, i)), Math.max(hi, channel(c, i))];
				if ((hi - lo) * weight > score) [best, axis, score] = [b, i, (hi - lo) * weight];
			}
		});
		if (best < 0) break;
		const box = boxes[best].sort((a, b) => channel(a[0], axis) - channel(b[0], axis));
		const half = box.reduce((s, u) => s + u[1], 0) / 2;
		let at = 0;
		for (let seen = 0; at < box.length - 1 && seen < half; at++) seen += box[at][1];
		boxes.splice(best, 1, box.slice(0, at), box.slice(at));
	}
	return boxes.map((box) => {
		const total = box.reduce((s, u) => s + u[1], 0) || 1;
		return [0, 1, 2].map((i) => Math.round(box.reduce((s, u) => s + channel(u[0], i) * u[1], 0) / total));
	});
}

function lzw(pixels: Uint8Array, out: number[]) {
	const bytes: number[] = [];
	const dict = new Map<number, number>();
	let size = 9;
	let next = 258;
	let bits = 0;
	let held = 0;
	const emit = (code: number) => {
		bits |= code << held;
		for (held += size; held >= 8; held -= 8, bits >>>= 8) bytes.push(bits & 255);
	};
	emit(256);
	let prefix = pixels[0];
	for (let i = 1; i < pixels.length; i++) {
		const key = (prefix << 8) | pixels[i];
		const code = dict.get(key);
		if (code !== undefined) {
			prefix = code;
			continue;
		}
		emit(prefix);
		prefix = pixels[i];
		if (next < 4096) {
			if (next === 1 << size) size++;
			dict.set(key, next++);
		} else {
			emit(256);
			dict.clear();
			size = 9;
			next = 258;
		}
	}
	emit(prefix);
	emit(257);
	if (held) bytes.push(bits & 255);
	out.push(8);
	for (let i = 0; i < bytes.length; i += 255) {
		const chunk = bytes.slice(i, i + 255);
		out.push(chunk.length);
		for (const b of chunk) out.push(b);
	}
	out.push(0);
}

/** Frames are RGBA, all `width` × `height`; each shows for `delayMs`. */
export function encodeGif(frames: ArrayLike<number>[], width: number, height: number, delayMs: number): Uint8Array {
	const counts = new Int32Array(32768);
	const key = (f: ArrayLike<number>, p: number) => ((f[p] >> 3) << 10) | ((f[p + 1] >> 3) << 5) | (f[p + 2] >> 3);
	for (const f of frames) for (let p = 0; p < f.length; p += 4) counts[key(f, p)]++;
	const used: Used[] = [];
	counts.forEach((n, c) => {
		if (n) used.push([c, n]);
	});
	const colours = palette(used);
	const nearest = new Uint8Array(32768);
	for (const [c] of used) {
		let best = 0;
		let far = Infinity;
		colours.forEach((col, i) => {
			const d = (col[0] - channel(c, 0)) ** 2 + (col[1] - channel(c, 1)) ** 2 + (col[2] - channel(c, 2)) ** 2;
			if (d < far) [best, far] = [i, d];
		});
		nearest[c] = best;
	}
	const word = (n: number) => [n & 255, (n >> 8) & 255];
	const out: number[] = [...[..."GIF89a"].map((ch) => ch.charCodeAt(0)), ...word(width), ...word(height), 0xf7, 0, 0];
	for (let i = 0; i < 256; i++) out.push(...(colours[i] ?? [0, 0, 0]));
	// Loop for ever.
	out.push(0x21, 0xff, 11, ...[..."NETSCAPE2.0"].map((ch) => ch.charCodeAt(0)), 3, 1, 0, 0, 0);
	const pixels = new Uint8Array(width * height);
	for (const f of frames) {
		out.push(0x21, 0xf9, 4, 0, ...word(Math.round(delayMs / 10)), 0, 0);
		out.push(0x2c, 0, 0, 0, 0, ...word(width), ...word(height), 0);
		for (let i = 0; i < pixels.length; i++) pixels[i] = nearest[key(f, i * 4)];
		lzw(pixels, out);
	}
	out.push(0x3b);
	return Uint8Array.from(out);
}
