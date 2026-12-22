import { AddRelativesModal, type RelativeKind } from "./AddRelatives";
import { societySpec } from "../index/societies";
import { partnersInOrder, partnerWord } from "../index/ties";
import { TFile } from "obsidian";
import { t } from "../i18n";
import type UniverseViewPlugin from "../main";
import type { Entity, Side, TimedRef } from "../types";
import { dayDate, formatDate, formatDay, formatSpan } from "../dates/parser";
import { byBirth, wholeYears, yearSpan } from "./cardtext";
import { atText } from "../dates/at";
import { changeSentence } from "../index/changes";
import { relationsAt, type RelTie } from "../index/diplomacy";
import { settingWords } from "../index/worldsetting";
import { eventChanges, storyOf } from "../index/polities";
import { locate, peopleAmong, placesBeen } from "../index/whereabouts";
import { branchesOf, eventsOfGroup, groupChain, membersWithin } from "../index/grouppath";
import { ancestorOfKind, eventsWithin, kindsAlong, placeChain, placeLine, placesInside } from "../index/placepath";
import { isMovement } from "../index/eventkinds";
import { type Age, agesOf } from "../index/ages";
import { repeatText } from "../index/repeat";
import type { Calendar } from "../dates/calendars";
import { chainOf, holdingsOf , tierLabel } from "../index/realms";
import { splitChildren } from "../index/realmoutline";
import { connectionHeading, groupConnections } from "../index/connections";
import { cardPhase, orderCards } from "./cardorder";
import { relLabel, relOne, relTone } from "../index/relkinds";
import { totalPopulation } from "../index/tidy";
import { battlesOf, isWar, occupationsByLand, sidesOf, warSpan } from "../index/wars";
import { asText } from "../index/text";
import { buildFieldAliases } from "../settings";
import { relKind } from "../index/relkinds";
import { GROUP_KINDS, groupKind } from "../render/houses";
import { ROW_INFO } from "../index/membership";
import { DEMONYM_KEYS, RULER_TITLE_KEYS } from "../index/realmwords";
import { personTitle } from "../render/rulertitle";
import { groupsByRow } from "./groupsplit";
import { leadershipCard } from "./leadershipcard";
import { historyCard, ledChain } from "./historycard";
import { capitalOf } from "../index/capitals";
import { changeNoteIcon, noteIcons } from "./icons";
import { drawArms, editArms, emblemOf , addCrest } from "./arms";
import { TYPE_ICONS, TYPE_LABELS, bindHover, el, entityColor, glyph, helpTip, icon, openEntity, pressWithKeys, resourceUrl } from "../render/common";

export interface PanelOptions {
	/** Show another note in the panel (a chip was clicked). */
	pick: (key: string) => void;
	/** Switch the panel to one of its tabs. */
	tab?: (tab: "realm" | "edit") => void;
	/** What hover cards and page previews belong to. */
	host: HTMLElement | { hoverPopover: unknown };
	/** The identity strip is above the panel, with the name, the dates and a button for every view: they are not said again. */
	strip?: boolean;
}

/** What each section is, behind its "?". */
const HELP: Record<string, string> = {
	Vassals: "Titles directly under this one, with who holds each. A title goes under this one when it names it in `location:` or `under:`, or sits in this note's folder.",
	Holds: "Every title held by this person or house, largest first, with the realm each one sits in.",
	Relationships: "Ties written on this note, coloured by kind: green allies and friends, red rivals and enemies, purple liege and vassals, gold trade, teal other bonds. The other side shows them too.",
	"Knows about": "What this person has been told or has learned (`knows:`), used for fog of war: the map, timeline and graph seen through their eyes.",
	Members: "People who belong to this group, from their `cultures:`, `house:` or `faction:`, with their roles and dates.",
	Branches: "Groups that branched off this one (`branch-of:`, `parent-org:` or `branches:`). For a house, its cadet branches.",
	"Caused by": "Events written as leading to this one (`caused-by:` here, or `led-to:` on the other).",
	"Led to": "Events this one led to.",
	"Led by": "Who led it (`lead:` on an event). They count as present too.",
	"Members present": "An event at a place lists who was there (`participants:`). Each counts as being at that place on those dates, so it shows under their \"Places been\".",
	Residences: "Where they live by default (`residences:`, with dates if they moved). Their location whenever no event puts them elsewhere.",
	"Places been": "Where they were born, lived, took part in an event, and died, oldest first.\n\nType a date to see where they were then: the place of the event they were in, otherwise their home at the time, otherwise where they were born.",
	"Belongs to": "Every group this person is part of, with what kind it is, their role and dates. Change them in the Edit tab.",
	"Kept at": "Where this object is or has been (`places:`).",
	Inside: "Places directly inside this one (`located-in:` on them), with how many more are inside those.",
	People: "Everyone born, living, dead or in an event here or in any place inside it.",
	"Capital of": "The ruled lands that name this place as their `capital:` or `seat:`, with the dates written there. When a capital moved is in their Capital history.",
	"Societies here": "Groups that hold or live in this place, from its `cultures:` or `nation:`.",
	Parents: "Written as `parents:` here, or as `children:` on the parent. They put this person in the family tree.",
	Partners: "Spouses and partners, current first, with how it began and ended. Edit the kind and dates in the Edit tab.",
	Children: "Found from other notes that name this person as a parent, plus any written as `children:` here.",
	Siblings: "Worked out from shared parents. Half- and step-siblings are marked as such.",
	"Part of": "The war or larger event this belongs to (`war:`).",
	Battles: "Battles that name this war as theirs, in the order fought.",
	"Lands changing hands": "Lands that went from one liege to another in this event (`transfers:`).",
	Story: "What happened to this group: founded, merged, split, broke away, conquered. Worked out from events, lands and end dates; \"probably\" lines are guesses.",
	"What changed": "Groups this event founded, merged, split or ended, worked out from its lands and sides.",
	"Lands occupied": "Lands held by someone else for a while in this war (`occupied:`). They keep their owner.",
	"Holders over time": "Who held this title and when (`holders:`). The map and timeline use it to colour the land for any date.",
	"Occupied by": "Who held this land while it was occupied, in any war.",
};

