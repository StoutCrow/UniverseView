import { Modal, Platform } from "obsidian";
import type UniverseViewPlugin from "../main";
import { openWorldWizard } from "./worldcreator";

/** A video streamed from GitHub. `src` stays empty until the video is uploaded; such entries are hidden. */
interface Video {
	title: string;
	src?: string;
	/** The same video on YouTube: the fallback when the stream fails, and a link beside it. */
	youtube?: string;
}

const RELEASE = "https://github.com/StoutCrow/UniverseView/releases";

/** The trailer, pinned to the release it was uploaded to so the link outlives later releases. */
export const TRAILER: Video = {
	title: "Welcome to UniverseView",
	src: `${RELEASE}/download/6.0.0/universeview-6.0-trailer.mp4`,
	youtube: "https://www.youtube.com/watch?v=Fj3E6P9KbJY",
};

/** The narrated full tour of 5.0 on YouTube, with chapters. */
export const FULL_TOUR = "https://www.youtube.com/watch?v=I_OdCQ6nje0";

/** The full showcase, one video per chapter. Give a chapter its `src` once it is uploaded and it appears in the window. */
export const SHOWCASE: Video[] = [
	{ title: "Find your way" },
	{ title: "Time" },
	{ title: "People and societies" },
	{ title: "Places" },
	{ title: "Writing notes" },
	{ title: "Library and tools" },
	{ title: "Make it yours" },
];

/**
 * The welcome video: the trailer, then the showcase chapters once they exist.
 * Shown once to new users and after the update that brought it; `after` runs when it closes (the tour or What's new).
 */
export class WelcomeVideoModal extends Modal {
	private video?: HTMLVideoElement;
	private proceed = false;

	constructor(private plugin: UniverseViewPlugin, private after?: () => void) {
		super(plugin.app);
	}

	onOpen() {
		this.modalEl.addClass("uv-welcome", "universeview-scope");
		this.play(TRAILER);
	}

	private play(v: Video) {
		const { contentEl } = this;
		this.stop();
		contentEl.empty();
		this.titleEl.setText(v.title);
		const frame = contentEl.createDiv({ cls: "uv-welcome-frame" });
		const video = frame.createEl("video", { attr: { controls: "", playsinline: "", preload: Platform.isMobile ? "none" : "auto" } });
		this.video = video;
		video.addEventListener("error", () => {
			video.remove();
			const msg = frame.createDiv({ cls: "uv-welcome-error" });
			msg.createSpan({ text: "The video could not be loaded (it streams from GitHub). " });
			msg.createEl("a", { text: v.youtube ? "Watch it on YouTube" : "Open it on GitHub", href: v.youtube ?? v.src ?? RELEASE });
		}, { once: true });
		video.src = v.src ?? "";
		// On a phone the video waits for a tap, so it never spends data unasked.
		if (!Platform.isMobile) video.play().catch(() => {});

		const chapters = SHOWCASE.filter((c) => c.src);
		if (chapters.length) {
			const list = contentEl.createDiv({ cls: "uv-welcome-chapters" });
			list.createDiv({ cls: "uv-welcome-label", text: "The full tour" });
			for (const c of [TRAILER, ...chapters]) {
				const b = list.createEl("button", { text: c.title, cls: c === v ? "is-active" : "" });
				b.addEventListener("click", () => this.play(c));
			}
		}

		const foot = contentEl.createDiv({ cls: "uv-welcome-foot" });
		const off = foot.createEl("label", { cls: "uv-welcome-off" });
		const box = off.createEl("input", { attr: { type: "checkbox" } });
		box.checked = this.plugin.settings.showIntroVideo === false;
		box.addEventListener("change", () => {
			this.plugin.settings.showIntroVideo = !box.checked;
			void this.plugin.saveSettings();
		});
		off.createSpan({ text: "Don't show videos when UniverseView starts" });
		const right = foot.createDiv({ cls: "uv-welcome-actions" });
		if (v.youtube) right.createEl("a", { text: "Watch on YouTube", href: v.youtube });
		right.createEl("a", { text: "Full tour (15 min)", href: FULL_TOUR });
		right.createEl("button", { text: "New world" }).addEventListener("click", () => {
			this.close();
			openWorldWizard(this.plugin);
		});
		right.createEl("button", { cls: "mod-cta", text: this.after ? "Continue" : "Close" }).addEventListener("click", () => {
			this.proceed = true;
			this.close();
		});
	}

	/** Stops the sound and the download; emptying the window alone can leave it playing. */
	private stop() {
		const v = this.video;
		if (!v) return;
		v.pause();
		v.removeAttribute("src");
		v.load();
		this.video = undefined;
	}

	onClose() {
		this.stop();
		this.contentEl.empty();
		// Only Continue goes on to the tour or What's new; closing the video (or starting a new world) is the one skip.
		if (this.proceed) this.after?.();
	}
}
