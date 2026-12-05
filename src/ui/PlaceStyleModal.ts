import { Setting, TFile, setIcon } from "obsidian";
import type UniverseViewPlugin from "../main";
import { PIN_SIZES, type Entity, type PinSize } from "../types";
import { CATEGORY_SCALE, parseMapCategories, placeCategories } from "../settings";
import { FUTURE_KINDS, MODERN_KINDS } from "../index/worldsetting";
import { PLACE_GROUPS, PLACE_KINDS, TERRITORY_WORDS, groupOfKind, normaliseKind, type PlaceGroup } from "../index/placekinds";
import { TextPrompt } from "../views/DashboardView";
import { cssVar, entityColor, helpTip, isDarkTheme, placeColours } from "../render/common";
import { PALETTES, SECONDARY_STYLES, forTheme, iconContrast, parseColour, readableOn, toHex, type PlaceColours, type SecondaryStyle } from "../index/placecolour";

const SIZE_KEYS = ["pin-size", "pin_size", "pinsize", "map-size", "size"];
const LAYER_KEYS = ["layer", "map-layer", "map_layer", "zoom-layer", "zoom_layer"];

export const LAYER_NAMES = ["Always shown", "Shown from a little zoom", "Shown when zoomed in", "Shown when zoomed in close", "Only when zoomed right in"];

/** Every kind of place worth offering: common ones, the settings' and the vault's own. */
export function placeKinds(plugin: UniverseViewPlugin): string[] {
	return placeKindGroups(plugin).flatMap(([, kinds]) => kinds);
}

/**
 * Words that are not kinds of place: a title's tier (kingdom, province, county…) is set under Tier, a role
 * (capital, port) is a trait, and a spelling (fortress for fort) is the same kind. They are read, never offered.
 */
const notAKind = (k: string) => TERRITORY_WORDS.includes(k) || normaliseKind(k).kind !== k.toLowerCase();

/**
 * The kinds of place to offer, grouped by type of place (index/placekinds.ts). Land, water and sites are always
 * listed; settlements, structures and space show what a vault's setting or its own notes use.
 */
export function placeKindGroups(plugin: UniverseViewPlugin): [string, string[]][] {
	const setting = plugin.settingFor();
	const later = setting === "modern" || setting === "futuristic";
	const inSettings = new Set(parseMapCategories(plugin.settings.mapCategories).keys());
	const used = new Set(plugin.index.all("place").map((p) => normaliseKind(p.category).kind).filter((k): k is string => !!k));
	const wanted = (kind: string, core: boolean, group: PlaceGroup) => {
		if (["land", "water", "site"].includes(group) || core || used.has(kind) || inSettings.has(kind)) return true;
		if (FUTURE_KINDS.has(kind)) return setting === "futuristic";
		if (MODERN_KINDS.has(kind)) return later;
		return false;
	};
	const groups: [string, string[]][] = [];
	const known = new Set<string>();
	for (const [group, label] of PLACE_GROUPS) {
		if (group === "territory") continue;
		const kinds = PLACE_KINDS.filter((d) => d.group === group && wanted(d.kind, !!d.core, group)).map((d) => d.kind);
		kinds.forEach((x) => known.add(x));
		if (kinds.length) groups.push([label, kinds]);
	}
	// Space only for futuristic worlds and vaults that use it.
	const space = setting === "futuristic" || [...used].some((k) => groupOfKind(k) === "space");
	const others = new Set<string>();
	for (const kind of [...inSettings, ...used]) if (!known.has(kind) && !notAKind(kind) && !groupOfKind(kind)) others.add(kind);
	return [...groups.filter(([name]) => name !== "Space" || space), ...(others.size ? [["Other", [...others].sort()] as [string, string[]]] : [])];
}
/** What a place gets when it doesn't say: its kind's size and layer from the settings, or built-in ones. */
export function kindDefaults(plugin: UniverseViewPlugin, kind?: string): { size?: PinSize; layer: number } {
	if (!kind) return { layer: 1 };
	const cat = placeCategories(plugin.settings.mapCategories).get(kind);
	const builtin = CATEGORY_SCALE[kind];
	return { size: cat?.size ?? builtin?.size, layer: cat?.layer ?? builtin?.layer ?? 1 };
}

