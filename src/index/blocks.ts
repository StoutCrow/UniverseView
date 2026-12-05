/**
 * Pure readers for the story blocks written inside notes (`uv-when`, `uv-know`, `uv-doc`, `uv-quote`, `uv-dated`) and the
 * tab presets that `uv-tabs` starts from. Each block is a few `key: value` lines, a blank line, then ordinary Markdown.
 */
const KEYS = ["from", "to", "by", "date", "kind", "canon", "source", "for", "calendar"];

export interface BlockText {
	fields: Record<string, string>;
	body: string;
}

export function parseFields(source: string): BlockText {
	const fields: Record<string, string> = {};
	const lines = source.split(/\r?\n/);
	let i = 0;
	for (; i < lines.length; i++) {
		const m = /^([a-z]+):\s*(.*)$/i.exec(lines[i]);
		if (!m || !KEYS.includes(m[1].toLowerCase())) break;
		fields[m[1].toLowerCase()] = m[2].trim();
	}
	return { fields, body: lines.slice(i).join("\n").replace(/^\s+|\s+$/g, "") };
}

/** `[[Dwarves]], Elves` becomes `["dwarves", "elves"]`. */
export function nameList(value: string | undefined): string[] {
	return (value ?? "")
		.split(/[,;]/)
		.map((s) => s.replace(/\[\[|\]\]/g, "").replace(/\|.*$/, "").trim().toLowerCase())
		.filter(Boolean);
}

/** Is a day inside `from`..`to`? With no day chosen (or no limit) everything shows. */
export function inWindow(day: number | undefined, from?: number, to?: number): boolean {
	if (day === undefined) return true;
	return (from === undefined || day >= from) && (to === undefined || day <= to);
}

/** Does a reader (a group name) belong to the list? An empty reader sees everything. */
export function knows(readAs: string | undefined, known: string[]): boolean {
	const r = (readAs ?? "").replace(/\[\[|\]\]/g, "").trim().toLowerCase();
	return !r || !known.length || known.includes(r);
}

export interface DatedLine {
	date?: string;
	text: string;
}

/** Lines like `1450: the gates fall`; a line whose start is not a date (decided by `isDate`) is plain text, always shown. */
export function parseDated(source: string, isDate: (s: string) => boolean): DatedLine[] {
	const out: DatedLine[] = [];
	for (const raw of source.split(/\r?\n/)) {
		const line = raw.replace(/^\s*[-*]\s+/, "").trim();
		if (!line) continue;
		const m = /^(.{1,40}?):\s+(.+)$/.exec(line);
		if (m && isDate(m[1])) out.push({ date: m[1], text: m[2] });
		else out.push({ text: line });
	}
	return out;
}

export interface TabPreset {
	id: string;
	label: string;
	/** `[title, text, canon?]` for each tab; `{names}` in a title is replaced by the note's own groups when it has any. */
	tabs: [string, string, string?][];
}

export const TAB_PRESETS: TabPreset[] = [
	{ id: "perspectives", label: "Perspectives: each side tells it", tabs: [["Neutral", "What the records say."]] },
	{ id: "whatif", label: "What if: other versions", tabs: [["As it happened", "The version in the main story."], ["What if", "How it could have gone.", "draft"]] },
	{ id: "sources", label: "Sources: what each source says", tabs: [["Chronicle", "What the official record says."], ["Folk tale", "How people tell it.", "rumour"], ["Lost account", "A version nobody can check.", "questionable"]] },
	{ id: "sides", label: "Sides of a conflict", tabs: [["Neutral", "What happened."], ["Side A", "How side A saw it."], ["Side B", "How side B saw it."]] },
	{ id: "thennow", label: "Then and now", tabs: [["Then", "How it was."], ["Now", "How it is."]] },
];

/** Custom presets: one per line, `Name = Tab one | Tab two | Tab three` (a tab may end with `: rumour`). */
export function parseCustomPresets(text: string | undefined): TabPreset[] {
	const out: TabPreset[] = [];
	for (const line of (text ?? "").split(/\r?\n/)) {
		const m = /^\s*(.+?)\s*=\s*(.+)$/.exec(line);
		if (!m) continue;
		const tabs = m[2].split("|").map((s) => s.trim()).filter(Boolean).map((t): [string, string, string?] => {
			const [name, canon] = t.split(":").map((x) => x.trim());
			return [name, "", canon || undefined];
		});
		if (tabs.length) out.push({ id: `custom-${out.length}`, label: m[1], tabs });
	}
	return out;
}

/** The text of a `uv-tabs` block for a preset; `names` (a note's groups) become extra tabs on the perspectives preset. */
export function tabsFromPreset(p: TabPreset, names: string[] = []): string {
	const tabs = [...p.tabs];
	if (p.id === "perspectives") tabs.push(...(names.length ? names : ["Side A", "Side B"]).map((n): [string, string] => [n, `How ${n} tell it.`]));
	const lines = tabs.flatMap(([title, text, canon]) => [`=== ${title}${canon ? ` | ${canon}` : ""}`, text]);
	return ["```uv-tabs", ...lines, "```", ""].join("\n");
}

export interface BlockTemplate {
	label: string;
	text: string;
}

export const OTHER_BLOCKS: BlockTemplate[] = [
	{ label: "Show only between two dates (follows the story clock)", text: "```uv-when\nfrom: \nto: \nWhat is visible only in this time.\n```\n" },
	{ label: "Known only to some groups (follows Read notes as…)", text: "```uv-know\nfor: \nA secret these groups know.\n```\n" },
	{ label: "In-story document: letter, decree, chronicle", text: "```uv-doc\nkind: letter\nby: \ndate: \ncanon: \n\nThe text of the document.\n```\n" },
	{ label: "Quote with who said it", text: "```uv-quote\nby: \ndate: \n\nThe words.\n```\n" },
	{ label: "Dated lines the story clock can reveal", text: "```uv-dated\n1000: Something happens.\n1010: Something follows.\n```\n" },
];
