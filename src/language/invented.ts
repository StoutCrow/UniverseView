/*! Based on naming-language by Martin O'Leary (https://github.com/mewo2/naming-language), MIT License: Copyright (c) 2016 Martin O'Leary. Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files, to deal in the Software without restriction (see the MIT License). */
/**
 * An invented naming language: its own sounds (consonant and vowel sets, syllable shape, forbidden clusters),
 * spelling, and a small stock of word parts that keep their meaning ("city", "river"), so names from one language
 * sound related. The same seed always makes the same language. Pure.
 */
import { seeded } from "../armoria/generate";

export interface Language {
	/** What it was made from, and the sets it took, by name (for showing). */
	seed: number;
	consonants: string;
	vowels: string;
	phonemes: Record<string, string>;
	structure: string;
	restricts: RegExp[];
	cortho: Record<string, string>;
	vortho: Record<string, string>;
	minsyll: number;
	maxsyll: number;
	joiner: string;
	minchar: number;
	maxchar: number;
	morphemes: Record<string, string[]>;
	words: Record<string, string[]>;
	names: string[];
	genitive?: string;
	definite?: string;
}

const DEFAULT_ORTHO: Record<string, string> = { "ʃ": "sh", "ʒ": "zh", "ʧ": "ch", "ʤ": "j", "ŋ": "ng", j: "y", x: "kh", "ɣ": "gh", "ʔ": "‘", A: "á", E: "é", I: "í", O: "ó", U: "ú" };
const CORTHO: [string, Record<string, string>][] = [
	["Default", {}],
	["Slavic", { "ʃ": "š", "ʒ": "ž", "ʧ": "č", "ʤ": "ǧ", j: "j" }],
	["German", { "ʃ": "sch", "ʒ": "zh", "ʧ": "tsch", "ʤ": "dz", j: "j", x: "ch" }],
	["French", { "ʃ": "ch", "ʒ": "j", "ʧ": "tch", "ʤ": "dj", x: "kh" }],
	["Chinese (pinyin)", { "ʃ": "x", "ʧ": "q", "ʤ": "j" }],
];
const VORTHO: [string, Record<string, string>][] = [
	["Ácutes", {}],
	["Ümlauts", { A: "ä", E: "ë", I: "ï", O: "ö", U: "ü" }],
	["Welsh", { A: "â", E: "ê", I: "y", O: "ô", U: "w" }],
	["Diphthongs", { A: "au", E: "ei", I: "ie", O: "ou", U: "oo" }],
	["Doubles", { A: "aa", E: "ee", I: "ii", O: "oo", U: "uu" }],
];
const CONSETS: [string, string][] = [
	["Minimal", "ptkmnls"], ["English-ish", "ptkbdgmnlrsʃzʒʧ"], ["Pirahã (very simple)", "ptkmnh"], ["Hawaiian-ish", "hklmnpwʔ"],
	["Greenlandic-ish", "ptkqvsgrmnŋlj"], ["Arabic-ish", "tksʃdbqɣxmnlrwj"], ["Arabic-lite", "tkdgmnsʃ"], ["English-lite", "ptkbdgmnszʒʧhjw"],
];
const SSETS = ["s", "sʃ", "sʃf"];
const LSETS = ["rl", "r", "l", "wj", "rlwj"];
const FSETS = ["mn", "sk", "mnŋ", "sʃzʒ"];
const VOWSETS: [string, string][] = [
	["Standard 5-vowel", "aeiou"], ["3-vowel a i u", "aiu"], ["Extra A E I", "aeiouAEI"], ["Extra U", "aeiouU"],
	["5-vowel a i u A I", "aiuAI"], ["3-vowel e o u", "eou"], ["Extra A O U", "aeiouAOU"],
];
const STRUCTURES = ["CVC", "CVV?C", "CVVC?", "CVC?", "CV", "VC", "CVF", "C?VC", "CVF?", "CL?VC", "CL?VF", "S?CVC", "S?CVF", "S?CVC?", "C?VF", "C?VC?", "C?VF?", "C?L?VC", "VC", "CVL?C?", "C?VL?C", "C?VLC?"];
const RESTRICTS = [/[sʃf][sʃ]/, /(.)\1/, /[rl][rl]/];

/** A random source with Martin O'Leary's helpers on it. */
class Dice {
	constructor(public rand: () => number) {}
	range(lo: number, hi?: number) {
		if (hi === undefined) [lo, hi] = [0, lo];
		return Math.floor(this.rand() * (hi - lo)) + lo;
	}
	choose<T>(list: ArrayLike<T>, exponent = 1): T {
		return list[Math.floor(Math.pow(this.rand(), exponent) * list.length)];
	}
	shuffled(s: string): string {
		const l = [...s];
		for (let i = l.length - 1; i > 0; i--) {
			const j = this.range(i);
			[l[i], l[j]] = [l[j], l[i]];
		}
		return l.join("");
	}
}

