import type { Menu } from "obsidian";
import type UniverseViewPlugin from "../main";
import type { Entity } from "../types";
import type { Viewpoint, ViewpointKind } from "../index/viewpoint";
import { addSubmenu, el, icon, uvMenu } from "../render/common";
import { GROUP_KINDS, groupKind } from "../render/houses";

const MAX_ITEMS = 12;

/** Human-readable label for a {@link Viewpoint}. */
export function viewpointLabel(vp: Viewpoint): string {
	if (vp.kind === "omniscient") return "Omniscient";
	if (vp.kind === "players") return "Players";
	return vp.name?.trim() || vp.kind;
}

function sameViewpoint(a: Viewpoint, b: Viewpoint): boolean {
	if (a.kind !== b.kind) return false;
	if (a.kind === "omniscient" || a.kind === "players") return true;
	if (a.key && b.key) return a.key === b.key;
	return (a.name ?? "") === (b.name ?? "");
}

function withAt(vp: Viewpoint, at: number | undefined): Viewpoint {
	return at === undefined ? vp : { ...vp, at };
}

function topEntities(list: Entity[], current: Viewpoint, kind: ViewpointKind): Entity[] {
	const sorted = [...list].sort((a, b) => b.importance - a.importance || a.name.localeCompare(b.name));
	const top = sorted.slice(0, MAX_ITEMS);
	if (current.kind === kind && current.key && !top.some((e) => e.key === current.key)) {
		const active = sorted.find((e) => e.key === current.key);
		if (active) return [...top.slice(0, MAX_ITEMS - 1), active];
	}
	return top;
}

/** Open an Obsidian menu to choose the active {@link Viewpoint}. */
export function openViewpointMenu(
	evt: MouseEvent,
	plugin: UniverseViewPlugin,
	current: Viewpoint,
	onPick: (vp: Viewpoint) => void,
): void {
	const menu = uvMenu();

	menu.addItem((item) =>
		item
			.setTitle("Omniscient")
			.setIcon("eye")
			.setChecked(current.kind === "omniscient")
			.onClick(() => onPick({ kind: "omniscient" })),
	);
	menu.addItem((item) =>
		item
			.setTitle("Players")
			.setIcon("users")
			.setChecked(current.kind === "players")
			.onClick(() => onPick(withAt({ kind: "players", name: "Players" }, current.at))),
	);

	const societies = plugin.index.all("culture");
	const groups: { title: string; icon: string; kind: ViewpointKind; items: Entity[] }[] = [
		{ title: "Cultures", icon: GROUP_KINDS.culture.icon, kind: "culture", items: societies.filter((e) => groupKind(plugin, e) === "culture") },
		{ title: "Faiths", icon: GROUP_KINDS.faith.icon, kind: "faith", items: societies.filter((e) => groupKind(plugin, e) === "faith") },
		{ title: GROUP_KINDS.realm.label, icon: GROUP_KINDS.realm.icon, kind: "realm", items: societies.filter((e) => groupKind(plugin, e) === "realm") },
		{ title: "People", icon: "user", kind: "person", items: plugin.index.all("person") },
	];

	const nonEmpty = groups
		.map((g) => ({ ...g, picked: topEntities(g.items, current, g.kind) }))
		.filter((g) => g.picked.length > 0);

	if (nonEmpty.length > 0) menu.addSeparator();

	for (const group of nonEmpty) {
		addSubmenu(menu, group.title, group.icon, (sub: Menu) => {
			for (const entity of group.picked) {
				const next = withAt({ kind: group.kind, key: entity.key, name: entity.name }, current.at);
				sub.addItem((item) =>
					item
						.setTitle(entity.name)
						.setChecked(sameViewpoint(current, next))
						.onClick(() => onPick(next)),
				);
			}
		});
	}

	menu.showAtMouseEvent(evt);
}

/** Lightweight toolbar button/chip displaying the active {@link Viewpoint} and opening {@link openViewpointMenu}. */
export function viewpointButton(
	parent: HTMLElement,
	plugin: UniverseViewPlugin,
	getCurrent: () => Viewpoint,
	onPick: (vp: Viewpoint) => void,
): { el: HTMLButtonElement; refresh: () => void } {
	const btn = el("button", {
		cls: "universeview-chip uv-viewpoint-chip",
		attr: { type: "button", "aria-haspopup": "menu", title: "Viewpoint: whose knowledge and perspective is shown" },
	}, parent);
	icon(el("span", { cls: "universeview-chip-icon" }, btn), "eye");
	const label = el("span", {}, btn);
	const refresh = () => {
		const vp = getCurrent();
		label.setText(viewpointLabel(vp));
		btn.toggleClass("is-set", vp.kind !== "omniscient");
		btn.setAttribute("aria-label", `Viewpoint: ${viewpointLabel(vp)}`);
	};
	refresh();
	btn.addEventListener("click", (evt) => {
		openViewpointMenu(evt, plugin, getCurrent(), (vp) => {
			onPick(vp);
			refresh();
		});
	});
	return { el: btn, refresh };
}
