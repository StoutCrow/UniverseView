import { Modal, Notice, Setting, normalizePath } from "obsidian";
import type UniverseViewPlugin from "../main";
import { parseAzgaarJson, type AzgaarImportResult, type ImportedNoteDraft, type ImportedNoteType } from "../import/azgaar";
import { parseWatabouGeoJson, type WatabouImportResult } from "../import/watabou";
import { parseWikidataJson, type WikidataImportResult, type WikidataNoteType } from "../import/wikidata";
import { el } from "../render/common";

export type MapImportMode = "azgaar" | "watabou" | "wikidata";

type PreviewPayload =
	| { mode: "azgaar"; result: AzgaarImportResult }
	| { mode: "watabou"; result: WatabouImportResult }
	| { mode: "wikidata"; result: WikidataImportResult };

const NOTE_TYPES: readonly ImportedNoteType[] = ["group", "place", "culture", "faith"];
const WIKIDATA_NOTE_TYPES: readonly WikidataNoteType[] = ["person", "place", "group", "event"];
const YAML_KEYWORDS = new Set(["true", "false", "null", "yes", "no", "on", "off", "y", "n", "~"]);
const YAML_NUMBER_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
const SAFE_PLAIN_STRING_RE = /^[A-Za-z][A-Za-z0-9 _/-]*$/;
const SAFE_KEY_RE = /^[A-Za-z0-9_-]+$/;
const INLINE_TEXT_LIMIT = 200_000;

function stripBom(text: string): string {
	return text.replace(/^\uFEFF/g, "");
}