/** Writes a place's kind, pin size and layer, reusing whichever property name the note already has. */
export async function savePlaceStyle(plugin: UniverseViewPlugin, key: string, values: { kind?: string | null; size?: PinSize | null; layer?: number | null; color?: string | null; color2?: string | null; iconColor?: string | null; colorStyle?: SecondaryStyle | null }) {
	const file = plugin.app.vault.getAbstractFileByPath(key);
	if (!(file instanceof TFile)) return;
	const current = plugin.index.get(key)?.category;
	const label = values.kind !== undefined ? "Change kind" : values.size !== undefined ? "Change pin size" : values.layer !== undefined ? "Change map layer" : "Change colours";
	await plugin.editFrontmatter(file, (fm) => {
		const put = (keys: string[], fallback: string, v: unknown, owns: (old: unknown) => boolean = () => true) => {
			const existing = keys.find((k) => k in fm && owns(fm[k]));
			const k = existing ?? fallback;
			if (v === null || v === "") delete fm[k];
			else fm[k] = v;
		};
		if (values.kind !== undefined) plugin.setKindMark(fm, current, values.kind || null);
		// "size:" may mean something else in a note (a population, an area), so only reuse it when it holds a pin size.
		if (values.size !== undefined) put(SIZE_KEYS, "pin-size", values.size, (old) => /^(tiny|small|medium|large|huge|[1-5])$/i.test(String(old)));
		if (values.layer !== undefined) put(LAYER_KEYS, "layer", values.layer);
		if (values.color !== undefined) put(["color", "colour"], "color", values.color);
		if (values.color2 !== undefined) put(["color2", "colour2", "secondary-color", "secondary-colour", "secondary_color"], "color2", values.color2);
		if (values.iconColor !== undefined) put(["icon-color", "icon-colour", "icon_color"], "icon-color", values.iconColor);
		if (values.colorStyle !== undefined) put(["color-style", "colour-style", "color_style"], "color-style", values.colorStyle);
	}, label);
}

/** A setting row whose explanation sits behind a "?" by its name. */
function tipped(container: HTMLElement, name: string, help: string): Setting {
	const s = new Setting(container).setName(name);
	helpTip(s.nameEl, help);
	return s;
}

/** Kind, size and layer pickers for a place, saved as they change. */
export function placeStyleFields(container: HTMLElement, plugin: UniverseViewPlugin, place: Entity, onSaved?: () => void) {
	const save = (v: Parameters<typeof savePlaceStyle>[2]) => void savePlaceStyle(plugin, place.key, v).then(() => onSaved?.());
	let kind = place.category;
	const defaults = () => kindDefaults(plugin, kind);
	let sizeDrop: { selectEl: HTMLSelectElement } | undefined;
	let layerDrop: { selectEl: HTMLSelectElement } | undefined;
	const autoLabels = () => {
		const d = defaults();
		if (sizeDrop) sizeDrop.selectEl.options[0].text = `Automatic (${d.size ?? "by number of events"})`;
		if (layerDrop) layerDrop.selectEl.options[0].text = `Automatic (layer ${d.layer})`;
	};

	tipped(container, "Kind", "What it is: a town, a castle, an island, a continent… For a region this is its landform. Sets the pin's colour and icon, and its default size and layer. A title's rank (kingdom, county…) isn't a kind: set it under Tier.")
		.addDropdown((d) => {
			const cap = (k: string) => k.charAt(0).toUpperCase() + k.slice(1);
			d.addOption("", "None");
			const offered = new Set<string>();
			for (const [group, kinds] of placeKindGroups(plugin)) {
				const og = d.selectEl.createEl("optgroup", { attr: { label: group } });
				for (const k of kinds) {
					og.createEl("option", { text: cap(k), value: k });
					offered.add(k);
				}
			}
			// A kind the note already has that isn't offered (a title's tier from an older note): kept, so it isn't lost.
			if (kind && !offered.has(kind)) d.addOption(kind, `${cap(kind)} (a title's tier: set it under Tier)`);
			d.addOption("__other", "Other…");
			d.setValue(kind ?? "");
			d.onChange((v) => {
				if (v === "__other") {
					d.setValue(kind ?? "");
					new TextPrompt(plugin, "Kind of place (e.g. outpost, shrine)", "", (raw) => {
						const name = raw.trim().toLowerCase();
						d.selectEl.add(new Option(name.charAt(0).toUpperCase() + name.slice(1), name), d.selectEl.options.length - 1);
						d.setValue(name);
						kind = name;
						autoLabels();
						save({ kind: name });
					}).open();
					return;
				}
				kind = v || undefined;
				autoLabels();
				save({ kind: v || null });
			});
		});

	tipped(container, "Pin size", "How big the pin is drawn. Automatic takes it from the kind of place, or from how many events happened there.")
		.addDropdown((d) => {
			sizeDrop = d;
			d.addOption("", "Automatic");
			for (const s of PIN_SIZES) d.addOption(s, s.charAt(0).toUpperCase() + s.slice(1));
			d.setValue(place.pinSize ?? "");
			d.onChange((v) => save({ size: (v || null) as PinSize | null }));
		});

	tipped(container, "Layer", "How far you must zoom in before the place shows: 1 is always, 5 only when zoomed right in. Automatic takes it from the kind of place, or from its tier as a title (counties a little in, towns further).")
		.addDropdown((d) => {
			layerDrop = d;
			d.addOption("", "Automatic");
			for (const [i, name] of LAYER_NAMES.entries()) d.addOption(String(i + 1), `${i + 1}: ${name}`);
			d.setValue(place.layer ? String(place.layer) : "");
			d.onChange((v) => save({ layer: v ? Number(v) : null }));
		});
	autoLabels();
	placeColourFields(container, plugin, place, onSaved);
}

