import esbuild from "esbuild";
import { armoriaPack } from "./dev/armoria-pack.mjs";
import process from "process";
import fs from "fs";
import { builtinModules } from "node:module";
import { execSync } from "node:child_process";

const prod = process.argv[2] === "production";

// Obsidian only loads styles.css, so Leaflet's stylesheet is concatenated in front of ours.
// The button, tab, edge and font styles are written once against <body> (with :not(.uv-pv *) marking "not inside a preview");
// the settings' preview cards get the same rules against .uv-pv, so they are always drawn by the real styles.
function buildInfo() {
	const git = (cmd) => execSync(`git ${cmd}`, { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
	// Only local installs (dev/install.ps1) carry a build number. A release build must not depend on git, so the same source gives the same main.js anywhere.
	if (!process.env.UV_BUILD_NUMBER) return { build: 0, dirty: false, at: "" };
	try {
		return { build: Number(git("rev-list --count HEAD")), dirty: git("status --porcelain").length > 0, at: git("log -1 --format=%cI") };
	} catch {
		return { build: 0, dirty: false, at: "1970-01-01T00:00:00Z" };
	}
}

function looks() {
	const src = fs.readFileSync("src/styles-looks.css", "utf8").replace(/^\uFEFF/, "");
	const forBody = src;
	// Previews also outrank the tactile rules (which beat the looks on the page), so a sample never takes on the page's tactile surface.
	const forPreview = src.replace(/:not\(\.uv-pv \*\)/g, "").replace(/:not\(#uv-strong\)/g, ":not(#uv-strong):not(#uv-strong):not(#uv-strong)").replace(/^body/gm, ".uv-pv");
	// The button and edge variables are also set on every UniverseView surface, so a theme's own colours (var(--text-normal) and the like) resolve there, not on <body>.
	const onScope = (src.match(/^body\.uv-(?:btn|edge)-\w+ \{[\s\S]*?\}[ \t]*$/gm) ?? []).map((b) => b.replace(/^(body\.uv-(?:btn|edge)-\w+) \{/, "$1 .universeview-scope {")).join("\n");
	return `\n\n${forBody}\n\n${onScope}\n\n${forPreview}`;
}
/**
 * Leaflet's own stylesheet, kept to UniverseView's maps: each rule's first part must be the map box (class
 * uv-leaflet) or inside it, so another plugin's maps, with their own Leaflet, are left alone. `:where()` adds no
 * weight, so the rules win and lose exactly as before.
 */
export function scopeLeaflet(css) {
	const scope = ":where(.uv-leaflet, .uv-leaflet *)";
	return css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[{}])([^{}@]+)\{/g, (m, before, selectors) => {
		const scoped = selectors.split(",").map((sel) => {
			const lead = sel.match(/^\s*/)[0];
			const rest = sel.slice(lead.length);
			// The first simple part ends at a space or combinator; the scope goes before any pseudo-class in it.
			const first = rest.match(/^[^\s>+~]+/);
			if (!first) return sel;
			const head = first[0];
			const colon = head.indexOf(":");
			const withScope = colon < 0 ? head + scope : head.slice(0, colon) + scope + head.slice(colon);
			return lead + withScope + rest.slice(head.length);
		});
		return `${before}${scoped.join(",")}{`;
	});
}

function buildStyles() {
	const leaflet = scopeLeaflet(fs.readFileSync("node_modules/leaflet/dist/leaflet.css", "utf8"));
	// Base styles, then the modern layer (motion, boards, hover cards, map tools) and the themes.
	const own = ["src/styles.css", "src/styles-ui.css", "src/styles-views.css", "src/styles-board.css","src/styles-tools.css", "src/styles-calendar.css", "src/styles-calendar-extra.css", "src/styles-panels.css", "src/styles-map.css", "src/styles-mapmaking.css", "src/styles-maptools.css", "src/styles-forge.css", "src/styles-realms.css", "src/styles-explorer.css", "src/styles-notes.css", "src/styles-settings.css", "src/styles-hub.css", "src/styles-tactile.css", "src/themes.css", "src/themes-paper.css", "src/themes-more.css", "src/themes-modern.css", "src/themes-frames.css", "src/styles-ink.css"].map((f) => fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "")).join("\n\n") + looks();
	// Style Settings requires its @settings block to be the first comment it finds, so it stays on top.
	const marker = "/* @settings";
	const start = own.indexOf(marker);
	const end = own.indexOf("*/", start) + 2;
	const settings = start >= 0 ? own.slice(start, end) : "";
	const rest = start >= 0 ? own.slice(0, start) + own.slice(end) : own;
	const body = `/* ---- Leaflet ---- */\n${leaflet}\n\n/* ---- UniverseView ---- */\n${rest}`;
	// A release's stylesheet is minified too (Obsidian parses all of it at start-up); the @settings comment stays first, untouched.
	const css = prod ? esbuild.transformSync(body, { loader: "css", minify: true }).code : body;
	fs.writeFileSync("styles.css", `${settings}\n\n${css}`);
}

const stylesPlugin = {
	name: "styles",
	setup(build) {
		build.onEnd(() => buildStyles());
	},
};

const context = await esbuild.context({
	entryPoints: ["src/main.ts"],
	bundle: true,
	external: [
		"obsidian",
		"electron",
		"@codemirror/autocomplete",
		"@codemirror/collab",
		"@codemirror/commands",
		"@codemirror/language",
		"@codemirror/lint",
		"@codemirror/search",
		"@codemirror/state",
		"@codemirror/view",
		"@lezer/common",
		"@lezer/highlight",
		"@lezer/lr",
		...builtinModules,
	],
	format: "cjs",
	// Obsidian on iPhone and iPad runs in Safari's engine: build for it too, so syntax and regular
	// expressions it can't read are rewritten, or reported here instead of failing on the phone.
	target: ["es2020", "safari15", "ios15"],
	logLevel: "info",
	sourcemap: prod ? false : "inline",
	// A release is minified: about half the size, so Obsidian reads and starts it faster (phones most of all). The
	// readable source is on GitHub, and `npm run dev` builds an unminified copy with a source map.
	minify: prod,
	treeShaking: true,
	outfile: "main.js",
	// The version this code is, fixed when it's built: Obsidian may refresh the plugin's manifest from
	// disk while the old code keeps running, so the update check can't go by the manifest alone.
	// The changelog goes into the code too, for the What's new panel: the history travels with the plugin.
	define: {
		// The build number is the commit count, so it goes up on its own; "dirty" marks a build made from uncommitted changes.
		UV_BUILD_INFO: JSON.stringify(buildInfo()),
		// Map timing spans (src/timing.ts): off here, so a build carries none of that code.
		UV_TIMING: "false",
		UV_BUILD_VERSION: JSON.stringify(JSON.parse(fs.readFileSync("manifest.json", "utf8")).version),
		UV_CHANGELOG: JSON.stringify(fs.readFileSync("CHANGELOG.md", "utf8")),
	},
	plugins: [stylesPlugin, armoriaPack],
});

if (prod) {
	await context.rebuild();
	process.exit(0);
} else {
	await context.watch();
}
