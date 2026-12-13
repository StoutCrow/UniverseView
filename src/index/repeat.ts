/**
 * Events that come round again: `repeat: yearly`, `every 4 years`, `every other week`, `full moon`,
 * `every Monday and Thursday`, `second Tuesday of every month`, `last Friday of November`, `monthly, 6 times`,
 * with `lasts: 3 days` for a festival that runs several days each time, and single dates skipped or added.
 * Pure, so it can be tested.
 */
import { type Calendar, moonPhase } from "../dates/calendars";
import type { MoonDef } from "../types";

export type RepeatUnit = "day" | "week" | "month" | "year" | "moon";

export interface Repeat {
	unit: RepeatUnit;
	/** Every how many units: 1 for yearly, 4 for "every 4 years". */
	every: number;
	/** For `moon`: the phase it falls on. */
	phase?: "new" | "full";
	/** For `moon`: which moon, when the calendar has several (unset: the first). */
	moon?: string;
	/** Weekdays it falls on, as written ("monday", "thu"): several a week, or the one an `nth` counts. */
	on?: string[];
	/** For `month` or `year`: which of those weekdays in the month, 1 to 5, or -1 for the last. */
	nth?: number;
	/** For `year` with `nth`: the month, as written ("november"); unset: the first time's month. */
	inMonth?: string;
	/** Stops after this many times, the first included. */
	times?: number;
	/** Days it doesn't happen that year (`skip:`), as day numbers. */
	skip?: number[];
	/** Extra days it happens on (`also:`), such as a time moved to another day. */
	also?: number[];
}

const WORDS: Record<string, number> = { other: 2, second: 2, two: 2, three: 3, third: 3, four: 4, fourth: 4, five: 5, fifth: 5, six: 6, sixth: 6, seven: 7, seventh: 7, eight: 8, ten: 10, twelve: 12, hundred: 100 };
const UNITS: [RegExp, RepeatUnit][] = [[/^days?$/, "day"], [/^weeks?$/, "week"], [/^months?$/, "month"], [/^years?$/, "year"], [/^(moons?|lunations?|lunar months?)$/, "moon"]];

const ORDINALS: Record<string, number> = { first: 1, "1st": 1, second: 2, "2nd": 2, third: 3, "3rd": 3, fourth: 4, "4th": 4, fifth: 5, "5th": 5, last: -1, final: -1 };
const ENGLISH_DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const flat = (s: string) => s.toLowerCase().replace(/[_-]/g, " ").replace(/\s+/g, " ").trim();

/** Which of `names` a word means: the whole name, a short form of three letters or more, or its plural. */
function dayIndex(word: string, names: string[]): number {
	const find = (w: string) => {
		const i = names.indexOf(w);
		return i < 0 && w.length >= 3 ? names.findIndex((n) => n.startsWith(w)) : i;
	};
	const i = find(word);
	return i < 0 && word.endsWith("s") ? find(word.slice(0, -1)) : i;
}

/** "monday, wednesday and fridays" → ["monday", "wednesday", "friday"]; undefined unless every part is a weekday. */
function dayList(text: string, names: string[]): string[] | undefined {
	const parts = text.split(/\s*(?:,|\band\b|&|\+|\/)\s*/).map((p) => p.trim()).filter(Boolean);
	const found = parts.map((p) => names[dayIndex(p, names)]);
	return found.length && found.every(Boolean) ? found : undefined;
}

/** Reads `repeat:` as written; undefined when it doesn't say how often. */
export function parseRepeat(value: unknown, weekdays: string[] = ENGLISH_DAYS): Repeat | undefined {
	if (value === true) return { unit: "year", every: 1 };
	if (typeof value !== "string") return undefined;
	let t = value.toLowerCase().replace(/[_-]/g, " ").replace(/\s+/g, " ").trim();
	if (!t || /^(no|none|never|false|once)$/.test(t)) return undefined;
	// "…, 6 times" or "… for 6 times": stops after that many.
	let times: number | undefined;
	const count = /^(.+?)[,;]? (?:for )?(\d+|[a-z]+) times$/.exec(t);
	if (count) {
		const n = /^\d+$/.test(count[2]) ? Number(count[2]) : WORDS[count[2]];
		if (n && n > 0) {
			times = n;
			t = count[1].trim();
		}
	}
	const r = parseHow(t, weekdays.map(flat));
	return r && times ? { ...r, times } : r;
}

