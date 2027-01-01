import { FuzzySuggestModal, Notice, TFile, normalizePath } from "obsidian";
import type UniverseViewPlugin from "../main";
import { buildPlayerExport, type PlayerExportNote } from "../index/playerexport";
import { knownForViewpoint, type Viewpoint } from "../index/viewpoint";
import { groupKind } from "../render/houses";

/** Players first, then every group and person who could be handed a copy. */
class ViewerPicker extends FuzzySuggestModal<Viewpoint> {
	constructor(private plugin: UniverseViewPlugin, private world: string, private pick: (vp: Viewpoint) => void) {
		super(plugin.app);
		this.setPlaceholder("Who is this copy for?");
	}

	getItems(): Viewpoint[] {
		const idx = this.plugin.index;
		const mine = [...idx.all("culture"), ...idx.all("person")].filter((e) => !this.world || e.path.startsWith(this.world + "/"));
		return [{ kind: "players", name: "Players" }, ...mine.map((e): Viewpoint => {
			const kind = e.type === "person" ? "person" : groupKind(this.plugin, e);
			return { kind: kind === "person" || kind === "faith" || kind === "realm" ? kind : "culture", key: e.key, name: e.name };
		})];
	}

	getItemText(vp: Viewpoint) {
		return vp.name ?? vp.kind;
	}

	onChooseItem(vp: Viewpoint) {
		this.pick(vp);
	}
}

async function write(plugin: UniverseViewPlugin, world: string, vp: Viewpoint) {
	const { vault, metadataCache } = plugin.app;
	const idx = plugin.index;
	const notes: (PlayerExportNote & { importance: number })[] = [];
	for (const e of idx.all()) {
		if (world && !e.path.startsWith(world + "/")) continue;
		notes.push({ key: e.key, name: e.name, type: e.type, importance: e.importance, props: e.props, body: await vault.cachedRead(e.file) });
	}
	const out = buildPlayerExport(notes, knownForViewpoint(idx, vp), {
		viewpoint: vp,
		resolve: (link) => {
			const file = metadataCache.getFirstLinkpathDest(link, "");
			return (file && idx.get(file.path)?.key) ?? idx.findByName(link)?.key;
		},
	});
	if (!out.exported.length) return void new Notice(`Nothing here is known to ${vp.name}.`);
	const title = `${world || vault.getName()} for ${vp.name}`;
	const text = `# ${title}\n\n` + out.exported.map((x) => `## ${x.name}\n\n${x.body}`).join("\n\n") + "\n";
	if (!vault.getAbstractFileByPath("UniverseView exports")) await vault.createFolder("UniverseView exports");
	const path = normalizePath(`UniverseView exports/${title.replace(/[\\/:*?"<>|#^[\]]/g, "-")}.md`);
	const existing = vault.getAbstractFileByPath(path);
	if (existing instanceof TFile) await vault.modify(existing, text);
	else await vault.create(path, text);
	new Notice(`Saved ${path}: ${out.exported.length} notes, ${out.skipped.length} left out. Read it through before you send it.`, 10000);
}

export function exportPlayerCopy(plugin: UniverseViewPlugin, world: string) {
	new ViewerPicker(plugin, world, (vp) => {
		write(plugin, world, vp).catch((err: Error) => new Notice(`Couldn't write the copy: ${err.message}`));
	}).open();
}
