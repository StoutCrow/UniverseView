import type UniverseViewPlugin from "../main";
import type { Entity, Ref } from "../types";
import { dayDate, formatDate, formatSpan } from "../dates/parser";
import { capitalHistory, capitalMove, realmSeats, type CapitalIn } from "../index/capitals";
import { timelineOf } from "../index/histories";
import { holderPlaces } from "../index/journey";
import { ledVia, leadershipChain, type Term } from "../index/leadership";
import { storyOf } from "../index/polities";
import { realmWords, rulerWord } from "../index/realmwords";
import { titleFor } from "../index/titles";
import { settingWords } from "../index/worldsetting";
import { el, icon } from "../render/common";
import { groupKind } from "../render/houses";
import { noteChip, type PanelOptions } from "./EntityPanel";

/** Who led it: its own chain, else (for a place) the chain of a group it is the seat of. `land` is the one whose chain it is. */
export function ledChain(p: UniverseViewPlugin, e: Entity, at?: number): { chain: Term[]; land: Entity; via?: Entity } {
	const own = leadershipChain(e, at);
	if (own.length || e.type !== "place") return { chain: own, land: e };
	const via = ledVia(e, p.index.all("culture"));
	return via ? { chain: leadershipChain(via, at), land: via, via } : { chain: own, land: e };
}

/** What a ruler of this realm is called: the realm's own word, else its tier's word in the world setting. */
export function termTitle(p: UniverseViewPlugin, land: Entity, ruler: Ref): string | undefined {
	if (land.type !== "culture") return undefined;
	const g = p.index.get(ruler.key)?.gender;
	const gender = g === "f" ? "female" : g === "m" ? "male" : undefined;
	const rank = p.realms().nodes.get(land.key)?.rank ?? 9;
	return rulerWord(realmWords(land.props), gender) ?? (rank < 9 ? titleFor(p.settingFor(land.path), rank, gender) : undefined);
}

function capitalIn(p: UniverseViewPlugin, e: Entity): CapitalIn {
	const idx = p.index;
	const seats = realmSeats(e.capitals ?? [], e.places);
	const keys = new Set(seats.map((s) => s.place.key));
	const out: CapitalIn = { seats, holderSeats: [], moves: [], transfers: [] };
	for (const h of e.holders ?? []) if (h.from) out.holderSeats.push(...holderPlaces(idx.get(h.ref.key), h.from, h.to));
	const word = settingWords(p.settings.worldSetting).capital;
	// An event that hands lands to this realm and names a new capital counts too, even when the realm is not listed in it.
	const mine = new Set(idx.events(e.key));
	for (const ev of idx.all("event")) if (ev.movesCapital && ev.transfers?.some((t) => t.to?.key === e.key)) mine.add(ev);
	for (const ev of mine) {
		if (!ev.start) continue;
		const event = { key: ev.key, name: ev.name, resolved: true };
		const move = capitalMove(ev, word);
		if (move) out.moves.push({ date: ev.start, event, to: move.to });
		for (const t of ev.transfers ?? []) if (keys.has(t.land.key)) out.transfers.push({ date: ev.start, event, land: t.land, gained: t.to?.key === e.key });
	}
	return out;
}

/** The inspector's "Capital history" and "Timeline of this land" sections for a realm or a place. */
export function historyCard(p: UniverseViewPlugin, root: HTMLElement, e: Entity, opts: Pick<PanelOptions, "pick" | "host">) {
	if (e.type !== "culture" && e.type !== "place") return;
	const cal = p.calendars.get(e.calendar);
	const at = p.clock.get();
	const words = settingWords(p.settingFor(e.path));
	const section = (title: string, ic: string) => {
		const s = el("section", { cls: "universeview-ep-section" }, root);
		const head = el("div", { cls: "universeview-ep-section-head" }, s);
		icon(el("span", {}, head), ic);
		el("span", { text: title }, head);
		return el("div", { cls: "universeview-ep-people" }, s);
	};

	// Only a realm has a capital: a language's "spoken in", a faith's holy places and a house's seats are not one.
	const caps = e.type === "culture" && groupKind(p, e) === "realm" ? capitalHistory(capitalIn(p, e), at) : [];
	// One undated seat says little; a written `capital:` always shows.
	if (caps.length > 1 || caps.some((c) => c.from) || (caps.length && e.capitals?.some((c) => c.via === "capital"))) {
		const box = section("Capital history", "landmark");
		for (const c of caps) {
			const sub = c.moved && c.from ? `Moved ${formatDate(c.from, cal)}` : formatSpan(c.from, c.to, cal) || undefined;
			const chip = noteChip(p, box, c.place, opts, sub);
			if (c.now) chip.addClass("is-now");
		}
	}

	const { chain, land } = ledChain(p, e);
	const name = (k: string) => p.index.get(k)?.name ?? k;
	// The date as it was written: a year-only "1797" stays "1797", not "1 January 1797".
	const written = [land.start, land.end, e.start, e.end, ...caps.map((c) => c.from), ...chain.flatMap((t) => [t.from, t.to])];
	const stamp = (day: number) => written.find((d) => d?.start === day) ?? dayDate(day, e.calendar);
	const items = timelineOf(
		{ capitals: caps, chain, changes: storyOf.get(land.key) ?? [], fallback: "Leader", self: land.key },
		{ capital: "Capital", title: (t) => termTitle(p, land, t.ref!), name },
	);
	if (items.length > 1) {
		const word = words.realm.toLowerCase();
		const box = section(e.type === "place" ? "Timeline of this land" : `Timeline of this ${word}`, "milestone");
		for (const i of items) noteChip(p, box, { key: i.key, name: i.name }, opts, `${formatDate(stamp(i.day), cal)} · ${i.text}`);
	}
}
