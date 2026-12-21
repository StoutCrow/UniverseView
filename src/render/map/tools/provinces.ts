import { landKinds } from "../../../import/fieldschema";
/** Paint mode (spec 6): give whole lands to a holder, at the story clock's date, one undo step a stroke. */
import * as L from "leaflet";
import { Notice, TFile } from "obsidian";
import { bucketLands, landsInLasso, landsUnderBrush, planPaint, type PaintArea } from "../../../index/paintplan";
import { landAt } from "../../../index/mapmaking";
import { paintBelief, SHARE_LABEL, SHARES, type Share } from "../../../index/belief";
import { groupKind } from "../../houses";
import { changeEventFor, changeRows, endOccupied, mergeOccupied } from "../../../index/borderchange";
import { nameAt } from "../../../index/renames";
import { settingWords } from "../../../index/worldsetting";
import { writeBorderChange } from "../../../ui/borderwrite";
import { isWar, occupationsByLand, sidesOf, victorOf, warOf, warSpan } from "../../../index/wars";
import { areaAt } from "../../../index/outlines";
import { peaceDefault, peacePlan, type PeaceChoice, type Running } from "../../../index/peace";
import { formatDay } from "../../../dates/parser";
import { areaShares } from "../territories";
import { drawOccupation } from "../occupation";
import { oneEach } from "../../../index/mapmodes";
import type { Kind } from "../../../ui/soundvoices";
import { toolSheet } from "../../../ui/toolsheet";
import { newOwnerSheet } from "../../../ui/territoryactions";
import { panelSection, panelSlider, panelTile, panelRow } from "../../../ui/toolpanel";
import type { Entity } from "../../../types";
import { el, entityColor } from "../../common";
import { nextLandColour } from "../../landpalette";
import type { MapTool, ModeHost } from "../modehost";
import type { MapRenderer } from "../renderer";

export type Brushwork = "brush" | "bucket" | "lasso" | "eraser" | "dropper";

const TOOLS: { id: Brushwork; key: string; icon: string; label: string; hint: string }[] = [
	{ id: "brush", key: "b", icon: "brush", label: "Brush", hint: "Drag over lands" },
	{ id: "bucket", key: "f", icon: "paint-bucket", label: "Bucket", hint: "A land and its joined neighbours with the same holder" },
	{ id: "lasso", key: "l", icon: "lasso", label: "Lasso", hint: "Circle many lands" },
	{ id: "eraser", key: "e", icon: "eraser", label: "Eraser", hint: "Give lands to no one" },
	{ id: "dropper", key: "i", icon: "pipette", label: "Eyedropper", hint: "Take the holder of the land you click" },
];

/** What Paint keeps between visits: it lives as long as the map view. */
export interface PaintState {
	tool: Brushwork;
	/** Whole lands (who holds them) or a freeform area of the holder's own. */
	target: "lands" | "area";
	owner?: string;
	recent: string[];
	size: number;
	occupy: boolean;
	/** The event changes at `day` go in. */
	event?: { day: number; path: string };
	/** Culture and faith modes: the group painted and how much of the people it is. */
	belief?: string;
	share?: Share;
	/** The war picked: occupations painted go on its note, and the strip marks its battles. */
	war?: string;
}

