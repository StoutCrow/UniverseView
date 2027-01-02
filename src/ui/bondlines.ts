/**
 * Rest the pointer on someone or something and lines show what it is tied to. One overlay for every
 * view: anything bound for a hover card carries its note's key, and that is all this needs.
 */
import type UniverseViewPlugin from "../main";
import { motionMs } from "../appearance";
import { bondsFor, chainBetween, type Bond, type BondKind, type BondOptions } from "../index/bonds";
import { el, svg } from "../render/common";
import { drawRails, strand, tagPill } from "./bondrails";

export type Keyed = Element & { uvKey?: string | (() => string) };

const LABELS: Record<BondKind, string> = {
	family: "Family", ally: "Ally", enemy: "Enemy", rival: "Rival", liege: "Above", vassal: "Below", nation: "Nation or house",
	"side-a": "One side", "side-b": "Other side", here: "Born, lived or died here", owner: "Held it", cause: "Cause", effect: "Effect", path: "How they are tied",
};

const keyOf = (node: Keyed) => (typeof node.uvKey === "function" ? node.uvKey() : (node.uvKey ?? (node as HTMLElement).dataset?.hover));
// Rows of the file tree carry theirs as data-hover.
const MARKED = "[data-uv-k], [data-hover]";

/** A map mark is a wrapper with no size of its own: its first child has it. */
function boxOf(node: Element): DOMRect {
	const r = node.getBoundingClientRect();
	return r.width || !node.firstElementChild ? r : boxOf(node.firstElementChild);
}

