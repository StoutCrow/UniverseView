import type UniverseViewPlugin from "../main";
import type { Entity } from "../types";
import { cultureColor, glyph, icon, resourceUrl, svg } from "./common";
import { GROUP_KINDS, groupKind } from "./houses";
import { drawArms, emblemOf } from "../ui/arms";

export const NATION_BAR = 26;

export { labelPlan, nameFits, type LabelPlan } from "./familylayout";
import { labelPlan } from "./familylayout";

export interface NationBar {
	/** Unique among what's drawn in this SVG: names its gradient and clip. */
	id: string;
	/** Where the bar goes, and its size, in the SVG's own coordinates. */
	left: number;
	top: number;
	width: number;
	height?: number;
	/** The part of those coordinates in view: the badge and name stay inside it. */
	viewLeft: number;
	viewRight: number;
	meta: string;
	/** Its name can be left off where something else needs the room. */
	label?: boolean;
}

/**
 * A nation's bar, as the lineage and the timeline both draw it: one function, so the two can't differ.
 * The bar fades to the current date while it stands, with a badge at its start (kept in view while the
 * bar is) holding its logo or its kind's icon, and its name inside where that fits, else just after it.
 */
export function drawNation(plugin: UniverseViewPlugin, e: Entity, g: SVGGElement, defs: SVGElement, o: NationBar) {
	const h = o.height ?? NATION_BAR;
	const color = e.color ?? cultureColor(plugin, e.key);
	const open = !e.end;
	const bar = svg("rect", { x: o.left, y: o.top, width: o.width, height: h, rx: h / 2, class: "universeview-lineage-bar" + (open ? " is-ongoing" : "") + (e.start?.approx ? " is-approx" : "") }, g);
	if (open) {
		const id = `universeview-lineage-fade-${o.id}`;
		const grad = svg("linearGradient", { id, x1: 0, x2: 1, y1: 0, y2: 0 }, defs);
		svg("stop", { offset: Math.max(0, 1 - Math.min(0.5, 80 / o.width)), "stop-color": color, "stop-opacity": 0.55 }, grad);
		svg("stop", { offset: 1, "stop-color": color, "stop-opacity": 0.04 }, grad);
		bar.setAttribute("style", `fill: url(#${id})`);
	}
	const bx = Math.min(Math.max(o.left, o.viewLeft + 2), o.left + o.width - h) + h / 2;
	const badge = svg("g", { class: "universeview-lineage-badge", transform: `translate(${bx},${o.top + h / 2})` }, g);
	svg("circle", { r: h / 2 - 2, class: "universeview-lineage-badge-bg" }, badge);
	const logo = resourceUrl(plugin, e.logo ?? e.image);
	const kindIcon = GROUP_KINDS[groupKind(plugin, e)].icon;
	// A coat of arms wins over a logo: a shield reads at this size where a picture in a circle doesn't.
	const arms = plugin.settings.heraldryOnCards === false ? null : emblemOf(plugin, e);
	if (arms) {
		badge.classList.add("has-arms");
		drawArms(badge, arms, { x: -(h / 2 - 5), y: -(h / 2 - 3), width: h - 10, height: h - 6 });
	} else if (logo) {
		const clipId = `universeview-lineage-clip-${o.id}`;
		svg("circle", { r: h / 2 - 3 }, svg("clipPath", { id: clipId }, defs));
		svg("image", { href: logo, x: -(h / 2 - 3), y: -(h / 2 - 3), width: h - 6, height: h - 6, "clip-path": `url(#${clipId})`, preserveAspectRatio: "xMidYMid slice" }, badge);
	} else {
		const fo = svg("foreignObject", { x: -7, y: -7, width: 14, height: 14, class: "uv-lin-badge-icon" }, badge);
		const holder = createDiv();
		fo.appendChild(holder);
		if (!glyph(holder, e.icon ?? kindIcon)) icon(holder, kindIcon);
	}
	if (o.label === false) return;
	const plan = labelPlan({ name: e.name, meta: o.meta, left: o.left, width: o.width, h, viewLeft: o.viewLeft, viewRight: o.viewRight });
	if (!plan.name) return;
	const label = svg("text", { x: plan.x, y: o.top + h / 2 + 4, class: "universeview-lineage-label" + (plan.inside ? "" : " is-outside"), "text-anchor": plan.end ? "end" : "start" }, g);
	svg("tspan", { class: "universeview-lineage-name" }, label).textContent = plan.name;
	if (plan.meta) svg("tspan", { class: "universeview-lineage-meta", dx: 8 }, label).textContent = plan.meta;
	// The full name, when it had to be cut.
	if (plan.name !== e.name) svg("title", {}, label).textContent = e.name;
}
