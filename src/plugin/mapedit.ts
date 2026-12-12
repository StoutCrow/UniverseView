import { Notice, TFile } from "obsidian";
import { FieldName, buildFieldAliases } from "../settings";
import { absorbGaps, untangle } from "../index/merge";
import { isFolderNote, makeFolderNote } from "../ui/foldernotes";
import { choiceTags } from "../ui/tagstandard";
import { syncAfterMapEdit } from "../ui/mapsync";
import { WORLD_MAP } from "../render/map";
import { keyNote } from "../render/common";
import { readPoints, writePoints } from "../index/reader";
import { asText } from "../index/text";
import { applyPen, areaAt, changedBorders, penStep, type Pen, type PenStep } from "../index/outlines";
import { formatDay } from "../dates/parser";
import type { Territory } from "../types";
import type UniverseViewPlugin from "../main";

function round2(n: number): number {
	return Math.round(n * 100) / 100;
}

/** The date outline edits are written from: the clock's day in the words it was typed, unless "Every era" is on. */
export function penOf(plugin: UniverseViewPlugin, calendar?: string): Pen | undefined {
	const day = plugin.clock.get();
	if (day === undefined || plugin.allEras) return undefined;
	const d = Math.floor(day);
	const cal = plugin.calendars.get(calendar);
	return { day: d, text: plugin.clock.textAt(day) ?? formatDay(d, cal), before: formatDay(d - 1, cal) };
}

/** Writes a place's location: coordinates on the world map, or map + position on an image map. */
export async function setPlacePosition(plugin: UniverseViewPlugin, key: string, mapKey: string, pos: [number, number], imageHeight = 0) {
		const file = plugin.app.vault.getAbstractFileByPath(key);
		if (!(file instanceof TFile)) return;
		const aliases = buildFieldAliases(plugin.settings.fieldAliases);
		const existing = (front: Record<string, unknown>, field: FieldName) => aliases[field].find((a) => a in front) ?? plugin.fieldName(field);
		await plugin.editFrontmatter(file, (front) => {
			// Notes managed by Charted Roots keep its format, so both plugins show the same pin.
			const chartedRoots = "cr_type" in front || "custom_coordinates_x" in front || "coordinates_lat" in front;
			if (chartedRoots) {
				if (mapKey === WORLD_MAP) {
					front.coordinates_lat = pos[0];
					front.coordinates_long = pos[1];
				} else {
					const map = plugin.index.get(mapKey);
					const mapId = typeof map?.props.map_id === "string" ? map.props.map_id : undefined;
					front.custom_coordinates_x = pos[0];
					front.custom_coordinates_y = imageHeight ? Math.round(imageHeight - pos[1]) : pos[1];
					if (mapId) {
						front.custom_coordinates_map = mapId;
						const maps: unknown[] = Array.isArray(front.maps) ? front.maps : front.maps ? [front.maps] : [];
						if (!maps.includes(mapId)) front.maps = [...maps, mapId];
					}
				}
				return;
			}
			if (mapKey === WORLD_MAP) {
				const mapField = aliases.map.find((a) => a in front);
				if (mapField) delete front[mapField];
				front[existing(front, "coordinates")] = pos;
			} else {
				const map = plugin.index.get(mapKey);
				front[existing(front, "map")] = `[[${map?.name ?? mapKey}]]`;
				front[existing(front, "position")] = pos;
			}
		}, `Move ${file.basename}`);
		syncAfterMapEdit(plugin, key, mapKey);
	}

/**
	 * Adds, replaces (index) or removes (points null) one painted area in a note's `territory` list.
	 * Areas are stored as `{ map, points: "x,y x,y …" }` so several maps and islands fit in one note.
	 */
/** `exact` writes the points as given, without the clean-up a drawn border gets (the weld has already done its own). */
export async function saveTerritory(plugin: UniverseViewPlugin, key: string, mapKey: string, index: number | null, points: [number, number][] | null, more: [number, number][][] = [], exact = false) {
		await plugin.saveShapes("territory", key, mapKey, index, points, more, undefined, exact);
	}

/**
	 * After the map picture is swapped for one of another size (or cropped): every pin, area, route and
	 * map note on that map is moved to match, x' = x·sx + dx and y' = y·sy + dy, and the new size noted.
	 */