export function paintTool(host: ModeHost): MapTool & { state: PaintState } {
	const state: PaintState = { tool: "brush", target: "lands", recent: [], size: 18, occupy: false };
	let panel: HTMLElement | undefined;
	/** The map mode the panel was built for: people (culture, faith) or holders. */
	let builtFor: "culture" | "faith" | undefined;
	let preview: L.LayerGroup | undefined;
	const plugin = host.env.plugin;
	const redraw = () => host.show("paint");

	/** The brush's sounds: on or off as picked in the panel, else as the sound settings are. */
	const loudNow = () => plugin.settings.paintSounds ?? (!!plugin.settings.soundInterface || plugin.sounds.current() !== undefined);
	let heard = 0;
	const sound = (kind: Kind) => {
		// A fast sweep takes many lands at once: their ticks are spaced out.
		if (!loudNow() || (kind === "tick" && performance.now() - heard < 40)) return;
		heard = performance.now();
		plugin.sounds.cue(kind, true);
	};

	/** "culture" or "faith" while the map is in that mode: the brush then paints people, not holders. */
	const belief = () => {
		const mode = host.env.renderer()?.options.paint;
		return mode === "culture" || mode === "faith" ? mode : undefined;
	};
	/** The biggest group of a smallest area, for the eyedropper and the bucket. */
	const peopleOf = (k: string) => {
		const mr = host.env.renderer();
		const a = mr?.areaPolys.find((x) => x.owner === k);
		return mr && a ? areaShares(mr, a.owner, a.chain)[0]?.group?.key : undefined;
	};

	/** Writes a stroke of people onto the lands' notes, and into an event when it has a date. */
	const commitBelief = async (touched: string[], to: string | undefined, mode: "culture" | "faith") => {
		const day = host.day();
		const idx = plugin.index;
		const nameOf = (k: string) => idx.get(k)?.name ?? k;
		const cal = plugin.calendars.get(host.env.calendar());
		const share = state.share ?? "all";
		const lands = [...new Set(touched)];
		if (!lands.length) return;
		const name = to ? nameOf(to) : undefined;
		const label = `Paint ${listed(lands.map(nameOf))}: ${name ?? `no ${mode}`}`;
		const dated: string[] = [];
		/** What a land with no list of its own takes from the land around it: a part-share stroke keeps those people. */
		const inherited = (key: string): unknown => {
			const mr = host.env.renderer();
			const area = mr?.areaPolys.find((a) => a.owner === key);
			const holder = mr?.realmTree?.nodes.get(key)?.holder?.key;
			for (const above of [...[...(area?.chain ?? [])].reverse(), ...(holder ? [holder] : [])]) {
				const file = above === key ? null : plugin.app.vault.getAbstractFileByPath(above);
				const fm = file instanceof TFile ? plugin.app.metadataCache.getFileCache(file)?.frontmatter : undefined;
				const list: unknown = fm?.[mode] ?? (mode === "faith" ? fm?.religion : undefined);
				if (list !== undefined) return list;
			}
			return undefined;
		};
		const write = async () => {
			for (const key of lands) {
				const file = plugin.app.vault.getAbstractFileByPath(key);
				if (!(file instanceof TFile)) continue;
				await plugin.editFrontmatter(file, (fm) => {
					const prop = mode === "faith" && fm.faith === undefined && fm.religion !== undefined ? "religion" : mode;
					const next = paintBelief(fm[prop] ?? (name && share !== "all" ? inherited(key) : undefined), { name, share, day, on: day === undefined ? undefined : host.dayText(day), parse: (t) => plugin.parseDate(t, cal.id) ?? undefined, write: (d) => formatDay(d, cal) });
					if (next === "dated") dated.push(nameOf(key));
					else if (next.length) fm[prop] = next;
					else delete fm[prop];
				});
			}
		};
		const done = () => {
			if (dated.length) new Notice(`${listed(dated)} changes over time. Pick a date to paint ${dated.length === 1 ? "it" : "them"}.`);
			preview?.clearLayers();
			paintEventPicker();
		};
		if (day === undefined || !name) {
			await plugin.undoGroup(label, write);
			return done();
		}
		const title = `${name} ${mode === "faith" ? "spreads to" : "settles"} ${listed(lands.map(nameOf))}`;
		return withEvent(day, title, async (file, named) => {
			await plugin.undoGroup(label, async () => {
				await write();
				const ev = file ?? (await writeBorderChange(plugin, { rows: [], dateText: host.dayText(day), reason: "other", title: named }));
				await plugin.editFrontmatter(ev, (fm) => {
					const add = (prop: string, keys: string[]) => {
						if (!keys.length) return;
						const had = (Array.isArray(fm[prop]) ? fm[prop] : fm[prop] ? [fm[prop]] : []) as string[];
						fm[prop] = [...new Set([...had, ...keys.map((k) => plugin.wikilink(k))])];
					};
					// Places go under places; the people, and lands that are realms, under participants.
					add("places", lands.filter((k) => idx.get(k)?.type === "place"));
					add("participants", [...(to ? [to] : []), ...lands.filter((k) => idx.get(k)?.type !== "place")]);
				});
				state.event = { day, path: ev.path };
			});
			done();
		});
	};

	/** The bottom lands drawn here: those with no land of their own under them on this map. Geography isn't held. */
	const provinces = (mr: MapRenderer): PaintArea[] => {
		const tree = plugin.realms(host.day());
		const drawn = new Set(mr.drawnAreas.map((a) => a.key));
		return mr.drawnAreas
			.filter((a) => {
				// People live everywhere: a land with lands of its own still has its heartland to paint (the smallest at a point wins).
				if (belief()) return true;
				const node = tree.nodes.get(a.key);
				return node?.nature !== "region" && !node?.children.some((c) => drawn.has(c));
			})
			.map((a) => ({ key: a.key, ring: a.points }));
	};
	const holderOf = () => {
		const tree = plugin.realms(host.day());
		return (k: string) => tree.nodes.get(k)?.under;
	};

	/** Each held land washed in its holder's colour, so a stroke shows whatever the map is zoomed to. */
	const wash = () => {
		const mr = host.env.renderer();
		if (!mr || !preview) return;
		preview.clearLayers();
		// The map's own colours already show the people.
		if (belief()) return;
		const holder = holderOf();
		for (const a of provinces(mr)) {
			const h = plugin.index.get(holder(a.key) ?? "");
			if (h) shade(mr, a, entityColor(plugin, h), "uv-paint-wash");
		}
	};
	const shade = (mr: MapRenderer, a: PaintArea, color: string, cls: string) => {
		if (!preview) return;
		const poly = L.polygon(a.ring.map((p) => mr.pointToLatLng(p)), { className: cls, interactive: false }).addTo(preview);
		(poly.getElement() as HTMLElement | undefined)?.style.setProperty("--terr-color", color);
	};

	const eventsOn = (day: number) => plugin.index.all("event").filter((e) => e.start?.start === day);

	const paintEventPicker = () => {
		host.eventSlot.empty();
		const day = host.day();
		if (day === undefined) return;
		const into = changeEventFor(plugin.index.all("event"), state.event?.day === day ? state.event.path : undefined, day);
		if (into) state.event = { day, path: into };
		else if (state.event && state.event.day !== day) state.event = undefined;
		el("span", { text: "into " }, host.eventSlot);
		const sel = el("select", { cls: "dropdown", attr: { "aria-label": "Event the change goes in" } }, host.eventSlot);
		el("option", { attr: { value: "" }, text: "a new event" }, sel);
		const events = eventsOn(day);
		for (const e of events) el("option", { attr: { value: e.path }, text: e.name }, sel);
		if (state.event && !events.some((e) => e.path === state.event!.path)) el("option", { attr: { value: state.event.path }, text: state.event.path.replace(/^.*\/|\.md$/g, "") }, sel);
		sel.value = state.event?.path ?? "";
		sel.addEventListener("change", () => (state.event = sel.value ? { day, path: sel.value } : undefined));
	};

	/** Writes one stroke: every land in one undo step. `to` undefined gives the lands to no one. */
	const commit = async (touched: string[], to: string | undefined) => {
		const mode = belief();
		if (mode) return commitBelief(touched, to, mode);
		const day = host.day();
		const idx = plugin.index;
		const nameOf = (k: string) => idx.get(k)?.name ?? k;
		const lands = [...new Set(touched)];
		if (!lands.length) return;
		const done = () => {
			wash();
			paintEventPicker();
		};
		if (state.occupy) {
			if (day === undefined) return void new Notice("Occupation needs a date: set the story clock first.");
			const on = host.dayText(day);
			if (!to) {
				const holding = idx.all("event").filter((e) => e.occupied?.some((o) => lands.includes(o.land.key) && (o.from?.start ?? e.start?.start ?? -Infinity) <= day && (o.to?.end ?? e.end?.end ?? Infinity) >= day));
				if (!holding.length) return;
				await plugin.undoGroup(`End occupation: ${lands.map(nameOf).join(", ")}`, async () => {
					for (const ev of holding) {
						const file = plugin.app.vault.getAbstractFileByPath(ev.path);
						if (file instanceof TFile) await plugin.editFrontmatter(file, (fm) => {
							const left = endOccupied(fm.occupied, lands.map(nameOf), on);
							if (left) fm.occupied = left;
							else delete fm.occupied;
						});
					}
				});
				return done();
			}
			const held = lands.filter((l) => l !== to);
			// A war is picked: the occupation goes on its note, so it lasts until the war ends unless ended sooner.
			const war = state.war ? plugin.app.vault.getAbstractFileByPath(state.war) : undefined;
			if (war instanceof TFile) {
				await plugin.undoGroup(`Occupy: ${held.map(nameOf).join(", ")}`, async () => {
					await plugin.editFrontmatter(war, (fm) => (fm.occupied = mergeOccupied(fm.occupied, held.map(nameOf), nameOf(to), on)));
				});
				return done();
			}
			return withEvent(day, `${nameOf(to)} occupies ${listed(held.map(nameOf))}`, async (file, title) => {
				await plugin.undoGroup(`Occupy: ${held.map(nameOf).join(", ")}`, async () => {
					const ev = file ?? (await writeBorderChange(plugin, { rows: [], dateText: on, reason: "other", title }));
					await plugin.editFrontmatter(ev, (fm) => (fm.occupied = mergeOccupied(fm.occupied, held.map(nameOf), nameOf(to), on)));
					state.event = { day, path: ev.path };
				});
				done();
			});
		}
		const now = holderOf();
		const moved = new Set(idx.all("event").flatMap((e) => (e.start ? (e.transfers ?? []).map((t) => t.land.key) : [])));
		const plan = planPaint({ lands, to, day, holderOf: now, hasHistory: (k) => moved.has(k) });
		if (plan.circular.length) new Notice(`${listed(plan.circular.map(nameOf))} can't be given to ${nameOf(to!)}, which sits under it.`);
		if (plan.dated.length) new Notice(`${listed(plan.dated.map(nameOf))} changes hands over time. Pick a date to paint ${plan.dated.length === 1 ? "it" : "them"}.`);
		if (!plan.lands.length) return done();
		const label = `Paint ${listed(plan.lands.map(nameOf))} ${to ? `for ${nameOf(to)}` : "for no one"}`;
		if (day === undefined) {
			let left = 0;
			await plugin.undoGroup(label, async () => {
				for (const key of plan.lands) {
					const file = plugin.app.vault.getAbstractFileByPath(key);
					if (!(file instanceof TFile)) continue;
					const group = idx.get(key)?.type === "culture";
					await plugin.editFrontmatter(file, (fm) => {
						for (const k of ["liege-realm", "liege_realm", "part-of", "part_of", "overlord-realm", ...(group ? ["liege"] : [])]) delete fm[k];
						if (to) fm.under = plugin.wikilink(to);
						else {
							if (fm.under !== undefined) delete fm.under;
							else left++;
						}
					});
				}
			});
			if (left) new Notice(`${left === 1 ? "One land is" : `${left} lands are`} placed by folder or tags, not by "under": painting for no one can't move ${left === 1 ? "it" : "them"}.`);
			return done();
		}
		// What each land answered to the day before is what the change takes it from.
		const before = plugin.realms(day - 1);
		const from = plan.lands.map((k) => ({ name: nameOf(k), from: before.nodes.get(k)?.under ? nameOf(before.nodes.get(k)!.under!) : undefined }));
		const toName = to ? nameOf(to) : undefined;
		const rows = changeRows(from, toName);
		const undone = from.map((l) => l.name).filter((l) => !rows.some((r) => r.land === l));
		const title = `${listed(plan.lands.map(nameOf))} ${toName ? `to ${toName}` : "independent"}`;
		return withEvent(day, title, async (file, named) => {
			await plugin.undoGroup(label, async () => {
				const ev = await writeBorderChange(plugin, { rows, undone, dateText: host.dayText(day), reason: "other", file, title: named });
				state.event = { day, path: ev.path };
			});
			done();
		});
	};

	/** The event a dated change goes in: the one on the date line, else a new one named after the change. Never asks. */
	const withEvent = (day: number, title: string, write: (file: TFile | undefined, title: string) => Promise<void>) => {
		const path = changeEventFor(plugin.index.all("event"), state.event?.day === day ? state.event.path : undefined, day) ?? (state.event?.day === day ? state.event.path : undefined);
		const picked = path ? plugin.app.vault.getAbstractFileByPath(path) : undefined;
		let name = title;
		for (let n = 2; !picked && plugin.index.findByName(name); n++) name = `${title} (${n})`;
		void write(picked instanceof TFile ? picked : undefined, name)
			.then(() => {
				if (!(picked instanceof TFile)) new Notice(`Written into a new event: ${name}`);
			})
			.catch((err: Error) => new Notice(`Couldn't paint: ${err.message}`));
	};

	const useOwner = (key: string | undefined) => {
		if (belief()) state.belief = key;
		else state.owner = key;
		if (key && !belief()) state.recent = [key, ...state.recent.filter((k) => k !== key)].slice(0, 5);
		if (state.tool === "eraser" || state.tool === "dropper") state.tool = "brush";
		redraw();
	};

	/** Lands mode: the pointer paints; middle-drag pans; right-click picks the holder up. */
	const startLands = (mr: MapRenderer) => {
		const map = mr.map;
		if (!map || !mr.toolLayer) return;
		mr.beginMode("lands", () => undefined);
		preview = L.layerGroup().addTo(mr.toolLayer);
		mr.root.addClass("is-painting");
		map.dragging.disable();
		map.doubleClickZoom.disable();
		const box = map.getContainer();
		const stored = (ll: L.LatLng) => mr.fromLatLng(ll);
		let areas: PaintArea[] = [];
		let stroke: Set<string> | undefined;
		let loop: L.LatLng[] = [];
		let pan: { x: number; y: number } | undefined;
		let line: L.Polyline | undefined;
		const owner = () => (state.tool === "eraser" ? undefined : belief() ? state.belief : state.owner);
		const color = () => {
			const o = plugin.index.get(owner() ?? "");
			return o ? entityColor(plugin, o) : "var(--text-faint)";
		};
		const add = (keys: string[]) => {
			let more = false;
			for (const k of keys) {
				if (!stroke || stroke.has(k)) continue;
				stroke.add(k);
				more = true;
				for (const a of areas) if (a.key === k) shade(mr, a, color(), "uv-paint-stroke");
			}
			if (more) sound("tick");
		};
		const brushAt = (evt: PointerEvent) => {
			const p = map.mouseEventToContainerPoint(evt);
			const centre = stored(map.containerPointToLatLng(p));
			const edge = stored(map.containerPointToLatLng(L.point(p.x + state.size, p.y)));
			add(landsUnderBrush(areas, centre, Math.hypot(edge[0] - centre[0], edge[1] - centre[1])));
		};
		const dropAt = (evt: MouseEvent) => {
			const hit = landAt(stored(map.mouseEventToLatLng(evt)), provinces(mr));
			if (!hit) return;
			if (belief()) useOwner(peopleOf(hit));
			else useOwner(holderOf()(hit) ?? hit);
		};
		const down = (evt: PointerEvent) => {
			if ((evt.target as HTMLElement).closest(".leaflet-control")) return;
			box.focus();
			if (evt.button === 1) {
				pan = { x: evt.clientX, y: evt.clientY };
				return evt.preventDefault();
			}
			if (evt.button !== 0) return;
			if (state.tool === "dropper") return dropAt(evt);
			areas = provinces(mr);
			stroke = new Set();
			box.setPointerCapture(evt.pointerId);
			// Alt-drag paints no one, whatever tool is on.
			const hit = landAt(stored(map.mouseEventToLatLng(evt)), areas);
			if (state.tool === "bucket") {
				if (hit) add(bucketLands(areas, hit, belief() ? peopleOf : holderOf()));
			} else if (state.tool === "lasso") {
				loop = [map.mouseEventToLatLng(evt)];
				line = L.polyline(loop, { className: "uv-paint-loop", interactive: false }).addTo(preview!);
			} else brushAt(evt);
		};
		const move = (evt: PointerEvent) => {
			if (pan) {
				map.panBy([pan.x - evt.clientX, pan.y - evt.clientY], { animate: false });
				pan = { x: evt.clientX, y: evt.clientY };
			}
			if (!stroke) return;
			if (state.tool === "lasso") {
				loop.push(map.mouseEventToLatLng(evt));
				line?.setLatLngs(loop);
			} else if (state.tool !== "bucket") brushAt(evt);
		};
		const up = (evt: PointerEvent) => {
			pan = undefined;
			if (!stroke) return;
			if (state.tool === "lasso") {
				add(landsInLasso(areas, loop.map(stored)));
				line?.remove();
			}
			const lands = [...stroke];
			stroke = undefined;
			const to = evt.altKey ? undefined : owner();
			if (!to && state.tool !== "eraser" && !evt.altKey) {
				wash();
				return void new Notice("Pick who to paint for in the panel first.");
			}
			if (lands.length) sound(!to ? "back" : state.occupy && !belief() ? "pin" : "stroke");
			void commit(lands, to);
		};
		const menu = (evt: MouseEvent) => {
			evt.preventDefault();
			evt.stopPropagation();
			dropAt(evt);
		};
		const events = [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["contextmenu", menu]] as const;
		for (const [name, fn] of events) box.addEventListener(name, fn, true);
		mr.modeCleanup.push(() => {
			for (const [name, fn] of events) box.removeEventListener(name, fn, true);
			preview = undefined;
		});
		wash();
	};

	/** Area mode: the freeform tools, painting the holder's own outline. */
	const startArea = (mr: MapRenderer) => {
		if (state.tool === "eraser") return mr.startErase();
		if (!state.owner) return;
		const e = plugin.index.get(state.owner);
		if (!e) return;
		const area = mr.areasHere(e)[0];
		if (state.tool === "bucket") {
			if (mr.isImageMap) void mr.startFill(e.key, area?.n);
			else new Notice("The bucket fills up to a picture's borders: it needs a picture map.");
		} else if (state.occupy) mr.startPaint(e.key, true);
		else if (state.tool === "brush" && area) mr.startBrush(e.key, area.n);
		else mr.startPaint(e.key);
	};

	const start = () => {
		const mr = host.env.renderer();
		if (!mr) return;
		mr.endMode();
		if (state.target === "lands" || belief()) startLands(mr);
		else startArea(mr);
	};

	const fillList = (list: HTMLElement, query: string) => {
		list.empty();
		const q = query.trim().toLowerCase();
		const mr = host.env.renderer();
		const tree = plugin.realms(host.day());
		const row = (key: string | undefined, name: string, e?: Entity) => {
			const r = el("div", { cls: "uv-painter-row" + (state.owner === key ? " is-active" : "") }, list);
			if (e) {
				const sw = el("input", { cls: "uv-painter-dot", attr: { type: "color", "aria-label": `${name}'s colour` } }, r);
				sw.value = /^#[0-9a-f]{6}$/i.test(e.color ?? "") ? e.color! : "#888888";
				sw.style.setProperty("--dot", entityColor(plugin, e));
				sw.addEventListener("change", () => {
					const file = plugin.app.vault.getAbstractFileByPath(e.key);
					if (file instanceof TFile) void plugin.editFrontmatter(file, (f) => (f[plugin.fieldName("color")] = sw.value), `Recolour ${e.name}`);
				});
			} else el("span", { cls: "uv-painter-dot is-none" }, r);
			el("button", { cls: "uv-painter-name", text: name }, r).addEventListener("click", () => useOwner(key));
		};
		if (!q) row(undefined, "No one");
		const holds = (e: Entity) => !!tree.nodes.get(e.key)?.children.length || !!mr?.areasHere(e).length;
		const rank = (e: Entity) => {
			const i = state.recent.indexOf(e.key);
			return i >= 0 ? i - 10 : tree.nodes.get(e.key)?.children.length ? 0 : 1;
		};
		const all = plugin.index.all().filter((e) => (e.type === "culture" || e.type === "place") && tree.nodes.get(e.key)?.nature !== "region" && (q ? e.name.toLowerCase().includes(q) : holds(e) || state.recent.includes(e.key)));
		for (const e of oneEach(all.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name)), (x) => nameAt(x, host.day())).slice(0, 60)) row(e.key, nameAt(e, host.day()), e);
	};

	/** Wars going on at a day: the ones a change can belong to. */
	const warsAt = (day: number) => plugin.index.all("event").filter((e) => {
		const span = isWar(plugin.index, e) ? warSpan(plugin.index, e) : undefined;
		return !!span && span[0] <= day && day <= span[1];
	});

	/** At a date: which war occupations belong to, and making peace in it. */
	const warRow = (box: HTMLElement) => {
		const day = host.day();
		if (day === undefined) return;
		const wars = warsAt(day);
		const picked = state.war ? plugin.index.get(state.war) : undefined;
		if (picked && !wars.includes(picked)) wars.unshift(picked);
		if (!wars.length) return;
		const sel = el("select", { cls: "dropdown" }, panelRow(box, "War", "Occupations painted go on the war's note and last until it ends; the strip marks its battles"));
		el("option", { attr: { value: "" }, text: "None" }, sel);
		for (const w of wars) el("option", { attr: { value: w.key }, text: w.name }, sel);
		sel.value = picked?.key ?? "";
		sel.addEventListener("change", () => {
			state.war = sel.value || undefined;
			redraw();
		});
		if (picked) panelTile(panelSection(box, undefined, "rows"), { icon: "handshake", label: "Make peace here…", hint: "Each land still occupied is kept or given back", run: () => makePeace(picked, day) });
	};

	/** The peace: every occupation of this war still running ends; the kept lands change hands, in one undo step. */
	const makePeace = (war: Entity, day: number) => {
		const idx = plugin.index;
		const mr = host.env.renderer();
		const text = host.dayText(day);
		const parties = new Set(sidesOf(idx, war).map((s) => s.party.key));
		const tree = plugin.realms(day);
		const nameOf = (k: string) => idx.get(k)?.name ?? k;
		const running: (Running & { id: string })[] = [];
		for (const list of occupationsByLand(idx).values()) {
			for (const o of list) {
				const on = (o.firstDay ?? Infinity) <= day && (o.lastDay === undefined || day <= o.lastDay);
				const ours = o.event.key === war.key || warOf(idx, o.event)?.key === war.key || parties.has(o.by.key);
				if (!on || !ours) continue;
				const under = tree.nodes.get(o.land.key)?.under;
				running.push({ id: `o${running.length}`, land: o.land.name, by: o.by.name, event: o.event.path, holder: under ? nameOf(under) : undefined });
			}
		}
		// Ground held apart from the borders (`occupied-areas:`) by the war's parties, on this map, still held that day.
		const here = mr?.isImageMap ? mr.options.map : "world";
		const ground = [...parties].map((k) => idx.get(k)).filter((e): e is Entity => !!e).map((e) => ({ e, areas: (e.fronts ?? []).map((t, i) => ({ t, i })).filter(({ t }) => (t.map === here || t.map === "*") && areaAt(t, day) && !t.toText) })).filter((g) => g.areas.length);
		if (!running.length && !ground.length) return void new Notice(`Nothing is occupied in ${war.name} on ${text}.`);
		const winners = [victorOf(idx, war)?.name].filter((n): n is string => !!n);
		const pick = (keeps: string, label: string, value: PeaceChoice) => ({ kind: "choice" as const, label, value, options: [["keep", keeps], ["give", "Given back"]] as [string, string][] });
		toolSheet(plugin, {
			title: `Peace in ${war.name}, ${text}`,
			icon: "handshake",
			intro: "Every occupation still running ends on this date. A land that is kept changes hands to its occupier, written on the peace's event.",
			fields: [
				...running.map((o) => ({ key: o.id, ...pick(`${o.by} keeps it`, `${o.land}${o.holder ? ` (of ${o.holder})` : ""}`, peaceDefault(o, winners)) })),
				...ground.map((g) => ({ key: `g:${g.e.key}`, ...pick(`${g.e.name} keeps it`, `Ground held by ${g.e.name}`, winners.includes(g.e.name) ? "keep" : "give") })),
			],
			preview: (v) => {
				const kept = running.filter((o) => v[o.id] === "keep").map((o) => o.land);
				return kept.length ? `${listed(kept)} change${kept.length === 1 ? "s" : ""} hands; the rest go back.` : "Everything goes back to who held it.";
			},
			submit: "Make peace",
			run: async (v) => {
				sound("chapter");
				const plan = peacePlan(running, (o) => (v[(o as Running & { id: string }).id] === "keep" ? "keep" : "give"));
				await plugin.undoGroup(`Peace in ${war.name}`, async () => {
					if (plan.rows.length) {
						const path = changeEventFor(idx.all("event"), state.event?.day === day ? state.event.path : undefined, day);
						const file = path ? plugin.app.vault.getAbstractFileByPath(path) : undefined;
						let title = `Peace in ${war.name}`;
						for (let n = 2; !(file instanceof TFile) && idx.findByName(title); n++) title = `Peace in ${war.name} (${n})`;
						const ev = await writeBorderChange(plugin, { rows: plan.rows, dateText: text, reason: "treaty", file: file instanceof TFile ? file : undefined, title });
						state.event = { day, path: ev.path };
					}
					for (const [path, lands] of plan.ends) {
						const file = plugin.app.vault.getAbstractFileByPath(path);
						if (file instanceof TFile) await plugin.editFrontmatter(file, (fm) => {
							const left = endOccupied(fm.occupied, lands, text);
							if (left) fm.occupied = left;
							else delete fm.occupied;
						});
					}
					for (const g of ground) {
						await plugin.endFronts(g.e.key, g.areas.map((a) => a.i), text);
						// Kept ground becomes the holder's own, from the peace on.
						if (v[`g:${g.e.key}`] === "keep" && mr) for (const a of g.areas) await plugin.saveTerritory(g.e.key, mr.options.map, null, a.t.points);
					}
				});
				new Notice(`Peace in ${war.name}: ${plan.rows.length} land${plan.rows.length === 1 ? "" : "s"} changed hands.`);
				redraw();
			},
		});
	};

	/** Who is painted and how much of the people: the brush goes up to broad sweeps. */
	const beliefPanel = (box: HTMLElement, mode: "culture" | "faith") => {
		const idx = plugin.index;
		const fits = idx.all("culture").filter((e) => groupKind(plugin, e) === mode).sort((a, b) => a.name.localeCompare(b.name));
		if (state.belief && !fits.some((e) => e.key === state.belief)) state.belief = undefined;
		const how = el("select", { cls: "dropdown" }, panelRow(box, "How many", "How much of each land's people the stroke gives them. Everyone replaces who was there"));
		for (const s of SHARES) el("option", { attr: { value: s }, text: SHARE_LABEL[s] }, how);
		how.value = state.share ?? "all";
		how.addEventListener("change", () => (state.share = how.value as Share));
		if (state.tool === "brush") panelSlider(box, { label: "Size", min: 4, max: 200, step: 4, value: state.size, unit: " px", input: (v) => (state.size = v) });
		el("div", { cls: "uv-tp-label", text: mode === "faith" ? "Faiths" : "Cultures" }, box);
		const list = el("div", { cls: "uv-painter-list" }, box);
		for (const e of fits) {
			const r = el("div", { cls: "uv-painter-row" + (state.belief === e.key ? " is-active" : "") }, list);
			el("span", { cls: "uv-painter-dot" }, r).style.setProperty("--dot", entityColor(plugin, e));
			el("button", { cls: "uv-painter-name", text: nameAt(e, host.day()) }, r).addEventListener("click", () => useOwner(e.key));
		}
		if (!fits.length) el("div", { cls: "universeview-dash-muted", text: `No ${mode} notes yet. Make one below, then paint with it.` }, box);
		panelTile(panelSection(box, undefined, "rows"), { icon: "plus", label: "New…", hint: `A new ${mode} to paint with`, run: () => newOwnerSheet(plugin, mode, `Makes a note for the ${mode}, gives it a colour, and picks it to paint with.`, async (name) => {
			const fm = { type: mode === "faith" ? "faith" : "culture", [plugin.fieldName("color")]: nextLandColour(idx.all().map((e) => e.color ?? "")) };
			const file = await plugin.createEntityNote(name, plugin.settings.newNoteFolders.culture ?? "", fm, "culture", false);
			if (!file) return;
			for (let i = 0; i < 40 && !plugin.index.get(file.path); i++) await new Promise((r) => window.setTimeout(r, 100));
			useOwner(file.path);
		}) });
	};

	const open = (box: HTMLElement) => {
		panel = box;
		const grid = panelSection(box, undefined, "pics");
		for (const t of TOOLS) {
			if (state.target === "area" && !belief() && t.id === "dropper") continue;
			panelTile(grid, { icon: t.icon, label: t.label, tip: `${t.label} (${t.key.toUpperCase()}): ${t.hint}`, on: state.tool === t.id, run: () => {
				state.tool = t.id;
				redraw();
			} });
		}
		const mode = (builtFor = belief());
		if (mode) {
			beliefPanel(box, mode);
			paintEventPicker();
			return start();
		}
		const what = el("select", { cls: "dropdown" }, panelRow(box, "Paints", "Whole lands change who holds them; an area is the holder's own outline"));
		el("option", { attr: { value: "lands" }, text: "Whole lands" }, what);
		el("option", { attr: { value: "area" }, text: "A freeform area" }, what);
		what.value = state.target;
		what.addEventListener("change", () => {
			state.target = what.value as PaintState["target"];
			redraw();
		});
		const occupy = el("input", { attr: { type: "checkbox" } }, panelRow(box, "Occupation", "Held for a while: the holder of record doesn't change. Needs a date"));
		// Said once, where it applies: a greyed box alone never says why.
		if (host.day() === undefined) el("div", { cls: "uv-tp-sub", text: "Occupation needs a date: type one in the clock first." }, box);
		occupy.checked = state.occupy && host.day() !== undefined;
		occupy.disabled = host.day() === undefined;
		state.occupy = occupy.checked;
		occupy.addEventListener("change", () => {
			state.occupy = occupy.checked;
			redraw();
		});
		if (state.occupy) {
			const look = el("select", { cls: "dropdown" }, panelRow(box, "Shown as", "How occupied ground looks over its owner's colour"));
			for (const [value, text] of [["", "Stripes"], ["fill", "Tint"], ["edge", "Heavy edge"]]) el("option", { attr: { value }, text }, look);
			look.value = plugin.settings.occupationLook ?? "";
			look.addEventListener("change", () => {
				plugin.settings.occupationLook = (look.value || undefined) as "fill" | "edge" | undefined;
				void plugin.saveSettings();
				const mr = host.env.renderer();
				if (mr) drawOccupation(mr);
			});
		}
		warRow(box);
		const loud = el("input", { attr: { type: "checkbox" } }, panelRow(box, "Sounds", "A sound as the brush takes each land, and when the stroke is written"));
		loud.checked = loudNow();
		loud.addEventListener("change", () => {
			plugin.settings.paintSounds = loud.checked;
			void plugin.saveSettings();
			sound("stroke");
		});
		if (state.target === "lands" && state.tool === "brush") panelSlider(box, { label: "Size", min: 4, max: 80, step: 2, value: state.size, unit: " px", input: (v) => (state.size = v) });
		el("div", { cls: "uv-tp-label", text: settingWords(plugin.settingFor()).realms }, box);
		const find = el("input", { attr: { type: "search", placeholder: "Find…", spellcheck: "false" } }, box);
		const list = el("div", { cls: "uv-painter-list" }, box);
		find.addEventListener("input", () => fillList(list, find.value));
		fillList(list, "");
		const ruled = settingWords(plugin.settingFor()).realm;
		const newTip = () => `A new ${ruled.toLowerCase()} to paint for. ${landKinds(ruled).all}`;
		panelTile(panelSection(box, undefined, "rows"), { icon: "plus", label: "New…", hint: "A new one to paint for", tip: newTip(), run: () => newOwnerSheet(plugin, ruled.toLowerCase(), landKinds(ruled).all, async (name) => {
			const file = await plugin.createLand(name, nextLandColour(plugin.index.all().map((e) => e.color ?? "")));
			if (!file) return;
			for (let i = 0; i < 40 && !plugin.index.get(file.path); i++) await new Promise((r) => window.setTimeout(r, 100));
			useOwner(file.path);
		}) });
		panelTile(panelSection(box, undefined, "rows"), { icon: "land-plot", label: "Change hands", hint: "The full form: reason, capital, many lands", run: () => void plugin.runAction("change-borders") });
		paintEventPicker();
		start();
	};

	return {
		id: "paint",
		letter: "p",
		icon: "brush",
		label: "Paint",
		dated: true,
		state,
		open,
		close() {
			panel = undefined;
			host.env.renderer()?.endMode();
		},
		onKey(key) {
			if (!panel) return false;
			if (key === "date") {
				paintEventPicker();
				return false;
			}
			if (key === "redrawn") {
				// Another map mode: the brush paints something else, so the panel is built again.
				if (builtFor !== belief()) redraw();
				if (state.target === "lands" || belief()) wash();
				return true;
			}
			const t = TOOLS.find((x) => x.key === key);
			if (t) {
				state.tool = t.id;
				redraw();
				return true;
			}
			if (key === "[" || key === "]") {
				state.size = Math.max(4, Math.min(belief() ? 200 : 80, state.size + (key === "]" ? 4 : -4)));
				redraw();
				return true;
			}
			return false;
		},
	};
}

const listed = (names: string[]) => (names.length > 2 ? `${names[0]} and ${names.length - 1} more` : names.join(", "));
