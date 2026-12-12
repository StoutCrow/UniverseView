/**
 * Ages: named stretches of history beyond the calendar's own count of years ("the Golden Age",
 * "the Age of Sail"), each for the whole world or for one society. They are event notes with
 * `kind: age` (or era, golden age, dark age, period…). Pure, so it can be tested.
 */

/** Kinds of event note drawn as a band behind the timeline. */
export const ERA_KINDS = new Set(["era", "age", "epoch", "period", "reign", "dynasty", "war", "golden age", "dark age", "administration", "presidency", "regime", "decade", "century"]);

/** Of those, the kinds that name an age of history rather than a war or a reign. */
const AGE_KINDS = new Set(["era", "age", "epoch", "period", "golden age", "dark age", "silver age", "heroic age", "dynasty", "regime"]);

/** "silver age", "heroic era", "age of sail": any kind that names an age or era. */
const AGE_WORDS = /(^|\s)(age|era|epoch)$|^(age|era) of /;

/** Whether a kind (category) makes an event note an age. */
export function isAgeKind(kind: string | undefined): boolean {
	if (!kind) return false;
	const k = kind.toLowerCase().trim();
	return AGE_KINDS.has(k) || AGE_WORDS.test(k);
}

/** Whether a kind is drawn as a band on the timeline: any age, war, reign and the like. */
export function isBandKind(kind: string | undefined): boolean {
	return !!kind && (ERA_KINDS.has(kind.toLowerCase().trim()) || isAgeKind(kind));
}

/** An age as written: its own start, its end when it has one, and the societies it belongs to (none: the whole world). */
export interface AgeInput {
	key: string;
	name: string;
	start: number;
	/** Last day; undefined when only a start is written. */
	end?: number;
	/** Written as still going (`end: present`). */
	open?: boolean;
	/** Keys of the societies it is an age of. */
	societies: string[];
	/** The folder of the world it belongs to ("" for the whole vault): one world's ages never end another's. */
	world?: string;
	theme?: string;
	color?: string;
}

/** An age with the days it covers worked out. */
export interface Age extends AgeInput {
	/** Last day it covers: Infinity when it runs on. */
	last: number;
	/** No end was written: it runs until the next age of the same society (or the world's) begins. */
	untilNext: boolean;
}

const scope = (a: AgeInput) => `${a.world ?? ""}>${[...a.societies].sort().join("|")}`;

/**
 * Each age's last day. One with only a start runs until the next age of the same society begins (as a
 * calendar's eras do), or on for ever when none follows.
 */
export function ageSpans(list: AgeInput[]): Age[] {
	const sorted = [...list].sort((x, y) => x.start - y.start);
	return sorted.map((a) => {
		if (a.end !== undefined && !a.open) return { ...a, last: Math.max(a.start, a.end), untilNext: false };
		if (a.open) return { ...a, last: Infinity, untilNext: false };
		const next = sorted.find((o) => o !== a && o.start > a.start && scope(o) === scope(a));
		return { ...a, last: next ? next.start - 1 : Infinity, untilNext: true };
	});
}

/**
 * The ages a day falls in, the widest first (an age inside an age comes after it). With a society: its own ages
 * and the world's; without: every age.
 */
export function agesAt(day: number, ages: Age[], society?: string): Age[] {
	return ages
		.filter((a) => a.start <= day && day <= a.last && (!society || !a.societies.length || a.societies.includes(society)))
		.sort((x, y) => (x.societies.length ? 1 : 0) - (y.societies.length ? 1 : 0) || x.start - y.start || y.last - x.last);
}

/** The ages a society has had (and has), oldest first. */
export function agesOf(society: string, ages: Age[]): Age[] {
	return ages.filter((a) => a.societies.includes(society)).sort((x, y) => x.start - y.start);
}
