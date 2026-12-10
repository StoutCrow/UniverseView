import { Modal, Notice, Platform, TFile, type EventRef } from "obsidian";
import type UniverseViewPlugin from "../main";
import type { Entity } from "../types";
import { el, emptyState, icon, resourceUrl } from "../render/common";
import { optionsButton } from "../render/optionsmenu";
import { TextPrompt } from "./TextPrompt";
import { EntityPickerModal } from "./suggest";

/**
 * The Portraits page: everyone's portrait in one place, and the pictures a portrait app (PortraitBuilder, or any
 * other) saved into the portraits folder, waiting to be given to someone. The app itself runs on its own: it is
 * a separate program, so the page opens it (desktop only) and picks up what it saves.
 */

export const PORTRAITS_MODULE = "portraits";
const DEFAULT_FOLDER = "Portraits";
const IMAGE = /^(png|jpe?g|webp|gif|svg|avif)$/i;
/** The properties a portrait may be written under; the first one a note already has is kept. */
const IMAGE_KEYS = ["image", "portrait", "picture", "cover", "banner"];

const folderOf = (p: UniverseViewPlugin) => (p.settings.portraitFolder ?? DEFAULT_FOLDER).replace(/^\/+|\/+$/g, "");

/** The pictures in the portraits folder (and below it), newest first. */
function folderImages(p: UniverseViewPlugin): TFile[] {
	const folder = folderOf(p);
	return p.app.vault.getFiles()
		.filter((f) => IMAGE.test(f.extension) && (!folder || f.path.startsWith(folder + "/")))
		.sort((a, b) => b.stat.mtime - a.stat.mtime);
}

/** Gives a person a portrait (undoable), under the property the note already uses. */
async function setPortrait(p: UniverseViewPlugin, person: Entity, img: TFile) {
	const note = p.app.vault.getAbstractFileByPath(person.path);
	if (!(note instanceof TFile)) return;
	await p.editFrontmatter(note, (f) => {
		const key = IMAGE_KEYS.find((k) => k in f) ?? p.fieldName("image");
		f[key] = `[[${p.app.metadataCache.fileToLinktext(img, note.path, false)}]]`;
	}, `Portrait for ${person.name}`);
}

/** Opens the portrait app (a program on this computer). */
async function openApp(p: UniverseViewPlugin, redraw: () => void) {
	const path = p.settings.portraitApp?.trim();
	if (!path) return choosePortraitApp(p, redraw);
	const electron = (window as unknown as { require?: (m: string) => { shell?: { openPath(path: string): Promise<string> } } }).require?.("electron");
	if (!electron?.shell) return void new Notice("Opening another program only works in the desktop app.");
	const error = await electron.shell.openPath(path);
	if (error) new Notice(`Couldn't open ${path}: ${error}`);
	else new Notice(`Save portraits into the “${folderOf(p)}” folder of this vault; they appear here, ready to give to someone.`, 8000);
}

function choosePortraitApp(p: UniverseViewPlugin, redraw: () => void) {
	new TextPrompt(p, "The portrait app: the full path of its program (PortraitBuilder.exe, for example)", p.settings.portraitApp ?? "", (v) => {
		p.settings.portraitApp = v.trim().replace(/^"|"$/g, "") || undefined;
		void p.saveSettings().then(redraw);
	}).open();
}

function chooseFolder(p: UniverseViewPlugin, redraw: () => void) {
	new TextPrompt(p, "The folder the portrait app saves into (a folder of this vault)", folderOf(p), (v) => {
		p.settings.portraitFolder = v.trim().replace(/^\/+|\/+$/g, "") || undefined;
		void p.saveSettings().then(redraw);
	}).open();
}

/** A grid of pictures to choose a portrait from: the portraits folder first, or any picture in the vault. */
class PortraitPickModal extends Modal {
	constructor(private plugin: UniverseViewPlugin, private person: Entity, private images: TFile[]) {
		super(plugin.app);
	}

	onOpen() {
		const { plugin, person } = this;
		this.titleEl.setText(`Portrait for ${person.name}`);
		this.modalEl.addClass("universeview-scope", "uv-portrait-pick");
		const grid = el("div", { cls: "uv-portrait-grid is-pick" }, this.contentEl);
		for (const f of this.images) {
			const b = el("button", { cls: "uv-portrait-thumb", attr: { "aria-label": f.basename } }, grid);
			el("img", { attr: { src: resourceUrl(plugin, f.path) ?? "", alt: "", loading: "lazy" } }, b);
			b.addEventListener("click", () => void setPortrait(plugin, person, f).then(() => this.close()));
		}
	}

	onClose() {
		this.contentEl.empty();
	}
}

/** Listeners of the page drawn in each host, so drawing it again (or leaving it) drops the old ones. */
const watching = new WeakMap<HTMLElement, { p: UniverseViewPlugin; refs: EventRef[] }>();