/** What each button along the bottom does, as its tooltip. */
const ACTION_TIPS: Record<string, string> = {
	"Open note": "Open the Markdown note itself",
	"Play on the map": "Replay this war on the map, battle by battle",
	Timeline: "Show it on the timeline",
	"Family tree": "Show it in the family tree",
	Realms: "Show it in the realm tree",
	Map: "Show it on the map",
	Connections: "Show everything it is tied to, as a graph",
	"Icon…": "Choose the icon shown beside this note",
	Settings: "Settings for this kind of note",
	Edit: "Change its properties",
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The first rows of a list, and the rest behind a "+3 more" that shows them where it stands. One or two over the limit are simply shown. */
function rowsOf<T>(into: HTMLElement, items: T[], max: number, draw: (into: HTMLElement, item: T) => void) {
	const cut = items.length > max + 2 ? max : items.length;
	for (const x of items.slice(0, cut)) draw(into, x);
	if (cut === items.length) return;
	const more = pressWithKeys(el("span", { cls: "universeview-ep-more is-button", text: `+${items.length - cut} more` }, into));
	more.addEventListener("click", () => {
		const rest = createDiv();
		for (const x of items.slice(cut)) draw(rest, x);
		const first = rest.firstElementChild as HTMLElement | null;
		more.replaceWith(...Array.from(rest.children));
		first?.focus();
	});
}

/**
 * Everything UniverseView knows about a note, as a panel of parts rather than lines of text: a header
 * with its picture and chips, where it sits in its realm, its span against today, numbers at a glance,
 * the people, places, groups and titles linked to it as clickable chips, its relationships by kind,
 * its events, and ways into every view.
 */
export function entityPanel(p: UniverseViewPlugin, box: HTMLElement, e: Entity, opts: PanelOptions) {
	const idx = p.index;
	const cal = p.calendars.get(e.calendar);
	const tree = p.realms();
	const node = tree.nodes.get(e.key);
	const root = el("div", { cls: "universeview-ep" }, box);
	root.style.setProperty("--ep-accent", entityColor(p, e));

	// ---- Header: picture, name, chips ----
	const hero = el("div", { cls: "universeview-ep-hero" }, root);
	const pic = el("div", { cls: "universeview-ep-pic" }, hero);
	const img = resourceUrl(p, e.image ?? e.logo);
	const icons = noteIcons(p, e.key);
	const arms = p.settings.heraldryOnCards === false ? null : emblemOf(p, e, p.clock.get());
	if (arms) {
		pic.addClass("has-arms");
		drawArms(pic, arms, { width: 40 });
	} else if (img) el("img", { attr: { src: img, alt: "" } }, pic);
	else if (!(icons.kind && glyph(pic, icons.kind))) icon(pic, TYPE_ICONS[e.type]);
	addCrest(p, pic, e, 16);
	// Its type's icon as a badge when the picture shows something more exact (a castle on a fort's pin).
	if (!img && !arms && icons.kind && icons.type) icon(el("span", { cls: "universeview-ep-pic-badge" }, pic), icons.type);
	// Click the picture to give it an icon of its own.
	pic.setAttribute("aria-label", arms ? "Change its coat of arms" : "Change its icon");
	pic.addClass("is-clickable");
	pic.addEventListener("click", () => {
		if (arms) return editArms(p, e, undefined, arms.kind);
		const f = p.app.vault.getAbstractFileByPath(e.key);
		if (f instanceof TFile) changeNoteIcon(p, f);
	});
	const titles = el("div", { cls: "universeview-ep-titles" }, hero);
	const name = el("a", { cls: "universeview-ep-name", text: e.name }, titles);
	const clockDay = p.clock.get();
	if (clockDay !== undefined) el("div", { cls: "universeview-ep-at", text: atText(e, clockDay, (c) => formatDate(c, cal)) }, titles);
	name.addEventListener("click", (evt) => openEntity(p, e.key, evt));
	if (e.aka.length) el("div", { cls: "universeview-ep-aka", text: `Also called ${e.aka.join(", ")}` }, titles);
	const chips = el("div", { cls: "universeview-ep-chips" }, titles);
	const said = new Set<string>();
	const chip = (text: string, ic?: string, cls = "") => {
		// Its kind, its category and its tier can be the same word: said once.
		if (said.has(text.toLowerCase())) return;
		said.add(text.toLowerCase());
		const c = el("span", { cls: "universeview-ep-tag " + cls }, chips);
		if (ic) icon(el("span", { cls: "universeview-ep-tag-icon" }, c), ic);
		el("span", { text }, c);
		return c;
	};
	// A group says what it is (Realm, House, Faith…) rather than just "Group".
	const kind = e.type === "culture" ? GROUP_KINDS[groupKind(p, e)] : undefined;
	chip(kind?.label ?? TYPE_LABELS[e.type], kind?.icon ?? TYPE_ICONS[e.type], "is-type");
	if (e.category) chip(cap(e.category), "tag");
	// A ruler's title, as on their family tree card ("Queen of England"); how they are addressed is its hover.
	const held = personTitle(p, e);
	if (held?.lead) chip(held.lead, "crown")?.setAttribute("title", [held.address, held.titles.join(", ")].filter(Boolean).join(" · "));
	const tier = node ? tierLabel(node) || undefined : undefined;
	if (tier && tier !== kind?.label && tier.toLowerCase() !== e.category?.toLowerCase()) chip(tier, "crown");
	if (e.importance >= 4) chip("★".repeat(Math.min(5, e.importance)), undefined, "is-stars");
	if (e.issues.length) chip(`${e.issues.length} issue${e.issues.length === 1 ? "" : "s"}`, "alert-triangle", "is-warning");

	// ---- Where it sits: the realm above it ----
	if (node) {
		const chain = chainOf(tree, e.key);
		if (chain.length > 1) {
			const crumbs = el("div", { cls: "universeview-ep-crumbs" }, root);
			chain.forEach((k, i) => {
				if (i) el("span", { cls: "universeview-ep-crumb-sep", text: "›" }, crumbs);
				const target = idx.get(k);
				const b = el("span", { cls: "universeview-ep-crumb" + (k === e.key ? " is-here" : ""), text: target?.name ?? k, attr: k === e.key ? {} : { role: "button", tabindex: "0" } }, crumbs);
				if (k !== e.key) {
					b.addEventListener("click", (evt) => (evt.ctrlKey || evt.metaKey ? openEntity(p, k, evt) : opts.pick(k)));
					bindHover(p, b, k, opts.host);
				}
			});
		}
	}

	// ---- Where it is: the place, then each place it is inside, as in a postal address ----
	if (e.type === "place") {
		const chain = placeChain((k) => idx.get(k), e.key);
		const top = chain[chain.length - 1];
		const further = top?.locatedIn && !top.locatedIn.resolved ? top.locatedIn.name : undefined;
		// A title that lies in the land it answers to has just said the same line, the other way round.
		const twice = !!node && !further && chainOf(tree, e.key).join("|") === chain.map((x) => x.key).reverse().join("|");
		if ((chain.length > 1 || further) && !twice) {
			const line = el("div", { cls: "universeview-ep-crumbs uv-where", attr: { "aria-label": "Where it is: each place is inside the next" } }, root);
			chain.forEach((place, i) => {
				if (i) el("span", { cls: "universeview-ep-crumb-sep", text: "," }, line);
				const b = el("span", { cls: "universeview-ep-crumb" + (i ? "" : " is-here"), text: place.name, attr: i ? { role: "button", tabindex: "0" } : {} }, line);
				if (!i) return;
				b.addEventListener("click", (evt) => (evt.ctrlKey || evt.metaKey ? openEntity(p, place.key, evt) : opts.pick(place.key)));
				bindHover(p, b, place.key, opts.host);
			});
			if (further) {
				el("span", { cls: "universeview-ep-crumb-sep", text: "," }, line);
				el("span", { cls: "universeview-ep-crumb is-missing", text: further, attr: { title: `${further} has no note yet` } }, line);
			}
		}
	}

	// ---- Where a group sits: itself, then what it is a branch of ----
	if (e.type === "culture") {
		const chain = groupChain((k) => idx.get(k), e.key);
		if (chain.length > 1) {
			const line = el("div", { cls: "universeview-ep-crumbs uv-where", attr: { "aria-label": "Descends from: each group descends from the next" } }, root);
			chain.forEach((group, i) => {
				if (i) el("span", { cls: "universeview-ep-crumb-sep", text: "," }, line);
				const b = el("span", { cls: "universeview-ep-crumb" + (i ? "" : " is-here"), text: group.name, attr: i ? { role: "button", tabindex: "0" } : {} }, line);
				if (!i) return;
				b.addEventListener("click", (evt) => (evt.ctrlKey || evt.metaKey ? openEntity(p, group.key, evt) : opts.pick(group.key)));
				bindHover(p, b, group.key, opts.host);
			});
		}
	}

	// ---- Its span, against today ----
	spanBar(p, root, e, opts.strip);

	// ---- Numbers at a glance ----
	const tiles: [string, string, string][] = [];
	// A place's events are those at it and at every place inside it.
	// A group's are those of the group and of its branches.
	const events = e.type === "place" ? eventsWithin(idx, e.key) : e.type === "culture" ? eventsOfGroup(idx, e.key) : idx.events(e.key);
	const people = (keys: string[]) => keys.filter((k) => idx.get(k)?.type === "person").length;
	if (e.type === "person") {
		const kids = idx.children(e.key).length;
		if (kids) tiles.push(["baby", String(kids), kids === 1 ? "child" : "children"]);
		const holds = holdingsOf(tree, e.key).length;
		if (holds) tiles.push(["crown", String(holds), holds === 1 ? "title" : "titles"]);
	} else if (e.type === "culture") {
		const members = people(idx.members(e.key).map((m) => m.key));
		if (members) tiles.push(["users", String(members), members === 1 ? "member" : "members"]);
		const holds = holdingsOf(tree, e.key).filter((k) => k !== e.key).length;
		if (holds) tiles.push(["landmark", String(holds), holds === 1 ? "title held" : "titles held"]);
		const branches = idx.childCulturesOf.get(e.key)?.size ?? 0;
		if (branches) tiles.push(["git-branch", String(branches), branches === 1 ? "branch" : "branches"]);
	} else if (e.type === "place") {
		const pop = totalPopulation(idx, e.key);
		if (pop) tiles.push(["users", pop.total.toLocaleString(), "people"]);
		const born = idx.all("person").filter((x) => x.birthPlace?.key === e.key).length;
		if (born) tiles.push(["baby", String(born), "born here"]);
	} else if (e.type === "event") {
		if (e.participants.length) tiles.push(["users", String(e.participants.length), "involved"]);
		if (e.places.length) tiles.push(["map-pin", String(e.places.length), e.places.length === 1 ? "place" : "places"]);
		const led = idx.effectsOf.get(e.key)?.size ?? 0;
		if (led) tiles.push(["git-pull-request-arrow", String(led), "led to"]);
	}
	if (node?.children.length) tiles.push(["git-fork", String(node.children.length), node.children.length === 1 ? relOne("vassals") : relLabel("vassals").toLowerCase()]);
	if (events.length && e.type !== "event") tiles.push(["calendar-days", String(events.length), events.length === 1 ? "event" : "events"]);
	if (tiles.length) {
		const grid = el("div", { cls: "universeview-ep-tiles" }, root);
		for (const [ic, value, label] of tiles.slice(0, 6)) {
			const t = el("div", { cls: "universeview-ep-tile" }, grid);
			icon(el("span", { cls: "universeview-ep-tile-icon" }, t), ic);
			el("div", { cls: "universeview-ep-tile-value", text: value }, t);
			el("div", { cls: "universeview-ep-tile-label", text: label }, t);
		}
	}

	// ---- Summary ----
	if (e.summary) el("div", { cls: "universeview-ep-summary", text: e.summary }, root);

	// ---- Linked notes, as chips ----
	const section = (title: string, ic: string, action?: [string, () => void], help?: string) => {
		const s = el("section", { cls: "universeview-ep-section" }, root);
		const h = el("div", { cls: "universeview-ep-section-head" }, s);
		icon(el("span", {}, h), ic);
		el("span", { text: title }, h);
		if (help ?? HELP[title.replace(/ \(\d+\)$/, "")]) helpTip(h, help ?? HELP[title.replace(/ \(\d+\)$/, "")]);
		if (action) {
			const a = el("span", { cls: "universeview-ep-section-action", text: action[0], attr: { role: "button", tabindex: "0" } }, h);
			a.addEventListener("click", action[1]);
		}
		return el("div", { cls: "universeview-ep-people" }, s);
	};
	const person = (into: HTMLElement, r: { key: string; name: string; resolved?: boolean; label?: string }, sub?: string, tone?: string) => noteChip(p, into, r, opts, sub, tone);
	// A person's family sections each take a new relative in place (the Add relatives window, on that kind).
	const ADD_KIND: Record<string, RelativeKind> = { Parents: "parents", Partners: "partners", Children: "children", Siblings: "siblings" };
	const list = (title: string, ic: string, refs: { key: string; name: string; resolved?: boolean; label?: string; sub?: string; tone?: string }[], max = 12) => {
		if (!refs.length) return;
		const add = e.type === "person" && ADD_KIND[title] ? (["+ Add", () => new AddRelativesModal(p, e, ADD_KIND[title]).open()] as [string, () => void]) : undefined;
		const s = section(`${title} (${refs.length})`, ic, title === "Relationships" && opts.tab ? ["Kinds…", () => p.openSettings("notes")] : add);
		rowsOf(s, refs, max, (into, r) => person(into, r, r.sub, r.tone));
	};
	const span = (x?: Entity) => (x ? yearSpan(x.start, x.end, p.calendars.get(x.calendar)) : "");
	const inOrder = (keys: string[]) => byBirth(keys.map((k) => ({ k, start: idx.get(k)?.start }))).map((x) => x.k);
	const refOf = (k: string, sub?: string) => ({ key: k, name: idx.get(k)?.name ?? k, sub });

	// Who holds it.
	if (node && (node.holder || node.house || node.ruler)) {
		const s = section("Held by", "crown", opts.tab ? ["Change…", () => opts.tab!("realm")] : undefined, "The person holding this title (from `lord:`, `holder:`, `owner:` or `ruler:`), their house, and who it answers to in the end when that's someone else: its own `ruler:`, or the holder of the title above.\n\nA name with a dashed border has no note yet.");
		if (node.holder) person(s, node.holder, "Holder");
		if (node.house) person(s, node.house, "House");
		if (node.ruler && node.ruler.key !== node.holder?.key) person(s, node.ruler, node.ownRuler ? "Ruler" : "Answers to");
	}
	leadershipCard(p, root, e, opts);
	historyCard(p, root, e, opts);
	if (e.type === "person") {
		list("Parents", "users", idx.parentsOf(e.key).map((r) => ({ ...r, sub: span(idx.get(r.key)) })));
		list("Partners", "heart", partnersInOrder(idx.partners(e.key)).map((t) => ({ ...t.ref, sub: [partnerWord(t), yearSpan(t.from, t.to, cal) || span(idx.get(t.ref.key))].filter(Boolean).join(" · ") })));
		list("Children", "baby", inOrder(idx.children(e.key)).map((k) => refOf(k, span(idx.get(k)))));
		list("Siblings", "users-round", inOrder(idx.siblings(e.key)).map((k) => refOf(k, span(idx.get(k)))), 8);
		// Where they live by default (folds away in the inspector), then every place they have been.
		list("Residences", "home", e.residences.map((r) => ({ ...r.ref, sub: formatSpan(r.from, r.to, cal) })));
		const been = placesBeen(e, idx.events(e.key));
		if (been.length) {
			// One chip per place, with why they were there (the first two reasons) and the first date. When the places
			// sit in a hierarchy, buttons roll them up to the county, state or country they are in.
			const get = (k: string) => idx.get(k);
			const WHY = { born: "Born", lived: "Lived", died: "Died" } as const;
			const levels = kindsAlong(been.map((s) => placeChain(get, s.place.key)));
			const body = section("Places been", "map-pin");
			let level = "";
			const show = () => {
				body.empty();
				const byPlace = new Map<string, { place: (typeof been)[number]["place"]; why: string[]; when: string }>();
				for (const s of been) {
					const chain = placeChain(get, s.place.key);
					const target = (level && ancestorOfKind(chain, level)) || chain[0];
					const place = target ? { key: target.key, name: target.name, resolved: true } : s.place;
					const g = byPlace.get(place.key) ?? { place, why: [], when: "" };
					const why = s.how === "event" ? s.event!.name : WHY[s.how];
					if (!g.why.includes(why)) g.why.push(why);
					g.when ||= formatSpan(s.from, s.to, cal);
					byPlace.set(place.key, g);
				}
				rowsOf(body, [...byPlace.values()], 12, (into, g) => person(into, g.place, [g.why.length > 2 ? `${g.why.slice(0, 2).join(", ")} +${g.why.length - 2}` : g.why.join(", "), g.when].filter(Boolean).join(" · ")));
			};
			if (levels.length > 1) {
				const bar = el("div", { cls: "uv-levels", attr: { role: "group", "aria-label": "Show places as" } });
				body.parentElement?.insertBefore(bar, body);
				for (const [value, label] of [["", "Exact"], ...levels.map((k) => [k, cap(k)] as [string, string])]) {
					const b = el("button", { cls: "uv-level", text: label, attr: { "aria-pressed": String(value === level) } }, bar);
					b.addEventListener("click", () => {
						level = value;
						for (const x of Array.from(bar.children)) x.setAttribute("aria-pressed", String(x === b));
						show();
					});
				}
			}
			show();
			// Type a date to see where they were then, and why. The answer's row is always there, so nothing jumps.
			const s = el("div", { cls: "uv-whereat" }, body.parentElement!);
			const input = el("input", { cls: "uv-whereat-input", attr: { type: "text", placeholder: "Where in 1066?", "aria-label": "Where they were on a date" } }, s);
			const out = el("div", { cls: "uv-whereat-out", attr: { "aria-live": "polite" } }, s);
			input.addEventListener("input", () => {
				out.empty();
				const v = input.value.trim();
				if (!v) return;
				const note = (text: string, bad = false) => el("span", { cls: "uv-whereat-note" + (bad ? " is-bad" : ""), text }, out);
				const d = p.parseDate(v, e.calendar);
				if (!d) return void note("Not a date yet", true);
				const w = locate(e, idx.events(e.key), d.start);
				if (!w) return void note("No known place then");
				person(out, w.place, w.event ? `${isMovement(w.event) ? "On" : "At"} ${w.event.name}` : w.why === "home" ? "Home" : "Where they were born");
			});
		}
		// What they belong to, in one place: which question each answers (realm, house, faith…) is said under its name.
		list("Belongs to", "flag", groupsByRow(p, e.cultures).flatMap(([row, refs]) => refs.map((c) => ({ ...c.ref, sub: [ROW_INFO[row].label, c.role, c.label, formatSpan(c.from, c.to, cal)].filter(Boolean).join(" · ") }))));
	}
	if (e.type === "object") {
		list("Held by", "crown", e.cultures.map((c) => ({ ...c.ref, sub: [c.role, formatSpan(c.from, c.to, cal)].filter(Boolean).join(" · ") })));
		list("Kept at", "map-pin", e.places.map((r) => ({ ...r })));
	}
	if (e.type === "person" || e.type === "culture") {
		list("Holds", "landmark", holdingsOf(tree, e.key).filter((k) => k !== e.key).map((k) => refOf(k, chainOf(tree, k).slice(0, -1).map((x) => idx.get(x)?.name).join(" › "))));
	}
	const insideOf = (k: string) => (e.type === "place" ? placesInside(idx.subPlacesOf, k).size : 0);
	const shownBelow = new Set<string>();
	if (node) {
		// What answers to it, then the lands lying inside it (geography answers to nobody).
		const kids = splitChildren(tree, e.key);
		for (const k of [...kids.answers, ...kids.lies]) shownBelow.add(k);
		const kidRef = (k: string) => { const n = tree.nodes.get(k); return refOf(k, [n?.holder?.name, n?.house?.name, insideOf(k) ? `${insideOf(k)} inside` : ""].filter(Boolean).join(" · ")); };
		list(relLabel("vassals"), "git-fork", kids.answers.map(kidRef));
		list("Lands lying inside", "layers", kids.lies.map(kidRef));
	}
	if (e.type === "culture") {
		const spec = societySpec(groupKind(p, e));
		const get = (k: string) => idx.get(k);
		const branches = branchesOf(idx.childCulturesOf, e.key);
		const everyone = membersWithin(idx, get, e.key).filter((m) => idx.get(m.key)?.type === "person");
		const direct = everyone.filter((m) => !m.via);
		// Members of the group itself, or with everyone in its branches (a button when there are branches).
		if (everyone.length) {
			const body = section(spec.members[1], "users");
			let withBranches = false;
			const show = () => {
				body.empty();
				rowsOf(body, withBranches ? everyone : direct, 16, (into, m) => person(into, { key: m.key, name: idx.get(m.key)!.name }, [m.via ? `via ${m.via.name}` : "", m.link.role, formatSpan(m.link.from, m.link.to, cal)].filter(Boolean).join(" · ")));
			};
			if (branches.size && everyone.length > direct.length) {
				const bar = el("div", { cls: "uv-levels", attr: { role: "group", "aria-label": "Show members of" } });
				body.parentElement?.insertBefore(bar, body);
				for (const [value, label] of [[false, `This ${spec.label.toLowerCase()} (${direct.length})`], [true, `With branches (${everyone.length})`]] as const) {
					const b = el("button", { cls: "uv-level", text: label, attr: { "aria-pressed": String(value === withBranches) } }, bar);
					b.addEventListener("click", () => {
						withBranches = value;
						for (const x of Array.from(bar.children)) x.setAttribute("aria-pressed", String(x === b));
						show();
					});
				}
			}
			show();
		}
		list(spec.branches, "git-branch", [...(idx.childCulturesOf.get(e.key) ?? [])].map((k) => {
			const n = membersWithin(idx, get, k).filter((m) => idx.get(m.key)?.type === "person").length;
			return refOf(k, [span(idx.get(k)), n ? `${n} member${n === 1 ? "" : "s"}` : ""].filter(Boolean).join(" · "));
		}));
		list(spec.parent, "git-merge", e.parentCultures.map((r) => ({ ...r })));
		list(spec.places, "map-pin", e.places.map((r) => ({ ...r })));
	}
	if (e.type === "event") {
		list("Led by", "crown", e.leads.map((r) => ({ ...r })));
		// An event at a place lists its members; one with no place only says who was there.
		list(e.places.length ? "Members present" : "Who was there", "users", e.participants.filter((r) => !e.leads.some((l) => l.key === r.key)).map((r) => ({ ...r })), 16);
		list("From", "map-pin", e.startPlace ? [{ ...e.startPlace }] : []);
		list("To", "flag", e.endPlace ? [{ ...e.endPlace }] : []);
		list("Where", "map-pin", e.places.filter((r) => r.key !== e.startPlace?.key && r.key !== e.endPlace?.key).map((r) => ({ ...r })));
		list("Caused by", "arrow-left", [...(idx.causesOf.get(e.key) ?? [])].map((k) => refOf(k, span(idx.get(k)))));
		list("Led to", "arrow-right", [...(idx.effectsOf.get(e.key) ?? [])].map((k) => refOf(k, span(idx.get(k)))));
		// Who fought, side by side, each with how it ended for them.
		const camps = new Map<string, Side[]>();
		for (const s of sidesOf(idx, e)) camps.set(s.side, [...(camps.get(s.side) ?? []), s]);
		for (const [side, parties] of camps) list(side.length > 1 ? side : `Side ${side}`, "swords", parties.map((s) => ({ ...s.party, sub: s.outcome ? cap(s.outcome) : "" })));
		if (e.war) list("Part of", "flag", [{ ...e.war }]);
		if (isWar(idx, e)) list("Battles", "swords", battlesOf(idx, e).map((b) => refOf(b.key, span(b))));
		list("Lands changing hands", "arrow-left-right", (e.transfers ?? []).map((t) => ({ ...t.land, sub: [t.from?.name, t.to?.name ?? "independent"].filter(Boolean).join(" → ") })));
		list("Lands occupied", "flag", (e.occupied ?? []).map((o) => ({ ...o.land, sub: [`by ${o.by.name}`, formatSpan(o.from, o.to, cal)].filter(Boolean).join(" · ") })));
	}
	// What happened to a group (founded, merged, split, conquered…) and what an event changed, worked out in `index/polities.ts`.
	const nameOf = (k: string) => idx.get(k)?.name ?? k;
	// The date as it was written, the event's or this note's own founded/ended: a year-only "927" stays "927", not "1 January 927".
	const written = (day: number | undefined, ev?: string) => (day === undefined ? "" : formatDate([ev ? idx.get(ev)?.start : undefined, e.start, e.end].find((d) => d?.start === day) ?? dayDate(day, e.calendar), cal));
	list("Story", "scroll-text", (storyOf.get(e.key) ?? []).map((c) => {
		const label = changeSentence(c, nameOf);
		return { key: c.others[0] ?? e.key, name: label, label, sub: [c.event ? nameOf(c.event) : "", written(c.day, c.event), c.certainty === "probably" ? c.why : ""].filter(Boolean).join(" · ") };
	}));
	// A society's ages (its golden age, its dark age), and the world's ages an age note sits in.
	if (e.type === "culture") list("Ages", "hourglass", agesOf(e.key, idx.ages()).map((a) => ({ key: a.key, name: a.name, sub: ageSpanText(a, cal) })));
	list("What changed", "git-compare", (eventChanges.get(e.key) ?? []).map(({ group, change: c }) => ({ key: group, name: nameOf(group), sub: [changeSentence(c, nameOf), c.certainty === "probably" ? c.why : ""].filter(Boolean).join(" · ") })));
	// How this group stands with each other group on the story clock's date, with a mini timeline (index/diplomacy.ts).
	if (e.type === "culture") {
		const ties: RelTie[] = (idx.relationsOf.get(e.key) ?? []).filter((r) => idx.get(r.ref.key)?.type === "culture").map((r) => ({ other: r.ref.key, kind: r.kind ?? "", from: r.from?.start, to: r.to?.end, label: r.label, source: r.source }));
		const rows = relationsAt(ties, clockDay);
		if (rows.length) {
			const words = settingWords(p.settingFor(e.path)).standing;
			const yr = (d: number) => formatDay(d, cal, "year");
			const s = section(`Diplomacy${clockDay === undefined ? "" : ` at ${yr(clockDay)}`} (${rows.length})`, "handshake", undefined, "How this group stands with each other group on the story clock's date: allied, at war, rivals or at peace, worked out from allies, enemies and rivals rows and from the sides of wars. A short phrase is the tie's own label. Nothing is scored.");
			rowsOf(s, rows, 12, (into, r) => {
				const since = r.now.day === undefined ? "" : `since ${yr(r.now.day)}`;
				person(into, { key: r.other, name: nameOf(r.other) }, [words[r.now.state], r.now.phrase, since].filter(Boolean).join(" · "), relTone(r.now.state === "allied" ? "allies" : r.now.state === "peace" ? "friends" : "enemies"));
				if (r.changes.length > 1) el("span", { cls: "universeview-ep-more", text: r.changes.map((c) => `${c.day === undefined ? "start" : yr(c.day)}: ${words[c.state].toLowerCase()}`).join(" → ") }, into);
				if (r.now.source && idx.get(r.now.source)) person(into, { key: r.now.source, name: nameOf(r.now.source) }, "Source");
			});
		}
	}
	// "Led by" already lists each holder with their dates; this is for the ones it leaves out.
	const { chain: led, via } = ledChain(p, e, clockDay);
	if (e.holders?.some((h) => via || !led.some((x) => x.ref?.key === h.ref.key && (x.from || x.to)))) list("Holders over time", "crown", e.holders.map((h) => ({ ...h.ref, sub: formatSpan(h.from, h.to, cal) })));
	// Occupied by someone, in any war.
	const occupiers = (occupationsByLand(idx).get(e.key) ?? []).map((o) => ({ ...o.by, sub: [o.event.name, formatSpan(o.from ?? o.event.start, o.to ?? o.event.end, cal)].filter(Boolean).join(" · ") }));
	list("Occupied by", "flag", occupiers);
	if (e.type === "place") {
		// What is inside it, and who and what is tied to it or to anything inside it.
		const inside = placesInside(idx.subPlacesOf, e.key);
		// The titles under it are already listed above, with who holds each.
		list("Inside", "layers", [...(idx.subPlacesOf.get(e.key) ?? [])].filter((k) => !shownBelow.has(k)).map((k) => {
			const deeper = insideOf(k);
			return refOf(k, [cap(idx.get(k)?.category ?? ""), deeper ? `${deeper} inside` : ""].filter(Boolean).join(" · "));
		}), 16);
		const within = new Set([e.key, ...inside]);
		list("People", "users", peopleAmong(idx.all("person"), (k) => idx.events(k), within).map(({ person: who, why }) => ({ key: who.key, name: who.name, sub: why.length > 2 ? `${why.slice(0, 2).join(", ")} +${why.length - 2}` : why.join(", ") })), 12);
		// Whose capital it is, from the realm's own `capital:` or `seat:` (with the dates written there).
		const capitalOfHere = capitalOf(e, idx.all("culture")).filter((g) => groupKind(p, g) === "realm");
		list("Capital of", "landmark", capitalOfHere.map((g) => {
			const row = g.capitals?.find((c) => c.ref.key === e.key && (c.from || c.to));
			return { key: g.key, name: g.name, sub: row ? formatSpan(row.from, row.to, cal) : "" };
		}));
		const seated = idx.all("culture").filter((c) => !e.cultures.some((x) => x.ref.key === c.key) && !capitalOfHere.includes(c) && c.places.some((r) => within.has(r.key)));
		list("Societies here", "flag", [...e.cultures.map((c) => ({ ...c.ref, sub: formatSpan(c.from, c.to, cal) })), ...seated.map((c) => ({ key: c.key, name: c.name, sub: `Based at ${c.places.find((r) => within.has(r.key))?.name ?? ""}` }))]);
	}
	// Relationships, coloured by kind (allies green, rivals red, lieges purple…), minus the ones shown above.
	const shownKinds = new Set(["holder", "owner", "lord", "lady", "ruler"]);
	// Both sides of every written tie: what this note says and what the others say about it (a lord's vassals: is its vassal's liege).
	const bothSides = (idx.relationsOf.get(e.key) ?? []).filter((r) => r.via !== "deduced" && r.via !== "succession");
	// A plain liege or vassal tie is the line of titles above and the Vassals below; one that says more (dates, a reason) stays.
	const inTree = (r: TimedRef) => !!node && !r.label && !r.from && !r.to && !r.reason && ((r.kind === "vassals" && shownBelow.has(r.ref.key)) || (r.kind === "liege" && node.under === r.ref.key));
	const rels: TimedRef[] = [...(bothSides.length ? bothSides : e.relations).filter((r) => !(node && shownKinds.has(r.kind ?? "")) && !inTree(r)), ...(e.relatedCultures ?? [])];
	// Grouped by what each tie connects to, so a nation or a group is never listed under People (index/connections.ts).
	if (rels.length) {
		const s = section(`Relationships (${rels.length})`, "waypoints", opts.tab ? ["Kinds…", () => p.openSettings("notes")] : undefined);
		const groups = groupConnections(rels.map((r) => ({ ...r.ref, sub: [r.label ?? relLabel(r.kind), formatSpan(r.from, r.to, cal), r.reason].filter(Boolean).join(" · "), tone: relTone(r.kind) })), (k) => idx.get(k)?.type);
		const { realms: country } = settingWords(p.settingFor(e.path));
		for (const g of groups) {
			if (groups.length > 1) el("div", { cls: "universeview-ep-subhead", text: `${connectionHeading(g.kind, country)} (${g.items.length})` }, s);
			rowsOf(s, g.items, 8, (into, r) => person(into, r, r.sub, r.tone));
		}
	}
	list("Knows about", "eye", e.knows.map((t) => ({ ...t.ref, sub: formatSpan(t.from, t.to, cal) })), 8);

	// ---- The rest of what's written about it ----
	const facts: [string, string][] = [];
	if (e.names?.length) facts.push(["Names", e.names.map((n) => [n.name, formatSpan(n.from, n.to, cal)].filter(Boolean).join(" ")).join(", ")]);
	if (e.birthPlace) facts.push(["Born at", e.birthPlace.name]);
	if (e.deathPlace) facts.push(["Died at", e.deathPlace.name]);
	if (e.terrain) facts.push(["Terrain", cap(e.terrain)]);
	if (e.repeat) facts.push(["Repeats", repeatText(e.repeat) + (e.lasts && e.lasts > 1 ? `, for ${e.lasts} days each time` : "")]);
	{
		const age = idx.ages().find((a) => a.key === e.key);
		if (age) facts.push(["Age of", age.societies.length ? age.societies.map((k) => idx.get(k)?.name ?? k).join(", ") : "The whole world"]);
		if (age?.untilNext) facts.push(["Lasts", age.last === Infinity ? "Until another age begins" : `Until ${formatDay(age.last + 1, cal)}, when the next age begins`]);
	}
	if (e.type === "map") {
		const pinned = idx.placesOnMap.get(e.key)?.size ?? 0;
		facts.push(["Places on it", pinned ? String(pinned) : "None pinned yet"]);
	}
	facts.push(...otherProperties(p, e));
	if (facts.length) {
		const s = el("section", { cls: "universeview-ep-section", attr: { "data-uv-phase": "notes" } }, root);
		const h = el("div", { cls: "universeview-ep-section-head" }, s);
		icon(el("span", {}, h), "list");
		el("span", { text: t("inspector.details") }, h);
		const table = el("dl", { cls: "universeview-ep-facts" }, s);
		for (const [k, v] of facts) {
			el("dt", { text: k }, table);
			el("dd", { text: v }, table);
		}
	}

	// ---- Events, on a little timeline ----
	const dated = events.filter((x) => x.start).sort((a, b) => a.start!.start - b.start!.start);
	if (dated.length && e.type !== "event") {
		const s = el("section", { cls: "universeview-ep-section" }, root);
		const h = el("div", { cls: "universeview-ep-section-head" }, s);
		icon(el("span", {}, h), "calendar-days");
		el("span", { text: `Events (${dated.length})` }, h);
		const ol = el("ol", { cls: "universeview-ep-events" }, s);
		for (const x of dated.slice(0, 10)) {
			const li = el("li", { cls: "universeview-ep-event" }, ol);
			li.style.setProperty("--dot", entityColor(p, x));
			el("span", { cls: "universeview-ep-event-date", text: formatDate(x.start, p.calendars.get(x.calendar)) }, li);
			const a = el("a", { cls: "universeview-ep-event-name", text: x.name }, li);
			a.addEventListener("click", (evt) => (evt.ctrlKey || evt.metaKey ? openEntity(p, x.key, evt) : opts.pick(x.key)));
			bindHover(p, a, x.key, opts.host);
		}
		if (dated.length > 10) pressWithKeys(el("div", { cls: "universeview-ep-more is-button", text: `+${dated.length - 10} more on the timeline` }, s)).addEventListener("click", () => void p.openTimeline({ focus: e.key }));
	}

	// ---- Card order: the same sequence for every kind of note (ui/cardorder.ts) ----
	const cards = Array.from(root.children).filter((c): c is HTMLElement => c.hasClass("universeview-ep-section"));
	if (cards.length > 1) {
		const after = cards[cards.length - 1].nextElementSibling;
		const phaseOf = (c: HTMLElement) => cardPhase(c.querySelector(".universeview-ep-section-head > span:nth-child(2)")?.textContent ?? "", c.getAttribute("data-uv-phase") ?? undefined);
		for (const c of orderCards(cards, phaseOf)) root.insertBefore(c, after);
	}

	// ---- Tags ----
	const tags = e.tags.filter((t) => !/^(person|character|event|place|culture|map)$/i.test(t));
	if (tags.length) {
		const row = el("div", { cls: "universeview-ep-tagrow" }, root);
		for (const t of tags.slice(0, 12)) el("span", { cls: "universeview-ep-hashtag", text: "#" + t }, row);
	}

	// A note with nothing in it yet says so, with the way to start.
	if (opts.tab && root.childElementCount === 1) {
		const blank = el("div", { cls: "universeview-ep-blank" }, root);
		el("span", { text: "Nothing is written about it yet." }, blank);
		el("button", { text: "Add details" }, blank).addEventListener("click", () => opts.tab!("edit"));
	}

	// ---- Ways in ----
	const actions = el("div", { cls: "universeview-ep-actions" }, root);
	const act = (ic: string, label: string, run: () => void) => {
		const b = el("button", { cls: "universeview-ep-action", attr: { "aria-label": ACTION_TIPS[label] ?? label } }, actions);
		icon(el("span", {}, b), ic);
		el("span", { text: label }, b);
		b.addEventListener("click", run);
	};
	// The identity strip already has these as icons.
	const views = !opts.strip;
	if (views) act("file-text", "Open note", () => {
		const f = p.app.vault.getAbstractFileByPath(e.key);
		if (f instanceof TFile) void p.app.workspace.getLeaf(false).openFile(f);
	});
	if (e.type === "event" && isWar(idx, e) && warSpan(idx, e)) act("play", "Play on the map", () => void p.playWar(e.key));
	if (views && (e.start || e.end)) act("calendar-range", "Timeline", () => void p.openTimeline({ focus: e.key }));
	if (views && e.type === "person") act("git-fork", "Family tree", () => void p.openFamilyTree(e.key));
	if (node || e.type === "culture") act("crown", "Realms", () => void p.openRealms(e.key));
	if (views && (e.type === "place" || e.type === "map" || e.places.length || e.territories.length || node)) act("map", "Map", () => void p.openMap(e.key));
	if (views) act("waypoints", "Connections", () => void p.openNetwork(e.key));
	act("smile-plus", "Icon…", () => {
		const f = p.app.vault.getAbstractFileByPath(e.key);
		if (f instanceof TFile) changeNoteIcon(p, f);
	});
	act("settings", "Settings", () => p.openSettings(e.type === "place" || node ? "maps" : e.type === "event" ? "time" : "notes"));
	if (views && opts.tab) act("pencil", t("inspector.edit"), () => opts.tab!("edit"));
}

/** Properties that are shown elsewhere, or are for the plugin rather than the reader. */
const NOT_FACTS = /^(tags?|repeats?|recurring|recurs|every|lasts|descent|aliases|cssclass(es)?|position|map-position|pos|xy|coordinates?|coords|latlng|lat-lng|custom_coordinates.*|coordinates_.*|territor(y|ies)|borders|routes?|roads|occupied-areas|occupied|sides|transfers|holders|names|image|logo|sigil|crest|emblem|shown-emblem|flag-coa|flags|ranks|icon|color|colour|arms[-_].*|cr_type|type|map|maps|war|victor|defeated|outcome|importance|calendar|summary|description|kind|category|parent|parents|father|mother|children|spouse|partner|caused[-_]by|because-of|triggered-by|led[-_]to|leads-to|causes|consequences|resulted-in)$/i;

/** What else the note's properties say, in plain words: nothing written is left out of sight. */
/** When an age ran: "1450 – 1520", or "from 1450" for one still going. */
function ageSpanText(a: Age, cal: Calendar): string {
	const from = formatDay(a.start, cal, "year");
	if (a.last === Infinity) return `from ${from}`;
	return `${from} – ${formatDay(a.last, cal, "year")}`;
}

function otherProperties(p: UniverseViewPlugin, e: Entity): [string, string][] {
	const f = p.app.vault.getAbstractFileByPath(e.key);
	const front: Record<string, unknown> | undefined = f instanceof TFile ? p.app.metadataCache.getFileCache(f)?.frontmatter : undefined;
	const known = new Set(Object.values(buildFieldAliases(p.settings.fieldAliases)).flat().map((k) => k.toLowerCase()));
	const out: [string, string][] = [];
	for (const [k, v] of Object.entries(front ?? {})) {
		if (NOT_FACTS.test(k) || known.has(k.toLowerCase()) || relKind(k)) continue;
		// Said by the Repeats line; on any other note these are ordinary properties.
		if (e.repeat && /^(skip|also|times)$/i.test(k)) continue;
		const values = (Array.isArray(v) ? v : [v]).filter((x) => x !== null && x !== "" && typeof x !== "object");
		const text = values.map((x) => asText(x).replace(/\[\[([^\]|]+)(\|[^\]]*)?\]\]/g, "$1")).join(", ");
		// A realm's own words get the names the edit form gives them.
		const label = DEMONYM_KEYS.includes(k.toLowerCase()) ? "Its people" : RULER_TITLE_KEYS.includes(k.toLowerCase()) ? "Ruler's title" : cap(k.replace(/[-_]/g, " "));
		if (text) out.push([label, text]);
	}
	return out;
}