export async function rescaleMap(plugin: UniverseViewPlugin, mapKey: string, sx: number, sy: number, dx = 0, dy = 0, newSize?: [number, number]) {
		const mapEntity = plugin.index.get(mapKey);
		if (!mapEntity) return;
		const mapRef = `[[${mapEntity.name}]]`;
		const fix = ([x, y]: [number, number]): [number, number] => [round2(x * sx + dx), round2(y * sy + dy)];
		const aliases = buildFieldAliases(plugin.settings.fieldAliases);
		let notes = 0;
		// One undo step, however many notes are on the map.
		await plugin.undoGroup(`Fit ${mapEntity.name} to its new picture`, async () => {
			for (const e of plugin.index.all()) {
				const file = plugin.app.vault.getAbstractFileByPath(e.path);
				if (!(file instanceof TFile)) continue;
				const onThis = (m: string) => m === mapKey || (m === "*" && e.map?.key === mapKey);
				const fronts = e.fronts ?? [];
				const hasShapes = [...e.territories, ...e.routes, ...fronts].some((t) => onThis(t.map));
				const hasPin = !!e.position && e.map?.key === mapKey;
				if (!hasShapes && !hasPin) continue;
				await plugin.editFrontmatter(file, (front) => {
					for (const [names, list] of [[["territory", "territories", "borders"], e.territories], [["routes", "route", "roads"], e.routes], [["occupied-areas"], fronts]] as const) {
						if (!list.some((t) => onThis(t.map))) continue;
						const field = names.find((k) => k in front) ?? names[0];
						// Written as a list: only this map's entries move, and every other key and entry stays as it was.
						const written = writtenShapes(plugin, front[field], e.path, names[0] === "routes" ? 2 : 3);
						if (written) {
							front[field] = written.map(({ entry, map, counted }) => {
								if (!counted || !onThis(map)) return entry;
								const pts = readPoints(entry.points ?? entry.area ?? entry.polygon ?? entry.path ?? entry.line);
								const next: Record<string, unknown> = { ...entry };
								for (const k of ["area", "polygon", "path", "line"]) delete next[k];
								next.points = writePoints(pts.map(fix));
								return next;
							});
							continue;
						}
						front[field] = list.map((t) => ({
							map: t.map === "world" ? "world" : onThis(t.map) ? mapRef : `[[${plugin.index.get(t.map)?.name ?? t.map}]]`,
							points: writePoints(onThis(t.map) ? t.points.map(fix) : t.points),
							...(t.kind ? { kind: t.kind } : {}),
							...(t.name ? { name: t.name } : {}),
							...(t.fromText ? { from: t.fromText } : {}),
							...(t.toText ? { to: t.toText } : {}),
						}));
					}
					if (hasPin && e.position) {
						if ("custom_coordinates_x" in front) {
							front.custom_coordinates_x = round2(Number(front.custom_coordinates_x) * sx + dx);
							// Charted Roots counts y from the bottom: scaling keeps that, a shift reverses.
							front.custom_coordinates_y = round2(Number(front.custom_coordinates_y) * sy - dy);
						} else {
							const k = aliases.position.find((a) => a in front) ?? plugin.fieldName("position");
							front[k] = fix(e.position);
						}
					}
				});
				notes++;
			}
			// The map note's own drawings (sticky notes, arrows), and its new size.
			const mf = plugin.app.vault.getAbstractFileByPath(mapKey);
			if (mf instanceof TFile) {
				await plugin.editFrontmatter(mf, (front) => {
					if (Array.isArray(front.annotations)) {
						front.annotations = (front.annotations as Record<string, unknown>[]).map((a) => (typeof a?.points === "string" ? { ...a, points: writePoints(readPoints(a.points).map(fix)) } : a));
					}
					// Map making's land cover, names and markers.
					const move = (v: unknown) => (typeof v === "string" ? writePoints(readPoints(v).map(fix)) : v);
					for (const key of ["land-cover", "map-labels", "markers"]) {
						if (!Array.isArray(front[key])) continue;
						front[key] = (front[key] as Record<string, unknown>[]).map((a) => (a && typeof a === "object" ? { ...a, ...("points" in a ? { points: move(a.points) } : {}), ...("at" in a ? { at: move(a.at) } : {}), ...(Array.isArray(a.holes) ? { holes: a.holes.map(move) } : {}) } : a));
					}
					if (newSize) front["image-size"] = newSize;
				});
			}
		});
		new Notice(`Moved the pins and areas of ${notes} note${notes === 1 ? "" : "s"} to fit ${mapEntity.name}'s new image.`);
	}

