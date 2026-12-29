/**
 * Dwarf-Fortress-style History Reader engine.
 * Gathers chronological entries for any entity, groups them by historical age,
 * filters by viewpoint, importance, and legitimacy, and exports clean Markdown.
 * Pure TypeScript with zero Obsidian imports so it is 100% unit-testable.
 */
import type { ChronDate, Entity, EntityType } from "../types";
import { agesAt, type Age } from "./ages";
import { CANON_LEVELS, effectiveLegitimacy, meetsLegitimacy, type CanonId } from "./canon";
import { meetsImportance } from "./importance";
import type { KnowledgeIndex } from "./knowledge";
import { isKnownToViewpoint, knownForViewpoint, type Viewpoint } from "./viewpoint";

export type LegendKind = "birth" | "death" | "event" | "reign" | "war" | "member" | "place" | "transfer";

export interface LegendEntry {
	day: number;
	endDay?: number;
	dateLabel: string;
	era?: string;
	kind: LegendKind;
	title: string;
	detail?: string;
	targetKey?: string;
	importance: number;
	legitimacy: CanonId;
}

export interface LegendOptions {
	viewpoint?: Viewpoint;
	minImportance?: number;
	minLegitimacy?: number;
	includeUndated?: boolean;
	/** Optional calendar-aware formatter for dates; falls back to `date.raw`. */
	formatDate?: (date: ChronDate) => string;
}

export interface LegendReport {
	subjectKey: string;
	subjectName: string;
	subjectType: EntityType;
	eras: { name: string; entries: LegendEntry[] }[];
	totalEntries: number;
}

/** Structural index contract accepted by `buildLegends` (satisfied by `EntityIndex` and lightweight mocks). */
export interface LegendsIndex extends KnowledgeIndex {
	ages(): Age[];
}

const WAR_CATEGORY = /\b(war|battle|siege|conflict|campaign|skirmish|rebellion|uprising|invasion|clash|raid)\b/i;
const REIGN_CATEGORY = /\b(reign|dynasty|regime|administration|presidency|coronation|succession|rule)\b/i;

const KIND_ORDER: Record<LegendKind, number> = {
	birth: 0,
	reign: 1,
	member: 2,
	place: 3,
	transfer: 4,
	war: 5,
	event: 6,
	death: 7,
};

function labelForCanon(id: CanonId): string {
	return CANON_LEVELS.find((l) => l.id === id)?.label ?? id;
}

function viewpointLabel(vp?: Viewpoint): string | undefined {
	if (!vp || vp.kind === "omniscient") return undefined;
	if (vp.kind === "players") return "Players";
	return vp.name;
}

function classifyEventKind(e: Entity): LegendKind {
	if (e.category && WAR_CATEGORY.test(e.category)) return "war";
	if (e.sides && e.sides.length > 0) return "war";
	if (e.category && REIGN_CATEGORY.test(e.category)) return "reign";
	return "event";
}

function societyScopeFor(subject: Entity): string | undefined {
	if (subject.type === "culture") return subject.key;
	return subject.cultures[0]?.ref.key;
}

/**
 * Build a chronological, era-grouped history report for `subjectKey`.
 */
