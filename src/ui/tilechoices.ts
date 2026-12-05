import { REGION_TIER_LABELS, sizeName } from "../index/realms";

/** Sizes as tile choices: the tag word as the tile, the sized thing in its tooltip ("Large duchy"). */
export function sizeChoices(words: string[], noun: string): [string, string, string][] {
	return words.map((v) => [v, v ? sizeName(v) : "No size", v ? `${sizeName(v)} ${noun}` : "No size"]);
}

/** Region levels as tile choices: "Not set", then 1 to 6, largest first. */
export function regionLevelChoices(): [string, string, string][] {
	const out: [string, string, string][] = [["", "Not set", "Not set"]];
	for (let i = 1; i <= 6; i++) out.push([String(i), `${i}. ${REGION_TIER_LABELS[i]}`, `${i}. ${REGION_TIER_LABELS[i]}`]);
	return out;
}