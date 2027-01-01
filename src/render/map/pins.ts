import { partClouds, stamp } from "../anim";
import { canonOf, clearsBar } from "../../index/canon";
import { importanceLabel } from "../../index/importance";
import { isSecretNote } from "../../index/viewpoint";
import { ROW_INFO } from "../../index/membership";
import { groupsByRow } from "../../ui/groupsplit";
import * as L from "leaflet";
import { Notice, TFile } from "obsidian";
import { ConfirmPrompt } from "../../ui/TextPrompt";
import type { Entity, PinSize } from "../../types";
import { CATEGORY_SCALE, placeCategories } from "../../settings";
import { styleKeyOf } from "../../index/placekinds";
import { formatDate, formatSpan } from "../../dates/parser";
import { activeAt } from "../../index/EntityIndex";
import { motionMs } from "../../appearance";
import { forTheme, parseColour, readableOn } from "../../index/placecolour";
import { bindHover, clickNotice, cssVar, cultureColor, el, entityColor, glyph, hashColor, icon, isDarkTheme, openEntity, placeColours, ownershipLines, resourceUrl, showEntityMenu, typeColorVar, warningItem } from "../common";
import { totalPopulation } from "../../index/tidy";
import { chainOf } from "../../index/realms";
import { nameAt } from "../../index/renames";
import { textKey } from "../../index/geometry";
import { landAt } from "../../index/mapmaking";
import type { MapRenderer } from "./renderer";
import { WORLD_MAP, Pin, Group } from "./shared";

const DOT_PX: Record<PinSize, number> = { tiny: 10, small: 14, medium: 18, large: 24, huge: 30 };

