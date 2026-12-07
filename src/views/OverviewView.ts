import { Keymap, Platform, ViewStateResult } from "obsidian";
import type { Entity, EntityType } from "../types";
import { rangeOf } from "../index/EntityIndex";
import { validate } from "../index/validate";
import { TYPE_ICONS, TYPE_LABELS, el, icon, iconButton, setPressed, uvMenu } from "../render/common";
import { GROUP_KINDS, groupKind } from "../render/houses";
import { kinCount } from "../render/panels";
import { DashboardView } from "./DashboardView";
import type { ModuleKind } from "../settings";
import { ValidateModal } from "../ui/ValidateModal";
import { DetectModal } from "../ui/DetectModal";
import { addSampleWorld, sampleBlurb } from "../ui/sample";
import { UniverseViewBase } from "./base";
import { VIEW_TIMELINE } from "./TimelineView";
import { VIEW_FAMILY } from "./FamilyTreeView";
import { VIEW_NETWORK } from "./NetworkView";
import { VIEW_LINEAGE } from "./LineageView";
import { VIEW_MAP } from "./MapView";
import { wizardMenu } from "../ui/wizardflows";

export const VIEW_OVERVIEW = "chronicle-overview";

const PLURAL: Record<EntityType, string> = { person: "People", event: "Events", culture: "Societies", place: "Places", map: "Maps", object: "Objects", creature: "Creatures" };

/** The UniverseView "main menu": a summary of one world with ways into every view. */
export class OverviewView extends UniverseViewBase {
	/** Top-level folder (one world) to summarise; empty for the whole vault. */
	private world?: string;
	private page?: HTMLElement;
	/** The world's summary, drawn again on every change. */
	private top?: HTMLElement;
	/** The board under it, built once: its maps and timelines keep their place across edits. */
	private board?: DashboardView;
	private editing = false;

	getViewType() {
		return VIEW_OVERVIEW;
	}
	getDisplayText() {
		return this.world ? `${this.world} overview` : "UniverseView overview";
	}
	getIcon() {
		return "library";
	}

	getState(): Record<string, unknown> {
		return { scope: this.world };
	}

	async setState(state: unknown, result: ViewStateResult) {
		const s = state as { scope?: string } | undefined;
		if (s && "scope" in s) {
			this.world = s.scope;
			if (this.isBuilt) {
				this.fillToolbar();
				this.render();
				this.board?.setHomeScope(this.world);
			}
		}
		await super.setState(state, result);
	}

	protected build() {
		this.world ??= this.defaultScope();
		this.fillToolbar();
		this.page = el("div", { cls: "universeview-overview" }, this.body);
		this.top = el("div", {}, this.page);
		this.render();
		if (this.plugin.index.all().length) void this.mountBoard();
	}

	private async mountBoard() {
		if (this.board || !this.page) return;
		const host = el("div", { cls: "universeview-ov-board" }, this.page);
		this.board = new DashboardView(this.leaf, this.plugin);
		this.board.embed(this.world);
		await this.board.mount(host);
		this.board.setEditing(this.editing);
	}

	async onClose() {
		await this.board?.unmount();
		this.board = undefined;
	}

	/** Adds a module to Home's board ("Add to board" from any view), with the board open for arranging. */
	addModule(kind: ModuleKind) {
		void this.mountBoard().then(() => {
			this.setEditing(true);
			this.board?.addModule(kind);
		});
	}

	private setEditing(on: boolean) {
		this.editing = on;
		this.board?.setEditing(on);
		this.fillToolbar();
	}

	protected onIndexChanged() {
		this.fillToolbar();
		this.render();
		if (this.plugin.index.all().length) void this.mountBoard();
	}

	private fillToolbar() {
		this.rebuildToolbar((s) => {
			this.scopePicker(s.subject, this.world, (v) => {
				this.world = v;
				(this.leaf as unknown as { updateHeader?: () => void }).updateHeader?.();
				this.app.workspace.requestSaveLayout();
				this.render();
				this.board?.setHomeScope(v);
			});
			setPressed(iconButton(s.options, "layout-grid", "Customise this page: add, move and resize its cards, or show another board", () => this.setEditing(!this.editing)), this.editing);
		});
	}

	private inScope(e: Entity): boolean {
		return !this.world || e.path.startsWith(this.world + "/");
	}

	private hotkey(key: string): string {
		return Platform.isMacOS ? `⌘⌥${key}` : `Ctrl+Alt+${key}`;
	}

