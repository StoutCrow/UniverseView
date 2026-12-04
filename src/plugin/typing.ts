import { templater } from "../internals";
import { Notice, TFile, normalizePath } from "obsidian";
import { type EntityType } from "../types";
import { buildFieldAliases } from "../settings";
import { presetKinds, relKind } from "../index/relkinds";
import { ConfirmPrompt } from "../ui/TextPrompt";
import { dropEmpty, emptyKeys } from "../index/emptyprops";
import { forgetKin, kinLines } from "../index/relatives";
import { dropEmptyProperties } from "../import/quickadd";
import { kindTag, parseTag, tidyKinds } from "../index/tagscheme";
import { CATEGORY_KEYS, markedType, normalizeType, typeFromTag, type TypeMarks } from "../index/reader";
import { CreatePrefill } from "../ui/CreateEntityModal";
import type UniverseViewPlugin from "../main";

/**
	 * Vaults with one folder per world ("England/People", "England/Places"…) should get new notes in the
	 * same world as the notes they link to. Type folders at the top level ("People/") are not worlds.
	 */
export function inferScope(plugin: UniverseViewPlugin, p: CreatePrefill): string | undefined {
		const typeFolders = new Set(Object.values(plugin.settings.newNoteFolders).map((f) => f.split("/")[0].toLowerCase()));
		const keys = [...(p.places ?? []), ...(p.parents ?? []), ...(p.participants ?? []), ...(p.cultures ?? []), ...(p.map ? [p.map] : [])]
			.map((n) => plugin.index.findByName(n)?.key)
			.concat(p.childOf ? [p.childOf] : []);
		for (const key of keys) {
			if (!key?.includes("/")) continue;
			const top = key.split("/")[0];
			if (!typeFolders.has(top.toLowerCase())) return top;
		}
		return undefined;
	}