function parseHow(t: string, names: string[]): Repeat | undefined {
	// "second Tuesday of every month", "the last friday of each month", "first monday of every 3 months",
	// "monthly on the second tuesday", "fourth thursday of november", "first sunday of every year".
	const nthRe = new RegExp(`^(?:(?:monthly|every month|each month) on )?(?:the )?(first|1st|second|2nd|third|3rd|fourth|4th|fifth|5th|last|final) (.+?)(?: of (?:every|each|the) (?:(\\d+|[a-z]+) )?(months?|years?)| of ([a-z ]+?)(?: (?:every|each) year)?| (?:every|each) (months?|years?))?$`);
	const nth = nthRe.exec(t);
	const nthDay = nth ? dayList(nth[2], names) : undefined;
	if (nth && nthDay) {
		const n = ORDINALS[nth[1]];
		const on = nthDay;
		const everyN = nth[3] ? (/^\d+$/.test(nth[3]) ? Number(nth[3]) : WORDS[nth[3]]) : 1;
		if (nth[5] && !/^(every|each|the)\b/.test(nth[5])) return { unit: "year", every: 1, nth: n, on, inMonth: nth[5].trim() };
		const unit: RepeatUnit = /^year/.test(nth[4] ?? nth[6] ?? "month") ? "year" : "month";
		if (everyN && everyN > 0) return { unit, every: everyN, nth: n, on };
	}
	// "every monday and thursday", "mondays and thursdays", "every other tuesday", "every 3 weeks on friday",
	// "weekly on monday, wednesday", "on tuesdays".
	const set = /^(?:every |each |on )?(weekday|weekend)s?$/.exec(t);
	const named = set && dayList(ENGLISH_DAYS.slice(...(set[1] === "weekday" ? [0, 5] : [5, 7])).join(","), names);
	if (named) return { unit: "week", every: 1, on: named };
	const weekly = /^((?:every|each) (?:(?:(\d+|[a-z]+) )?weeks? on |(other|second|2nd|third|3rd|fourth|4th) )?|(?:weekly|biweekly|fortnightly) on |on )?(?:the )?(.+)$/.exec(t);
	if (weekly) {
		const on = dayList(weekly[4], names);
		if (on) {
			const word = weekly[2] ?? weekly[3];
			let every = word ? (/^\d+$/.test(word) ? Number(word) : (WORDS[word] ?? ORDINALS[word])) : 1;
			if (/^(biweekly|fortnightly)/.test(t)) every = 2;
			if (every && every > 0) return { unit: "week", every, on };
		}
	}
	return parseSimple(t);
}

