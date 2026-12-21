import * as L from "leaflet";
import { Notice, Platform, TFile } from "obsidian";
import { phoneCopy, phoneCopyByName, tooBigForPhone } from "../phonecopy";
import type { Entity } from "../../types";
import { motionMs } from "../../appearance";
import { el, emptyState, icon, resourceUrl } from "../common";
import { moveMapSheet } from "../../ui/territoryactions";
import { asText } from "../../index/text";
import type { MapRenderer } from "./renderer";
import { WORLD_MAP, TiledImageLayer } from "./shared";

/** Distance in pixels from a point to the segment a-b. */
/** Starts Leaflet on a box. Leaflet makes an unpositioned box (a detached one counts) relative with an inline style, which beats the
 *  stylesheet's absolute; dropping it afterwards lets the class position the box. */
function leafletMap(el: HTMLElement, options: L.MapOptions): L.Map {
	// Leaflet's stylesheet is scoped to this class, so other plugins' maps keep their own.
	el.addClass("uv-leaflet");
	const map = L.map(el, options);
	el.style.removeProperty("position");
	return map;
}

/** Images wider or taller than this (in pixels) are shown as tiles. */
const TILE_ABOVE = 4096;

/** The image's size, or null if it doesn't load within `timeout` ms (a picture too big for the device can hang). */
function loadImageSize(url: string, timeout = 30000): Promise<[number, number] | null> {
	return new Promise((resolve) => {
		const img = new Image();
		const give = window.setTimeout(() => {
			img.src = "";
			resolve(null);
		}, timeout);
		img.onload = () => {
			window.clearTimeout(give);
			resolve([img.naturalWidth || 1000, img.naturalHeight || 1000]);
		};
		img.onerror = () => {
			window.clearTimeout(give);
			resolve(null);
		};
		img.src = url;
	});
}

/** The map image for the time slider's date: the era image whose dates include it, else the main image. */
export function imageFor(mr: MapRenderer, m: Entity | undefined): string | undefined {
	if (!m) return undefined;
	const at = mr.options.at;
	if (!m.mapImages?.length || at === undefined) return m.mapImage;
	const fits = m.mapImages.filter((x) => !(x.from && x.from.start > at) && !(x.to && x.to.end < at));
	// The one that started most recently wins where eras overlap.
	fits.sort((a, b) => (b.from?.start ?? -Infinity) - (a.from?.start ?? -Infinity));
	return fits[0]?.image ?? m.mapImage;
}

/**
 * The map note remembers its picture's size (`image-size:`). When the picture is replaced by one of
 * another size, offer to move every pin and area to match (or to fit a crop by hand).
 */
export function checkImageSize(mr: MapRenderer, m: Entity, size: [number, number]) {
	if (mr.embedded || m.mapImages?.length) return;
	const file = mr.plugin.app.vault.getAbstractFileByPath(m.path);
	if (!(file instanceof TFile)) return;
	const raw = m.props["image-size"];
	const was = Array.isArray(raw) && raw.length === 2 ? (raw.map(Number) as [number, number]) : undefined;
	if (!was || !was.every((n) => Number.isFinite(n) && n > 0)) {
		// First time: just note it, so a later change can be noticed.
		void mr.plugin.app.fileManager.processFrontMatter(file, (fm: Record<string, unknown>) => (fm["image-size"] = size));
		return;
	}
	if (was[0] === size[0] && was[1] === size[1]) return;
	const key = `${m.path}|${size.join("x")}`;
	if (mr.askedSize.has(key)) return;
	mr.askedSize.add(key);
	const sx = size[0] / was[0];
	const sy = size[1] / was[1];
	const frag = createFragment((f) => {
		f.createDiv({ text: `${m.name}'s picture changed size, from ${was[0]}×${was[1]} to ${size[0]}×${size[1]}. Move every pin and area to match?` });
		const row = f.createDiv({ cls: "uv-notice-actions" });
		const go = row.createEl("button", { text: "Scale them to fit" });
		const crop = row.createEl("button", { text: "It's cropped or shifted…" });
		const keep = row.createEl("button", { text: "Leave them" });
		go.addEventListener("click", (evt) => {
			evt.stopPropagation();
			notice.hide();
			void mr.plugin.rescaleMap(m.key, sx, sy, 0, 0, size);
		});
		crop.addEventListener("click", (evt) => {
			evt.stopPropagation();
			notice.hide();
			moveMapSheet(mr.plugin, m.key, { sx, sy }, size, "Fit everything to the new picture");
		});
		keep.addEventListener("click", (evt) => {
			evt.stopPropagation();
			notice.hide();
			void mr.plugin.app.fileManager.processFrontMatter(file, (fm: Record<string, unknown>) => (fm["image-size"] = size));
		});
	});
	const notice = new Notice(frag, 0);
}