function cap(s: string): string {
	return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Events per place, counting events in sub-places towards every region above them. */
export function eventsByPlace(mr: MapRenderer): Map<string, Entity[]> {
	const idx = mr.plugin.index;
	const at = mr.options.at;
	const within = mr.withinSet();
	const out = new Map<string, Set<Entity>>();
	for (const e of idx.all("event")) {
		if (within && !e.places.some((p) => within.has(p.key))) continue;
		if (mr.options.only && !mr.options.only.has(e.key)) continue;
		if (at !== undefined && (!e.start || e.start.start > at)) continue;
		if (!mr.seen(e.key) || !pinClears(mr, e)) continue;
		for (const p of e.places) {
			let key: string | undefined = p.key;
			for (let depth = 0; key && depth < 12; depth++) {
				let set = out.get(key);
				if (!set) out.set(key, (set = new Set()));
				if (set.has(e)) break;
				set.add(e);
				key = idx.get(key)?.locatedIn?.key;
			}
		}
	}
	const sorted = new Map<string, Entity[]>();
	for (const [k, set] of out) sorted.set(k, [...set].sort((a, b) => (a.start?.start ?? 0) - (b.start?.start ?? 0)));
	return sorted;
}

/** Legend group, color and icon of a place under the current "color by" choice. */
export function groupOf(mr: MapRenderer, place: Entity): Group {
	const idx = mr.plugin.index;
	const styleKey = styleKeyOf(place.category, place.tags);
	const cat = styleKey ? mr.categories.get(styleKey) : undefined;
	switch (mr.colorBy) {
		case "category": {
			const id = place.category ?? "other";
			return { id, label: place.category ? cap(place.category) : "Other", color: cat?.color ?? (place.category ? hashColor(id) : typeColorVar("place")), icon: cat?.icon, count: 0 };
		}
		case "region":
		case "realm":
		case "liege": {
			const tree = mr.plugin.realms(mr.options.at);
			const chain = tree.nodes.has(place.key) ? chainOf(tree, place.key) : [place.key];
			let k: string | undefined;
			if (mr.colorBy === "liege") k = chain.length > 1 ? chain[chain.length - 2] : undefined;
			// The realm: the highest title someone actually holds (a continent tagged Realm doesn't count).
			else k = chain.find((c) => tree.nodes.get(c)?.holder) ?? (chain.length > 1 ? chain[0] : undefined);
			// A title on its own with places under it is its own realm.
			if (!k && tree.nodes.get(place.key)?.children.length) k = place.key;
			const e = idx.get(k);
			if (!e) return { id: "none", label: mr.colorBy === "liege" ? "Under no one" : "Independent", color: place.color ?? typeColorVar("place"), count: 0 };
			const n = tree.nodes.get(e.key);
			const detail = [n?.holder?.name, n?.house?.name].filter(Boolean).join(" · ");
			return { id: e.key, label: e.name, detail, color: entityColor(mr.plugin, e), icon: e.icon, count: 0, target: e.key };
		}
		case "house": {
			const n = mr.plugin.realms(mr.options.at).nodes.get(place.key);
			if (!n?.house) return { id: "none", label: "No house", color: place.color ?? typeColorVar("place"), count: 0 };
			const h = n.house.resolved ? idx.get(n.house.key) : undefined;
			return { id: n.house.key, label: n.house.name, color: h ? entityColor(mr.plugin, h) : hashColor(n.house.key), icon: h?.icon, count: 0 };
		}
		case "type":
			return { id: "all", label: "Places", color: typeColorVar("place"), count: 0 };
		default: {
			const at = mr.options.at;
			const c = place.cultures.find((x) => at === undefined || activeAt(x, at)) ?? place.cultures[0];
			if (!c) return { id: "none", label: "Unaffiliated", color: place.color ?? typeColorVar("place"), count: 0 };
			return { id: c.ref.key, label: c.ref.name, color: cultureColor(mr.plugin, c.ref.key), count: 0 };
		}
	}
}

/** Something is going on at the story clock's date, so the pin pulses. */
function happeningAt(events: Entity[], at: number | undefined): boolean {
	return at !== undefined && events.some((ev) => ev.start && ev.start.start <= at && (ev.end?.end ?? ev.start.end) + 45 >= at);
}

/**
 * Everything a pin is made from that does not change with the date: the notes, the options (but the date), the settings, the look.
 * While it holds, a pin whose own date-dependent state (`pinState`) is the same keeps its marker; only the others are rebuilt.
 */
function pinLayerSig(mr: MapRenderer): string {
	const { index, settings } = mr.plugin;
	const opts = JSON.stringify(mr.options, (k, v: unknown) => (k === "at" || k === "views" || k === "focus" ? undefined : v));
	return [index.version, opts, textKey(JSON.stringify(settings)), mr.root.doc.body.className, mr.isImageMap, mr.imageWidth, mr.imageHeight].join("|");
}

/** What one pin shows that follows the date: its name, who has events there, its group and size, whether it pulses, importance, canon/legitimacy, secret flag, and where it is. */
function pinState(place: Entity, ll: L.LatLngExpression, events: Entity[], group: Group, scale: { size?: string; layer: number }, at: number | undefined): string {
	const sure = canonOf(place.props.canon);
	return [
		nameAt(place, at),
		events.map((e) => e.key).join(","),
		group.id,
		group.color,
		group.icon ?? "",
		scale.size ?? "",
		scale.layer,
		happeningAt(events, at),
		place.importance,
		sure?.id ?? "",
		isSecretNote(place) ? "1" : "0",
		JSON.stringify(ll),
	].join("|");
}

export function drawPins(mr: MapRenderer) {
	if (!mr.map || !mr.layers) return;
	const sig = pinLayerSig(mr);
	if (mr.pinCache?.layer !== mr.layers || mr.pinCache.sig !== sig) {
		mr.layers.clearLayers();
		mr.pinCache = { layer: mr.layers, sig, items: new Map() };
	}
	const cache = mr.pinCache.items;
	// What the last draw showed, kept across a rebuilt layer so only really new places stamp in.
	const seenBefore = mr.shownPins;
	const arrived: [L.Marker, boolean][] = [];
	const used = new Set<string>();
	// The journey's marks are the only other things in the layer: they are redrawn with each draw.
	mr.traceGroup?.remove();
	mr.traceGroup = undefined;
	mr.pins = [];
	mr.categories = placeCategories(mr.plugin.settings.mapCategories);
	mr.root.toggleClass("hide-pins", mr.options.showPins === false);
	const idx = mr.plugin.index;
	const at = mr.options.at;
	const hidden = new Set(mr.options.hidden ?? []);
	const byPlace = mr.eventsByPlace();
	// Places, and groups given a pin of their own (a realm placed at its heart).
	const within = mr.withinSet();
	const base = mr.baseSet();
	const places = idx.all().filter((p) => (!base || base.has(p.key)) && (p.type === "place" || (p.type === "culture" && (p.map || p.coords))) && (!mr.options.folder || p.path.startsWith(mr.options.folder + "/")) && (!within || (p.type === "place" ? within.has(p.key) : p.places.some((r) => within.has(r.key)))));
	let i = 0;
	for (const place of places) {
		const ll = mr.toLatLng(place);
		if (!ll) continue;
		if (at !== undefined && !idx.existsAt(place, at)) continue;
		if (!mr.seen(place.key) || !pinClears(mr, place)) continue;
		// A place drawn as an area shows its icon in the area's label, not as a second pin on top
		// (except while moving pins, when the pin is the handle).
		if (!mr.options.editable && mr.options.showTerritories && mr.areasHere(place).some(({ t }) => mr.shapeNow(t))) continue;
		const events = byPlace.get(place.key) ?? [];
		if (mr.options.onlyWithEvents && !events.length) continue;
		const group = mr.groupOf(place);
		if (hidden.has(group.id)) continue;
		const scale = mr.scaleOf(place);
		const state = pinState(place, ll, events, group, scale, at);
		const kept = cache.get(place.key);
		let marker: L.Marker;
		if (kept && kept.state === state) {
			marker = kept.marker;
			marker.getElement()?.querySelector<HTMLElement>(".universeview-pin")?.style.setProperty("--i", String(i % 24));
			i++;
		} else {
			if (kept) mr.layers.removeLayer(kept.marker);
			marker = mr.makeMarker(place, ll, events, group, i++, scale.size);
			cache.set(place.key, { state, marker });
			if (seenBefore?.map === mr.options.map && !seenBefore.keys.has(place.key)) arrived.push([marker, !!mr.plugin.povOf(mr.options.pov)]);
		}
		used.add(place.key);
		mr.pins.push({ place, latlng: ll, events, marker, group: group.id, layer: scale.layer, explicitLayer: scale.explicitLayer });
	}
	for (const [key, item] of cache) {
		if (used.has(key)) continue;
		mr.layers.removeLayer(item.marker);
		cache.delete(key);
	}
	mr.applyLayers();
	mr.shownPins = { map: mr.options.map, keys: used };
	// More than a handful at once is a new view of the map, not news.
	if (arrived.length <= 12) {
		for (const [marker, learned] of arrived) {
			const node = marker.getElement();
			if (learned) partClouds(mr.plugin, node);
			else stamp(mr.plugin, node?.querySelector(".universeview-pin-dot"));
		}
	}
	mr.root.toggleClass("has-few-pins", mr.pins.length <= 20);
	mr.root.toggleClass("hide-labels", !mr.options.showLabels);
	mr.root.querySelector(".universeview-map-hint")?.remove();
	const made = mr.areaPolys.length > 0 || ["land-cover", "map-labels", "markers"].some((k) => mr.plugin.index.get(mr.options.map)?.props[k]);
	if (!mr.pins.length && !mr.embedded && !hidden.size && !made) {
		const hint = el("div", { cls: "universeview-map-hint" }, mr.root);
		hint.setText(
			mr.isImageMap
				? "No places on this map yet. Right-click the map to add one, or use “Place a note” in the toolbar."
				: "No places with coordinates yet. Right-click the map to add one, or add `coordinates: [lat, lng]` to a place note.",
		);
		window.setTimeout(() => hint.remove(), 8000);
	}
	mr.drawTrace();
}

/** Pin size and map layer: the note's own, else its kind's (settings), else a built-in guess for the kind. */
export function scaleOf(mr: MapRenderer, place: Entity): { size?: PinSize; layer: number; explicitLayer: boolean } {
	const styleKey = styleKeyOf(place.category, place.tags);
	const cat = styleKey ? mr.categories.get(styleKey) : undefined;
	const builtin = styleKey ? CATEGORY_SCALE[styleKey] : undefined;
	// Its tier as a title (from tags like #Province or #Region_Small): counties show a little in,
	// towns and forts further in, the way territories split as you zoom.
	const rank = mr.plugin.realms(mr.options.at).nodes.get(place.key)?.rank ?? 9;
	const byRank = rank >= 9 ? undefined : rank < 3.5 ? 1 : rank < 5 ? 2 : rank < 5.5 ? 3 : 4;
	const explicit = place.layer ?? cat?.layer ?? byRank;
	return { size: place.pinSize ?? cat?.size ?? builtin?.size, layer: explicit ?? builtin?.layer ?? 1, explicitLayer: explicit !== undefined };
}

/** Zoom level from which a layer's places show. */
export function layerZoom(mr: MapRenderer, layer: number): number {
	if (layer <= 1 || !mr.map) return -Infinity;
	if (mr.isImageMap) {
		const fitZoom = mr.map.getBoundsZoom(L.latLngBounds([[0, 0], [mr.imageHeight, mr.imageWidth]]));
		return fitZoom + (layer - 1) * 0.75;
	}
	return [0, 0, 5, 7, 9, 11][Math.min(5, layer)];
}

/**
 * Hides places whose layer needs more zoom. Layers set in a note or in the settings always apply;
 * the built-in guesses only kick in on crowded maps, so a map with a handful of pins shows them all.
 */
export function applyLayers(mr: MapRenderer) {
	const map = mr.map;
	if (!map) return;
	const z = map.getZoom();
	const on = mr.options.useLayers !== false;
	const crowded = mr.pins.length > 25;
	const at = new Map<number, number>();
	for (const p of mr.pins) {
		let hide = false;
		if (on && p.layer > 1 && (p.explicitLayer || crowded)) {
			if (!at.has(p.layer)) at.set(p.layer, mr.layerZoom(p.layer));
			hide = z < at.get(p.layer)! - 1e-6;
		}
		p.marker.getElement()?.toggleClass("is-layer-hidden", hide);
	}
}

export function makeMarker(mr: MapRenderer, place: Entity, ll: L.LatLngExpression, events: Entity[], group: Group, i: number, pinSize?: PinSize): L.Marker {
	const size = events.length >= 8 ? "lg" : events.length >= 3 ? "md" : "sm";
	// A colour the note, its kind or the settings give wins in these two modes (as the note's own always did); the others colour by their group.
	const pc = placeColours(mr.plugin, place);
	const own = mr.colorBy === "culture" || mr.colorBy === "type" ? pc.color : undefined;
	const color = own ?? group.color;
	const dark = isDarkTheme();
	const html = el("div", { cls: `universeview-pin size-${size}` + (pinSize ? ` pin-size-${pinSize}` : "") + (place.importance >= 4 ? " is-important" : "") });
	html.dataset.key = place.key;
	const sure = canonOf(place.props.canon);
	const secret = isSecretNote(place);
	const impLabel = importanceLabel(place.importance);
	html.dataset.importance = String(place.importance);
	if (sure) {
		html.addClass(`is-canon-${sure.id}`);
		html.dataset.canon = sure.id;
	}
	if (secret) {
		html.addClass("is-secret");
		html.dataset.secret = "true";
	}
	const at = mr.options.at;
	const ariaParts = [nameAt(place, at), impLabel];
	if (sure) ariaParts.push(sure.label);
	if (secret) ariaParts.push("Secret");
	html.setAttribute("aria-label", ariaParts.join(" · "));
	html.style.setProperty("--pin-color", color);
	// Icon colour: the one set, else black or white against the fill, but only when a colour was set (pins nobody coloured look as before).
	const fill = parseColour(color, cssVar);
	const iconCol = pc.iconColor ?? (own && fill ? readableOn(fill) : undefined);
	if (iconCol) html.style.setProperty("--pin-icon-color", iconCol);
	const second = pc.color2 ? parseColour(pc.color2, cssVar) : undefined;
	if (second && pc.style && pc.style !== "none") {
		html.addClass(`pin-2-${pc.style}`);
		html.style.setProperty("--pin-color-2", forTheme(second, dark));
	}
	if (pinSize) {
		const hasGlyph = !!(place.logo || place.icon || mr.categories.get(styleKeyOf(place.category, place.tags) ?? "")?.icon);
		html.style.setProperty("--dot", `${hasGlyph ? Math.max(22, DOT_PX[pinSize] + 6) : DOT_PX[pinSize]}px`);
	}
	html.style.setProperty("--i", String(i % 24));
	// Something is going on here at the time slider's date: the pin pulses.
	if (happeningAt(events, at)) html.addClass("is-happening");
	const dot = el("span", { cls: "universeview-pin-dot" }, html);
	if (happeningAt(events, at) && events.some((ev) => /\b(war|battle|siege|skirmish|clash)\b/i.test(ev.category ?? ""))) {
		const swords = el("span", { cls: "uv-swords", attr: { "aria-hidden": "true" } }, html);
		for (const side of ["is-left", "is-right"]) icon(el("span", { cls: side }, swords), "sword");
	}
	// A sigil or crest wins; then a photo (when asked for); then the note's own icon; then its category's icon.
	const firstCulture = place.cultures[0] ? mr.plugin.index.get(place.cultures[0].ref.key) : undefined;
	const photo = mr.options.photoPins ? resourceUrl(mr.plugin, place.image) : undefined;
	const logo = resourceUrl(mr.plugin, place.logo ?? (mr.colorBy === "culture" ? firstCulture?.logo : undefined)) ?? photo;
	const iconName = place.icon ?? mr.categories.get(styleKeyOf(place.category, place.tags) ?? "")?.icon;
	if (photo && !place.logo) {
		html.addClass("is-photo");
		html.setCssProps({ "--dot": "38px" });
	}
	if (logo) {
		dot.addClass("has-logo");
		html.addClass("has-glyph");
		el("img", { attr: { src: logo, alt: "", draggable: "false" } }, dot);
	} else if (iconName) {
		const g = el("span", { cls: "universeview-pin-glyph" }, dot);
		if (glyph(g, iconName)) {
			dot.addClass("has-icon");
			html.addClass("has-glyph");
		}
		else g.remove();
	}
	if (events.length) el("span", { cls: "universeview-pin-count", text: String(events.length) }, html);
	el("span", { cls: "universeview-pin-label", text: nameAt(place, mr.options.at) }, html);
	const divIcon = L.divIcon({ html, className: "universeview-pin-wrap", iconSize: [0, 0] });
	const marker = L.marker(ll, { icon: divIcon, draggable: mr.options.editable, title: "", riseOnHover: true, keyboard: true }).addTo(mr.layers!);
	marker.bindPopup(() => mr.popup(place, events), { className: "universeview-popup", maxWidth: 320, minWidth: 220, autoPanPadding: [40, 40] });
	marker.on("contextmenu", (evt: L.LeafletMouseEvent) => {
		L.DomEvent.stop(evt);
		showEntityMenu(mr.plugin, place.key, evt.originalEvent, {
			// Make: its land.
			top: (menu) => {
				menu.addItem((it) => it.setTitle("Paint a territory for this place").setIcon("paintbrush").onClick(() => mr.startPaint(place.key)));
				if (mr.isImageMap) menu.addItem((it) => it.setTitle("Fill a territory for this place").setIcon("paint-bucket").onClick(() => void mr.startFill(place.key)));
			},
			extra: (menu) => {
				menu.addItem((it) => it.setTitle("Plan a journey from here…").setIcon("route").onClick(() => mr.journeyFrom(place.key)));
				menu.addItem((it) => it.setTitle("How far can you get from here?").setIcon("radar").onClick(() => mr.startRings(L.latLng(ll), place.name)));
			},
			// Off the map in one click; the note stays and Undo puts the pin back.
			danger: (menu) => warningItem(menu, "Remove the pin from this map", "map-pin-off", () => void mr.plugin.removePin(place.key)),
		});
	});
	marker.on("dragend", () => {
		const pos = mr.fromLatLng(marker.getLatLng());
		void mr.plugin.setPlacePosition(place.key, mr.isImageMap ? mr.options.map : WORLD_MAP, pos, mr.imageHeight).then(() => mr.offerLand(place, pos));
	});
	const elx = marker.getElement();
	if (elx) bindHover(mr.plugin, elx, place.key, mr.root);
	return marker;
}

/** The land painted under a spot on this map (the smallest, so a county before its duchy), leaving `skip`'s own areas out. */
export function landUnder(mr: MapRenderer, pos: [number, number], skip?: string): Entity | undefined {
	const key = landAt(pos, mr.drawnAreas.map((a) => ({ key: a.key, ring: a.points })), skip);
	return key ? mr.plugin.index.get(key) : undefined;
}

/** After a pin is moved into a painted land its note doesn't name: offer to make that land its "located in". */
export function offerLand(mr: MapRenderer, place: Entity, pos: [number, number]) {
	const land = mr.landUnder(pos, place.key);
	if (!land || land.key === place.locatedIn?.key) return;
	clickNotice(`${place.name} now sits in ${land.name}. Click to make that where it is located.`, 9000, () => void mr.setLocatedIn([[place, land]], `${place.name} in ${land.name}`));
}

/** Writes each place's `located-in:` (one undo step for them all). */
export async function setLocatedIn(mr: MapRenderer, rows: [Entity, Entity][], label: string) {
	const key = mr.plugin.fieldName("locatedIn");
	await mr.plugin.undoGroup(label, async () => {
		for (const [place, land] of rows) {
			const file = mr.plugin.app.vault.getAbstractFileByPath(place.key);
			if (file instanceof TFile) await mr.plugin.editFrontmatter(file, (f) => (f[key] = mr.plugin.wikilink(land.key)), label);
		}
	});
	new Notice(rows.length === 1 ? `${rows[0][0].name} is now located in ${rows[0][1].name}. Undo takes it back.` : `Set where ${rows.length} places are located. Undo takes it back.`);
}

/**
 * Every pin on this map that sits inside a painted land its note doesn't say it is in: the map and
 * the notes brought into step at once, after a look at what will change. Places that already name
 * another land are left alone (and counted).
 */
export function placePinsInLands(mr: MapRenderer) {
	const missing: [Entity, Entity][] = [];
	let differ = 0;
	for (const place of mr.plugin.index.all("place")) {
		const ll = mr.toLatLng(place);
		if (!ll) continue;
		const land = mr.landUnder(mr.fromLatLng(L.latLng(ll)), place.key);
		if (!land || land.key === place.locatedIn?.key) continue;
		if (place.locatedIn) differ++;
		else missing.push([place, land]);
	}
	if (!missing.length) {
		new Notice(differ ? `Every pin in a land already names where it is (${differ} name another land than the one painted under them).` : "Every pin in a painted land already says it is there.");
		return;
	}
	const list = missing.slice(0, 8).map(([p, l]) => `${p.name} in ${l.name}`).join(", ") + (missing.length > 8 ? `, and ${missing.length - 8} more` : "");
	new ConfirmPrompt(mr.plugin, `Put ${missing.length} pin${missing.length === 1 ? "" : "s"} in their lands?`, `Each place gets the land painted under its pin as where it is located: ${list}.${differ ? ` ${differ} place${differ === 1 ? "" : "s"} already naming another land stay as they are.` : ""} Undo takes it all back.`, "Put them in", () => void mr.setLocatedIn(missing, `Put ${missing.length} pins in their lands`)).open();
}

export function popup(mr: MapRenderer, place: Entity, events: Entity[]): HTMLElement {
	mr.plugin.hoverCards?.hide(true);
	const cal = mr.plugin.calendars.get(place.calendar);
	const box = el("div", { cls: "universeview-popup-body universeview-scope" });
	const img = resourceUrl(mr.plugin, place.image);
	if (img) el("img", { cls: "universeview-popup-image", attr: { src: img, alt: "" } }, box);
	const title = el("a", { cls: "universeview-popup-title internal-link", text: place.name }, box);
	title.addEventListener("click", (evt) => openEntity(mr.plugin, place.key, evt));
	const meta: string[] = [];
	if (place.category) meta.push(cap(place.category));
	if (place.importance !== 3) meta.push(importanceLabel(place.importance));
	const sure = canonOf(place.props.canon);
	if (sure) meta.push(sure.label);
	if (isSecretNote(place)) meta.push("Secret");
	const span = formatSpan(place.start, place.end, cal);
	if (span) meta.push(span);
	if (meta.length) el("div", { cls: "universeview-popup-meta", text: meta.join(" · ") }, box);
	// Who it's under and who holds it; otherwise its groups, as before.
	const idx = mr.plugin.index;
	const live = place.cultures.filter((c) => mr.options.at === undefined || activeAt(c, mr.options.at));
	const byRow = new Map(groupsByRow(mr.plugin, live));
	const owned = ownershipLines(mr.plugin, box, place.key, mr.options.at, "universeview-popup-meta universeview-owner");
	// Who lives here and what they speak and believe, then the creatures found here (in this place or any inside it).
	const listRow = (label: string, refs: { key: string; name: string }[]) => {
		if (!refs.length) return;
		const row = el("div", { cls: "universeview-popup-meta universeview-popup-row" }, box);
		el("span", { cls: "universeview-popup-label", text: `${label}: ` }, row);
		refs.slice(0, 8).forEach((r, i) => {
			if (i) row.appendText(", ");
			const a = el("a", { cls: "internal-link", text: r.name }, row);
			a.addEventListener("click", (evt) => openEntity(mr.plugin, r.key, evt));
		});
		if (refs.length > 8) row.appendText(` +${refs.length - 8} more`);
	};
	for (const row of ["culture", "language", "faith"] as const) listRow(ROW_INFO[row].plural, (byRow.get(row) ?? []).map((c) => c.ref));
	if (!owned) {
		const rest = [...byRow].filter(([r]) => r !== "culture" && r !== "language" && r !== "faith").flatMap(([, refs]) => refs.map((c) => c.ref.name));
		if (rest.length) el("div", { cls: "universeview-popup-meta", text: rest.join(", ") }, box);
	}
	const inside = (key: string) => {
		for (let p: Entity | undefined = idx.get(key), n = 0; p && n < 12; p = p.locatedIn ? idx.get(p.locatedIn.key) : undefined, n++) if (p.key === place.key) return true;
		return false;
	};
	listRow("Creatures", idx.all("person").filter((c) => c.creature && c.places.some((p) => inside(p.key))).map((c) => ({ key: c.key, name: c.name })));
	const pop = totalPopulation(mr.plugin.index, place.key);
	if (pop) el("div", { cls: "universeview-popup-meta", text: `Population ${pop.total.toLocaleString()}${pop.counted > 1 ? ` (${pop.counted} places)` : ""}` }, box);
	if (place.summary) el("div", { cls: "universeview-popup-summary", text: place.summary }, box);
	if (events.length) {
		el("div", { cls: "universeview-popup-heading", text: `Events (${events.length})` }, box);
		const list = el("ul", { cls: "universeview-popup-events" }, box);
		for (const e of events.slice(0, 12)) {
			const li = el("li", {}, list);
			el("span", { cls: "universeview-popup-date", text: formatDate(e.start, mr.plugin.calendars.get(e.calendar)) }, li);
			const a = el("a", { cls: "internal-link", text: e.name }, li);
			a.addEventListener("click", (evt) => openEntity(mr.plugin, e.key, evt));
		}
		if (events.length > 12) el("li", { cls: "universeview-popup-more", text: `+ ${events.length - 12} more` }, list);
	}
	const actions = el("div", { cls: "universeview-popup-actions" }, box);
	const tl = el("button", { text: "Timeline" }, actions);
	tl.addEventListener("click", () => void mr.plugin.openTimeline({ filter: { places: [place.name] } }));
	const add = el("button", { text: "Add event here" }, actions);
	add.addEventListener("click", () => mr.plugin.createEntityPrompt({ type: "event", places: [place.name] }));
	// Off the map in one click (the note stays; Undo puts the pin back).
	const del = el("button", { cls: "uv-popup-delete", attr: { "aria-label": `Remove ${place.name}'s pin from the map` } }, actions);
	icon(del, "map-pin-off");
	del.addEventListener("click", () => {
		mr.map?.closePopup();
		void mr.plugin.removePin(place.key);
	});
	return box;
}

export function nearestPin(mr: MapRenderer, ll: L.LatLng): Pin | undefined {
	if (!mr.map) return undefined;
	const pt = mr.map.latLngToContainerPoint(ll);
	let best: Pin | undefined;
	let bestD = 40;
	for (const p of mr.pins) {
		const d = mr.map.latLngToContainerPoint(L.latLng(p.latlng)).distanceTo(pt);
		if (d < bestD) [best, bestD] = [p, d];
	}
	return best;
}

// ---- Clusters ------------------------------------------------------------------------------------

/** When zoomed out on a crowded map, pins close together merge into a numbered bubble. */
export function applyClusters(mr: MapRenderer) {
	const map = mr.map;
	const layer = mr.clusterLayer;
	if (!map || !layer) return;
	layer.clearLayers();
	for (const p of mr.pins) p.marker.getElement()?.removeClass("is-clustered");
	if (mr.options.cluster === false || mr.pins.length < 30 || mr.options.showPins === false) return;
	const z = map.getZoom();
	const low = mr.isImageMap ? z < mr.layerZoom(3) : z < 7;
	if (!low) return;
	const idx = mr.plugin.index;
	const visible = mr.pins
		.filter((p) => !p.marker.getElement()?.hasClass("is-layer-hidden"))
		.map((p) => ({ p, pt: map.latLngToContainerPoint(L.latLng(p.latlng)) }))
		.sort((a, b) => b.p.place.importance - a.p.place.importance || b.p.events.length - a.p.events.length);
	const used = new Set<Pin>();
	for (const { p, pt } of visible) {
		if (used.has(p)) continue;
		const group = visible.filter((o) => !used.has(o.p) && o.pt.distanceTo(pt) < 46);
		if (group.length < 3) continue;
		for (const g of group) {
			used.add(g.p);
			g.p.marker.getElement()?.addClass("is-clustered");
		}
		// Name the bubble after the region most of them are in, or its most important place.
		const regions = new Map<string, number>();
		for (const g of group) {
			let top: Entity | undefined;
			for (let cur = g.p.place.locatedIn ? idx.get(g.p.place.locatedIn.key) : undefined, i = 0; cur && i < 12; cur = cur.locatedIn ? idx.get(cur.locatedIn.key) : undefined, i++) top = cur;
			if (top) regions.set(top.name, (regions.get(top.name) ?? 0) + 1);
		}
		const region = [...regions.entries()].sort((a, b) => b[1] - a[1])[0];
		const name = region && region[1] >= group.length / 2 ? region[0] : `${p.place.name} and more`;
		const lat = group.reduce((s, g) => s + L.latLng(g.p.latlng).lat, 0) / group.length;
		const lng = group.reduce((s, g) => s + L.latLng(g.p.latlng).lng, 0) / group.length;
		const html = el("div", { cls: "universeview-cluster" });
		el("span", { cls: "universeview-cluster-count", text: String(group.length) }, html);
		el("span", { cls: "universeview-cluster-label", text: name }, html);
		const mk = L.marker([lat, lng], { icon: L.divIcon({ html, className: "universeview-pin-wrap", iconSize: [0, 0] }), keyboard: true, title: `${group.length} places: zoom in` }).addTo(layer);
		mk.on("click", () => map.flyToBounds(L.latLngBounds(group.map((g) => L.latLng(g.p.latlng))).pad(0.4), { duration: motionMs(mr.plugin.settings, 500) / 1000 || 0.01 }));
	}
}

function pinClears(mr: { options: { pov?: string; minImportance?: number; minLegitimacy?: number }; plugin: { index: { get(key: string | undefined): { name: string } | undefined } } }, e: { importance: number; props: Record<string, unknown> }): boolean {
	const { pov, minImportance, minLegitimacy } = mr.options;
	return clearsBar(e, { minImportance, minLegitimacy, by: pov === "__players__" ? "Players" : mr.plugin.index.get(pov)?.name });
}
