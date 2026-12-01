import { el, icon } from "../render/common";
import { foldArrow } from "./fold";

/**
 * One look for every editor and tool panel (the map's Create panel is the model): a surface in the map's
 * Theme tone (`--uv-hud-*`, see styles-maptools.css), a head, titled sections of tiles, slider rows and a
 * footer of buttons. Tiles come in two layouts, chosen by their section: "rows" (icon left, name and a
 * line of hint) and "pics" (a picture or icon over its name). The surface's shape follows Appearance's
 * edge style; tiles take its corner radius only, so their tone line and lit edge stay.
 */

export interface PanelTile {
	/** A Lucide icon, or `picture` to draw something of its own (a swatch, a badge, an image). */
	icon?: string;
	picture?: (box: HTMLElement) => void;
	label: string;
	hint?: string;
	/** The tooltip and accessible name (defaults to the label and hint). */
	tip?: string;
	on?: boolean;
	danger?: boolean;
	cls?: string;
	run: (evt: MouseEvent) => void;
}

/** The panel's surface. `float` gives it the floating shadow (over a map); in a window or a page it lies flat. */
export function toolPanel(parent: HTMLElement, o: { cls?: string; float?: boolean; label?: string } = {}): HTMLElement {
	const attr: Record<string, string> = o.label ? { role: "dialog", "aria-label": o.label } : {};
	return el("div", { cls: ["uv-tp", o.float ? "is-float" : "", o.cls ?? ""].filter(Boolean).join(" "), attr }, parent);
}

/** The head: a title, a line under it, and a close button when there's somewhere to close to. */
export function panelHead(panel: HTMLElement, o: { title: string; sub?: string; swatch?: boolean; onClose?: () => void; closeTip?: string; fold?: { folded: boolean; save: (folded: boolean) => void } }): HTMLElement {
	const head = el("div", { cls: "uv-tp-head" }, panel);
	if (o.swatch) el("span", { cls: "uv-tp-swatch" }, head);
	el("strong", { cls: "uv-tp-title", text: o.title }, head);
	if (o.sub) el("span", { cls: "uv-tp-sub", text: o.sub }, head);
	// A small arrow folds everything under the head (the head and the arrow stay).
	if (o.fold) {
		const f = o.fold;
		panel.toggleClass("is-folded", f.folded);
		const arrow = foldArrow(head, { folded: f.folded, shown: `Fold ${o.title.toLowerCase()}`, hidden: `Show ${o.title.toLowerCase()}`, set: (folded) => {
			panel.toggleClass("is-folded", folded);
			f.save(folded);
		} });
		arrow.addClass("uv-tp-fold");
	}
	if (o.onClose) {
		const close = el("button", { cls: "clickable-icon uv-tp-close", attr: { "aria-label": o.closeTip ?? "Close" } }, head);
		icon(close, "x");
		close.addEventListener("click", (evt) => {
			evt.stopPropagation();
			o.onClose?.();
		});
	}
	return head;
}

/** A titled section; returns its grid, for tiles. */
export function panelSection(parent: HTMLElement, label: string | undefined, layout: "rows" | "pics" = "rows"): HTMLElement {
	const section = el("div", { cls: "uv-tp-section" }, parent);
	if (label) el("div", { cls: "uv-tp-label", text: label }, section);
	return el("div", { cls: `uv-tp-grid is-${layout}` }, section);
}

/** A tile: what it starts or picks. A lit tile (`on`) is the running tool or the picked kind. */
export function panelTile(grid: HTMLElement, t: PanelTile): HTMLButtonElement {
	const tip = t.tip ?? (t.hint ? `${t.label}: ${t.hint}` : t.label);
	const b = el("button", {
		cls: ["uv-tp-tile", t.on ? "is-on" : "", t.danger ? "is-danger" : "", t.cls ?? ""].filter(Boolean).join(" "),
		attr: { "aria-label": tip, title: tip, "aria-pressed": String(!!t.on) },
	}, grid);
	const pic = el("span", { cls: "uv-tp-icon" }, b);
	if (t.picture) t.picture(pic);
	else if (t.icon) icon(pic, t.icon);
	el("span", { cls: "uv-tp-name", text: t.label }, b);
	if (t.hint && grid.hasClass("is-rows")) el("span", { cls: "uv-tp-hint", text: t.hint }, b);
	b.addEventListener("click", (evt) => {
		evt.stopPropagation();
		t.run(evt);
	});
	return b;
}

/** Lights one tile of a grid (a picked kind) and dims the rest. */
export function lightTile(grid: HTMLElement, tile: HTMLElement) {
	for (const b of Array.from(grid.querySelectorAll<HTMLElement>(".uv-tp-tile"))) {
		b.toggleClass("is-on", b === tile);
		b.setAttribute("aria-pressed", String(b === tile));
	}
}

/** A labelled slider with its value. `input` follows the drag; `change` fires once it's let go. */
export function panelSlider(parent: HTMLElement, o: { label: string; hint?: string; min: number; max: number; step: number; value: number; unit?: string; aria?: string; input: (v: number) => void; change?: (v: number) => void }): HTMLInputElement {
	const row = el("label", { cls: "uv-tp-slider", attr: o.hint ? { title: o.hint } : {} }, parent);
	el("span", { cls: "uv-tp-slider-label", text: o.label }, row);
	const input = el("input", { cls: "slider", attr: { type: "range", min: String(o.min), max: String(o.max), step: String(o.step), "aria-label": o.aria ?? o.label } }, row);
	const value = el("span", { cls: "uv-tp-value" }, row);
	input.value = String(o.value);
	const show = () => value.setText(`${input.value}${o.unit ?? ""}`);
	show();
	input.addEventListener("input", () => {
		show();
		o.input(Number(input.value));
	});
	if (o.change) input.addEventListener("change", () => o.change?.(Number(input.value)));
	return input;
}

/** A labelled row for any other control (a dropdown, a checkbox): returns the row to put it in. */
export function panelRow(parent: HTMLElement, label: string, hint?: string): HTMLElement {
	const row = el("label", { cls: "uv-tp-slider", attr: hint ? { title: hint } : {} }, parent);
	el("span", { cls: "uv-tp-slider-label", text: label }, row);
	return row;
}

/** The footer: buttons on the right, the main one last. */
export function panelFooter(panel: HTMLElement, buttons: { label: string; cta?: boolean; warning?: boolean; run: () => void }[]): HTMLElement {
	const foot = el("div", { cls: "uv-tp-foot" }, panel);
	for (const btn of buttons) {
		const b = el("button", { cls: btn.cta ? "mod-cta" : btn.warning ? "mod-warning" : "", text: btn.label }, foot);
		b.addEventListener("click", (evt) => {
			evt.stopPropagation();
			btn.run();
		});
	}
	return foot;
}