/**
 * A note's own list of areas or routes, entry by entry as written (every key kept), with the map each is on and
 * whether the index counts it, the same way the index reads them. Undefined for the older one-area forms.
 * Edits start from this, not from the index: the index can still hold the note as it was before the last write.
 */
function writtenShapes(plugin: UniverseViewPlugin, raw: unknown, sourcePath: string, minPoints: number): { entry: Record<string, unknown>; map: string; counted: boolean }[] | undefined {
	if (!Array.isArray(raw) || !raw.length || !raw.every((x) => x && typeof x === "object" && !Array.isArray(x))) return undefined;
	return (raw as Record<string, unknown>[]).map((o) => {
		let map = "*";
		if (typeof o.map === "string" && o.map.trim()) {
			const s = o.map.replace(/^\[\[|\]\]$/g, "").trim();
			if (s.toLowerCase() === "world") map = "world";
			else {
				const ref = plugin.index.resolveLink(s, sourcePath);
				if (ref.resolved) map = ref.key;
			}
		}
		return { entry: { ...o }, map, counted: readPoints(o.points ?? o.area ?? o.polygon ?? o.path ?? o.line).length >= minPoints };
	});
}

/**
	 * Borders that change over time. `change`: from `date` on, this area has new borders. The area as it
	 * is now ends at that date, and a copy starting then is added (returned as its number on this map)
	 * to be reshaped. `dates`: when this one area applies, written as `from:` and `to:` (empty clears).
	 */
export async function shapeDates(plugin: UniverseViewPlugin, key: string, mapKey: string, n: number, how: { change: string; until?: string } | { dates: [string, string] }): Promise<number | undefined> {
		const file = plugin.app.vault.getAbstractFileByPath(key);
		const entity = plugin.index.get(key);
		if (!(file instanceof TFile) || !entity) return undefined;
		const mapRef = mapKey === WORLD_MAP ? "world" : `[[${plugin.index.get(mapKey)?.name ?? mapKey}]]`;
		let added: number | undefined;
		await plugin.editFrontmatter(file, (front) => {
			const field = ["territory", "territories", "borders"].find((k) => k in front) ?? "territory";
			const written = writtenShapes(plugin, front[field], key, 3);
			const here = mapKey === WORLD_MAP ? "world" : mapKey;
			const list: Record<string, unknown>[] = written ? written.map((w) => w.entry) : entity.territories.map((t) => ({
				map: t.map === "world" ? "world" : t.map === "*" ? mapRef : `[[${plugin.index.get(t.map)?.name ?? t.map}]]`,
				points: writePoints(t.points),
				...(t.kind ? { kind: t.kind } : {}),
				...(t.name ? { name: t.name } : {}),
				...(t.fromText ? { from: t.fromText } : {}),
				...(t.toText ? { to: t.toText } : {}),
			}));
			const onMap = written
				? written.map((w, i) => ({ w, i })).filter(({ w }) => w.counted && (w.map === here || w.map === "*"))
				: list.map((t, i) => ({ t, i })).filter(({ t }) => t.map === mapRef || (mapKey === WORLD_MAP && t.map === "world"));
			const at = onMap[n]?.i;
			if (at === undefined) return;
			if ("change" in how) {
				const until = how.until ? plugin.parseDate(how.until, entity.calendar) : null;
				// The area as the index reads it, by its number on this map (`at` counts the written list).
				const end = entity.territories.filter((t) => t.map === here || t.map === "*")[n]?.to?.end;
				const { kept, next, back } = changedBorders(list[at], how.change, how.until, !until || end === undefined || end > until.end);
				list[at] = kept;
				list.push(next, ...(back ? [back] : []));
				added = onMap.length;
			} else {
				const [from, to] = how.dates.map((d) => d.trim());
				const next: Record<string, unknown> = { ...list[at] };
				delete next.from;
				delete next.to;
				if (from) next.from = from;
				if (to) next.to = to;
				list[at] = next;
			}
			front[field] = list;
		}, "change" in how ? `${entity.name}: new borders from ${how.change}${how.until ? ` to ${how.until}` : ""}` : `${entity.name}: dates of an area`);
		return added;
	}