/**
 * A linked note as a chip: its picture or icon, its name and a line under it. Click shows it in the
 * panel, Ctrl/Cmd-click opens it; a name with no note yet shows dashed. Put it inside a ".universeview-ep".
 * `label` is said instead of the note's name, for a row about something that happened ("Merged with Scotland").
 */
export function noteChip(p: UniverseViewPlugin, into: HTMLElement, r: { key: string; name: string; resolved?: boolean; label?: string }, opts: Pick<PanelOptions, "pick" | "host">, sub?: string, tone?: string) {
	const target = r.resolved === false ? undefined : p.index.get(r.key);
	// Not a <button>: themes restyle every button, and these are chips.
	const c = el("span", { cls: "universeview-ep-person" + (target ? "" : " is-missing") + (tone ? ` tone-${tone}` : ""), attr: target ? { role: "button", tabindex: "0" } : {} }, into);
	const av = el("span", { cls: "universeview-ep-avatar" }, c);
	av.style.setProperty("--avatar", target ? entityColor(p, target) : "var(--text-faint)");
	const url = target ? resourceUrl(p, target.image ?? target.logo) : undefined;
	if (url) el("img", { attr: { src: url, alt: "" } }, av);
	else if (target) {
		// Its own kind's icon, as in the panel's heading: a castle, a house, a creature rather than a person.
		const { type, kind } = noteIcons(p, target.key);
		if (!(kind && glyph(av, kind))) icon(av, type ?? TYPE_ICONS[target.type]);
	} else av.setText(r.name.charAt(0).toUpperCase());
	const txt = el("span", { cls: "universeview-ep-person-text" }, c);
	el("span", { cls: "universeview-ep-person-name", text: r.label ?? target?.name ?? r.name }, txt);
	// A place with nothing else to say says where it is: "Oklahoma County, Oklahoma".
	const up = target?.type === "culture" ? placeLine(groupChain((k) => p.index.get(k), target.key).slice(1, 3)) : "";
	const where = sub ?? (target?.type === "place" ? placeLine(placeChain((k) => p.index.get(k), target.key).slice(1, 3)) : up ? `Descends from ${up}` : "");
	if (where) el("span", { cls: "universeview-ep-person-sub", text: where }, txt);
	if (!target) {
		c.title = `${r.name} has no note yet`;
		return c;
	}
	c.addEventListener("click", (evt) => (evt.ctrlKey || evt.metaKey ? openEntity(p, target.key, evt) : opts.pick(target.key)));
	c.addEventListener("keydown", (evt) => {
		if (evt.key === "Enter" || evt.key === " ") {
			evt.preventDefault();
			opts.pick(target.key);
		}
	});
	bindHover(p, c, target.key, opts.host);
	return c;
}

