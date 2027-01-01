/**
 * Takes out of a note's Markdown everything a viewer shouldn't be handed: frontmatter, comments, secret blocks,
 * other sides' tabs, live views, embeds, and the names behind links to notes they don't get. Pure.
 */
import { nameList, parseFields } from "./blocks";
import { parseTabs } from "./tabs";

export interface ScrubOptions {
	/** The viewer's group name; undefined for an omniscient copy, which keeps secret blocks and every tab. */
	viewer?: string;
	/** Whether a link target is a note the viewer doesn't get. */
	hidden: (link: string) => boolean;
}

const norm = (s: string) => s.replace(/\[\[|\]\]/g, "").replace(/^the\s+/i, "").trim().toLowerCase();

function block(lang: string, body: string, viewer: string | undefined): string {
	if (/^(universeview|chronicle)-/.test(lang) || lang === "dataview" || lang === "dataviewjs") return "";
	if (lang === "uv-know") {
		const { fields, body: text } = parseFields(body);
		if (viewer === undefined) return text;
		return nameList(fields.for).map(norm).includes(norm(viewer)) ? text : "";
	}
	if (lang === "uv-tabs") {
		return parseTabs(body)
			.filter((t) => viewer === undefined || (t.canon !== "draft" && (norm(t.title) === "neutral" || norm(t.title) === norm(viewer) || norm(t.by ?? "") === norm(viewer))))
			.map((t) => `**${t.title}**\n\n${t.text}`)
			.join("\n\n");
	}
	if (/^uv-/.test(lang)) return parseFields(body).body;
	return "```" + lang + "\n" + body + "\n```";
}

/** Frontmatter and comments. Done before a note is split into tellings, so a comment across a heading can't leak. */
export function stripPrivate(markdown: string): string {
	return markdown
		.replace(/\r\n/g, "\n")
		.replace(/^---\n[\s\S]*?\n---\n?/, "")
		// An unclosed comment hides the rest of the note.
		.replace(/%%[\s\S]*?(%%|$)/g, "")
		.replace(/<!--[\s\S]*?(-->|$)/g, "");
}

export function scrubForViewer(markdown: string, opts: ScrubOptions): string {
	const text = stripPrivate(markdown).replace(/^([ \t]*)(`{3,}|~{3,})[ \t]*([\w-]*)[^\n]*\n([\s\S]*?)(?:\n[ \t]*\2[ \t]*(?=\n|$)|$(?![\s\S]))/gm, (_m, _indent, _fence, lang: string, body: string) => {
		const out = block(lang.toLowerCase(), body, opts.viewer);
		return out.includes("```") || !out ? out : scrubForViewer(out, opts);
	});
	const name = (target: string, alias: string | undefined) => {
		// A table writes the alias bar as \| and leaves the backslash on the target.
		const page = target.replace(/\\$/, "").split("#")[0];
		// Hidden first: an alias names the note as surely as its title does.
		if (opts.hidden(page)) return "(unknown)";
		return alias ?? page.split("/").pop()!;
	};
	return text
		.replace(/!\[\[[^\]]*\]\]/g, "")
		.replace(/!\[[^\]]*\]\([^)]*\)/g, "")
		.replace(/\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g, (_m, target: string, alias?: string) => name(target, alias))
		.replace(/\[([^\]]*)\]\((?!https?:|mailto:)<?([^)>]*)>?\)/gi, (_m, label: string, url: string) => {
			let page = url.split("#")[0];
			try {
				page = decodeURIComponent(page);
			} catch {
				// A stray % in a file name: use it as written.
			}
			return opts.hidden(page.replace(/\.md$/i, "")) ? "(unknown)" : label;
		})
		.replace(/\n{3,}/g, "\n\n")
		.trim();
}
