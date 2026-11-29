/**
 * The story's order beside the world's: which chapter each event (or scene) is told in, from `chapter:`
 * (a number, or a link to a chapter note), and the chapters in reading order. Pure, so it can be tested.
 */

export interface Chapter {
	/** Its place in the reading order (Infinity when it has no number: such chapters come last, by name). */
	order: number;
	label: string;
	/** The chapter note, when it has one. */
	key?: string;
}

/** What a chapter link leads to: a chapter note's key, name and the properties that number it. */
export interface ChapterNote {
	key: string;
	name: string;
	props: Record<string, unknown>;
}

const ROMAN: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100 };

function roman(s: string): number | undefined {
	if (!/^[IVXLC]+$/.test(s)) return undefined;
	let n = 0;
	for (let i = 0; i < s.length; i++) {
		const v = ROMAN[s[i]];
		const next = ROMAN[s[i + 1]] ?? 0;
		n += v < next ? -v : v;
	}
	return n;
}

/** The number in a value: 3, "3", "Chapter 3", "3.5", "Part IV". Undefined when it has none. */
export function numberIn(v: unknown): number | undefined {
	if (typeof v === "number" && Number.isFinite(v)) return v;
	if (typeof v !== "string") return undefined;
	const digits = /\d+(?:\.\d+)?/.exec(v);
	if (digits) return Number(digits[0]);
	for (const w of v.split(/[\s.,:;_-]+/)) {
		const r = roman(w);
		if (r) return r;
	}
	return undefined;
}

const linkText = (v: string) => v.trim().replace(/^\[\[|\]\]$/g, "").split("|")[0].split("#")[0].trim();
const isNumber = (v: unknown) => (typeof v === "number" && Number.isFinite(v)) || (typeof v === "string" && /^\s*\d+(\.\d+)?\s*$/.test(v));

/** A chapter note's own number: its `chapter:`, `order:` or `number:` (when a number), else one in its name. */
function noteOrder(n: ChapterNote): number {
	for (const k of ["chapter", "order", "number"]) if (isNumber(n.props[k])) return Number(n.props[k]);
	return numberIn(n.name) ?? Infinity;
}

/**
 * The chapter a `chapter:` value names. A number is that chapter; a link (or a name) is the chapter note it
 * leads to, numbered by its own properties or name; text that leads nowhere is taken at its word ("Prologue").
 */
export function chapterOf(value: unknown, resolve: (name: string) => ChapterNote | undefined): Chapter | undefined {
	const v: unknown = Array.isArray(value) ? (value as unknown[])[0] : value;
	if (isNumber(v)) return { order: Number(v), label: `Chapter ${Number(v)}` };
	if (typeof v !== "string" || !linkText(v)) return undefined;
	const text = linkText(v);
	const note = resolve(text);
	if (note) return { order: noteOrder(note), label: note.name, key: note.key };
	return { order: numberIn(text) ?? Infinity, label: text };
}

/**
 * The chapter a story note itself stands for: a number in its own `chapter:` (or `order:`), a link to the
 * chapter it is part of, or a number in its name ("Chapter 4", "Session 12"). Undefined when nothing places it.
 */
export function ownChapter(note: ChapterNote, resolve: (name: string) => ChapterNote | undefined): Chapter | undefined {
	const raw = note.props.chapter;
	if (isNumber(raw) || isNumber(note.props.order)) return { order: noteOrder(note), label: note.name, key: note.key };
	if (raw !== undefined && raw !== null && raw !== "") return chapterOf(raw, resolve);
	const n = numberIn(note.name);
	return n === undefined ? undefined : { order: n, label: note.name, key: note.key };
}

export interface StoryItem {
	key: string;
	chapter: Chapter;
	/** When it happens in the world. */
	start: number;
}

export interface StoryChapter extends Chapter {
	/** What happens in it, in the world's order, each marked when it goes back before an earlier chapter's events. */
	members: { key: string; start: number; back: boolean }[];
}

const chapterId = (c: Chapter) => c.key ?? c.label.toLowerCase();

/** The chapters in reading order (numbered ones first, then by name), each with what happens in it. */
export function storyChapters(items: StoryItem[]): StoryChapter[] {
	const byId = new Map<string, StoryChapter>();
	for (const it of items) {
		const id = chapterId(it.chapter);
		let c = byId.get(id);
		if (!c) byId.set(id, (c = { ...it.chapter, members: [] }));
		if (!c.members.some((m) => m.key === it.key)) c.members.push({ key: it.key, start: it.start, back: false });
	}
	// Two unnumbered chapters give NaN, which falls through to their names.
	const out = [...byId.values()].sort((a, b) => a.order - b.order || a.label.localeCompare(b.label, undefined, { numeric: true }));
	let latest = -Infinity;
	for (const c of out) {
		c.members.sort((a, b) => a.start - b.start);
		for (const m of c.members) m.back = m.start < latest;
		latest = Math.max(latest, ...c.members.map((m) => m.start));
	}
	return out;
}

interface StoryNote {
	path: string;
	name: string;
	date: { start: number; end: number; approx?: boolean };
	flashback: boolean;
	chapter?: unknown;
	order?: unknown;
}

/** Finds what a chapter link names: a story note (a chapter with a story-date) first, else any note `find` knows. */
export function chapterLookup(scenes: StoryNote[], find: (name: string) => ChapterNote | undefined) {
	return (name: string): ChapterNote | undefined => {
		const base = (name.split("/").pop() ?? name).replace(/\.md$/i, "");
		const s = scenes.find((x) => x.name === base || x.path === name || x.path === `${name}.md`);
		if (s) return { key: s.path, name: s.name, props: { chapter: s.chapter, order: s.order } };
		return find(base);
	};
}

/**
 * Events told in a chapter that has a story-date but happen outside it (before or after, by its precision),
 * unless the chapter is a flashback or either date is approximate. Each issue belongs to the chapter.
 */
export function chapterDateClashes(
	events: { name: string; start?: { start: number; end: number; approx?: boolean }; props: Record<string, unknown> }[],
	scenes: StoryNote[],
	resolve: (name: string) => ChapterNote | undefined,
): { path: string; name: string; message: string }[] {
	const out: { path: string; name: string; message: string }[] = [];
	for (const e of events) {
		if (!e.start || e.start.approx || e.props.chapter === undefined) continue;
		const ch = chapterOf(e.props.chapter, resolve);
		const s = ch?.key ? scenes.find((x) => x.path === ch.key) : undefined;
		if (!s || s.flashback || s.date.approx) continue;
		const when = e.start.end < s.date.start ? "before" : e.start.start > s.date.end ? "after" : "";
		if (when) out.push({ path: s.path, name: s.name, message: `${e.name} is told in this chapter but happens ${when} its story-date; mark the chapter as a flashback (flashback: true) if that's meant` });
	}
	return out;
}

/** A short label for a chapter on a crowded timeline: "Ch 3", else its name. */
export function shortChapter(c: Chapter): string {
	if (Number.isFinite(c.order) && (/^chapter\s/i.test(c.label) || numberIn(c.label) === c.order)) return `Ch ${c.order}`;
	return c.label;
}