/**
	 * Adds, replaces (index) or removes (points null) one painted area or drawn route in a note's
	 * `territory` / `routes` list. Shapes are stored as `{ map, points: "x,y x,y …", kind? }` so several
	 * maps and islands fit in one note.
	 */
export async function saveShapes(plugin: UniverseViewPlugin, what: "territory" | "route", key: string, mapKey: string, index: number | number[] | null, points: [number, number][] | null, more: [number, number][][] = [], kind?: string, exact = false, outright = false) {
		const file = plugin.app.vault.getAbstractFileByPath(key);
		if (!(file instanceof TFile)) return;
		const mapRef = mapKey === WORLD_MAP ? "world" : `[[${plugin.index.get(mapKey)?.name ?? mapKey}]]`;
		const names = what === "territory" ? ["territory", "territories", "borders"] : ["routes", "route", "roads"];
		let label = points === null ? (Array.isArray(index) ? `Delete ${index.length} ${what === "territory" ? "areas" : "routes"}` : `Delete a ${what}`) + (outright ? " (outright)" : "") : index === null ? `Add a ${what}` : `Edit a ${what}`;
		// With the clock set, an outline edit is written from that day (time design, step 2).
		const pen = what === "territory" && !outright ? penOf(plugin, plugin.index.get(key)?.calendar) : undefined;
		let step: PenStep = "edit";
		// Numbered the way the map numbers them (`areasHere`).
		const here = mapKey === WORLD_MAP ? "world" : mapKey;
		const areasOnMap = what === "territory" ? plugin.index.get(key)?.territories.filter((x) => x.map === here || x.map === "*") ?? [] : [];
		if (pen && typeof index === "number") {
			const t = areasOnMap[index];
			step = penStep({ fromDay: t?.from?.start, fromText: t?.fromText }, pen, points === null);
			if (step === "fork") label = `New outline from ${pen.text}`;
			if (step === "end") label = `End an area at ${pen.text}`;
		}
		await plugin.editFrontmatter(file, (front) => {
			const field = names.find((k) => k in front) ?? names[0];
			const raw = front[field];
			// Normalise whatever was there into the list form.
			let list: Record<string, unknown>[] = [];
			const entity = plugin.index.get(key);
			const written = writtenShapes(plugin, raw, key, what === "territory" ? 3 : 2);
			if (written) list = written.map((w) => w.entry);
			else if (entity) {
				list = (what === "territory" ? entity.territories : entity.routes).map((t) => ({
					map: t.map === "world" ? "world" : t.map === "*" ? mapRef : `[[${plugin.index.get(t.map)?.name ?? t.map}]]`,
					points: writePoints(t.points),
					...(t.kind ? { kind: t.kind } : {}),
					...(t.name ? { name: t.name } : {}),
					// Borders that change over time keep their dates.
					...(t.fromText ? { from: t.fromText } : {}),
					...(t.toText ? { to: t.toText } : {}),
				}));
			} else if (Array.isArray(raw)) list = raw as Record<string, unknown>[];
			// `index` counts only this map's shapes, as the map view numbers them.
			const onMap = written
				? written.map((w, i) => ({ t: w.entry, w, i })).filter(({ w }) => w.counted && (w.map === here || w.map === "*"))
				: list.map((t, i) => ({ t, i })).filter(({ t }) => t.map === mapRef || (mapKey === WORLD_MAP && t.map === "world"));
			let at = index === null || Array.isArray(index) ? -1 : onMap[index]?.i ?? -1;
			// Already forked at this date (a tool still holds the old outline's number): the edit goes to the outline that starts then.
			if (pen && at >= 0 && step !== "edit" && step !== "delete" && asText(list[at].to ?? "").trim() === pen.text.trim()) {
				const next = onMap.find(({ t }) => asText(t.from ?? "").trim() === pen.text.trim());
				if (next) {
					at = next.i;
					step = points === null ? "delete" : "edit";
				}
			}
			// Other lands on this map, for closing the gaps a new border leaves: those drawn on the pen's day, or with no pen, those with no dates.
			const there = (t: Territory) => (pen ? areaAt(t, pen.day) : !t.fromText && !t.toText);
			const neighbours = what === "territory" && points ? plugin.index.all().filter((x) => x.key !== key).flatMap((x) => x.territories.filter((t) => (t.map === mapKey || t.map === "*") && there(t) && t.points.length >= 3).map((t) => t.points)) : [];
			const span = (() => {
				let [a, b, c, d] = [Infinity, Infinity, -Infinity, -Infinity];
				for (const r of neighbours) for (const [x, y] of r) [a, b, c, d] = [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)];
				return Number.isFinite(a) ? Math.max(c - a, d - b) : 0;
			})();
			const entry = (pts: [number, number][], keepFrom?: Record<string, unknown>) => {
				// A territory is always saved sound: whatever drew it, no spikes or loops get written, and no
				// small gaps left enclosed between it and its neighbours (they join it).
				const sound = what === "territory" && !exact ? absorbGaps(untangle(pts), neighbours, (span * 0.015) ** 2) : pts;
				// The area keeps everything else written on it (name, dates, any key of the user's own).
				const e: Record<string, unknown> = { ...keepFrom };
				for (const k of ["area", "polygon", "path", "line"]) delete e[k];
				e.map = mapRef;
				e.points = writePoints(sound.map(([a, b]) => [round2(a), round2(b)] as [number, number]));
				const k = kind ?? keepFrom?.kind;
				if (k) e.kind = k;
				return e;
			};
			if (points === null && Array.isArray(index)) {
				// Several at once, from the back so the positions stay right.
				const ats = index.map((n) => onMap[n]?.i ?? -1).filter((i) => i >= 0).sort((a, b) => b - a);
				for (const i of ats) {
					if (!pen) {
						list.splice(i, 1);
						continue;
					}
					// At a date, only the areas showing then go, and they keep their past.
					const t = areasOnMap[onMap.findIndex((o) => o.i === i)];
					if (t && areaAt(t, pen.day)) list = applyPen(list, i, penStep({ fromDay: t.from?.start, fromText: t.fromText }, pen, true), pen.before ?? pen.text).list;
				}
			} else if (points === null) {
				// "to:" counts its own day or year, so an area ended at a date is written to the day before.
				if (at >= 0) list = applyPen(list, at, step === "edit" ? "delete" : step, pen?.before ?? pen?.text ?? "").list;
			} else {
				if (at >= 0 && step === "fork" && pen) ({ list, at } = applyPen(list, at, "fork", pen.text));
				if (at >= 0) list[at] = entry(points, list[at]);
				// A new area drawn at a date starts then.
				else list.push(entry(points, pen ? { from: pen.text } : undefined));
			}
			// Extra areas (islands of one fill, pieces a brush left apart) are saved in the same write: the
			// index hasn't caught up between writes. Pieces of an area being edited keep its dates.
			const from = at >= 0 && points !== null ? list[at] : pen && points !== null ? { from: pen.text } : undefined;
			for (const pts of more) list.push(entry(pts, from));
			if (list.length) front[field] = list;
			else delete front[field];
		}, label);
		if (pen && step === "fork") new Notice(`New outline from ${pen.text}; the one before ends there. Turn on "Every era" (or hold Alt) to change it in every era.`);
		if (pen && step === "end") new Notice(`The area is gone from ${pen.text}; it stays before then. Turn on "Every era" (or hold Alt) to delete it outright.`);
		// A land drawn or redrawn inside another: file it there.
		if (what === "territory" && points) syncAfterMapEdit(plugin, key, mapKey);
	}