/** A colour as the picker wants it (#rrggbb), from hex, rgb(), hsl() or a theme token. */
const asHex = (c: string | undefined, fallback = "#888888") => {
	const rgb = parseColour(c, cssVar);
	return rgb ? toHex(rgb) : fallback;
};

/**
 * Primary, secondary and icon colour pickers for a place, with a live preview of its pin and its land, palettes
 * (the theme's own and colour-blind-safe sets) and a contrast check. Saved to the note as they change; "Use for this
 * kind" keeps them as the default for every place of its kind (Settings).
 */
export function placeColourFields(container: HTMLElement, plugin: UniverseViewPlugin, place: Entity, onSaved?: () => void) {
	const own: PlaceColours = { color: place.color, color2: place.color2, iconColor: place.iconColor, style: place.colorStyle };
	const wrap = container.createDiv({ cls: "uv-colour-fields" });
	const preview = wrap.createDiv({ cls: "uv-colour-preview" });
	const pinHost = preview.createDiv({ cls: "universeview-pin uv-static" });
	const dot = pinHost.createSpan({ cls: "universeview-pin-dot has-icon" });
	const glyphEl = dot.createSpan({ cls: "universeview-pin-glyph" });
	setIcon(glyphEl, place.icon && /^[a-z0-9-]+$/.test(place.icon) ? place.icon : "map-pin");
	const land = preview.createDiv({ cls: "uv-land-preview" });
	const note = wrap.createDiv({ cls: "universeview-dash-muted" });

	/** What each part shows now: the note, else its kind, else the setting, else what the map falls back to. */
	const effective = () => {
		const r = placeColours(plugin, { ...place, ...own, color: own.color, color2: own.color2, iconColor: own.iconColor, colorStyle: own.style });
		const fill = r.color ?? entityColor(plugin, { ...place, color: undefined });
		const fillRgb = parseColour(fill, cssVar);
		const icon = r.iconColor ?? (fillRgb ? readableOn(fillRgb) : "#ffffff");
		return { fill, icon, second: r.color2, style: r.style ?? "none", autoIcon: !r.iconColor };
	};
	const draw = () => {
		const e = effective();
		const second = parseColour(e.second, cssVar);
		const sc = second ? forTheme(second, isDarkTheme()) : undefined;
		for (const c of Array.from(pinHost.classList)) if (c.startsWith("pin-2-")) pinHost.removeClass(c);
		pinHost.style.setProperty("--pin-color", e.fill);
		pinHost.style.setProperty("--pin-icon-color", e.icon);
		pinHost.style.setProperty("--dot", "30px");
		if (sc && e.style !== "none") {
			pinHost.addClass(`pin-2-${e.style}`);
			pinHost.style.setProperty("--pin-color-2", sc);
		}
		land.style.setProperty("--c1", e.fill);
		land.style.setProperty("--c2", sc ?? e.fill);
		land.dataset.style = sc ? e.style : "none";
		const k = iconContrast(e.icon, e.fill, cssVar);
		note.setText(!k ? "" : k.ok ? `Icon on fill: ${k.ratio.toFixed(1)} to 1.${e.autoIcon ? " Black or white is picked for you." : ""}` : `Low contrast, ${k.ratio.toFixed(1)} to 1: the icon is hard to see. Pick a lighter or darker icon colour.`);
		note.toggleClass("is-warning", !!k && !k.ok);
	};
	let timer = 0;
	const keep = (values: Parameters<typeof savePlaceStyle>[2]) => {
		draw();
		window.clearTimeout(timer);
		timer = window.setTimeout(() => void savePlaceStyle(plugin, place.key, values).then(() => onSaved?.()), 400);
	};
	type Part = "color" | "color2" | "iconColor";
	const pickers: Record<Part, { setValue(v: string): unknown } | undefined> = { color: undefined, color2: undefined, iconColor: undefined };
	const set = (part: Part, value: string | undefined) => {
		own[part] = value;
		pickers[part]?.setValue(asHex(value ?? (part === "color" ? effective().fill : part === "iconColor" ? effective().icon : undefined)));
		keep({ [part]: value ?? null });
	};
	const row = (part: Part, name: string, help: string, auto: string) => {
		const s = tipped(wrap, name, help);
		s.addColorPicker((c) => {
			pickers[part] = c;
			c.setValue(asHex(own[part], part === "color" ? asHex(effective().fill) : part === "iconColor" ? asHex(effective().icon) : "#888888"));
			c.onChange((v) => {
				own[part] = v;
				keep({ [part]: v });
			});
		});
		s.addExtraButton((b) => b.setIcon("rotate-ccw").setTooltip(auto).onClick(() => set(part, undefined)));
	};
	row("color", "Primary colour", "The pin and the land's fill. Map modes that paint by group still paint over the land.", "Back to the kind's colour or the automatic one");
	tipped(wrap, "Secondary style", "How the secondary colour shows: a ring round the pin and the land's edge, stripes, a gradient to the secondary colour, or a glow.")
		.addDropdown((d) => {
			for (const [id, label] of SECONDARY_STYLES) d.addOption(id, label);
			d.setValue(own.style ?? (own.color2 ? "ring" : "none"));
			d.onChange((v) => {
				own.style = v as SecondaryStyle;
				keep({ colorStyle: v as SecondaryStyle });
			});
		});
	row("color2", "Secondary colour", "The ring, stripe, gradient end or glow, as chosen under Secondary style.", "Remove the secondary colour");
	row("iconColor", "Icon colour", "The icon on the pin. Left automatic, it is black or white, whichever reads better on the fill.", "Automatic icon colour");

	// Palettes: click a swatch to set the colour chosen beside them.
	let target: Part = "color";
	const pal = tipped(wrap, "Palette", "Colours from your theme, and two sets that stay apart for people with colour blindness. Click a swatch to use it for the part chosen here.");
	let swatches: HTMLElement | undefined;
	const fillPalette = (id: string) => {
		swatches?.empty();
		const list = PALETTES.find((p) => p.id === id)?.colours ?? [];
		for (const c of list) {
			const hex = asHex(c, "");
			if (!hex) continue;
			const b = swatches?.createEl("button", { cls: "uv-swatch", attr: { "aria-label": hex } });
			b?.style.setProperty("--c", hex);
			b?.addEventListener("click", () => set(target, hex));
		}
	};
	pal.addDropdown((d) => {
		for (const p of PALETTES) d.addOption(p.id, p.label);
		d.onChange(fillPalette);
	});
	pal.addDropdown((d) => {
		d.addOption("color", "Primary").addOption("color2", "Secondary").addOption("iconColor", "Icon");
		d.onChange((v) => (target = v as Part));
	});
	swatches = wrap.createDiv({ cls: "uv-swatches" });
	fillPalette(PALETTES[0].id);

	if (place.category) {
		const kind = place.category;
		new Setting(wrap).setName(`Default for ${kind} places`).setDesc("Every place of this kind wears these colours unless its own note says otherwise.")
			.addButton((b) => b.setButtonText("Use for this kind").onClick(async () => {
				const next: PlaceColours = { color: own.color, color2: own.color2, iconColor: own.iconColor, style: own.style };
				plugin.settings.kindColours = { ...plugin.settings.kindColours, [kind]: next };
				await plugin.saveSettings();
				onSaved?.();
			}))
			.addExtraButton((b) => b.setIcon("rotate-ccw").setTooltip("Clear this kind's default").onClick(async () => {
				const all = { ...plugin.settings.kindColours };
				delete all[kind];
				plugin.settings.kindColours = all;
				await plugin.saveSettings();
				onSaved?.();
			}));
	}
	draw();
}
