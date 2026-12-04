/** One setting row, as the search sees it. */
export interface SettingRecord {
	name: string;
	desc: string;
	/** The section the row sits under. */
	heading: string;
}

/** Whether a row answers a query: every word must appear in its name, description or section, in any order, ignoring case. */
export function matchesSetting(r: SettingRecord, query: string): boolean {
	const words = query.toLowerCase().split(/\s+/).filter(Boolean);
	if (!words.length) return false;
	const all = `${r.name} ${r.desc} ${r.heading}`.toLowerCase();
	return words.every((w) => all.includes(w));
}
