import { el, icon } from "../render/common";

/** A small arrow that stays visible when everything beside it is folded. `set` is called with the new state. */
export function foldArrow(parent: HTMLElement, o: { folded: boolean; shown: string; hidden: string; set: (folded: boolean) => void }): HTMLElement {
	const b = el("button", { cls: "clickable-icon uv-fold", attr: { "aria-expanded": String(!o.folded) } }, parent);
	let folded = o.folded;
	const draw = () => {
		b.empty();
		icon(b, folded ? "chevron-down" : "chevron-up");
		const label = folded ? o.hidden : o.shown;
		b.setAttribute("aria-label", label);
		b.setAttribute("title", label);
		b.setAttribute("aria-expanded", String(!folded));
	};
	draw();
	b.addEventListener("click", (evt) => {
		evt.stopPropagation();
		folded = !folded;
		draw();
		o.set(folded);
	});
	return b;
}