export function buildLegends(idx: LegendsIndex, subjectKey: string, opts: LegendOptions = {}): LegendReport {
	const subject = idx.get(subjectKey);
	if (!subject) {
		return {
			subjectKey,
			subjectName: subjectKey,
			subjectType: "event",
			eras: [],
			totalEntries: 0,
		};
	}

	const known = opts.viewpoint ? knownForViewpoint(idx, opts.viewpoint) : null;
	const minImportance = opts.minImportance ?? 1;
	const minLegitimacy = opts.minLegitimacy ?? 0;
	const includeUndated = opts.includeUndated ?? false;
	const vpName = viewpointLabel(opts.viewpoint);
	const ages = idx.ages();
	const societyScope = societyScopeFor(subject);

	const fmtDate = (d?: ChronDate): string => {
		if (!d) return "Undated";
		return opts.formatDate ? opts.formatDate(d) : d.raw;
	};

	const rangeLabel = (start?: ChronDate, end?: ChronDate): string => {
		if (start && end && end.start !== start.start) return `${fmtDate(start)} – ${fmtDate(end)}`;
		if (start) return fmtDate(start);
		if (end) return `until ${fmtDate(end)}`;
		return "Undated";
	};

	const eraForDay = (day: number): string | undefined => {
		if (!Number.isFinite(day)) return undefined;
		const hits = agesAt(day, ages, societyScope);
		return hits.length ? hits[hits.length - 1].name : undefined;
	};

	const entries: LegendEntry[] = [];
	const seen = new Set<string>();

	const push = (entry: {
		start?: ChronDate;
		end?: ChronDate;
		kind: LegendKind;
		title: string;
		detail?: string;
		targetKey?: string;
		source?: Entity;
	}) => {
		const src = entry.source ?? subject;
		if (known !== null && !isKnownToViewpoint(known, src.key)) return;

		const legitimacy = effectiveLegitimacy(src.props, vpName).id;
		const importance = src.importance ?? 3;
		if (!meetsImportance({ importance }, minImportance)) return;
		if (!meetsLegitimacy(legitimacy, minLegitimacy)) return;

		const hasDay = entry.start !== undefined || entry.end !== undefined;
		if (!hasDay && !includeUndated) return;

		const day = entry.start?.start ?? entry.end?.end ?? Number.MAX_SAFE_INTEGER;
		const endDay = entry.end?.end;
		const dedupKey = `${entry.kind}|${day}|${entry.targetKey ?? ""}|${entry.title}`;
		if (seen.has(dedupKey)) return;
		seen.add(dedupKey);

		entries.push({
			day,
			...(endDay !== undefined && endDay !== day ? { endDay } : {}),
			dateLabel: rangeLabel(entry.start, entry.end),
			era: hasDay ? eraForDay(day) : undefined,
			kind: entry.kind,
			title: entry.title,
			...(entry.detail ? { detail: entry.detail } : {}),
			...(entry.targetKey ? { targetKey: entry.targetKey } : {}),
			importance,
			legitimacy,
		});
	};

	// 1. Lifecycle entries on the subject itself.
	if (subject.type === "person") {
		if (subject.start || includeUndated) {
			push({
				start: subject.start,
				kind: "birth",
				title: subject.birthPlace ? `Born in ${subject.birthPlace.name}` : "Born",
				detail: subject.summary,
				targetKey: subject.birthPlace?.key,
			});
		}
		if (subject.end) {
			push({
				start: subject.end,
				kind: "death",
				title: subject.deathPlace ? `Died in ${subject.deathPlace.name}` : "Died",
				targetKey: subject.deathPlace?.key,
			});
		}
	} else if (subject.type === "place") {
		if (subject.start || includeUndated) {
			push({
				start: subject.start,
				kind: "place",
				title: "Founded",
				detail: subject.summary,
			});
		}
		if (subject.end) {
			push({
				start: subject.end,
				kind: "place",
				title: "Abandoned",
			});
		}
	} else if (subject.type === "culture") {
		if (subject.start || includeUndated) {
			push({
				start: subject.start,
				kind: "event",
				title: "Founded",
				detail: subject.summary,
			});
		}
		if (subject.end) {
			push({
				start: subject.end,
				kind: "event",
				title: "Dissolved",
			});
		}
	} else if (subject.type === "object") {
		if (subject.start || includeUndated) {
			push({
				start: subject.start,
				kind: "event",
				title: "Created",
				detail: subject.summary,
			});
		}
		if (subject.end) {
			push({
				start: subject.end,
				kind: "event",
				title: "Lost or destroyed",
			});
		}
	} else if (subject.type === "event") {
		if (subject.start || includeUndated) {
			push({
				start: subject.start,
				end: subject.end,
				kind: classifyEventKind(subject),
				title: subject.name,
				detail: subject.summary,
			});
		}
	}

	// 2. Title holdings (reigns).
	if (subject.holders?.length) {
		for (const h of subject.holders) {
			const holder = idx.get(h.ref.key);
			push({
				start: h.from ?? subject.start,
				end: h.to,
				kind: "reign",
				title: `${h.ref.name} held ${subject.name}`,
				targetKey: h.ref.key,
				source: holder ?? subject,
			});
		}
	}
	if (subject.type === "person" || subject.type === "culture") {
		for (const e of idx.all()) {
			if (!e.holders?.length || e.key === subject.key) continue;
			for (const h of e.holders) {
				if (h.ref.key !== subject.key) continue;
				push({
					start: h.from,
					end: h.to,
					kind: "reign",
					title: `Held ${e.name}`,
					targetKey: e.key,
					source: e,
				});
			}
		}
	}

	// 3. Memberships with dates.
	if (subject.type === "person" || subject.type === "place") {
		for (const c of subject.cultures) {
			push({
				start: c.from,
				end: c.to,
				kind: "member",
				title: c.role ? `${c.role} of ${c.ref.name}` : `Member of ${c.ref.name}`,
				detail: c.label || c.reason,
				targetKey: c.ref.key,
				source: idx.get(c.ref.key) ?? subject,
			});
		}
	} else if (subject.type === "culture") {
		for (const m of idx.members(subject.key)) {
			const mem = idx.get(m.key);
			if (!mem) continue;
			push({
				start: m.link.from,
				end: m.link.to,
				kind: "member",
				title: m.link.role ? `${mem.name} — ${m.link.role}` : `${mem.name} joined`,
				detail: m.link.label || m.link.reason,
				targetKey: mem.key,
				source: mem,
			});
		}
	}

	// 4. Residences & object place history.
	if (subject.type === "person") {
		for (const r of subject.residences) {
			push({
				start: r.from,
				end: r.to,
				kind: "place",
				title: `Lived in ${r.ref.name}`,
				detail: r.label || r.role,
				targetKey: r.ref.key,
				source: idx.get(r.ref.key) ?? subject,
			});
		}
	}
	if (subject.type === "object" && subject.placeHistory?.length) {
		for (const p of subject.placeHistory) {
			push({
				start: p.from,
				end: p.to,
				kind: "place",
				title: `Kept at ${p.ref.name}`,
				detail: p.label,
				targetKey: p.ref.key,
				source: idx.get(p.ref.key) ?? subject,
			});
		}
	}

	// 5. Connected events, wars, reigns, and territory transfers.
	for (const e of idx.all("event")) {
		if (e.key === subject.key) continue;

		const participated = e.participants.some((p) => p.key === subject.key);
		const atPlace = e.places.some((p) => p.key === subject.key);
		const ofCulture = e.cultures.some((c) => c.ref.key === subject.key);
		const onSide = e.sides?.some((s) => s.party.key === subject.key) ?? false;
		const occupiedMatch = e.occupied?.some((o) => o.land.key === subject.key || o.by.key === subject.key) ?? false;
		const transferMatches = (e.transfers ?? []).filter(
			(t) => t.land.key === subject.key || t.from?.key === subject.key || t.to?.key === subject.key,
		);

		if (transferMatches.length) {
			for (const t of transferMatches) {
				const fromName = t.from?.name;
				const toName = t.to?.name;
				const route = fromName && toName ? `${fromName} → ${toName}` : toName ? `to ${toName}` : fromName ? `from ${fromName}` : "";
				push({
					start: e.start,
					end: e.end,
					kind: "transfer",
					title: `${t.land.name} transferred${route ? ` (${route})` : ""}`,
					detail: e.name,
					targetKey: e.key,
					source: e,
				});
			}
		}

		if (participated || atPlace || ofCulture || onSide || occupiedMatch) {
			const presence = e.presence?.[subject.key];
			const start = presence?.from ?? e.start;
			const end = presence?.to ?? e.end;
			const side = e.sides?.find((s) => s.party.key === subject.key);
			const placeNote = !atPlace && e.places.length ? `At ${e.places[0].name}` : undefined;
			const detailParts = [
				side?.outcome ? `Outcome: ${side.outcome}` : undefined,
				placeNote,
				e.summary,
			].filter(Boolean);
			push({
				start,
				end,
				kind: classifyEventKind(e),
				title: e.name,
				detail: detailParts.length ? detailParts.join(" · ") : undefined,
				targetKey: e.key,
				source: e,
			});
		}
	}

	// Sort chronologically, then by kind priority, then alphabetically by title.
	entries.sort((a, b) => {
		if (a.day !== b.day) return a.day - b.day;
		const ko = KIND_ORDER[a.kind] - KIND_ORDER[b.kind];
		if (ko !== 0) return ko;
		return a.title.localeCompare(b.title);
	});

	// Group into era chapters in chronological order.
	const hasAnyNamedEra = entries.some((e) => !!e.era);
	const groups = new Map<string, LegendEntry[]>();
	for (const entry of entries) {
		const groupName = entry.era
			? entry.era
			: Number.isFinite(entry.day) && entry.day !== Number.MAX_SAFE_INTEGER
				? (hasAnyNamedEra ? "Other" : "History")
				: "Undated";
		const list = groups.get(groupName);
		if (list) list.push(entry);
		else groups.set(groupName, [entry]);
	}

	return {
		subjectKey: subject.key,
		subjectName: subject.name,
		subjectType: subject.type,
		eras: [...groups.entries()].map(([name, list]) => ({ name, entries: list })),
		totalEntries: entries.length,
	};
}

/**
 * Render a `LegendReport` as plain, readable Markdown grouped by Era heading.
 */
export function legendsToMarkdown(report: LegendReport): string {
	const lines: string[] = [`# ${report.subjectName}`];
	if (!report.totalEntries || !report.eras.length) {
		lines.push("", "_No recorded entries match the current filters._");
		return lines.join("\n");
	}
	for (const era of report.eras) {
		lines.push("", `## ${era.name}`, "");
		for (const entry of era.entries) {
			const tag = entry.legitimacy !== "canon" ? ` [${labelForCanon(entry.legitimacy)}]` : "";
			const detail = entry.detail ? ` — ${entry.detail}` : "";
			lines.push(`- **${entry.dateLabel}** — ${entry.title}${tag}${detail}`);
		}
	}
	return lines.join("\n");
}
