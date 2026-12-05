/**
 * Races (or species): a kind of group that says how long its people live and when they come of age.
 * `lifespan:` and `adult-age:` on the race note, in years. Kept apart from realms, houses and cultures:
 * a person belongs to a race by birth, and to the others by where, who and how they live. Pure, so it is testable.
 */
import type { Entity } from "../types";
import { rowOfKind } from "./membership";

export interface Ages {
	/** The age a person counts as grown (default 16). */
	adult: number;
	/** About how long they live, when the race says. */
	lifespan?: number;
	/** The race the ages came from, when there is one. */
	race?: Entity;
}

export const DEFAULT_ADULT_AGE = 16;

const num = (v: unknown): number | undefined => {
	const n = typeof v === "number" ? v : typeof v === "string" ? parseFloat(v) : NaN;
	return Number.isFinite(n) && n > 0 ? n : undefined;
};

/** Whether a group note is a race. */
export function isRace(e: Entity | undefined): boolean {
	return !!e && e.type === "culture" && (rowOfKind(e.category) === "race" || e.tags.some((t) => /(^|[_#/-])(race|species)($|[_/-])/i.test(t)));
}

/** A person's ages: from the first of their groups that is a race and says them, else the plain defaults. */
export function agesOf(person: Entity, get: (key: string) => Entity | undefined): Ages {
	for (const c of person.cultures) {
		const g = get(c.ref.key);
		if (!isRace(g)) continue;
		const adult = num(g!.props["adult-age"] ?? g!.props.adult ?? g!.props.maturity);
		const lifespan = num(g!.props.lifespan ?? g!.props["life-span"]);
		if (adult || lifespan) return { adult: adult ?? DEFAULT_ADULT_AGE, lifespan, race: g };
	}
	return { adult: DEFAULT_ADULT_AGE };
}