/** `filledOnly`: the note keeps only the properties that have something in them, whether they came from a template or from the presets. */
export async function createEntityNote(plugin: UniverseViewPlugin, name: string, folder: string, fm: Record<string, unknown>, type: EntityType, open = true, filledOnly = false): Promise<TFile> {
		const { vault } = plugin.app;
		const dir = normalizePath(folder.trim() || "/");
		if (dir !== "/" && !vault.getAbstractFileByPath(dir)) await vault.createFolder(dir);
		const prefix = dir === "/" ? "" : dir + "/";
		let path = normalizePath(`${prefix}${name}.md`);
		for (let i = 2; vault.getAbstractFileByPath(path); i++) path = normalizePath(`${prefix}${name} ${i}.md`);

		let body = "";
		const templatePath = plugin.settings.templates[type];
		if (templatePath) {
			const t = vault.getAbstractFileByPath(normalizePath(templatePath.endsWith(".md") ? templatePath : templatePath + ".md"));
			if (t instanceof TFile) body = await vault.read(t);
			else new Notice(`Template “${templatePath}” not found; creating an empty note.`);
		}
		const file = await vault.create(path, body);
		if (body.includes("<%")) {
			try {
				await templater(plugin.app)?.templater?.overwrite_file_commands?.(file);
			} catch (err) {
				console.warn("UniverseView: Templater could not process the template", err);
			}
		}
		await plugin.app.fileManager.processFrontMatter(file, (front: Record<string, unknown>) => {
			plugin.applyType(front, type);
			for (const [k, v] of Object.entries(fm)) {
				if (k === "__kind") continue;
				// Tags join the template's and the type tag rather than replacing them.
				if (k === "tags" && Array.isArray(v)) {
					const have = ([] as unknown[]).concat(front.tags ?? []).map((x) => String(x));
					front.tags = [...have, ...v.map(String).filter((x) => !have.some((h) => h.toLowerCase() === x.toLowerCase()))];
					continue;
				}
				// An empty list never wipes out what the template already filled in.
				if (Array.isArray(v) && !v.length && k in front) continue;
				front[k] = v;
			}
			// A realm or a house: its kind, marked the way this vault marks kinds (a tag or `kind:`).
			if (typeof fm.__kind === "string" && fm.__kind) plugin.setKindMark(front, undefined, fm.__kind);
			// One kind tag per type: a real kind replaces the default one applyType gave it.
			if (Array.isArray(front.tags)) front.tags = tidyKinds(front.tags.map(String), plugin.settings.tagPrefix.replace(/^#/, "").replace(/\/$/, ""));
			// The Quick creator writes what was typed: a property the template left blank goes too. (The presets below are skipped for it.)
			if (filledOnly) dropEmptyProperties(front);
			// Relationship properties ready to fill in, unless the template has them under another name.
			if (!filledOnly && plugin.settings.presetRelations && (type === "person" || type === "culture")) {
				const have = new Set(Object.keys(front).map((k) => relKind(k)?.key ?? k.toLowerCase()));
				for (const k of presetKinds(type, plugin.index.worldFor(dir === "/" ? "" : dir)?.presets[type] || plugin.settings.relationPresets[type])) {
					if (!have.has(relKind(k)?.key ?? k.toLowerCase())) front[k] = [];
				}
			}
		});
		if (open) await plugin.app.workspace.getLeaf(false).openFile(file);
		return file;
	}

/** Marks a note's type the way this vault does: a property, a tag, or Charted Roots' cr_type. */
export function applyType(plugin: UniverseViewPlugin, front: Record<string, unknown>, type: EntityType) {
		const style = plugin.settings.typeStyle;
		if (style === "tag" && plugin.settings.tagTypes) {
			const prefix = plugin.settings.tagPrefix.replace(/^#/, "").replace(/\/$/, "");
			// The tag scheme's kind tag, with the type's default kind until one is set (#Character_Person).
			const tags = ([] as unknown[]).concat(front.tags ?? []).filter((t) => t !== null && t !== "").map(String);
			if (!tags.some((t) => typeFromTag(t, plugin.settings.tagPrefix, plugin.settings.typeTags) === type)) front.tags = [(prefix ? `${prefix}/` : "") + kindTag(type), ...tags];
		} else if (style === "cr_type") {
			front.cr_type = type === "culture" ? "organization" : type;
		} else {
			front[plugin.fieldName("type")] = type;
		}
		// Whatever the style, the note must read as this type afterwards: a property always does.
		if (plugin.markedType(front) !== type) front[plugin.fieldName("type")] = type;
	}

/** How this vault marks types, for `markedType`. */
export function typeMarks(plugin: UniverseViewPlugin): TypeMarks {
		const s = plugin.settings;
		return { keys: [...buildFieldAliases(s.fieldAliases).type, "cr_type"], tags: s.tagTypes, prefix: s.tagPrefix, custom: s.typeTags };
	}

/** The type a note's properties and tags give it (folder rules aside). */
export function markedTypeOf(plugin: UniverseViewPlugin, front: Record<string, unknown>): EntityType | null {
		return markedType(front, typeMarks(plugin));
	}

/**
	 * Sets or clears a note's type the way this vault marks types, removing the other marks
	 * (a `type:` property, a type tag, Charted Roots' `cr_type`) so they can't disagree.
	 */
export function setTypeMark(plugin: UniverseViewPlugin, front: Record<string, unknown>, type: EntityType | null) {
		const tagType = (t: string): EntityType | undefined => typeFromTag(t, plugin.settings.tagPrefix, plugin.settings.typeTags) ?? undefined;
		const tags = ([] as unknown[]).concat(front.tags ?? []).filter((t) => t !== null && t !== "").map(String);
		const usesTag = tags.some((t) => tagType(t));
		const typeKeys = ["type", plugin.fieldName("type"), "cr_type"];
		const style = "cr_type" in front ? "cr_type" : usesTag && !typeKeys.some((k) => k in front) ? "tag" : typeKeys.some((k) => k in front) ? "property" : plugin.settings.typeStyle;
		// Drop marks that say something else; keep ones that agree (a #City tag on a place stays).
		const kept = tags.filter((t) => !tagType(t) || tagType(t) === type);
		if (kept.length !== tags.length) {
			if (kept.length) front.tags = kept;
			else delete front.tags;
		}
		for (const k of typeKeys) {
			const v = front[k];
			if (typeof v !== "string") continue;
			const t = normalizeType(v);
			if (t && t !== type) delete front[k];
		}
		if (!type) return;
		const agrees = kept.some((t) => tagType(t) === type) || typeKeys.some((k) => typeof front[k] === "string" && normalizeType(front[k]) === type);
		if (agrees) return;
		const saved = plugin.settings.typeStyle;
		plugin.settings.typeStyle = style;
		plugin.applyType(front, type);
		plugin.settings.typeStyle = saved;
	}

/**
	 * Sets or clears a note's kind ("city", "house"…). A kind given by a tag (#City) is renamed in
	 * place, keeping the vault's tag style; otherwise it goes in the `kind:` property (or the
	 * property the note already uses).
	 */
export function setKindMark(plugin: UniverseViewPlugin, front: Record<string, unknown>, current: string | undefined, kind: string | null) {
		const type = plugin.markedType(front);
		const prefix = plugin.settings.tagPrefix.replace(/^#/, "").replace(/\/$/, "");
		const tags = ([] as unknown[]).concat(front.tags ?? []).filter((t) => t !== null && t !== "").map(String);
		// The kind tag of the tag scheme (#Place_County), else an older tag that says the current kind (#City).
		const schemeIdx = type ? tags.findIndex((t) => {
			const p = parseTag(t, prefix);
			return p?.role === "kind" && p.type === type;
		}) : -1;
		const tagIdx = schemeIdx >= 0 ? schemeIdx : current ? tags.findIndex((t) => t.replace(/^#/, "").split("/").pop()?.toLowerCase() === current) : -1;
		const propKey = CATEGORY_KEYS.find((k) => typeof front[k] === "string");
		// Notes that keep their kind in a tag get the scheme's kind tag; a cleared kind is the type's default (#Place_Other).
		const tagStyle = !!type && (tagIdx >= 0 || (!propKey && plugin.settings.typeStyle === "tag"));
		if (tagStyle && type) {
			const next = (prefix ? `${prefix}/` : "") + kindTag(type, kind ?? undefined);
			if (tagIdx >= 0) tags[tagIdx] = next;
			else tags.unshift(next);
			front.tags = tidyKinds(tags, prefix);
		}
		// A property that says the kind follows too, so a tag and a property never disagree.
		if (propKey || !tagStyle) {
			if (kind) front[propKey ?? "kind"] = kind;
			else if (propKey) delete front[propKey];
		}
		// The kind's tag may have been all that marked the note's type (#City on a place): keep the type.
		if (type && plugin.markedType(front) !== type) plugin.applyType(front, type);
	}

/** How many blank properties a note has (read from Obsidian's cache, so it is quick). */
export function emptyCountOf(plugin: UniverseViewPlugin, file: TFile): number {
		const fm = plugin.app.metadataCache.getFileCache(file)?.frontmatter;
		return fm ? emptyKeys(fm).length : 0;
	}

/** Removes blank properties from these notes as one undo step; returns how many notes and properties changed. */
export async function tidyEmptyProperties(plugin: UniverseViewPlugin, files: TFile[]): Promise<{ notes: number; props: number }> {
		const todo = files.filter((f) => plugin.emptyCountOf(f) > 0);
		let props = 0;
		await plugin.undoGroup("Remove empty properties", async () => {
			for (const f of todo) await plugin.editFrontmatter(f, (front) => void (props += dropEmpty(front).length), "Remove empty properties");
		});
		return { notes: todo.length, props };
	}

/** Takes a relative with no note out of the tree: out of every note's family lines and links to them, as one undo step. */
export function forgetRelative(plugin: UniverseViewPlugin, key: string, name: string) {
		const notes = plugin.index.notesMentioning(key);
		new ConfirmPrompt(plugin, `Forget ${name}?`, `${name} has no note, so this only removes them from the family lines and links on ${notes.length} note${notes.length === 1 ? "" : "s"}. Anyone who was only linked through them leaves the tree too. Undo brings them back.`, "Forget", () => {
			const aliases = buildFieldAliases(plugin.settings.fieldAliases);
			const linkName = (v: unknown) => String(v).replace(/^\s*\[\[|\]\]\s*$/g, "").split("|")[0].split("/").pop()?.trim().toLowerCase();
			void plugin.undoGroup(`Forget ${name}`, async () => {
				for (const e of notes) {
					const f = plugin.app.vault.getAbstractFileByPath(e.key);
					if (!(f instanceof TFile)) continue;
					await plugin.editFrontmatter(f, (front) => {
						for (const prop of ["relatives", "kin"]) {
							if (!(prop in front)) continue;
							const next = forgetKin(kinLines(front[prop]), name);
							if (next.length) front[prop] = next;
							else delete front[prop];
						}
						for (const field of [...aliases.parents, ...aliases.children, ...aliases.partners]) {
							const v = front[field];
							if (!Array.isArray(v)) continue;
							const kept = v.filter((x) => linkName(x) !== name.toLowerCase());
							if (kept.length !== v.length) front[field] = kept;
						}
					}, `Forget ${name}`);
				}
			}).then(() => new Notice(`${name} is out of the tree. Undo brings them back.`));
		}).open();
	}

/** Adds `parent` to the parents list of the person note `childKey`. */
export async function addParentLink(plugin: UniverseViewPlugin, childKey: string, parent: TFile) {
		const child = plugin.app.vault.getAbstractFileByPath(childKey);
		if (!(child instanceof TFile)) return;
		const aliases = buildFieldAliases(plugin.settings.fieldAliases).parents;
		await plugin.editFrontmatter(child, (front) => {
			const key = aliases.find((a) => a in front && ["parents", "parent"].includes(a.toLowerCase())) ?? plugin.fieldName("parents");
			const current = front[key];
			const list: unknown[] = Array.isArray(current) ? current : current ? [current] : [];
			list.push(`[[${parent.basename}]]`);
			front[key] = list;
		}, "Add parent");
	}
