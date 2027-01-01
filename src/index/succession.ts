/** Lines of succession from the family tree. No Obsidian here, so it's testable. */
import { asText } from "./text";

// ---- Legacy graph API (used by EntityIndex, UI modal, and existing tests) ----

export interface SuccessionGraph {
	children(key: string): string[];
	parents(key: string): string[];
	/** Universal days, when known. */
	born(key: string): number | undefined;
	died(key: string): number | undefined;
	gender(key: string): "m" | "f" | undefined;
}

/**
 * absolute: eldest child first, whatever their sex. male-preference: sons before daughters.
 * agnatic: only sons, and only through sons (Salic law).
 */
export type SuccessionRule = "absolute" | "male-preference" | "agnatic";

export const RULE_NAMES: Record<SuccessionRule, string> = {
	absolute: "Eldest child first",
	"male-preference": "Sons before daughters",
	agnatic: "Sons only, through sons",
};

/** The three rules of the family tree, plus the laws that pick heirs another way. */
export type AnyRule = SuccessionRule | "enatic" | "ultimogeniture" | "seniority" | "elective";

export const ALL_RULE_NAMES: Record<AnyRule, string> = {
	...RULE_NAMES,
	enatic: "Daughters before sons",
	ultimogeniture: "Youngest child first",
	seniority: "Oldest of the house",
	elective: "Elected",
};

/** What a `succession:` line asks for; undefined when it names no rule, so the world's own applies. */
export function writtenRule(value: unknown): AnyRule | undefined {
	const s = asText(value).trim().toLowerCase();
	if (!s) return undefined;
	// Asked first: "female" contains "male", which the old rules match on.
	if (/\b(enatic|matrilineal)\b|female[- ](preference|line|only|first)|daughters (before|first|only)/.test(s)) return "enatic";
	const old = (Object.keys(RULE_NAMES) as SuccessionRule[]).find((r) => s.includes(r.split("-")[0]));
	if (old) return old;
	if (/ultimogeniture|youngest/.test(s)) return "ultimogeniture";
	if (/seniority|tanistry/.test(s)) return "seniority";
	if (/elective|elected|election/.test(s)) return "elective";
	return undefined;
}

/** The line after `holder` under any rule. */
export function heirsBy(
	g: SuccessionGraph,
	idx: SuccessionIndex,
	holder: string,
	at: number,
	rule: AnyRule,
	limit = 25,
	dynastyKey?: string,
): Heir[] {
	if (rule === "absolute" || rule === "male-preference" || rule === "agnatic") return lineOfSuccession(g, holder, at, rule, limit);
	const report = lineOfSuccession(idx, holder, { law: rule, at, maxHeirs: limit, dynastyKey });
	return report.heirs.map((h) => ({ key: h.key, depth: 1 }));
}

export interface Heir {
	key: string;
	/** Generations below the holder's nearest shared ancestor (for indenting). */
	depth: number;
}

/** The first in line after `holder` on `day` (their death, for the next holder of a title), if the family tree knows one. */
export function nextHeir(g: SuccessionGraph, holder: string, day: number, rule: SuccessionRule = "absolute"): string | undefined {
	return lineOfSuccession(g, holder, day, rule, 1)[0]?.key;
}

// ---- UniverseView 6.0 Slice G: Law-based Line of Succession ----

export type SuccessionLaw =
	| "primogeniture"
	| "agnatic"
	| "enatic"
	| "ultimogeniture"
	| "seniority"
	| "elective";

export interface SuccessionEntity {
	key: string;
	name: string;
	type?: string;
	gender?: string;
	start?: { start: number; end?: number };
	end?: { start: number; end?: number };
	parents?: { key: string; name?: string }[];
	cultures?: { ref: { key: string; name?: string }; role?: string }[];
	importance?: number;
	props?: Record<string, unknown>;
}

/** Minimal structural index interface so EntityIndex and plain test fakes both satisfy it. */
export interface SuccessionIndex {
	get(key: string | undefined): SuccessionEntity | undefined;
	all(type?: string): SuccessionEntity[];
	children(key: string, includeAdoptive?: boolean): string[];
	members(cultureKey: string): { key: string; link?: { ref: { key: string }; role?: string } }[];
}

export interface HeirEntry {
	key: string;
	name: string;
	rank: number;
	relation: string;
	reason: string;
	birthDay?: number;
}

export interface SuccessionOptions {
	law?: SuccessionLaw;
	at?: number;
	maxDepth?: number;
	maxHeirs?: number;
	dynastyKey?: string;
}