/** The first listener is the index's, the rest the vault's. */
function unwatch(host: HTMLElement) {
	const w = watching.get(host);
	if (!w) return;
	w.p.index.offref(w.refs[0]);
	for (const r of w.refs.slice(1)) w.p.app.vault.offref(r);
	watching.delete(host);
}

/** Draws the page again when notes or files change, while it is on screen. */
function watch(p: UniverseViewPlugin, host: HTMLElement) {
	unwatch(host);
	let timer = 0;
	const again = () => {
		window.clearTimeout(timer);
		timer = window.setTimeout(() => (host.isConnected ? renderPortraits(p, host) : unwatch(host)), 400);
	};
	const refs = [p.index.on("changed", again), p.app.vault.on("create", again), p.app.vault.on("delete", again), p.app.vault.on("rename", again)];
	// Registered with the plugin too, so they go when it unloads even if the page is never drawn again.
	for (const r of refs.slice(1)) p.registerEvent(r);
	watching.set(host, { p, refs });
}

/** The module's page. */
export function renderPortraits(p: UniverseViewPlugin, host: HTMLElement, query = "") {
	host.empty();
	watch(p, host);
	const redraw = () => renderPortraits(p, host, query);
	const page = el("div", { cls: "uv-portraits" }, host);

	// Toolbar: open the app, find someone, options.
	const bar = el("div", { cls: "uv-portraits-bar" }, page);
	if (Platform.isDesktopApp) {
		const open = el("button", { cls: "mod-cta", text: p.settings.portraitApp ? "Open portrait app" : "Choose a portrait app…" }, bar);
		open.addEventListener("click", () => void openApp(p, redraw));
	}
	const search = el("input", { cls: "uv-portraits-search", attr: { type: "search", placeholder: "Find someone…", value: query } }, bar);
	search.addEventListener("input", () => {
		query = search.value;
		drawPeople();
	});
	optionsButton(bar, () => [
		{ type: "action", label: `Portraits folder: ${folderOf(p) || "the whole vault"}…`, icon: "folder", run: () => chooseFolder(p, redraw) },
		...(Platform.isDesktopApp ? [{ type: "action" as const, label: "Portrait app…", icon: "app-window", run: () => choosePortraitApp(p, redraw) }] : []),
	], "Options", { settings: "notes" });

	// New pictures: in the portraits folder and nobody's portrait yet.
	const people = p.index.all("person");
	const used = new Set(people.map((x) => x.image).filter((x): x is string => !!x));
	const images = folderImages(p);
	const waiting = images.filter((f) => !used.has(f.path));
	const inbox = el("div", { cls: "uv-portraits-inbox" }, page);
	el("div", { cls: "uv-portraits-heading", text: waiting.length ? `New portraits (${waiting.length}): click one to give it to someone` : "New portraits" }, inbox);
	if (!waiting.length) el("div", { cls: "uv-portraits-hint", text: `Pictures saved into the “${folderOf(p) || "vault"}” folder show here until they are someone's portrait.` }, inbox);
	const strip = el("div", { cls: "uv-portrait-grid is-strip" }, inbox);
	for (const f of waiting.slice(0, 60)) {
		const b = el("button", { cls: "uv-portrait-thumb", attr: { "aria-label": `${f.basename}: give it to someone` } }, strip);
		el("img", { attr: { src: resourceUrl(p, f.path) ?? "", alt: "", loading: "lazy" } }, b);
		b.addEventListener("click", () => new EntityPickerModal(p, ["person"], (person) => void setPortrait(p, person, f), `Whose portrait is ${f.basename}?`).open());
	}

	// Everyone, with their portrait; a click picks one.
	const grid = el("div", { cls: "uv-portrait-grid is-people" }, page);
	const drawPeople = () => {
		grid.empty();
		const q = query.trim().toLowerCase();
		const shown = people.filter((x) => !q || x.name.toLowerCase().includes(q)).sort((a, b) => Number(!a.image) - Number(!b.image) || a.name.localeCompare(b.name));
		if (!shown.length) {
			emptyState(grid, "image", q ? "Nobody by that name" : "No people yet", q ? "Try another name." : "People notes show here with their portraits.");
			return;
		}
		for (const person of shown.slice(0, 400)) {
			const card = el("button", { cls: "uv-portrait-card", attr: { title: person.image ? `${person.name}: change the portrait` : `${person.name}: give a portrait` } }, grid);
			const pic = el("div", { cls: "uv-portrait-pic" + (person.image ? "" : " is-empty") }, card);
			const url = resourceUrl(p, person.image);
			if (url) el("img", { attr: { src: url, alt: "", loading: "lazy" } }, pic);
			else icon(pic, "user-round");
			el("span", { cls: "uv-portrait-name", text: person.name }, card);
			card.addEventListener("click", () => {
				const pool = [...waiting, ...images.filter((f) => !waiting.includes(f))];
				if (!pool.length) return void new Notice(`No pictures in the “${folderOf(p) || "vault"}” folder yet. Save one there from your portrait app.`);
				new PortraitPickModal(p, person, pool).open();
			});
		}
	};
	drawPeople();
}
