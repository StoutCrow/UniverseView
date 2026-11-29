/** Pictures bundled as text (Armoria's charges): esbuild's text loader. */
declare module "*.svg" {
	const text: string;
	export default text;
}
