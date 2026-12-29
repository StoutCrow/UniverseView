/**
 * Player-safe Markdown exporter (6.0 "Sharing a world with players").
 * Filters out secret/draft/unknown notes for a given Viewpoint and resolves
 * multi-perspective note bodies (`## Seen by <X>`) to that viewpoint's version.
 * Pure, zero Obsidian imports, 100% unit-testable.
 */
import type { Entity } from "../types";
import { effectiveLegitimacy, meetsLegitimacy } from "./canon";
import { meetsImportance } from "./importance";
import { perspectiveBodyFor } from "./perspectives";
import { isKnownToViewpoint, isSecretNote, type Viewpoint } from "./viewpoint";

export interface PlayerExportNote {
	key: string;
	name: string;
	type: Entity["type"];
	body: string;
	props?: Record<string, unknown>;
}

export interface PlayerExportOptions {
	viewpoint: Viewpoint;
	/** Minimum importance level (default 1 = everything). */
	minImportance?: number;
	/** Minimum legitimacy weight (default 0 = everything non-draft for players). */
	minLegitimacy?: number;
	/** Append a subtle legitimacy tag line when non-canon (default true). */
	includeLegitimacyTag?: boolean;
}

export interface PlayerExportItem {
	key: string;
	name: string;
	body: string;
	perspective?: string;
	usedFallback: boolean;
	legitimacy: string;
}

export interface PlayerExportResult {
	exported: PlayerExportItem[];
	skipped: { key: string; reason: "unknown" | "secret" | "draft" | "importance" | "legitimacy" }[];
}

/**
 * Filter and rewrite a set of notes for safe sharing with a given `Viewpoint`.
 * `knownKeys` should come from `knownForViewpoint(idx, opts.viewpoint)` (`null` for omniscient).
 */
export function buildPlayerExport(
	notes: (PlayerExportNote & { importance: number })[],
	knownKeys: Set<string> | null,
	opts: PlayerExportOptions,
): PlayerExportResult {
	const exported: PlayerExportItem[] = [];
	const skipped: PlayerExportResult["skipped"] = [];
	const minImp = opts.minImportance ?? 1;
	const minLeg = opts.minLegitimacy ?? 0;
	const vpName = opts.viewpoint.kind === "omniscient" ? undefined : opts.viewpoint.name;
	const restrictSecrets = opts.viewpoint.kind !== "omniscient";

	for (const note of notes) {
		if (!isKnownToViewpoint(knownKeys, note.key)) {
			skipped.push({ key: note.key, reason: "unknown" });
			continue;
		}
		if (restrictSecrets && isSecretNote({ props: note.props ?? {} })) {
			skipped.push({ key: note.key, reason: "secret" });
			continue;
		}
		const leg = effectiveLegitimacy(note.props, vpName);
		if (restrictSecrets && opts.viewpoint.kind === "players" && leg.id === "draft") {
			skipped.push({ key: note.key, reason: "draft" });
			continue;
		}
		if (!meetsImportance(note, minImp)) {
			skipped.push({ key: note.key, reason: "importance" });
			continue;
		}
		if (!meetsLegitimacy(leg.id, minLeg)) {
			skipped.push({ key: note.key, reason: "legitimacy" });
			continue;
		}

		const resolved = perspectiveBodyFor(note.body, vpName);
		const prefix = opts.includeLegitimacyTag !== false && leg.id !== "canon"
			? `> *Account status: ${leg.label}*\n\n`
			: "";

		exported.push({
			key: note.key,
			name: note.name,
			body: prefix + resolved.body.trim(),
			...(resolved.by ? { perspective: resolved.by } : {}),
			usedFallback: resolved.fallback,
			legitimacy: leg.id,
		});
	}

	return { exported, skipped };
}
