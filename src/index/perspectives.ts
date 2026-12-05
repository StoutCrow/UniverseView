/**
 * How one group sees a note (spec 5.2 perspectives): read from headings ("Seen by The Dwarves") and from
 * `perspectives:` rows (by, name, stance, canon). Pure, so it is testable.
 */
import { asText } from "./text";
import { canonOf } from "./canon";

export interface Perspective {
	/** The group's name as written (a note name, links removed). */
	by: string;
	/** What that group calls the note, when it says. */
	name?: string;
	stance?: string;
	canon?: string;
	/** The heading that holds its account, when there is one. */
	heading?: string;
}

const link = (s: string) => s.replace(/^\s*!?\[\[|\]\]\s*$/g, "").split("|")[0].trim();

/** The group a heading names, if it is a perspective heading. */
export function groupOfHeading(heading: string): string | undefined {
	const h = heading.trim();
	const m = /^(?:as )?seen by\s+(?:the\s+)?(.+)$/i.exec(h) ?? /^(?:the\s+)?(.+?)\s+(?:view|perspective|account)$/i.exec(h);
	return m ? m[1].trim() : undefined;
}

/** Every perspective of a note: its `perspectives:` rows, then headings for groups not already there. */
export function perspectivesOf(props: Record<string, unknown>, headings: string[]): Perspective[] {
	const out: Perspective[] = [];
	const rows = props.perspectives;
	for (const r of Array.isArray(rows) ? rows : rows ? [rows] : []) {
		if (!r || typeof r !== "object") continue;
		const o = r as Record<string, unknown>;
		const by = link(asText(o.by ?? o.group ?? o.who));
		if (!by) continue;
		const name = asText(o.name).trim();
		const stance = asText(o.stance).trim();
		const canon = canonOf(o.canon)?.id;
		out.push({ by, ...(name ? { name } : {}), ...(stance ? { stance } : {}), ...(canon ? { canon } : {}) });
	}
	for (const h of headings) {
		const by = groupOfHeading(h);
		if (!by) continue;
		const have = out.find((p) => p.by.toLowerCase() === by.toLowerCase());
		if (have) have.heading ??= h;
		else out.push({ by, heading: h });
	}
	return out;
}