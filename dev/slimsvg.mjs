// Shared by the charge pack (dev/armoria-pack.mjs) and the tests: how a charge picture is slimmed for the pack.

/**
 * A picture slimmed for the pack: coordinates in its shapes (`d` and `points`) to one decimal and the space
 * between tags dropped. Charges are drawn in a 200-unit box, so 0.1 unit is under a quarter of a pixel on
 * the largest shield shown; the pack shrinks by half. The pictures on disk (and their credits) are untouched.
 */
export function slimSvg(text) {
	return text
		.replace(/\s(d|points)="([^"]*)"/g, (_, attr, v) => ` ${attr}="${v.replace(/(-?\d*\.\d)\d+/g, "$1")}"`)
		.replace(/>\s+</g, "><");
}
