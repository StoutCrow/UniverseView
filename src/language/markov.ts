/*! Based on the name generator of Azgaar's Fantasy Map Generator (https://github.com/Azgaar/Fantasy-Map-Generator), MIT License: Copyright 2017-2024 Max Haniyeu (Azgaar). Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files, to deal in the Software without restriction (see the MIT License). */
/**
 * Names that sound like a list of names: a Markov chain over pseudo-syllables learned from one of the Fantasy Map
 * Generator's name lists (German, Nordic, Elven, Dwarven…). Pure; `rand` makes it repeatable.
 */
import { getDefaultNameBases, type NameBase } from "./namebases";

const SYLLABIC = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const VOWELS = "aeiouyɑ'əøɛœæɶɒɨɪɔɐʊɤɯаоиеёэыуюяàèìòùỳẁȁȅȉȍȕáéíóúýẃőűâêîôûŷŵäëïöüÿẅãẽĩõũỹąęįǫųāēīōūȳăĕĭŏŭǎěǐǒǔȧėȯẏẇạẹịọụỵẉḛḭṵṳ";
const isVowel = (c: string | undefined) => !!c && VOWELS.includes(c);

let bases: NameBase[] | undefined;
/** The name lists, by their place in FMG's list (that place is what other code refers to). */
export function nameBases(): NameBase[] {
	return (bases ??= getDefaultNameBases());
}

/** A list's index by its name (case-insensitive), or -1. */
export function baseIndex(name: string): number {
	const n = name.trim().toLowerCase();
	return nameBases().findIndex((b) => b.name.toLowerCase() === n);
}

type Chain = Map<string, string[]>;
const chains = new Map<number, Chain>();

/** What can follow each letter (or the start, ""), as pseudo-syllables, learned from a comma-separated list. */
export function learnChain(list: string): Chain {
	const chain: Chain = new Map();
	for (const n of list.split(",")) {
		const name = n.trim().toLowerCase();
		const basic = !/[^\x20-\x7e]/.test(name);
		for (let i = -1, syl = ""; i < name.length; i += syl.length || 1, syl = "") {
			const prev = name[i] || "";
			let v = false;
			for (let c = i + 1; name[c] && syl.length < 5; c++) {
				const that = name[c];
				const next = name[c + 1];
				syl += that;
				if (syl === " " || syl === "-") break;
				if (!next || next === " " || next === "-") break;
				if (SYLLABIC.test(that) || SYLLABIC.test(next)) break;
				if (isVowel(that)) v = true;
				if (that === "y" && next === "e") continue;
				if (basic && ((that === "o" && next === "o") || (that === "e" && next === "e") || (that === "a" && next === "e") || (that === "c" && next === "h"))) continue;
				// FMG compares a vowel test with the next letter itself: kept, since its names depend on it.
				if ((isVowel(that) as unknown) === next) break;
				if (v && isVowel(name[c + 2])) break;
			}
			const list = chain.get(prev) ?? [];
			list.push(syl);
			chain.set(prev, list);
		}
	}
	return chain;
}

const pick = <T>(list: T[], rand: () => number) => list[Math.floor(rand() * list.length)];

/** A name from list `base` (its index in `nameBases()`), between its usual lengths unless given. */
export function markovName(base: number, rand: () => number = Math.random, min?: number, max?: number): string {
	const b = nameBases()[base] ?? nameBases()[0];
	let chain = chains.get(base);
	if (!chain) chains.set(base, (chain = learnChain(b.b)));
	const lo = min ?? b.min;
	const hi = max ?? b.max;
	const start = chain.get("") ?? [""];
	let v = start;
	let cur = pick(v, rand);
	let w = "";
	for (let i = 0; i < 20; i++) {
		if (cur === "") {
			if (w.length < lo) {
				w = "";
				v = start;
			} else break;
		} else {
			if (w.length + cur.length > hi) {
				if (w.length < lo) w += cur;
				break;
			}
			v = chain.get(cur.slice(-1)) ?? start;
		}
		w += cur;
		cur = pick(v, rand);
	}
	if (["'", " ", "-"].includes(w.slice(-1))) w = w.slice(0, -1);
	const d = [...w];
	let name = d.reduce((r, c, i) => {
		if (c === d[i + 1] && !b.d.includes(c)) return r;
		if (!r.length) return c.toUpperCase();
		if (r.slice(-1) === "-" && c === " ") return r;
		if (r.slice(-1) === " " || r.slice(-1) === "-") return r + c.toUpperCase();
		if (c === "a" && d[i + 1] === "e") return r;
		if (i + 2 < d.length && c === d[i + 1] && c === d[i + 2]) return r;
		return r + c;
	}, "");
	if (name.split(" ").some((part) => part.length < 2)) name = name.split(" ").map((p, i) => (i ? p.toLowerCase() : p)).join("");
	return name.length < 2 ? pick(b.b.split(","), rand) : name;
}
