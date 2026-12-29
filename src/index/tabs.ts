import { canonOf } from "./canon";

/**
 * Tabs inside a note: the same event told from several sides, or any writing that has more than one telling.
 *
 *     ```uv-tabs
 *     === Neutral
 *     What the records say.
 *     === The Dwarves | rumour
 *     How the Dwarves tell it.
 *     ```
 *
 * Each `=== Name` starts a tab; `| draft`, `| rumour`, `| questionable` or `| legend` after the name says how sure that
 * telling is (it is dimmed like any unsure note). The text under a tab is ordinary Markdown, links and all. Text before
 * the first `===` is the first tab, called Neutral.
 */
export interface Tab {
	title: string;
	canon?: string;
	by?: string;
	text: string;
}

const stripLink = (s: string) => s.replace(/^\s*!?\[\[|\]\]\s*$/g, "").split("|")[0].trim();

export function parseTabs(source: string): Tab[] {
	const tabs: Tab[] = [];
	let cur: Tab | undefined;
	const first: string[] = [];
	for (const line of source.split(/\r?\n/)) {
		const m = /^===\s*(.+?)\s*$/.exec(line);
		if (m) {
			const parts = m[1].split("|").map((s) => s.trim());
			const name = parts[0] ?? "";
			let canon: string | undefined;
			let by: string | undefined;
			for (const part of parts.slice(1)) {
				const byMatch = /^by\s*[:=]\s*(.+)$/i.exec(part);
				if (byMatch) {
					const val = stripLink(byMatch[1]);
					if (val) by = val;
					continue;
				}
				const lvl = canonOf(part)?.id;
				if (lvl) canon = lvl;
			}
			cur = {
				title: name.replace(/^seen by\s+/i, "") || "Tab",
				canon,
				...(by ? { by } : {}),
				text: "",
			};
			tabs.push(cur);
		} else if (cur) cur.text += (cur.text ? "\n" : "") + line;
		else first.push(line);
	}
	if (first.join("").trim()) tabs.unshift({ title: "Neutral", text: first.join("\n") });
	return tabs.map((t) => ({ ...t, text: t.text.replace(/^\s+|\s+$/g, "") }));
}
