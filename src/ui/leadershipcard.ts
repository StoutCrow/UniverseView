import type UniverseViewPlugin from "../main";
import type { Entity } from "../types";
import { formatDate, formatSpan } from "../dates/parser";
import { settingWords } from "../index/worldsetting";
import { locate } from "../index/whereabouts";
import { ledChain, termTitle } from "./historycard";
import { el, icon } from "../render/common";
import { noteChip, type PanelOptions } from "./EntityPanel";

/**
 * The inspector's "Led by" card (who led it and when, gaps shown, the leader at the story clock's date marked), and for a
 * person "Where they were" at that date. Words are plain, so every world setting reads them the same.
 */
export function leadershipCard(p: UniverseViewPlugin, root: HTMLElement, e: Entity, opts: Pick<PanelOptions, "pick" | "host">) {
	if (e.type === "event") return;
	const cal = p.calendars.get(e.calendar);
	const at = p.clock.get();
	const card = (title: string, ic: string) => {
		const s = el("section", { cls: "universeview-ep-section" }, root);
		const head = el("div", { cls: "universeview-ep-section-head" }, s);
		icon(el("span", {}, head), ic);
		el("span", { text: title }, head);
		return el("div", { cls: "universeview-ep-people" }, s);
	};

	const { chain, land, via } = ledChain(p, e, at);
	const words = settingWords(p.settings.worldSetting);
	// One undated leader is already in "Held by".
	if (chain.length > 1 || chain.some((t) => t.from || t.to)) {
		const box = card(via ? `Led by (via ${via.name})` : "Led by", "crown");
		for (const t of chain) {
			if (t.kind === "vacant") {
				const row = el("span", { cls: "universeview-ep-vacant" + (t.now ? " is-now" : ""), text: `Vacant ${[t.from, t.to].map((d) => (d ? formatDate(d, cal) : "")).filter(Boolean).join(" to ")}` }, box);
				row.setAttribute("aria-label", t.now ? "Vacant at the story clock's date" : "Vacant");
				continue;
			}
			const reign = t.years ? `${words.reigned} ${t.years} year${t.years === 1 ? "" : "s"}` : "";
			const sub = [termTitle(p, land, t.ref!), formatSpan(t.from, t.to, cal), reign].filter(Boolean).join(" · ");
			const chip = noteChip(p, box, t.ref!, opts, sub || undefined);
			if (t.now) chip.addClass("is-now");
		}
	}

	if (e.type === "person" && at !== undefined) {
		const here = locate(e, p.index.events(e.key), at);
		if (here) noteChip(p, card("Where they were", "map-pin"), here.place, opts, here.why === "event" ? here.event?.name : here.why === "home" ? "Home" : "Born");
	}
}
