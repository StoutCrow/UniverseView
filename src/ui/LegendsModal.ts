import { motionMs } from "../appearance";
import { Modal, Notice } from "obsidian";
import type UniverseViewPlugin from "../main";
import { formatDate } from "../dates/parser";
import { CANON_LEVELS, type CanonId } from "../index/canon";
import { IMPORTANCE_FILTERS, type ImportanceLevel } from "../index/importance";
import {
	buildLegends,
	legendsToMarkdown,
	type LegendEntry,
	type LegendKind,
	type LegendOptions,
	type LegendReport,
} from "../index/legends";
import { OMNISCIENT_VIEWPOINT, type Viewpoint } from "../index/viewpoint";
import { el, icon, openEntity } from "../render/common";

const LEGITIMACY_FILTERS: { id: "all" | "credible" | "canon"; label: string; min: number }[] = [
	{ id: "all", label: "All", min: 0 },
	{ id: "credible", label: "Credible+", min: 3 },
	{ id: "canon", label: "Canon only", min: 5 },
];

const KIND_ICONS: Record<LegendKind, string> = {
	birth: "baby",
	death: "skull",
	event: "calendar",
	reign: "crown",
	war: "swords",
	member: "users",
	place: "map-pin",
	transfer: "arrow-right-left",
};

function canonLabel(id: CanonId): string {
	return CANON_LEVELS.find((l) => l.id === id)?.label ?? id;
}

/**
 * Dwarf-Fortress-style History Reader modal for any UniverseView entity.
 * Provides Importance, Legitimacy, and Viewpoint filters plus one-click Markdown copy.
 */
export class LegendsModal extends Modal {
	private minImportance: ImportanceLevel;
	private minLegitimacy: number;
	private viewpointMode: "omniscient" | "players" | "self";
	private includeUndated: boolean;
	private lastReport?: LegendReport;

	constructor(
		private plugin: UniverseViewPlugin,
		private subjectKey: string,
		initialOpts?: Partial<LegendOptions>,
	) {
		super(plugin.app);
		this.minImportance = (initialOpts?.minImportance ?? 1) as ImportanceLevel;
		this.minLegitimacy = initialOpts?.minLegitimacy ?? 0;
		this.includeUndated = initialOpts?.includeUndated ?? false;
		if (initialOpts?.viewpoint?.kind === "players") this.viewpointMode = "players";
		else if (initialOpts?.viewpoint && initialOpts.viewpoint.kind !== "omniscient" && initialOpts.viewpoint.key === subjectKey) {
			this.viewpointMode = "self";
		} else {
			this.viewpointMode = "omniscient";
		}
	}

	onOpen() {
		this.modalEl.addClass("universeview-legends-modal", "universeview-scope");
		const subject = this.plugin.index.get(this.subjectKey);
		this.titleEl.setText(subject ? `History of ${subject.name}` : "History Reader");
		this.render();
	}

	onClose() {
		this.contentEl.empty();
	}

	private activeViewpoint(): Viewpoint {
		if (this.viewpointMode === "players" || this.plugin.previewPlayers) return { kind: "players", name: "Players" };
		if (this.viewpointMode === "self") {
			const subject = this.plugin.index.get(this.subjectKey);
			if (subject && (subject.type === "person" || subject.type === "culture")) {
				return {
					kind: subject.type === "person" ? "person" : "culture",
					key: subject.key,
					name: subject.name,
				};
			}
		}
		return OMNISCIENT_VIEWPOINT;
	}