function parseSimple(t: string): Repeat | undefined {
	// Phases of the moon: "full moon", "every new moon", "every full moon of the Red Moon", "full moon (Red Moon)".
	const moon = /^(?:every |each )?(full|new) moon(?:s)?(?: of (?:the )?(.+?)| \((.+?)\))?$/.exec(t);
	if (moon) return { unit: "moon", every: 1, phase: moon[1] as "full" | "new", ...(moon[2] || moon[3] ? { moon: (moon[2] || moon[3]).trim() } : {}) };
	if (/^(yearly|annual|annually|every year|each year|once a year|every birthday|every anniversary)$/.test(t)) return { unit: "year", every: 1 };
	if (/^(biennial|biennially)$/.test(t)) return { unit: "year", every: 2 };
	if (/^(monthly|every month|each month|once a month)$/.test(t)) return { unit: "month", every: 1 };
	if (/^(weekly|every week|each week|once a week)$/.test(t)) return { unit: "week", every: 1 };
	if (/^(fortnightly|biweekly)$/.test(t)) return { unit: "week", every: 2 };
	if (/^(daily|every day|each day)$/.test(t)) return { unit: "day", every: 1 };
	// "every 4 years", "every other month", "every 3rd year", "every seven years".
	const every = /^(?:every|each|once every) (\d+|[a-z]+)(?:st|nd|rd|th)? ([a-z ]+)$/.exec(t);
	if (every) {
		const n = /^\d+$/.test(every[1]) ? Number(every[1]) : WORDS[every[1]];
		const unit = UNITS.find(([re]) => re.test(every[2]))?.[1];
		if (n && n > 0 && unit) return { unit, every: n };
	}
	// Older notes: any word that names a unit.
	if (/year|annual/.test(t)) return { unit: "year", every: 1 };
	if (/month/.test(t)) return { unit: "month", every: 1 };
	if (/week/.test(t)) return { unit: "week", every: 1 };
	return undefined;
}

