import { mainBody, mainDocument, onEachDocument, isA } from "../ui/windows";
import { Notice } from "obsidian";
import { WhatsNewModal } from "../ui/WhatsNew";
import { WelcomeVideoModal } from "../ui/Welcome";
import { INTRO_VIDEO_ID, shouldShowIntro } from "../index/intro";
import { TourModal } from "../ui/Tour";
import { compareVersions } from "../index/changelog";
import { VIEW_HUB } from "../views/HubView";
import { baseFor } from "../index/bases";
import { ENTITY_TYPES } from "../types";
import { TYPE_LABELS } from "../render/common";
import { typeFromTag } from "../index/reader";
import type UniverseViewPlugin from "../main";

/** This build's version, written in by esbuild.config.mjs (absent in the test harness). */
declare const UV_BUILD_VERSION: string | undefined;

/**
	 * On a phone, Obsidian's toolbar floats over the bottom of every view. How much of the screen it
	 * covers goes in --uv-bottom-inset, so the map's legend, territory tools and the like sit above it.
	 */
export function trackBottomBar(plugin: UniverseViewPlugin) {
		const measure = () => {
			const bar = mainDocument().querySelector(".mobile-navbar");
			const top = bar?.getBoundingClientRect().top;
			const covered = top !== undefined && top > 0 ? Math.max(0, Math.round(window.innerHeight - top)) : 0;
			mainBody().style.setProperty("--uv-bottom-inset", `${covered}px`);
		};
		measure();
		plugin.registerDomEvent(window, "resize", measure);
		plugin.registerEvent(plugin.app.workspace.on("layout-change", measure));
		plugin.app.workspace.onLayoutReady(measure);
		// The bar can grow or hide (the keyboard, a setting) without a resize.
		plugin.registerInterval(window.setInterval(measure, 2000));
	}

/**
	 * A newer UniverseView synced in (from another device, say) keeps waiting until the plugin is
	 * loaded again, and a phone may run the old one for days. When the files on disk are newer than
	 * what's running, say so once, with a button that reloads it.
	 */
export function watchForUpdate(plugin: UniverseViewPlugin) {
		const dir = plugin.manifest.dir;
		if (!dir) return;
		// What this code is: set when it was built (the manifest object can be refreshed under it).
		const running = typeof UV_BUILD_VERSION === "string" ? UV_BUILD_VERSION : plugin.manifest.version;
		let told = "";
		const check = async () => {
			try {
				const onDisk = (JSON.parse(await plugin.app.vault.adapter.read(`${dir}/manifest.json`)) as { version?: string }).version;
				if (!onDisk || onDisk === running || onDisk === told) return;
				told = onDisk;
				const frag = createFragment();
				frag.createSpan({ text: `UniverseView ${onDisk} has arrived (${running} is running). ` });
				const btn = frag.createEl("button", { text: "Reload UniverseView", cls: "mod-cta" });
				const notice = new Notice(frag, 0);
				btn.addEventListener("click", () => {
					notice.hide();
					const plugins = (plugin.app as unknown as { plugins?: { disablePlugin(id: string): Promise<void>; enablePlugin(id: string): Promise<void> } }).plugins;
					const id = plugin.manifest.id;
					if (plugins) void plugins.disablePlugin(id).then(() => plugins.enablePlugin(id));
				});
			} catch {
				// The files can be mid-sync; the next check tries again.
			}
		};
		plugin.app.workspace.onLayoutReady(() => window.setTimeout(() => void check(), 4000));
		plugin.registerInterval(window.setInterval(() => void check(), 60000));
		plugin.registerDomEvent(mainDocument(), "visibilitychange", () => mainDocument().visibilityState === "visible" && void check());
	}

/**
	 * After an update, once: what changed since the version you had (Settings → Look & cards → What's
	 * new). A first install remembers the version and opens the tour instead of a changelog.
	 */
