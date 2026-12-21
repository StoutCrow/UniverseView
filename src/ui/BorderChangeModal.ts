import { Modal, Notice, TFile } from "obsidian";
import type UniverseViewPlugin from "../main";
import { formatDay } from "../dates/parser";
import { settingWords } from "../index/worldsetting";
import { REASON_KINDS, beforeAfter, changeRows, changeTitle, checkChange, type ReasonKind } from "../index/borderchange";
import { EntityInputSuggest } from "./suggest";
import { el, helpTip, icon } from "../render/common";
import { landKinds } from "../import/fieldschema";
import { pickLandsOnMap } from "./landpicker";
import { writeBorderChange } from "./borderwrite";

export interface BorderChangeOpts {
	/** Keys of the lands to start with. */
	lands?: string[];
	/** Key of the new holder to start with. */
	to?: string;
	/** Edit one dated change: the event and the land in it. */
	edit?: { event: string; land: string };
	/** What was typed so far, when the window is opened again after picking lands on the map. */
	draft?: { to: string; independent: boolean; dateText: string; reason: ReasonKind; title: string; capital?: string };
	/** An event to start from (its date, kind and name), for a new change that goes in the same event. */
	event?: string;
}

/**
 * Change borders: choose lands, a new holder, a date and why. It writes (or updates) an event note with `transfers:`, so the
 * map, Story and What changed read it. One undo step.
 */
export class BorderChangeModal extends Modal {
	private lands: { key: string; name: string }[] = [];
	private to = "";
	private independent = false;
	private dateText = "";
	private reason: ReasonKind = "conquest";
	private title = "";
	private capital = "";
	private landsEl!: HTMLElement;
	private previewEl!: HTMLElement;
	private errorEl!: HTMLElement;
	private saveBtn!: HTMLButtonElement;

	constructor(private plugin: UniverseViewPlugin, private opts: BorderChangeOpts = {}) {
		super(plugin.app);
		const idx = plugin.index;
		const cal = plugin.calendars.get();
		const ev = idx.get(opts.edit?.event ?? opts.event ?? "");
		const keys = opts.edit ? [opts.edit.land] : opts.lands ?? [];
		for (const k of keys) {
			const e = idx.get(k);
			if (e) this.lands.push({ key: e.key, name: e.name });
		}
		const row = ev?.transfers?.find((t) => t.land.key === opts.edit?.land);
		if (row) {
			this.to = row.to?.name ?? "";
			this.independent = !row.to;
		} else if (opts.to) this.to = idx.get(opts.to)?.name ?? "";
		const day = ev?.start?.start ?? plugin.clock.get();
		this.dateText = day === undefined ? "" : formatDay(day, cal);
		if (ev) this.title = ev.name;
		if (ev?.movesCapital) this.capital = ev.movesCapital.name;
		const kind = ev?.category?.toLowerCase();
		if (kind && (REASON_KINDS as readonly string[]).includes(kind)) this.reason = kind as ReasonKind;
		if (opts.draft) ({ to: this.to, independent: this.independent, dateText: this.dateText, reason: this.reason, title: this.title, capital: this.capital } = { capital: "", ...opts.draft });
	}

	private get day(): number | undefined {
		return this.dateText.trim() ? this.plugin.parseDate(this.dateText)?.start : undefined;
	}

	private words() {
		return settingWords(this.plugin.settingFor());
	}

	/** Each land with who holds it just before the date. */
	private fromHolders() {
		const day = this.day;
		const tree = this.plugin.realms(day === undefined ? undefined : day - 1);
		return this.lands.map((l) => {
			const up = tree.nodes.get(l.key)?.under;
			return { name: l.name, from: up ? this.plugin.index.get(up)?.name : undefined };
		});
	}