export interface SuccessionReport {
	holderKey: string;
	holderName: string;
	law: SuccessionLaw;
	heirs: HeirEntry[];
}

/** Parse a free-form succession law string with loose word matching; defaults to "primogeniture". */
export function parseSuccessionLaw(value: unknown): SuccessionLaw {
	if (typeof value !== "string") return "primogeniture";
	const s = value.trim().toLowerCase();
	if (!s) return "primogeniture";
	if (/\b(enatic|female|matrilineal|daughter|daughters|uxoric)\b/.test(s)) return "enatic";
	if (/\b(agnatic|salic|patrilineal|male|son|sons)\b/.test(s)) return "agnatic";
	if (/\b(ultimogeniture|ultimo|youngest|junior)\b/.test(s)) return "ultimogeniture";
	if (/\b(seniority|senior|oldest|elder|tanistry)\b/.test(s)) return "seniority";
	if (/\b(elective|elected|election|vote|council|witan|choose|chosen)\b/.test(s)) return "elective";
	if (/\b(primogeniture|primo|eldest|firstborn|absolute)\b/.test(s)) return "primogeniture";
	return "primogeniture";
}

/**
 * Who inherits after `holder` on day `at`: the holder's descendants in order, then their siblings'
 * lines, then their parent's siblings' lines, and so on up. People who are dead at `at` are skipped
 * but their own heirs keep their place; people not yet born aren't heirs yet.
 */
export function lineOfSuccession(
	g: SuccessionGraph,
	holder: string,
	at: number,
	rule?: SuccessionRule,
	limit?: number,
	generationsUp?: number,
): Heir[];
/**
 * Compute a structured line of succession report using a SuccessionIndex and SuccessionOptions.
 */
export function lineOfSuccession(
	idx: SuccessionIndex,
	holderKey: string,
	opts?: SuccessionOptions,
): SuccessionReport;
export function lineOfSuccession(
	source: SuccessionGraph | SuccessionIndex,
	holder: string,
	atOrOpts?: number | SuccessionOptions,
	rule: SuccessionRule = "absolute",
	limit = 25,
	generationsUp = 6,
): Heir[] | SuccessionReport {
	if (isSuccessionIndex(source) && typeof atOrOpts !== "number") {
		return computeSuccessionReport(source, holder, atOrOpts);
	}
	return computeLegacyLine(source as SuccessionGraph, holder, atOrOpts as number, rule, limit, generationsUp);
}

function isSuccessionIndex(source: SuccessionGraph | SuccessionIndex): source is SuccessionIndex {
	return "get" in source && "all" in source && "members" in source;
}

function computeLegacyLine(
	g: SuccessionGraph,
	holder: string,
	at: number,
	rule: SuccessionRule,
	limit: number,
	generationsUp: number,
): Heir[] {
	const out: Heir[] = [];
	const seen = new Set<string>([holder]);
	const alive = (k: string) => {
		const b = g.born(k);
		const d = g.died(k);
		return (b === undefined || b <= at) && (d === undefined || d > at);
	};
	const born = (k: string) => g.born(k) !== undefined && g.born(k)! <= at;
	const ordered = (parent: string) => {
		let kids = g.children(parent).filter((k) => !seen.has(k) && (g.born(k) === undefined || born(k)));
		if (rule === "agnatic") kids = kids.filter((k) => g.gender(k) === "m");
		const by = (k: string) => g.born(k) ?? Number.MAX_SAFE_INTEGER;
		return kids.sort((a, b) => {
			if (rule === "male-preference") {
				const ma = g.gender(a) === "m" ? 0 : 1;
				const mb = g.gender(b) === "m" ? 0 : 1;
				if (ma !== mb) return ma - mb;
			}
			return by(a) - by(b);
		});
	};
	const visit = (p: string, depth: number) => {
		for (const c of ordered(p)) {
			if (out.length >= limit) return;
			seen.add(c);
			if (alive(c)) out.push({ key: c, depth });
			visit(c, depth + 1);
		}
	};
	visit(holder, 1);
	// Then up the tree: siblings' lines, then uncles' and aunts' lines…
	let cur = holder;
	for (let up = 1; up <= generationsUp && out.length < limit; up++) {
		const parents = g.parents(cur);
		// The line runs through the father when it must (agnatic) or when he's known.
		const parent = parents.find((p) => g.gender(p) === "m") ?? (rule === "agnatic" ? undefined : parents[0]);
		if (!parent) break;
		seen.add(parent);
		visit(parent, up);
		cur = parent;
	}
	return out.slice(0, limit);
}