	/** A vault with nothing in it for UniverseView yet: the ways to begin, instead of a page of zeroes. */
	private firstRun(page: HTMLElement) {
		const p = this.plugin;
		const box = el("div", { cls: "uv-setup" }, page);
		el("h1", { cls: "universeview-ov-title", text: "Start your world" }, box);
		el("p", { cls: "uv-setup-lead", text: "UniverseView builds its timelines, trees and maps from the properties on your notes. Choose how to begin." }, box);
		const choice = (iconName: string, title: string, desc: string, run: () => void) => {
			const b = el("button", { cls: "uv-setup-choice" }, box);
			icon(el("span", { cls: "uv-setup-icon" }, b), iconName);
			const text = el("span", { cls: "uv-setup-text" }, b);
			el("strong", { text: title }, text);
			el("span", { text: desc }, text);
			b.addEventListener("click", run);
		};
		const notes = this.app.vault.getMarkdownFiles().length;
		if (notes) choice("wand-2", "Read my notes", `Find the people, places and events in your ${notes.toLocaleString()} note${notes === 1 ? "" : "s"}. You review each one before anything changes.`, () => new DetectModal(p).open());
		choice("book-open", "Add a sample world", sampleBlurb(p), () => void addSampleWorld(p));
		choice("plus", "Start from scratch", "Create your first person, place, group or event.", () => p.createEntityPrompt());
	}

