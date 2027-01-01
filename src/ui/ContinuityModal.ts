import { Modal, Notice } from "obsidian";
import type UniverseViewPlugin from "../main";
import type { Issue, Severity } from "../index/validate";
import { el, icon, openEntity } from "../render/common";
import { allChecks } from "./allchecks";
import { fixButtons } from "./fixbuttons";

type SeverityFilter = "all" | Severity;

const SEVERITIES: Severity[] = ["error", "warning", "info"];

const SEVERITY_ICONS: Record<Severity, string> = {
	error: "circle-x",
	warning: "triangle-alert",
	info: "info",
};

const SEVERITY_BADGE: Record<Severity, string> = {
	error: "Error",
	warning: "Warning",
	info: "Info",
};

const SEVERITY_GROUP_TITLE: Record<Severity, string> = {
	error: "Errors",
	warning: "Warnings",
	info: "Info",
};

const FILTER_OPTIONS: { id: SeverityFilter; label: string }[] = [
	{ id: "all", label: "All" },
	{ id: "error", label: "Errors" },
	{ id: "warning", label: "Warnings" },
	{ id: "info", label: "Info" },
];

export function countBySeverity(issues: readonly Issue[]): Record<Severity, number> {
	const counts: Record<Severity, number> = { error: 0, warning: 0, info: 0 };
	for (const issue of issues) counts[issue.severity]++;
	return counts;
}

export function filterContinuityIssues(
	issues: readonly Issue[],
	severity: SeverityFilter,
	query: string,
): Issue[] {
	const q = query.trim().toLowerCase();
	return issues.filter((issue) => {
		if (severity !== "all" && issue.severity !== severity) return false;
		if (!q) return true;
		return issue.name.toLowerCase().includes(q) || issue.message.toLowerCase().includes(q);
	});
}

export function continuityToMarkdown(
	issues: readonly Issue[],
	opts?: { severity?: SeverityFilter; query?: string },
): string {
	const counts = countBySeverity(issues);
	const lines: string[] = [
		"# Continuity report",
		"",
		`Total: ${issues.length} ${issues.length === 1 ? "issue" : "issues"} (${counts.error} ${counts.error === 1 ? "error" : "errors"}, ${counts.warning} ${counts.warning === 1 ? "warning" : "warnings"}, ${counts.info} info)`,
	];
	const filters: string[] = [];
	if (opts?.severity && opts.severity !== "all") filters.push(`severity: ${SEVERITY_GROUP_TITLE[opts.severity]}`);
	if (opts?.query?.trim()) filters.push(`search: "${opts.query.trim()}"`);
	if (filters.length) lines.push(`Filters: ${filters.join(" · ")}`);

	if (!issues.length) {
		lines.push("", "_No continuity issues match the current filters._");
		return lines.join("\n");
	}

	for (const sev of SEVERITIES) {
		const group = issues.filter((i) => i.severity === sev);
		if (!group.length) continue;
		lines.push("", `## ${SEVERITY_GROUP_TITLE[sev]} (${group.length})`, "");
		for (const issue of group) {
			lines.push(`- **[${SEVERITY_BADGE[issue.severity]}]** [[${issue.name}]] — ${issue.message}`);
		}
	}
	return lines.join("\n");
}

/**
 * Continuity report modal backed by the same checks as Check data.
 * Supports severity filtering, text search across note names and messages, and Markdown export.
 */
export class ContinuityModal extends Modal {
	private severity: SeverityFilter = "all";
	private query = "";
	private listEl?: HTMLElement;
	private chipButtons = new Map<SeverityFilter, HTMLButtonElement>();
	private chipCounts = new Map<SeverityFilter, HTMLElement>();
	private summaryEl?: HTMLElement;
	private issues: Issue[] = [];

	constructor(private plugin: UniverseViewPlugin) {
		super(plugin.app);
	}

	onOpen() {
		this.modalEl.addClass("universeview-continuity-modal", "universeview-validate-modal", "universeview-scope");
		this.titleEl.setText("Continuity report");
		this.issues = allChecks(this.plugin);
		this.render();
	}

	onClose() {
		this.chipButtons.clear();
		this.chipCounts.clear();
		this.listEl = undefined;
		this.summaryEl = undefined;
		this.contentEl.empty();
	}

	private getIssues(): Issue[] {
		return this.issues;
	}

