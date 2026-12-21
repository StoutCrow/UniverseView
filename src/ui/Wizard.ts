import { Modal, Notice } from "obsidian";
import type UniverseViewPlugin from "../main";
import { el, icon } from "../render/common";
import type { Answers, Step } from "../index/wizards";
import { LinkList, choiceRow } from "./CreateEntityModal";

/** What a wizard asks and writes; `Wizard` only shows it. */
export interface WizardDef {
	title: string;
	icon: string;
	initial: Answers;
	steps(a: Answers): Step[];
	problem(step: Step, a: Answers): string | undefined;
	preview(a: Answers): { file: string; lines: string[] };
	/** A date as the vault's calendar writes it; undefined when it can't be read. */
	dateText(v: string, a: Answers): string | undefined;
	finish(a: Answers): Promise<void>;
	/** Called after an answer, so one answer can set others (a preset's bundle). */
	onAnswer?(stepId: string, a: Answers): void;
	/** Words for the Create button and the failure notice; the note wizards' own when left out. */
	createLabel?: string;
	failure?: string;
}

/**
 * One question at a time, with Back, Next and Create, a row of progress dots and a live "This will write" box.
 * Enter moves on, Esc cancels. The steps can change with the answers (a land that changed hands asks who held it).
 */
export class Wizard extends Modal {
	private a: Answers;
	private at = 0;
	private busy = false;
	private body!: HTMLElement;
	private dots!: HTMLElement;
	private note!: HTMLElement;
	private previewEl!: HTMLElement;
	private writeEl!: HTMLElement;
	private back!: HTMLButtonElement;
	private next!: HTMLButtonElement;
	private list?: LinkList;

	constructor(private plugin: UniverseViewPlugin, private def: WizardDef) {
		super(plugin.app);
		this.a = { ...def.initial };
	}

	onOpen() {
		this.modalEl.addClass("uv-wizard", "universeview-scope", "uv-tp");
		this.containerEl.addClass("universeview-scope-host");
		this.titleEl.addClass("uv-tp-title");
		icon(el("span", { cls: "uv-wizard-icon" }, this.titleEl), this.def.icon);
		el("span", { text: this.def.title }, this.titleEl);
		this.dots = el("ol", { cls: "uv-wizard-dots", attr: { "aria-label": "Steps" } }, this.contentEl);
		this.body = el("div", { cls: "uv-wizard-step" }, this.contentEl);
		this.note = el("div", { cls: "uv-wizard-note", attr: { "aria-live": "polite" } }, this.contentEl);
		this.writeEl = el("div", { cls: "uv-wizard-write" }, this.contentEl);
		const box = this.writeEl;
		el("div", { cls: "uv-wizard-write-head", text: "This will write" }, box);
		this.previewEl = el("pre", { cls: "uv-wizard-write-body" }, box);
		const foot = el("div", { cls: "modal-button-container uv-tp-foot uv-wizard-foot" }, this.contentEl);
		const cancel = el("button", { text: "Cancel" }, foot);
		cancel.addEventListener("click", () => this.close());
		this.back = el("button", { text: "Back" }, foot);
		this.back.addEventListener("click", () => this.go(this.at - 1));
		this.next = el("button", { cls: "mod-cta", text: "Next" }, foot);
		this.next.addEventListener("click", () => void this.advance());
		// Enter moves on, except on a button (it presses it) and while a suggestion list or a typed name is waiting.
		this.contentEl.addEventListener("keydown", (evt) => {
			if (evt.key !== "Enter" || evt.defaultPrevented || evt.isComposing || (evt.target as HTMLElement | null)?.tagName === "BUTTON") return;
			if (this.contentEl.doc.querySelector(".suggestion-container")) return;
			evt.preventDefault();
			void this.advance();
		});
		this.draw();
	}

	onClose() {
		this.contentEl.empty();
	}

	private steps(): Step[] {
		return this.def.steps(this.a);
	}

	private go(i: number) {
		this.save();
		this.at = Math.max(0, Math.min(i, this.steps().length - 1));
		this.draw();
	}

	/** Takes the pending typed name of a links step into the answers. */
	private save() {
		const step = this.steps()[this.at];
		if (step?.type === "links" && this.list) this.a[step.id] = [...this.list.collect()];
	}

	private async advance() {
		if (this.busy) return;
		this.save();
		const steps = this.steps();
		const step = steps[this.at];
		const bad = this.def.problem(step, this.a);
		if (bad) {
			this.note.setText(bad);
			this.note.addClass("is-error");
			return;
		}
		if (this.at < steps.length - 1) {
			this.go(this.at + 1);
			return;
		}
		// The last step: check every step first, so nothing half-answered is written.
		for (let i = 0; i < steps.length; i++) {
			const p = this.def.problem(steps[i], this.a);
			if (p) {
				this.at = i;
				this.draw();
				this.note.setText(p);
				this.note.addClass("is-error");
				return;
			}
		}
		this.busy = true;
		this.next.disabled = true;
		try {
			await this.def.finish(this.a);
			this.close();
		} catch (err) {
			new Notice(`${this.def.failure ?? "Couldn't create note"}:${(err as Error).message}`);
			this.busy = false;
			this.next.disabled = false;
		}
	}

