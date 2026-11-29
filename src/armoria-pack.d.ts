/** Armoria's charge pictures, packed at build time by dev/armoria-pack.mjs. */
declare module "armoria-pack" {
	/** Each picture by name: its text deflated and base64-encoded, and its length unpacked, in bytes. */
	export const PACK: Record<string, [string, number]>;
}
