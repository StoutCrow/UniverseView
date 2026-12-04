/**
 * Map timing, for measuring slow paths. Switched on only by a build that defines UV_TIMING as true (the browser harness and
 * dev/build-profile.mjs); esbuild.config.mjs defines it false, so a release or install build drops every call site and the
 * collector. Call sites test `TIMED` first (`if (TIMED) span("x", f); else f();`) so the closure folds away too.
 */
declare const UV_TIMING: boolean | undefined;

export interface TimingStat {
	count: number;
	total: number;
	max: number;
	last: number;
}

/** True only in a timing build. Call sites test it (`TIMED ? span("x", f) : f()`) so a release drops the name and closure as well. */
export const TIMED: boolean = typeof UV_TIMING !== "undefined" && UV_TIMING === true;

const stats = new Map<string, TimingStat>();

function stat(name: string): TimingStat {
	let s = stats.get(name);
	if (!s) stats.set(name, (s = { count: 0, total: 0, max: 0, last: 0 }));
	return s;
}

function add(name: string, ms: number) {
	const s = stat(name);
	s.count++;
	s.total += ms;
	s.last = ms;
	if (ms > s.max) s.max = ms;
}

/** Counts an event (no duration). */
export function mark(name: string) {
	if (typeof UV_TIMING !== "undefined" && UV_TIMING) stat(name).count++;
}

/** Runs fn and records how long it took under `name`. */
export function span<T>(name: string, fn: () => T): T {
	if (typeof UV_TIMING === "undefined" || !UV_TIMING) return fn();
	const t = performance.now();
	try {
		return fn();
	} finally {
		add(name, performance.now() - t);
	}
}

/** The same for an async function: the time until it settles. */
export async function spanAsync<T>(name: string, fn: () => Promise<T>): Promise<T> {
	if (typeof UV_TIMING === "undefined" || !UV_TIMING) return fn();
	const t = performance.now();
	try {
		return await fn();
	} finally {
		add(name, performance.now() - t);
	}
}

/** Everything recorded since the last reset, by name. */
export function timingReport(): Record<string, TimingStat> {
	return Object.fromEntries([...stats].map(([k, v]) => [k, { ...v }]));
}

export function timingReset() {
	stats.clear();
}
