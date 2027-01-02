/** Whether a stretch of frame times says the app is struggling. Pure, so it is testable. */
export function isStruggling(gaps: number[]): boolean {
	// A gap of seconds is a sleeping or hidden window, not a slow one.
	const seen = gaps.filter((g) => g < 1000);
	const total = seen.reduce((a, b) => a + b, 0);
	if (total < 1000) return false;
	// More than a third of the time spent in frames slower than 20 a second.
	return seen.filter((g) => g > 50).reduce((a, b) => a + b, 0) / total > 0.35;
}
