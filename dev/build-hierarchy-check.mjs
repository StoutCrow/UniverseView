// Builds and runs dev/hierarchy-check.ts (the "where things sit" migration check): node dev/build-hierarchy-check.mjs <output file> [vault…]
import esbuild from "esbuild";
import { execFileSync } from "child_process";
import { armoriaPack } from "./armoria-pack.mjs";

await esbuild.build({
	entryPoints: ["dev/hierarchy-check.ts"],
	bundle: true,
	plugins: [armoriaPack],
	platform: "node",
	format: "cjs",
	target: "node18",
	outfile: "dev/out/hierarchy-check.js",
	alias: { obsidian: "./dev/obsidian-mock.ts" },
	logLevel: "warning",
	// The Obsidian stand-in dresses up DOM classes as it loads; node has none, so give it empty ones.
	banner: { js: "for (const k of [\"Node\", \"Element\", \"HTMLElement\", \"SVGElement\", \"DocumentFragment\", \"Text\", \"Event\", \"EventTarget\"]) globalThis[k] ??= class {}; globalThis.window ??= globalThis; globalThis.document ??= { createElement: () => ({}), body: {}, documentElement: {} }; globalThis.navigator ??= { userAgent: \"node\" };" },
});
execFileSync(process.execPath, ["dev/out/hierarchy-check.js", ...process.argv.slice(2)], { stdio: "inherit" });