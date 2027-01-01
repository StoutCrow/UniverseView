import { Notice, SuggestModal, TFile, getAllTags, normalizePath } from "obsidian";
import { daysFromCivil } from "../dates/calendars";
import { formatDay, parseDate } from "../dates/parser";
import { presetKinds } from "../index/relkinds";
import { knownForViewpoint, type Viewpoint } from "../index/viewpoint";
import { groupKind } from "../render/houses";
import { TIMED, span } from "../timing";
import { DEFAULT_REGION_WORDS, realmTree, tierWords, tierWordsWith, type RealmTree } from "../index/realms";
import { isHouse } from "../render/houses";
import { buildGedcom } from "../import/gedcom-export";
import type UniverseViewPlugin from "../main";

/**
	 * Today's date in a world: the world note's `today:`, else the date saved for this calendar, else
	 * (on the real-world calendar) the real today.
	 */
export function todayFor(plugin: UniverseViewPlugin, folder: string, calendarId?: string): number | undefined {
		const world = plugin.index.worldFor(folder);
		const cal = plugin.calendars.get(calendarId ?? world?.calendar ?? plugin.index.calendarFor(folder));
		const fromWorld = world?.today ? parseDate(world.today, cal) : null;
		if (fromWorld) return fromWorld.start;
		const saved = plugin.settings.currentDates[cal.id];
		if (typeof saved === "number") return saved;
		if (cal.id === "gregorian") {
			const now = new Date();
			return daysFromCivil(now.getFullYear(), now.getMonth() + 1, now.getDate());
		}
		return undefined;
	}

/** Fog of war: everything a person could know about by a day (cached until the notes change). */
export function knownToOf(plugin: UniverseViewPlugin, person: string, at?: number): Set<string> {
		if (plugin.knownVersion !== plugin.index.version) {
			plugin.knownCache.clear();
			plugin.knownVersion = plugin.index.version;
		}
		const id = `${person}|${at ?? ""}`;
		let set = plugin.knownCache.get(id);
		if (!set) {
			let vp: Viewpoint;
			if (person === "__players__") {
				vp = { kind: "players", name: "Players", at };
			} else {
				const e = plugin.index.get(person);
				if (e && e.type !== "person") {
					const gk = groupKind(plugin, e);
					const kind = gk === "faith" ? "faith" : gk === "realm" ? "realm" : "culture";
					vp = { kind, key: person, name: e.name, at };
				} else {
					vp = { kind: "person", key: person, name: e?.name, at };
				}
			}
			set = knownForViewpoint(plugin.index, vp, { at }) ?? new Set<string>();
			plugin.knownCache.set(id, set);
		}
		return set;
	}

/** Who holds what and under whom, by a day (cached until the notes change). */
export function realms(plugin: UniverseViewPlugin, at?: number): RealmTree {
		if (plugin.realmVersion !== plugin.index.version) {
			plugin.realmCache.clear();
			plugin.realmVersion = plugin.index.version;
		}
		const id = String(at ?? "");
		let tree = plugin.realmCache.get(id);
		if (!tree) {
			// Timed only on a cache miss: that is the real work.
			const build = () => realmTree(plugin.index, (c) => isHouse(plugin, c), at, tierWordsWith(plugin.settings.tierWords), { ...DEFAULT_REGION_WORDS, ...tierWords(plugin.settings.regionWords ?? "") });
			tree = TIMED ? span("realms", build) : build();
			// Playing through time asks for a tree a frame: keep the latest few, not every one.
			if (plugin.realmCache.size >= 24) plugin.realmCache.delete(plugin.realmCache.keys().next().value as string);
			plugin.realmCache.set(id, tree);
		}
		return tree;
	}

/** Sets today in a world: on its world note when it has one, otherwise in the settings. */
export async function setToday(plugin: UniverseViewPlugin, folder: string, calendarId: string, day: number) {
		const cal = plugin.calendars.get(calendarId);
		const world = plugin.index.worldFor(folder);
		const file = world && plugin.app.vault.getAbstractFileByPath(world.path);
		if (file instanceof TFile) {
			await plugin.editFrontmatter(file, (f) => {
				f.today = formatDay(day, cal);
			}, "Change today's date");
		} else {
			plugin.settings.currentDates = { ...plugin.settings.currentDates, [cal.id]: day };
			await plugin.saveSettings();
		}
		plugin.index.trigger("changed");
	}

/** Opens a world's world note, creating it (filled in from the current settings) if there isn't one. */
export async function openWorldNote(plugin: UniverseViewPlugin, folder: string) {
		const existing = plugin.index.worlds.get(folder);
		const found = existing ? plugin.app.vault.getAbstractFileByPath(existing.path) : null;
		const file = found instanceof TFile ? found : await plugin.ensureWorldNote(folder);
		await plugin.app.workspace.getLeaf(false).openFile(file);
		if (!existing) new Notice(`Made a world note for ${folder || plugin.app.vault.getName()}. Its settings now apply to every note in ${folder || "the vault"}.`);
	}

