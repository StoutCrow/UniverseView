import type UniverseViewPlugin from "../main";
import { formatDate, parseDate } from "../dates/parser";
import { PropReader } from "../index/reader";
import { timeChecks } from "../index/timechecks";
import { hierarchyIssues, validate, type Issue } from "../index/validate";
import { buildFieldAliases } from "../settings";

/** Every data check: notes, the realm hierarchy and time. Check data and the Continuity report share it. */
export function allChecks(plugin: UniverseViewPlugin): Issue[] {
	const aliases = buildFieldAliases(plugin.settings.fieldAliases);
	return [...validate(plugin.index), ...hierarchyIssues(plugin.index, plugin.realms()), ...timeChecks(plugin.index, {
		fmt: (c) => formatDate(c, plugin.calendars.get(c.calendar)),
		parse: (v, calendar) => parseDate(v, plugin.calendars.get(calendar)) ?? undefined,
		dateValues: (e) => new PropReader(e.props, aliases).getAll("date").map((x) => x.value),
	})];
}