	private render() {
		const { contentEl } = this;
		contentEl.empty();
		this.chipButtons.clear();
		this.chipCounts.clear();

		this.summaryEl = el("div", { cls: "universeview-continuity-summary universeview-validate-summary" }, contentEl);

		const toolbar = el("div", { cls: "universeview-continuity-toolbar universeview-validate-tabs" }, contentEl);
		const chips = el("div", { cls: "universeview-continuity-filters" }, toolbar);
		for (const opt of FILTER_OPTIONS) {
			const chip = el(
				"button",
				{
					cls: "universeview-chip" + (this.severity === opt.id ? " is-active" : ""),
					attr: { type: "button", "aria-pressed": String(this.severity === opt.id) },
				},
				chips,
			);
			el("span", { text: opt.label }, chip);
			const countEl = el("span", { cls: "universeview-chip-count" }, chip);
			chip.addEventListener("click", () => {
				this.severity = opt.id;
				this.syncFilterChips();
				this.renderList();
			});
			this.chipButtons.set(opt.id, chip);
			this.chipCounts.set(opt.id, countEl);
		}

		const searchWrap = el("div", { cls: "universeview-search universeview-continuity-search" }, toolbar);
		const searchInput = el(
			"input",
			{
				attr: {
					type: "search",
					placeholder: "Filter by note or message…",
					"aria-label": "Filter issues by note or message",
					value: this.query,
				},
			},
			searchWrap,
		);
		searchInput.value = this.query;
		searchInput.addEventListener("input", () => {
			this.query = searchInput.value;
			this.renderList();
		});

		const copyBtn = el(
			"button",
			{ cls: "universeview-chip universeview-continuity-copy", attr: { type: "button" } },
			toolbar,
		);
		icon(el("span", { cls: "universeview-chip-icon" }, copyBtn), "copy");
		el("span", { text: "Copy Markdown" }, copyBtn);
		copyBtn.addEventListener("click", () => {
			const filtered = filterContinuityIssues(this.getIssues(), this.severity, this.query);
			const md = continuityToMarkdown(filtered, { severity: this.severity, query: this.query });
			if (!navigator.clipboard?.writeText) {
				new Notice("Clipboard access is unavailable.");
				return;
			}
			void navigator.clipboard.writeText(md).then(
				() => new Notice("Copied continuity report as Markdown."),
				() => new Notice("Could not copy Markdown to clipboard."),
			);
		});

		this.listEl = el("div", { cls: "universeview-continuity-list universeview-validate-list" }, contentEl);
		this.renderList();
	}

	private syncFilterChips() {
		for (const [id, chip] of this.chipButtons) {
			const active = this.severity === id;
			chip.toggleClass("is-active", active);
			chip.setAttribute("aria-pressed", String(active));
		}
	}

	private updateHeader(issues: readonly Issue[]) {
		const counts = countBySeverity(issues);
		this.chipCounts.get("all")?.setText(String(issues.length));
		this.chipCounts.get("error")?.setText(String(counts.error));
		this.chipCounts.get("warning")?.setText(String(counts.warning));
		this.chipCounts.get("info")?.setText(String(counts.info));

		if (!this.summaryEl) return;
		this.summaryEl.empty();
		el(
			"span",
			{
				cls: "universeview-continuity-total",
				text: `${issues.length} ${issues.length === 1 ? "issue" : "issues"}`,
			},
			this.summaryEl,
		);
		el("span", { cls: "universeview-continuity-sep", text: " · " }, this.summaryEl);
		el(
			"span",
			{
				cls: "universeview-continuity-count is-error",
				text: `${counts.error} ${counts.error === 1 ? "error" : "errors"}`,
			},
			this.summaryEl,
		);
		el("span", { cls: "universeview-continuity-sep", text: " · " }, this.summaryEl);
		el(
			"span",
			{
				cls: "universeview-continuity-count is-warning",
				text: `${counts.warning} ${counts.warning === 1 ? "warning" : "warnings"}`,
			},
			this.summaryEl,
		);
		el("span", { cls: "universeview-continuity-sep", text: " · " }, this.summaryEl);
		el(
			"span",
			{
				cls: "universeview-continuity-count is-info",
				text: `${counts.info} info`,
			},
			this.summaryEl,
		);
	}

	private renderList() {
		const list = this.listEl;
		if (!list) return;
		list.empty();

		const allIssues = this.getIssues();
		this.updateHeader(allIssues);
		const filtered = filterContinuityIssues(allIssues, this.severity, this.query);

		if (!filtered.length) {
			const empty = el("div", { cls: "universeview-continuity-empty universeview-validate-ok" }, list);
			icon(el("span", {}, empty), allIssues.length ? "search" : "circle-check");
			el(
				"span",
				{ text: allIssues.length ? "No issues match the current filters." : "Everything looks consistent." },
				empty,
			);
			return;
		}

		for (const sev of SEVERITIES) {
			const group = filtered.filter((i) => i.severity === sev);
			if (!group.length) continue;

			const section = el("section", { cls: `universeview-continuity-group is-${sev}` }, list);
			const heading = el("h3", { cls: "universeview-continuity-group-title" }, section);
			icon(el("span", { cls: "universeview-continuity-group-icon" }, heading), SEVERITY_ICONS[sev]);
			el("span", { text: `${SEVERITY_GROUP_TITLE[sev]} (${group.length})` }, heading);

			const groupList = el("div", { cls: "universeview-continuity-group-list" }, section);
			for (const issue of group) this.renderIssue(groupList, issue);
		}
	}

	private renderIssue(container: HTMLElement, issue: Issue) {
		const row = el(
			"div",
			{ cls: `universeview-continuity-row universeview-validate-row is-${issue.severity}` },
			container,
		);
		const ic = el("span", { cls: "universeview-validate-icon" }, row);
		icon(ic, SEVERITY_ICONS[issue.severity]);

		const body = el("div", { cls: "universeview-continuity-row-body" }, row);
		const head = el("div", { cls: "universeview-continuity-row-head" }, body);

		el(
			"span",
			{
				cls: `universeview-continuity-badge is-${issue.severity}`,
				text: SEVERITY_BADGE[issue.severity],
			},
			head,
		);

		const link = el(
			"a",
			{ cls: "internal-link universeview-continuity-link", text: issue.name },
			head,
		);
		link.addEventListener("click", (evt) => {
			openEntity(this.plugin, issue.key, evt);
			this.close();
		});

		el("div", { cls: "universeview-continuity-msg universeview-validate-msg", text: issue.message }, body);
		if (issue.fix) {
			fixButtons(this.plugin, issue, el("div", { cls: "universeview-validate-actions" }, body), () => this.close(), () => {
				this.issues = allChecks(this.plugin);
				this.renderList();
			});
		}
	}
}
