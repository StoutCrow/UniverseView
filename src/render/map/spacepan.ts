/**
 * Hold Space and drag to move the map while a tool has taken the mouse over (brush, bucket, lasso,
 * lines, painting lands). The drag is caught before the tool sees it, so no tool needs to know.
 */
import type { MapRenderer } from "./renderer";

export function spacePan(renderer: () => MapRenderer | undefined): () => void {
	let held = false;
	let last: { x: number; y: number } | undefined;
	let dragged = false;
	const mr0 = renderer();
	const doc = mr0?.root.doc;
	if (!doc) return () => undefined;
	const set = (on: boolean) => {
		held = on;
		if (!on) last = undefined;
		renderer()?.root.toggleClass("is-space-panning", on);
	};
	const onKey = (evt: KeyboardEvent) => {
		if (evt.code !== "Space") return;
		const mr = renderer();
		if (evt.type === "keyup") {
			if (!held) return;
			set(false);
		} else {
			// Only where Space would otherwise be lost: a tool holds the mouse, over this map, and nobody is typing.
			if (!mr?.map || mr.map.dragging.enabled() || !mr.root.matches(":hover") || (evt.target as HTMLElement | null)?.closest?.("input, textarea, select, [contenteditable='true']")) return;
			if (!held) set(true);
		}
		evt.preventDefault();
		evt.stopPropagation();
	};
	const onPointer = (evt: PointerEvent) => {
		const mr = renderer();
		if (!mr?.map) return;
		if (evt.type === "pointerdown") {
			dragged = false;
			if (!held || !mr.root.contains(evt.target as Node) || !(evt.target as HTMLElement).closest(".leaflet-container")) return;
			last = { x: evt.clientX, y: evt.clientY };
			dragged = true;
		} else if (!last) return;
		else if (evt.type === "pointermove") {
			mr.map.panBy([last.x - evt.clientX, last.y - evt.clientY], { animate: false });
			last = { x: evt.clientX, y: evt.clientY };
		} else last = undefined;
		evt.preventDefault();
		evt.stopPropagation();
	};
	// The click that ends a drag is not the tool's either.
	const onClick = (evt: MouseEvent) => {
		if (!dragged) return;
		dragged = false;
		evt.preventDefault();
		evt.stopPropagation();
	};
	const pointers = ["pointerdown", "pointermove", "pointerup", "pointercancel"] as const;
	doc.addEventListener("keydown", onKey, true);
	doc.addEventListener("keyup", onKey, true);
	for (const type of pointers) doc.addEventListener(type, onPointer, true);
	doc.addEventListener("click", onClick, true);
	return () => {
		set(false);
		doc.removeEventListener("keydown", onKey, true);
		doc.removeEventListener("keyup", onKey, true);
		for (const type of pointers) doc.removeEventListener(type, onPointer, true);
		doc.removeEventListener("click", onClick, true);
	};
}
