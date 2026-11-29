// An esbuild plugin for the module "armoria-pack": Armoria's charge pictures (src/armoria/charges/*.svg), slimmed
// (slimSvg), then each deflated and base64-encoded (3.2 MB becomes about 0.9 MB). src/armoria/charges/index.ts inflates a picture
// the first time a shield needs it. Every build that bundles the plugin uses this.
import fs from "fs";
import path from "path";
import zlib from "zlib";
import { fileURLToPath } from "url";
import { slimSvg } from "./slimsvg.mjs";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "armoria", "charges");

export const armoriaPack = {
	name: "armoria-pack",
	setup(build) {
		build.onResolve({ filter: /^armoria-pack$/ }, () => ({ path: "armoria-pack", namespace: "armoria-pack" }));
		build.onLoad({ filter: /.*/, namespace: "armoria-pack" }, () => {
			const names = fs.readdirSync(dir).filter((f) => f.endsWith(".svg")).map((f) => f.slice(0, -4)).sort();
			// Each picture on its own, so a shield unpacks only the charges it uses: [deflated, base64; unpacked size].
			const pack = Object.fromEntries(names.map((n) => {
				const bytes = Buffer.from(slimSvg(fs.readFileSync(path.join(dir, `${n}.svg`), "utf8")));
				return [n, [zlib.deflateRawSync(bytes, { level: 9 }).toString("base64"), bytes.length]];
			}));
			return {
				contents: `export const PACK = ${JSON.stringify(pack)};\n`,
				loader: "js",
				watchFiles: names.map((n) => path.join(dir, `${n}.svg`)),
			};
		});
	},
};