function isMale(e: SuccessionEntity | undefined): boolean {
	return /^m/i.test(e?.gender ?? "");
}

function isFemale(e: SuccessionEntity | undefined): boolean {
	return /^f/i.test(e?.gender ?? "");
}

function birthOf(e: SuccessionEntity | undefined): number | undefined {
	return e?.start?.start;
}

function isUnborn(e: SuccessionEntity | undefined, at: number | undefined): boolean {
	return at !== undefined && e?.start !== undefined && e.start.start > at;
}

function isDead(e: SuccessionEntity | undefined, at: number | undefined): boolean {
	return at !== undefined && e?.end !== undefined && e.end.start <= at;
}

function isLivingAt(e: SuccessionEntity | undefined, at: number | undefined): boolean {
	return !!e && !isUnborn(e, at) && !isDead(e, at);
}

function compareBirthAsc(a: SuccessionEntity | undefined, b: SuccessionEntity | undefined): number {
	const ba = birthOf(a) ?? Number.MAX_SAFE_INTEGER;
	const bb = birthOf(b) ?? Number.MAX_SAFE_INTEGER;
	if (ba !== bb) return ba - bb;
	return (a?.name ?? a?.key ?? "").localeCompare(b?.name ?? b?.key ?? "");
}

function compareBirthDesc(a: SuccessionEntity | undefined, b: SuccessionEntity | undefined): number {
	const ba = birthOf(a);
	const bb = birthOf(b);
	if (ba === undefined && bb === undefined) return (a?.name ?? a?.key ?? "").localeCompare(b?.name ?? b?.key ?? "");
	if (ba === undefined) return 1;
	if (bb === undefined) return -1;
	if (ba !== bb) return bb - ba;
	return (a?.name ?? a?.key ?? "").localeCompare(b?.name ?? b?.key ?? "");
}

function makeComparator(idx: SuccessionIndex, law: SuccessionLaw): (ka: string, kb: string) => number {
	return (ka, kb) => {
		const a = idx.get(ka);
		const b = idx.get(kb);
		if (law === "ultimogeniture") return compareBirthDesc(a, b);
		if (law === "agnatic") {
			const pa = isMale(a) ? 0 : 1;
			const pb = isMale(b) ? 0 : 1;
			if (pa !== pb) return pa - pb;
		} else if (law === "enatic") {
			const pa = isFemale(a) ? 0 : 1;
			const pb = isFemale(b) ? 0 : 1;
			if (pa !== pb) return pa - pb;
		}
		return compareBirthAsc(a, b);
	};
}

function resolveDynastyKey(idx: SuccessionIndex, holder: SuccessionEntity | undefined, explicit?: string): string | undefined {
	if (explicit) return explicit;
	const cultures = holder?.cultures ?? [];
	for (const c of cultures) {
		const target = idx.get(c.ref.key);
		const kind = asText(target?.props?.category ?? target?.props?.kind).toLowerCase();
		if (/\b(house|dynasty|family|clan)\b/.test(kind)) return c.ref.key;
	}
	return cultures[0]?.ref.key;
}

function collectGroupMembers(
	idx: SuccessionIndex,
	holderKey: string,
	dynastyKey: string | undefined,
	at: number | undefined,
): SuccessionEntity[] {
	const seen = new Set<string>([holderKey]);
	const out: SuccessionEntity[] = [];
	const pushIfEligible = (e: SuccessionEntity | undefined) => {
		if (!e || seen.has(e.key)) return;
		if (e.type !== undefined && e.type !== "person") return;
		if (!isLivingAt(e, at)) return;
		seen.add(e.key);
		out.push(e);
	};
	if (dynastyKey) {
		for (const m of idx.members(dynastyKey)) {
			pushIfEligible(idx.get(m.key));
		}
	}
	if (!dynastyKey || out.length === 0) {
		for (const e of idx.all("person")) {
			pushIfEligible(e);
		}
	}
	return out;
}

function descendantRelation(depth: number): string {
	if (depth === 1) return "child";
	if (depth === 2) return "grandchild";
	if (depth === 3) return "great-grandchild";
	return `${depth - 2}x great-grandchild`;
}

function siblingRelation(depth: number): string {
	if (depth === 0) return "sibling";
	if (depth === 1) return "niece/nephew";
	return "collateral descendant";
}