export function startBonds(plugin: UniverseViewPlugin) {
	let wait = 0;
	let source: Keyed | undefined;
	let last: string | undefined;
	let overlay: HTMLElement | undefined;
	let lit: Element[] = [];

	const clear = () => {
		window.clearTimeout(wait);
		overlay?.remove();
		overlay = undefined;
		for (const node of lit) node.removeClass("uv-bonded", ...Object.keys(LABELS).map((k) => `is-${k}`));
		lit = [];
		source = undefined;
	};
	plugin.register(clear);

	const optionsFor = (host: Element): BondOptions => {
		const day = plugin.clock.get();
		let pov: string | undefined;
		plugin.app.workspace.iterateAllLeaves?.((leaf) => {
			const view = leaf.view as unknown as { containerEl?: Element; options?: { pov?: string } };
			if (view.containerEl?.contains(host)) pov = view.options?.pov;
		});
		pov = plugin.povOf(pov);
		const known = pov ? plugin.knownTo(pov, day) : undefined;
		const tree = plugin.realms(day);
		return { day, known: known && ((k) => known.has(k)), realm: { under: (k) => tree.nodes.get(k)?.under, below: (k) => tree.nodes.get(k)?.children ?? [] } };
	};

	const draw = (node: Keyed, key: string, shift: boolean) => {
		const ms = motionMs(plugin.settings, 420);
		if (!ms || plugin.settings.bondLines === false || !node.isConnected) return;
		const host = node.closest(".view-content, .workspace-leaf-content, .universeview-view") ?? node.ownerDocument.body;
		const opts = optionsFor(host);
		// With Shift held, the chain from the last one pointed at to this one.
		const chain = shift && last && last !== key ? chainBetween(plugin.index, last, key, opts) : undefined;
		const bonds: Bond[] = chain ? chain.slice(1).map((to, i) => ({ from: chain[i], to, kind: "path", step: i })) : bondsFor(plugin.index, key, opts);
		if (!shift) last = key;
		if (!bonds.length) return;

		const box = host.getBoundingClientRect();
		const onScreen = new Map<string, Element[]>();
		for (const other of Array.from(host.querySelectorAll<Keyed>(MARKED))) {
			const r = boxOf(other);
			const k = keyOf(other);
			if (!k || !r.width || r.bottom < box.top || r.top > box.bottom || r.right < box.left || r.left > box.right) continue;
			onScreen.set(k, [...(onScreen.get(k) ?? []), other]);
		}
		/** Where a note is on screen; on a map, someone with no mark of their own is shown at their place. */
		const anchors = (k: string): Element[] => {
			if (k === key) return [node];
			const own = onScreen.get(k);
			if (own) return own;
			const e = plugin.index.get(k);
			for (const p of e ? [...e.residences.map((r) => r.ref), e.birthPlace, ...e.places] : []) {
				const at = p && onScreen.get(p.key);
				if (at) return at;
			}
			return [];
		};

		overlay = el("div", { cls: "uv-bonds", attr: { "aria-hidden": "true" } }, node.ownerDocument.body);
		overlay.setCssStyles({ left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
		const layer = svg("svg", { width: box.width, height: box.height }, overlay);
		if (node.matches(".universeview-dash-row")) {
			const name = (k: string) => plugin.index.get(k)?.name ?? k.replace(/^\?/, "");
			const missing = drawRails({ overlay, layer, box, node, bonds, labels: LABELS, ms, name, light: (row, kind) => { row.addClass("uv-bonded", `is-${kind}`); lit.push(row); } });
			if (chain || missing.length) {
				const note = el("div", { cls: "uv-bond-key is-rows" }, overlay);
				el("div", { cls: "uv-bond-note", text: chain ? chain.map(name).join(" → ") : `Not in view: ${missing.slice(0, 6).join(", ")}${missing.length > 6 ? ` and ${missing.length - 6} more` : ""}` }, note);
			}
			return;
		}
		// The family tree draws its own family lines: there, relatives only light up.
		const drawnAlready = !!host.querySelector(".universeview-family-cards");
		const missing: string[] = [];
		const middle = (a: Element) => {
			const r = boxOf(a);
			return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top];
		};
		const light = (a: Element, kind: BondKind) => {
			a.addClass("uv-bonded", `is-${kind}`);
			lit.push(a);
		};
		const placed: DOMRect[] = [];
		for (const b of bonds) {
			const from = anchors(b.from)[0];
			// Someone can be on screen twice: take the nearer.
			const away = (a: Element) => (from ? Math.hypot(middle(a)[0] - middle(from)[0], middle(a)[1] - middle(from)[1]) : 0);
			const to = anchors(b.to).sort((x, y) => away(x) - away(y))[0];
			if (!to) {
				missing.push(plugin.index.get(b.to)?.name ?? b.to.replace(/^\?/, ""));
				continue;
			}
			light(to, b.kind);
			if (!from || from === to || (drawnAlready && b.kind === "family")) continue;
			const [x1, y1] = middle(from);
			const [x2, y2] = middle(to);
			const bow = Math.min(90, Math.hypot(x2 - x1, y2 - y1) / 4);
			const delay = b.step * 160;
			strand(layer, `M${x1},${y1} Q${(x1 + x2) / 2},${(y1 + y2) / 2 - bow} ${x2},${y2}`, b.kind, x2, y2, delay, ms);
			// A tag under what it reaches, unless another is already there: the key still names the colours.
			const tag = el("div", { cls: "uv-strand-tags is-under" }, overlay);
			tag.setCssStyles({ left: `${x2}px`, top: `${boxOf(to).bottom - box.top + 2}px` });
			tagPill(tag, b.kind, LABELS[b.kind], delay + ms * 0.8);
			const r = tag.getBoundingClientRect();
			if (placed.some((o) => r.left < o.right && r.right > o.left && r.top < o.bottom && r.bottom > o.top)) tag.remove();
			else placed.push(r);
		}

		const key_ = el("div", { cls: "uv-bond-key" }, overlay);
		for (const kind of [...new Set(bonds.map((b) => b.kind))]) {
			const row = el("div", {}, key_);
			const swatch = svg("svg", { width: 24, height: 8 }, row);
			svg("path", { class: `uv-bond is-${kind}`, d: "M0,4 L24,4" }, swatch);
			row.append(`${LABELS[kind]} ${bonds.filter((b) => b.kind === kind).length}`);
		}
		if (chain) el("div", { cls: "uv-bond-note", text: chain.map((k) => plugin.index.get(k)?.name ?? k.replace(/^\?/, "")).join(" → ") }, key_);
		else if (missing.length) el("div", { cls: "uv-bond-note", text: `Not in this view: ${missing.slice(0, 6).join(", ")}${missing.length > 6 ? ` and ${missing.length - 6} more` : ""}` }, key_);
	};

	const over = (evt: PointerEvent) => {
		if (evt.pointerType === "touch") return;
		let node = evt.target as Keyed | null;
		while (node && node.uvKey === undefined && !(node as HTMLElement).dataset?.hover) node = node.parentElement;
		if (node === (source ?? null)) return;
		clear();
		if (!node) return;
		source = node;
		const key = keyOf(node);
		const shift = evt.shiftKey;
		if (key) wait = window.setTimeout(() => draw(node, key, shift), 350);
	};
	const watch = (doc: Document) => {
		plugin.registerDomEvent(doc, "pointerover", over, true);
		for (const type of ["pointerdown", "wheel"] as const) plugin.registerDomEvent(doc, type, () => clear(), true);
		plugin.registerDomEvent(doc, "keydown", (evt) => { if (evt.key === "Escape") clear(); }, true);
	};
	watch(activeDocument);
	plugin.registerEvent(plugin.app.workspace.on("window-open", (_, win) => watch(win.document)));
	plugin.registerEvent(plugin.app.workspace.on("layout-change", clear));
}
