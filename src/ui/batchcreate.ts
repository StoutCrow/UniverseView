import { Notice } from "obsidian";
import type UniverseViewPlugin from "../main";
import type { EntityType } from "../types";
import { groupsOf, parseQuickAdd, quickAddFrontmatter, splitBatch, type QuickAdd } from "../import/quickadd";
import { factsFromPath, standardTag, standardTagsFor, type TagSample } from "../index/tagrules";
import { factTag, kindTag, parseTag, tidyKinds } from "../index/tagscheme";
import { makeFolderNote, placementFor } from "./foldernotes";
import type { CreatePrefill } from "./CreateEntityModal";

const fileName = (name: string) => name.replace(/[\\/:*?"<>|#^[\]]/g, "-");

/** Every tag a note gets, in the vault's own standard (and the tag scheme, where the vault uses it). */
function tagsFor(plugin: UniverseViewPlugin, q: QuickAdd, kind: string | undefined, samples: TagSample[], known: string[]): string[] {
	const facts = [q.kind, kind, q.gender, q.occupation, q.type === "person" && q.end ? "dead" : "", ...factsFromPath("/"), ...groupsOf(q), ...q.places].filter(Boolean) as string[];
	const shared = standardTagsFor(q.type, facts, q.kind, samples);
	const scheme: string[] = [];
	if (plugin.settings.typeStyle === "tag" || known.some((t) => parseTag(t))) {
		scheme.push(kindTag(q.type, q.kind || kind));
		const g = /^(m|male)$/i.test(q.gender ?? "") ? "male" : /^(f|female)$/i.test(q.gender ?? "") ? "female" : "";
		if (q.type === "person" && g) scheme.push(factTag("person", "gender", g));
		if (q.type === "person" && q.end) scheme.push(factTag("person", "status", "dead"));
	}
	const out = new Map([...scheme, ...shared, ...q.tags].map((t) => standardTag(t, known)).map((t) => [t.toLowerCase(), t]));
	return tidyKinds([...out.values()]);
}

/**
 * Several notes at once, one per line of the New note window's sentence box ("all:" lines go on every note).
 * A type chosen in the window applies to every line; without one, each line is read for itself.
 */
export async function makeBatch(plugin: UniverseViewPlugin, text: string, chosen: CreatePrefill = {}): Promise<number> {
	const samples = plugin.index.all().map((e) => ({ type: e.type, tags: e.tags }));
	const known = [...new Set(samples.flatMap((s) => s.tags.map((t) => t.replace(/^#/, ""))))];
	const cal = plugin.calendars.get(plugin.index.dominantCalendar(chosen.scope));
	const kind = chosen.type === "culture" ? (chosen.groupKind === "nationality" ? "culture" : chosen.groupKind) : undefined;
	const typeFolder = (t: EntityType) => {
		const folder = plugin.settings.newNoteFolders[t] ?? "";
		return chosen.scope && !folder.startsWith(chosen.scope) ? [chosen.scope, folder].filter(Boolean).join("/") : folder;
	};
	let n = 0;
	for (const line of splitBatch(text)) {
		const q = parseQuickAdd(line, {
			find: (name) => {
				const e = plugin.index.findByName(name);
				return e ? { name: e.name, type: e.type } : undefined;
			},
			isDate: (s) => !!plugin.parseDate(s, cal.id),
		});
		if (chosen.type) q.type = chosen.type;
		if (!q.name.trim()) continue;
		const pl = placementFor(plugin, q.type, { cultures: groupsOf(q), parents: q.parents, places: q.places, locatedIn: q.type === "place" ? q.places.slice(0, 1) : [], parentCultures: q.type === "culture" ? q.cultures : [], participants: q.participants, dead: !!q.end && q.type === "person" });
		try {
			if (pl?.convert) await makeFolderNote(plugin, pl.convert);
			const fm = quickAddFrontmatter(q);
			const tags = tagsFor(plugin, q, kind, samples, known);
			if (tags.length) fm.tags = tags;
			else delete fm.tags;
			if (kind) fm.__kind = kind;
			await plugin.createEntityNote(fileName(q.name), pl?.folder ?? typeFolder(q.type), fm, q.type, plugin.settings.quickAddOpen === true, true);
			n++;
		} catch (err) {
			new Notice(`Couldn't create ${q.name}: ${(err as Error).message}`);
		}
	}
	plugin.settings.quickAddHistory = [text, ...(plugin.settings.quickAddHistory ?? []).filter((x) => x !== text)].slice(0, 30);
	void plugin.saveSettings();
	new Notice(`Created ${n} note${n === 1 ? "" : "s"}.`);
	return n;
}
