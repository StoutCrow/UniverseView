import type UniverseViewPlugin from "../main";
import { formatDay } from "../dates/parser";
import { describeChange, nationChanges, type NationChange } from "../index/landgains";
import { chainOf } from "../index/realms";
import { REASON_KINDS } from "../index/borderchange";
import { settingWords } from "../index/worldsetting";
import { el } from "../render/common";

let cache: { version: number; setting?: string; by: Map<string, NationChange[]> } | undefined;

/** Every nation's land changes, worked out once per index version (one realm tree per change day, not per land). */
export function nationChangesOf(plugin: UniverseViewPlugin, nation: string): NationChange[] {
	const idx = plugin.index;
	// The reasons are worded in the world's setting: switching it words them again.
	if (cache?.version !== idx.version || cache.setting !== plugin.settingFor()) {
		const reasons = settingWords(plugin.settingFor()).reasons;
		const moves = idx.all("event").flatMap((ev) => {
			if (!ev.start || !ev.transfers?.length) return [];
			const kind = ev.category?.toLowerCase();
			const reason = kind && (REASON_KINDS as readonly string[]).includes(kind) && kind !== "other" ? reasons[kind as keyof typeof reasons].toLowerCase() : undefined;
			return ev.transfers.map((t) => ({ day: ev.start!.start, land: t.land.key, event: ev.key, reason }));
		});
		const by = nationChanges(moves, (day) => {
			const tree = plugin.realms(day);
			// A land that tops itself is on its own: no nation.
			return (land) => {
				const top = tree.nodes.has(land) ? chainOf(tree, land)[0] : undefined;
				return top === land ? undefined : top;
			};
		});
		cache = { version: idx.version, setting: plugin.settingFor(), by };
	}
	return cache.by.get(nation) ?? [];
}

/** The list of a nation's lands changing hands, each land and event linked. Nothing is added when there are none. */
export function renderNationChanges(plugin: UniverseViewPlugin, parent: HTMLElement, nation: string, open: (key: string) => void) {
	const list = nationChangesOf(plugin, nation);
	if (!list.length) return;
	const idx = plugin.index;
	const cal = plugin.calendars.get(idx.get(nation)?.calendar);
	const nameOf = (k: string) => idx.get(k)?.name ?? k;
	const ul = el("ul", { cls: "uv-nation-changes" }, parent);
	for (const c of list) {
		const li = el("li", { attr: { title: `${formatDay(c.day, cal, "year")}: ${describeChange(c, nameOf)}` } }, ul);
		el("span", { cls: "uv-nation-day", text: `${formatDay(c.day, cal, "year")}: ` }, li);
		el("span", { text: c.kind === "gained" ? "gained " : "lost " }, li);
		el("a", { text: nameOf(c.land), attr: { title: "Open the land" } }, li).addEventListener("click", () => open(c.land));
		if (c.other) el("span", { text: `${c.kind === "gained" ? " from " : " to "}${nameOf(c.other)}` }, li);
		el("a", { text: ` (${c.reason ?? nameOf(c.event)})`, attr: { title: "Open the event" } }, li).addEventListener("click", () => open(c.event));
	}
}