/** Swaps the map image for another era's, stretched over the same area so pins stay put. */
export async function swapImage(mr: MapRenderer, path: string, token: number) {
	const url = resourceUrl(mr.plugin, path);
	const map = mr.map;
	if (!url || !map) return;
	// On a phone, an era's picture with a phone copy is shown from the copy without opening it just to
	// measure it (a huge picture can bring the app down).
	const copy = Platform.isMobile ? phoneCopy(mr.plugin, path) : undefined;
	const size = copy ? undefined : await loadImageSize(url, Platform.isMobile ? 8000 : 30000);
	if (token !== mr.token || (!size && !copy)) return;
	const picture = copy
		? { layer: L.imageOverlay(mr.plugin.app.vault.getResourcePath(copy), [[0, 0], [mr.imageHeight, mr.imageWidth]], { className: "universeview-map-image is-swapping" }), tiled: false, shown: copy.path, note: undefined }
		: await mr.pictureLayer(path, url, size!, mr.imageWidth, mr.imageHeight, "universeview-map-image is-swapping");
	if (token !== mr.token) return;
	mr.showPictureNote(picture.note);
	const next = picture.layer ?? L.layerGroup();
	next.addTo(map);
	const old = mr.imageLayer;
	mr.imageLayer = next;
	mr.currentImage = path;
	mr.shownImage = picture.layer ? picture.shown : undefined;
	mr.raster = undefined;
	// Let the new image fade in over the old one, then drop the old one.
	window.requestAnimationFrame(() => (next as L.ImageOverlay).getElement?.()?.removeClass("is-swapping"));
	window.setTimeout(() => {
		if (old && map.hasLayer(old)) map.removeLayer(old);
	}, motionMs(mr.plugin.settings, 400) + 50);
	const era = mr.plugin.index.get(mr.options.map)?.mapImages?.find((x) => x.image === path);
	mr.root.querySelector(".universeview-map-era")?.remove();
	if (era?.name) el("div", { cls: "universeview-map-era", text: era.name }, mr.root);
}

export async function createBase(mr: MapRenderer, base: string, token: number): Promise<boolean> {
	mr.map?.remove();
	mr.map = undefined;
	mr.legend = undefined;
	mr.ranking = undefined;
	mr.rankingSig = "";
	mr.mapEl.empty();
	const s = mr.plugin.settings;
	const zoomAnimation = motionMs(s, 1) > 0;
	if (base === WORLD_MAP) {
		const map = leafletMap(mr.mapEl, { zoomControl: mr.embedded, worldCopyJump: true, attributionControl: true, scrollWheelZoom: !mr.embedded, zoomAnimation, fadeAnimation: zoomAnimation });
		L.tileLayer(s.tileUrl, { attribution: s.tileAttribution, maxZoom: s.tileMaxZoom }).addTo(map);
		map.setView(s.defaultCenter, s.defaultZoom);
		mr.setup(map);
		return true;
	}
	const mapEntity = mr.plugin.index.get(base);
	const imagePath = mr.imageFor(mapEntity);
	const url = resourceUrl(mr.plugin, imagePath);
	// The picture isn't on this device (too big for the sync plan, say) but its phone copy is:
	// show the copy over the size the map note records.
	const raw = mapEntity?.props["image-size"];
	const noted = Array.isArray(raw) && raw.length === 2 ? (raw.map(Number) as [number, number]) : undefined;
	const copyOnly = mapEntity && !url && noted?.every((n) => Number.isFinite(n) && n > 0) ? phoneCopyByName(mr.plugin, asText(mapEntity.props.image ?? "")) : undefined;
	if (copyOnly && noted) {
		mr.stage = "showing the phone copy (the picture itself isn't on this device)";
		[mr.imageWidth, mr.imageHeight] = noted;
		const bounds: L.LatLngBoundsExpression = [[0, 0], [noted[1], noted[0]]];
		const map = leafletMap(mr.mapEl, { zoomControl: mr.embedded, crs: L.CRS.Simple, minZoom: -5, maxZoom: 4, zoomSnap: 0.25, zoomDelta: 0.5, wheelDebounceTime: 90, wheelPxPerZoomLevel: 90, attributionControl: false, scrollWheelZoom: !mr.embedded, maxBounds: L.latLngBounds(bounds).pad(0.5), zoomAnimation, fadeAnimation: zoomAnimation });
		mr.imageLayer = L.imageOverlay(mr.plugin.app.vault.getResourcePath(copyOnly), bounds, { className: "universeview-map-image" }).addTo(map);
		mr.currentImage = undefined;
		mr.shownImage = copyOnly.path;
		map.fitBounds(bounds);
		mr.setup(map);
		mr.stage = "map made";
		return true;
	}
	if (!mapEntity || !url) {
		emptyState(
			mr.root,
			"map",
			mapEntity ? "This map has no image" : "Map not found",
			"A map note needs `type: map` and `image: [[your-map.png]]`.",
		);
		return false;
	}
	// The picture's size: as the map note records it (no need to open a huge picture just to
	// measure it), else read from the picture, giving up rather than waiting for ever.
	const recorded = mr.recordedSize(mapEntity, imagePath);
	mr.stage = recorded ? "size from the map note" : "measuring the picture";
	const size = recorded ?? (await loadImageSize(url, Platform.isMobile ? 8000 : 30000));
	// A newer refresh started while the image loaded; let that one build the map.
	if (token !== mr.token) return false;
	if (!size) {
		emptyState(mr.root, "image-off", "Couldn't load the map image", Platform.isMobile ? `${mapEntity.mapImage ?? ""}: it may be too big for this device. Open the map once on a computer and UniverseView saves a phone-sized copy that syncs here.` : mapEntity.mapImage ?? "");
		return false;
	}
	mr.stage = `preparing the picture (${size[0]}×${size[1]})`;
	const picture = await mr.pictureLayer(imagePath!, url, size, size[0], size[1]);
	if (token !== mr.token) return false;
	mr.stage = `making the map (${picture.layer ? (picture.tiled ? "tiled picture" : "picture") : "no picture"})`;
	[mr.imageWidth, mr.imageHeight] = size;
	if (!recorded) mr.checkImageSize(mapEntity, size);
	const bounds: L.LatLngBoundsExpression = [[0, 0], [size[1], size[0]]];
	const map = leafletMap(mr.mapEl, {
		// Zoom buttons: in the toolbar on the full view (like every view), on the map itself only where there is no toolbar.
		zoomControl: mr.embedded,
		crs: L.CRS.Simple,
		minZoom: -5,
		maxZoom: 4,
		zoomSnap: 0.25,
		zoomDelta: 0.5,
		// A trackpad or a fine wheel sends many small scrolls: gathered into fewer, bigger zoom steps,
		// each of which redraws the map, so zooming is smoother.
		wheelDebounceTime: 90,
		wheelPxPerZoomLevel: 90,
		attributionControl: false,
		scrollWheelZoom: !mr.embedded,
		maxBounds: L.latLngBounds(bounds).pad(0.5),
		zoomAnimation,
		fadeAnimation: zoomAnimation,
	});
	mr.imageLayer = picture.layer ?? L.layerGroup();
	mr.imageLayer.addTo(map);
	mr.currentImage = imagePath;
	mr.shownImage = picture.layer ? picture.shown : undefined;
	mr.root.toggleClass("is-tiled", picture.tiled);
	mr.showPictureNote(picture.note);
	map.fitBounds(bounds);
	mr.setup(map);
	mr.stage = "map made";
	return true;
}

