import { Notice, TFile, normalizePath } from "obsidian";
import type UniverseViewPlugin from "../main";
import type { Entity } from "../types";
import type { Coa } from "../armoria/types";
import { renderCoa } from "../armoria/render";
import { emblemFileName, withCredits } from "../armoria/forge";

export type ExportFormat = "svg" | "png";

/** Where exported pictures go, and how big a PNG is (Settings › Coats of arms and flags). */
export const exportFolder = (p: UniverseViewPlugin) => normalizePath(p.settings.armsExportFolder?.trim() || "UniverseView/Emblems");
export const exportSize = (p: UniverseViewPlugin) => p.settings.armsExportSize ?? 1024;

/** The charges a design uses (each picture once), for its credits. */
export function chargesOf(coa: Coa): string[] {
	return [...new Set((coa.charges ?? []).map((c) => c.charge).filter((n) => !n.startsWith("inescutcheon")))];
}

/** A design as a picture file's bytes: SVG text (with its charges' credits inside), or a PNG drawn from it. */
async function pictureOf(coa: Coa, format: ExportFormat, size: number, credit: (charge: string) => string): Promise<string | ArrayBuffer> {
	const text = withCredits(renderCoa(coa, { size, gradient: true }), chargesOf(coa).map(credit));
	if (format === "svg") return text;
	const img = new Image();
	img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(text);
	await img.decode();
	const canvas = createEl("canvas");
	canvas.width = canvas.height = size;
	const ctx = canvas.getContext("2d");
	if (!ctx) throw new Error("No canvas to draw the picture on");
	ctx.drawImage(img, 0, 0, size, size);
	const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
	if (!blob) throw new Error("The picture couldn't be made");
	return blob.arrayBuffer();
}

/** Writes a file into the export folder, replacing one of the same name. */
async function writeFile(p: UniverseViewPlugin, name: string, data: string | ArrayBuffer): Promise<TFile> {
	const { vault } = p.app;
	const folder = exportFolder(p);
	if (!vault.getAbstractFileByPath(folder)) await vault.createFolder(folder);
	const path = normalizePath(`${folder}/${name}`);
	const old = vault.getAbstractFileByPath(path);
	if (old instanceof TFile) {
		if (typeof data === "string") await vault.modify(old, data);
		else await vault.modifyBinary(old, data);
		return old;
	}
	return typeof data === "string" ? vault.create(path, data) : vault.createBinary(path, data);
}

/** One design exported; says where it went. */
export async function exportEmblem(p: UniverseViewPlugin, name: string, coa: Coa, kind: "arms" | "flag", format: ExportFormat, credit: (charge: string) => string): Promise<TFile | undefined> {
	try {
		const file = await writeFile(p, emblemFileName(name, kind, format), await pictureOf(coa, format, exportSize(p), credit));
		new Notice(`Saved ${file.path}.`);
		return file;
	} catch (err) {
		console.error("UniverseView: export", err);
		new Notice(`Couldn't save the picture of ${name}'s ${kind === "flag" ? "flag" : "arms"}.`);
		return undefined;
	}
}

/**
 * Every design on a gallery page exported at once, with a Credits note beside them listing who drew
 * each charge and under which licence (some are for non-commercial use only).
 */
export async function exportAll(p: UniverseViewPlugin, rows: { e: Entity; coa: Coa }[], kind: "arms" | "flag", format: ExportFormat, credit: (charge: string) => string) {
	const wait = new Notice(`Saving ${rows.length} pictures…`, 0);
	let n = 0;
	const used = new Set<string>();
	for (const { e, coa } of rows) {
		try {
			await writeFile(p, emblemFileName(e.name, kind, format), await pictureOf(coa, format, exportSize(p), credit));
			for (const c of chargesOf(coa)) used.add(c);
			n++;
		} catch (err) {
			console.error("UniverseView: export", e.name, err);
		}
	}
	if (used.size) {
		const lines = [...used].sort().map((c) => `- ${credit(c)}`);
		await writeFile(p, "Credits.md", `# Credits\n\nDrawn with [Armoria](https://github.com/Azgaar/Armoria) by Azgaar (MIT). The charges keep their own licences; those marked CC BY-NC-SA are for non-commercial use only.\n\n${lines.join("\n")}\n`);
	}
	wait.hide();
	new Notice(`Saved ${n} of ${rows.length} pictures in ${exportFolder(p)}${used.size ? ", with a Credits note" : ""}.`);
}