/** Adds areas to a note on one map, first removing its other areas there when `replace` is set. */
export async function setAreas(plugin: UniverseViewPlugin, key: string, mapKey: string, rings: [number, number][][], replace: boolean) {
		const file = plugin.app.vault.getAbstractFileByPath(key);
		if (!(file instanceof TFile) || !rings.length) return;
		const name = mapKey === WORLD_MAP ? "world" : plugin.index.get(mapKey)?.name ?? mapKey;
		const mapRef = mapKey === WORLD_MAP ? "world" : `[[${name}]]`;
		await plugin.editFrontmatter(file, (front) => {
			const field = ["territory", "territories", "borders"].find((k) => k in front) ?? "territory";
			let list = Array.isArray(front[field]) ? (front[field] as unknown[]) : front[field] ? [front[field]] : [];
			if (replace) {
				list = list.filter((t) => {
					const m = t && typeof t === "object" ? asText((t as Record<string, unknown>).map ?? "") : "";
					return m.replace(/^\[\[|\]\]$/g, "").toLowerCase() !== name.toLowerCase();
				});
			}
			for (const r of rings) list.push({ map: mapRef, points: writePoints(r.map(([a, b]) => [round2(a), round2(b)] as [number, number])) });
			front[field] = list;
		}, `Borders for ${file.basename}`);
	}

