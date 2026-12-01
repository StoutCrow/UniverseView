/**
 * Which build this is: the version, and a build number that goes up with every commit (written in by esbuild.config.mjs),
 * with a "+" when it was built from changes not yet committed. The test harness has none of it and shows "dev".
 */
declare const UV_BUILD_INFO: { build: number; dirty: boolean; at: string } | undefined;

export interface BuildLabel {
	/** "v5.1.0" for a release, "v5.1.0 dev · build 143" for a build made here */
	short: string;
	/** "5.1.0 development build (not released yet) · build 143, built 30 Nov 2026, 14:03" */
	long: string;
}

export function buildLabel(version: string): BuildLabel {
	const info = typeof UV_BUILD_INFO === "object" ? UV_BUILD_INFO : undefined;
	if (!info) return { short: `v${version} · dev`, long: `${version} · dev build` };
	// A release build carries no build number (it must not depend on git): show just the version.
	if (!info.build) return { short: `v${version}`, long: version };
	// A build number means it was built here (dev/install.ps1), not downloaded from a release: say it isn't the released version.
	const n = `build ${info.build}${info.dirty ? "+" : ""}`;
	const when = new Date(info.at);
	const at = Number.isNaN(when.getTime()) ? "" : `, built ${when.toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}`;
	return { short: `v${version} dev · ${n}`, long: `${version} development build (not released yet) · ${n}${at}` };
}