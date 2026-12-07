/** Cutting one outline into several: every line splits each piece it crosses. Pure: no Obsidian. */
import { ringArea, splitRing, type P2 } from "./geometry";

/** The pieces after one more cut line, biggest first; undefined when the line crosses none of them. */
export function cutPieces(pieces: P2[][], line: P2[]): P2[][] | undefined {
	let cut = false;
	const out = pieces.flatMap((ring) => {
		const two = splitRing(ring, line);
		if (two) cut = true;
		return two ?? [ring];
	});
	return cut ? out.sort((a, b) => ringArea(b) - ringArea(a)) : undefined;
}