/** Takes a place's pin off the map (every way a pin is written); the note stays, and Undo puts it back. */
export async function removePin(plugin: UniverseViewPlugin, key: string) {
		const file = plugin.app.vault.getAbstractFileByPath(key);
		const e = plugin.index.get(key);
		if (!(file instanceof TFile) || !e) return;
		const pinKeys = ["position", "map-position", "pos", "xy", "coordinates", "coords", "latlng", "lat-lng", "custom_coordinates", "custom_coordinates_x", "custom_coordinates_y", "custom_coordinates_map", "coordinates_lat", "coordinates_long"];
		const aliases = buildFieldAliases(plugin.settings.fieldAliases);
		await plugin.editFrontmatter(file, (fm) => {
			for (const k of [...pinKeys, ...aliases.position, ...aliases.coordinates]) delete fm[k];
		}, `Removed ${e.name}'s pin`);
		new Notice(`Removed ${e.name}'s pin. Undo${keyNote(plugin, "undo")} puts it back.`);
	}

/**
 * DELETES one area of a note on a map, at once, whatever the story clock says: the row is gone, with its dates, as if
 * it was never drawn. Undo puts it back. (To stop it existing from a date, End it instead; see `endArea`.)
 */
export async function deleteArea(plugin: UniverseViewPlugin, key: string, mapKey: string, n: number) {
		const name = plugin.index.get(key)?.name ?? "it";
		await plugin.saveShapes("territory", key, mapKey, n, null, [], undefined, false, true);
		new Notice(`Deleted an area of ${name}, with its dates. Undo${keyNote(plugin, "undo")} puts it back.`);
	}

/**
	 * A new land under another: a tier smaller (a duchy's county, a region's sub-region), under it,
	 * and filed inside its folder note (made one if it isn't yet, unless new notes go in type folders).
	 */