	private render() {
		const { contentEl } = this;
		contentEl.empty();

		const subject = this.plugin.index.get(this.subjectKey);
		const canSelfViewpoint = !!subject && (subject.type === "person" || subject.type === "culture");

		const toolbar = el("div", { cls: "universeview-legends-toolbar" }, contentEl);

		// Importance filter chips
		const impGroup = el("div", { cls: "universeview-legends-filter-group" }, toolbar);
		el("span", { cls: "universeview-legends-filter-label", text: "Importance" }, impGroup);
		const impChoices = [...IMPORTANCE_FILTERS].reverse(); // Everything, Major & notable, Major only
		for (const f of impChoices) {
			const chip = el(
				"button",
				{
					cls: "universeview-chip" + (this.minImportance === f.min ? " is-active" : ""),
					text: f.label,
				},
				impGroup,
			);
			chip.addEventListener("click", () => {
				this.minImportance = f.min;
				this.render();
			});
		}

		// Legitimacy filter chips
		const legGroup = el("div", { cls: "universeview-legends-filter-group" }, toolbar);
		el("span", { cls: "universeview-legends-filter-label", text: "Legitimacy" }, legGroup);
		for (const f of LEGITIMACY_FILTERS) {
			const chip = el(
				"button",
				{
					cls: "universeview-chip" + (this.minLegitimacy === f.min ? " is-active" : ""),
					text: f.label,
				},
				legGroup,
			);
			chip.addEventListener("click", () => {
				this.minLegitimacy = f.min;
				this.render();
			});
		}

		// Viewpoint selector & Copy Markdown action
		const rightGroup = el("div", { cls: "universeview-legends-filter-group" }, toolbar);
		el("span", { cls: "universeview-legends-filter-label", text: "Viewpoint" }, rightGroup);
		const vpSelect = el<"select">("select", { cls: "dropdown universeview-legends-select" }, rightGroup);
		const addOpt = (value: "omniscient" | "players" | "self", label: string) => {
			const opt = el<"option">("option", { text: label }, vpSelect);
			opt.value = value;
			if (this.viewpointMode === value) opt.selected = true;
		};
		addOpt("omniscient", "Omniscient");
		addOpt("players", "Players");
		if (canSelfViewpoint && subject) addOpt("self", subject.name);
		vpSelect.addEventListener("change", () => {
			this.viewpointMode = vpSelect.value as "omniscient" | "players" | "self";
			this.render();
		});

		const copyBtn = el("button", { cls: "universeview-chip universeview-legends-copy" }, rightGroup);
		icon(el("span", {}, copyBtn), "copy");
		el("span", { text: "Copy Markdown" }, copyBtn);
		copyBtn.addEventListener("click", () => {
			if (!this.lastReport) return;
			const md = legendsToMarkdown(this.lastReport);
			if (!navigator.clipboard?.writeText) {
				new Notice("Clipboard access is unavailable.");
				return;
			}
			void navigator.clipboard.writeText(md).then(
				() => new Notice(`Copied history of ${this.lastReport!.subjectName} as Markdown.`),
				() => new Notice("Could not copy Markdown to clipboard."),
			);
		});

		// Build report
		const report = buildLegends(this.plugin.index, this.subjectKey, {
			viewpoint: this.activeViewpoint(),
			minImportance: this.minImportance,
			minLegitimacy: this.minLegitimacy,
			includeUndated: this.includeUndated,
			formatDate: (d) => formatDate(d, this.plugin.calendars.get(d.calendar)),
		});
		this.lastReport = report;

		const summary = el("div", { cls: "universeview-legends-summary" }, contentEl);
		el(
			"span",
			{
				text: `${report.totalEntries} ${report.totalEntries === 1 ? "entry" : "entries"} across ${report.eras.length} ${report.eras.length === 1 ? "chapter" : "chapters"}`,
			},
			summary,
		);

		const body = el("div", { cls: "universeview-legends-body" }, contentEl);
		if (!report.totalEntries || !report.eras.length) {
			const empty = el("div", { cls: "universeview-legends-empty" }, body);
			icon(el("span", {}, empty), "scroll");
			el("span", { text: "No recorded entries match the current filters." }, empty);
			return;
		}

		for (const era of report.eras) {
			const section = el("section", { cls: "universeview-legends-era" }, body);
			this.turnPage(section);
			el("h3", { cls: "universeview-legends-era-title", text: era.name }, section);
			const list = el("div", { cls: "universeview-legends-list" }, section);
			for (const entry of era.entries) {
				this.renderEntry(list, entry);
			}
		}
	}

	private pages?: IntersectionObserver;

	/** An era turns in like a page the first time it is scrolled to. */
	private turnPage(section: HTMLElement) {
		const ms = motionMs(this.plugin.settings, 420);
		if (!ms) return;
		this.pages ??= new IntersectionObserver((seen) => {
			for (const s of seen) {
				if (!s.isIntersecting) continue;
				this.pages?.unobserve(s.target);
				s.target.animate([{ transform: "perspective(900px) rotateY(-35deg)", opacity: 0 }, { transform: "perspective(900px) rotateY(0deg)", opacity: 1 }], { duration: ms, easing: "ease-out" });
			}
		});
		section.addClass("uv-page");
		this.pages.observe(section);
	}

	private renderEntry(container: HTMLElement, entry: LegendEntry) {
		const row = el("div", { cls: `universeview-legends-row is-${entry.kind}` }, container);
		const ic = el("span", { cls: "universeview-legends-icon" }, row);
		icon(ic, KIND_ICONS[entry.kind]);

		const content = el("div", { cls: "universeview-legends-entry" }, row);
		const head = el("div", { cls: "universeview-legends-entry-head" }, content);
		el("span", { cls: "universeview-legends-date", text: entry.dateLabel }, head);

		if (entry.targetKey && this.plugin.index.get(entry.targetKey)) {
			const link = el("a", { cls: "internal-link universeview-legends-title", text: entry.title }, head);
			link.addEventListener("click", (evt) => {
				openEntity(this.plugin, entry.targetKey!, evt);
				this.close();
			});
		} else {
			el("span", { cls: "universeview-legends-title", text: entry.title }, head);
		}

		if (entry.legitimacy !== "canon") {
			el(
				"span",
				{
					cls: `universeview-legends-badge is-${entry.legitimacy}`,
					text: canonLabel(entry.legitimacy),
				},
				head,
			);
		}

		if (entry.detail) {
			el("div", { cls: "universeview-legends-detail", text: entry.detail }, content);
		}
	}
}