function sanitizeFileName(raw: string): string {
	return raw.replace(/[\\/:*?"<>|#^[\]]/g, "-").replace(/\s+/g, " ").trim();
}

function isAlreadyExistsError(err: unknown): boolean {
	const msg = err instanceof Error ? err.message : String(err);
	return /already exists|eexist/i.test(msg);
}

function escapeYamlString(value: string): string {
	let out = '"';
	for (let i = 0; i < value.length; i++) {
		const ch = value[i];
		const code = value.charCodeAt(i);
		if (ch === "\\") out += "\\\\";
		else if (ch === '"') out += '\\"';
		else if (ch === "\n") out += "\\n";
		else if (ch === "\r") out += "\\r";
		else if (ch === "\t") out += "\\t";
		else if (code < 0x20 || code === 0x7f) out += `\\u${code.toString(16).padStart(4, "0")}`;
		else out += ch;
	}
	return `${out}"`;
}

function formatYamlScalar(value: string | number | boolean): string {
	if (typeof value === "boolean") return value ? "true" : "false";
	if (typeof value === "number") return Number.isFinite(value) ? String(value) : "0";
	const clean = stripBom(value);
	if (
		!clean ||
		clean.trim() !== clean ||
		YAML_KEYWORDS.has(clean.toLowerCase()) ||
		YAML_NUMBER_RE.test(clean) ||
		!SAFE_PLAIN_STRING_RE.test(clean) ||
		clean.includes(": ") ||
		clean.includes(" #")
	) {
		return escapeYamlString(clean);
	}
	return clean;
}

function serializeYamlEntry(key: string, value: unknown, indent = 0): string[] {
	if (value === undefined) return [];
	const pad = "  ".repeat(indent);
	const formattedKey = SAFE_KEY_RE.test(key) ? key : escapeYamlString(key);

	if (value === null) return [`${pad}${formattedKey}: null`];
	if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
		return [`${pad}${formattedKey}: ${formatYamlScalar(value)}`];
	}
	if (Array.isArray(value)) {
		if (!value.length) return [`${pad}${formattedKey}: []`];
		if (value.every((item) => typeof item === "number" && Number.isFinite(item))) {
			return [`${pad}${formattedKey}: [${value.join(", ")}]`];
		}
		const lines = [`${pad}${formattedKey}:`];
		for (const item of value) {
			if (item === undefined) continue;
			if (item === null) {
				lines.push(`${pad}  - null`);
			} else if (typeof item === "string" || typeof item === "number" || typeof item === "boolean") {
				lines.push(`${pad}  - ${formatYamlScalar(item)}`);
			} else if (typeof item === "object" && !Array.isArray(item)) {
				const entries = Object.entries(item as Record<string, unknown>).filter(([, v]) => v !== undefined);
				if (!entries.length) {
					lines.push(`${pad}  - {}`);
				} else {
					const [firstKey, firstVal] = entries[0];
					const firstLines = serializeYamlEntry(firstKey, firstVal, 0);
					lines.push(`${pad}  - ${firstLines[0]}`);
					for (let i = 1; i < firstLines.length; i++) lines.push(`${pad}    ${firstLines[i]}`);
					for (let j = 1; j < entries.length; j++) {
						lines.push(...serializeYamlEntry(entries[j][0], entries[j][1], indent + 2));
					}
				}
			}
		}
		return lines;
	}
	if (typeof value === "object") {
		const entries = Object.entries(value as Record<string, unknown>).filter(([, v]) => v !== undefined);
		if (!entries.length) return [`${pad}${formattedKey}: {}`];
		const lines = [`${pad}${formattedKey}:`];
		for (const [childKey, childVal] of entries) {
			lines.push(...serializeYamlEntry(childKey, childVal, indent + 1));
		}
		return lines;
	}
	if (typeof value === "bigint") return [`${pad}${formattedKey}: ${value.toString()}`];
	return [];
}

function serializeMarkdownNote(draft: ImportedNoteDraft): string {
	const yamlLines: string[] = [];
	for (const [key, value] of Object.entries(draft.frontmatter)) {
		yamlLines.push(...serializeYamlEntry(key, value));
	}
	const frontmatterBlock = yamlLines.length ? `---\n${yamlLines.join("\n")}\n---\n` : "";
	const body = stripBom(draft.body).replace(/\r\n/g, "\n").trim();
	const content = body ? `${frontmatterBlock}\n${body}\n` : frontmatterBlock;
	return stripBom(content);
}

/**
 * Modal for importing Azgaar FMG full JSON or Watabou City GeoJSON exports into vault notes.
 */
export class MapImportModal extends Modal {
	private mode: MapImportMode = "azgaar";
	private cityName = "";
	private targetFolder = "";
	private folderEdited = false;
	private loadedFileText = "";
	private previewData: PreviewPayload | null = null;
	private previewError: string | null = null;
	private isCreating = false;

	private azgaarBtn!: HTMLButtonElement;
	private watabouBtn!: HTMLButtonElement;
	private wikidataBtn!: HTMLButtonElement;
	private citySetting!: Setting;
	private fileStatusEl!: HTMLElement;
	private textareaEl!: HTMLTextAreaElement;
	private folderInputEl!: HTMLInputElement;
	private previewEl!: HTMLElement;
	private previewBtn!: HTMLButtonElement;
	private createBtn!: HTMLButtonElement;

	constructor(private plugin: UniverseViewPlugin) {
		super(plugin.app);
	}

	onOpen(): void {
		this.containerEl.addClass("universeview-scope-host");
		this.modalEl.addClass("universeview-scope");
		this.titleEl.setText("Import map");

		const { contentEl } = this;
		contentEl.empty();

		const modeSetting = new Setting(contentEl)
			.setName("Map format")
			.setDesc("Choose the format of your map export.");
		const modeRow = el("div", { cls: "universeview-ep-chips" }, modeSetting.controlEl);
		this.azgaarBtn = el("button", { cls: "universeview-chip is-active", text: "Azgaar FMG JSON", attr: { type: "button" } }, modeRow);
		this.watabouBtn = el("button", { cls: "universeview-chip", text: "Watabou city GeoJSON", attr: { type: "button" } }, modeRow);
		this.wikidataBtn = el("button", { cls: "universeview-chip", text: "Wikidata JSON", attr: { type: "button" } }, modeRow);
		this.azgaarBtn.addEventListener("click", () => this.setMode("azgaar"));
		this.watabouBtn.addEventListener("click", () => this.setMode("watabou"));
		this.wikidataBtn.addEventListener("click", () => this.setMode("wikidata"));

		this.citySetting = new Setting(contentEl)
			.setName("City name")
			.setDesc("Optional city name used for the target folder and parent link.")
			.addText((text) => {
				text.setPlaceholder("Optional city name")
					.setValue(this.cityName)
					.onChange((value) => {
						this.cityName = value;
					});
			});

		new Setting(contentEl)
			.setName("Map file")
			.setDesc("Select a .json or .geojson export file, or paste raw JSON below.")
			.addButton((btn) => {
				const fileInput = el("input", { attr: { type: "file", accept: ".json,.geojson" } }, contentEl);
				fileInput.hide();
				btn.setButtonText("Choose file…").onClick(() => fileInput.click());
				fileInput.addEventListener("change", () => {
					void this.handleFilePick(fileInput);
				});
			});

		this.fileStatusEl = el("div", { cls: "universeview-import-status", text: "No file selected." }, contentEl);

		const pasteSetting = new Setting(contentEl)
			.setName("Paste map data")
			.setDesc("Paste raw map JSON directly.");
		pasteSetting.addTextArea((area) => {
			this.textareaEl = area.inputEl;
			area.setPlaceholder("Paste .json or .geojson content here…");
			area.inputEl.rows = 6;
			area.onChange(() => {
				this.loadedFileText = "";
				this.fileStatusEl.setText(area.getValue().trim() ? "Using pasted text." : "No file selected.");
			});
		});

		new Setting(contentEl)
			.setName("Target folder")
			.setDesc("Folder where imported notes will be created.")
			.addText((text) => {
				this.folderInputEl = text.inputEl;
				text.setPlaceholder("Imported/<map or city name>")
					.setValue(this.targetFolder)
					.onChange((value) => {
						this.targetFolder = value;
						this.folderEdited = value.trim().length > 0;
					});
			});

		this.previewEl = el("div", { cls: "universeview-import-status" }, contentEl);

		const footer = el("div", { cls: "modal-button-container" }, contentEl);
		this.previewBtn = el("button", { text: "Preview", attr: { type: "button" } }, footer);
		this.previewBtn.addEventListener("click", () => this.runPreview());

		this.createBtn = el("button", { cls: "mod-cta", text: "Create notes", attr: { type: "button" } }, footer);
		this.createBtn.disabled = true;
		this.createBtn.addEventListener("click", () => {
			void this.createNotes();
		});

		this.syncModeUI();
		this.renderPreview();
	}

	onClose(): void {
		this.contentEl.empty();
	}

	private setMode(mode: MapImportMode): void {
		if (this.mode === mode) return;
		this.mode = mode;
		this.previewData = null;
		this.previewError = null;
		this.syncModeUI();
		if (this.getRawInput().trim()) {
			this.runPreview();
		} else {
			this.renderPreview();
		}
	}

	private syncModeUI(): void {
		this.azgaarBtn.toggleClass("is-active", this.mode === "azgaar");
		this.watabouBtn.toggleClass("is-active", this.mode === "watabou");
		this.wikidataBtn.toggleClass("is-active", this.mode === "wikidata");
		this.citySetting.settingEl.toggle(this.mode === "watabou");
	}

	private getRawInput(): string {
		const pasted = this.textareaEl?.value ?? "";
		return pasted.trim() ? stripBom(pasted) : stripBom(this.loadedFileText);
	}

	private async handleFilePick(input: HTMLInputElement): Promise<void> {
		const file = input.files?.[0];
		if (!file) return;
		try {
			const text = stripBom(await file.text());
			this.loadedFileText = text;
			this.textareaEl.value = text.length <= INLINE_TEXT_LIMIT ? text : "";
			this.fileStatusEl.setText(`Loaded ${file.name} (${text.length.toLocaleString()} chars).`);
			this.runPreview();
		} catch (err) {
			const message = err instanceof Error ? err.message : String(err);
			this.previewData = null;
			this.previewError = `Could not read file: ${message}`;
			this.renderPreview();
		}
	}

	private runPreview(): void {
		const raw = this.getRawInput();
		if (this.mode === "azgaar") {
			const parsed = parseAzgaarJson(raw);
			if (!parsed.ok) {
				this.previewData = null;
				this.previewError = parsed.error;
			} else {
				this.previewData = { mode: "azgaar", result: parsed.data };
				this.previewError = null;
				this.applyDefaultFolder(`Imported/${parsed.data.mapName}`);
			}
		} else if (this.mode === "watabou") {
			const city = this.cityName.trim() || undefined;
			const parsed = parseWatabouGeoJson(raw, city);
			if (!parsed.ok) {
				this.previewData = null;
				this.previewError = parsed.error;
			} else {
				this.previewData = { mode: "watabou", result: parsed.data };
				this.previewError = null;
				this.applyDefaultFolder(`Imported/${parsed.data.cityName}`);
			}
		} else {
			const parsed = parseWikidataJson(raw);
			if (!parsed.ok) {
				this.previewData = null;
				this.previewError = parsed.error;
			} else {
				this.previewData = { mode: "wikidata", result: parsed.data };
				this.previewError = null;
				this.applyDefaultFolder("Imported/Wikidata");
			}
		}
		this.renderPreview();
	}

	private applyDefaultFolder(defaultFolder: string): void {
		if (!this.folderEdited || !this.targetFolder.trim()) {
			this.targetFolder = defaultFolder;
			if (this.folderInputEl) this.folderInputEl.value = defaultFolder;
		}
	}

	private renderPreview(): void {
		this.previewEl.empty();
		if (this.previewError) {
			el("div", { cls: "mod-warning", text: this.previewError }, this.previewEl);
			this.createBtn.disabled = true;
			return;
		}
		if (!this.previewData) {
			el("div", { text: "Choose a file or paste JSON, then select Preview." }, this.previewEl);
			this.createBtn.disabled = true;
			return;
		}

		if (this.previewData.mode === "azgaar") {
			const { mapName, width, height, notes, skipped } = this.previewData.result;
			const dims = width > 0 && height > 0 ? ` (${width} × ${height})` : "";
			el("div", { text: `Map: ${mapName}${dims}` }, this.previewEl);
			el("div", { text: `Total notes to create: ${notes.length}` }, this.previewEl);

			const counts: Record<ImportedNoteType, number> = { group: 0, place: 0, culture: 0, faith: 0 };
			for (const note of notes) counts[note.type]++;
			const breakdown = NOTE_TYPES.map((t) => `${t}: ${counts[t]}`).join(", ");
			el("div", { text: `Breakdown: ${breakdown}` }, this.previewEl);
			el("div", { text: `Skipped entries: ${skipped}` }, this.previewEl);
			this.createBtn.disabled = this.isCreating || notes.length === 0;
			return;
		}

		if (this.previewData.mode === "wikidata") {
			const { notes, skipped } = this.previewData.result;
			el("div", { text: `Total notes to create: ${notes.length}` }, this.previewEl);
			const counts: Record<WikidataNoteType, number> = { person: 0, place: 0, group: 0, event: 0 };
			for (const note of notes) {
				const noteType = String(note.type) as WikidataNoteType;
				if (Object.prototype.hasOwnProperty.call(counts, noteType)) counts[noteType]++;
			}
			const breakdown = WIKIDATA_NOTE_TYPES.map((t) => `${t}: ${counts[t]}`).join(", ");
			el("div", { text: `Breakdown: ${breakdown}` }, this.previewEl);
			el("div", { text: `Skipped entries: ${skipped}` }, this.previewEl);
			this.createBtn.disabled = this.isCreating || notes.length === 0;
			return;
		}

		const { cityName, notes, featureCounts, skipped } = this.previewData.result;
		el("div", { text: `City: ${cityName}` }, this.previewEl);
		el("div", { text: `Total notes to create: ${notes.length}` }, this.previewEl);
		const entries = Object.entries(featureCounts);
		const breakdown = entries.length ? entries.map(([kind, count]) => `${kind}: ${count}`).join(", ") : "none";
		el("div", { text: `Feature counts: ${breakdown}` }, this.previewEl);
		el("div", { text: `Skipped entries: ${skipped}` }, this.previewEl);
		this.createBtn.disabled = this.isCreating || notes.length === 0;
	}

	private async ensureFolder(folderPath: string, createdFolders: Set<string>): Promise<void> {
		const normalized = normalizePath(folderPath);
		if (!normalized || normalized === "/" || createdFolders.has(normalized)) return;
		const { vault } = this.app;
		const segments = normalized.split("/").filter(Boolean);
		let current = "";
		for (const segment of segments) {
			current = current ? `${current}/${segment}` : segment;
			if (createdFolders.has(current)) continue;
			if (!vault.getAbstractFileByPath(current)) {
				try {
					await vault.createFolder(current);
				} catch (err) {
					if (!isAlreadyExistsError(err) && !vault.getAbstractFileByPath(current)) {
						throw err;
					}
				}
			}
			createdFolders.add(current);
		}
	}

	private async createNotes(): Promise<void> {
		if (this.isCreating || !this.previewData) return;
		const notes = this.previewData.result.notes;
		if (!notes.length) return;

		this.isCreating = true;
		this.createBtn.disabled = true;
		this.previewBtn.disabled = true;

		const defaultBase =
			this.previewData.mode === "azgaar"
				? `Imported/${this.previewData.result.mapName}`
				: this.previewData.mode === "watabou"
					? `Imported/${this.previewData.result.cityName}`
					: "Imported/Wikidata";
		const rawBase = this.targetFolder.trim() || defaultBase;
		const normalizedBase = normalizePath(rawBase);
		const basePrefix = normalizedBase && normalizedBase !== "/" ? normalizedBase : "";

		const { vault } = this.app;
		const createdFolders = new Set<string>();
		const seenPaths = new Set<string>();
		let created = 0;
		let skipped = 0;

		try {
			for (const draft of notes) {
				const dirParts = [basePrefix, draft.folder].filter(Boolean);
				const dirPath = dirParts.length ? normalizePath(dirParts.join("/")) : "";
				const title = sanitizeFileName(draft.title) || "Untitled";
				const filePath = normalizePath(dirPath && dirPath !== "/" ? `${dirPath}/${title}.md` : `${title}.md`);
				const pathKey = filePath.toLowerCase();

				if (vault.getAbstractFileByPath(filePath) || seenPaths.has(pathKey)) {
					skipped++;
					continue;
				}

				if (dirPath && dirPath !== "/") {
					await this.ensureFolder(dirPath, createdFolders);
				}

				const markdown = serializeMarkdownNote(draft);
				try {
					await vault.create(filePath, markdown);
					seenPaths.add(pathKey);
					created++;
				} catch (err) {
					if (isAlreadyExistsError(err)) {
						seenPaths.add(pathKey);
						skipped++;
					} else {
						throw err;
					}
				}
			}

			new Notice(`Created ${created} notes, skipped ${skipped} existing`);
			this.close();
		} catch (err) {
			const message = err instanceof Error ? err.message : String(err);
			new Notice(`Map import failed: ${message}`);
		} finally {
			this.isCreating = false;
			this.previewBtn.disabled = false;
			this.renderPreview();
		}
	}
}