	onOpen() {
		this.containerEl.addClass("universeview-scope-host");
		this.modalEl.addClass("universeview-scope", "uv-border-modal");
		this.titleEl.setText(this.opts.edit ? "Edit a change of hands" : "Change hands");
		// What a land is here: the holder is a ruled land; regions and places go with the land they lie in.
		const ruled = settingWords(this.plugin.settingFor()).realm;
		helpTip(this.titleEl, `The lands are areas drawn on the map; the new holder is a ruled land. ${landKinds(ruled).all}`);
		const box = this.contentEl;
		box.createEl("p", { cls: "universeview-dash-muted", text: "Hands lands to a new holder, from a date. The outline stays as drawn; the land window has tools to redraw it or end it." });
		const field = (label: string) => {
			const f = box.createEl("label", { cls: "uv-tie-field is-wide" });
			f.createSpan({ cls: "uv-tie-label", text: label });
			return f;
		};
		const lands = box.createDiv({ cls: "uv-border-lands" });
		lands.createSpan({ cls: "uv-tie-label", text: "Lands" });
		this.landsEl = lands.createDiv({ cls: "uv-border-chips" });
		if (!this.opts.edit) {
			const pick = lands.createEl("button", { cls: "uv-border-pick", text: "Pick on map", attr: { "aria-label": "Choose lands by clicking them on the map" } });
			pick.addEventListener("click", () => this.pickOnMap());
			const add = lands.createEl("input", { attr: { type: "text", placeholder: "Add a land (type to search)" } });
			new EntityInputSuggest(this.app, add, this.plugin, ["place", "culture"], (e) => {
				if (!this.lands.some((l) => l.key === e.key)) this.lands.push({ key: e.key, name: e.name });
				add.value = "";
				this.paint();
			});
		}
		const toField = field("Belongs after to");
		const to = toField.createEl("input", { attr: { type: "text", placeholder: "Type to search" } });
		to.value = this.to;
		to.addEventListener("input", () => { this.to = to.value.trim(); this.paint(); });
		new EntityInputSuggest(this.app, to, this.plugin, ["place", "culture"], (e) => { this.to = e.name; to.value = e.name; this.paint(); });
		const indep = box.createEl("label", { cls: "uv-border-check" });
		const cb = indep.createEl("input", { attr: { type: "checkbox" } });
		cb.checked = this.independent;
		indep.createSpan({ text: "Independent: belongs to no one" });
		cb.addEventListener("change", () => { this.independent = cb.checked; to.disabled = cb.checked; this.paint(); });
		to.disabled = this.independent;
		const dateField = field("Date");
		const date = dateField.createEl("input", { attr: { type: "text", placeholder: "Defaults to the story clock's date" } });
		date.value = this.dateText;
		date.addEventListener("input", () => { this.dateText = date.value.trim(); this.paint(); });
		const reasonField = field("Why");
		const sel = reasonField.createEl("select");
		const w = this.words().reasons;
		for (const k of REASON_KINDS) sel.createEl("option", { value: k, text: w[k] });
		sel.value = this.reason;
		sel.addEventListener("change", () => { this.reason = sel.value as ReasonKind; this.paint(); });
		const capField = field("New capital (optional)");
		const cap = capField.createEl("input", { attr: { type: "text", placeholder: "Where the new holder's capital moves" } });
		cap.value = this.capital;
		cap.addEventListener("input", () => { this.capital = cap.value.trim(); });
		new EntityInputSuggest(this.app, cap, this.plugin, ["place"], (e) => { this.capital = e.name; cap.value = e.name; });
		const titleField = field("Event title (optional)");
		const title = titleField.createEl("input", { attr: { type: "text", placeholder: "Named for you if left empty" } });
		title.value = this.title;
		title.addEventListener("input", () => { this.title = title.value.trim(); });
		if (this.opts.edit) title.disabled = true;
		this.previewEl = box.createDiv({ cls: "universeview-dash-muted uv-border-preview" });
		this.errorEl = box.createDiv({ cls: "uv-quickadd-warn" });
		const buttons = box.createDiv({ cls: "modal-button-container" });
		buttons.createEl("button", { text: "Cancel" }).addEventListener("click", () => this.close());
		this.saveBtn = buttons.createEl("button", { cls: "mod-cta", text: "Save" });
		this.saveBtn.addEventListener("click", () => void this.save().catch((err: Error) => new Notice(`Couldn't change the borders: ${err.message}`)));
		this.paint();
		// Start on a control, not the title's "?" (focused by keyboard, it opens its help). Not a search box: that opens its list.
		window.setTimeout(() => (box.querySelector<HTMLElement>(".uv-border-pick") ?? date).focus(), 0);
	}