/** A world's world note, made (filled in from the current settings) if it has none. */
export async function ensureWorldNote(plugin: UniverseViewPlugin, folder: string): Promise<TFile> {
		const existing = plugin.index.worlds.get(folder);
		const had = existing && plugin.app.vault.getAbstractFileByPath(existing.path);
		if (had instanceof TFile) return had;
		const name = folder ? folder.split("/").pop()! : plugin.app.vault.getName();
		const cal = plugin.calendars.get(plugin.index.calendarFor(folder));
		const map = plugin.index.all("map").find((m) => !folder || m.path.startsWith(folder + "/"));
		const today = plugin.todayFor(folder, cal.id);
		const lines = [
			"---",
			"type: world",
			`calendar: ${cal.id}`,
			`today: ${today !== undefined ? formatDay(today, cal) : ""}`,
			`map: ${map ? `"[[${map.name}]]"` : ""}`,
			"travel: foot 30, horse 60, wagon 35, boat 60, ship 150",
			`succession: ${plugin.settings.successionRule}`,
			`person-relations: ${presetKinds("person", plugin.settings.relationPresets.person).join(", ")}`,
			`group-relations: ${presetKinds("culture", plugin.settings.relationPresets.culture).join(", ")}`,
			"---",
			"",
			`# ${name}`,
			"",
			"This note sets up the world for everything in this folder: its calendar, today's date in the story (the calendar's *Today*), its main map, how far people travel in a day (km), how houses inherit (absolute, male-preference or agnatic), and which relationships new people and groups start with.",
			"",
		];
		const path = normalizePath(`${folder ? folder + "/" : ""}${name} world.md`);
		const found = plugin.app.vault.getAbstractFileByPath(path);
		return found instanceof TFile ? found : await plugin.app.vault.create(path, lines.join("\n"));
	}

/**
	 * Writes skipped-notes.json in the plugin's folder: every note the index doesn't have, what
	 * Obsidian reports about it, and what reading it again gives (a type now means the index was stale).
	 */
export async function reportSkipped(plugin: UniverseViewPlugin) {
		const idx = plugin.index;
		const notes = plugin.app.vault.getMarkdownFiles().filter((f) => !idx.get(f.path)).map((f) => {
			const cache = plugin.app.metadataCache.getFileCache(f);
			let now: string;
			try {
				now = idx.readFile(f)?.type ?? "no type";
			} catch (err) {
				now = `error: ${err}`;
			}
			return { path: f.path, template: idx.isTemplate(f.path), cached: !!cache, properties: Object.keys(cache?.frontmatter ?? {}), tags: cache ? getAllTags(cache) : null, readNow: now };
		});
		const out = { version: plugin.manifest.version, ready: idx.ready, indexed: idx.all().length, notes: idx.all().length + notes.length, skipped: notes };
		const path = normalizePath(`${plugin.manifest.dir}/skipped-notes.json`);
		await plugin.app.vault.adapter.write(path, JSON.stringify(out, null, "\t"));
		const stale = notes.filter((n) => !n.template && n.readNow !== "no type").length;
		new Notice(`UniverseView ${plugin.manifest.version}: ${notes.length} notes skipped${stale ? `, ${stale} of them readable now` : ""}. Written to ${path}.`, 10000);
	}

/** Asks which world to export, then writes a .ged file into "UniverseView exports". */
export function exportGedcomPrompt(plugin: UniverseViewPlugin) {
		const scopes = ["", ...plugin.index.topFolders()];
		class ScopeModal extends SuggestModal<string> {
			constructor(readonly plugin: UniverseViewPlugin) {
				super(plugin.app);
				this.modalEl.addClass("universeview-scope");
			}
			getSuggestions(q: string) {
				return scopes.filter((s) => (s || "whole vault").toLowerCase().includes(q.toLowerCase()));
			}
			renderSuggestion(s: string, elx: HTMLElement) {
				const n = this.plugin.index.all("person").filter((p) => !s || p.path.startsWith(s + "/")).length;
				elx.setText(`${s || "Whole vault"} (${n} people)`);
			}
			onChooseSuggestion(s: string) {
				void this.plugin.exportGedcom(s);
			}
		}
		const m = new ScopeModal(plugin);
		m.setPlaceholder("Export the family tree of which folder?");
		m.open();
	}

export async function exportGedcom(plugin: UniverseViewPlugin, folder: string) {
		const people = plugin.index.all("person").filter((p) => !folder || p.path.startsWith(folder + "/"));
		if (!people.length) {
			new Notice("No people to export there.");
			return;
		}
		const text = buildGedcom({
			people,
			get: (k) => plugin.index.get(k),
			partners: (k) => plugin.index.partners(k),
			calendar: (id) => plugin.calendars.get(id),
		});
		const { vault } = plugin.app;
		if (!vault.getAbstractFileByPath("UniverseView exports")) await vault.createFolder("UniverseView exports");
		const path = normalizePath(`UniverseView exports/${folder ? folder.replace(/\//g, " - ") : "Vault"} family tree.ged`);
		const existing = vault.getAbstractFileByPath(path);
		if (existing instanceof TFile) await vault.modify(existing, text);
		else await vault.create(path, text);
		const fictional = people.some((p) => p.calendar !== "gregorian" && (p.start || p.end));
		new Notice(`Exported ${people.length} people to ${path}.${fictional ? " Dates in fictional calendars are kept as text, since genealogy apps only understand real dates." : ""}`, 10000);
	}

/** Asks which world (top folder) to work on, or the whole vault. */
export function pickWorld(plugin: UniverseViewPlugin, placeholder: string, run: (world: string | undefined) => void) {
		const worlds = plugin.index.topFolders();
		if (worlds.length < 2) {
			run(undefined);
			return;
		}
		class WorldModal extends SuggestModal<string> {
			constructor(readonly plugin: UniverseViewPlugin) {
				super(plugin.app);
				this.modalEl.addClass("universeview-scope");
			}
			getSuggestions(q: string) {
				return ["", ...worlds].filter((s) => (s || "whole vault").toLowerCase().includes(q.toLowerCase()));
			}
			renderSuggestion(s: string, elx: HTMLElement) {
				const n = this.plugin.index.all().filter((e) => !s || e.path.startsWith(s + "/")).length;
				elx.setText(`${s || "Whole vault"} (${n} notes)`);
			}
			onChooseSuggestion(s: string) {
				run(s || undefined);
			}
		}
		const m = new WorldModal(plugin);
		m.setPlaceholder(placeholder);
		m.open();
	}
