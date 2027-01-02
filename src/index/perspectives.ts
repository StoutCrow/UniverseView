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

export interface PerspectiveSection {
	/** The group's name as extracted by `groupOfHeading`. */
	by: string;
	/** The raw heading text without leading `#` markers. */
	heading: string;
	/** The markdown body belonging to this perspective section. */
	body: string;
}

const normalizeGroup = (s: string) =>
	link(s)
		.replace(/^the\s+/i, "")
		.trim()
		.toLowerCase();

/**
 * Pure parser that splits a note's markdown body into a `base` narrative and any perspective
 * sections started by headings recognized by `groupOfHeading` (e.g. `## Seen by The Dwarves`,
 * `### Elves perspective`, etc.). Fenced code blocks are ignored.
 */
export function splitPerspectiveSections(markdown: string): { base: string; versions: PerspectiveSection[] } {
	const lines = markdown.split(/\r?\n/);
	const baseLines: string[] = [];
	const versions: PerspectiveSection[] = [];
	let cur: { by: string; heading: string; level: number; lines: string[] } | undefined;
	let fence: string | undefined;

	const flush = () => {
		if (!cur) return;
		versions.push({
			by: cur.by,
			heading: cur.heading,
			body: cur.lines.join("\n").replace(/^\s+|\s+$/g, ""),
		});
		cur = undefined;
	};

	for (const line of lines) {
		const f = /^\s*(`{3,}|~{3,})/.exec(line);
		if (f) {
			if (!fence) fence = f[1][0];
			else if (f[1][0] === fence) fence = undefined;
			if (cur) cur.lines.push(line);
			else baseLines.push(line);
			continue;
		}
		if (!fence) {
			const h = /^(#{1,6})\s+(.+?)\s*#*$/.exec(line);
			if (h) {
				const level = h[1].length;
				const heading = h[2].trim();
				const by = groupOfHeading(heading);
				if (by) {
					flush();
					cur = { by, heading, level, lines: [] };
					continue;
				}
				if (cur && level <= cur.level) {
					flush();
				}
			}
		}
		if (cur) cur.lines.push(line);
		else baseLines.push(line);
	}
	flush();

	return {
		base: baseLines.join("\n").replace(/^\s+|\s+$/g, ""),
		versions,
	};
}

/**
 * Which account each line of a note belongs to, for showing one at a time: a group's name, undefined for
 * the note's own text, null for the properties block (never hidden). `first` is the first account's heading.
 */
export function perspectiveLines(markdown: string): { lines: (string | undefined | null)[]; names: string[]; first: number } {
	const all = markdown.split(/\r?\n/);
	const lines: (string | undefined | null)[] = [];
	const names: string[] = [];
	let first = -1;
	let by: string | undefined;
	let level = 7;
	let fence: string | undefined;
	let props = all[0] === "---";
	all.forEach((line, i) => {
		if (props) {
			lines.push(null);
			if (i && line === "---") props = false;
			return;
		}
		const f = /^\s*(`{3,}|~{3,})/.exec(line);
		if (f) {
			if (!fence) fence = f[1][0];
			else if (f[1][0] === fence) fence = undefined;
		}
		const h = !fence && /^(#{1,6})\s+(.+?)\s*#*$/.exec(line);
		if (h) {
			const group = groupOfHeading(h[2]);
			if (group) {
				[by, level] = [group, h[1].length];
				if (first < 0) first = i;
				if (!names.includes(group)) names.push(group);
			} else if (by && h[1].length <= level) by = undefined;
		}
		lines.push(by);
	});
	return { lines, names, first };
}

/**
 * Return the body for a given viewpoint name (matching perspective headings via `groupOfHeading`),
 * or fall back cleanly to the note's `base` body when no matching perspective exists.
 */
export function perspectiveBodyFor(
	markdown: string,
	viewpointName?: string,
): { body: string; by?: string; fallback: boolean } {
	const { base, versions } = splitPerspectiveSections(markdown);
	const target = viewpointName ? normalizeGroup(viewpointName) : "";
	if (!target) return { body: base, fallback: true };
	const hit = versions.find((v) => normalizeGroup(v.by) === target);
	if (hit) return { body: hit.body, by: hit.by, fallback: false };
	return { body: base, fallback: true };
}