	/** Hides this window, lets the person click lands on the open map, then opens it again with them chosen. */
	private pickOnMap() {
		const draft = { to: this.to, independent: this.independent, dateText: this.dateText, reason: this.reason, title: this.title, capital: this.capital };
		const back = (keys: string[]) => new BorderChangeModal(this.plugin, { ...this.opts, lands: keys, draft }).open();
		const before = this.lands.map((l) => l.key);
		this.close();
		if (!pickLandsOnMap(this.plugin, before, (keys) => back(keys ?? before))) {
			new Notice("Open a map first, then pick lands on it.");
			back(before);
		}
	}

	private hadLands = false;

	private paint() {
		this.landsEl.empty();
		for (const l of this.lands) {
			const chip = el("span", { cls: "universeview-linkchip", text: l.name }, this.landsEl);
			if (this.opts.edit) continue;
			const x = el("button", { cls: "clickable-icon", attr: { "aria-label": `Remove ${l.name}` } }, chip);
			icon(x, "x");
			x.addEventListener("click", () => { this.lands = this.lands.filter((k) => k !== l); this.paint(); });
		}
		const to = this.independent ? undefined : this.to || undefined;
		const rows = changeRows(this.fromHolders(), to);
		this.previewEl.setText(beforeAfter(rows, to));
		const problem = checkChange({ lands: this.lands.map((l) => l.name), to, independent: this.independent, day: this.day });
		// "Choose at least one land" waits until a land has been picked once: not a complaint before anything is touched.
		if (this.lands.length) this.hadLands = true;
		this.errorEl.setText(problem && (this.lands.length || this.hadLands) ? problem : "");
		this.saveBtn.disabled = !!problem;
	}

	private async save() {
		const p = this.plugin, idx = p.index, cal = p.calendars.get();
		const day = this.day;
		const to = this.independent ? undefined : this.to || undefined;
		if (day === undefined || checkChange({ lands: this.lands.map((l) => l.name), to, independent: this.independent, day })) return;
		const rows = changeRows(this.fromHolders(), to);
		if (!rows.length) return void new Notice("Nothing changes: they already belong there.");
		const dateText = formatDay(day, cal);
		const reason = this.words().reasons[this.reason];
		const target = this.opts.edit ? idx.get(this.opts.edit.event) : this.title ? idx.findByName(this.title) : undefined;
		if (target && target.type !== "event") return void new Notice(`${target.name} is not an event.`);
		const shared = !this.opts.edit || (target?.transfers?.length ?? 0) > 1;
		if (target?.start && target.start.start !== day && shared) return void new Notice(`${target.name} is dated ${formatDay(target.start.start, cal)}. Use that date, or another title.`);
		this.close();
		const found = target ? p.app.vault.getAbstractFileByPath(target.key) : undefined;
		const only = !!this.opts.edit && (target?.transfers?.length ?? 0) <= 1;
		await p.undoGroup(`Change hands: ${rows.map((r) => r.land).join(", ")}`, async () => {
			await writeBorderChange(p, { rows, dateText, reason: this.reason, capital: this.capital, file: found instanceof TFile ? found : undefined, title: this.title || changeTitle(rows, to, reason), redate: only, retype: !!this.opts.edit });
		});
		new Notice("Borders changed. Undo is in the history.");
	}

	onClose() {
		this.contentEl.empty();
	}
}
