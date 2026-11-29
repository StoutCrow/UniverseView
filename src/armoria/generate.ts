/*! Based on Armoria by Azgaar (https://github.com/Azgaar/Armoria), MIT License: Copyright (c) Azgaar. Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files, to deal in the Software without restriction (see the MIT License). */
/**
 * Armoria's random coat of arms: its generator, with the Rule of Tincture (no metal on metal, no colour on
 * colour). The same seed always gives the same arms. The random numbers come from a small seeded function of
 * our own, so a seed here doesn't give the same arms as the same seed in Armoria.
 */
import type { Chances, Charge, Coa } from "./types";
import { DEFAULT_TINCTURES, divisions, lines, patternSize, positions } from "./data";
import { charges, chargeSets } from "./chargedata";
import { ordinaries } from "./ordinaries";

type Element = "field" | "division" | "charge";

/** A seeded random number source (mulberry32 over a hash of the seed). */
export function seeded(seed: string | number): () => number {
	let h = 1779033703;
	for (const ch of String(seed)) {
		h = Math.imul(h ^ ch.charCodeAt(0), 3432918353);
		h = (h << 13) | (h >>> 19);
	}
	let a = h >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

interface Config {
	random: () => number;
	usedPattern: string | null;
	usedTinctures: string[];
	tData: Record<string, Chances>;
	ordinary: string | null;
}

/** A weighted random pick. */
function rw(o: Chances, random: () => number): string {
	const keys = Object.keys(o).filter((k) => o[k] > 0);
	const total = keys.reduce((s, k) => s + o[k], 0);
	let r = random() * total;
	for (const k of keys) {
		r -= o[k];
		if (r < 0) return k;
	}
	return keys[keys.length - 1];
}

/** Random arms. `seed` makes them repeatable. */
export function generate(seed: string | number = Math.floor(Math.random() * 1e9), tData: Record<string, Chances> = DEFAULT_TINCTURES): Coa {
	const config: Config = { random: seeded(seed), usedPattern: null, usedTinctures: [], tData, ordinary: null };
	const P = (p: number) => config.random() < p;
	const pick = (o: Chances) => rw(o, config.random);
	const coa: Coa = { seed, t1: getTincture(config, "field") };

	const addCharge = P(config.usedPattern ? 0.5 : 0.93);
	const linedOrdinary = (addCharge && P(0.3)) || P(0.5) ? pick(ordinaries.lined) : null;
	config.ordinary = (!addCharge && P(0.65)) || P(0.3) ? linedOrdinary ?? pick(ordinaries.straight) : null;
	const rareDivided = ["chief", "terrace", "chevron", "quarter", "flaunches"].includes(config.ordinary ?? "");
	const divisioned = rareDivided ? P(0.03) : addCharge && config.ordinary ? P(0.03) : addCharge ? P(0.3) : config.ordinary ? P(0.7) : P(0.995);
	const division = divisioned ? pick(divisions.variants) : null;

	if (division) {
		const t = getTincture(config, "division", config.usedTinctures, P(0.98) ? coa.t1 : null);
		coa.division = { division, t };
		if (divisions.data[division].templateLined) coa.division.line = config.usedPattern || (config.ordinary && P(0.7)) ? "straight" : pick(divisions.data[division].line ?? lines.variants);
	}

	if (config.ordinary) {
		const t = getTincture(config, "charge", config.usedTinctures, coa.t1);
		const o: NonNullable<Coa["ordinaries"]>[number] = { ordinary: config.ordinary, t };
		if (linedOrdinary) o.line = config.usedPattern || (division && P(0.7)) ? "straight" : pick(lines.variants);
		if (division && !addCharge && !config.usedPattern && P(0.5) && config.ordinary !== "bordure" && config.ordinary !== "orle") o.divided = P(0.8) ? "counter" : P(0.6) ? "field" : "division";
		coa.ordinaries = [o];
	}

	if (addCharge) {
		const name = selectCharge(config, config.ordinary || divisioned ? charges.types : charges.single);
		const data = charges.data[name] ?? {};
		const ordData = ordinaries.data[config.ordinary ?? ""];
		const tOrdinary = coa.ordinaries?.[0].t ?? null;
		let p = "e";
		let t: string;
		if (ordData?.positionsOn && P(0.8)) {
			p = pick(ordData.positionsOn);
			t = !config.usedPattern && P(0.3) ? coa.t1 : getTincture(config, "charge", [], tOrdinary);
		} else if (ordData?.positionsOff && P(0.95)) {
			p = pick(ordData.positionsOff);
			t = !config.usedPattern && P(0.3) ? tOrdinary ?? coa.t1 : getTincture(config, "charge", config.usedTinctures, coa.t1);
		} else if (division && divisions.data[division].positions) {
			p = pick(divisions.data[division].positions ?? { e: 1 });
			t = getTincture(config, "charge", tOrdinary ? config.usedTinctures.concat(tOrdinary) : config.usedTinctures, coa.t1);
		} else if (data.positions) {
			p = pick(data.positions);
			t = getTincture(config, "charge", config.usedTinctures, coa.t1);
		} else {
			p = config.usedPattern ? "e" : (charges.conventional as Chances)[name] ? pick(positions.conventional) : pick(positions.complex);
			t = getTincture(config, "charge", config.usedTinctures.concat(tOrdinary ?? []), coa.t1);
		}
		if (data.natural && data.natural !== t && data.natural !== tOrdinary) t = data.natural;
		const item: Charge = { charge: name, t, p };
		const colors = data.colors ?? 1;
		if (colors > 1) item.t2 = P(0.25) ? getTincture(config, "charge", config.usedTinctures, coa.t1) : t;
		if (colors > 2 && item.t2) item.t3 = P(0.5) ? getTincture(config, "charge", config.usedTinctures, coa.t1) : t;
		const list: Charge[] = [item];
		if (p === "ABCDEFGHIKL" && P(0.95)) {
			item.charge = pick(charges.conventional);
			list.push({ charge: selectCharge(config, charges.single), t: getTincture(config, "charge", config.usedTinctures, coa.t1), p: "e" });
		} else if (P(0.8) && name === "inescutcheon") {
			list.push({ charge: selectCharge(config, charges.types), t: getTincture(config, "charge", [], t), p, size: 0.5 });
		} else if (division && !config.ordinary) {
			const allowCounter = !config.usedPattern;
			P(0.3);
			if (allowCounter && P(0.4)) item.divided = "counter";
			else if (["perPale", "perFess", "perBend", "perBendSinister"].includes(division) && P(0.8)) {
				const [p1, p2] = division === "perPale" ? ["p", "q"] : division === "perFess" ? ["k", "n"] : division === "perBend" ? ["l", "m"] : ["j", "o"];
				item.p = p1;
				list.push({ charge: selectCharge(config, charges.single), t: getTincture(config, "charge", config.usedTinctures, coa.division?.t), p: p2 });
			} else if (["perCross", "perSaltire"].includes(division) && P(0.5)) {
				const [p1, p2, p3, p4] = division === "perCross" ? ["j", "l", "m", "o"] : ["b", "d", "f", "h"];
				item.p = p1;
				list.push(
					{ charge: selectCharge(config, charges.single), t: getTincture(config, "charge", [], coa.division?.t), p: p2 },
					{ charge: selectCharge(config, charges.single), t: getTincture(config, "charge", [], coa.division?.t), p: p3 },
					{ charge: selectCharge(config, charges.single), t: getTincture(config, "charge", [], coa.t1), p: p4 },
				);
			} else if (allowCounter && p.length > 1) item.divided = "counter";
		}
		for (const c of list) {
			c.size = (c.size ?? 1) * sizeFor(c.p, config.ordinary, division);
			c.p = [...new Set(c.p)].join("");
			if (P(0.02) && charges.data[c.charge]?.sinister) c.sinister = 1;
			if (P(0.02) && charges.data[c.charge]?.reversed) c.reversed = 1;
		}
		coa.charges = list;
	}
	return coa;
}

/** A charge's size at its places (Armoria's getSize). */
export function sizeFor(p: string, o: string | null = null, d: string | null = null): number {
	if (p === "e" && (o === "bordure" || o === "orle")) return 1.1;
	if (p === "e") return 1.5;
	if (p === "jln" || p === "jlh") return 0.7;
	if (p === "abcpqh" || p === "ez" || p === "be") return 0.5;
	if (["a", "b", "c", "d", "f", "g", "h", "i", "bh", "df"].includes(p)) return 0.5;
	if (["j", "l", "m", "o", "jlmo"].includes(p) && d === "perCross") return 0.6;
	if (p.length > 10) return 0.18;
	if (p.length > 7) return 0.3;
	if (p.length > 4) return 0.4;
	if (p.length > 2) return 0.5;
	return 0.7;
}

function selectCharge(config: Config, set: Chances): string {
	const type = rw(set, config.random);
	return type === "inescutcheon" ? "inescutcheon" : rw(chargeSets[type], config.random);
}

const baseTincture = (t: string) => (t.includes("-") ? t.split("-")[1] : t);

function typeOf(config: Config, t: string): string {
	const b = baseTincture(t);
	for (const k of ["metals", "colours", "stains"]) if (b in config.tData[k]) return k;
	return "colours";
}

function replaceTincture(config: Config, t: string): string {
	const set = { ...config.tData[typeOf(config, t)] };
	delete set[t];
	return Object.values(set).some((v) => v > 0) ? rw(set, config.random) : t;
}

function definePattern(config: Config, name: string, element: Element): string {
	const P = (p: number) => config.random() < p;
	let t1: string | null = null;
	let t2: string | null = null;
	// Each kind of pattern has its usual tinctures, tried in turn, each with its own chance.
	const usual = (list: [number, string, string][]) => {
		for (const [p, a, b] of list) if (P(p)) return [a, b];
		return [null, null];
	};
	if (P(0.5) && (name.includes("air") || name.includes("otent"))) [t1, t2] = ["argent", "azure"];
	else if (name === "ermine") [t1, t2] = usual([[0.7, "argent", "sable"], [0.3, "sable", "argent"], [0.1, "or", "sable"], [0.1, "sable", "or"], [0.1, "gules", "argent"]]);
	else if (name.includes("pappellony") || name === "scaly") [t1, t2] = usual([[0.2, "gules", "or"], [0.2, "sable", "argent"], [0.2, "argent", "sable"], [0.2, "azure", "argent"]]);
	else if (P(0.2) && name === "plumetty") [t1, t2] = ["gules", "or"];
	else if (name === "masoned") [t1, t2] = usual([[0.3, "gules", "argent"], [0.3, "argent", "sable"], [0.1, "or", "sable"]]);
	else if (name === "fretty" || name === "grillage" || name === "chainy") [t1, t2] = usual([[0.35, "argent", "gules"], [0.1, "sable", "or"], [0.2, "gules", "argent"]]);
	else if (name === "honeycombed") [t1, t2] = usual([[0.4, "sable", "or"], [0.3, "or", "sable"]]);
	else if (name === "semy") name += "_of_" + selectCharge(config, charges.semy);
	if (!t1 || !t2) {
		const metalFirst = P(0.7);
		t1 = rw(metalFirst ? config.tData.metals : config.tData.colours, config.random);
		t2 = rw(metalFirst ? config.tData.colours : config.tData.metals, config.random);
	}
	if (element === "division") {
		if (config.usedTinctures.includes(t1)) t1 = replaceTincture(config, t1);
		if (config.usedTinctures.includes(t2)) t2 = replaceTincture(config, t2);
	}
	config.usedTinctures.push(t1, t2);
	const size = rw(patternSize, config.random);
	return `${name}-${t1}-${t2}${size === "standard" ? "" : "-" + size}`;
}

/** A tincture for a part, following the Rule of Tincture against `rot` (what it lies on). */
function getTincture(config: Config, element: Element, fields: string[] = [], rot?: string | null): string {
	let type = rw(config.tData[element], config.random);
	if (type === "patterns") {
		const name = rw(config.tData.patterns, config.random);
		config.usedPattern = name;
		return definePattern(config, name, element);
	}
	if (rot) type = typeOf(config, rot) === "metals" ? "colours" : "metals";
	const all = config.tData[type];
	const unused = { ...all };
	for (const f of fields) delete unused[f];
	const t = rw(Object.values(unused).some((v) => v > 0) ? unused : all, config.random);
	if (element !== "charge") config.usedTinctures.push(t);
	return t;
}