const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
const listText = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`);
const ORDINAL_TEXT: Record<number, string> = { 1: "first", 2: "second", 3: "third", 4: "fourth", 5: "fifth", [-1]: "last" };

/** How often, in words: "Every year", "Every 4 years", "Every Monday and Thursday", "The second Tuesday of every month". */
export function repeatText(r: Repeat): string {
	const every = (unit: string) => (r.every === 1 ? `every ${unit}` : r.every === 2 ? `every other ${unit}` : `every ${r.every} ${unit}s`);
	let text: string;
	if (r.unit === "moon") text = `Every ${r.phase ?? "full"} moon${r.moon ? ` of ${r.moon}` : ""}${r.every > 1 ? ` (every ${r.every})` : ""}`;
	else if (r.nth && r.on?.length) {
		const days = listText(r.on.map(cap));
		text = r.unit === "year" && r.inMonth ? `The ${ORDINAL_TEXT[r.nth]} ${days} of ${cap(r.inMonth)}${r.every > 1 ? `, ${every("year")}` : ""}` : `The ${ORDINAL_TEXT[r.nth]} ${days} of ${every(r.unit)}`;
	} else if (r.unit === "week" && r.on?.length) text = r.every === 1 ? `Every ${listText(r.on.map(cap))}` : `${cap(every("week"))} on ${listText(r.on.map(cap))}`;
	else text = cap(every(r.unit));
	return r.times ? `${text}, ${r.times} time${r.times === 1 ? "" : "s"}` : text;
}

/** The calendar's weekday numbers for names as written ("mon", "thursday"); names it doesn't know are left out. */
export function weekdayIndexes(on: string[] | undefined, cal: Calendar): number[] {
	if (!on?.length || !cal.weekdays.length) return [];
	const names = cal.weekdays.map(flat);
	const out = new Set(on.map((word) => dayIndex(flat(word), names)).filter((i) => i >= 0));
	return [...out].sort((x, y) => x - y);
}

/** The month a name stands for in a calendar (1-based), or undefined. */
function monthIndex(name: string | undefined, cal: Calendar): number | undefined {
	if (!name) return undefined;
	const w = name.toLowerCase().trim();
	const names = cal.monthNames.map((m) => m.toLowerCase());
	let i = names.indexOf(w);
	if (i < 0 && w.length >= 3) i = names.findIndex((n) => n.startsWith(w));
	return i >= 0 ? i + 1 : undefined;
}

/** The day of the nth (or last, -1) of some weekdays in a month, or undefined when there's no such day. */
function nthWeekday(cal: Calendar, y: number, m: number, days: number[], nth: number): number | undefined {
	const start = cal.toDays(y, m, 1);
	const len = cal.monthDays(y, m);
	const hits: number[] = [];
	for (let d = 0; d < len; d++) if (days.includes(cal.weekdayOf(start + d))) hits.push(start + d);
	return nth < 0 ? hits[hits.length + nth] : hits[nth - 1];
}

/**
 * `lasts: 3 days`, `lasts: 2 weeks` or a bare number of days, as days (1 or more). With `unitNeeded` (for
 * `duration:`, which may be in minutes or hours) only a value that says days or weeks counts.
 */
export function parseLasts(value: unknown, unitNeeded = false): number | undefined {
	if (typeof value === "number") return value >= 1 && !unitNeeded ? Math.round(value) : undefined;
	if (typeof value !== "string") return undefined;
	const m = /^\s*(\d+(?:\.\d+)?)\s*(days?|d|weeks?|w|nights?)?\s*$/i.exec(value);
	if (!m || (unitNeeded && !m[2])) return undefined;
	const n = Number(m[1]) * (/^w/i.test(m[2] ?? "") ? 7 : 1);
	return n >= 1 ? Math.round(n) : undefined;
}

/** The moon a repeat follows: the one it names, else the first. */
export function moonFor(r: Repeat, moons: MoonDef[]): MoonDef | undefined {
	const want = r.moon?.toLowerCase().replace(/^the /, "");
	return (want && moons.find((m) => m.name.toLowerCase().replace(/^the /, "") === want)) || moons[0];
}

/**
 * The days an event that repeats comes round on (the first time included), from `first` until `until`,
 * whose run of `lasts` days touches `a` to `b`. Capped so a daily event over centuries stays cheap.
 */
export function occurrences(first: number, r: Repeat, cal: Calendar, a: number, b: number, until = Infinity, lasts = 1): number[] {
	// After a set number of times: end on the last of them.
	if (r.times && r.times > 0) {
		const plain = { ...r, times: undefined, skip: undefined, also: undefined };
		let span = 400;
		let run = regular(first, plain, cal, first, first + span, until, 1, r.times);
		while (run.length < r.times && span < 1e6 && first + span < until) {
			span *= 4;
			run = regular(first, plain, cal, first, first + span, until, 1, r.times);
		}
		if (run.length >= r.times) until = Math.min(until, run[r.times - 1]);
	}
	const skip = new Set(r.skip ?? []);
	const out = regular(first, r, cal, a, b, until, lasts).filter((day) => !skip.has(day));
	for (const day of r.also ?? []) if (!skip.has(day) && day + lasts - 1 >= a && day <= b && !out.includes(day)) out.push(day);
	return r.also?.length ? out.sort((x, y) => x - y) : out;
}

function regular(first: number, r: Repeat, cal: Calendar, a: number, b: number, until: number, lasts: number, cap = 500): number[] {
	const out: number[] = [];
	const from = Math.max(first, a - lasts + 1);
	const to = Math.min(b, until);
	if (to < from) return out;
	const push = (day: number) => {
		if (day >= first && day <= until && day + lasts - 1 >= a && day <= b && out.length < cap) out.push(day);
	};
	const every = Math.max(1, Math.round(r.every));
	const on = weekdayIndexes(r.on, cal);
	if (r.unit === "week" && on.length) {
		// Several days a week (or one named day): weeks counted from the week of the first time.
		const w = cal.weekdays.length;
		const wd0 = cal.weekdayOf(first);
		const weekStart = first - Math.max(0, wd0);
		for (let day = from; day <= to; day++) {
			if (!on.includes(cal.weekdayOf(day))) continue;
			if (Math.floor((day - weekStart) / w) % every === 0) push(day);
		}
		return out;
	}
	if ((r.unit === "month" || r.unit === "year") && r.nth && on.length) {
		// "Second Tuesday of every month", "last Friday of November".
		const f = cal.fromDays(first);
		const s0 = cal.fromDays(from);
		const e0 = cal.fromDays(to);
		if (r.unit === "month") {
			const per = cal.monthCount(f.y);
			const ord = (y: number, m: number) => y * per + (m - 1);
			const base = ord(f.y, f.m);
			for (let o = Math.max(base, ord(s0.y, s0.m) - 1); o <= ord(e0.y, e0.m); o++) {
				if ((o - base) % every !== 0) continue;
				const day = nthWeekday(cal, Math.floor(o / per), (o % per) + 1, on, r.nth);
				if (day !== undefined) push(day);
			}
		} else {
			const month = monthIndex(r.inMonth, cal) ?? f.m;
			for (let y = Math.max(f.y, s0.y - 1); y <= e0.y; y++) {
				if ((y - f.y) % every !== 0 || month > cal.monthCount(y)) continue;
				const day = nthWeekday(cal, y, month, on, r.nth);
				if (day !== undefined) push(day);
			}
		}
		return out;
	}
	if (r.unit === "day" || (r.unit === "week" && !cal.weekdays.length)) {
		const step = every * (r.unit === "week" ? 7 : 1);
		const k0 = Math.ceil((from - first) / step);
		for (let day = first + k0 * step; day <= to; day += step) push(day);
	} else if (r.unit === "week") {
		// Same weekday each time; festival days outside the weeks are skipped, so count weeks by rounding.
		const w = cal.weekdays.length;
		const wd = cal.weekdayOf(first);
		for (let day = from; day <= to; day++) {
			if (cal.weekdayOf(day) !== wd) continue;
			if (Math.round((day - first) / w) % every === 0) push(day);
		}
	} else if (r.unit === "month") {
		const f = cal.fromDays(first);
		const per = cal.monthCount(f.y);
		const ord = (y: number, m: number) => y * per + (m - 1);
		const s = cal.fromDays(from);
		const e = cal.fromDays(to);
		const base = ord(f.y, f.m);
		for (let o = ord(s.y, s.m); o <= ord(e.y, e.m); o++) {
			if ((o - base) % every !== 0 || o < base) continue;
			const y = Math.floor(o / per);
			const m = (o % per) + 1;
			push(cal.toDays(y, m, Math.min(f.d, cal.monthDays(y, m))));
		}
	} else if (r.unit === "year") {
		const f = cal.fromDays(first);
		const y0 = cal.fromDays(from).y;
		const y1 = cal.fromDays(to).y;
		for (let y = y0; y <= y1; y++) {
			const k = y - f.y;
			if (k < 0 || k % every !== 0 || f.m > cal.monthCount(y)) continue;
			// The 29th of a short month falls on its last day.
			push(cal.toDays(y, f.m, Math.min(f.d, cal.monthDays(y, f.m))));
		}
	} else if (r.unit === "moon") {
		const moon = moonFor(r, cal.moons);
		return moon ? moonOccurrences(first, r, moon, a, b, until, lasts, cap) : out;
	}
	return out;
}

/** The days a moon reaches a phase, for repeats that follow the moon (kept apart: it needs the calendar's moons). */
export function moonOccurrences(first: number, r: Repeat, moon: MoonDef, a: number, b: number, until = Infinity, lasts = 1, cap = 500): number[] {
	const out: number[] = [];
	if (!(moon.cycle > 0)) return out;
	const target = r.phase === "new" ? 0 : 0.5;
	const every = Math.max(1, Math.round(r.every));
	const from = Math.max(first, a - lasts + 1);
	const to = Math.min(b, until);
	// The day each exact phase falls in, stepping a cycle at a time (from a day early, so none is missed).
	const p0 = moonPhase(from - 1, moon);
	let exact = from - 1 + ((((target - p0) % 1) + 1) % 1) * moon.cycle;
	// Which of its phases counts as the first: the one on or after the event's own day.
	const firstExact = first + ((((target - moonPhase(first, moon)) % 1) + 1) % 1) * moon.cycle;
	for (let n = 0; exact < to + 1 && n < cap * 4; n++, exact += moon.cycle) {
		const day = Math.floor(exact);
		const k = Math.round((exact - firstExact) / moon.cycle);
		if (k < 0 || k % every !== 0) continue;
		if (day >= first && day <= until && day + lasts - 1 >= a && day <= b && out.length < cap) out.push(day);
	}
	return out;
}