/** The language a seed makes. */
export function inventLanguage(seed: number): Language {
	const d = new Dice(seeded(`language-${seed}`));
	const [consonants, C] = d.choose(CONSETS, 2);
	const [vowels, V] = d.choose(VOWSETS, 2);
	const lang: Language = {
		seed, consonants, vowels,
		phonemes: { C: d.shuffled(C), V: d.shuffled(V), L: d.shuffled(d.choose(LSETS, 2)), S: d.shuffled(d.choose(SSETS, 2)), F: d.shuffled(d.choose(FSETS, 2)) },
		structure: d.choose(STRUCTURES),
		restricts: RESTRICTS,
		cortho: d.choose(CORTHO, 2)[1],
		vortho: d.choose(VORTHO, 2)[1],
		minsyll: 0, maxsyll: 0,
		joiner: d.choose("   -"),
		minchar: 5, maxchar: 12,
		morphemes: {}, words: {}, names: [],
	};
	lang.minsyll = d.range(1, 3) + (lang.structure.length < 3 ? 1 : 0);
	lang.maxsyll = d.range(lang.minsyll + 1, 7);
	return lang;
}

const capitalize = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

function spell(lang: Language, syll: string): string {
	return [...syll].map((c) => lang.cortho[c] ?? lang.vortho[c] ?? DEFAULT_ORTHO[c] ?? c).join("");
}

function syllable(lang: Language, d: Dice): string {
	for (let tries = 0; tries < 500; tries++) {
		let s = "";
		for (let i = 0; i < lang.structure.length; i++) {
			const ptype = lang.structure[i];
			if (lang.structure[i + 1] === "?") {
				i++;
				if (d.rand() < 0.5) continue;
			}
			s += d.choose(lang.phonemes[ptype], 2);
		}
		if (!lang.restricts.some((r) => r.test(s))) return spell(lang, s);
	}
	return spell(lang, d.choose(lang.phonemes.C) + d.choose(lang.phonemes.V));
}

function morpheme(lang: Language, d: Dice, key = ""): string {
	const list = lang.morphemes[key] ?? (lang.morphemes[key] = []);
	const extras = key ? 1 : 10;
	for (let tries = 0; tries < 200; tries++) {
		const n = d.range(list.length + extras);
		if (list[n]) return list[n];
		const m = syllable(lang, d);
		if (Object.values(lang.morphemes).some((l) => l.includes(m))) continue;
		list.push(m);
		return m;
	}
	return syllable(lang, d);
}

function word(lang: Language, d: Dice, key = ""): string {
	const ws = lang.words[key] ?? (lang.words[key] = []);
	const extras = key ? 2 : 3;
	for (let tries = 0; tries < 200; tries++) {
		const n = d.range(ws.length + extras);
		if (ws[n]) return ws[n];
		const nsylls = d.range(lang.minsyll, lang.maxsyll + 1);
		const keys: string[] = [];
		keys[d.range(nsylls)] = key;
		let w = "";
		for (let i = 0; i < nsylls; i++) w += morpheme(lang, d, keys[i]);
		if (Object.values(lang.words).some((l) => l.includes(w))) continue;
		ws.push(w);
		return w;
	}
	return morpheme(lang, d, key);
}

/**
 * A new name in the language, around a meaning (`key`: "city", "river", "person"…), so names for the same kind of
 * thing share a part. The language remembers what it has made, so names don't repeat.
 */
export function inventName(lang: Language, rand: () => number = Math.random, key = ""): string {
	const d = new Dice(rand);
	lang.genitive ??= morpheme(lang, d, "of");
	lang.definite ??= morpheme(lang, d, "the");
	for (let tries = 0; tries < 200; tries++) {
		let name: string;
		if (d.rand() < 0.5) name = capitalize(word(lang, d, key));
		else {
			const w1 = capitalize(word(lang, d, d.rand() < 0.6 ? key : ""));
			const w2 = capitalize(word(lang, d, d.rand() < 0.6 ? key : ""));
			if (w1 === w2) continue;
			name = d.rand() > 0.5 ? [w1, w2].join(lang.joiner) : [w1, lang.genitive, w2].join(lang.joiner);
		}
		if (d.rand() < 0.1) name = [lang.definite, name].join(lang.joiner);
		if (name.length < lang.minchar || name.length > lang.maxchar) continue;
		if (lang.names.some((n) => n.includes(name) || name.includes(n))) continue;
		lang.names.push(name);
		return name;
	}
	return capitalize(word(lang, d, key));
}
