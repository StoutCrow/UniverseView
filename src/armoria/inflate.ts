/**
 * Raw DEFLATE decompression (RFC 1951), synchronous and small, for the packed charge pictures. Browsers only
 * offer an asynchronous decompressor (and not on older iPhones), so the plugin carries its own. Codes up to
 * FAST bits long are decoded with one table lookup; longer ones (rare) bit by bit.
 */

const FAST = 10;

/** A Huffman code: a lookup by the next FAST bits (symbol << 4 | length, or -1), and what decodes the rest. */
interface Table {
	fast: Int32Array;
	counts: Uint16Array;
	symbols: Uint16Array;
}

function table(lengths: Uint8Array, offset: number, n: number): Table {
	const counts = new Uint16Array(16);
	for (let i = 0; i < n; i++) counts[lengths[offset + i]]++;
	counts[0] = 0;
	const offs = new Uint16Array(16);
	for (let i = 1; i < 16; i++) offs[i] = offs[i - 1] + counts[i - 1];
	const symbols = new Uint16Array(n);
	for (let i = 0; i < n; i++) if (lengths[offset + i]) symbols[offs[lengths[offset + i]]++] = i;
	// Canonical codes in order, each written bit-reversed (the stream holds them first bit lowest).
	const fast = new Int32Array(1 << FAST).fill(-1);
	let code = 0;
	let k = 0;
	for (let len = 1; len < 16; len++) {
		for (let c = 0; c < counts[len]; c++, k++, code++) {
			if (len > FAST) continue;
			let rev = 0;
			for (let b = 0; b < len; b++) rev |= ((code >> b) & 1) << (len - 1 - b);
			for (let fill = rev; fill < 1 << FAST; fill += 1 << len) fast[fill] = (symbols[k] << 4) | len;
		}
		code <<= 1;
	}
	return { fast, counts, symbols };
}

const LEN_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LEN_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DIST_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DIST_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

let fixed: [Table, Table] | undefined;
function fixedTables(): [Table, Table] {
	if (!fixed) {
		const l = new Uint8Array(320);
		l.fill(8, 0, 144).fill(9, 144, 256).fill(7, 256, 280).fill(8, 280, 288).fill(5, 288, 320);
		fixed = [table(l, 0, 288), table(l, 288, 32)];
	}
	return fixed;
}

/**
 * Inflates raw DEFLATE data (no zlib or gzip header). `size`, when known, is the length of the result, so it is
 * written straight into place. Throws on data that isn't valid.
 */
export function inflateRaw(src: Uint8Array, size = 0): Uint8Array {
	let out = new Uint8Array(size || src.length * 4 + 1024);
	let o = 0;
	let pos = 0;
	// Bits read but not yet used, lowest first, and how many. Past the end, zeros fill in (and are checked).
	let buf = 0;
	let cnt = 0;
	const fill = (n: number) => {
		while (cnt < n) {
			buf |= (pos < src.length ? src[pos] : 0) << cnt;
			pos++;
			cnt += 8;
		}
	};
	const bits = (n: number) => {
		fill(n);
		const v = buf & ((1 << n) - 1);
		buf >>>= n;
		cnt -= n;
		return v;
	};
	const room = (n: number) => {
		if (o + n <= out.length) return;
		const next = new Uint8Array(Math.max(out.length * 2, o + n));
		next.set(out);
		out = next;
	};
	const decode = (t: Table) => {
		fill(FAST);
		const e = t.fast[buf & ((1 << FAST) - 1)];
		if (e >= 0) {
			const len = e & 15;
			buf >>>= len;
			cnt -= len;
			return e >> 4;
		}
		// A long code: the canonical way, a bit at a time.
		let code = 0;
		let first = 0;
		let index = 0;
		for (let len = 1; len < 16; len++) {
			code |= bits(1);
			const count = t.counts[len];
			if (code - count < first) return t.symbols[index + (code - first)];
			index += count;
			first += count;
			first <<= 1;
			code <<= 1;
		}
		throw new Error("inflate: bad code");
	};
	let last = 0;
	while (!last) {
		last = bits(1);
		const type = bits(2);
		if (type === 0) {
			// Stored: whole bytes after this one. Bits already read ahead are whole bytes too: give them back.
			const back = cnt >> 3;
			pos -= back;
			buf = 0;
			cnt = 0;
			const len = src[pos] | (src[pos + 1] << 8);
			pos += 4;
			if (pos + len > src.length) throw new Error("inflate: data ends early");
			room(len);
			out.set(src.subarray(pos, pos + len), o);
			o += len;
			pos += len;
			continue;
		}
		let lit: Table;
		let dist: Table;
		if (type === 1) [lit, dist] = fixedTables();
		else if (type === 2) {
			const hlit = bits(5) + 257;
			const hdist = bits(5) + 1;
			const hclen = bits(4) + 4;
			const cl = new Uint8Array(19);
			for (let i = 0; i < hclen; i++) cl[ORDER[i]] = bits(3);
			const clt = table(cl, 0, 19);
			const lengths = new Uint8Array(hlit + hdist);
			for (let i = 0; i < hlit + hdist;) {
				const sym = decode(clt);
				if (sym < 16) lengths[i++] = sym;
				else {
					const [rep, prev] = sym === 16 ? [3 + bits(2), lengths[i - 1]] : sym === 17 ? [3 + bits(3), 0] : [11 + bits(7), 0];
					lengths.fill(prev, i, i + rep);
					i += rep;
				}
			}
			lit = table(lengths, 0, hlit);
			dist = table(lengths, hlit, hdist);
		} else throw new Error("inflate: bad block type");
		for (;;) {
			const sym = decode(lit);
			if (sym < 256) {
				if (o >= out.length) room(1);
				out[o++] = sym;
			} else if (sym === 256) break;
			else {
				const len = LEN_BASE[sym - 257] + bits(LEN_EXTRA[sym - 257]);
				const ds = decode(dist);
				const d = DIST_BASE[ds] + bits(DIST_EXTRA[ds]);
				if (d > o) throw new Error("inflate: distance too far back");
				if (o + len > out.length) room(len);
				for (let end = o + len; o < end; o++) out[o] = out[o - d];
			}
		}
		if (pos - (cnt >> 3) > src.length) throw new Error("inflate: data ends early");
	}
	return out.subarray(0, o);
}