/** The size the map note records for its main picture (`image-size:`), when it's that picture being shown. */
export function recordedSize(mr: MapRenderer, m: Entity, imagePath: string | undefined): [number, number] | undefined {
	if (!imagePath || imagePath !== m.mapImage) return undefined;
	const raw = m.props["image-size"];
	const s = Array.isArray(raw) && raw.length === 2 ? (raw.map(Number) as [number, number]) : undefined;
	return s && s.every((n) => Number.isFinite(n) && n > 0) ? s : undefined;
}

/**
 * The layer that shows a picture over `w` × `h` of map: tiles for a huge one on a computer (which
 * also saves its phone copy), its phone copy on a phone or tablet, or the picture as it is.
 * `note` says why a phone shows no picture.
 */
export async function pictureLayer(mr: MapRenderer, path: string, url: string, size: [number, number], w: number, h: number, cls = "universeview-map-image"): Promise<{ layer?: L.Layer; tiled: boolean; note?: string; shown?: string }> {
	const bounds: L.LatLngBoundsExpression = [[0, 0], [h, w]];
	if (Platform.isMobile && tooBigForPhone(size)) {
		const copy = phoneCopy(mr.plugin, path);
		if (copy) return { layer: L.imageOverlay(mr.plugin.app.vault.getResourcePath(copy), bounds, { className: cls }), tiled: false, shown: copy.path };
		return { tiled: false, note: `This map's picture (${size[0]} × ${size[1]} px) is too big to open on a phone or tablet. Open this map once on your computer: UniverseView saves a phone-sized copy in “UniverseView/Map copies”, which syncs here like any file. Borders, pins and names work meanwhile.` };
	}
	// Very large images are cut into tiles drawn on demand, so panning and zooming stay smooth.
	// Loaded before the map is made, so a newer refresh never finds this one's map half-built.
	const tiled = Math.max(size[0], size[1]) > TILE_ABOVE ? await TiledImageLayer.load(mr.plugin, path, url, size, w, h) : null;
	return { layer: tiled ?? L.imageOverlay(url, bounds, { className: cls }), tiled: !!tiled, shown: path };
}

/** A line over the map saying why there's no picture (on a phone, before its copy exists). */
export function showPictureNote(mr: MapRenderer, note: string | undefined) {
	mr.root.querySelector(".uv-picture-note")?.remove();
	if (!note) return;
	const box = el("div", { cls: "uv-picture-note" }, mr.root);
	icon(el("span", {}, box), "image-off");
	el("span", { text: note }, box);
	const x = el("button", { cls: "clickable-icon", attr: { "aria-label": "Dismiss" } }, box);
	icon(x, "x");
	x.addEventListener("click", () => box.remove());
}