export function whatsNewAfterUpdate(plugin: UniverseViewPlugin) {
		const running = typeof UV_BUILD_VERSION === "string" ? UV_BUILD_VERSION : plugin.manifest.version;
		const seen = plugin.settings.lastSeenVersion;
		if (seen === running) return;
		plugin.settings.lastSeenVersion = running;
		// The welcome video comes first; the tour or What's new opens when it closes, never on top of it.
		// Marked seen now, so a crash or a reload can't show it twice.
		const video = shouldShowIntro({ seen: plugin.settings.introVideoSeen, showVideo: plugin.settings.showIntroVideo, showWhatsNew: plugin.settings.showWhatsNew, before: seen });
		if (video) plugin.settings.introVideoSeen = INTRO_VIDEO_ID;
		void plugin.saveSettings();
		const then = (open: () => void, delay: number) => {
			if (video) window.setTimeout(() => new WelcomeVideoModal(plugin, open).open(), delay);
			else window.setTimeout(open, delay);
		};
		// A first install opens the dashboard, whose Home page shows the ways to begin.
		if (!seen) {
			const tour = plugin.settings.tourSeen === false;
			if (tour) {
				plugin.settings.tourSeen = true;
				void plugin.saveSettings();
			}
			plugin.app.workspace.onLayoutReady(() => {
				void plugin.activateView(VIEW_HUB, {});
				// A moment after the dashboard, so the look you try on is the one behind the window.
				then(() => { if (tour) new TourModal(plugin).open(); }, 800);
			});
			return;
		}
		const news = plugin.settings.showWhatsNew !== false && compareVersions(running, seen) > 0;
		if (!news && !video) return;
		plugin.app.workspace.onLayoutReady(() => then(() => { if (news) new WhatsNewModal(plugin, seen).open(); }, 1500));
	}

/**
	 * A window opened from another (the calendar editor from Settings) belongs on top of it. Some
	 * themes give Obsidian's own windows a high z-index, and a later window then opens underneath;
	 * so each new one is lifted above whatever is already open.
	 */
export function keepNewModalsOnTop(plugin: UniverseViewPlugin) {
		const z = (el: Element) => {
			const v = Number.parseInt(getComputedStyle(el).zIndex, 10);
			return Number.isFinite(v) ? v : 0;
		};
		const observer = new MutationObserver((records) => {
			for (const r of records) {
				for (const node of Array.from(r.addedNodes)) {
					if (!isA(node, HTMLElement) || !node.classList.contains("modal-container")) continue;
					// Hover cards sit above any window: one left open from before would cover the dialog.
					plugin.hoverCards?.hide(true);
					const others = Array.from(node.doc.body.querySelectorAll(":scope > .modal-container")).filter((c) => c !== node);
					if (!others.length) continue;
					// Themes may raise the container or the window inside it: beat both.
					let top = 0;
					for (const c of others) {
						top = Math.max(top, z(c));
						for (const m of Array.from(c.querySelectorAll(":scope > .modal, :scope > .modal-bg"))) top = Math.max(top, z(m));
					}
					if (z(node) <= top) node.style.zIndex = String(top + 1);
				}
			}
		});
		onEachDocument((doc) => observer.observe(doc.body, { childList: true }));
		plugin.register(() => observer.disconnect());
	}

/** Hover cards for links in notes, when enabled (with Alt held, or always). */
export function registerLinkHover(plugin: UniverseViewPlugin) {
		onEachDocument((doc) => plugin.registerDomEvent(doc, "mouseover", (evt: MouseEvent) => {
			const mode = plugin.settings.hoverInNotes;
			if (mode === "off" || !plugin.settings.hoverCards) return;
			if (mode === "alt" && !evt.altKey) return;
			const target = evt.target as HTMLElement | null;
			const link = target?.closest?.("a.internal-link, .cm-hmd-internal-link, .cm-underline") as HTMLElement | null;
			if (!link || !link.closest(".markdown-source-view, .markdown-reading-view, .markdown-preview-view, .markdown-embed")) return;
			const text = link.getAttribute("data-href") ?? link.textContent ?? "";
			const path = text.split("|")[0].split("#")[0].trim();
			if (!path) return;
			const source = plugin.app.workspace.getActiveFile()?.path ?? "";
			const dest = plugin.app.metadataCache.getFirstLinkpathDest(path, source);
			if (!dest || !plugin.index.get(dest.path)) return;
			plugin.hoverCards?.hoverOnce(link, dest.path, evt);
		}));
	}

/**
	 * Writes one .base per type (Characters.base, Places.base…) into a "Bases" folder; ones already there are left alone.
	 */
export async function makeBases(plugin: UniverseViewPlugin) {
		const { vault } = plugin.app;
		const s = plugin.settings;
		const dir = "Bases";
		if (!vault.getAbstractFileByPath(dir)) await vault.createFolder(dir);
		const made: string[] = [];
		for (const type of ENTITY_TYPES) {
			const name = `${TYPE_LABELS[type]}s`;
			const text = baseFor(name, type, plugin.index.entities.values(), (t) => typeFromTag(t, s.tagPrefix, s.typeTags));
			const path = `${dir}/${name}.base`;
			if (!text || vault.getAbstractFileByPath(path)) continue;
			await vault.create(path, text);
			made.push(name);
		}
		new Notice(made.length ? `Made ${made.join(", ")} in ${dir}/` : "No new bases to make.");
	}