export async function createChildLand(plugin: UniverseViewPlugin, parentKey: string, name: string, open = true, extra: Record<string, unknown> = {}): Promise<TFile | undefined> {
		const parent = plugin.index.get(parentKey);
		const parentFile = plugin.app.vault.getAbstractFileByPath(parentKey);
		if (!parent || !(parentFile instanceof TFile)) return undefined;
		const node = plugin.realms().nodes.get(parentKey);
		const region = node?.nature === "region";
		const tier = String(Math.min(6, Math.max(2, Math.round(node && node.rank < 9 ? node.rank : 3) + 1)));
		const fm: Record<string, unknown> = {
			tags: choiceTags({ nature: region ? "region" : "realm", tier, settlement: "City", landform: "", size: "" }),
		};
		fm[region ? "located-in" : "under"] = plugin.wikilink(parent.key);
		let folder = plugin.settings.newNoteFolders.place ?? "";
		if ((plugin.settings.placeNewNotes ?? "parent") !== "off") {
			const file = isFolderNote(parentFile) ? parentFile : await makeFolderNote(plugin, parentFile).catch(() => undefined);
			folder = file?.parent?.path ?? parentFile.parent?.path ?? folder;
		}
		const file = await plugin.createEntityNote(name.replace(/[\\/:*?"<>|#^[\]]/g, "-"), folder, { ...fm, ...extra }, "place", open);
		new Notice(`Made ${name} inside ${parent.name}.`);
		return file;
	}

/** A new realm made from the map (its land palette): a top realm, or a land under `parentKey`, in its colour, not opened. */
export async function createLand(plugin: UniverseViewPlugin, name: string, color: string, parentKey?: string): Promise<TFile | undefined> {
		const extra = { [plugin.fieldName("color")]: color };
		if (parentKey) return plugin.createChildLand(parentKey, name, false, extra);
		const fm = { tags: choiceTags({ nature: "realm", tier: "2", settlement: "City", landform: "", size: "" }), ...extra };
		const file = await plugin.createEntityNote(name.replace(/[\\/:*?"<>|#^[\]]/g, "-"), plugin.settings.newNoteFolders.place ?? "", fm, "place", false);
		new Notice(`Made ${name}. Paint its land.`);
		return file;
	}

/** Cuts one of a note's areas in two: it keeps one part, a new land under it takes the other. */
export async function splitLand(plugin: UniverseViewPlugin, parentKey: string, mapKey: string, n: number, keep: [number, number][], piece: [number, number][], name: string) {
		const parent = plugin.index.get(parentKey);
		if (!parent) return;
		// The parent's shape first, while it's still where the index knows it (it may move into a folder of its own next).
		await plugin.saveTerritory(parentKey, mapKey, n, keep);
		const file = await plugin.createChildLand(parentKey, name);
		if (!file) return;
		await plugin.saveTerritory(file.path, mapKey, null, piece);
		new Notice(`Split ${name} off ${parent.name}. Zoomed out it shows as part of ${parent.name}; zoom in or click it to see it apart.`);
	}

/** Sets the dates of several areas of one note on a map at once (a handover moves two), in one write. Empty clears. */
export async function areaDates(plugin: UniverseViewPlugin, key: string, mapKey: string, changes: { n: number; from: string; to: string }[], label: string) {
	const file = plugin.app.vault.getAbstractFileByPath(key);
	const entity = plugin.index.get(key);
	if (!(file instanceof TFile) || !entity || !changes.length) return;
	const here = mapKey === WORLD_MAP ? "world" : mapKey;
	await plugin.editFrontmatter(file, (front) => {
		const field = ["territory", "territories", "borders"].find((k) => k in front) ?? "territory";
		const mapRef = mapKey === WORLD_MAP ? "world" : `[[${plugin.index.get(mapKey)?.name ?? mapKey}]]`;
		let n = 0;
		front[field] = entity.territories.map((t) => {
			const row: Record<string, unknown> = {
				map: t.map === "world" ? "world" : t.map === "*" ? mapRef : `[[${plugin.index.get(t.map)?.name ?? t.map}]]`,
				points: writePoints(t.points),
				...(t.kind ? { kind: t.kind } : {}),
				...(t.name ? { name: t.name } : {}),
				...(t.fromText ? { from: t.fromText } : {}),
				...(t.toText ? { to: t.toText } : {}),
			};
			// Numbered the way the map numbers them (`areasHere`).
			const c = t.map === here || t.map === "*" ? changes.find((x) => x.n === n++) : undefined;
			if (c) {
				delete row.from;
				delete row.to;
				if (c.from.trim()) row.from = c.from.trim();
				if (c.to.trim()) row.to = c.to.trim();
			}
			return row;
		});
	}, label);
}

/** Ends ground a realm held for a while (`occupied-areas:`, by position) at a date: the peace, or the day it was given up. */
export async function endFronts(plugin: UniverseViewPlugin, key: string, indexes: number[], to: string) {
	const file = plugin.app.vault.getAbstractFileByPath(key);
	if (!(file instanceof TFile) || !indexes.length) return;
	await plugin.editFrontmatter(file, (front) => {
		const list = Array.isArray(front["occupied-areas"]) ? (front["occupied-areas"] as unknown[]) : [];
		front["occupied-areas"] = list.map((a, i) => (indexes.includes(i) && a && typeof a === "object" ? { ...(a as Record<string, unknown>), to } : a));
	}, "End occupied ground");
}

/** Keeps ground a realm holds for a while, drawn apart from its borders. */
export async function saveFront(plugin: UniverseViewPlugin, key: string, mapKey: string, points: [number, number][], from: string, to: string) {
		const file = plugin.app.vault.getAbstractFileByPath(key);
		if (!(file instanceof TFile)) return;
		const map = mapKey === WORLD_MAP ? "world" : `[[${plugin.index.get(mapKey)?.name ?? mapKey}]]`;
		await plugin.editFrontmatter(file, (front) => {
			const list = Array.isArray(front["occupied-areas"]) ? (front["occupied-areas"] as unknown[]) : [];
			front["occupied-areas"] = [...list, { map, points: writePoints(points), ...(from ? { from } : {}), ...(to ? { to } : {}) }];
		}, "Occupied area");
	}

export async function deleteFront(plugin: UniverseViewPlugin, key: string, index: number) {
		const file = plugin.app.vault.getAbstractFileByPath(key);
		if (!(file instanceof TFile)) return;
		await plugin.editFrontmatter(file, (front) => {
			const list = Array.isArray(front["occupied-areas"]) ? (front["occupied-areas"] as unknown[]).filter((_, i) => i !== index) : [];
			if (list.length) front["occupied-areas"] = list;
			else delete front["occupied-areas"];
		}, "Delete an occupied area");
	}