function lawReason(law: SuccessionLaw, branch: "descendant" | "sibling"): string {
	const base =
		law === "primogeniture"
			? "eldest line"
			: law === "agnatic"
				? "male-line preferred"
				: law === "enatic"
					? "female-line preferred"
					: "youngest line";
	return branch === "sibling" ? `${law}: sibling line (${base})` : `${law}: ${base}`;
}

function makeEntry(rank: number, e: SuccessionEntity, relation: string, reason: string): HeirEntry {
	const birthDay = birthOf(e);
	return {
		key: e.key,
		name: e.name,
		rank,
		relation,
		reason,
		...(birthDay !== undefined ? { birthDay } : {}),
	};
}

function computeSuccessionReport(
	idx: SuccessionIndex,
	holderKey: string,
	opts?: SuccessionOptions,
): SuccessionReport {
	const law: SuccessionLaw = opts?.law ?? "primogeniture";
	const at = opts?.at;
	const maxDepth = opts?.maxDepth ?? 6;
	const maxHeirs = opts?.maxHeirs ?? 10;
	const holder = idx.get(holderKey);
	const holderName = holder?.name ?? holderKey;

	if (maxHeirs <= 0) return { holderKey, holderName, law, heirs: [] };

	if (law === "seniority" || law === "elective") {
		const dynastyKey = resolveDynastyKey(idx, holder, opts?.dynastyKey);
		const pool = collectGroupMembers(idx, holderKey, dynastyKey, at);
		if (law === "seniority") {
			pool.sort(compareBirthAsc);
		} else {
			pool.sort((a, b) => {
				const ia = a.importance ?? 0;
				const ib = b.importance ?? 0;
				if (ib !== ia) return ib - ia;
				return compareBirthAsc(a, b);
			});
		}
		const groupName = dynastyKey ? idx.get(dynastyKey)?.name ?? dynastyKey : "eligible people";
		const heirs = pool.slice(0, maxHeirs).map((e, i) => {
			const reason =
				law === "seniority"
					? `seniority: oldest living member of ${groupName}`
					: `elective: importance ${e.importance ?? 0}, age tie-break`;
			return makeEntry(i + 1, e, dynastyKey ? "dynasty member" : "eligible", reason);
		});
		return { holderKey, holderName, law, heirs };
	}

	// Tree-walking laws: primogeniture, agnatic, enatic, ultimogeniture.
	const heirs: HeirEntry[] = [];
	const visited = new Set<string>([holderKey]);
	const compare = makeComparator(idx, law);

	const orderedChildren = (parentKey: string): string[] => {
		const kids = idx.children(parentKey, false).filter((k) => {
			if (visited.has(k)) return false;
			return !isUnborn(idx.get(k), at);
		});
		const unique = [...new Set(kids)];
		return unique.sort(compare);
	};

	const walk = (parentKey: string, depth: number, branch: "descendant" | "sibling") => {
		if (heirs.length >= maxHeirs || depth > maxDepth) return;
		for (const ck of orderedChildren(parentKey)) {
			if (heirs.length >= maxHeirs) return;
			if (visited.has(ck)) continue;
			visited.add(ck);
			const child = idx.get(ck);
			if (isLivingAt(child, at)) {
				const relation = branch === "descendant" ? descendantRelation(depth) : siblingRelation(depth);
				heirs.push(makeEntry(heirs.length + 1, child!, relation, lawReason(law, branch)));
			}
			// Always walk through a deceased child's living descendants.
			walk(ck, depth + 1, branch);
		}
	};

	walk(holderKey, 1, "descendant");

	if (heirs.length < maxHeirs) {
		const sibSet = new Set<string>();
		for (const p of holder?.parents ?? []) {
			for (const sk of idx.children(p.key, false)) {
				if (sk === holderKey || visited.has(sk)) continue;
				if (isUnborn(idx.get(sk), at)) continue;
				sibSet.add(sk);
			}
		}
		const siblings = [...sibSet].sort(compare);
		for (const sk of siblings) {
			if (heirs.length >= maxHeirs) break;
			if (visited.has(sk)) continue;
			visited.add(sk);
			const sib = idx.get(sk);
			if (isLivingAt(sib, at)) {
				heirs.push(makeEntry(heirs.length + 1, sib!, siblingRelation(0), lawReason(law, "sibling")));
			}
			walk(sk, 1, "sibling");
		}
	}

	return { holderKey, holderName, law, heirs };
}