/** A bar for a note's span (a life, a reign, a realm), set against today, with its events as ticks. Under the identity strip, which says the dates and the length, it is one line, and only when it has ticks to show. */
function spanBar(p: UniverseViewPlugin, root: HTMLElement, e: Entity, strip = false) {
	if (!e.start && !e.end) return;
	const cal = p.calendars.get(e.calendar);
	const start = e.start?.start ?? e.end!.start;
	const today = p.openEndOf(e);
	const end = e.end?.end ?? today ?? start;
	const inside = p.index.events(e.key).filter((x) => x.start && x.start.start >= start && x.start.start <= end);
	if (strip && !inside.length) return;
	const box = el("div", { cls: "universeview-ep-span" + (strip ? " is-line" : "") }, root);
	const from = e.start ? (strip ? yearSpan(e.start, undefined, cal) : formatDate(e.start, cal)) : "?";
	const to = e.end ? (strip ? yearSpan(e.end, undefined, cal) : formatDate(e.end, cal)) : today !== undefined ? "today" : "";
	if (strip) el("span", { text: from }, box);
	else {
		const row = el("div", { cls: "universeview-ep-span-labels" }, box);
		el("span", { text: from }, row);
		const years = e.start ? wholeYears(e.start, e.end ?? today ?? start, cal) : 0;
		const len = e.type === "person" ? (e.end ? `died aged ${years}` : today !== undefined ? `aged ${years}` : "") : years >= 1 ? `${years.toLocaleString()} year${years === 1 ? "" : "s"}${!e.end && today !== undefined ? " and counting" : ""}` : "";
		el("span", { cls: "universeview-ep-span-len", text: len }, row);
		el("span", { text: to }, row);
	}
	const bar = el("div", { cls: "universeview-ep-span-bar" + (!e.end && today !== undefined ? " is-open" : "") }, box);
	if (strip) el("span", { text: to }, box);
	el("div", { cls: "universeview-ep-span-fill" }, bar);
	const width = Math.max(1, end - start);
	for (const x of inside) {
		const tick = el("span", { cls: "universeview-ep-span-tick", attr: { title: `${x.name} · ${formatDate(x.start, p.calendars.get(x.calendar))}` } }, bar);
		tick.style.left = `${((x.start!.start - start) / width) * 100}%`;
	}
}
