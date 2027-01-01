import { Notice, TFile } from "obsidian";
import { formatDate } from "../dates/parser";
import { addLink } from "./relations";
import { askWhoElse } from "./whoelse";
import type UniverseViewPlugin from "../main";
import type { Entity } from "../types";
import { CANON_LEVELS, effectiveLegitimacy } from "../index/canon";
import { perspectivesOf, type Perspective } from "../index/perspectives";
import { el, helpTip, icon, openEntity } from "../render/common";
import { EntityPickerModal } from "./suggest";

const STANCES = ["for", "against", "mixed", "unaware"];
const link = (s: unknown) => (typeof s === "string" ? s.replace(/^\s*!?\[\[|\]\]\s*$/g, "").split("|")[0].trim() : "");

/** The Seen by tab: how each group tells this note. Everything saves as it is changed (one undo step each). */
export function seenTab(p: UniverseViewPlugin, body: HTMLElement, e: Entity, redraw: () => void) {
	const file = p.app.vault.getAbstractFileByPath(e.path);
	if (!(file instanceof TFile)) return;
	const heads = p.app.metadataCache.getFileCache(file)?.headings?.map((h) => h.heading) ?? [];
	const list = perspectivesOf(e.props, heads);
	const sec = el("section", { cls: "universeview-insp-section" }, body);
	const head = el("div", { cls: "universeview-insp-section-head" }, sec);
	icon(el("span", {}, head), "eye");
	el("span", { text: "Seen by" }, head);
	helpTip(head, "How a group (a culture, faith, race or country) tells this note: its own name for it, whether it is for or against, how sure it is, and its own account under a “Seen by …” heading.");

	// Which telling the notes themselves show (secret blocks and the like).
	const as = el("button", { text: p.settings.readAs ? `Reading notes as ${p.settings.readAs}…` : "Read notes as…" }, sec);
	as.addEventListener("click", () => p.runAction("read-as"));

	/** Changes one group's row in `perspectives:`, making it if the group only had a heading. */
	const save = (by: string, patch: Partial<Perspective>) => {
		void p.editFrontmatter(file, (fm) => {
			const rows: Record<string, unknown>[] = (Array.isArray(fm.perspectives) ? fm.perspectives : fm.perspectives ? [fm.perspectives] : []).filter((r: unknown) => r && typeof r === "object") as Record<string, unknown>[];
			let row = rows.find((r) => link(r.by ?? r.group ?? r.who).toLowerCase() === by.toLowerCase());
			if (!row) rows.push((row = { by: `[[${by}]]` }));
			for (const [k, v] of Object.entries(patch)) if (v) row[k] = v;
			else delete row[k];
			fm.perspectives = rows;
		}, `${e.name}: seen by ${by}`);
	};

	if (!list.length) el("div", { cls: "universeview-dash-muted", text: "No groups have told this note yet." }, sec);
	for (const v of list) {
		const card = el("div", { cls: "uv-seen-card" }, sec);
		const titleRow = el("div", { cls: "uv-seen-head" }, card);
		const title = el("a", { cls: "uv-seen-by", text: v.by }, titleRow);
		title.addEventListener("click", (evt) => {
			const g = p.index.all("culture").find((c) => c.name.toLowerCase() === v.by.toLowerCase());
			if (g) openEntity(p, g.key, evt);
		});
		const leg = effectiveLegitimacy(e.props, v.by);
		if (leg.id !== "canon") {
			const badge = el("span", { cls: `uv-seen-legitimacy is-canon-${leg.id}`, attr: { title: leg.desc } }, titleRow);
			icon(el("span", {}, badge), leg.icon);
			el("span", { text: leg.label }, badge);
		}
		const row = el("div", { cls: "uv-seen-row" }, card);
		const field = (label: string, value: string, set: (v: string) => void, list?: string[]) => {
			const wrap = el("label", { cls: "uv-seen-field" }, row);
			el("span", { text: label }, wrap);
			const input = el("input", { attr: { type: "text", value, placeholder: label === "Their name for it" ? e.name : "" } }, wrap);
			if (list) {
				const dl = el("datalist", { attr: { id: `uv-stance-${v.by}` } }, wrap);
				for (const o of list) el("option", { attr: { value: o } }, dl);
				input.setAttribute("list", dl.id);
			}
			input.addEventListener("change", () => set(input.value.trim()));
		};
		field("Their name for it", v.name ?? "", (x) => save(v.by, { name: x }));
		field("Stance", v.stance ?? "", (x) => save(v.by, { stance: x }), STANCES);
		const sel = el("select", { cls: "dropdown uv-seen-canon", attr: { "aria-label": "How sure they are" } }, row);
		for (const l of CANON_LEVELS) el("option", { text: l.label, attr: { value: l.id } }, sel);
		sel.value = v.canon ?? "canon";
		sel.addEventListener("change", () => save(v.by, { canon: sel.value === "canon" ? "" : sel.value }));
		const open = el("button", { text: v.heading ? "Read their account" : "Write their account" }, row);
		open.addEventListener("click", () => {
			if (v.heading) return void p.app.workspace.openLinkText(`${e.path}#${v.heading}`, "", false);
			void p.editBody(file, (text) => `${text.replace(/\s*$/, "")}\n\n## Seen by ${v.by}\n\n`, `${e.name}: seen by ${v.by}`).then(redraw);
		});
	}
	const add = el("button", { cls: "mod-cta", text: "Add a group" }, sec);
	add.addEventListener("click", () => new EntityPickerModal(p, ["culture"], (g) => {
		if (list.some((x) => x.by.toLowerCase() === g.name.toLowerCase())) return;
		save(g.name, {});
		window.setTimeout(redraw, 150);
		askWhoElse(p, e, g, "", redraw);
	}, "Which group tells it?").open());

	// Who has heard of it (`knows:` / `known-by:`), which is what fog of war reads.
	const heard = el("section", { cls: "universeview-insp-section" }, body);
	const top = el("div", { cls: "universeview-insp-section-head" }, heard);
	icon(el("span", {}, top), "users");
	el("span", { text: "Who knows it" }, top);
	const knowers = [...p.index.knowledgeOf].flatMap(([who, ties]) => {
		const tie = ties.find((t) => t.ref.key === e.key);
		const k = tie && p.index.get(who);
		return k ? [{ k, from: tie.from }] : [];
	});
	if (!knowers.length) el("div", { cls: "universeview-dash-muted", text: "No one is marked as knowing this yet." }, heard);
	for (const { k, from } of knowers) {
		const row = el("div", { cls: "uv-seen-knower" }, heard);
		const name = el("a", { text: k.name }, row);
		name.addEventListener("click", (evt) => openEntity(p, k.key, evt));
		if (from) el("span", { cls: "universeview-dash-muted", text: `since ${formatDate(from, p.calendars.get(e.calendar))}` }, row);
		const more = el("button", { text: "Who else?" }, row);
		more.addEventListener("click", () => {
			if (!askWhoElse(p, e, k, "", redraw)) new Notice(`Nothing else to ask about ${k.name}.`);
		});
	}
	const tell = el("button", { text: "Add someone" }, heard);
	tell.addEventListener("click", () => new EntityPickerModal(p, ["person", "culture"], (k) => {
		void addLink(p, file, { field: "knownBy", objKey: "who" }, k.name).then(() => {
			window.setTimeout(redraw, 150);
			askWhoElse(p, e, k, "", redraw);
		});
	}, "Who knows it?").open());
}