/**
 * Who lives in a land, in broad strokes: the cultures and faiths on its note, each with how much of the
 * people they are ("[[Lollards]] (some, 1384 – 1430)"). No Obsidian here, so it's testable.
 */
import { formatDetails, parseDetails } from "./ties";
import { splitSpan } from "./text";

export const SHARES = ["all", "most", "half", "some", "few"] as const;
export type Share = (typeof SHARES)[number];
export const SHARE_LABEL: Record<Share, string> = { all: "Everyone", most: "Most", half: "About half", some: "Some", few: "A few" };
const WEIGHT: Record<Share, number> = { all: 1, most: 0.7, half: 0.5, some: 0.25, few: 0.1 };

export const shareWord = (role: string | undefined): Share => SHARES.find((s) => s === role?.trim().toLowerCase()) ?? "all";

export interface Held {
	key: string;
	from?: { start: number };
	to?: { end: number };
	role?: string;
}

/**
 * The groups a land holds on a day with each one's part of the people (adding to 1), biggest first.
 * `key: ""` is the part no group is named for. With no day, whatever has not ended.
 */
export function sharesAt(held: Held[], day: number | undefined): { key: string; weight: number }[] {
	const now = held.filter((h) => (day === undefined ? !h.to : (!h.from || h.from.start <= day) && (!h.to || h.to.end >= day)));
	if (!now.length) return [];
	const parts = new Map<string, number>();
	const rest: string[] = [];
	for (const h of now) {
		const word = shareWord(h.role);
		if (word === "all") rest.push(h.key);
		else parts.set(h.key, (parts.get(h.key) ?? 0) + WEIGHT[word]);
	}
	const named = [...parts.values()].reduce((a, b) => a + b, 0);
	// A group with no word holds what the others leave (and never vanishes altogether).
	const left = rest.length ? Math.max(0.1, 1 - named) : Math.max(0, 1 - named);
	if (rest.length) for (const k of rest) parts.set(k, (parts.get(k) ?? 0) + left / rest.length);
	else if (left > 0.001) parts.set("", left);
	const total = [...parts.values()].reduce((a, b) => a + b, 0);
	return [...parts].map(([key, w]) => ({ key, weight: w / total })).sort((a, b) => (a.key === "" ? 1 : b.key === "" ? -1 : b.weight - a.weight));
}

export interface PaintBelief {
	/** The group painted; undefined clears the land from that day. */
	name?: string;
	share: Share;
	/** The day painted at; undefined means no date. */
	day?: number;
	/** The date as it is written. */
	on?: string;
	parse: (text: string) => { start: number; end: number } | undefined;
	/** A universal day as a date. */
	write: (day: number) => string;
}

interface Row {
	raw: unknown;
	name: string;
	from: string;
	to: string;
}

const linkName = (v: string) => v.replace(/^\s*!?\[\[|\]\]\s*$/g, "").split("|")[0].split("#")[0].split("/").pop()!.replace(/\.md$/, "").trim();

function readRow(raw: unknown): Row {
	if (typeof raw === "string") {
		const m = /^\s*(\[\[[^\]]+\]\]|[^()]+?)\s*(?:\((.*)\))?\s*$/.exec(raw);
		const [from, to] = splitSpan((m?.[2] ? parseDetails(m[2]).span : "") ?? "");
		return { raw, name: linkName(m?.[1] ?? raw), from, to };
	}
	const o = (raw ?? {}) as Record<string, unknown>;
	const link = /\[\[([^\]]+)\]\]/.exec(JSON.stringify(o))?.[1] ?? "";
	const text = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v) : "");
	return { raw, name: linkName(link || text(o.name)), from: text(o.from ?? o.start), to: text(o.to ?? o.end) };
}

/** The same row, ending on another date. */
function endedAt(row: Row, to: string): unknown {
	if (typeof row.raw !== "string") return { ...(row.raw as object), to };
	const m = /^\s*(\[\[[^\]]+\]\]|[^()]+?)\s*(?:\((.*)\))?\s*$/.exec(row.raw);
	const details = parseDetails(m?.[2] ?? "");
	const inside = formatDetails({ ...details, span: `${row.from} – ${to}`.trim() });
	return `${m?.[1] ?? row.raw}${inside}`;
}

/**
 * The land's list after painting one group onto it. Painting at a date ends what it replaces the day before,
 * and keeps what is already written for later dates. Returns "dated" when an undated stroke would overwrite
 * a history, else the new list (empty: remove the property).
 */
export function paintBelief(existing: unknown, p: PaintBelief): unknown[] | "dated" {
	const rows = (Array.isArray(existing) ? existing : existing === undefined || existing === null || existing === "" ? [] : [existing]).map(readRow);
	const same = (r: Row) => !!p.name && r.name.toLowerCase() === p.name.toLowerCase();
	const replaced = (r: Row) => p.share === "all" || !p.name || same(r);
	const added = (span: string) => {
		const words = p.share === "all" ? [] : [p.share];
		const inside = [...words, ...(span ? [span] : [])].join(", ");
		return `[[${p.name}]]${inside ? ` (${inside})` : ""}`;
	};
	if (p.day === undefined || !p.on) {
		if (rows.some((r) => r.from || r.to)) return "dated";
		return [...rows.filter((r) => !replaced(r)).map((r) => r.raw), ...(p.name ? [added("")] : [])];
	}
	const day = p.day;
	const out: unknown[] = [];
	let next: number | undefined;
	for (const r of rows) {
		const from = r.from ? p.parse(r.from)?.start : undefined;
		const to = r.to ? p.parse(r.to)?.end : undefined;
		if (from !== undefined && from > day) {
			out.push(r.raw);
			if (replaced(r)) next = Math.min(next ?? from, from);
		} else if ((to !== undefined && to < day) || !replaced(r)) out.push(r.raw);
		// Begun this very day: simply replaced.
		else if (from === undefined || from < day) out.push(endedAt(r, p.write(day - 1)));
	}
	if (p.name) out.push(added(`${p.on} – ${next === undefined ? "" : p.write(next - 1)}`.trim()));
	return out;
}
