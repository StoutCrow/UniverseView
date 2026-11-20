// The browser's recorder writes a fragmented MP4 (moov, then moof + mdat pairs) whose header says
// it lasts about a second and has no index, so players stop early or can't seek. This rewrites it
// as a plain MP4 with one video track: a full sample table in moov, then one mdat.
// Use: node dev/showcase/unfragment.mjs in.mp4 [out.mp4]  (or import { unfragment }).
import { readFileSync, writeFileSync } from "node:fs";

function boxes(b, start, end) {
	const out = [];
	for (let p = start; p + 8 <= end;) {
		const size = b.readUInt32BE(p);
		if (size < 8) break;
		out.push({ type: b.toString("latin1", p + 4, p + 8), p, size, body: p + 8, end: p + size });
		p += size;
	}
	return out;
}
const find = (b, box, type) => boxes(b, box.body, box.end).find((x) => x.type === type);
const u32 = (v) => { const x = Buffer.alloc(4); x.writeUInt32BE(v >>> 0); return x; };
const box = (type, ...parts) => { const body = Buffer.concat(parts); return Buffer.concat([u32(body.length + 8), Buffer.from(type, "latin1"), body]); };
const full = (type, version, flags, ...parts) => box(type, u32((version << 24) | flags), ...parts);
const table = (type, rows) => full(type, 0, 0, u32(rows.length), ...rows.flat().map(u32));

/** Reads every sample from the fragments: its bytes, duration, flags and composition offset. */
function samplesOf(b, top, trex) {
	const samples = [];
	for (const moof of top.filter((x) => x.type === "moof")) {
		for (const traf of boxes(b, moof.body, moof.end).filter((x) => x.type === "traf")) {
			const tfhd = find(b, traf, "tfhd");
			const tf = b.readUInt32BE(tfhd.body) & 0xffffff;
			let q = tfhd.body + 8;
			let base = moof.p;
			if (tf & 0x1) { base = Number(b.readBigUInt64BE(q)); q += 8; }
			if (tf & 0x2) q += 4;
			const defDur = tf & 0x8 ? b.readUInt32BE(q) : trex.dur; if (tf & 0x8) q += 4;
			const defSize = tf & 0x10 ? b.readUInt32BE(q) : trex.size; if (tf & 0x10) q += 4;
			const defFlags = tf & 0x20 ? b.readUInt32BE(q) : trex.flags;
			for (const trun of boxes(b, traf.body, traf.end).filter((x) => x.type === "trun")) {
				const vf = b.readUInt32BE(trun.body), version = vf >>> 24, f = vf & 0xffffff;
				const count = b.readUInt32BE(trun.body + 4);
				let r = trun.body + 8;
				let at = base;
				if (f & 0x1) { at = base + b.readInt32BE(r); r += 4; }
				let first = null;
				if (f & 0x4) { first = b.readUInt32BE(r); r += 4; }
				for (let i = 0; i < count; i++) {
					const dur = f & 0x100 ? b.readUInt32BE(r) : defDur; if (f & 0x100) r += 4;
					const size = f & 0x200 ? b.readUInt32BE(r) : defSize; if (f & 0x200) r += 4;
					let flags = f & 0x400 ? b.readUInt32BE(r) : defFlags; if (f & 0x400) r += 4;
					if (i === 0 && first !== null) flags = first;
					const cto = f & 0x800 ? (version ? b.readInt32BE(r) : b.readUInt32BE(r)) : 0; if (f & 0x800) r += 4;
					samples.push({ data: b.subarray(at, at + size), dur, sync: !(flags & 0x10000), cto });
					at += size;
				}
			}
		}
	}
	return samples;
}

/** Rewrites the duration fields of a copied mvhd, tkhd or mdhd. */
function withDuration(b, bx, value, at1, at0) {
	const c = Buffer.from(b.subarray(bx.p, bx.end));
	if (c[8]) c.writeBigUInt64BE(BigInt(value), at1); else c.writeUInt32BE(value, at0);
	return c;
}

export function unfragment(b) {
	const top = boxes(b, 0, b.length);
	const ftyp = top.find((x) => x.type === "ftyp"), moov = top.find((x) => x.type === "moov");
	if (!top.some((x) => x.type === "moof")) return b;
	const trak = find(b, moov, "trak"), mdia = find(b, trak, "mdia"), minf = find(b, mdia, "minf"), stbl = find(b, minf, "stbl");
	const mvhd = find(b, moov, "mvhd"), tkhd = find(b, trak, "tkhd"), mdhd = find(b, mdia, "mdhd");
	const trexBox = find(b, find(b, moov, "mvex"), "trex");
	const trex = { dur: b.readUInt32BE(trexBox.body + 12), size: b.readUInt32BE(trexBox.body + 16), flags: b.readUInt32BE(trexBox.body + 20) };
	const samples = samplesOf(b, top, trex);

	const scale = mdhd && b[mdhd.p + 8] ? b.readUInt32BE(mdhd.p + 28) : b.readUInt32BE(mdhd.p + 20);
	const movieScale = b[mvhd.p + 8] ? b.readUInt32BE(mvhd.p + 28) : b.readUInt32BE(mvhd.p + 20);
	const media = samples.reduce((s, x) => s + x.dur, 0);
	const movie = Math.round((media / scale) * movieScale);

	// Runs of equal durations and composition offsets, as the sample table wants them.
	const runs = (key) => samples.reduce((rows, s) => {
		const last = rows.at(-1);
		if (last && last[1] === key(s)) last[0]++; else rows.push([1, key(s)]);
		return rows;
	}, []);
	const copy = (bx) => b.subarray(bx.p, bx.end);
	const keep = (parent, skip) => boxes(b, parent.body, parent.end).filter((x) => !skip.includes(x.type)).map(copy);
	const build = (chunkAt) => {
		const st = box("stbl",
			copy(find(b, stbl, "stsd")),
			table("stts", runs((s) => s.dur)),
			...(samples.some((s) => s.cto) ? [table("ctts", runs((s) => s.cto))] : []),
			table("stss", samples.map((s, i) => (s.sync ? [i + 1] : null)).filter(Boolean)),
			table("stsc", [[1, samples.length, 1]]),
			full("stsz", 0, 0, u32(0), u32(samples.length), ...samples.map((s) => u32(s.data.length))),
			table("stco", [[chunkAt]]),
		);
		const mi = box("minf", ...keep(minf, ["stbl"]), st);
		const md = box("mdia", withDuration(b, mdhd, media, 32, 24), ...keep(mdia, ["mdhd", "minf"]), mi);
		const tr = box("trak", withDuration(b, tkhd, movie, 36, 28), ...keep(trak, ["tkhd", "mdia"]), md);
		return box("moov", withDuration(b, mvhd, movie, 32, 24), tr);
	};
	const head = copy(ftyp);
	const size = build(0).length;
	const moovOut = build(head.length + size + 8);
	return Buffer.concat([head, moovOut, box("mdat", ...samples.map((s) => s.data))]);
}

if (process.argv[1]?.endsWith("unfragment.mjs")) {
	const [input, output = input] = process.argv.slice(2);
	const out = unfragment(readFileSync(input));
	writeFileSync(output, out);
	console.log("wrote", output, Math.round(out.length / 1024), "KB");
}
