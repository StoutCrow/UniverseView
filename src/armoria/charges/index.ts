/**
 * Armoria's charge pictures, each under the licence written in its own file (this folder). The build packs each
 * one (dev/armoria-pack.mjs); a picture is inflated back, byte for byte, the first time a shield uses it.
 */
import { PACK } from "armoria-pack";
import { inflateRaw } from "../inflate";

/** Every charge with a picture, known without unpacking anything. */
export const CHARGE_NAMES: ReadonlySet<string> = new Set(Object.keys(PACK));

const unpacked = new Map<string, string>();
const decoder = new TextDecoder();

/** A charge picture's text (unpacked once), or undefined for a name without one. */
export function chargeText(name: string): string | undefined {
	if (!CHARGE_NAMES.has(name)) return undefined;
	let text = unpacked.get(name);
	if (text === undefined) {
		const [b64, size] = PACK[name];
		const bin = atob(b64);
		const bytes = new Uint8Array(bin.length);
		for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
		text = decoder.decode(inflateRaw(bytes, size));
		unpacked.set(name, text);
	}
	return text;
}