	private draw() {
		const steps = this.steps();
		this.at = Math.min(this.at, steps.length - 1);
		const step = steps[this.at];
		this.list = undefined;
		this.dots.empty();
		steps.forEach((s, i) => {
			const item = el("li", {}, this.dots);
			const d = el("button", { cls: `uv-wizard-dot${i === this.at ? " is-current" : ""}${i < this.at ? " is-done" : ""}`, attr: { type: "button", "aria-label": `Step ${i + 1} of ${steps.length}: ${s.title}${i === this.at ? ", this step" : ""}`, title: s.title } }, item);
			if (i === this.at) d.setAttr("aria-current", "step");
			d.addEventListener("click", () => this.go(i));
			// Left and Right walk the steps; the focus stays on the dots so the keys keep working.
			d.addEventListener("keydown", (evt) => {
				const to = evt.key === "ArrowLeft" ? i - 1 : evt.key === "ArrowRight" ? i + 1 : undefined;
				if (to === undefined || to < 0 || to >= steps.length) return;
				evt.preventDefault();
				this.go(to);
				window.setTimeout(() => this.dots.querySelector<HTMLElement>(".is-current")?.focus(), 30);
			});
		});
		this.body.empty();
		this.note.empty();
		this.note.removeClass("is-error");
		el("div", { cls: "uv-wizard-count", text: `Step ${this.at + 1} of ${steps.length}${step.optional ? " (optional)" : ""}` }, this.body);
		el("h3", { cls: "uv-wizard-ask", text: step.ask }, this.body);
		this.field(step);
		this.back.toggleClass("is-gone", this.at === 0);
		this.next.setText(this.at === steps.length - 1 ? this.def.createLabel ?? "Create" : step.optional && !this.filled(step) ? "Skip" : "Next");
		this.previewEl.toggleClass("is-tall", step.type === "note");
		this.refresh();
	}

	private filled(step: Step): boolean {
		const v = this.a[step.id];
		return Array.isArray(v) ? v.length > 0 : !!v?.trim();
	}

	private field(step: Step) {
		const set = (v: string | string[]) => {
			this.a[step.id] = v;
			this.def.onAnswer?.(step.id, this.a);
			this.note.removeClass("is-error");
			this.refresh();
		};
		if (step.type === "note") return;
		if (step.type === "choice" && step.cards) {
			const gallery = el("div", { cls: "uv-setting-gallery", attr: { role: "group", "aria-label": step.ask } }, this.body);
			const now = String(this.a[step.id] ?? "");
			for (const c of step.cards) {
				const card = el("button", { cls: "uv-setting-card", attr: { type: "button", "aria-pressed": String(c.value === now) } }, gallery);
				card.toggleClass("is-on", c.value === now);
				const head = el("div", { cls: "uv-setting-card-head" }, card);
				icon(el("span", { cls: "uv-setting-card-icon" }, head), c.icon);
				el("strong", { text: c.label }, head);
				el("p", { cls: "uv-setting-card-for", text: c.text }, card);
				if (c.sub) el("p", { cls: "uv-setting-card-words", text: c.sub }, card);
				card.addEventListener("click", () => {
					gallery.querySelectorAll(".uv-setting-card").forEach((x) => {
						x.removeClass("is-on");
						x.setAttr("aria-pressed", "false");
					});
					card.addClass("is-on");
					card.setAttr("aria-pressed", "true");
					set(c.value);
				});
			}
			window.setTimeout(() => gallery.querySelector<HTMLElement>(".is-on, button")?.focus(), 10);
			return;
		}
		if (step.type === "choice" || step.type === "yesno") {
			const opts: [string, string][] = step.type === "yesno" ? [["yes", "Yes"], ["no", "No"]] : (step.options ?? []).map(([v, l]) => [v, l]);
			const row = choiceRow(this.body, opts, String(this.a[step.id] ?? (step.type === "yesno" ? "no" : "")), (v) => set(v), step.ask);
			window.setTimeout(() => row.querySelector<HTMLElement>("button")?.focus(), 10);
			return;
		}
		if (step.type === "links") {
			this.list = new LinkList(this.body, this.plugin, step.link, Array.isArray(this.a[step.id]) ? (this.a[step.id] as string[]) : [], "Type to search…", !!step.single);
			this.list.onChange = () => {
				if (this.list) set([...this.list.values]);
			};
			window.setTimeout(() => this.list?.focus(), 10);
			return;
		}
		const input = el("input", { cls: "uv-wizard-input", attr: { type: "text", "aria-label": step.ask } }, this.body);
		input.value = String(this.a[step.id] ?? "");
		const hint = step.type === "date" ? el("div", { cls: "uv-wizard-hint", attr: { "aria-live": "polite" } }, this.body) : undefined;
		const say = () => {
			if (!hint) return;
			const v = input.value.trim();
			const text = v ? this.def.dateText(v, this.a) : undefined;
			hint.setText(!v ? "" : text ? `✓ ${text}` : "Not a date yet");
			hint.toggleClass("is-error", !!v && !text);
		};
		input.addEventListener("input", () => {
			set(input.value);
			say();
		});
		say();
		window.setTimeout(() => input.focus(), 10);
	}

	/** The live preview, and the Next label (an empty optional step says Skip). */
	private refresh() {
		const p = this.def.preview(this.a);
		const written = [p.file ? `# ${p.file}` : "", ...p.lines].filter(Boolean).join("\n");
		this.previewEl.setText(written);
		// Nothing to show yet: no empty box.
		this.writeEl.toggleClass("is-gone", !written);
		const steps = this.steps();
		const step = steps[this.at];
		if (step && this.at < steps.length - 1) this.next.setText(step.optional && !this.filled(step) ? "Skip" : "Next");
	}
}
