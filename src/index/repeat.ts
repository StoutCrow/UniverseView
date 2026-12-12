/**
 * Events that come round again: `repeat: yearly`, `every 4 years`, `every other week`, `full moon`,
 * with `lasts: 3 days` for a festival that runs several days each time. Pure, so it can be tested.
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
}

const WORDS: Record<string, number> = { other: 2, second: 2, two: 2, three: 3, third: 3, four: 4, fourth: 4, five: 5, fifth: 5, six: 6, sixth: 6, seven: 7, seventh: 7, eight: 8, ten: 10, twelve: 12, hundred: 100 };
const UNITS: [RegExp, RepeatUnit][] = [[/^days?$/, "day"], [/^weeks?$/, "week"], [/^months?$/, "month"], [/^years?$/, "year"], [/^(moons?|lunations?|lunar months?)$/, "moon"]];

/** Reads `repeat:` as written; undefined when it doesn't say how often. */
export function parseRepeat(value: unknown): Repeat | undefined {
	if (value === true) return { unit: "year", every: 1 };
	if (typeof value !== "string") return undefined;
	const t = value.toLowerCase().replace(/[_-]/g, " ").replace(/\s+/g, " ").trim();
	if (!t || /^(no|none|never|false|once)$/.test(t)) return undefined;
	// Phases of the moon: "full moon", "every new moon", "every full moon of the Red Moon", "full moon (Red Moon)".
	const moon = /^(?:every |each )?(full|new) moon(?:s)?(?: of (?:the )?(.+?)| \((.+?)\))?$/.exec(t);
	if (moon) return { unit: "moon", every: 1, phase: moon[1] as "full" | "new", ...(moon[2] || moon[3] ? { moon: (moon[2] || moon[3]).trim() } : {}) };
	if (/^(yearly|annual|annually|every year|each year|once a year)$/.test(t)) return { unit: "year", every: 1 };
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

/** How often, in words: "Every year", "Every 4 years", "Every full moon of the Red Moon". */
export function repeatText(r: Repeat): string {
	if (r.unit === "moon") return `Every ${r.phase ?? "full"} moon${r.moon ? ` of ${r.moon}` : ""}${r.every > 1 ? ` (every ${r.every})` : ""}`;
	if (r.every === 1) return `Every ${r.unit}`;
	if (r.every === 2) return `Every other ${r.unit}`;
	return `Every ${r.every} ${r.unit}s`;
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
	const out: number[] = [];
	const from = Math.max(first, a - lasts + 1);
	const to = Math.min(b, until);
	if (to < from) return out;
	const push = (day: number) => {
		if (day >= first && day <= until && day + lasts - 1 >= a && day <= b && out.length < 500) out.push(day);
	};
	const every = Math.max(1, Math.round(r.every));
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
		return moon ? moonOccurrences(first, r, moon, a, b, until, lasts) : out;
	}
	return out;
}

/** The days a moon reaches a phase, for repeats that follow the moon (kept apart: it needs the calendar's moons). */
export function moonOccurrences(first: number, r: Repeat, moon: MoonDef, a: number, b: number, until = Infinity, lasts = 1): number[] {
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
	for (let n = 0; exact < to + 1 && n < 2000; n++, exact += moon.cycle) {
		const day = Math.floor(exact);
		const k = Math.round((exact - firstExact) / moon.cycle);
		if (k < 0 || k % every !== 0) continue;
		if (day >= first && day <= until && day + lasts - 1 >= a && day <= b && out.length < 500) out.push(day);
	}
	return out;
}
