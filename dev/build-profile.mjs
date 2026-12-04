// One unminified build of the plugin (real function names), for profiling it in Obsidian: node dev/build-profile.mjs <out.js>
import esbuild from "esbuild";
import fs from "fs";
import { armoriaPack } from "./armoria-pack.mjs";

await esbuild.build({
	entryPoints: ["src/main.ts"],
	bundle: true,
	plugins: [armoriaPack],
	external: ["obsidian", "electron", "@codemirror/*", "@lezer/*"],
	format: "cjs",
	target: ["es2020", "safari15", "ios15"],
	minify: false,
	keepNames: true,
	outfile: process.argv[2] ?? "dev/out/main-profile.js",
	define: { UV_TIMING: "true", UV_BUILD_INFO: JSON.stringify({ build: 0, dirty: true, at: "" }), UV_BUILD_VERSION: JSON.stringify("profile"), UV_CHANGELOG: JSON.stringify(fs.readFileSync("CHANGELOG.md", "utf8")) },
	logLevel: "warning",
});