	private render() {
		const page = this.top;
		if (!page || !this.page) return;
		const scrollTop = this.page.scrollTop;
		page.empty();
		const idx = this.plugin.index;
		const all = idx.all().filter((e) => this.inScope(e));
		const of = (t: EntityType) => all.filter((e) => e.type === t);
		const cal = this.plugin.calendars.get(idx.dominantCalendar(this.world || undefined));
		const options = (extra: Record<string, unknown> = {}) => ({ options: { filter: { folder: this.world ?? "" }, ...extra } });

		// ---- Header ----
		const hero = el("div", { cls: "universeview-ov-hero" }, page);
		el("h1", { cls: "universeview-ov-title", text: this.world || this.app.vault.getName() }, hero);
		let min = Infinity;
		let max = -Infinity;
		for (const e of all) {
			const r = rangeOf(e);
			if (r) [min, max] = [Math.min(min, r[0]), Math.max(max, r[1])];
		}
		// Groups counted by what they are: realms, houses and the rest apart.
		const groups = of("culture");
		const byKind = new Map<string, number>();
		for (const g of groups) {
			const k = groupKind(this.plugin, g);
			byKind.set(k, (byKind.get(k) ?? 0) + 1);
		}
		const groupCounts = [...byKind].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n} ${(n === 1 ? GROUP_KINDS[k as keyof typeof GROUP_KINDS].label : GROUP_KINDS[k as keyof typeof GROUP_KINDS].plural).toLowerCase()}`);
		const counts = [...(["person", "event", "place"] as EntityType[]).map((t) => `${of(t).length} ${PLURAL[t].toLowerCase()}`), ...groupCounts];
		const span = Number.isFinite(min) ? ` · ${cal.formatYear(cal.fromDays(min).y)} – ${cal.formatYear(cal.fromDays(max).y)}` : "";
		el("div", { cls: "universeview-ov-sub", text: counts.join(" · ") + span }, hero);

		if (!idx.all().length) {
			hero.remove();
			this.firstRun(page);
			return;
		}
		if (!all.length) {
			const empty = el("div", { cls: "universeview-ov-emptynote" }, page);
			empty.setText("No people, places, events, realms or houses here yet. Create one, or let UniverseView detect them in your existing notes.");
		}

		// ---- Views ----
		const p = this.plugin;
		const tiles = el("div", { cls: "universeview-ov-tiles" }, page);
		const biggestFamily = of("person").sort((a, b) => kinCount(p, b) - kinCount(p, a))[0];
		let n = 0;
		const tile = (type: string, iconName: string, title: string, desc: string, stat: string, key: string, state: Record<string, unknown>) => {
			const t = el("button", { cls: "universeview-ov-tile" }, tiles);
			t.style.setProperty("--i", String(n++));
			const ic = el("div", { cls: "universeview-ov-tile-icon" }, t);
			icon(ic, iconName);
			el("div", { cls: "universeview-ov-tile-title", text: title }, t);
			el("div", { cls: "universeview-ov-tile-desc", text: desc }, t);
			const foot = el("div", { cls: "universeview-ov-tile-foot" }, t);
			el("span", { text: stat }, foot);
			el("kbd", { text: this.hotkey(key) }, foot);
			t.addEventListener("click", (evt) => void p.activateView(type, state, Keymap.isModEvent(evt) ? "tab" : false));
			t.addEventListener("contextmenu", (evt) => {
				evt.preventDefault();
				const menu = uvMenu();
				menu.addItem((i) => i.setTitle("Open").setIcon(iconName).onClick(() => void p.activateView(type, state)));
				menu.addItem((i) => i.setTitle("Open in new tab").setIcon("plus-square").onClick(() => void p.activateView(type, state, "tab")));
				menu.addItem((i) => i.setTitle("Open to the right").setIcon("separator-vertical").onClick(() => void p.activateView(type, state, "split")));
				menu.addItem((i) => i.setTitle("Add to this page").setIcon("layout-dashboard").onClick(() => void p.addToBoard(type, this.world)));
				menu.showAtMouseEvent(evt);
			});
		};
		const mapState = { options: { folder: this.world ?? "", ...(of("map")[0] && !of("place").some((x) => x.coords) ? { map: of("map")[0].key } : {}) } };
		tile("chronicle-explorer", "panels-top-left", "Library", "Every folder and note with its relationships, basics to edit, and folder settings.", `${p.app.vault.getMarkdownFiles().length} notes`, "H", {});
		tile(VIEW_TIMELINE, "calendar-range", "Timeline", "Every dated event, lifespan and era, zoomable from millennia to days.", `${of("event").length} events`, "T", options());
		tile(VIEW_FAMILY, "git-fork", "Family tree", biggestFamily ? `Ancestors and descendants, starting with ${biggestFamily.name}.` : "Ancestors, descendants and marriages.", `${of("person").length} people`, "F",
			biggestFamily ? { options: { root: biggestFamily.key } } : {});
		tile(VIEW_NETWORK, "waypoints", "Connections", "How people, cultures, places and events link together, at any point in time.", `${all.length} notes`, "G", options());
		tile(VIEW_LINEAGE, "git-branch", "Lineage of groups", "Realms, houses, faiths and peoples: when they rose, split and fell, in lanes by kind.", `${of("culture").length} groups`, "L", { options: { folder: this.world ?? "" } });
		tile("chronicle-orgchart", "network", "Organisation chart", "Who leads and serves in each faction, house or guild, with a timeline of roles.", `${of("culture").length} organisations`, "R", { options: { folder: this.world ?? "" } });
		tile(VIEW_MAP, "map", "Map", "Places, territories and journeys on your maps, with what happened where.", `${of("place").filter((x) => x.position || x.coords).length} of ${of("place").length} places placed`, "M", mapState);
		// ---- Actions ----
		const grid = el("div", { cls: "universeview-ov-grid" }, page);
		const actions = el("div", { cls: "universeview-ov-actions" }, grid);
		const action = (iconName: string, label: string, run: () => void, badge?: number, cls = "") => {
			const b = el("button", { cls: `universeview-ov-action ${cls}`.trim() }, actions);
			const ic = el("span", {}, b);
			icon(ic, iconName);
			el("span", { text: label }, b);
			if (badge) el("span", { cls: "universeview-ov-badge", text: String(badge) }, b);
			b.addEventListener("click", run);
		};
		for (const t of ["event", "person", "culture", "place", "object", "creature"] as EntityType[]) {
			action(TYPE_ICONS[t], `New ${TYPE_LABELS[t].toLowerCase()}`, () => p.createEntityPrompt({ type: t, scope: this.world || undefined }));
		}
		const guided = el("button", { cls: "universeview-ov-action", attr: { "aria-haspopup": "menu" } }, actions);
		icon(el("span", {}, guided), "wand-2");
		el("span", { text: "Guided" }, guided);
		guided.addEventListener("click", (evt) => wizardMenu(p, evt, this.world || undefined));
		const issues = validate(idx).filter((i) => i.severity !== "info" && (!this.world || i.key.startsWith(this.world + "/")));
		action("wand-2", "Detect types", () => new DetectModal(p).open());
		action("shield-check", "Check data", () => new ValidateModal(p).open(), issues.length, issues.length ? "has-issues" : "");
		// The lists of key events, groups, people and places are the board's cards, below.
		this.page.scrollTop = scrollTop;
	}
}
