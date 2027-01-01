import { Notice, TFile } from "obsidian";
import type UniverseViewPlugin from "../main";
import type { Entity } from "../types";
import { canonOf } from "../index/canon";
import { isSecretNote, sharedWith } from "../index/viewpoint";
import { breakSeal } from "../render/anim";

const PLAYERS = { kind: "players" as const, name: "Players" };

/** "reveal" for a secret or draft players don't have, "hide" for one they were given, else nothing to do. */
export function revealState(e: Pick<Entity, "props">): "reveal" | "hide" | undefined {
	if (!isSecretNote(e) && canonOf(e.props?.canon)?.id !== "draft") return undefined;
	return sharedWith(e, PLAYERS) ? "hide" : "reveal";
}

export async function setRevealed(plugin: UniverseViewPlugin, e: Entity, on: boolean) {
	const file = plugin.app.vault.getAbstractFileByPath(e.path);
	if (!(file instanceof TFile)) return;
	await plugin.editFrontmatter(file, (fm) => {
		const had = ([] as unknown[]).concat(fm["known-by"] ?? []).filter((v) => !/^(players?|party|public)$/i.test(String(v).trim()));
		const next = on ? [...had, "players"] : had;
		if (next.length) fm["known-by"] = next;
		else delete fm["known-by"];
	}, `${e.name}: ${on ? "revealed to" : "hidden from"} players`);
	if (on) breakSeal(plugin);
	new Notice(on ? `${e.name} is revealed to players.` : `${e.name} is hidden from players again.`);
}
