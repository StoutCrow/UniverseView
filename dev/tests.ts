import { GregorianCalendar } from "../src/dates/calendars";
import { describeCounts } from "../src/render/counts";
import { eclipseDetail, eclipseName, eclipseOn, moonsTogether, nextEclipse, stepBy } from "../src/dates/calendars";
import { moonOccurrences, occurrences, parseLasts, parseRepeat, repeatText } from "../src/index/repeat";
import { ageSpans, agesAt, agesOf, isAgeKind, isBandKind } from "../src/index/ages";
import { paintBelief, sharesAt } from "../src/index/belief";
import { PAGES, SETTINGS_GROUPS, sectionsOf, settingsTarget, worldsWithOwn } from "../src/ui/settingspages";
import { periodAt } from "../src/index/eratheme";
import { familyTrees } from "../src/index/sitetree";
import { frameNote } from "../src/index/timelapse";
import { moveRing, smoothRing } from "../src/index/areatools";
import { keyFor, keyProblem, MAP_KEYS, SHAPE_TOOLS, shapeKey, shapeKeyProblem, toolTip } from "../src/index/mapkeys";
import { cutPieces } from "../src/index/cut";
import { nextChange } from "../src/index/timesteps";
import { gridCell, repeatsTree, WRAP_AFTER, wrapColumns, wrapSplit } from "../src/render/orgfold";
import { applyPen, liveArea, areaAt, areaState, areaSpanWords, changedBorders, endedNotReplaced, penStep, settleHandovers } from "../src/index/outlines";
import { nationChanges, describeChange } from "../src/index/landgains";
import { valueLink } from "../src/index/renames";
import { descentKind, descentOf, houseTies, continues as housesContinue } from "../src/index/lineage";
import { addReigns, fixReign, parseReignList } from "../src/index/reigns";
import { nextHeir } from "../src/index/succession";
import { peaceDefault, peacePlan, warTicks } from "../src/index/peace";
import { belongsBars, setOccupiedEnd } from "../src/index/lanes";
import { changeEventFor } from "../src/index/borderchange";
import { plainName } from "../src/plugin/commandname";
import { addReign, moveEnd, readReigns, reignProblems, removeReign, writeReigns } from "../src/index/reigns";
import { endOccupied, mergeOccupied } from "../src/index/borderchange";
import { bucketLands, landsInLasso, landsUnderBrush, planPaint } from "../src/index/paintplan";
import { PALETTES, contrast, forTheme, iconContrast, parseColour, readStyle as readColourStyle, readableOn, resolvePlaceColours } from "../src/index/placecolour";
import { connectionHeading, connectionKind, groupConnections } from "../src/index/connections";
import { outline, splitChildren, treeMove } from "../src/index/realmoutline";
import { aliveRuns, livesIn, readYears } from "../src/index/lifestats";
import { cardPhase, orderCards } from "../src/ui/cardorder";
import { byBirth, wholeYears, yearSpan } from "../src/ui/cardtext";
import { emblemOrder } from "../src/index/emblems";
import { dateReading } from "../src/ui/fieldwidget";
import type { RealmTree } from "../src/index/realms";
import { WORLD_PRESETS, afterAnswer, planWorld, settingCalendar, startWorldAnswers, starterNotes, worldProblem, worldSteps, type WorldEnv } from "../src/index/worldwizard";
import { societySpec } from "../src/index/societies";
// @ts-expect-error plain JavaScript helper, no types
import { sweep } from "./word-sweep.mjs";
import { timeChecks, couldHaveMet } from "../src/index/timechecks";
import { saveMoment, forgetMoment, momentOn } from "../src/index/moments";
import { readFileSync, readdirSync } from "node:fs";
import { StoryClock } from "../src/index/clock";
import { busSteps, coupleLevels, labelPlan, openingView, shortName as familyName } from "../src/render/familylayout";
import { aliveAt, ageAt, atText, spanAt } from "../src/dates/at";
import type { ChronDate } from "../src/types";
import { changesOf, changeSentence, successorTies } from "../src/index/changes";
import { matchesSetting } from "../src/ui/settingsearch";
import { regionLevelChoices, sizeChoices } from "../src/ui/tilechoices";
import { splitBases, styleFromId, styleId } from "../src/language/styletiles";
import { regionLevelChoices, sizeChoices } from "../src/ui/tilechoices";
import { splitBases, styleFromId, styleId } from "../src/language/styletiles";
import { applyThemeLook, currentThemeId, savedLooks, TAB_STYLES } from "../src/appearance";
import type { UniverseViewSettings } from "../src/settings";
import { NAME_FORMS, NAME_GROUPS, addForm, applyForms, houseSurname, matchForm, parseCustomForm, personFull, splitPerson, takesThe, titleSplit, withSurname } from "../src/index/nameforms";
import { NEW_LAND_COLOURS, nextLandColour, paletteOpening } from "../src/render/landpalette";
import { CREATOR_FIELDS, CREATOR_SECTIONS, creatorFieldsFor, creatorTieKinds, essentialFields, fitsMember, fullWindowPrefill, memberKeyOf, splitBatch } from "../src/import/quickadd";
import { addCustomFieldLine, clearCustomFields, customFieldRows, customFieldText, fieldsFor, loadCustomFields, parseCustomFields, propName, readValue, registerFields, suggestFields, windowKey, writeValue, writtenProp } from "../src/import/fieldschema";
import { buildFieldAliases } from "../src/settings";
import { noteKeyOf } from "../src/import/fieldschema";
import { PropReader } from "../src/index/reader";
import { INTRO_VIDEO_ID, shouldShowIntro } from "../src/index/intro";
import { anchorIn, curveBetween, insidePoint, pickAnchor, shortenToEdges, spreadBends, stopAtBox } from "../src/index/relanchor";
import { isFolded, toggleFolded } from "../src/ui/foldstate";
import { fillShared, linkTreeState, seedShared, sharedKey, treeStateOf } from "../src/ui/treestate";
import { journeyOf, whereAt } from "../src/index/journey";
import { findColourAreas } from "../src/render/colours";
import { kindFix, knownKindWords } from "../src/index/kindcheck";
import { endedTieLabel, fitTie, formatDetails, parseDetails, splitDetails, splitParts, tieEnded, tieKindInfo } from "../src/index/ties";
import { ROW_ORDER, fitsRow, readMembers, rebuildMembers, rowOfKind, rowOfProperty, splitMembers, type GroupRow } from "../src/index/membership";
import { REL_KINDS, REL_GROUP_ORDER, relGroup, relKind } from "../src/index/relkinds";
import { deduceTies } from "../src/index/deduce";
import { openEnd } from "../src/index/openend";
import { holderTitle, rankTitle, styleFor, titleFor } from "../src/index/titles";
import { realmWords, rulerWord } from "../src/index/realmwords";
import { withFactTag } from "../src/index/tagscheme";
import { baseFor, baseMap, baseRoot } from "../src/index/bases";
import { chargeCredit, isTincture, normalizeCoa, renderCoa } from "../src/armoria/render";
import { generate, seeded } from "../src/armoria/generate";
import { baseIndex, nameBases } from "../src/language/markov";
import { inventLanguage } from "../src/language/invented";
import { namesInStyle, readStyle, styleProps } from "../src/language/style";
import { CHARGE_NAMES, chargeText } from "../src/armoria/charges/index";
import { inflateRaw } from "../src/armoria/inflate";
import { landAt, renameInState, applyStroke, coverSummary, labelHeight, labelLine, markerLink, readCover, readLabels, readMarkers, writeCover, writeLabels, writeMarkers } from "../src/index/mapmaking";
import { ringArea } from "../src/index/geometry";
import { blurRaster, guessCover, matchTemplate } from "../src/render/imageread";
import { rankRealms, sampleDays, sparkPath } from "../src/index/realmstats";
import { chargeAt, copyCentre, emblemFileName, fromShield, nearestPlace, placesOf, toShield, viewBoxOf, withCredits } from "../src/armoria/forge";
import { slimSvg } from "./slimsvg.mjs";
import { leadershipChain, ledVia } from "../src/index/leadership";
import { capitalEntries, capitalHistory, capitalMove, capitalOf, realmSeats } from "../src/index/capitals";
import { foldPersonHolders } from "../src/index/heldby";
import { timelineOf } from "../src/index/histories";
import * as fs from "fs";
import * as zlib from "zlib";
import * as crypto from "crypto";
import { chapterDateClashes, chapterLookup, chapterOf, numberIn, ownChapter, shortChapter, storyChapters, type ChapterNote } from "../src/index/chapters";
import { CHARGES, TINCTURES, contrastOf, isLight, nearestTincture, readArms, tincture, toCoa } from "../src/render/heraldry";
import { PLACE_KINDS, PLACE_ROLES, PLACE_STATUSES, STATUS_ICONS, defaultKindsText, setPlaceTraits, groupOfKind, knownKindsText, normaliseKind, resolvePlace, styleKeyOf, usualSize } from "../src/index/placekinds";
import { ROW_FORMATS, tidyRows, holdersProperty, readHolders, readOccupied, readSides, readTransfers, victorsOf } from "../src/index/periods";
import { checkBorders, withoutCorners } from "../src/index/bordercheck";
import { boxOf, labelSpot, mainAxis, snapToNeighbour, unionOutline } from "../src/index/geometry";
import { nameSize, realmShape } from "../src/render/strategy";
import { touchHelp } from "../src/render/touchhelp";
import { everyoneLayout, generationName } from "../src/index/kinlayout";
import { categoryColor, categoryOf } from "../src/render/categories";
import { absorbGaps, brushShape, cutFrom, mergeInto, pocketsBetween, tidyRing, touchesItself, untangle } from "../src/index/merge";
import { alongRing, traceMask } from "../src/render/follow";
import { ROUGHNESS, cornerDistance, holdRadius, roughenLine, roughenRing } from "../src/index/rough";
import { arcsBetween, buildArcs, editArcs, linesByClass, neighbours, ringOf, type Arc } from "../src/index/arcs";
import { dropSpikes, simplifyShared } from "../src/index/simplify";
import { ribbon, smoothLine } from "../src/index/ribbon";
import { landFill } from "../src/render/landfill";
import { compareVersions, parseChangelog } from "../src/index/changelog";
import { clashes, locate, locationAt, peopleAmong, placesBeen, presenceIn } from "../src/index/whereabouts";
import { isMovement, pathPoint } from "../src/index/eventkinds";
import { ancestorOfKind, chainLoop, kindsAlong, orderProblem, placeChain, placeLine, placesInside } from "../src/index/placepath";
import { readFileSync } from "fs";
import { join } from "path";
import { BUILT_IN_PRESETS, applyLook, currentLook, matchingPreset } from "../src/ui/mappresets";
import { occupationsAt, occupationsByLand, sidesOf } from "../src/index/wars";
import { MAX_UNDO, addBodyToStep, addToStep, changesBetween, readHistory, remember, renameInSteps, restoreFront, splitBody, writeHistory, type UndoStep } from "../src/index/undo";
import { clearInferred, noteSignature } from "../src/index/derived";
import { GROUP_LABELS, OLD_TOOL_IDS, TYPE_TOOLS, allTools, orderSections, toolsFor } from "../src/ui/tools";
import { barHeights, heatBins, niceStep, phaseOf, scaleTicks } from "../src/index/timebar";
import { resourcePaths, splitSpan } from "../src/index/text";
import { followPath, moveTarget } from "../src/index/moves";
import { isKindTag, kindLabel, markedType, readCategory, typeFromTag } from "../src/index/reader";
import { kindChoices } from "../src/index/kinds";
import { mapChangeDays, timeBoundaries, timeStep, type MapDated } from "../src/index/timesteps";
import { coalesce } from "../src/index/coalesce";
import { markPath, shapeFor } from "../src/render/categories";
import { historyOf } from "../src/render/history";
import { causePath, packRows, rowLayout, stackLevels } from "../src/render/timelinerows";
import { labelReserve, labelRoom, packLane } from "../src/render/timelinerows";
import { tableRows } from "../src/index/tablerows";
import { moreToRight } from "../src/ui/edgefade";
import { cardAboveOrBelow, cardBeside } from "../src/render/cardspot";
import { factsFromPath, standardTag, standardTagsFor, tagFixes } from "../src/index/tagrules";
import { dropEmptyProperties, parseQuickAdd, quickAddFrontmatter, withFields } from "../src/import/quickadd";
import { aliasCandidate, otherNames, readAliases } from "../src/index/aliases";
import { weldBorders } from "../src/index/weld";
import { eventsOfGroup, groupChain, membersWithin } from "../src/index/grouppath";
import { addKinChildren, addKinPartner, addLinks, forgetKin, kinLines, parseKin, parseNames } from "../src/index/relatives";
import { dropEmpty, emptyKeys } from "../src/index/emptyprops";
import { cleanBody, readNote, sentencesOf, type ReadField } from "../src/detect/reader";
import { nameAt, nameRows, readNames, renamings, valueAt, writeNames } from "../src/index/renames";
import { findOrphans } from "../src/index/tidy";
import { inRing, ringArea, splitRing } from "../src/index/geometry";
/* Unit tests for the pure parts (dates, calendars, GEDCOM). Run with `npm test`. */
import { CalendarRegistry, CustomCalendar, civilFromDays, daysFromCivil, holidaysOn, moonPhase, phaseName, seasonOf, yearTicks } from "../src/dates/calendars";
import { dateReading, formatDate, parseDate, parseSpan } from "../src/dates/parser";
import { PACKS, checkPack, chooseLanguage, coverage, hubText, setLocale, t } from "../src/i18n";
import { en } from "../src/i18n/en";
import { findKinship, guessType } from "../src/detect/classify";
import { convertGedcomDate, parseGedcom } from "../src/import/gedcom";
import { normalizeType, readCategory, readIcon, readLayer, readPair, readPinSize, readPoints, typeFromTag, writePoints } from "../src/index/reader";
import { asText, excerptOf } from "../src/index/text";
import { fillFrom, rasterize, simplifyRing, snapPoint, snapRing, traceOutlines } from "../src/render/fill";
import { settle } from "../src/render/layout";
import { cappedSize, levelFor, MAX_PIXELS, piecesIn } from "../src/render/bigimage";
import { TIER_NAME_PRESETS, tierPresetOf, chainOf, holdingsOf, natureOf, rankOf, realmTree, regionRankOf, setTierNames, tierLabel, tierName, tierRenamed, tierWordsWith, underConflicts, DEFAULT_TIER_WORDS, DEFAULT_REGION_WORDS } from "../src/index/realms";
import { LAND_RANKS } from "../src/index/ranks";
import { PLACE_ORDER } from "../src/index/placepath";
import { shownAs, visibleTiers } from "../src/render/tiers";
import { fitRange } from "../src/render/layout";
import { buildGedcom, gedcomDate } from "../src/import/gedcom-export";
import { spacedLabels } from "../src/dates/calendars";
import { linkTarget, readTimedRefs } from "../src/index/reader";
import { days, parseScale, planJourney, terrainFactor } from "../src/render/travel";
import { totalPopulation } from "../src/index/tidy";
import { kinTerm, partnerWord, relationship, shortKin } from "../src/index/kinship";
import { parseQuickAdd, quickAddFrontmatter } from "../src/import/quickadd";
import { lineOfSuccession } from "../src/index/succession";
import { generateNames, givenNames, seeded, tooClose, trainNames } from "../src/index/names";
import { findContradictions, findDuplicates, mergeFrontmatter, normName, relink, relinkValue } from "../src/index/tidy";
import { labelOutlines, partitionLand } from "../src/render/fill";
import { storyPrompts } from "../src/index/prompts";
import type { EntityType } from "../src/types";
import { validate } from "../src/index/validate";
import { findMapping, parseMapCategories, placeCategories, setMapping } from "../src/settings";
import { build, preview, problem, startAnswers, stepsFor, type Answers, type WizardEnv, type WizardId } from "../src/index/wizards";
import { guidedEventKinds, guidedPlaceKinds, builtInWords, guessSetting, realmsWord, setWordOverrides, setWorldSettingNow, settingWords } from "../src/index/worldsetting";
import { PrefsCache, formatTierNames, parseTabsOff, parseTierNames, parseWords, readPrefs, resolvePrefs, writePrefs } from "../src/index/worldprefs";
import { CALENDAR_PRESETS } from "../src/dates/calendar-presets";
import { knownTo } from "../src/index/knowledge";
import { whoElse } from "../src/index/whoelse";
import { pageName } from "../src/index/pagename";
import { detectCoast, detectLines, edgeColor, lineColorAt, traceBetween, waterLines } from "../src/render/trace";
import { presetKinds, relInverse, relKind, relLabel, relTone, setRankWords } from "../src/index/relkinds";
import { DEFAULT_FIELD_ALIASES } from "../src/settings";
import { applyMigration, factTag, kindTag, memberTag, migrateBodyTags, migrateTags, parseTag, tidyKinds, type MigrateNote, type MigrateTarget, type MigrateWords } from "../src/index/tagscheme";
import { DEFAULT_REGION_WORDS as SCHEME_REGIONS, DEFAULT_TIER_WORDS as SCHEME_TIERS } from "../src/index/realms";
import { SLOT_ORDER, groupTools, setToolsProvider, slotKey, toolsForView } from "../src/ui/slots";
import { chipLines } from "../src/render/calendarlines";
import { nameMatches, sortGroupKeys } from "../src/index/emblemgroups";

let failed = 0;
let passed = 0;
function eq(actual: unknown, expected: unknown, label: string) {
	const a = JSON.stringify(actual);
	const e = JSON.stringify(expected);
	if (a === e) passed++;
	else {
		failed++;
		console.error(`✗ ${label}\n    expected ${e}\n    got      ${a}`);
	}
}

const reg = new CalendarRegistry([
	{
		id: "mycal",
		name: "Mycal",
		epoch: 0,
		months: [
			{ name: "Frostwane", days: 36 }, { name: "Thawmoon", days: 36 }, { name: "Seedrise", days: 36 }, { name: "Greenmoot", days: 36 },
			{ name: "Highsun", days: 36 }, { name: "Emberfall", days: 36 }, { name: "Harvestide", days: 36 }, { name: "Mistveil", days: 36 },
			{ name: "Longnight", days: 36 }, { name: "Yearsend", days: 5 },
		],
		eras: [{ abbr: "FE", name: "First Era", startYear: 1 }, { abbr: "SE", name: "Second Era", startYear: 812 }],
	},
]);
const g = reg.get("gregorian");
const v = reg.get("mycal");

// Gregorian round trips
for (const [y, m, d] of [[1970, 1, 1], [2000, 2, 29], [1, 1, 1], [-349, 3, 15], [1485, 8, 22]]) {
	eq(civilFromDays(daysFromCivil(y, m, d)), { y, m, d }, `civil round trip ${y}-${m}-${d}`);
}
eq(daysFromCivil(1970, 1, 1), 0, "epoch");

// Welcome video: once per trailer, for new users and the update that brings it
eq(shouldShowIntro({}), true, "intro: first install");
eq(shouldShowIntro({ before: "4.6.1" }), true, "intro: update to 5.0");
eq(shouldShowIntro({ before: "5.0.0", seen: INTRO_VIDEO_ID }), false, "intro: not again on 5.0.1");
eq(shouldShowIntro({ before: "4.6.1", showVideo: false }), false, "intro: turned off");
eq(shouldShowIntro({ before: "4.6.1", showWhatsNew: false }), false, "intro: no windows after updates");
eq(shouldShowIntro({ showWhatsNew: false }), true, "intro: first install ignores What's new switch");

const fmt = (s: string, cal = g) => {
	const d = parseDate(s, cal);
	return d ? formatDate(d, cal) : null;
};
eq(fmt("1485-08-22"), "22 August 1485", "ISO day");
eq(fmt("1534-11"), "November 1534", "ISO month");
eq(fmt("1399"), "1399", "year");
eq(fmt("c. 1501"), "c. 1501", "circa");
eq(fmt("~1501"), "c. 1501", "tilde");
eq(fmt("1501?"), "c. 1501", "question mark");
eq(fmt("before 1240"), "before 1240", "before");
eq(fmt("after May 1240"), "after May 1240", "after");
eq(fmt("350 BCE"), "350 BCE", "BCE");
eq(fmt("-350"), "350 BCE", "negative year");
eq(fmt("14 May 1243"), "14 May 1243", "day month year");
eq(fmt("May 14, 1243"), "14 May 1243", "month day, year");
eq(fmt("May 1243"), "May 1243", "month year");
eq(fmt("1240..1245"), "1240–1245", "range");
eq(fmt("between 1850 and 1860"), "1850–1860", "between");
eq(fmt("nonsense"), null, "garbage");
eq(fmt("2023-13-01"), null, "bad month");
eq(parseDate(1210, g)?.precision, "year", "number input");
eq(parseDate("1243-05-14", g)!.start === parseDate("1243-05-14", g)!.end, true, "day is a point");
eq(parseDate("1243", g)!.end - parseDate("1243", g)!.start, 364, "year spans 365 days");

eq(fmt("SE 3", v), "SE 3", "era year");
eq(fmt("FE 790", v), "FE 790", "first era");
eq(fmt("14 Highsun SE 3", v), "14 Highsun SE 3", "custom month name");
eq(fmt("12 Seedrise FE 790", v), "12 Seedrise FE 790", "custom day");
eq(fmt("c. SE 40", v), "c. SE 40", "custom circa");
eq(parseDate("SE 1", v)!.start - parseDate("FE 811", v)!.start, 329, "era boundary is one year");
eq(fmt("14 Thawmoon SE 6", v), "14 Thawmoon SE 6", "thawmoon");

// Axis ticks align to era years
eq(yearTicks(v, 590, 1100, 200, 1000).map((t) => v.formatYear(t.year)), ["FE 600", "FE 800", "SE 1", "SE 200"], "era ticks");
eq(yearTicks(g, 1430, 1610, 50, 100).map((t) => t.year), [1450, 1500, 1550, 1600], "gregorian ticks");

// A calendar with eras written after the year (like a scholar's calendar: "1200 S.C.")
const kreg = new CalendarRegistry([
	{
		id: "scholars", name: "Scholar's Calendar", epoch: 0, eraAfter: true, defaultEra: "C.E.",
		months: [{ name: "Spring", days: 91 }, { name: "Summer", days: 91 }, { name: "Autumn", days: 91 }, { name: "Winter", days: 92 }],
		eras: [{ abbr: "A.E.", name: "Ancient Era", startYear: 1 }, { abbr: "C.A.", name: "Classical Age", startYear: 16369 }, { abbr: "C.E.", name: "Common Era", startYear: 18369 }],
	},
]);
const k = kreg.get("scholars");
eq(fmt("1262 C.E.", k), "1262 C.E.", "era after the year");
eq(fmt("1262", k), "1262 C.E.", "bare year uses the default era");
eq(fmt("1262 CE", k), "1262 C.E.", "era without dots");
eq(fmt("1 C.A.", k), "1 C.A.", "classical age");
eq(fmt("~8,000 A.E.", k), "c. 8000 A.E.", "thousands separator");
eq(parseDate("1 C.E.", k)!.start - parseDate("1 C.A.", k)!.start, 2000 * 365, "C.E. 1 is 2000 years after C.A. 1");

// Spans such as "lifespan: 1262 - 1294 C.E."
const span = (s: string, cal = g) => {
	const r = parseSpan(s, cal);
	return r.ok ? [r.start ? formatDate(r.start, cal) : null, r.end ? formatDate(r.end, cal) : null] : null;
};
eq(span("1262 - 1294 C.E."), ["1262", "1294"], "lifespan with trailing era");
eq(span("394 C.E. -"), ["394", null], "open-ended lifespan");
eq(span("~1200 - ???"), ["c. 1200", null], "approximate start, unknown end");
eq(span("FE 790 to SE 40", v), ["FE 790", "SE 40"], "custom calendar span");
eq(span("1914-7-28"), ["28 July 1914", null], "single date is a start");
eq(span("350 BCE - 300 BCE"), ["350 BCE", "300 BCE"], "BCE span");
eq(span("??? - ???"), null, "fully unknown");
eq(span("1262 - 1294 C.E.", k), ["1262 C.E.", "1294 C.E."], "span in an era-after calendar");
eq(span("394 C.E. -", k), ["394 C.E.", null], "open span in an era-after calendar");

// Interval brackets: "]" = that date or earlier, "[" after a date = that date or later
eq(span("]1800 - 1888 ["), ["before 1800", "after 1888"], "neither end known");
eq(span("[1800 - 1888 ["), ["1800", "after 1888"], "birth known, death after");
eq(span("]1800 - 1888 ]"), ["before 1800", "1888"], "death known, birth before");
eq(span("[1800 - 1888 ]"), ["1800", "1888"], "both exact");
eq(parseSpan("1800 - 1888 [", g).end?.openEnded, true, "a later-than end is flagged open");
eq(parseSpan("1800 - 1888", g).end?.openEnded, undefined, "a plain end is not");
eq(parseDate("]1800", g)?.qualifier, "before", "date or earlier");
eq(parseSpan("]1800 C.E. - 1888 C.E. [", k).ok, true, "brackets with eras");

// Translation layer
setLocale("en");
eq(t("common.cancel"), "Cancel", "English text");
eq(t("common.open", { name: "Anna" }), "Open Anna", "{name} filled in");
setLocale("fr-CA");
eq(t("common.cancel"), "Annuler", "French by language part");
eq(t("common.open", { name: "Anna" }), "Ouvrir Anna", "French {name}");
setLocale("de");
eq(t("common.cancel"), "Abbrechen", "German");
setLocale("es-MX");
eq(t("common.cancel"), "Cancelar", "Spanish by language part");
setLocale("ja");
eq(t("common.cancel"), "Cancel", "no translation: English");
setLocale("fr");
eq(t("hub.set-common"), "Général", "French General page label");
chooseLanguage("de", "fr");
eq(t("common.save"), "Speichern", "the setting wins over Obsidian");
chooseLanguage("", "fr");
eq(t("common.save"), "Enregistrer", "no setting: Obsidian's language");
chooseLanguage(undefined, undefined);
eq(t("common.save"), "Save", "nothing known: English");
setLocale(undefined);
for (const lang of Object.keys(PACKS)) {
	eq(checkPack(PACKS[lang]), [], `${lang}: keys and {names} match English`);
	const cov = coverage(lang);
	eq(cov.missing, [], `${lang}: every English key is translated or listed in NOT_YET (${cov.done}/${cov.total} done, ${cov.allowed.length} not yet)`);
}
eq(checkPack({ "common.open": "Ouvrir" }), ["common.open: {names} differ from English"], "a lost {name} is caught");
eq([hubText("chronicle-map", "x"), hubText("chronicle-houses", "Houses"), hubText("chronicle-map", "", ".desc")], ["Map", "Houses", "Places, territories and journeys."], "dashboard names: by id, without the old prefix; no key keeps the given name");

// Type detection
const note = (p: string, body = "", props: Record<string, unknown> = {}) => ({ path: p, name: p.split("/").pop()!.replace(/\.md$/, ""), props, tags: [], body });
eq(guessType(note("Nature/Diseases/Blights/Blight of 1299.md", "The Blight of 1299 was a massive pestilence that spread.", { outcome: "ended" })).type, "event", "event despite concept-ish folders (a property says it, the name does not)");
eq(guessType(note("Nature/Diseases/Blights/Blight of 1299.md", "The Blight of 1299 was a massive pestilence.", { outcome: "ended" })).suggestions.date, "1299", "year from name");
eq(guessType(note("Concepts/Society/Noble/Knight.md", "A knight is a mounted warrior.")).type, null, "concept note skipped");
eq(guessType(note("World/Greenwich.md", "Greenwich is the capital city of the Empire.")).type, "place", "place from description");
eq(guessType(note("World/North America.md"), { place: 2 }).type, "place", "place from incoming location links");
eq(guessType(note("Groups/House Whitmore.md", "House Whitmore is a royal house.")).type, "culture", "group");
eq(guessType(note("People/Ada.md", "", { born: "1200" })).type, "person", "person from properties");
eq(guessType(note("History/Timelines/Main Timeline.md", "This war was long.")).type, null, "timeline/index notes skipped");

// Relationships in prose
const kin = (name: string, body: string) => findKinship(name, body).map((k) => `${k.relation}:${k.target}${k.targetGender ? ":" + k.targetGender : ""}`);
eq(kin("James II Whitmore", "Born in the spring of 1273 to [[Henry I Whitmore]] and Queen [[Joanna Reyes]], he courted his future wife [[Mary Langley]]."),
	["parent:Henry I Whitmore", "parent:Joanna Reyes:f", "spouse:Mary Langley"], "born to … and …, future wife");
eq(kin("Edgar Whitmore", "Edgar Whitmore was the second son of [[William II Whitmore]] and tried to seize the throne from his older brother [[Edward Whitmore|Edward]]."),
	["parent:William II Whitmore"], "son of, sibling ignored");
eq(kin("Henry Whitmore", "The [[1928 Gala]] was held by [[Governor Cedric]] to commemorate his marriage to his wife [[Cecilia Hale]]."), [], "someone else's wife ignored");
eq(kin("Henry Whitmore", "The prince, despite being betrothed to [[Adeline Avery]], strayed."), ["betrothed:Adeline Avery"], "betrothed");
eq(kin("Arthur Harding", "Arthur Harding was the husband of [[Sarah Whitmore]], the elder sister of [[King Edward]]."), ["spouse:Sarah Whitmore"], "husband of");
eq(kin("House Whitmore", "House Whitmore was founded by [[William]], the son of [[King Henry]]."), [], "groups have no parents");
eq(kin("Henry I Whitmore", "King Henry expanded on the prosperity his father [[William II Whitmore|William]] began."), ["father:William II Whitmore"], "his father with alias");

// Coordinates
eq(readPair([51.5, -0.12]), [51.5, -0.12], "pair array");
eq(readPair("51.5, -0.12"), [51.5, -0.12], "pair string");
eq(readPair({ lat: 1, lng: 2 }), [1, 2], "pair object");
eq(readPair("x"), undefined, "pair bad");

// GEDCOM
eq(convertGedcomDate("12 MAR 1850"), "1850-03-12", "ged day");
eq(convertGedcomDate("ABT 1850"), "c. 1850", "ged abt");
eq(convertGedcomDate("BET 1850 AND 1860"), "1850..1860", "ged between");
eq(convertGedcomDate("BEF MAR 1850"), "before 1850-03", "ged before");
const ged = parseGedcom(`0 HEAD
0 @I1@ INDI
1 NAME John /Smith/
1 SEX M
1 BIRT
2 DATE 1 JAN 1900
2 PLAC Boston, Massachusetts
1 FAMS @F1@
0 @I2@ INDI
1 NAME Jane /Doe/
1 SEX F
1 FAMS @F1@
0 @I3@ INDI
1 NAME Baby /Smith/
1 FAMC @F1@
0 @F1@ FAM
1 HUSB @I1@
1 WIFE @I2@
1 CHIL @I3@
1 MARR
2 DATE 1925
0 TRLR`);
eq(ged.people.size, 3, "ged people");
eq(ged.people.get("@I1@")!.name, "John Smith", "ged name");
eq(ged.people.get("@I1@")!.born, "1900-01-01", "ged born");
eq(ged.people.get("@I1@")!.birthPlace, "Boston, Massachusetts", "ged place");
eq(ged.families.get("@F1@")!.children, ["@I3@"], "ged children");
eq(ged.families.get("@F1@")!.married, "1925", "ged marriage");

// ---- Map data: territories, icons, categories ----
eq(readPoints("10,20 30,40 50,60"), [[10, 20], [30, 40], [50, 60]], "points from SVG-style string");
eq(readPoints([[1, 2], [3, 4], "5, 6"]), [[1, 2], [3, 4], [5, 6]], "points from list");
eq(readPoints(writePoints([[1.5, -2], [3, 4]])), [[1.5, -2], [3, 4]], "points round-trip");
eq(readIcon("LiCastle"), "castle", "Iconize name");
eq(readIcon("LiTreePalm"), "tree-palm", "Iconize multi-word name");
eq(readIcon("🏰"), "🏰", "emoji icon");
eq(readCategory({ kind: "City" }, [], "place"), "city", "kind property");
eq(readCategory({}, ["Fort"], "place"), "fort", "category from tag");
eq(readCategory({}, ["Place"], "place"), undefined, "generic tag is not a category");
// A realm's own words: its people and its ruler's title, in any of their spellings.
eq([realmWords({ Demonym: "English", "ruler-title": "King, Queen" }), realmWords({ nationality: "[[English]]", ruler_title: "Grand Prince / Grand Princess" }), realmWords({ "ruler-title": "Doge" }), realmWords({})],
	[{ demonym: "English", ruler: { m: "King", f: "Queen" } }, { demonym: "English", ruler: { m: "Grand Prince", f: "Grand Princess" } }, { ruler: { m: "Doge", f: "Doge" } }, {}], "realms: people and ruler words");
eq([rulerWord(realmWords({ "ruler-title": "King or Queen" }), "female"), rulerWord({}, "male")], ["Queen", undefined], "realms: the ruler's word by gender");
eq([holderTitle("medieval", [{ tier: 1, name: "England", own: "Doge" }]), holderTitle("medieval", [{ tier: 1, name: "England" }], "female")], ["Doge of England", "Empress of England"], "realms: a realm's own ruler title wins over its tier's");
// A realm's people made into a culture note get the kind "nationality", which is a culture; "culture" itself is no kind.
eq([rowOfKind("nationality"), readCategory({ kind: "nationality" }, [], "culture"), readCategory({ kind: "culture" }, [], "culture")], ["culture", "nationality", undefined], "realms: a nationality is a culture");
// Which rows of the edit form offer a group: its own kind's row; a group of no particular kind only as an organisation.
eq((["realm", "house", "culture", "faith", "organisation"] as const).map((r) => [fitsRow(r, "group"), fitsRow(r, "culture"), fitsRow(r, "realm")]),
	[[false, false, true], [false, false, false], [false, true, false], [false, false, false], [true, false, false]], "groups: an Other group is never offered as a culture or realm");
eq(readCategory({ type: "kingdom" }, [], "culture"), "kingdom", "category from specific type");
eq(readCategory({ category: "place" }, [], "place"), undefined, "category: place is the type itself");
eq(parseMapCategories("port = anchor").get("port"), { icon: "anchor" }, "map categories: icon only");
eq(parseMapCategories("city = #c0392b, building-2").get("city"), { color: "#c0392b", icon: "building-2" }, "map categories");

// ---- Hover card excerpts ----
eq(
	excerptOf("---\ntype: person\n---\n# Henry\n> [!info] Box\nborn:: 1491\nHenry was the **second** son of [[Henry VII|the king]] and [[Elizabeth of York]], and became king in 1509."),
	"Henry was the second son of the king and Elizabeth of York, and became king in 1509.",
	"excerpt skips frontmatter, headings, callout titles, fields",
);
eq(excerptOf("short\n\nA much longer paragraph that is clearly the real description of this note.").startsWith("A much longer"), true, "excerpt prefers a real paragraph");
eq(excerptOf("word ".repeat(100), 40).endsWith("…"), true, "excerpt is cut at a word");
eq([asText("a"), asText(3), asText(true), asText(null), asText(undefined), asText(["x", 2]), asText({ k: 1 })], ["a", "3", "true", "", "", "x,2", '{"k":1}'], "property values as text");

// ---- Board layout ----
const lay = (r: { id: string; x: number; y: number }[]) => r.map((m) => `${m.id}:${m.x},${m.y}`).sort().join(" ");
eq(lay(settle([{ id: "a", x: 0, y: 5, w: 6, h: 3 }, { id: "b", x: 6, y: 9, w: 6, h: 3 }])), "a:0,0 b:6,0", "modules fall up");
eq(lay(settle([{ id: "a", x: 0, y: 0, w: 12, h: 3 }, { id: "b", x: 0, y: 0, w: 6, h: 2 }], "b")), "a:0,2 b:0,0", "moved module pushes others down");
eq(lay(settle([{ id: "a", x: 10, y: 0, w: 6, h: 2 }])), "a:6,0", "clamped into the grid");

// ---- Territory fill ----
{
	// 40×30 sea with an island (x 5–24, y 5–19) split by a dark border at x = 15 that has a 2 px gap,
	// a red "icon" speck inside the west half, and a separate islet at x 30–35.
	const W = 40;
	const H = 30;
	const data = new Uint8ClampedArray(W * H * 4);
	const put = (x: number, y: number, [r, g, b]: number[]) => data.set([r, g, b, 255], (y * W + x) * 4);
	for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) put(x, y, [40, 90, 160]);
	for (let y = 5; y < 20; y++) for (let x = 5; x < 25; x++) put(x, y, [225, 205, 160]);
	for (let y = 5; y < 20; y++) if (y < 11 || y > 12) put(15, y, [60, 40, 30]);
	for (let y = 8; y < 10; y++) for (let x = 8; x < 10; x++) put(x, y, [200, 30, 30]);
	for (let y = 10; y < 16; y++) for (let x = 30; x < 36; x++) put(x, y, [225, 205, 160]);
	const img = { data, width: W, height: H };
	const count = (m: Uint8Array) => m.reduce((s, v) => s + v, 0);
	const at = (m: Uint8Array, x: number, y: number) => m[y * W + x];
	const west = fillFrom(img, [10, 15], { tolerance: 14, seal: 2 });
	eq([at(west, 6, 6), at(west, 14, 18), at(west, 20, 10), at(west, 2, 2)], [1, 1, 0, 0], "fill stops at the coast and a broken border");
	eq(at(west, 8, 8), 1, "fill swallows icons inside the area");
	const leaky = fillFrom(img, [10, 15], { tolerance: 14, seal: 0 });
	eq(at(leaky, 20, 10), 1, "without gap closing the fill leaks through the gap");
	eq(at(leaky, 32, 12), 0, "fill doesn't jump the sea to another island");
	const blocked = new Uint8Array(W * H);
	rasterize(blocked, W, H, [[15, 0], [40, 0], [40, 30], [15, 30]]);
	eq(at(fillFrom(img, [10, 15], { tolerance: 14, seal: 0, blocked }), 20, 10), 0, "fill stops at other territories");
	const sea = fillFrom(img, [1, 1], { tolerance: 14, seal: 2 });
	eq([at(sea, 38, 28), at(sea, 10, 10)], [1, 0], "filling the sea leaves the land out");
	eq(count(fillFrom(img, [15, 6], { tolerance: 14, seal: 2 })) > 0, true, "a click on a border line still fills beside it");
	const rect = new Uint8Array(W * H);
	rasterize(rect, W, H, [[5, 5], [25, 5], [25, 20], [5, 20]]);
	eq(count(rect), 20 * 15, "rasterize a rectangle");
	const rings = traceOutlines(rect, W, H);
	eq(rings.length, 1, "one outline per blob");
	eq(simplifyRing(rings[0], 0.5).length, 4, "rectangle outline simplifies to 4 corners");
	const two = new Uint8Array(rect);
	rasterize(two, W, H, [[30, 10], [36, 10], [36, 16], [30, 16]]);
	eq(traceOutlines(two, W, H).length, 2, "islands get their own outlines");
	eq(snapPoint([10.5, 10.4], [[[0, 0], [10, 10], [20, 0]]], 2)?.kind, "vertex", "snap to a nearby corner");
	eq(snapPoint([5, 6], [[[0, 0], [10, 10], [20, 0]]], 2)?.p.map((n) => Math.round(n * 10) / 10), [5.5, 5.5], "snap onto a nearby edge");
	eq(snapPoint([50, 50], [[[0, 0], [10, 10], [20, 0]]], 2), null, "no snap when far away");
	eq(snapRing([[0.4, 0.2], [9.8, 0.1], [10, 10], [0, 10]], [[[0, 0], [10, 0], [10, -10]]], 1), [[0, 0], [10, 0], [10, 10], [0, 10]], "ring corners snap onto a neighbour");
}

// ---- Place size, layer and kind; folder settings ----
eq(readPinSize({ "pin-size": "Large" }), "large", "pin-size word");
eq(readPinSize({ size: 5 }), "huge", "size as a number 1–5");
eq(readPinSize({ size: 12000 }), undefined, "size that isn't a pin size is ignored");
eq(readPinSize({ size: "big", "pin-size": "tiny" }), "tiny", "pin-size wins over size");
eq(readLayer({ layer: 3 }), 3, "layer number");
eq(readLayer({ "map-layer": "layer 9" }), 5, "layer is clamped to 1–5");
eq(readLayer({}), undefined, "no layer");
eq(parseMapCategories("village = #8e6b3a, home, tiny, layer 4").get("village"), { color: "#8e6b3a", icon: "home", size: "tiny", layer: 4 }, "map categories with size and layer");
eq(parseMapCategories("region = layer: 1, huge").get("region"), { layer: 1, size: "huge" }, "size and layer only");
eq(setMapping("# comment\nPeople/ = person\nEngland/ = place", "England", "event"), "# comment\nPeople/ = person\nEngland/ = event", "replace a folder mapping");
eq(setMapping("People/ = person\nEngland/ = place", "england/", null), "People/ = person", "remove a folder mapping");
eq(setMapping("", "Worlds/America", "america"), "Worlds/America/ = america", "add a folder mapping");
eq(findMapping("People/ = person\n/England = mycal", "England"), "mycal", "find a folder mapping");

// ---- GEDCOM export ----
{
	const gd = (s: string) => parseDate(s, g)!;
	eq(gedcomDate(gd("1485-08-22"), g), "22 AUG 1485", "GEDCOM day date");
	eq(gedcomDate(gd("May 1491"), g), "MAY 1491", "GEDCOM month date");
	eq(gedcomDate(gd("c. 1480"), g), "ABT 1480", "GEDCOM approximate date");
	eq(gedcomDate(gd("before 1500"), g), "BEF 1500", "GEDCOM before");
	eq(gedcomDate(gd("350 BCE"), g), "350 B.C.", "GEDCOM BC year");
	eq(gedcomDate(parseDate("14 Highsun SE 3", v)!, v), "(14 Highsun SE 3)", "fictional dates become a date phrase");
	const person = (key: string, name: string, extra: Record<string, unknown> = {}) =>
		({ key, path: key, name, type: "person", calendar: "gregorian", props: {}, parents: [], cultures: [], partners: [], ...extra }) as unknown as import("../src/types").Entity;
	const ref = (k: string) => ({ key: k, name: k, resolved: true });
	const dad = person("Dad", "Henry VII", { gender: "male", start: gd("1457-01-28") });
	const mum = person("Mum", "Elizabeth of York", { gender: "female" });
	const kid = person("Kid", "Henry VIII", { gender: "male", parents: [ref("Dad"), ref("Mum")], start: gd("1491-06-28") });
	const all = [dad, mum, kid];
	const ged = buildGedcom({
		people: all,
		get: (k) => all.find((p) => p.key === k),
		partners: (k) => (k === "Dad" ? [{ ref: ref("Mum"), from: gd("1486-01-18") }] : k === "Mum" ? [{ ref: ref("Dad"), from: gd("1486-01-18") }] : []),
		calendar: () => g,
	}, new Date(2026, 0, 2));
	eq(ged.split("\n").filter((l) => l.endsWith(" FAM")).length, 1, "parents and partners make one family");
	eq(ged.includes("1 HUSB @I1@") && ged.includes("1 WIFE @I2@") && ged.includes("1 CHIL @I3@"), true, "family members");
	eq(ged.includes("2 DATE 18 JAN 1486"), true, "marriage date");
	eq(ged.includes("1 FAMC @F1@"), true, "child points to its family");
	eq(ged.trim().endsWith("0 TRLR"), true, "GEDCOM trailer");
	// Re-import what was exported.
	const back = parseGedcom(ged);
	eq(back.people.size, 3, "exported GEDCOM imports again");
}

// ---- Axis labels, links, travel time, role clashes ----
{
	const ticks = [{ x: 0, label: "FE 700" }, { x: 60, label: "FE 800" }, { x: 72, label: "SE 1", era: true }, { x: 160, label: "SE 100", major: true }];
	eq([...spacedLabels(ticks)].map((t) => t.label).sort(), ["FE 700", "SE 1", "SE 100"], "era start wins an overlapping axis label");
	eq(linkTarget("[[England/People/Henry Tudor|Henry]]"), "Henry Tudor", "link target with folder and alias");
	eq(linkTarget({ culture: "[[Order of the Garter]]", role: "Knight" }), "Order of the Garter", "link target in an object");
	eq(linkTarget("plain text"), "plain text", "plain name");
	eq(days(0.25), "about 6 hours", "travel: hours");
	eq(days(1.1), "1 day", "travel: one day");
	eq(days(3.3), "3.5 days", "travel: half days");
	eq(days(120), "about 17 weeks", "travel: weeks");
	const d = (s: string) => parseDate(s, g)!;
	const people = new Map<string, unknown>([
		["A", { key: "A", name: "Alice", type: "person", residences: [], issues: [], parents: [], adoptiveParents: [], participants: [], places: [], parentCultures: [], partners: [], cultures: [], relations: [] }],
		["B", { key: "B", name: "Bob", type: "person", residences: [], issues: [], parents: [], adoptiveParents: [], participants: [], places: [], parentCultures: [], partners: [], cultures: [], relations: [], end: d("1520") }],
		["G", { key: "G", name: "Guild", type: "culture", issues: [], parents: [], adoptiveParents: [], participants: [], places: [], parentCultures: [], partners: [], cultures: [], relations: [] }],
	]);
	(people.get("B") as { cultures: unknown[] }).cultures = [{ ref: { key: "G", name: "Guild", resolved: true }, role: "Master", from: d("1530") }];
	const fakeIndex = {
		entities: people,
		get: (k: string) => people.get(k),
		events: () => [],
		members: (k: string) => (k === "G" ? [
			{ key: "A", link: { ref: { key: "G" }, role: "Grand Master", from: d("1500"), to: d("1520") } },
			{ key: "B", link: { ref: { key: "G" }, role: "Grand Master", from: d("1510") } },
		] : []),
	};
	const issues = validate(fakeIndex as never).map((i) => i.message);
	eq(issues.some((m) => m.includes("Alice and Bob are both grand master")), true, "two holders of a one-person role at once");
	eq(issues.some((m) => m.includes("Becomes Master of Guild after their death")), true, "role starting after death");
}

// ---- Kinship ----
{
	// A family: G (grandfather) → P1, P2; P1 → A, Sib (half via another mother); P2 → C; C → D.
	const parents: Record<string, string[]> = { P1: ["G"], P2: ["G"], A: ["P1", "M1"], Sib: ["P1", "M2"], Full: ["P1", "M1"], C: ["P2"], D: ["C"] };
	const genders: Record<string, "m" | "f"> = { G: "m", P1: "m", P2: "f", A: "m", Sib: "f", Full: "m", C: "f", D: "m", W: "f" };
	const kg = { parents: (k: string) => parents[k] ?? [], partners: (k: string) => (k === "A" ? ["W"] : k === "W" ? ["A"] : []), gender: (k: string) => genders[k] };
	eq(relationship(kg, "A", "G")?.label, "grandfather", "kin: grandfather");
	eq(relationship(kg, "A", "Sib")?.label, "half-sister", "kin: half-sister");
	eq(relationship(kg, "A", "Full")?.label, "brother", "kin: brother");
	eq(relationship(kg, "A", "C")?.label, "first cousin", "kin: first cousin");
	eq(relationship(kg, "A", "D")?.label, "first cousin once removed", "kin: cousin once removed");
	eq(relationship(kg, "A", "P2")?.label, "aunt", "kin: aunt");
	eq(relationship(kg, "A", "W")?.label, "wife", "kin: wife");
	eq(relationship(kg, "W", "P1")?.label, "father-in-law", "kin: father-in-law");
	eq(relationship(kg, "A", "C")?.path, ["A", "P1", "G", "P2", "C"], "kin: path through common ancestor");
	eq(kinTerm(3, 4, "m"), "second cousin once removed", "kin term: second cousin once removed");
	eq(relationship(kg, "A", "nobody"), null, "kin: unrelated");
	// Partner kinds: A's lover L (written on L's side only), the aunt P2's husband H, D's former wife X.
	const partners: Record<string, string[]> = { A: ["W", "L"], W: ["A"], L: ["A"], P2: ["H"], H: ["P2"], D: ["X"], X: ["D"], LF: [] };
	const kinds: Record<string, string> = { "L>A": "lover", "D>X": "ex" };
	const kp = { ...kg, parents: (k: string) => (k === "L" ? ["LF"] : parents[k] ?? []), partners: (k: string) => partners[k] ?? [], gender: (k: string) => ({ ...genders, L: "f", H: "m", X: "f", LF: "m" } as Record<string, "m" | "f">)[k], partnerKind: (a: string, b: string) => kinds[`${a}>${b}`] };
	eq(["L", "W", "H", "LF"].map((k) => relationship(kp, "A", k)?.label), ["lover", "wife", "husband of an aunt", "lover's father"], "kin: a partner's word follows the tie's kind, on either side");
	eq(relationship(kp, "A", "X")?.label, "former wife of a first cousin once removed", "kin: a former partner of a relative");
	eq([tieKindInfo("parent", "birth"), tieKindInfo("parent", "step"), tieKindInfo("parent", undefined)].map((t) => [t.group, !!t.info.when, !!t.info.ends]), [[1, false, false], [1, true, true], [0, false, false]], "ties: a birth parent has no dates, a step-parent has dates and an end");
	eq([tieKindInfo("partner", "annulled"), tieKindInfo("partner", "paramour"), tieKindInfo("partner", "Widowed")].map((t) => [t.group, t.own, !!t.info.ends]), [[1, true, true], [2, true, true], [1, false, false]], "ties: a partner kind of one's own goes in a likely group and keeps its details");
	eq([fitTie("parent", { kind: "birth", span: "1230", reason: "death", label: "x" }), fitTie("parent", { kind: "foster", span: "1230", reason: "death" })], [{ kind: "birth", span: undefined, reason: undefined, label: "x" }, { kind: "foster", span: "1230", reason: "death" }], "ties: details a kind doesn't have are dropped");
	eq(["annulled", "Divorced", "betrothed", "concubine", undefined].map((k) => partnerWord(k, "f")), ["former wife", "former wife", "fiancée", "concubine", "wife"], "kin: partner words for ended and other ties");
	eq(["husband of an aunt", "husband of a great-uncle", "former wife of a first cousin once removed", "spouse's grandfather", "spouse's first cousin", "lover's father", "second cousin once removed", "first cousin once removed", "2× great-grandmother", "2× great-uncle", "great-grandfather", "sister-in-law"].map(shortKin),
		["uncle", "distant in-law", "distant in-law", "grandfather-in-law", "distant in-law", "lover's father", "distant cousin", "cousin", "ancestor", "distant uncle", "great-grandfather", "sister-in-law"], "kin: short names");
}

// ---- Quick add ----
{
	const known: Record<string, EntityType> = { "Bosworth": "place", "Henry Tudor": "person", "Anne Boleyn": "person", "Order of the Garter": "culture" };
	const ctx = { find: (n: string) => (known[n] ? { name: n, type: known[n] } : undefined), isDate: (s: string) => !!parseDate(s, v) };
	const q = parseQuickAdd("Battle of Bosworth, SE 22, at Bosworth, Henry Tudor vs Anne Boleyn", ctx);
	eq([q.type, q.name, q.date, q.places, q.participants], ["event", "Battle of Bosworth", "SE 22", ["Bosworth"], ["Henry Tudor", "Anne Boleyn"]], "quick add: battle");
	const p = parseQuickAdd("Elizabeth Tudor, born SE 3, daughter of Henry Tudor and Anne Boleyn, #knight", ctx);
	eq([p.type, p.date, p.parents, p.tags], ["person", "SE 3", ["Henry Tudor", "Anne Boleyn"], ["knight"]], "quick add: person");
	eq(quickAddFrontmatter(p).parents, ["[[Henry Tudor]]", "[[Anne Boleyn]]"], "quick add: frontmatter links");
	const c = parseQuickAdd("Order of the Bath, founded SE 50, led by Henry Tudor", ctx);
	eq([c.type, c.date, c.leaders], ["culture", "SE 50", ["Henry Tudor"]], "quick add: group");
	eq(parseQuickAdd("Something odd, blorp", ctx).unknown, ["blorp"], "quick add: unknown parts reported");
	{
		const w = parseQuickAdd("creature: Wyvern, found in Wales", ctx);
		eq([w.type, w.kind, w.places, w.unknown], ["person", "creature", ["Wales"], []], "quick add: a creature is a person of the creature kind");
		eq(parseQuickAdd("object: Crown, kept at Bosworth", ctx).places, ["Bosworth"], "quick add: kept at is where an object is");
	}
	{
		// The showcase and trailer type this exact line; its reading must not change.
		const tudor: Record<string, EntityType> = { "Henry VIII": "person", "House of Tudor": "culture" };
		const tctx = { find: (n: string) => (tudor[n] ? { name: n, type: tudor[n] } : undefined), isDate: (s: string) => !!parseDate(s, v) };
		const f = parseQuickAdd("Henry Fitzroy, 1519, son of Henry VIII, of House of Tudor", tctx);
		eq([f.type, f.name, f.date, f.parents, f.cultures, f.unknown], ["person", "Henry Fitzroy", "1519", ["Henry VIII"], ["House of Tudor"], []], "quick add: the showcase's line");
	}
}

// ---- Journeys ----
{
	const road = { points: [[0, 0], [100, 0]] as [number, number][], kind: "road", name: "Road" };
	const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
	const j = planJourney([road], [0, 5], [100, 5], { dist, speed: () => 60, footSpeed: 30, join: 3, access: 10 });
	eq(j.legs.map((l) => l.kind), ["foot", "road", "foot"], "journey uses the road");
	eq(Math.round(j.days * 100) / 100, Math.round((10 / 30 + 100 / 60) * 100) / 100, "journey time");
	const direct = planJourney([road], [0, 50], [10, 50], { dist, speed: () => 60, footSpeed: 30, join: 3, access: 10 });
	eq(direct.legs.map((l) => l.kind), ["foot"], "short trips walk straight there");
	eq(parseScale("100 px = 40 km"), { perPx: 0.4, unit: "km" }, "map scale");
}

// ---- Succession ----
{
	const d = (y: number) => parseDate(String(y), g)!.start;
	const kids: Record<string, string[]> = { K: ["D1", "S1", "S2"], S1: ["GS"], P: ["K", "U"], U: ["C1"] };
	const born: Record<string, number> = { K: d(1450), D1: d(1470), S1: d(1472), S2: d(1475), GS: d(1495), U: d(1452), C1: d(1480) };
	const died: Record<string, number> = { S1: d(1500) };
	const sex: Record<string, "m" | "f"> = { K: "m", D1: "f", S1: "m", S2: "m", GS: "m", P: "m", U: "m", C1: "f" };
	const parentsOf = (k: string) => Object.entries(kids).filter(([, c]) => c.includes(k)).map(([p]) => p);
	const sg = { children: (k: string) => kids[k] ?? [], parents: parentsOf, born: (k: string) => born[k], died: (k: string) => died[k], gender: (k: string) => sex[k] };
	const at = d(1510);
	eq(lineOfSuccession(sg, "K", at, "absolute").map((h) => h.key), ["D1", "GS", "S2", "U", "C1"], "succession: eldest first, dead heir's son keeps his place");
	eq(lineOfSuccession(sg, "K", at, "male-preference").map((h) => h.key), ["GS", "S2", "D1", "U", "C1"], "succession: sons before daughters");
	eq(lineOfSuccession(sg, "K", at, "agnatic").map((h) => h.key), ["GS", "S2", "U"], "succession: sons only");
	eq(lineOfSuccession(sg, "K", d(1490), "absolute").map((h) => h.key), ["D1", "S1", "S2", "U", "C1"], "succession: unborn grandson not yet in line");
}

// ---- Name generator ----
{
	const model = trainNames(givenNames(["Henry Tudor", "Arthur Tudor", "Edmund Tudor", "Elizabeth Tudor", "Owen Tudor", "Jane Seymour", "Anne Boleyn", "Thomas More", "Catherine Parr", "King Edward"]));
	const made = generateNames(model, 6, seeded(42));
	eq(made.length > 0 && made.every((n) => /^[A-Z][a-z'’-]+$/.test(n)), true, "names: generated names look like names");
	eq(made.some((n) => ["Henry", "Arthur", "Edmund", "Elizabeth"].includes(n)), false, "names: no existing names");
	eq(generateNames(model, 6, seeded(42)), made, "names: same seed, same names");
	eq(givenNames(["Sir Thomas More", "Queen Anne"]), ["Thomas", "Anne"], "names: titles dropped");
	eq([tooClose("Argaret", ["margaret"]), tooClose("Elizabethur", ["elizabeth"]), tooClose("Marga", ["margaret"]), tooClose("Brandon", ["bran"]), tooClose("Wrenna", ["wren"]), tooClose("Margarey", ["margaret"]), tooClose("Edrin", ["edric"])], [true, true, false, false, false, true, false], "names: near copies are turned down, new names that share a start aren't");
}

// ---- Tidying ----
{
	const ent = (key: string, name: string, type: EntityType, extra: Record<string, unknown> = {}) =>
		({ key, path: key, name, type, parents: [], children: [], partners: [], cultures: [], relations: [], places: [], participants: [], parentCultures: [], territories: [], ...extra }) as unknown as import("../src/types").Entity;
	const dupes = findDuplicates([ent("a", "Henry Tudor", "person"), ent("b", "Sir Henry Tudor", "person"), ent("c", "Henry", "person"), ent("d", "Greenwich", "place"), ent("e", "Grenwich", "place"), ent("f", "Henry Tudor", "place")]);
	eq(dupes.map((p) => `${p.a.key}${p.b.key}`), ["ab", "de", "ac", "bc"].filter((x) => dupes.some((p) => `${p.a.key}${p.b.key}` === x)), "duplicates found by name");
	eq(dupes[0].reason, "Same name", "duplicates: exact name first");
	eq(dupes.some((p) => p.a.key === "d" && p.b.key === "e"), true, "duplicates: a place spelt a letter differently");
	eq(dupes.some((p) => p.a.type !== p.b.type), false, "duplicates only within a type");
	eq(normName("The King Henry, Tudor"), "henry tudor", "normalised names");
	eq(mergeFrontmatter({ type: "person", parents: ["[[A]]"], born: 1 }, { parents: ["[[A]]", "[[B]]"], born: 2, summary: "x" }), { type: "person", parents: ["[[A]]", "[[B]]"], born: 1, summary: "x" }, "merge keeps the keeper's values and joins lists");
	eq(relink("See [[Henry]] and [[People/Henry|him]] and [[Henry#Youth]] but not [[Henry VIII]]", "Henry", "Henry Tudor"), "See [[Henry Tudor]] and [[Henry Tudor|him]] and [[Henry Tudor#Youth]] but not [[Henry VIII]]", "relink keeps aliases and headings");
	eq(relink("[[People/Henry]] and [[Kings/Henry|the king]]", (lp) => lp === "People/Henry", "Henry Tudor"), "[[Henry Tudor]] and [[Kings/Henry|the king]]", "relink leaves a different note with the same name alone");
	eq(relinkValue({ father: "[[Henry]]", kin: ["[[Henry|H]]", 3] }, "Henry", "Henry Tudor"), { father: "[[Henry Tudor]]", kin: ["[[Henry Tudor|H]]", 3] }, "relink inside properties");
	const dd = (s: string) => parseDate(s, g)!;
	const person = { path: "Henry.md", name: "Henry VIII", type: "person" as const, start: dd("1491-06-28"), end: dd("1547-01-28") };
	const c1 = findContradictions(person, "Henry was born in 1495 at Greenwich. His father was born in 1457.", (s) => parseDate(s, g), () => undefined, (x) => formatDate(x, g));
	eq(c1.length, 1, "contradiction: own birth year, not the father's");
	const c2 = findContradictions({ path: "x.md", name: "X", type: "event" }, "Present: [[Henry VIII]] (1491 – 1550).", (s) => parseDate(s, g), (n) => (n === "Henry VIII" ? person : undefined), (x) => formatDate(x, g));
	eq(c2.length === 1 && c2[0].about === "Henry.md", true, "contradiction: dates after a link");
	eq(findContradictions(person, "He was born in 1491.", (s) => parseDate(s, g), () => undefined, (x) => formatDate(x, g)).length, 0, "no contradiction when they agree");
}

// ---- Borders from seats ----
{
	// Two seats on one island (x 5–34), a sea to the right: the island is split between them.
	const W = 50;
	const H = 20;
	const data = new Uint8ClampedArray(W * H * 4);
	for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) data.set(x >= 5 && x < 35 && y >= 3 && y < 17 ? [220, 200, 150, 255] : [40, 90, 160, 255], (y * W + x) * 4);
	const labels = partitionLand({ data, width: W, height: H }, [{ x: 8, y: 10, label: 1 }, { x: 30, y: 10, label: 2 }], { tolerance: 14, seal: 0 });
	eq([labels[10 * W + 10], labels[10 * W + 28], labels[10 * W + 45]], [1, 2, 0], "borders: land shared out, sea left alone");
	eq(labelOutlines(labels, W, H, 1).length, 1, "borders: one outline per realm");
}

// ---- Story prompts ----
{
	const dd = (s: string) => parseDate(s, g)!;
	const mk = (key: string, type: EntityType, extra: Record<string, unknown> = {}) =>
		({ key, path: "W/" + key, name: key, type, calendar: "gregorian", parents: [], children: [], partners: [], cultures: [], relations: [], relatedCultures: [], places: [], participants: [], parentCultures: [], ...extra }) as unknown as import("../src/types").Entity;
	const A = mk("A", "culture", { start: dd("1400"), relatedCultures: [{ ref: { key: "B", name: "B" }, kind: "rival" }] });
	const B = mk("B", "culture", { start: dd("1410") });
	const kid = mk("Kid", "person", { start: dd("1450") });
	const ents = [A, B, kid];
	const pi = { all: (t?: string) => ents.filter((e) => !t || e.type === t), get: (k: string) => ents.find((e) => e.key === k), children: () => [], partners: () => [], members: () => [], events: () => [], subPlacesOf: new Map() };
	const ps = storyPrompts(pi as never, undefined, (d) => String(g.fromDays(d).y), seeded(7), 10);
	eq(ps.some((p) => p.kind === "rivals") && ps.some((p) => p.kind === "age"), true, "story prompts from rivals and a coming of age");
}

// ---- Terrain and population ----
{
	const mountains = { poly: [[10, -10], [20, -10], [20, 10], [10, 10]] as [number, number][], factor: 3 };
	eq(terrainFactor([0, 0], [5, 0], [mountains]), 1, "terrain: open country");
	eq(terrainFactor([0, 0], [30, 0], [mountains]), 1.5, "terrain: a quarter of the way through mountains (3× slower) averages 1.5×");
	const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
	const around = { points: [[0, 0], [0, 15], [30, 15], [30, 0]] as [number, number][], kind: "road" };
	const j = planJourney([around], [0, 0], [30, 0], { dist, speed: () => 60, footSpeed: 30, join: 1, access: 2, slow: (a, b) => terrainFactor(a, b, [mountains]) });
	eq(j.legs.some((l) => l.kind === "road"), true, "journey goes round the mountains by road");
	const places = new Map<string, Record<string, unknown>>([["R", {}], ["A", { population: 1000 }], ["B", { population: 500 }], ["C", {}], ["D", { population: 250 }]]);
	const subs = new Map([["R", new Set(["A", "B", "C"])], ["C", new Set(["D"])]]);
	const pidx = { get: (k: string) => places.get(k) as never, subPlacesOf: subs };
	eq(totalPopulation(pidx, "R"), { total: 1750, counted: 3 }, "population adds up nested places");
	eq(totalPopulation(pidx, "A"), { total: 1000, counted: 1 }, "population: own figure wins");
	eq(totalPopulation({ get: () => ({}) as never, subPlacesOf: new Map() }, "X"), undefined, "population: unknown");
}

// ---- Coasts and roads from a map image ----
{
	const W = 200;
	const H = 140;
	const data = new Uint8ClampedArray(W * H * 4);
	const paint = (x: number, y: number, c: [number, number, number]) => {
		const i = (y * W + x) * 4;
		[data[i], data[i + 1], data[i + 2], data[i + 3]] = [...c, 255];
	};
	const sea: [number, number, number] = [70, 120, 170];
	const sand: [number, number, number] = [225, 205, 160];
	const road: [number, number, number] = [120, 70, 30];
	for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) paint(x, y, sea);
	// Wavy lines on the sea that must not count as land.
	for (let x = 0; x < W; x++) for (const y0 of [10, 125]) paint(x, y0 + Math.round(Math.sin(x / 4)), [200, 220, 235]);
	// An island (ellipse) and a small rock.
	for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (((x - 100) / 70) ** 2 + ((y - 70) / 45) ** 2 <= 1) paint(x, y, sand);
	for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) paint(10 + x, 60 + y, sand);
	// A river in the sea's colour running inland, 3 px wide: the coast mustn't run up it.
	for (let y = 100; y < 117; y++) for (let x = 99; x < 102; x++) paint(x, y, sea);
	// A frame line round the map, cutting the sea off from the image's edge.
	for (let x = 0; x < W; x++) for (const y of [3, H - 4]) paint(x, y, [60, 50, 40]);
	for (let y = 0; y < H; y++) for (const x of [3, W - 4]) paint(x, y, [60, 50, 40]);
	// A dashed road across the island, 2 px wide, 6 on and 4 off.
	for (let x = 50; x <= 150; x++) if ((x - 50) % 10 < 6) for (const y of [69, 70]) paint(x, y, road);
	const img = { data, width: W, height: H };
	eq(edgeColor(img), sea, "coast: the sea's colour comes from the image's edge");
	const coast = detectCoast(img, { tolerance: 14, smooth: 2, minIsland: 80 });
	eq(coast.rings.length, 1, "coast: one island; waves and the tiny rock are left out");
	const xs = coast.rings[0].map((p) => p[0]);
	eq([Math.round(Math.min(...xs)) <= 32, Math.round(Math.max(...xs)) >= 168], [true, true], "coast: the outline spans the island");
	eq(coast.share > 0.6 && coast.share < 0.8, true, "coast: about 3/4 of the image is sea");
	eq(coast.water[108 * W + 100], 0, "coast: a river in the sea's colour stays land");
	const clicked = detectCoast(img, { tolerance: 14, smooth: 2, minIsland: 20 }, [[5, 30]]);
	eq(clicked.rings.length, 2, "coast: with a lower island size, the rock is land too");
	const roads = detectLines(img, [100, 72], { tolerance: 16, gap: 6, minLength: 20, connected: true });
	eq(roads?.lines.length, 1, "roads: the dashed road is one line");
	const line = roads!.lines[0];
	const span = Math.abs(line[line.length - 1][0] - line[0][0]);
	eq(span > 90 && span < 110, true, "roads: it runs the length of the road");
	eq(line.every((p) => Math.abs(p[1] - 70) < 3), true, "roads: along the road's centre");
	// Following a bent road between two clicks: it keeps to the road instead of cutting the corner.
	{
		const W2 = 120;
		const H2 = 120;
		const d2 = new Uint8ClampedArray(W2 * H2 * 4);
		for (let i = 0; i < W2 * H2; i++) d2.set([225, 205, 160, 255], i * 4);
		const dot = (x: number, y: number) => d2.set([120, 70, 30, 255], (y * W2 + x) * 4);
		// An L-shaped dashed road: right along y=20, then down x=100.
		for (let x = 10; x <= 100; x++) if (x % 8 < 5) for (const y of [19, 20]) dot(x, y);
		for (let y = 20; y <= 110; y++) if (y % 8 < 5) for (const x of [99, 100]) dot(x, y);
		const im2 = { data: d2, width: W2, height: H2 };
		const picked = lineColorAt(im2, 30, 22);
		eq(picked?.color, [120, 70, 30], "trace: the road's colour is found next to the click");
		const path = traceBetween(im2, [10, 20], [100, 110], [120, 70, 30], 12);
		const corner = path.some((p) => Math.abs(p[0] - 100) < 4 && Math.abs(p[1] - 20) < 4);
		eq(corner, true, "trace: the path goes round the bend");
		eq(path.every((p) => Math.abs(p[1] - 20) < 4 || Math.abs(p[0] - 100) < 4), true, "trace: and stays on the road");
	}
	eq(detectLines(img, [100, 30], { tolerance: 16, gap: 6, minLength: 20, connected: true })?.lines.length ?? 0, 0, "roads: clicking plain land finds nothing");
}

// ---- Relationship kinds ----
{
	eq(relKind("Allies")?.key, "allies", "relations: names are matched loosely");
	eq(relKind("ally")?.key, "allies", "relations: singular works");
	eq(relKind("overlord")?.key, "liege", "relations: synonyms work");
	eq(relInverse("vassals"), "liege", "relations: vassals seen from the vassal is liege");
	eq(relInverse("rivals"), "rivals", "relations: rivals both ways");
	eq(relInverse("sworn-brother"), "sworn-brother", "relations: unknown kinds stay as written");
	eq(relLabel("mentor", true), "Students", "relations: label from the other side");
	eq([relTone("at war with"), relTone("pact"), relTone("trade")], ["hostile", "ally", "trade"], "relations: tone guessed from words");
	eq(presetKinds("culture").includes("trade-partners") && !presetKinds("culture").includes("students"), true, "relations: group presets");
	eq(presetKinds("person", "allies, rivals"), ["allies", "rivals"], "relations: presets from the setting");
eq(creatorTieKinds("person", presetKinds("person")).some((k) => ["siblings", "heirs", "successors", "students"].includes(k)), false, "relations: the creators do not ask for worked-out kinds");
eq(creatorTieKinds("person", presetKinds("person")).includes("relatives"), true, "relations: relatives is written by hand, so it is still asked");
eq(creatorTieKinds("person", presetKinds("person")).length < 20, true, "relations: a person's list in the creator stays short");
{
	const q = { ...parseQuickAdd("Anne", { find: () => undefined, isDate: () => false }), type: "person" as const, family: ["House Tudor"], culture: ["Welsh"], cultures: ["Odd Club"] };
	const w = fullWindowPrefill(q);
	eq([w.lists?.family, w.lists?.culture, w.lists?.cultures, w.cultures], [["House Tudor"], ["Welsh"], ["Odd Club"], ["Odd Club"]], "creator: the full window keeps the groups picked in the quick creator");
}
	eq(DEFAULT_FIELD_ALIASES.relations.includes("enemies") && !DEFAULT_FIELD_ALIASES.relations.includes("founded"), true, "relations: read as relations, but founded stays a date");
}

// ---- Calendars: leap years, weeks, festivals, moons, seasons ----
{
	const leap = new CustomCalendar({
		id: "t", name: "Test", epoch: 0, eras: [],
		months: [{ name: "One", days: 30 }, { name: "Midfeast", days: 2, intercalary: true }, { name: "Two", days: 30 }],
		weekdays: ["A", "B", "C", "D", "E"],
		leaps: [{ month: 2, every: 4, except: 100, unless: 400 }],
		moons: [{ name: "Selune", cycle: 10, offset: 0 }],
		seasons: [{ name: "Warm", month: 1, day: 10 }, { name: "Cold", month: 3, day: 1 }],
		holidays: [{ name: "Lantern Night", month: 3, day: 15 }, { name: "Jubilee", month: 1, day: 1, every: 5 }],
	});
	eq([leap.yearDays(3), leap.yearDays(4), leap.yearDays(100), leap.yearDays(400)], [62, 63, 62, 63], "calendar: leap days every 4, not every 100, but every 400");
	let ok = true;
	for (const y of [-401, -5, -1, 0, 1, 3, 4, 5, 99, 100, 101, 399, 400, 401, 1234]) {
		for (let m = 1; m <= 3; m++) for (const d of [1, leap.monthDays(y, m)]) {
			const back = leap.fromDays(leap.toDays(y, m, d));
			if (back.y !== y || back.m !== m || back.d !== d) ok = false;
		}
	}
	eq(ok, true, "calendar: every date converts to days and back, around leap years and before year 1");
	const odd = new CustomCalendar({ id: "o", name: "Odd", epoch: 0, eras: [], months: [{ name: "One", days: 10 }], weekdays: ["A"], leaps: [{ month: 1, every: 4, except: 6 }] });
	let total = 0;
	for (let y = 1; y < 40; y++) total += odd.yearDays(y);
	eq(odd.toDays(40, 1, 1) - odd.toDays(1, 1, 1), total, "calendar: a leap rule whose exception isn't a multiple still adds up");
	eq(leap.toDays(2, 1, 1) - leap.toDays(1, 1, 1), 62, "calendar: a common year is 62 days");
	eq(leap.weekdayOf(leap.toDays(1, 1, 1)), 0, "calendar: year 1 starts on the first weekday");
	eq(leap.weekdayOf(leap.toDays(1, 2, 1)), -1, "calendar: festival days are outside the week");
	// One has 30 days (6 weeks of 5), so Two starts on the first weekday again, festival days skipped.
	eq(leap.weekdayOf(leap.toDays(1, 3, 1)), 0, "calendar: festival days don't move the weekday");
	eq(leap.weekdayOf(leap.toDays(4, 3, 1)), leap.weekdayOf(leap.toDays(4, 1, 1)), "calendar: even with a leap festival day");
	eq(Math.round(moonPhase(leap.toDays(1, 1, 6), leap.moons[0]) * 100) / 100, 0.5, "calendar: moon full halfway through its cycle");
	eq(seasonOf(leap, leap.toDays(5, 1, 5))?.name, "Cold", "calendar: a season carries over the new year");
	eq(seasonOf(leap, leap.toDays(5, 1, 12))?.name, "Warm", "calendar: then the next one starts");
	eq(holidaysOn(leap, leap.toDays(7, 3, 15)).map((h) => h.name), ["Lantern Night"], "calendar: yearly holiday");
	eq([holidaysOn(leap, leap.toDays(10, 1, 1)).length, holidaysOn(leap, leap.toDays(11, 1, 1)).length], [1, 0], "calendar: holiday every 5 years");
	const g = reg.get("gregorian");
	eq(g.weekdays[g.weekdayOf(daysFromCivil(2026, 10, 27))], "Tuesday", "gregorian: weekday");
	eq(phaseName(moonPhase(daysFromCivil(2024, 4, 8), g.moons[0])), "New moon", "gregorian: the moon at the 2024 eclipse was new");
	eq(seasonOf(g, daysFromCivil(2026, 1, 5))?.name, "Winter", "gregorian: January is winter");
}

// ---- Calendar presets ----
{
	for (const p of CALENDAR_PRESETS) {
		const c = new CustomCalendar({ id: p.id, name: p.name, ...p.make() });
		const d = c.toDays(5, 2, 3);
		const back = c.fromDays(d);
		eq([back.y, back.m, back.d], [5, 2, 3], `calendar preset works: ${p.name}`);
	}
}

// ---- Fog of war ----
{
	const mk = (key: string, type: string, extra: Record<string, unknown> = {}) => ({ key, path: key, name: key, type, importance: 3, parents: [], adoptiveParents: [], places: [], participants: [], cultures: [], partners: [], relations: [], knows: [], knownBy: [], ...extra }) as never;
	const ref = (key: string) => ({ key, name: key, resolved: true });
	const d = (n: number) => ({ start: n, end: n, precision: "day", approx: false, calendar: "g", raw: "" });
	const ents = new Map<string, Record<string, unknown>>([
		["Ana", mk("Ana", "person", { parents: [ref("Mum")], cultures: [{ ref: ref("Guild"), from: d(10) }] })],
		["Mum", mk("Mum", "person")],
		["Guild", mk("Guild", "culture")],
		["Boss", mk("Boss", "person", { cultures: [{ ref: ref("Guild"), role: "Guild master" }] })],
		["Town", mk("Town", "place", { locatedIn: ref("Realm") })],
		["Realm", mk("Realm", "place")],
		["Fair", mk("Fair", "event", { start: d(5), participants: [ref("Ana"), ref("Bo")], places: [ref("Town")] })],
		["Bo", mk("Bo", "person")],
		["Secret", mk("Secret", "event", { start: d(1) })],
		["War", mk("War", "event", { start: d(50), importance: 5 })],
		["Far", mk("Far", "place")],
	]);
	const kidx = {
		all: (t?: string) => [...ents.values()].filter((e) => !t || e.type === t) as never[],
		get: (k: string) => ents.get(k) as never,
		children: (k: string) => (k === "Mum" ? ["Ana"] : []),
		partners: () => [],
		members: (k: string) => (k === "Guild" ? [{ key: "Boss", link: { ref: ref("Guild"), role: "Guild master" } }, { key: "Ana", link: { ref: ref("Guild") } }] : []),
		knowledgeOf: new Map([["Ana", [{ ref: ref("Secret"), from: d(30) }]]]),
		relationsOf: new Map(),
		scenes: [],
	};
	const all = knownTo(kidx as never, "Ana");
	eq(["Mum", "Guild", "Boss", "Fair", "Bo", "Town", "Realm", "Secret", "War"].every((k) => all.has(k)), true, "fog: family, group and leader, events and those there, places and their region, secrets, famous events");
	eq(all.has("Far"), false, "fog: not places she's never heard of");
	const early = knownTo(kidx as never, "Ana", { at: 20 });
	eq([early.has("Fair"), early.has("Guild"), early.has("Secret"), early.has("War")], [true, true, false, false], "fog: by a date, only what she'd learned by then");
}

// ---- Website page names ----
{
	const taken = new Set<string>(["index.html"]);
	eq([pageName({ name: "Élise d'Arc", path: "a" }, taken), pageName({ name: "Elise d Arc", path: "b" }, taken), pageName({ name: "Index", path: "c" }, taken), pageName({ name: "???", path: "d" }, taken)], ["elise-d-arc.html", "elise-d-arc-2.html", "index-2.html", "note.html"], "website: page names are readable, unique and safe");
}

// ---- Huge map images ----
{
	const [w, h] = cappedSize(16192, 14696);
	eq([w * h <= MAX_PIXELS, Math.abs(w / h - 16192 / 14696) < 0.01, cappedSize(2000, 1000).join("x")], [true, true, "2000x1000"], "big image: capped to the budget, same shape; small ones untouched");
	const p = { width: 16000, height: 8000, levels: [8000, 4000, 2000, 1000].map((x) => ({ src: null as never, width: x, height: x / 2 })) };
	eq([levelFor(p, 0.4).width, levelFor(p, 0.2).width, levelFor(p, 0.01).width, levelFor(p, 2).width], [8000, 4000, 1000, 8000], "big image: the smallest copy that's sharp enough, else the largest");
	eq([piecesIn(0, 0, 100, 100, 4, 3).join(), piecesIn(1000, 1000, 100, 100, 4, 3).join(), piecesIn(3000, 2000, 5000, 5000, 4, 3).join(), piecesIn(1024, 0, 1024, 10, 4, 3).join()], ["0", "0,1,4,5", "6,7,10,11", "1"], "big image: the pieces a view needs, edges included");
}
// ---- Lands within a realm ----
eq(["Province", "Duchy", "Region_Medium", "Realm", "Nation_United_States"].map((t) => typeFromTag(t, "")), ["place", "place", null, "culture", null], "tags: provinces and duchies are places; realms are groups");
// ---- Realms: who holds what, under whom ----
{
	const ref = (key: string, resolved = true) => ({ key, name: key.replace(/^\?/, "").split("/").pop()!.replace(/\.md$/, ""), resolved });
	const mk = (path: string, type: string, extra: Record<string, unknown> = {}) => {
		const name = path.split("/").pop()!.replace(/\.md$/, "");
		return { key: path, path, name, type, folder: path.slice(0, path.lastIndexOf("/")), tags: [], props: {}, cultures: [], relations: [], parentCultures: [], places: [], territories: [], ...extra } as never;
	};
	const ents: Record<string, unknown>[] = [
		mk("W/United States/United States.md", "culture", { tags: ["Realm", "Region_Huge"], places: [ref("W/North America/North America.md"), ref("W/Washington.md")], props: { seat: "[[Washington]]" }, relations: [{ ref: ref("W/James.md"), kind: "ruler" }] }),
		mk("W/United States/California/California.md", "place", { tags: ["Province", "Nation_United_States"], locatedIn: ref("W/North America/North America.md"), relations: [{ ref: ref("W/James.md"), kind: "lord" }] }),
		mk("W/United States/California/Los Angeles County/Los Angeles County.md", "place", { tags: ["Region_Small"], locatedIn: ref("W/North America/North America.md") }),
		mk("W/United States/California/Orange County/Orange County.md", "place", { tags: ["Province", "Region_Small"], locatedIn: ref("W/United States/California/California.md"), relations: [{ ref: ref("?lena ortiz", false), kind: "lord" }], cultures: [{ ref: ref("?house ortiz", false) }] }),
		mk("W/North America/North America.md", "culture", { tags: ["Realm"] }),
		mk("W/Washington.md", "place", { tags: ["City"] }),
		mk("W/James.md", "person", { cultures: [{ ref: ref("W/House Whitmore.md") }] }),
		mk("W/House Whitmore.md", "culture", { tags: ["Family"] }),
	];
	const src = { all: () => ents as never[], get: (k?: string) => ents.find((e) => e.key === k) as never, findByName: (n: string) => ents.find((e) => e.name === n) as never };
	const tree = realmTree(src, (c) => (c.tags as string[]).includes("Family"));
	const name = (k?: string) => (k ? k.split("/").pop()!.replace(/\.md$/, "") : "");
	eq(chainOf(tree, "W/United States/California/Los Angeles County/Los Angeles County.md").map(name), ["North America", "Los Angeles County"], "realms: located-in a realm comes before the folder note (the fixed order; it used to be the folder)");
	eq(name(tree.nodes.get("W/United States/California/Orange County/Orange County.md")?.under), "California", "realms: an explicit location that fits wins");
	const nelian = tree.nodes.get("W/United States/California/Orange County/Orange County.md")!;
	eq([nelian.holder?.name, nelian.house?.name, nelian.ruler?.name], ["lena ortiz", "house ortiz", "James"], "realms: holder and house without notes yet, ruler from the top");
	eq([nelian.ownRuler?.name, tree.nodes.get("W/United States/United States.md")!.ownRuler?.name], [undefined, "James"], "realms: a ruler from the realm above isn't the realm's own (so it isn't shown as its Ruler)");
	eq([tree.nodes.get("W/United States/California/California.md")!.house?.name, tree.nodes.has("W/House Whitmore.md")], ["House Whitmore", false], "realms: house from the holder; houses aren't titles");
	eq(holdingsOf(tree, "W/James.md").map(name), ["United States", "California"], "realms: what a person holds, largest first");
	eq([rankOf(ents[0] as never), rankOf(ents[1] as never), rankOf(ents[2] as never)], [1.6, 3, 9], "realms: tiers from tags, sized by Region_Huge/Small, not by Nation_X (a bare Region_Small is geography)");
	eq([natureOf(ents[0] as never), natureOf(ents[2] as never), regionRankOf(ents[2] as never)], ["realm", "region", 3.5], "realms: #Realm with #Region_Huge is a realm; #Region_Small alone is a region");
}
// ---- Loose ends: house members have family; one person written twice ----
{
	const mk = (path: string, type: string, extra: Record<string, unknown> = {}) => {
		const name = path.split("/").pop()!.replace(/\.md$/, "");
		return { key: path, path, name, type, folder: "", tags: [], props: {}, cultures: [], relations: [], parentCultures: [], places: [], territories: [], routes: [], parents: [], children: [], participants: [], relatedCultures: [], childCultures: [], knows: [], knownBy: [], ...extra } as never;
	};
	const house = mk("House Whitmore.md", "culture", { tags: ["Family"] });
	const ents = [
		house,
		mk("Carl Whitmore.md", "person", { cultures: [{ ref: { key: "House Whitmore.md", name: "House Whitmore", resolved: true } }] }),
		mk("James II Whitmore.md", "person", { props: { aliases: ["James II", "King James II"] } }),
		mk("King James II.md", "person", { props: { aliases: ["James II"] } }),
		mk("Lone.md", "person"),
	];
	const idx = { all: (t?: string) => (ents as { type: string }[]).filter((e) => !t || e.type === t) as never[], get: (k: string) => ents.find((e) => (e as { key: string }).key === k) as never, children: () => [], partners: () => [], events: () => [], members: () => [], subPlacesOf: new Map() };
	const found = findOrphans(idx as never, () => 1);
	const has = (name: string, problem: string) => found.some((o) => o.e.name === name && o.problem === problem);
	eq([has("Carl Whitmore", "no-family"), has("Lone", "no-family")], [false, true], "loose ends: a house member has a family");
	eq([has("King James II", "duplicate"), has("James II Whitmore", "duplicate"), has("Lone", "duplicate")], [true, true, false], "loose ends: two notes sharing a name are flagged as duplicates");
}
// ---- Importing borders from a coloured map ----
{
	const w = 120;
	const h = 80;
	const data = new Uint8ClampedArray(w * h * 4);
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const i = (y * w + x) * 4;
			// White paper round the edge, a red realm on the left, a blue one on the right, a black border between.
			const edge = x < 5 || y < 5 || x >= w - 5 || y >= h - 5;
			const rgb = edge ? [250, 250, 250] : x === 60 ? [10, 10, 10] : x < 60 ? [200, 40, 40] : [40, 70, 200];
			data.set([...rgb, 255], i);
		}
	}
	const found = findColourAreas({ data, width: w, height: h }, 2);
	const kinds = found.map((a) => (a.rgb[0] > a.rgb[2] ? "red" : "blue")).sort();
	eq(kinds, ["blue", "red"], "colour import: the two realms are found, not the paper or the border");
	const red = found.find((a) => a.rgb[0] > a.rgb[2])!;
	const xs = red.rings[0].map((p) => p[0]);
	eq([Math.min(...xs) <= 12, Math.max(...xs) >= 110 && Math.max(...xs) <= 124], [true, true], "colour import: outlines are scaled up to the full picture");
}
// ---- Holders over time; lands changing hands ----
{
	const d = (n: number) => ({ start: n, end: n, precision: "year" }) as never;
	const ref = (key: string) => ({ key, name: key.replace(/\.md$/, ""), resolved: true });
	const mk = (path: string, type: string, extra: Record<string, unknown> = {}) => ({ key: path, path, name: path.replace(/\.md$/, ""), type, folder: "", tags: [], props: {}, cultures: [], relations: [], parentCultures: [], places: [], territories: [], ...extra }) as never;
	const ents = [
		mk("United States.md", "culture", { tags: ["Realm"] }),
		mk("Mexico.md", "culture", { tags: ["Realm"] }),
		mk("Los Angeles County.md", "place", { tags: ["Title", "County"], holders: [{ ref: ref("William.md"), from: d(100), to: d(199) }, { ref: ref("Henry.md"), from: d(200) }] }),
		mk("War.md", "event", { start: d(150), transfers: [{ land: ref("Los Angeles County.md"), from: ref("United States.md"), to: ref("Mexico.md") }] }),
	];
	const src = { all: () => ents as never[], get: (k?: string) => ents.find((e) => (e as { key: string }).key === k) as never, findByName: (n: string) => ents.find((e) => (e as { name: string }).name === n) as never };
	const at = (day?: number) => realmTree(src, () => false, day).nodes.get("Los Angeles County.md")!;
	eq([at(120).under, at(160).under, at(undefined).under], ["United States.md", "Mexico.md", "Mexico.md"], "transfers: a land answers to the old realm before the war and the new one after");
	eq([at(120).holder?.name, at(250).holder?.name, at(undefined).holder?.name, at(50).holder], ["William", "Henry", "Henry", undefined], "holders: who held it on the day; now; nobody before the first");
}
// ---- Welding borders (index/weld.ts) ----
{
	// Two squares side by side with 6px between their borders, the smaller one drawn with an extra corner and a spike.
	const big: [number, number][] = [[0, 0], [1000, 0], [1000, 500], [1000, 1000], [0, 1000]];
	const small: [number, number][] = [[1006, 100], [1006, 500], [1006.1, 500], [1006, 900], [2000, 900], [2000, 100], [1006, 300], [1006, 100.2]];
	const out = weldBorders([{ id: "big", ring: big }, { id: "small", ring: small }], 12);
	const ring = out.get("small")!;
	eq(ring.filter((p) => p[0] > 990 && p[0] < 1007).every((p) => p[0] === 1000), true, "weld: the smaller land's border lands on the bigger one's");
	eq(out.get("big"), big, "weld: the bigger land stays as it is");
	eq(ring.some((p, i) => ring.slice(i + 1).some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.25)), false, "weld: no corners left on top of each other");
	const far = weldBorders([{ id: "a", ring: big }, { id: "b", ring: big.map(([x, y]) => [x + 1500, y] as [number, number]) }], 12);
	eq(far.get("b")![0], [1500, 0], "weld: borders further apart than the reach are left alone");
}
// ---- A land ranks below the one it is under ----
{
	const ref = (key: string) => ({ key, name: key.replace(/\.md$/, ""), resolved: true });
	const mk = (path: string, type: string, extra: Record<string, unknown> = {}) => ({ key: path, path, name: path.replace(/\.md$/, ""), type, folder: "", tags: [], props: {}, cultures: [], relations: [], parentCultures: [], places: [], territories: [], ...extra }) as never;
	const ents = [mk("Kingdom.md", "culture", { tags: ["Realm"] }), mk("Realm.md", "culture", { tags: ["Realm"], parentCultures: [ref("Kingdom.md")] }), mk("Duchy.md", "place", { tags: ["Province"], locatedIn: ref("Kingdom.md") })];
	const src = { all: () => ents as never[], get: (k?: string) => ents.find((e) => (e as { key: string }).key === k) as never, findByName: (n: string) => ents.find((e) => (e as { name: string }).name === n) as never };
	const tree = realmTree(src, () => false);
	eq(["Kingdom.md", "Realm.md", "Duchy.md"].map((k) => [tree.nodes.get(k)!.under?.replace(".md", ""), tree.nodes.get(k)!.rank]), [[undefined, 2], ["Kingdom", 3], ["Kingdom", 3]], "ranks: a realm under a kingdom is a duchy; a province already is one");
}
// ---- A people with land is not a realm unless it says it is sovereign ----
{
	const mk = (path: string, type: string, extra: Record<string, unknown> = {}) => ({ key: path, path, name: path.replace(/\.md$/, ""), type, folder: "", tags: [], props: {}, cultures: [], relations: [], parentCultures: [], places: [], territories: [{}], ...extra }) as never;
	const ents = [mk("Elves.md", "culture", { category: "race", tags: [] }), mk("Valley Folk.md", "culture", { category: "culture", parentCultures: [{ key: "Elves.md", name: "Elves", resolved: true }] }), mk("Hill Folk.md", "culture", { category: "culture", props: { sovereign: true } })];
	const src = { all: () => ents as never[], get: (k?: string) => ents.find((e) => (e as { key: string }).key === k) as never, findByName: (n: string) => ents.find((e) => (e as { name: string }).name === n) as never };
	const t = realmTree(src, () => false);
	eq(["Elves.md", "Valley Folk.md", "Hill Folk.md"].map((k) => t.nodes.get(k)?.nature), ["region", "region", "realm"], "a race or culture with land is a region unless it says sovereign: true");
	eq([t.nodes.get("Valley Folk.md")?.under, t.nodes.get("Valley Folk.md")?.nature], ["Elves.md", "region"], "a culture sits inside its race as an area, not as a vassal");
}
// ---- Ranks over time ----
{
	const d = (n: number) => ({ start: n, end: n, precision: "year" }) as never;
	const spans = [{ name: "Duchy", to: d(1065) }, { name: "Kingdom", from: d(1066) }] as never;
	eq([valueAt(spans, 1000), valueAt(spans, 1100), valueAt(spans, undefined), valueAt(undefined, 5)], ["Duchy", "Kingdom", "Kingdom", undefined], "dated values: the span on the day; the open one with no day");
	const mk = (path: string, type: string, extra: Record<string, unknown> = {}) => ({ key: path, path, name: path.replace(/\.md$/, ""), type, folder: "", tags: [], props: {}, cultures: [], relations: [], parentCultures: [], places: [], territories: [], ...extra }) as never;
	const ents = [mk("Wessex.md", "culture", { tags: ["Duchy"], ranks: spans })];
	const src = { all: () => ents as never[], get: (k?: string) => ents.find((e) => (e as { key: string }).key === k) as never, findByName: (n: string) => ents.find((e) => (e as { name: string }).name === n) as never };
	eq([1000, 1100].map((day) => realmTree(src, () => false, day).nodes.get("Wessex.md")?.rank), [3, 2], "ranks: a realm is a duchy, then a kingdom, by the day");
}
// ---- Succession, merger and offshoot ----
{
	const d = (n: number) => ({ start: n, end: n, precision: "year" }) as never;
	const ref = (key: string) => ({ key, name: key.replace(/\.md$/, ""), resolved: true });
	const mk = (path: string, type: string, extra: Record<string, unknown> = {}) => ({ key: path, path, name: path.replace(/\.md$/, ""), type, folder: "", tags: [], props: {}, cultures: [], relations: [], parentCultures: [], places: [], territories: [], ...extra }) as never;
	const treeOf = (ents: never[], at?: number) => {
		const src = { all: () => ents, get: (k?: string) => ents.find((e) => (e as { key: string }).key === k) as never, findByName: (n: string) => ents.find((e) => (e as { name: string }).name === n) as never };
		return realmTree(src, () => false, at);
	};
	const under = (t: ReturnType<typeof treeOf>, k: string) => t.nodes.get(k)?.under;
	// Wessex ends in 900, England begins in 900 (parent-cultures, dates only): a succession. Kent was Wessex's vassal.
	const ents = [
		mk("Wessex.md", "culture", { tags: ["Kingdom"], start: d(500), end: d(900) }),
		mk("England.md", "culture", { tags: ["Kingdom"], start: d(900), parentCultures: [ref("Wessex.md")] }),
		mk("Kent.md", "culture", { tags: ["Duchy"], props: { under: "[[Wessex]]" } }),
	];
	eq([under(treeOf(ents, 800), "Kent.md"), under(treeOf(ents, 950), "Kent.md"), under(treeOf(ents, 950), "England.md")], ["Wessex.md", "England.md", undefined], "succession: vassals pass to the successor on its date, and it is not under what it replaced");
	// An offshoot: the parent goes on, so it stays over the child.
	const off = [mk("England.md", "culture", { tags: ["Kingdom"], start: d(500) }), mk("Colonies.md", "culture", { tags: ["Duchy"], start: d(1600), parentCultures: [ref("England.md")] })];
	eq(under(treeOf(off, 1700), "Colonies.md"), "England.md", "offshoot: the parent that goes on stays over it");
	// Written outright, and a merger: two predecessors hand over their vassals.
	const merge = [
		mk("North.md", "culture", { tags: ["Kingdom"] }),
		mk("South.md", "culture", { tags: ["Kingdom"] }),
		mk("Union.md", "culture", { tags: ["Kingdom"], props: { predecessors: ["[[North]]", "[[South]]"] } }),
		mk("A.md", "culture", { tags: ["Duchy"], props: { under: "[[North]]" } }),
		mk("B.md", "culture", { tags: ["Duchy"], props: { under: "[[South]]" } }),
	];
	// `inherits:` names what passes on: lands only leaves the vassals where they were; vassals hands them over. Parents with no end date count once it is said.
	const opt = (inherits: string[]) => treeOf([
		mk("North.md", "culture", { tags: ["Kingdom"] }),
		mk("Union.md", "culture", { tags: ["Kingdom"], start: d(900), parentCultures: [ref("North.md")], props: { inherits } }),
		mk("A.md", "culture", { tags: ["Duchy"], props: { under: "[[North]]" } }),
	], 950);
	eq([under(opt(["lands"]), "A.md"), under(opt(["vassals"]), "A.md")], ["North.md", "Union.md"], "inherits: only the named options pass on");
	const m = treeOf(merge);
	eq([under(m, "A.md"), under(m, "B.md")], ["Union.md", "Union.md"], "merger: both predecessors' vassals go to the successor");
	// `descent:` says it outright. "continues" with an undated parent that goes on: still a succession (vassals pass, not under it).
	const said = (descent: string | undefined, parentEnd?: number) => treeOf([
		mk("Wessex.md", "culture", { tags: ["Kingdom"], start: d(500), ...(parentEnd ? { end: d(parentEnd) } : {}) }),
		mk("England.md", "culture", { tags: ["Kingdom"], start: d(900), parentCultures: [ref("Wessex.md")], props: descent ? { descent } : {} }),
		mk("Kent.md", "culture", { tags: ["Duchy"], props: { under: "[[Wessex]]" } }),
	], 950);
	eq([under(said("continues"), "Kent.md"), under(said("continues"), "England.md")], ["England.md", undefined], "descent continues: takes over the vassals even with no dates saying so");
	// "splits off" with a parent that ended before it began: the old guess (a succession) is overruled.
	eq(under(said("splits off", 900), "Kent.md"), "Wessex.md", "descent splits off: no takeover, whatever the dates say");
	// An old note with no `descent:` keeps the guess from the dates.
	eq([under(said(undefined, 900), "Kent.md"), under(said(undefined), "England.md")], ["England.md", "Wessex.md"], "descent unset: guessed from the dates, as before");
	// Two parents that it continues: a merger, both hand over.
	const two = treeOf([
		mk("North.md", "culture", { tags: ["Kingdom"] }),
		mk("South.md", "culture", { tags: ["Kingdom"] }),
		mk("Union.md", "culture", { tags: ["Kingdom"], parentCultures: [ref("North.md"), ref("South.md")], props: { descent: "continues" } }),
		mk("A.md", "culture", { tags: ["Duchy"], props: { under: "[[North]]" } }),
		mk("B.md", "culture", { tags: ["Duchy"], props: { under: "[[South]]" } }),
	]);
	eq([under(two, "A.md"), under(two, "B.md")], ["Union.md", "Union.md"], "descent continues from two parents: a merger");
	const find = (ents: never[]) => (n: string) => ents.find((e) => (e as { name: string }).name === n) as never;
	const pair = (props: Record<string, unknown>, parentEnd?: number) => [mk("Wessex.md", "culture", { start: d(500), ...(parentEnd ? { end: d(parentEnd) } : {}) }), mk("England.md", "culture", { start: d(900), parentCultures: [ref("Wessex.md")], props })] as never[];
	const p1 = pair({}, 900);
	const p2 = pair({});
	const p3 = pair({ descent: "offshoot" }, 900);
	eq([descentOf(p1[1], find(p1)), descentOf(p2[1], find(p2)), descentOf(p3[1], find(p3)), descentOf(p1[0], find(p1)), descentKind("Splits off")], [{ kind: "continues", guessed: true }, { kind: "splits-off", guessed: true }, { kind: "splits-off", guessed: false }, undefined, "splits-off"], "descent: guessed from the dates until written; a society with no parents has none");
}
// ---- A lord's `vassals:` list is read as the vassal's "answers to" ----
{
	const mk = (path: string, type: string, extra: Record<string, unknown> = {}) => ({ key: path, path, name: path.replace(/\.md$/, ""), type, folder: "", tags: [], props: {}, cultures: [], relations: [], parentCultures: [], places: [], territories: [], ...extra }) as never;
	const d = (n: number) => ({ start: n, end: n, precision: "year" }) as never;
	// The index's two-sided ties: "vassals" on a lord is "liege" on the vassal.
	const liege = (vassal: string, lord: string, extra: Record<string, unknown> = {}) => [vassal, [{ kind: "liege", ref: { key: lord, name: lord.replace(/\.md$/, ""), resolved: true }, ...extra }]] as const;
	const run = (ents: never[], ties: (readonly [string, unknown[]])[], at?: number) => {
		const src = { all: () => ents, get: (k?: string) => ents.find((e) => (e as { key: string }).key === k) as never, findByName: (n: string) => ents.find((e) => (e as { name: string }).name === n) as never, relationsOf: new Map(ties as never) as never };
		return realmTree(src, () => false, at);
	};
	const lord = run([mk("England.md", "culture", { tags: ["Kingdom"] }), mk("Wales.md", "culture", { tags: ["Duchy"] })], [liege("Wales.md", "England.md")]);
	eq([lord.nodes.get("Wales.md")?.under, lord.nodes.get("Wales.md")?.source], ["England.md", "liege"], "a lord's vassals: tie puts the vassal under it");
	const alias = run([mk("England.md", "culture", { tags: ["Kingdom"] }), mk("Wales.md", "culture", { tags: ["Duchy"] })], [[ "Wales.md", [{ kind: "overlord", ref: { key: "England.md", name: "England", resolved: true } }] ]]);
	eq(alias.nodes.get("Wales.md")?.under, "England.md", "overlord: counts as liege:");
	const dated = (at: number) => run([mk("England.md", "culture", { tags: ["Kingdom"] }), mk("Wales.md", "culture", { tags: ["Duchy"] })], [liege("Wales.md", "England.md", { from: d(100) })], at).nodes.get("Wales.md")?.under;
	eq([dated(50), dated(150)], [undefined, "England.md"], "a dated vassal tie counts only from its date");
	const clash = run([mk("England.md", "culture", { tags: ["Kingdom"] }), mk("France.md", "culture", { tags: ["Kingdom"] }), mk("Wales.md", "culture", { tags: ["Duchy"], props: { under: "[[France]]" } })], [liege("Wales.md", "England.md")]);
	eq([clash.nodes.get("Wales.md")?.under, clash.nodes.get("Wales.md")?.others?.map((o) => o.key)], ["France.md", ["England.md"]], "vassals: against the vassal's own under: shows as a conflict, the vassal's own word wins");
}
// ---- A defunct predecessor does not stand over its successor ----
{
	const d = (n: number) => ({ start: n, end: n, precision: "year" }) as never;
	const ref = (key: string) => ({ key, name: key.replace(/\.md$/, ""), resolved: true });
	const mk = (path: string, type: string, extra: Record<string, unknown> = {}) => ({ key: path, path, name: path.replace(/\.md$/, ""), type, folder: "", tags: [], props: {}, cultures: [], relations: [], parentCultures: [], places: [], territories: [], ...extra }) as never;
	const ents = [
		mk("Old Kingdom.md", "culture", { tags: ["Realm"], start: d(10), end: d(100) }),
		mk("Still Standing.md", "culture", { tags: ["Realm"] }),
		mk("Modern State.md", "culture", { tags: ["Realm"], start: d(50), parentCultures: [ref("Old Kingdom.md"), ref("Still Standing.md")] }),
	];
	const src = { all: () => ents as never[], get: (k?: string) => ents.find((e) => (e as { key: string }).key === k) as never, findByName: (n: string) => ents.find((e) => (e as { name: string }).name === n) as never };
	const under = (day?: number) => realmTree(src, () => false, day).nodes.get("Modern State.md")?.under;
	eq([under(80), under(150), under(undefined)], ["Old Kingdom.md", "Still Standing.md", "Still Standing.md"], "realms: a predecessor stands over its successor only while it exists; one still standing keeps doing so");
}
// ---- Where things sit: who a land answers to, and why (spec 5.1 and 12) ----
{
	const d = (n: number) => ({ start: n, end: n, precision: "year" }) as never;
	const ref = (key: string) => ({ key, name: key.split("/").pop()!.replace(/\.md$/, ""), resolved: true });
	const mk = (path: string, type: string, extra: Record<string, unknown> = {}) => {
		const name = path.split("/").pop()!.replace(/\.md$/, "");
		return { key: path, path, name, type, folder: path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "", tags: [], props: {}, cultures: [], relations: [], parentCultures: [], places: [], territories: [], ...extra } as never;
	};
	const treeOf = (ents: Record<string, unknown>[], at?: number) => {
		const src = { all: () => ents as never[], get: (k?: string) => ents.find((e) => e.key === k) as never, findByName: (n: string) => ents.find((e) => e.name === n) as never };
		return realmTree(src, () => false, at);
	};
	const name = (k?: string) => (k ? k.split("/").pop()!.replace(/\.md$/, "") : "");
	const at = (ents: Record<string, unknown>[], key: string, day?: number) => {
		const n = treeOf(ents, day).nodes.get(key)!;
		return `${name(n.under)}:${n.source ?? ""}`;
	};

	// `liege:` on a group is read as `under:` (the New group form wrote it, and the tree ignored it).
	const lg = [mk("England.md", "culture", { tags: ["Kingdom"] }), mk("Wales.md", "culture", { tags: ["Duchy"], props: { liege: "[[England]]" } })];
	eq(at(lg, "Wales.md"), "England:liege", "where things sit: a group's liege: puts it under that realm");

	// Ownership over time (5.1): the latest transfer on or before the day; before the first, under: if the first from agrees.
	const realms = ["Tudor England", "Mexico", "Spain", "Burgundy"].map((n) => mk(`${n}.md`, "culture", { tags: ["Kingdom"] }));
	const war = (day: number, from?: string, to?: string) => mk(`War ${day}.md`, "event", { start: d(day), transfers: [{ land: ref("Calais.md"), from: from ? ref(`${from}.md`) : undefined, to: to ? ref(`${to}.md`) : undefined }] });
	const calais = (under?: string) => mk("Calais.md", "place", { tags: ["County"], props: under ? { under: `[[${under}]]` } : {} });
	const v1 = [...realms, calais("Tudor England"), war(100, "Tudor England", "Mexico"), war(200, "Mexico", "Spain")];
	eq([at(v1, "Calais.md", 50), at(v1, "Calais.md", 150), at(v1, "Calais.md", 250)], ["Tudor England:under", "Mexico:transfer", "Spain:transfer"], "ownership: before, between and after the transfers");
	eq(at(v1, "Calais.md"), "Spain:transfer", "ownership: no date means now, the last transfer's to, even over under:");
	const v2 = [...realms, calais("Tudor England"), war(100, "Burgundy", "Mexico")];
	eq(at(v2, "Calais.md", 50), "Burgundy:transfer", "ownership: before the first transfer, a from that disagrees with under: wins");
	const v3 = [...realms, calais("Tudor England"), war(100, undefined, "Mexico")];
	eq([at(v3, "Calais.md", 50), at(v3, "Calais.md", 150)], ["Tudor England:under", "Mexico:transfer"], "ownership: an empty from keeps under: before the first transfer");
	const v4 = [...realms, calais("Tudor England"), war(100, "Tudor England", undefined)];
	eq([at(v4, "Calais.md", 50), at(v4, "Calais.md")], ["Tudor England:under", ":"], "ownership: an empty to makes it independent from then on");

	// A fixed order: written under:, then located-in (a realm), then a belonging tag, then the folder note, then location:/allegiance.
	const order = [
		mk("W/England/England.md", "culture", { tags: ["Kingdom"] }),
		mk("W/England/Kent/Kent.md", "place", { tags: ["Duchy"] }),
		mk("W/Mexico.md", "culture", { tags: ["Kingdom"] }),
		mk("W/North America.md", "place", { tags: ["Continent"] }),
		mk("W/England/Kent/Dover.md", "place", { tags: ["County"] }),
		mk("W/England/Kent/Canterbury.md", "place", { tags: ["County", "Group_Kingdom_Mexico"] }),
		mk("W/England/Kent/Rochester.md", "place", { tags: ["County"], locatedIn: ref("W/Mexico.md") }),
		mk("W/England/Kent/Deal.md", "place", { tags: ["County"], locatedIn: ref("W/North America.md") }),
		mk("W/England/Kent/Hythe.md", "place", { tags: ["County"], props: { under: "[[Mexico]]" }, locatedIn: ref("W/England/England.md") }),
		mk("W/Sandwich.md", "place", { tags: ["County"], cultures: [{ ref: ref("W/Mexico.md") }] }),
	];
	const key = (n: string) => (order as { key: string; name: string }[]).find((e) => e.name === n)!.key;
	eq(["Dover", "Canterbury", "Rochester", "Deal", "Hythe", "Sandwich"].map((n) => at(order, key(n))), ["Kent:folder", "Mexico:tag", "Mexico:located-in", "Kent:folder", "Mexico:under", "Mexico:other"], "where things sit: the first source with an answer wins, a region is never a liege");
	const small = [mk("W/Kent.md", "place", { tags: ["Duchy"] }), mk("W/Dover.md", "place", { tags: ["County"] }), mk("W/Kent2/Kent2.md", "place", { tags: ["Duchy"], locatedIn: ref("W/Dover.md") })];
	eq(at(small, "W/Kent2/Kent2.md"), ":", "where things sit: a liege is never a smaller tier");
	const conflicts = underConflicts(treeOf(order)).map((c) => `${name(c.key)}: ${name(c.under)} (${c.source}) / ${name(c.other)} (${c.otherSource})`);
	eq(conflicts.sort(), ["Canterbury: Mexico (tag) / Kent (folder)", "Hythe: Mexico (under) / England (located-in)", "Hythe: Mexico (under) / Kent (folder)", "Rochester: Mexico (located-in) / Kent (folder)"], "where things sit: sources that disagree are listed; one above or below the answer agrees");
	const loop = [mk("A.md", "culture", { tags: ["Kingdom"], props: { under: "[[B]]" } }), mk("B.md", "culture", { tags: ["Kingdom"], props: { under: "[[A]]" } })];
	eq([at(loop, "A.md"), at(loop, "B.md")].filter((x) => x === ":").length, 1, "where things sit: a loop is broken by dropping one link");
	eq([DEFAULT_TIER_WORDS.county, DEFAULT_REGION_WORDS.island, PLACE_ORDER.findIndex((l) => l.includes("county")), PLACE_ORDER.length], [LAND_RANKS.county.tier, LAND_RANKS.island.region, LAND_RANKS.county.place, 12], "rank table: the realm tiers, region levels and place order all read one table");
	// A kind bigger as a realm is never smaller as a place (a district sits below a city in both, Oli_G 2026-12-04).
	const both = Object.entries(LAND_RANKS).filter(([, r]) => r.tier !== undefined && r.place !== undefined);
	const flips = both.flatMap(([a, ra]) => both.filter(([, rb]) => ra.tier! < rb.tier! && ra.place! > rb.place!).map(([b]) => `${a}/${b}`));
	eq(flips, [], "rank table: tier and place order never disagree");
	eq(DEFAULT_TIER_WORDS.district >= DEFAULT_TIER_WORDS.city, true, "rank table: a district is no bigger than a city, so it can answer to one");
}
// ---- Names over time ----
{
	const g = new CalendarRegistry([], "gregorian").get("gregorian");
	const names = readNames([{ name: "New Amsterdam", to: "1663" }, "New York (1664 – 1897)", "Greater New York: from 1898"], g)!;
	const e = { name: "New York", names } as never;
	const day = (y: number) => g.toDays(y, 6, 1);
	eq([nameAt(e, day(1650)), nameAt(e, day(1800)), nameAt(e, day(1950)), nameAt(e, undefined)], ["New Amsterdam", "New York", "Greater New York", "New York"], "names: the name for a date, and the note's own without one");
	eq(renamings(e).map((r) => `${r.before ?? ""}>${r.name}`), ["New Amsterdam>New York", "New York>Greater New York"], "names: each renaming with the name before it");
}
{
	const g = new CalendarRegistry([], "gregorian").get("gregorian");
	eq(readNames(["Gate to the North", "Charles (the Bold)", "Old Gate until 1500"], g)!.map((n) => n.name), ["Gate to the North", "Charles (the Bold)", "Old Gate"], "names: from/to/brackets only split off a date");
}
// ---- Splitting an area along a line ----
{
	const sq: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10]];
	const parts = splitRing(sq, [[5, -2], [5, 12]]);
	eq(parts ? parts.map((r) => Math.round(ringArea(r))) : null, [50, 50], "split: a square cut down the middle makes two halves");
	const bent = splitRing(sq, [[-1, 3], [4, 3], [4, 11]]);
	eq(bent ? bent.map((r) => Math.round(ringArea(r))).sort((a, b) => a - b) : null, [28, 72], "split: a bent cut keeps its corner");
	eq(splitRing(sq, [[2, 2], [3, 3]]), null, "split: a line that never leaves the area cuts nothing");
	eq([inRing([5, 5], sq), inRing([11, 5], sq)], [true, false], "split: inside and outside");
}
// ---- Regions are geography: they hold realms' land but rule nothing ----
{
	const mk = (path: string, type: string, extra: Record<string, unknown> = {}) => {
		const name = path.split("/").pop()!.replace(/\.md$/, "");
		return { key: path, path, name, type, folder: path.slice(0, path.lastIndexOf("/")), tags: [], props: {}, cultures: [], relations: [], parentCultures: [], places: [], territories: [], ...extra } as never;
	};
	const ents: Record<string, unknown>[] = [
		mk("K/The Americas/The Americas.md", "place", { tags: ["Region", "Region_Gigantic"] }),
		mk("K/The Americas/North America/North America.md", "place", { tags: ["Region", "Region_Enormous"] }),
		mk("K/The Americas/North America/United States/United States.md", "place", { tags: ["Title", "Realm", "Region", "Region_Huge"] }),
		mk("K/The Americas/North America/United States/West Coast/West Coast.md", "place", { tags: ["Region"] }),
		mk("K/The Americas/North America/United States/West Coast/California/California.md", "place", { tags: ["Title", "Province", "Region_Small"] }),
		mk("K/The Americas/North America/Great Plains.md", "place", { tags: ["Realm"], props: { polity: "region" } }),
	];
	const src = { all: () => ents as never[], get: (k?: string) => ents.find((e) => e.key === k) as never, findByName: (n: string) => ents.find((e) => e.name === n) as never };
	const tree = realmTree(src, () => false);
	const n = (k: string) => tree.nodes.get(k)!;
	const name = (k?: string) => (k ? k.split("/").pop()!.replace(/\.md$/, "") : "");
	eq([n("K/The Americas/The Americas.md").nature, n("K/The Americas/North America/North America.md").nature, n("K/The Americas/North America/United States/United States.md").nature], ["region", "region", "realm"], "regions: continents and sub-continents are geography, United States is a realm");
	eq([tierLabel(n("K/The Americas/The Americas.md")), tierLabel(n("K/The Americas/North America/North America.md")), tierLabel(n("K/The Americas/North America/United States/United States.md"))], ["Continent", "Sub-continent", "Kingdom"], "regions: named on their own scale");
	eq([name(n("K/The Americas/North America/United States/United States.md").under), name(n("K/The Americas/North America/United States/United States.md").region)], ["", "North America"], "regions: a kingdom in a sub-continent is sovereign, and lies in it");
	eq([name(n("K/The Americas/North America/United States/West Coast/California/California.md").under), name(n("K/The Americas/North America/United States/West Coast/California/California.md").region)], ["United States", "West Coast"], "regions: a province in a region of a kingdom answers to the kingdom");
	eq([name(n("K/The Americas/North America/United States/West Coast/West Coast.md").under), n("K/The Americas/North America/North America.md").holder], ["United States", undefined], "regions: a region inside a realm is part of it; no one holds a region");
	eq(n("K/The Americas/North America/Great Plains.md").nature, "region", "regions: polity: region says so outright");
}
// ---- Following a neighbour's border or the coast between two snapped points ----
{
	const sq: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10]];
	eq(alongRing(sq, 0.5, 2), [[10, 0]], "follow: a neighbour's corners between two points on its border");
	eq(alongRing(sq, 0.5, 3.5), [[0, 0]], "follow: the shorter way round");
	eq(alongRing(sq, 1, 1.5), [], "follow: nothing between two points on one edge");
	const w = 30, h = 30;
	const mask = new Uint8Array(w * h);
	for (let x = 2; x <= 20; x++) mask[2 * w + x] = 1;
	for (let y = 2; y <= 20; y++) mask[y * w + 20] = 1;
	const path = traceMask(mask, w, h, [2, 2], [20, 20], 0.8)!;
	const onMask = path.every(([x, y]) => mask[Math.floor(y) * w + Math.floor(x)]);
	const byCorner = path.some(([x, y]) => Math.hypot(x - 20.5, y - 2.5) <= 1.5);
	eq([path.length > 0, onMask, byCorner], [true, true, true], "follow: along the coast round its corner, not straight across");
	eq(traceMask(new Uint8Array(w * h), w, h, [2, 2], [20, 20]), null, "follow: nothing to follow, no path");
	// A river with a 2-pixel break (a faint stretch): stepped over, still along the river.
	const broken = mask.slice();
	broken[10 * w + 20] = 0;
	broken[11 * w + 20] = 0;
	const across = traceMask(broken, w, h, [2, 2], [20, 20], 0.8);
	eq([!!across, (across ?? []).some(([x, y]) => Math.hypot(x - 20.5, y - 2.5) <= 1.5)], [true, true], "follow: a small break in a river is stepped over, not cut across");
	// A deep inlet: the coast runs far from the straight line and back (much more than 4x the distance).
	const W = 60;
	const inlet = new Uint8Array(W * W);
	for (let y = 2; y <= 50; y++) inlet[y * W + 10] = inlet[y * W + 14] = 1;
	for (let x = 10; x <= 14; x++) inlet[50 * W + x] = 1;
	const deep = traceMask(inlet, W, W, [10, 2], [14, 2], 0.8);
	eq([!!deep, (deep ?? []).some(([, y]) => y > 45)], [true, true], "follow: a deep inlet is followed all the way in and out");
	// Land between two separate stretches of water, wider than a small break: no path across it.
	const apart = new Uint8Array(w * h);
	for (let x = 2; x <= 10; x++) apart[5 * w + x] = 1;
	for (let x = 15; x <= 25; x++) apart[5 * w + x] = 1;
	eq(traceMask(apart, w, h, [2, 5], [25, 5]), null, "follow: never across land wider than a small break");
}
// ---- Border check: gaps over dry land, sub-lands beside their liege, pockets where lands meet ----
{
	const sq = (x: number, y: number, w: number, h: number): [number, number][] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
	const edge = (x: number, y0: number, y1: number, steps: number): [number, number][] => Array.from({ length: steps + 1 }, (_, i) => [x, y0 + ((y1 - y0) * i) / steps] as [number, number]);
	// A liege and a sub-land drawn beside it, 20 apart (wider than a hairline) on a 10,000-wide map.
	const liege: [number, number][] = [[0, 0], ...edge(1000, 0, 1000, 8), [0, 1000]];
	const sub: [number, number][] = [...edge(1020, 1000, 0, 8), [2000, 0], [2000, 1000]];
	const areas = [
		{ key: "L", name: "Liege", n: 0, points: liege, chain: ["L"] },
		{ key: "S", name: "Sub", n: 0, points: sub, chain: ["L", "S"] },
	];
	const dry = checkBorders(areas, { mapSize: 10000, isWater: () => false }).filter((i) => i.kind === "gap");
	const wet = checkBorders(areas, { mapSize: 10000, isWater: () => true }).filter((i) => i.kind === "gap");
	eq([dry.length, wet.length], [1, 0], "border check: a strip of dry land between a liege and a sub-land beside it is a gap; water there is a river");
	const pockets = pocketsBetween([sq(0, 0, 10, 10), sq(12, 0, 10, 10), sq(0, 10, 22, 10), sq(0, -10, 22, 10)], 100);
	eq([pockets.length, Math.round(Math.abs(ringArea(pockets[0] ?? [])))], [1, 20], "pockets: the hole left where lands meet");
	// A border saved next to its neighbours takes in the hole it leaves between them; a big hole is left.
	const ring = sq(0, 0, 10, 10);
	const others = [sq(12, 0, 10, 10), sq(0, 10, 22, 10), sq(0, -10, 22, 10)];
	eq(Math.round(Math.abs(ringArea(absorbGaps(ring, others, 100)))), 120, "gaps: a border takes in the small gap it leaves between its neighbours");
	eq(Math.round(Math.abs(ringArea(absorbGaps(ring, others, 10)))), 100, "gaps: a gap bigger than the limit is left alone");
	eq(absorbGaps(ring, [sq(50, 50, 5, 5)], 100), ring, "gaps: with no gap beside it, the border is saved as drawn");
}
// ---- Roughened borders: shown only, shared edges wobble alike ----
{
	const a: [number, number][] = [[0, 0], [100, 0], [100, 100], [0, 100]];
	const b: [number, number][] = [[100, 0], [200, 0], [200, 100], [100, 100]];
	const ra = roughenRing(a, ROUGHNESS.medium, 10);
	const rb = roughenRing(b, ROUGHNESS.medium, 10);
	// b has an extra corner in the middle of the border it shares with a: the two must still draw one line.
	const b2: [number, number][] = [[100, 0], [200, 0], [200, 100], [100, 100], [100, 40]];
	const near = cornerDistance([a, b2], holdRadius(10));
	const sa = roughenRing(a, ROUGHNESS.medium, 10, near);
	const sb = roughenRing(b2, ROUGHNESS.medium, 10, near);
	const segDist = (p: [number, number], poly: [number, number][]) => {
		let best = Infinity;
		for (let i = 0; i + 1 < poly.length; i++) {
			const [x1, y1] = poly[i];
			const [x2, y2] = poly[i + 1];
			const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2 || 1;
			const t = Math.max(0, Math.min(1, ((p[0] - x1) * (x2 - x1) + (p[1] - y1) * (y2 - y1)) / l2));
			best = Math.min(best, Math.hypot(p[0] - (x1 + t * (x2 - x1)), p[1] - (y1 + t * (y2 - y1))));
		}
		return best;
	};
	// a's ring runs (100,0), the wobble down x=100, then (100,100): take that stretch in order.
	const iA = sa.findIndex((p) => p[0] === 100 && p[1] === 0);
	const iA2 = sa.findIndex((p) => p[0] === 100 && p[1] === 100);
	const stretchA = sa.slice(iA, iA2 + 1);
	const stretchB = sb.filter((p) => p[0] > 60 && p[0] < 140 && p[1] > 2 && p[1] < 98);
	eq([stretchA.length > 8, stretchB.length > 8, stretchB.every((p) => segDist(p, stretchA) < 1.2)], [true, true, true], "roughen: a shared border draws one line even where one land has an extra corner");	eq([ra.length > a.length, rb.length > b.length, a.every((p) => ra.some((q) => q[0] === p[0] && q[1] === p[1]))], [true, true, true], "roughen: every editable corner is kept, wobble added between");
	eq(Math.abs(Math.abs(ringArea(ra)) - 10000) < 2500, true, "roughen: the land stays about the same size");
	const coast: [number, number][] = [[0, 0], [4, 1], [8, 0], [8, 4], [4, 5], [0, 4]];
	eq(roughenRing(coast, ROUGHNESS.strong, 10), coast, "roughen: short, already-detailed edges are left alone");
	eq(roughenRing(a, 0, 10), a, "roughen: off draws the border as stored");
}
// ---- Shared arcs (spec 5.2 §4.5): a border two lands share is one arc, drawn alike from both sides ----
{
	type R = [number, number][];
	const sq = (x: number, y: number, w: number, h: number): R => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
	const key = (p: [number, number]) => `${p[0]},${p[1]}`;
	// The same ring up to where it starts and which way round it runs.
	const sameRing = (x: R, y: R) => {
		if (x.length !== y.length) return false;
		const ys = y.map(key).join(";");
		const fits = (r: R) => r.some((_, i) => [...r.slice(i), ...r.slice(0, i)].map(key).join(";") === ys);
		return fits(x) || fits([...x].reverse());
	};
	// Two squares sharing an edge: three arcs (the shared one used both ways), both rings come back.
	const A = sq(0, 0, 10, 10);
	const B = sq(10, 0, 10, 10);
	const t2 = buildArcs([{ id: "A", ring: A }, { id: "B", ring: B }]);
	const shared = arcsBetween(t2, "A", "B");
	eq([t2.arcs.length, shared.length, shared[0]?.points.map(key).sort(), shared[0]?.uses.map((u) => u.reversed).sort()], [3, 1, ["10,0", "10,10"], [false, true]], "arcs: two squares share one arc, used both ways");
	eq([sameRing(ringOf(t2, "A"), A), sameRing(ringOf(t2, "B"), B), [...neighbours(t2, "A")]], [true, true, ["B"]], "arcs: with nothing changed each ring comes back as stored");
	// Opposite windings and a repeated point make no difference.
	const t2b = buildArcs([{ id: "A", ring: [...A].reverse() }, { id: "B", ring: [B[0], B[0], B[1], B[2], B[3]] }]);
	eq([t2b.arcs.length, arcsBetween(t2b, "A", "B").length, ringOf(t2b, "B").length], [3, 1, 4], "arcs: windings and repeated points don't matter");
	// A T-junction: C's corner (10,5) sits in the middle of D's edge; D's edge is cut there, so the run they share is one arc.
	const C: R = [[0, 0], [10, 0], [10, 5], [0, 5]];
	const D: R = [[10, -5], [20, -5], [20, 15], [10, 15]];
	const tT = buildArcs([{ id: "C", ring: C }, { id: "D", ring: D }]);
	eq([arcsBetween(tT, "C", "D").length, arcsBetween(tT, "C", "D")[0]?.points.length, ringOf(tT, "D").length], [1, 2, 6], "arcs: a corner on a neighbour's edge cuts that edge, and the run they share is one arc");
	// Three lands: E and F side by side under G, whose top edge runs straight through the corner E and F meet at.
	const E = sq(0, 0, 10, 10);
	const F = sq(10, 0, 10, 10);
	const G: R = [[0, 10], [20, 10], [20, 20], [0, 20]];
	const t3 = buildArcs([{ id: "E", ring: E }, { id: "F", ring: F }, { id: "G", ring: G }]);
	eq([arcsBetween(t3, "E", "G").length, arcsBetween(t3, "F", "G").length, arcsBetween(t3, "E", "F").length], [1, 1, 1], "arcs: a three-way meeting point ends every arc there");
	// Roughened, each arc's ends stay put, so the three lands still meet at one point and share their lines exactly.
	const rough = (a: Arc) => roughenLine(a.points, ROUGHNESS.strong, 0.5, a.closed);
	const rE = ringOf(t3, "E", rough);
	const rF = ringOf(t3, "F", rough);
	const rG = ringOf(t3, "G", rough);
	const inAll = (p: [number, number]) => [rE, rF, rG].every((r) => r.some((q) => key(q) === key(p)));
	const sharedEG = rE.filter((p) => rG.some((q) => key(q) === key(p)));
	eq([rE.length > 4, inAll([10, 10]), sharedEG.length > 4, sharedEG.some((p) => p[1] !== 10)], [true, true, true, true], "arcs: roughened, the meeting point holds and a shared border wobbles point for point alike");
	// A barony in its county's corner: they share two edges running the same way.
	const county = sq(0, 0, 20, 20);
	const barony = sq(0, 0, 5, 5);
	const tN = buildArcs([{ id: "county", ring: county }, { id: "barony", ring: barony }]);
	const nest = arcsBetween(tN, "county", "barony");
	eq([nest.length, nest[0]?.uses.length, nest[0]?.uses[0].reversed === nest[0]?.uses[1].reversed], [1, 2, true],"arcs: a land nested in a corner shares its arc the same way round");
	// A lone ring is one closed arc.
	const tL = buildArcs([{ id: "island", ring: sq(50, 50, 4, 4) }]);
	eq([tL.arcs.length, tL.arcs[0].closed, sameRing(ringOf(tL, "island"), sq(50, 50, 4, 4))], [1, true, true], "arcs: an island is one closed arc");
	// Editing the shared arc moves both lands (what painting builds on).
	const edit = editArcs(t2, new Map([[shared[0].id, [shared[0].points[0], [12, 5], shared[0].points[1]] as R]]));
	eq([...edit.keys()].sort(), ["A", "B"], "arcs: moving a shared border changes both lands");
	eq([edit.get("A")!.some((p) => key(p) === "12,5"), edit.get("B")!.some((p) => key(p) === "12,5")], [true, true], "arcs: both lands take the moved border");
	// Lines by class: the outline of A and B together (arcs with one user) joins into one closed line.
	const outline = linesByClass(t2, (a) => (a.uses.length === 1 ? "edge" : undefined)).get("edge") ?? [];
	eq([outline.length, outline[0]?.length, key(outline[0][0]) === key(outline[0][outline[0].length - 1])], [1, 7, true], "arcs: arcs of a class join into as few lines as possible");
}
// ---- A border that touches itself: a small loop off the line goes; two real lobes meeting at a point stay ----
{
	// A square whose left side runs down past a corner, out to a point and back to the same corner: a triangle loop.
	const loop: [number, number][] = [[0, 0], [100, 0], [100, 100], [0, 100], [0, 60], [-12, 55], [0, 50], [0, 60], [0, 50], [0, 40]];
	eq([touchesItself(loop), touchesItself([[0, 0], [100, 0], [100, 100], [0, 100]])], [true, false], "loops: a border that comes back to a corner it passed touches itself");
	const fixed = untangle(loop, 0.05);
	eq([fixed.some((p) => p[0] < 0), Math.round(Math.abs(ringArea(fixed)))], [false, 10000], "loops: untangle takes a small loop off the line");
	const lobes: [number, number][] = [[0, 0], [50, 50], [100, 0], [100, 100], [50, 50], [0, 100]];
	eq(untangle(lobes, 0.05).length, lobes.length, "loops: two real lobes meeting at a point are kept");
	const issues = checkBorders([{ key: "a", name: "England", n: 0, points: loop, chain: ["a"] }], { mapSize: 1000 });
	eq(issues.some((i) => i.kind === "crossed" && /touches itself/.test(i.title)), true, "loops: the border check finds a border touching itself");
}
// ---- Thin overlaps: a border pushed a little into its neighbour shows as two lines; the check finds it ----
{
	// West's border bulges 4 px into East along a stretch: too thin for the area check, two lines on the map.
	const west: [number, number][] = [[0, 0], [1000, 0], [1004, 300], [1004, 600], [1000, 1000], [0, 1000]];
	const east: [number, number][] = [[1000, 0], [2000, 0], [2000, 1000], [1000, 1000]];
	const found = checkBorders([{ key: "w", name: "England", n: 0, points: west, chain: ["w"] }, { key: "e", name: "England", n: 0, points: east, chain: ["e"] }], { mapSize: 10000 });
	const thin = found.find((i) => i.kind === "overlap");
	eq([!!thin?.thin, thin?.key, Math.round(thin?.width ?? 0)], [true, "e", 4], "overlaps: a border pushed 4 px into a neighbour is a thin overlap; the smaller land gives way");
}
// ---- Spikes: a short sharp point off a border goes; a shared one, or a real corner, stays ----
{
	// A square with a small spike on its left side (out to x=-15 and back) and a hook at the top right.
	const sq: [number, number][] = [[0, 0], [100, 0], [100, 100], [0, 100], [0, 60], [-15, 52], [0, 48]];
	const out = dropSpikes(sq, [], 30, 1);
	eq([out.dropped, out.ring.some((p) => p[0] === -15), out.ring.length], [1, false, 6], "spikes: a short sharp point off a border is taken off");
	eq(dropSpikes(sq, [[[-15, 52], [-40, 0], [-40, 100]]], 30, 1).dropped, 0, "spikes: a point a neighbour shares stays");
	eq(dropSpikes([[0, 0], [100, 0], [100, 100], [0, 100]], [], 30, 1).dropped, 0, "spikes: a square's right angles stay");
	eq(dropSpikes(sq, [], 5, 1).dropped, 0, "spikes: a point longer than maxLen stays (it may be a peninsula)");
	// A tiny hook both lands share goes from both, so their border stays one line.
	const hook: [number, number][] = [[0, 0], [100, 0], [100, 100], [0, 100], [0, 52], [4, 50], [0, 48]];
	const theirs: [number, number][] = [[0, 48], [4, 50], [0, 52], [0, 100], [-100, 100], [-100, 0], [0, 0]];
	const res = dropSpikes(hook, [theirs], 30, 0.1, undefined, 6);
	eq([res.dropped, withoutCorners(theirs, res.at).some((p) => p[0] === 4)], [1, false], "spikes: a tiny shared hook goes from both borders");
}
// ---- Simplify: fewer corners, shared borders still shared, real detail kept ----
{
	// A jittery shared edge down x=100 (tiny wobbles), and a deep notch on the left that matters.
	const jitter: [number, number][] = [[100, 20], [100.3, 40], [99.8, 60], [100.2, 80]];
	const a: [number, number][] = [[0, 0], [100, 0], ...jitter, [100, 100], [0, 100], [0, 60], [30, 50], [0, 40]];
	const b: [number, number][] = [[100, 0], [200, 0], [200, 100], [100, 100], ...[...jitter].reverse()];
	const res = simplifyShared(a, [b], 2);
	const shared = (r: [number, number][]) => r.filter(([x]) => x > 99 && x < 101).length;
	eq([res.ring.length < a.length, res.others[0] !== null, shared(res.ring), shared(res.others[0] ?? b)], [true, true, 2, 2], "simplify: a jittery shared edge loses its wobbles on both sides");
	eq(res.ring.some(([x, y]) => x === 30 && y === 50), true, "simplify: a notch bigger than the tolerance stays");
	// The neighbour has a corner of its own on the shared stretch: those corners must stay.
	const b2: [number, number][] = [[100, 0], [200, 0], [200, 100], [100, 100], [100.2, 80], [99.8, 60], [100.1, 50], [100.3, 40], [100, 20]];
	const res2 = simplifyShared(a, [b2], 2);
	eq([res2.ring.some(([x, y]) => x === 99.8 && y === 60), res2.ring.some(([x, y]) => x === 100.3 && y === 40)], [true, true], "simplify: corners next to a neighbour's own corner are kept");
	const island: [number, number][] = [[0, 0], [50, 0.5], [100, 0], [100, 100], [50, 99.5], [0, 100]];
	eq(simplifyShared(island, [], 2).ring.length, 4, "simplify: a lone island is simplified whole");
	// While drawing, only this border changes: every corner a neighbour shares stays, and the neighbour is untouched.
	const kept = simplifyShared(a, [b], 2, true);
	eq([kept.others[0], shared(kept.ring), kept.ring.length], [null, 6, a.length], "simplify: keepShared keeps every corner a neighbour shares and leaves the neighbour alone");
}
// ---- What's new: the changelog read into versions ----
{
	const md = readFileSync(join(__dirname, "..", "..", "CHANGELOG.md"), "utf8");
	const entries = parseChangelog(md);
	const versions = entries.map((e) => e.version);
	const one = entries.find((e) => e.version === "1.0.0");
	eq([versions.every((v, i) => i === 0 || compareVersions(versions[i - 1], v) > 0), one?.date.startsWith("2026"), one?.body.includes("### Map editing")], [true, true, true], "changelog: newest first, each with its date and its sections");
	eq([versions.includes("0.25.0 – 0.25.5"), versions.includes("0.7.0"), versions.includes("0.26.0")], [true, true, true], "changelog: every version, ranges and the first included");
	eq(entries.every((e) => e.body.length > 0), true, "changelog: no version without its changes");
	eq([compareVersions("0.10.0", "0.9.0") > 0, compareVersions("1.0.0", "0.38.0") > 0, compareVersions("0.25.0 – 0.25.5", "0.25.0")], [true, true, 0], "changelog: versions compared as numbers");
	eq(entries.filter((e) => compareVersions(e.version, "0.37.0") > 0 && compareVersions(e.version, "1.0.0") <= 0).map((e) => e.version), ["1.0.0", "0.38.0", "0.37.5", "0.37.4", "0.37.3", "0.37.2", "0.37.1"], "changelog: what's new since a version");
}
// ---- Every kind of place on offer reads as a place, by tag or by type ----
{
	const kinds = ["capital", "city", "town", "village", "settlement", "port", "castle", "fort", "building", "temple", "landmark", "ruin", "region", "landform", "mountain", "forest", "river", "lake", "sea", "island", "planet", "moon", "star", "station"];
	eq(kinds.filter((k) => typeFromTag(k, "") !== "place"), [], "kinds: each kind of place on offer, as a tag, marks a place");
	eq(kinds.filter((k) => normalizeType(k) !== "place"), [], "kinds: each kind of place on offer, as a type, marks a place");
}
// ---- Map look presets: apply one, it's recognised; saved looks round-trip ----
{
	const s = { territoryFillScale: 0.7, roughBorders: "medium" } as unknown as Parameters<typeof applyLook>[0];
	eq(matchingPreset(s, BUILT_IN_PRESETS), undefined, "presets: a look of your own matches none");
	const gs = BUILT_IN_PRESETS.find((p) => p.id === "grand-strategy")!;
	applyLook(s, gs.look);
	eq([matchingPreset(s, BUILT_IN_PRESETS), s.roughBorders, s.realmBand], ["grand-strategy", "off", "strong"], "presets: applying one sets every look setting, nothing lingers");
	const saved = currentLook(s);
	applyLook(s, BUILT_IN_PRESETS[0].look);
	applyLook(s, saved);
	eq(matchingPreset(s, BUILT_IN_PRESETS), "grand-strategy", "presets: a saved look puts back exactly what it was");
	eq(new Set(BUILT_IN_PRESETS.map((p) => JSON.stringify(p.look))).size, BUILT_IN_PRESETS.length, "presets: every built-in look is different");
}
// ---- Paint-bucket fill by ground: land to the coast, rivers and other lands ----
{
	// 30x20: sea on the left (x<5), a 2-wide river down x=15..16, a territory over x>=25.
	const w = 30;
	const h = 20;
	const wet = new Uint8Array(w * h);
	const blocked = new Uint8Array(w * h);
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < 5; x++) wet[y * w + x] = 1;
		wet[y * w + 15] = wet[y * w + 16] = 1;
		for (let x = 25; x < w; x++) blocked[y * w + x] = 1;
	}
	const count = (m: Uint8Array) => m.reduce((s, v) => s + v, 0);
	const west = landFill(wet, w, h, [8, 10], blocked);
	eq([count(west), west[10 * w + 3], west[10 * w + 20]], [10 * h, 0, 0], "bucket: land fills to the coast and the river, not past them");
	const across = landFill(wet, w, h, [8, 10], blocked, { crossRivers: true });
	eq([across[10 * w + 20], across[10 * w + 26], across[10 * w + 3]], [1, 0, 0], "bucket: across rivers it carries on, still stopping at the sea and other lands");
	const sea = landFill(wet, w, h, [2, 10], blocked);
	eq([count(sea), sea[10 * w + 8]], [5 * h, 0], "bucket: clicking the sea fills the sea");
	// A 1-pixel gap in the river (a faint stretch): sealed shut with seal 1, leaks without.
	const gappy = wet.slice();
	gappy[10 * w + 15] = gappy[10 * w + 16] = 0;
	eq([landFill(gappy, w, h, [8, 10], blocked)[5 * w + 20], landFill(gappy, w, h, [8, 4], blocked, { seal: 1 })[4 * w + 20]], [1, 0], "bucket: closing small gaps stops a leak through a broken river");
	eq(landFill(gappy, w, h, [8, 4], blocked, { seal: 1 })[4 * w + 14], 1, "bucket: with gaps closed, the fill still reaches right up to the river");
	// A narrow neck of land (2 wide) between the river and another territory, cut off while gaps are closed: joined, no bare sliver left.
	const nb = blocked.slice();
	for (let y = 0; y < h; y++) for (let x = 5; x < 15; x++) if (y >= 12 && x >= 7) nb[y * w + x] = 1;
	nb[11 * w + 13] = 1; // nearly closes the neck's mouth
	const neck = landFill(wet, w, h, [6, 4], nb, { seal: 2 });
	eq([neck[13 * w + 5], neck[13 * w + 6]], [1, 1], "bucket: a small neck of land beside the fill isn't left bare");
}
// ---- Rivers as water: smoothed, widening towards the mouth ----
{
	const course: [number, number][] = [[0, 0], [100, 0], [100, 100]];
	const smooth = smoothLine(course);
	eq([smooth[0], smooth[smooth.length - 1], smooth.length > course.length], [[0, 0], [100, 100], true], "river: smoothing rounds the bends and keeps both ends");
	const straight: [number, number][] = [[0, 0], [50, 0], [100, 0]];
	const r = ribbon(straight, 2, 10);
	const width = (i: number) => Math.abs(r[i][1] - r[r.length - 1 - i][1]);
	eq([r.length, width(0), width(2)], [6, 2, 10], "river: narrow at the source, broad at the mouth");
}
// ---- A border made sound: no spikes, no loops ----
{
	// Ohio's real tangle: a run of corners along an edge, a jump back up it, and back down.
	const spiked: [number, number][] = [[0, 0], [10, 0], [10, 3], [10, 6], [10, 9], [10, 2], [10, 9], [10, 20], [0, 20]];
	const fixed = untangle(spiked);
	const up = fixed.filter(([x]) => x === 10).map(([, y]) => y);
	eq([up.every((y, i) => i === 0 || y > up[i - 1]), Math.abs(ringArea(fixed))], [true, 200], "untangle: a doubled-back run of corners is taken out, the land unchanged");
	const bow: [number, number][] = [[0, 0], [10, 10], [10, 0], [0, 10]];
	const unbow = untangle(bow);
	eq(unbow.length >= 3 && Math.abs(ringArea(unbow)) > 0, true, "untangle: a border crossing itself becomes a sound outline");
	// A thin wedge (about 8° at its tip) poking out of a side: taken off; the square stays.
	const wedge: [number, number][] = [[0, 0], [10, 0], [10, 5], [30, 7], [10, 6], [10, 10], [0, 10]];
	const unwedged = untangle(wedge);
	eq([unwedged.some(([x]) => x === 30), Math.round(Math.abs(ringArea(unwedged)))], [false, 100], "untangle: a thin spike sticking out of a border is taken off");
	// A real sharp peninsula (about 28° at its tip) is kept.
	const cape: [number, number][] = [[0, 0], [10, 0], [10, 3], [30, 8], [10, 13], [10, 16], [0, 16]];
	eq(untangle(cape).some(([x]) => x === 30), true, "untangle: a sharp but real peninsula stays");
	const fine: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10]];
	eq(untangle(fine), fine, "untangle: a sound border is left exactly as it was");
}
// ---- Expanding and brushing a territory: new land joins the same area ----
{
	const sq = (x: number, y: number, s: number): [number, number][] => [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
	const area = sq(0, 0, 10);
	const has = (ring: [number, number][], p: [number, number]) => ring.some(([x, y]) => x === p[0] && y === p[1]);
	const grown = mergeInto(area, [[[8, 2], [16, 2], [16, 6], [8, 6]]])!;
	eq([Math.abs(ringArea(grown.ring)), grown.detached.length, [[0, 0], [0, 10], [10, 10]].every((p) => has(grown.ring, p as [number, number]))], [124, 0, true], "expand: circled land joins the same outline, its old corners untouched");
	const stopped = mergeInto(area, [[[8, 2], [16, 2], [16, 6], [8, 6]]], [sq(12, 0, 8)])!;
	eq(Math.abs(ringArea(stopped.ring)), 108, "expand: kept off a neighbour, it stops at their border");
	const apart = mergeInto(area, [sq(20, 0, 2)])!;
	eq([Math.abs(ringArea(apart.ring)), apart.detached.length], [100, 1], "expand: land circled apart from the area comes back separately");
	const cut = cutFrom(area, [sq(5, -1, 6)])!;
	eq(Math.abs(ringArea(cut.ring)), 75, "brush: rubbing out land cuts it from the area");
	const stroke = brushShape([[0, 0], [10, 0]], 1);
	const strokeArea = stroke.reduce((s, r) => s + Math.abs(ringArea(r)), 0);
	eq([stroke.length, strokeArea > 22 && strokeArea < 23.2], [1, true], "brush: a stroke is one smooth band (about 2r × length plus its round ends)");
	const brushed = mergeInto(area, brushShape([[10, 5], [14, 5]], 1))!;
	const tidy = tidyRing(brushed.ring, area, 0.2);
	eq([tidy.length < brushed.ring.length, [[0, 0], [10, 0], [0, 10], [10, 10]].every((p) => has(tidy, p as [number, number]))], [true, true], "brush: the new outline is thinned without moving any old corner");
}
// ---- Timeline by category ----
{
	eq([categoryOf("event", "battle"), categoryOf("event", undefined), categoryOf("person", undefined), categoryOf("death", undefined)], [["battle", "Battle"], ["~event", "Other events"], ["kind:person", "Lifespans"], ["kind:birth", "Births & deaths"]], "categories: an event's own, uncategorised events, and other kinds of thing");
	const all = ["battle", "coronation", "kind:culture", "kind:person", "treaty", "war", "~event"];
	eq(new Set(all.map((c) => categoryColor(c, all))).size, all.length, "categories: no two share a colour while there are colours to go round");
}
// ---- Borders snap to coasts and rivers ----
{
	// 120×120: sea round the edge, land inside, a river across the land at y = 60, and a blue speck.
	const w = 120, h = 120;
	const data = new Uint8ClampedArray(w * h * 4);
	const put = (x: number, y: number, c: number[]) => data.set([...c, 255], (y * w + x) * 4);
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(x, y, x < 15 || y < 15 || x >= 105 || y >= 105 ? [40, 80, 140] : [120, 150, 80]);
	for (let x = 25; x < 95; x++) for (let y = 59; y <= 61; y++) put(x, y, [45, 85, 145]);
	for (let y = 30; y < 33; y++) for (let x = 40; x < 43; x++) put(x, y, [40, 80, 140]);
	const m = waterLines({ data, width: w, height: h });
	eq([m[20 * w + 14], m[20 * w + 15], m[60 * w + 60], m[31 * w + 41], m[40 * w + 60], m[5 * w + 5]], [1, 0, 1, 0, 0, 0], "water: the coast and a river are snap lines; a speck, open land and open sea aren't");
}
// ---- A realm's border along its areas' own edges ----
{
	const sq = (x: number, y: number, s: number): [number, number][] => [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
	const length = (lines: [number, number][][]) => lines.reduce((sum, l) => sum + l.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0), 0);
	const two = unionOutline([sq(0, 0, 1), sq(1, 0, 1)], 0.01, 0.05);
	eq(Math.round(length(two) * 100) / 100, 6, "realm border: two neighbours share no line, just the 2×1 outline");
	const nested = unionOutline([sq(0, 0, 4), sq(1, 1, 1)], 0.01, 0.05);
	eq(Math.round(length(nested) * 100) / 100, 16, "realm border: a land inside another adds no line");
	const gapped = unionOutline([sq(0, 0, 1), sq(1.005, 0, 1)], 0.02, 0.05);
	eq(length(gapped) < 6.2, true, "realm border: a hairline gap between neighbours counts as shared");
	// A small island with a thin tip narrower than the look-aside: its whole outline is kept, no gaps.
	const isle: [number, number][] = [[0, 0], [0.3, 0], [0.3, 0.2], [2, 0.21], [0.3, 0.22], [0.3, 0.4], [0, 0.4]];
	const perim = isle.reduce((t, p, i) => t + Math.hypot(isle[(i + 1) % isle.length][0] - p[0], isle[(i + 1) % isle.length][1] - p[1]), 0);
	eq(Math.abs(length(unionOutline([isle], 0.05, 0.05)) - perim) < 0.01, true, "realm border: a small island's thin tip keeps its line");
}
// ---- Everyone related: the whole family around one person, by generation ----
{
	// Grandparents G1+G2 → Paul (with Pam) and Aunt Ann; Paul+Pam → Rose (the centre) and Sam; Rose+Quinn → Cal.
	// Ann's child is cousin Kit; Quinn's parents are Q1+Q2.
	const par: Record<string, string[]> = { Paul: ["G1", "G2"], Ann: ["G1", "G2"], Rose: ["Paul", "Pam"], Sam: ["Paul", "Pam"], Cal: ["Rose", "Quinn"], Kit: ["Ann"], Quinn: ["Q1", "Q2"] };
	const ptn: Record<string, string[]> = { G1: ["G2"], G2: ["G1"], Paul: ["Pam"], Pam: ["Paul"], Rose: ["Quinn"], Quinn: ["Rose"], Q1: ["Q2"], Q2: ["Q1"] };
	const born: Record<string, number> = { Rose: 2, Sam: 1 };
	const g = {
		parents: (k: string) => par[k] ?? [],
		children: (k: string) => Object.keys(par).filter((c) => par[c].includes(k)),
		partners: (k: string) => ptn[k] ?? [],
		born: (k: string) => born[k],
	};
	const sizes = { w: 100, partnerGap: 10, gap: 20 };
	const lay = (steps: number, inLaws = false) => everyoneLayout(g, "Rose", { steps, inLaws }, sizes);
	const four = lay(4);
	const gen = Object.fromEntries(four.people.map((p) => [p.key, p.gen]));
	eq([gen.G1, gen.Paul, gen.Rose, gen.Kit, gen.Cal], [-2, -1, 0, 0, 1], "everyone: generations from the centre");
	eq([four.people.some((p) => p.key === "Kit"), lay(3).people.some((p) => p.key === "Kit")], [true, false], "everyone: a first cousin is four steps away");
	eq([four.people.some((p) => p.key === "Q1"), lay(4, true).people.some((p) => p.key === "Q1")], [false, true], "everyone: a partner's parents only with in-laws");
	const x = Object.fromEntries(four.people.map((p) => [p.key, p.x]));
	eq(Math.abs(x.Rose - x.Quinn), 110, "everyone: partners side by side");
	const overlaps = four.people.some((a) => four.people.some((b) => a !== b && a.gen === b.gen && Math.abs(a.x - b.x) < 100));
	eq(overlaps, false, "everyone: no two cards on a row overlap");
	eq(x.Sam < x.Rose, true, "everyone: the elder brother first");
	eq(four.families.find((f) => f.children.includes("Cal"))?.parents.length, 2, "everyone: a child hangs from both parents");
	eq([generationName(-2, "Rose"), generationName(0, "Rose"), generationName(4, "Rose")], ["Grandparents", "Rose's generation", "2× great-grandchildren"], "everyone: generations named from the centre");
}
// ---- Map tool help on a phone: taps, and no keyboard keys ----
eq(touchHelp("Editing Ohio: drag corners (they snap to neighbours; Alt stops it) · Shift-click to pick several, then drag one · click a midpoint to add a corner · right-click one to remove it"),
	"Editing Ohio: drag corners (they snap to neighbours) · tap a midpoint to add a corner · long-press one to remove it", "touch help: no Alt or Shift, taps and long-presses");
eq(touchHelp("Painting Ohio: click to add points or drag to draw · corners snap to neighbouring borders (hold Alt to stop) · Enter or double-click to finish · Backspace undoes"),
	"Painting Ohio: tap to add points or drag to draw · corners snap to neighbouring borders", "touch help: the Finish and Undo buttons do what Enter and Backspace did");
eq(touchHelp("Map notes: click to place a note, or click points for an arrow or line (Enter to finish) · right-click a note to edit or delete it"),
	"Map notes: tap to place a note, or tap points for an arrow or line · long-press a note to edit or delete it", "touch help: asides about keys go");
eq(touchHelp("Measuring: click to add points · double-click to finish"), "Measuring: tap to add points · double-tap to finish", "touch help: double-tap");
// ---- Tiers by the vault's own names: a state works like a duchy ----
{
	const mk = (path: string, type: string, extra: Record<string, unknown> = {}) => {
		const name = path.split("/").pop()!.replace(/\.md$/, "");
		return { key: path, path, name, type, folder: path.slice(0, path.lastIndexOf("/")), tags: [], props: {}, cultures: [], relations: [], parentCultures: [], places: [], territories: [], ...extra } as never;
	};
	setTierNames(TIER_NAME_PRESETS.find(([id]) => id === "modern")![2]);
	const ents: Record<string, unknown>[] = [
		mk("U/United States/United States.md", "place", { tags: ["Title", "Country"] }),
		mk("U/United States/California/California.md", "place", { tags: ["Title", "State"] }),
		mk("U/United States/California/Los Angeles County/Los Angeles County.md", "place", { tags: ["Title", "County"] }),
		mk("U/United States/California/Los Angeles County/Los Angeles.md", "place", { tags: ["City"] }),
	];
	const src = { all: () => ents as never[], get: (k?: string) => ents.find((e) => e.key === k) as never, findByName: (n: string) => ents.find((e) => e.name === n) as never };
	const tree = realmTree(src, () => false, undefined, tierWordsWith(""));
	const n = (k: string) => tree.nodes.get(k)!;
	const us = "U/United States/United States.md", ca = "U/United States/California/California.md", la = "U/United States/California/Los Angeles County/Los Angeles County.md";
	eq([n(us).rank, n(ca).rank, n(la).rank], [2, 3, 4], "tier names: country, state and county sit on the kingdom, duchy and county tiers");
	eq([tierLabel(n(us)), tierLabel(n(ca)), tierLabel(n(la))], ["Country", "State", "County"], "tier names: each land is called by its tier's own name");
	eq([n(ca).under, n(la).under], [us, ca], "tier names: United States › California › Los Angeles County");
	eq([tierName(3, true), tierName(6, true), tierName(1, true)], ["States", "Cities", "Unions"], "tier names: plurals, given or worked out");
	eq(tierWordsWith("").state, 3, "tier names: a renamed tier's name beats a built-in word for another tier");
	setTierNames({ "3": { one: "Parish" } });
	eq([tierName(3), tierName(3, true), tierName(4), tierRenamed(3), tierRenamed(4)], ["Parish", "Parishes", "County", true, false], "tier names: unnamed tiers keep the built-in names");
	setTierNames(undefined);
	eq([tierName(3), tierWordsWith("").state], ["Duchy", 2], "tier names: back to the built-in ones");
}
// ---- Map tiers ----
{
	const kids: Record<string, string[]> = { Realm: ["Duchy", "Empty"], Duchy: ["CountyA", "CountyB"], Other: [] };
	const land = new Set(["Realm", "Duchy", "CountyA", "CountyB", "Other"]);
	const at = (sizes: Record<string, number>) => visibleTiers({ roots: ["Realm", "Other"], children: (k) => kids[k] ?? [], hasLand: (k) => land.has(k), size: (k) => sizes[k] ?? 0 }, 400);
	const far = at({ Realm: 300, Duchy: 200 });
	const mid = at({ Realm: 900, Duchy: 300 });
	const near = at({ Realm: 3000, Duchy: 900 });
	eq([[...far.whole].join(), [...mid.whole].join(), [...near.whole].join()], ["Realm,Other", "Duchy,Other", "CountyA,CountyB,Other"], "tiers: realms whole from afar, split into duchies, then counties");
	eq([shownAs(["Realm", "Duchy", "CountyA"], far), shownAs(["Realm", "Duchy", "CountyA"], mid), shownAs(["Realm", "Duchy"], near)], ["Realm", "Duchy", undefined], "tiers: an area shows as the nearest whole title above it");
}
// ---- Timeline framing ----
{
	const at = (y: number, to = y) => ({ start: y * 365, end: to * 365 });
	// A myth 11,000 years back, then a history of a few centuries.
	const dates = [at(8000), at(16369), at(18614), at(18763), at(19411, 19700), at(19588, 19591), at(19594, 19630), at(19646, 19669), at(19668), at(19630, 19700)];
	const [a, b] = fitRange(dates);
	eq([Math.round(a / 365), Math.round(b / 365)], [18614, 19700], "timeline: framed on the history, not a far-off creation myth");
	const even = [at(1000), at(1100), at(1200), at(1300), at(1400), at(1500)];
	eq(fitRange(even).map((d) => d / 365), [1000, 1500], "timeline: evenly spread dates keep the whole range");
	// A kingdom from 927 to now over one dynasty's lives: framed on the lives, not on eleven centuries.
	const reign = [at(927, 2026), at(1457, 1509), at(1491, 1547), at(1516, 1558), at(1533, 1603), at(1537, 1553), at(1485), at(1536)];
	eq(fitRange(reign).map((d) => Math.round(d / 365)), [1457, 1603], "timeline: one long open span doesn't stretch the frame");
}
// ---- Outline tracing on ragged shapes ----
{
	// Speckled land, like a textured sea read at a low tolerance: every outline is one lap of its blob.
	const w = 120;
	const h = 90;
	const mask = new Uint8Array(w * h);
	let seed = 7;
	const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
	for (let y = 5; y < h - 5; y++) for (let x = 5; x < w - 5; x++) mask[y * w + x] = rnd() < 0.62 ? 1 : 0;
	const rings = traceOutlines(mask, w, h, 1);
	const points = rings.reduce((s, r) => s + r.length, 0);
	eq([rings.length > 0, points < 8 * w * h, rings.every((r) => r.length <= 8 * (w + h) * 4)], [true, true, true], "outlines: ragged blobs are traced once round, not circled forever");
}
// ---- Roads that a plain colour match misses ----
{
	// Textured fields, a 2-px brown road drawn with anti-aliased edges and fading ink, and a blue river across it.
	const w = 240;
	const h = 120;
	const data = new Uint8ClampedArray(w * h * 4);
	let seed = 3;
	const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
	const put = (x: number, y: number, c: number[], a = 1) => {
		const i = (y * w + x) * 4;
		for (let k = 0; k < 3; k++) data[i + k] = Math.round(data[i + k] * (1 - a) + c[k] * a);
	};
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(x, y, [150 + rnd() * 30, 175 + rnd() * 30, 110 + rnd() * 25]);
	for (let x = 10; x < 230; x++) {
		const y = Math.round(60 + Math.sin(x / 30) * 20);
		// The ink fades along the road: dark brown at the start, much lighter by the end.
		const fade = (x - 10) / 220;
		const road = [110 + fade * 40, 80 + fade * 45, 50 + fade * 30];
		put(x, y, road);
		put(x, y + 1, road, 0.5);
		put(x, y - 1, road, 0.35);
	}
	for (let y = 0; y < h; y++) for (let x = 118; x < 121; x++) put(x, y, [70, 120, 200]);
	const img = { data, width: w, height: h };
	const roads = detectLines(img, [20, Math.round(60 + Math.sin(20 / 30) * 20)], { tolerance: 12, gap: 6, minLength: 20, connected: true })!;
	const span = (l: [number, number][]) => Math.max(...l.map((p) => p[0])) - Math.min(...l.map((p) => p[0]));
	const longest = Math.max(0, ...roads.lines.map(span));
	const upRiver = roads.lines.some((l) => l.some((p) => Math.abs(p[0] - 119.5) < 3 && Math.abs(p[1] - (60 + Math.sin(119.5 / 30) * 20)) > 8));
	eq([longest > 180, upRiver], [true, false], "lines: a fading, anti-aliased road comes out whole, and doesn't run up the river across it");
}
{
	const resolve = (name: string) => ({ key: name, name, resolved: true });
	const sides = readSides([{ party: "[[House Whitmore]]", side: "A", outcome: "Won" }, "[[United States]] (B, lost)"], "[[Mexico]]", undefined, resolve as never)!;
	eq(sides.map((s) => [s.party.name, s.side, s.outcome]), [["House Whitmore", "A", "won"], ["United States", "B", "lost"], ["Mexico", "A", "won"]], "sides: rows, the short string form, and victor: all read");
	eq(victorsOf(sides).map((s) => s.party.name), ["House Whitmore", "Mexico"], "sides: the winners are the parties marked won");
	eq(readSides(undefined, undefined, undefined, resolve as never), undefined, "sides: none written, none read");
	const line = (v: unknown, o?: string) => readSides(v, undefined, undefined, resolve as never, o)!.map((s) => [s.party.name, s.side, s.outcome]);
	eq(line("[[A]], [[B]] vs [[C]]"), [["A", "A", undefined], ["B", "A", undefined], ["C", "B", undefined]], "sides: one line, split at vs");
	eq(line({ "Crown (Won)": ["[[A]]", "[[B]]"], Rebels: "[[C]]" }, "Draw"), [["A", "Crown", "won"], ["B", "Crown", "won"], ["C", "Rebels", "draw"]], "sides: by side, an outcome per side or for all");
	const f = ROW_FORMATS;
	eq(f.sides.write(f.sides.read(["[[A]] (X, won)", "[[B]] (X, won)", { party: "[[C]]", side: "Y" }])), { "X (won)": ["[[A]]", "[[B]]"], Y: ["[[C]]"] }, "sides: any form saves grouped");
	const cal = reg.get("gregorian");
	const held = readHolders({ "1220": "[[A]]", "1258": "[[B]]" }, resolve as never, cal)!;
	eq([held[0].ref.name, !!held[0].to, held[1].to], ["A", true, undefined], "holders: the short map, each until the next");
	eq(f.holders.write(f.holders.read(["[[A]] (1220 – 1258)", { holder: "[[B]]", from: "1258" }])), ["[[A]] (1220 – 1258)", "[[B]] (1258 –)"], "holders: dates kept when they don't chain");
	eq(f.holders.write(f.holders.read({ "1220": "[[A]]", "1258": "[[B]]" })), { "1220": "[[A]]", "1258": "[[B]]" }, "holders: the short map survives editing");
	eq(readTransfers("[[L]], [[M]]: [[F]] > [[T]]", resolve as never)!.map((t) => [t.land.name, t.from?.name, t.to?.name]), [["L", "F", "T"], ["M", "F", "T"]], "transfers: one line, several lands");
	eq(f.transfers.write(f.transfers.read([{ land: "[[L]]", to: "[[T]]" }])), ["[[L]] (to [[T]])"], "transfers: rows save as one line");
	eq(f.transfers.write(f.transfers.read(["[[L]]: [[F]] > [[T]]", "[[M]] >"])), ["[[L]] (from [[F]] to [[T]])", "[[M]] (to no one)"], "transfers: the old line saves the new way");
	eq(f.transfers.read(["[[Road to Rome (old)]] (from [[Gate to X]] to [[T]])", "[[M]] (to no one)"]), [{ land: "Road to Rome (old)", from: "Gate to X", to: "T" }, { land: "M", from: "", to: "" }], "transfers: the new line reads back, whatever the names hold");
	eq(f.occupied.read(f.occupied.write(f.occupied.read(["[[L]] by [[X]]"]))), [{ land: "L", by: "X", from: "", to: "" }], "occupied: one with no dates saves and reads back");
	eq(tidyRows("transfers", ["[[L]] > [[T]]", "[[M]] (to [[T]])", "[[Odd]] [[row]]"]), ["[[L]] (to [[T]])", "[[M]] (to [[T]])", "[[Odd]] [[row]]"], "tidy: only broken-link lines change; unreadable ones stay");
	eq([tidyRows("occupied", ["[[L]] by [[X]] (1240 – 1241)"]), tidyRows("occupied", "[[L]] by [[X]]")], [undefined, ["[[L]] by [[X]] (throughout)"]], "tidy: occupations");
	eq(writeNames(nameRows({ "1625": "New Amsterdam", "1664": "New York" })), { "1625": "New Amsterdam", "1664": "New York" }, "names: the short map survives editing");
	eq(nameRows(["New York (1664 – 1897)", "Old York until 1600"]), [{ name: "New York", from: "1664", to: "1897" }, { name: "Old York", from: "", to: "1600" }], "names: one-line forms read as rows");
	eq(readNames({ "1625": "New Amsterdam", "1664": "New York" }, cal)!.map((n) => [n.name, !!n.to]), [["New Amsterdam", true], ["New York", false]], "names: the short map, each until the next");
	// A battle with no sides fights as its war, without its result; an alliance stands for its members.
	const ref = (name: string) => ({ key: name, name, resolved: true });
	const notes: Record<string, unknown> = {
		War: { key: "War", name: "The Great War", type: "event", sides: [{ party: ref("League"), side: "A", outcome: "won" }, { party: ref("Rome"), side: "B", outcome: "lost" }] },
		League: { key: "League", name: "League", type: "culture", alliance: [ref("Athens"), ref("Sparta")] },
	};
	const fakeIndex = { get: (k: string) => notes[k], all: () => [] } as never;
	const battle = { key: "B", name: "Battle of the Bridge", type: "event", war: ref("War") } as never;
	eq(sidesOf(fakeIndex, battle).map((s) => [s.party.name, s.side, s.outcome]), [["Athens", "A", undefined], ["Sparta", "A", undefined], ["Rome", "B", undefined]], "sides: a battle inherits its war's, and an alliance brings its members");
	const occ = (v: unknown) => readOccupied(v, resolve as never, cal)!.map((o) => [o.land.name, o.by.name, !!o.from, !!o.to]);
	eq(occ("[[L]], [[M]] by [[X]] (1240 – 1241)"), [["L", "X", true, true], ["M", "X", true, true]], "occupied: one line, several lands, with dates");
	eq(occ(["[[L]] by [[X]]"]), [["L", "X", false, false]], "occupied: no dates, it lasts as long as the event");
	eq(f.occupied.write(f.occupied.read(["[[L]] by [[X]] (1240 – 1241)"])), ["[[L]] by [[X]] (1240 – 1241)"], "occupied: survives editing");
	// Tags follow the vault's standard.
	const vaultTags = [
		{ type: "event", tags: ["Event_War", "Event_Massive", "Nation_Virginia"] },
		{ type: "event", tags: ["#Event_Treaty", "Event_Massive"] },
		{ type: "event", tags: ["Event_War", "Nation_England"] },
		{ type: "person", tags: ["Character", "Character_Male"] },
		{ type: "person", tags: ["Character", "Character_Female"] },
		{ type: "person", tags: ["Character"] },
	];
	const known = vaultTags.flatMap((n) => n.tags);
	eq(["event war", "EVENT-WAR", "#event_war"].map((t) => standardTag(t, known)), ["Event_War", "Event_War", "Event_War"], "tags: written the way the vault writes them");
	eq(standardTag("old sea king", known), "Old_Sea_King", "tags: a new tag follows the vault's capitals and underscores");
	eq(standardTag("my tag", ["lower", "case"]), "my_tag", "tags: a lowercase vault stays lowercase");
	eq(standardTagsFor("event", ["war"], "war", vaultTags), ["Event_War"], "tags: an event of a kind gets that kind's tag");
	eq(standardTagsFor("event", ["treaty"], "treaty", vaultTags), ["Event_Treaty"], "tags: a common tag with a value isn't given to what it isn't true of");
	eq(standardTagsFor("event", ["England"], undefined, vaultTags), ["Nation_England"], "tags: a fact can name a tag");
	eq(standardTagsFor("person", ["Virginia"], undefined, vaultTags).includes("Nation_Virginia"), true, "tags: a fact's tag can come from another kind of note");
	eq(standardTagsFor("event", [], "siege", vaultTags).includes("Event_Siege"), true, "tags: a new kind follows the type's pattern");
	eq(standardTagsFor("person", ["male"], undefined, vaultTags).sort(), ["Character", "Character_Male"], "tags: people get the shared tag and their gender's");
	eq(standardTagsFor("event", ["war"], "war", []), [], "tags: an untagged vault gets nothing it doesn't use");
	// The rule of inheritance isn't a holder.
	eq(holdersProperty({ succession: "male-preference" }), undefined, "holders: a succession rule is not a person");
	eq(holdersProperty({ succession: ["[[A]]"] }), ["[[A]]"], "holders: succession can still list them");
	eq(holdersProperty({ succession: "[[A]] (1200 – 1210)" }), "[[A]] (1200 – 1210)", "holders: one linked line counts");
	eq(holdersProperty({ holders: ["[[B]]"], succession: "agnatic" }), ["[[B]]"], "holders: holders: wins");

	// One history for both views: everything that happened to a nation, in its shape.
	{
		const y = (n: number) => parseDate(String(n), cal)!;
		const r = (key: string) => ({ key, name: key, resolved: true });
		const base = { calendar: "gregorian", cultures: [], places: [], relations: [], parents: [], props: {}, tags: [] };
		const nation = { ...base, key: "England", name: "England", type: "culture", start: y(1000), names: [{ name: "Old England", to: y(1100) }, { name: "England", from: y(1100) }], holders: [{ ref: r("Ann"), from: y(1200) }] };
		const war = { ...base, key: "War", name: "The War", type: "event", start: y(1250), end: y(1260), sides: [{ party: r("England"), side: "A" }], occupied: [{ land: r("England"), by: r("Rome"), from: y(1255), to: y(1256) }] };
		const treaty = { ...base, key: "Pact", name: "Pact", type: "event", category: "treaty", start: y(900), cultures: [{ ref: r("England") }] };
		const king = { ...base, key: "Bo", name: "Bo", type: "person", start: y(1270), props: { reign: "1300 - 1310" }, cultures: [{ ref: r("England") }] };
		const notes = [nation, war, treaty, king];
		const fakeIdx = { version: 1, all: (t?: string) => notes.filter((n) => !t || n.type === t), get: (k: string) => notes.find((n) => n.key === k) };
		const tree = { nodes: new Map([["England", { key: "England", holder: r("Bo"), children: [], rank: 2 }]]), roots: ["England"], holdings: new Map([["Bo", ["England"]]]) };
		const plugin = { index: fakeIdx, realms: () => tree, calendars: { get: () => cal }, openEndOf: () => undefined } as never;
		const marks = historyOf(plugin, nation as never, [y(1000).start, y(1400).end]);
		eq(marks.map((m) => [m.kind, m.shape]), [["rename", "diamond"], ["reign", "chevron"], ["event", "arrow"], ["occupation", "hatch"]].concat(marks.some((m) => m.key === "Bo") ? [["reign", "chevron"]] : []), "history: renamings, holders, wars and occupations, oldest first");
		eq(marks.some((m) => m.key === "Pact"), false, "history: an event outside the nation's dates isn't on its bar");
		eq(historyOf(plugin, nation as never).some((m) => m.key === "Pact"), true, "history: without limits, every event is listed");
		eq(marks.every((m, i) => i === 0 || m.day >= marks[i - 1].day), true, "history: in date order");
	}

	// Shapes tell a nation's history apart.
	const cats = ["coronation", "kind:person", "treaty", "~event"];
	const shapes = [shapeFor("rename", "kind:rename", undefined), shapeFor("reign", "kind:reign", undefined), shapeFor("occupation", "kind:occupation", undefined), shapeFor("event", "x", "war"), shapeFor("event", "x", "battle"), shapeFor("event", "coronation", undefined, cats), shapeFor("event", "treaty", undefined, cats)];
	eq(new Set(shapes).size, shapes.length, "shapes: no two categories share one");
	eq(new Set(["diamond", "arrow", "chevron", "battle", "hatch", "square", "hexagon", "triangle", "star", "round"].map((s) => markPath(s as "diamond", 7, 7))).size, 10, "shapes: each draws differently");
	eq([shapeFor("person", "kind:person", undefined), shapeFor("event", "~event", undefined, cats)], ["round", "round"], "shapes: lifespans and uncategorised events stay plain");

	// Normalising: the vault's own scheme, wherever a note's facts justify it.
	const note = (path: string, type: string, tags: string[], facts: string[] = []) => ({ path, type, tags, facts });
	const scheme = [
		note("A.md", "person", ["Character", "Character_England", "Character_Dead"]),
		note("B.md", "person", ["Character", "Character_England"]),
		note("C.md", "person", ["Character"], ["World", "England", "dead"]),
		note("D.md", "person", ["character_england"], ["England"]),
		note("E.md", "place", ["Title", "Region_Small"]),
		note("F.md", "place", ["Title"]),
		note("G.md", "place", ["Region"], ["Small"]),
	];
	const marks = { keys: ["type", "cr_type"], tags: true, prefix: "", custom: { place: "Title" } };
	eq(markedType({ tags: ["City"] }, marks), "place", "type: a kind tag marks the type");
	eq(markedType({ tags: ["Title"] }, marks), "place", "type: the vault's own type tag counts");
	eq(markedType({ Type: "event", tags: ["City"] }, marks), "event", "type: a property wins over tags");
	eq(markedType({ tags: ["Starport"] }, marks), null, "type: a word that isn't a type tag marks nothing");
	eq(markedType({ tags: ["uv/place"] }, { ...marks, prefix: "uv/" }), "place", "type: tags under the prefix");
	eq(markedType({ tags: ["place"] }, { ...marks, prefix: "uv/" }), null, "type: without the prefix they don't count");
	eq(markedType({ tags: ["City"] }, { ...marks, tags: false }), null, "type: tags off");
	eq(typeFromTag("Title", "", { place: "Title" }), "place", "type: custom type tag");
	eq([isKindTag("city", "place"), isKindTag("starport", "place"), isKindTag("place", "place"), isKindTag("battle", "place")], [true, false, false, false], "kind: only a specific type tag of the same type is a kind tag");
	eq(readCategory({}, ["Region", "Region_Gigantic", "Continent"], "place"), "continent", "kind: a continent's kind is continent, not region");
	eq(readCategory({}, ["Region", "Mountains"], "place"), "mountains", "kind: a landform tag is the kind");
	eq(readCategory({}, ["Region"], "place"), "region", "kind: just a region");
	eq([kindLabel("space station"), kindLabel("space_station"), kindLabel(undefined)], ["Space station", "Space station", ""], "kind: read as words");
	eq(kindChoices(["conflict", "Conflict", "treaty", undefined], "Battle, treaty, birth…").map((c) => `${c.kind}:${c.count}`), ["conflict:2", "treaty:1", "battle:0", "birth:0"], "kind: the vault's own first, then the setting's examples");
	const bounds = timeBoundaries([{ start: { start: 10, end: 12 }, territories: [{ from: { start: 20, end: 20 }, to: { start: 30, end: 35 } }], names: [{ name: "X", day: 25 }], file: { parent: { start: 99, end: 99 } } }]);
	eq(bounds, [10, 13, 20, 21, 25, 30, 36], "time: every start, the day after every end, and one-day changes (not the file's)");
	eq([timeStep(bounds, undefined), timeStep(bounds, 5), timeStep(bounds, 10), timeStep(bounds, 12), timeStep(bounds, 13), timeStep(bounds, 40)], [-1, 0, 1, 1, 2, 7], "time: days in one stretch share a step");
	{
		// The map's change days (spec 5.2 §4.3): lands, groups and transfers count; other events and people's own lives don't.
		const days = mapChangeDays([
			{ type: "place", territories: [{ from: { start: 20, end: 20 } }], start: { start: 10, end: 10 } },
			{ type: "culture", territories: [], holders: [{ from: { start: 40, end: 40 }, to: { start: 50, end: 50 } }] },
			{ type: "event", territories: [], start: { start: 60, end: 60 }, transfers: [{ land: { key: "a" } }] },
			{ type: "event", territories: [], start: { start: 70, end: 70 } },
			{ type: "person", territories: [], start: { start: 80, end: 80 }, cultures: [{ from: { start: 90, end: 90 } }] },
			{ type: "object", territories: [{ to: { start: 100, end: 100 } }] },
		] as unknown as MapDated[]);
		eq(days, [10, 11, 20, 21, 40, 41, 50, 51, 60, 90, 91, 100, 101], "map days: lands, holders, transfers, people's houses; not a plain event or a birth");
		eq([timeStep(days, 61), timeStep(days, 89)], [9, 9], "map days: a slider step between a transfer and the next change redraws no territory");
	}
	{
		// One refresh per batch: calls before the scheduled run fold into it; a later call schedules again.
		let runs = 0;
		const queue: (() => void)[] = [];
		const go = coalesce(() => runs++, (f) => queue.push(f));
		for (let i = 0; i < 12; i++) go();
		eq([runs, queue.length], [0, 1], "batch: twelve notes saved schedule one refresh");
		queue.shift()!();
		go();
		eq([runs, queue.length], [1, 1], "batch: it runs once, and the next change schedules again");
	}
	eq(moveTarget("A/Note.md", false, "B/C"), "B/C/Note.md", "move: a note lands in the folder");
	eq(moveTarget("A/Note.md", false, ""), "Note.md", "move: the root is a place too");
	eq(moveTarget("A/Note.md", false, "A"), undefined, "move: already there");
	eq(moveTarget("A/B", true, "A/B/C"), undefined, "move: a folder can't go inside itself");
	eq(moveTarget("A/B", true, "A/B"), undefined, "move: nor onto itself");
	eq(moveTarget("A/B", true, "A/Bee"), "A/Bee/B", "move: a folder with a similar name is another folder");
	eq(followPath("A/B/Note.md", "A/B", "C/B"), "C/B/Note.md", "move: what's inside follows");
	eq(followPath("A/Bee", "A/B", "C/B"), "A/Bee", "move: a similar name stays");
	const fixed = tagFixes(scheme, { person: "Character", place: "Title" });
	const fixOf = (p: string) => fixed.find((f) => f.path === p);
	eq(fixOf("C.md")?.add, ["Character_Dead", "Character_England"], "normalise: a note gains its type's tags that its facts justify");
	eq(fixOf("D.md")?.rename, [["character_england", "Character_England"]], "normalise: a stray spelling becomes the usual one");
	eq(fixOf("D.md")?.add, ["Character"], "normalise: the tag that marks a type goes on, once most of the type have it");
	eq(fixOf("A.md"), undefined, "normalise: a note that follows the scheme is left alone");
	eq(fixOf("G.md")?.add.includes("Title"), true, "normalise: the required tag is the only plain one spread");
	eq(fixOf("E.md"), undefined, "normalise: other tags aren't spread by being common");
	eq(tagFixes([note("X.md", "person", [], ["England"]), note("Y.md", "event", ["Event_England"])]), [], "normalise: a tag is only given to the type that uses it");
	const rare = [note("A.md", "place", ["Location_England"], ["England"]), ...["B", "C", "D", "E"].map((n) => note(`${n}.md`, "place", ["Title"], ["England"]))];
	eq(tagFixes(rare), [], "normalise: a tag only one note in five uses is a leftover, not the scheme");
	const groups = [note("A.md", "culture", ["Family", "Family_Noble"], ["Noble"]), note("B.md", "culture", ["Family"], ["Noble"]), note("C.md", "culture", ["Faith"], ["Noble"])];
	eq(tagFixes(groups).map((x) => [x.path, x.add]), [["B.md", ["Family_Noble"]]], "normalise: a family's tags stay within the family");
	eq(tagFixes([]), [], "normalise: an empty vault has nothing to do");
	eq(factsFromPath("The World/England/Greenwich.md"), ["The World", "England"], "normalise: folders are facts, the file isn't");

	// The creator's form lands in the note's properties.
	const typedLine = { name: "Ann", type: "person" as const, places: [], participants: [], cultures: [], parents: [], leaders: [], tags: [], unknown: [] };
	{
		const front: Record<string, unknown> = { lifespan: null, birthplace: "", allies: [], mentors: [null, " "], reign: undefined, gender: "female", parents: ["[[Bea]]"], tags: ["Character_Person"], born: 0, alive: false };
		dropEmptyProperties(front);
		eq(front, { gender: "female", parents: ["[[Bea]]"], tags: ["Character_Person"], born: 0, alive: false }, "creator: empty properties are dropped, filled and zero/false ones stay");
	}
	// Adding relatives by name: links only, no notes.
	eq(parseNames("Anna\n- [[Bert|B]]\n  \nanna; Carl"), ["Anna", "Bert", "Carl"], "relatives: names split, unwrapped, repeats dropped");
	{
		const front: Record<string, unknown> = { child: "[[Anna]]" };
		eq(addLinks(front, ["children", "child"], "children", ["[[anna]]", "[[Bert]]"]), 1, "relatives: a link already there isn't added twice");
		eq(front, { child: ["[[Anna]]", "[[Bert]]"] }, "relatives: the spelling the note already uses is kept");
		const blank: Record<string, unknown> = {};
		addLinks(blank, ["parents"], "parents", ["[[Cy]]"]);
		eq(blank, { parents: ["[[Cy]]"] }, "relatives: a new list is made when there isn't one");
	}
	// Relatives of relatives: families written as lines, so a relative with no note can have relatives too.
	{
		const kin = parseKin(["Bob + Mary > Carol, Dan", "- [[Carol|Caz]] + Eric > Frank", "Gwen + Hal", "Loner"]);
		eq(kin.parentOf.map(([p, c]) => `${p}>${c}`), ["Bob>Carol", "Bob>Dan", "Mary>Carol", "Mary>Dan", "Carol>Frank", "Eric>Frank"], "kin: each parent on a line is a parent of each child");
		eq(kin.partners, [["Bob", "Mary"], ["Carol", "Eric"], ["Gwen", "Hal"]], "kin: names joined by + are partners, a lone name says nothing");
		eq(kinLines("a > b\nc + d"), ["a > b", "c + d"], "kin: one text with line breaks is read as lines");
		const lines: string[] = ["Bob + Mary > Carol"];
		eq([addKinChildren(lines, ["Mary", "Bob"], ["Dan", "carol"]), lines], [1, ["Bob + Mary > Carol, Dan"]], "kin: new children join the line already written for those parents");
		eq([addKinChildren(lines, ["Carol"], ["Frank"]), lines[1]], [1, "Carol > Frank"], "kin: a relative with no note gets a line of their own");
		eq([addKinPartner(lines, "Bob", "mary"), addKinPartner(lines, "Gwen", "Hal"), lines[2]], [0, 1, "Gwen + Hal"], "kin: partners already tied by a line are not added twice");
	}	eq(quickAddFrontmatter(withFields(typedLine, { date: "1200", gender: "female", occupation: "scribe", birthPlace: "London", parents: ["Bea"] })), { born: "1200", gender: "female", occupation: "scribe", birthplace: "[[London]]", parents: ["[[Bea]]"] }, "creator: a person's form");
	{
		const lines = ["Bob + Mary > Carol, Dan", "Carol + Eric > Frank", "Gwen + Hal"];
		eq(forgetKin(lines, "carol"), ["Bob + Mary > Dan", "Eric > Frank", "Gwen + Hal"], "kin: forgetting someone takes them off every line, keeping the rest");
		eq(forgetKin(["Gwen + Hal", "Ann > Ben"], "Gwen"), ["Ann > Ben"], "kin: a couple left with one person and no children goes");
		eq(forgetKin(["Ann > Ben"], "Ben"), [], "kin: a parent left with no children goes");
	}
	{
		const front: Record<string, unknown> = { tags: ["a"], aliases: null, reign: "", allies: [], mentors: [null, " "], born: 0, alive: false, gender: "female", position: { start: 1 } };
		eq(emptyKeys(front), ["aliases", "reign", "allies", "mentors"], "empty properties: blank, empty lists and lists of blanks are found; zero and false are not");
		eq([dropEmpty(front).length, Object.keys(front)], [4, ["tags", "born", "alive", "gender", "position"]], "empty properties: they go, the rest stays");
	}
	eq(quickAddFrontmatter(withFields({ ...typedLine, name: "Siege", type: "event" }, { date: "1200", war: "The War", importance: "5" })), { date: "1200", war: "[[The War]]", importance: 5 }, "creator: an event's form");
	eq(quickAddFrontmatter(withFields({ ...typedLine, name: "Guild", type: "culture" }, { cultures: ["Crown"] })), { "parent-cultures": ["[[Crown]]"] }, "creator: a group's parent");
	eq(quickAddFrontmatter(withFields({ ...typedLine, name: "Guild", type: "culture" }, { cultures: ["Crown"], descent: "splits-off" })), { "parent-cultures": ["[[Crown]]"], descent: "splits-off" }, "creator: how a group descends is written as descent:");

	// Timeline rows don't depend on the zoom, and nothing in a row overlaps at or above the scale they're packed at.
	const tlItems = [
		{ id: "war", start: 0, end: 1000, point: false, labelWidth: 40 },
		{ id: "a", start: 100, end: 100, point: true, labelWidth: 60 },
		{ id: "b", start: 120, end: 120, point: true, labelWidth: 60 },
		{ id: "c", start: 1200, end: 1400, point: false, labelWidth: 40 },
	];
	const packed = packRows(tlItems, 0.5);
	eq(packed.rows.get("war"), 0, "timeline: the long bar takes the first row");
	eq(packed.rows.get("a") === packed.rows.get("b"), false, "timeline: points with labels in the way get their own rows");
	eq(packed.rows.get("c"), 0, "timeline: a row is reused once it's free");
	eq(packRows([...tlItems].reverse(), 0.5).rows.get("a"), packed.rows.get("a"), "timeline: rows don't depend on the order things arrive in");
	// Nations get taller rows; marks too close to read stack up.
	eq(rowLayout(3, new Set([1]), 28, 40), { top: [0, 28, 68], height: [28, 40, 28], total: 96 }, "rows: a nation's row is as tall as the lineage's");
	eq(rowLayout(1, new Set([0]), 50, 40).height, [50], "rows: taller rows stay taller");
	eq(stackLevels([0, 5, 8, 30, 33, 100]), [0, 1, 2, 0, 1, 0], "marks: close ones stack, and the next clear one starts again");
	eq(stackLevels([0, 11, 22]), [0, 0, 0], "marks: ones with room stay level");
	eq(stackLevels([]), [], "marks: none to stack");
	// Arrows follow the dates.
	const longWar = { left: 100, right: 500, top: 10, bottom: 30 };
	const nums = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
	const xs = (d: string) => nums(d).filter((_, i) => i % 2 === 0);
	eq(nums(causePath(longWar, { left: 300, right: 340, top: 60, bottom: 80 })).slice(0, 2), [284 - 0, 30], "arrows: leave the bar when the effect begins, not at its end");
	eq(Math.max(...xs(causePath(longWar, { left: 300, right: 340, top: 60, bottom: 80 }))) <= 298, true, "arrows: never go past the effect and double back");
	eq(nums(causePath(longWar, { left: 300, right: 340, top: -40, bottom: -20 }))[1], 10, "arrows: leave from the top when the effect is above");
	eq(nums(causePath(longWar, { left: 600, right: 640, top: 60, bottom: 80 })).slice(0, 2), [500, 20], "arrows: from the end once the cause is over");
	const after = xs(causePath(longWar, { left: 510, right: 540, top: 60, bottom: 80 }));
	eq(after.every((x, i) => i === 0 || x >= after[i - 1]), true, "arrows: a close effect doesn't overshoot");
	eq(nums(causePath(longWar, { left: 110, right: 140, top: 60, bottom: 80 })).slice(0, 2), [100, 30], "arrows: an effect at the very start leaves from the bar's start");

	// Smart reader: facts in the text, and not the facts of other people.
	const places = ["Greenwich", "London"], people = ["Margaret Tudor", "Henry Tudor", "Anne Boleyn"];
	const facts = (md: string, name = "Henry Tudor", type = "person", has: ReadField[] = []) => readNote(md, {
		name, type,
		has: (f, about) => !about && has.includes(f),
		isDate: (t) => !!parseDate(t, cal),
		place: (n) => places.find((p) => p === n),
		person: (n) => people.find((p) => p === n || p.startsWith(n)),
	}).map((f) => [f.about ?? "", f.field, f.value]);
	eq(sentencesOf("Born c. 1240 in 1262 C.E. near St. John. He lived."), ["Born c. 1240 in 1262 C.E. near St. John.", "He lived."], "reader: abbreviations don't end a sentence");
	eq(cleanBody("---\nborn: 1\n---\n# Head\n**Bold** [[A|b]] text\n```\ncode\n```\n- item\n"), ["Bold [[A]] text", "item"], "reader: only prose is read");
	eq(facts("Henry Tudor was born in 1240 at [[Greenwich]] and died in 1301 in London."), [["", "born", "1240"], ["", "birthPlace", "[[Greenwich]]"], ["", "died", "1301"], ["", "deathPlace", "[[London]]"]], "reader: birth and death, dates and places");
	eq(facts("Henry Tudor (1240 – 1301) was a blacksmith."), [["", "born", "1240"], ["", "died", "1301"], ["", "occupation", "blacksmith"]], "reader: dates in brackets at the opening, and a trade");
	eq(facts("He worked as a ship's carpenter in Greenwich."), [["", "occupation", "ship's carpenter"]], "reader: worked as anything");
	eq(facts("She became the most famous court physician of her age."), [["", "occupation", "physician"]], "reader: a trade after some describing words");
	eq(facts("His father was born in 1200. Her son died in 1250. His father was a blacksmith."), [], "reader: family members' lives aren't the note's");
	eq(facts("[[Margaret Tudor]] (b. 1200) married him. [[Anne Boleyn]] was born in 1210."), [["Margaret Tudor", "born", "1200"], ["Anne Boleyn", "born", "1210"]], "reader: another person's dates go on their note");
	eq(facts("He was born in 1240.", "Henry Tudor", "person", ["born"]), [], "reader: what the note already has isn't suggested");
	eq(facts("Greenwich was born in fire in 1240. Nobody knows when it fell."), [], "reader: a sentence about something unknown says nothing");
	eq(facts("He was a good man. She was the best of friends. He was a friend of the general."), [], "reader: was a… needs a real trade, and to be theirs");
	eq(facts("The battle was fought on 14 May 1243 near Greenwich.", "Battle of Greenwich", "event"), [["", "date", "14 May 1243"]], "reader: when an event happened");
	eq(facts("Greenwich was founded in 1102 by settlers.", "Greenwich", "place"), [["", "founded", "1102"]], "reader: when a place began");
	eq(facts("Henry was born in 1240, and died in 1301."), [["", "born", "1240"], ["", "died", "1301"]], "reader: a first name alone is the note");

	// Undo puts back what a step changed, and nothing else.
	const changes = changesBetween({ a: 1, b: [1], gone: "x" }, { a: 2, b: [1], added: true });
	eq(changes, { a: 1, gone: "x", added: undefined }, "undo: a step holds only what changed, as it was");
	const handEdited: Record<string, unknown> = { a: 2, b: [1], added: true, born: "1200" };
	restoreFront(handEdited, changes);
	eq(handEdited, { a: 1, b: [1], born: "1200", gone: "x" }, "undo: a property typed by hand since stays");
	// Redo: what undo replaced is exactly what puts it back.
	const edited: Record<string, unknown> = { a: 2, b: [1], added: true, born: "1200" };
	const redo = restoreFront(edited, changes);
	eq(redo, { a: 2, gone: undefined, added: true }, "redo: undo reports what it replaced, undefined for what was missing");
	restoreFront(edited, redo);
	eq(edited, { a: 2, b: [1], born: "1200", added: true }, "redo: running it again brings the edit back exactly");
	const step = { label: "s", at: 0, notes: [] as { path: string; before: Record<string, unknown> }[] };
	addToStep(step, "A.md", { a: 1 });
	addToStep(step, "A.md", { a: 2, b: 3 });
	eq(step.notes, [{ path: "A.md", before: { a: 1, b: 3 } }], "undo: a note edited twice in a step goes back to the first value");
	const moved = [{ label: "s", at: 0, notes: [{ path: "Old/A.md", before: {} }, { path: "Older/B.md", before: {} }] }];
	renameInSteps(moved, "Old", "New");
	renameInSteps(moved, "Older/B.md", "Older/C.md");
	eq(moved[0].notes.map((n) => n.path), ["New/A.md", "Older/C.md"], "undo: steps follow notes and folders that are renamed");
	const long: typeof step[] = [];
	for (let i = 0; i <= MAX_UNDO; i++) remember(long, { ...step, at: i });
	eq([long.length, long[0].at], [MAX_UNDO, 1], "undo: only the newest steps are kept");

	// The history survives a restart, added properties included.
	const saved = readHistory(writeHistory([{ label: "s", at: 5, notes: [{ path: "A.md", before: { a: 1, added: undefined } }] }]));
	eq([saved[0].label, saved[0].at, "added" in saved[0].notes[0].before, saved[0].notes[0].before.a], ["s", 5, true, 1], "undo: a saved step still knows which properties it added");
	const restored: Record<string, unknown> = { a: 2, added: "x" };
	restoreFront(restored, saved[0].notes[0].before);
	eq(restored, { a: 1 }, "undo: a saved step takes its added properties off again");
	eq([readHistory("not json"), readHistory("{}"), readHistory('[{"label":1},{"label":"x","at":1,"notes":[{"path":3}]}]')], [[], [], []], "undo: an unreadable history file means no history");
	const two = [{ label: "old", at: 1, notes: [{ path: "A.md", before: { big: "x".repeat(500) } }] }, { label: "new", at: 2, notes: [{ path: "B.md", before: { a: 1 } }] }];
	eq(readHistory(writeHistory(two, 200)).map((s) => s.label), ["new"], "undo: when the file would be too big, the oldest steps go");

	// Links worked out from other notes are cleared, so they can't outlive their source.
	const child = { parents: [{ key: "W", name: "W", resolved: true }, { key: "A", name: "A", resolved: true, inferred: true }], parentCultures: [{ key: "C", name: "C", resolved: true, inferred: true }], map: { key: "M", name: "M", resolved: true, inferred: true } } as never as Parameters<typeof clearInferred>[0];
	clearInferred(child);
	eq([child.parents.map((p) => p.key), child.parentCultures.length, child.map], [["W"], 0, undefined], "index: inferred parents, branches and maps are cleared, written ones stay");
	{ const e = { parents: [], parentCultures: [], locatedIn: { key: "R", name: "R", resolved: true, inferred: true }, cultures: [{ ref: { key: "G", name: "G", resolved: true, inferred: true } }, { ref: { key: "H", name: "H", resolved: true } }] } as never as { locatedIn?: unknown; cultures: { ref: { key: string } }[] }; clearInferred(e as never); eq([e.locatedIn, e.cultures.map((c) => c.ref.key)], [undefined, ["H"]], "derived: ties read from the other side (contains:, members:) are cleared before each rebuild"); }
	{
		const r = (key: string, inferred?: boolean) => ({ key, name: key, resolved: true, inferred });
		const a = { parents: [], parentCultures: [], holders: [{ ref: r("Henry VII") }, { ref: r("Henry VIII", true) }] } as never as { holders?: { ref: { key: string } }[] };
		const b = { parents: [], parentCultures: [], holders: [{ ref: r("Elizabeth I", true) }] } as never as { holders?: unknown[] };
		clearInferred(a as never);
		clearInferred(b as never);
		eq([a.holders?.map((h) => h.ref.key), b.holders], [["Henry VII"], undefined], "derived: holders read from a person's note are cleared before each rebuild, written ones stay");
	}

	// Only what the index reads counts as a change.
	const cached = { frontmatter: { born: "1200" }, tags: [{ tag: "#a", position: 1 }], links: [{ link: "B", position: 1 }] };
	eq(noteSignature(cached) === noteSignature({ ...cached, tags: [{ tag: "#a", position: 9 }], links: [{ link: "B", position: 9 }] }), true, "index: text moving in the body isn't a change");
	eq(noteSignature(cached) === noteSignature({ ...cached, frontmatter: { born: "1201" } }), false, "index: a changed property is");
	eq(noteSignature(cached) === noteSignature({ ...cached, links: [] }), false, "index: a removed link is");

	// Date ranges, with or without spaces.
	eq(["1277-1278", "1277–1278", "1277 – 1278", "1277 - 1278 C.E."].map((s) => splitSpan(s)), [["1277", "1278"], ["1277", "1278"], ["1277", "1278"], ["1277", "1278 C.E."]], "spans: spaces or none");
	eq(["1243-05-14", "1243-05", "1240 –", "– 1241", ""].map((s) => splitSpan(s)), [["1243-05-14", ""], ["1243-05", ""], ["1240", ""], ["", "1241"], ["", ""]], "spans: single dates stay whole, open ends stay open");
	eq(resourcePaths("app://abc123/C:/Vault/Maps/Old%20map.png?1700"), ["C:/Vault/Maps/Old map.png", "Vault/Maps/Old map.png", "Maps/Old map.png", "Old map.png"], "resource address: tails, longest first, decoded, no query");
	eq([resourcePaths("a.png"), resourcePaths("app://x/100%.png"), resourcePaths("")], [["a.png"], ["100%.png"], []], "resource address: a bare name, a stray %, nothing");
	eq(readOccupied("[[L]] by [[X]] (1240-1241)", resolve as never, cal)!.map((o) => [!!o.from, !!o.to]), [[true, true]], "occupied: a range without spaces reads both dates");

	// How long an occupation lasts.
	const inYear = (y: number) => parseDate(String(y), cal)!;
	const land = { key: "L", name: "L", resolved: true }, by = { key: "X", name: "X", resolved: true };
	const wars = [{ start: inYear(1240), end: inYear(1245), occupied: [{ land, by, from: inYear(1241), to: inYear(1242) }, { land: by, by: land }] }];
	const occIndex = { all: () => wars } as never;
	const occAt = (y: number) => occupationsAt(occIndex, inYear(y).start).length;
	eq([occAt(1239), occAt(1240), occAt(1241), occAt(1243), occAt(1246)], [0, 1, 2, 1, 0], "occupied: dated ones keep their dates, undated ones last the war");
	const byLand = occupationsByLand({ all: () => wars } as never);
	eq([byLand.get("L")?.[0].by.name, byLand.get("L")?.[0].firstDay === inYear(1241).start, byLand.get("X")?.[0].firstDay === inYear(1240).start], ["X", true, true], "occupied: listed by land, with the days each ran");

	const refs = readTimedRefs([{ alias: "cultures", value: ["[[House]] (king, 1220 – 1258)"] }], ((t: string) => ({ key: t, name: t })) as never, cal, ["cultures"], []);
	eq([refs[0].ref.name, refs[0].role, !!refs[0].from, !!refs[0].to], ["House", "king", true, true], "dated links: role and dates on one line");
}
{
	const sq = (x: number, y: number, s: number): [number, number][] => [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
	const area = (key: string, points: [number, number][], chain: string[] = [key]) => ({ key, name: key, n: 0, points, chain });
	const kinds = (issues: { kind: string; key: string }[]) => issues.map((i) => `${i.kind}:${i.key}`).sort();
	eq(kinds(checkBorders([area("A", sq(0, 0, 100)), area("B", sq(100, 0, 100))], { mapSize: 1000 })), [], "borders: neighbours meeting on one line are fine");
	eq(checkBorders([area("A", sq(0, 0, 100)), area("B", sq(60, 0, 100))], { mapSize: 1000 }).map((i) => i.kind), ["overlap"], "borders: overlapping neighbours are found");
	eq(kinds(checkBorders([area("A", sq(0, 0, 100)), area("B", sq(103, 0, 100))], { mapSize: 4000 })), ["gap:A"], "borders: a thin gap between neighbours is found");
	eq(kinds(checkBorders([area("A", sq(0, 0, 100)), area("B", sq(150, 0, 100))], { mapSize: 4000 })), [], "borders: a wide channel (a river) between neighbours isn't a gap");
	eq(kinds(checkBorders([area("P", sq(0, 0, 100)), area("C", sq(50, 0, 100), ["P", "C"])], { mapSize: 1000 })).includes("outside:C"), true, "borders: a land sticking out of its parent is found");
	eq(kinds(checkBorders([area("P", sq(0, 0, 100)), area("C", sq(0, 0, 30), ["P", "C"])], { mapSize: 1000 })), ["partial:P"], "borders: a land only partly filled by its sub-lands is noted");
	eq(kinds(checkBorders([area("P", sq(0, 0, 100)), area("C", sq(100, 0, 60), ["P", "C"])], { mapSize: 1000 })), [], "borders: a sub-land wholly beside its liege (held besides its own land) is fine");
	eq(kinds(checkBorders([area("X", [[0, 0], [100, 100], [100, 0], [0, 100]])], { mapSize: 1000 })), ["crossed:X"], "borders: a figure-of-eight border is found");
	{
		// A square 3 px right of its neighbour: its near side moves onto the neighbour's, the far side stays.
		const a: [number, number][] = [[103, 0], [203, 0], [203, 100], [103, 100]];
		const b = sq(0, 0, 100);
		const { ring, moved } = snapToNeighbour(a, b, 6);
		eq([moved, ring.some((q) => q[0] === 203), ring.filter((q) => q[0] === 100).length], [2, true, 2], "gaps: only the near corners move, onto the neighbour's border");
		eq(kinds(checkBorders([area("A", ring), area("B", b)], { mapSize: 4000 })), [], "gaps: after snapping the two meet on one line");
		const far: [number, number][] = [[150, 0], [250, 0], [250, 100], [150, 100]];
		eq(snapToNeighbour(far, b, 6).moved, 0, "gaps: nothing beyond the reach moves (a river stays a river)");
	}
	{
		// Two counties with a hairline gap: one realm outline around both; a long realm's name runs along it.
		const left: [number, number][] = [[0, 0], [100, 0], [100, 60], [0, 60]];
		const right: [number, number][] = [[101, 0], [300, 0], [300, 60], [101, 60]];
		const shape = realmShape([left, right], [150, 30]);
		const ob = boxOf(shape.outline[0] ?? []);
		eq([shape.outline.length, Math.round(ob.x0 / 5), Math.round(ob.x1 / 5)], [1, 0, 60], "strategy map: one outline round a realm's lands, gaps bridged");
		const c = shape.curve!;
		eq([c.from[0] < 60, c.to[0] > 240, Math.abs(c.from[1] - 30) < 6, Math.round(c.thickness / 10)], [true, true, true, 6], "strategy map: the name runs along the realm, left to right, through its middle");
		eq(nameSize("CALIFORNIA", 200, 60) > nameSize("CALIFORNIA", 200, 20), true, "strategy map: names grow with the land");
	}
	const spot = labelSpot(sq(0, 0, 100), [sq(0, 0, 50)]);
	eq([spot.p[0] > 50 || spot.p[1] > 50, spot.room > 10], [true, true], "labels: the name sits in the open part, away from a sub-land");
	eq(Math.round((mainAxis([[0, 0], [100, 10], [100, 20], [0, 10]]).angle * 180) / Math.PI / 10), 1, "labels: a long land's axis follows it");
}
// World setting: medieval by default, modern and futuristic words and defaults on top.
{
	eq(settingWords(undefined).house, "House", "setting: unset is medieval");
	eq([settingWords("modern").liege, settingWords("futuristic").houses, settingWords("futuristic").tiers], ["Superior", "Families", "galactic"], "setting: later worlds' words");
	eq(TIER_NAME_PRESETS.some(([id]) => id === settingWords("modern").tiers), true, "setting: its tier names are a preset");
	eq([guessSetting(["planet", "moon", "station", "city"]), guessSetting(["airport", "base", "factory"]), guessSetting(["castle", "planet"]), guessSetting([])], ["futuristic", "modern", undefined, undefined], "setting: guessed from kinds of place");
{
	// Existing vaults read identically: no overrides, the same words as before; plain is new and neutral.
	eq([settingWords("medieval").realm, settingWords("medieval").liege, settingWords("modern").realms, settingWords("futuristic").realm, settingWords("bogus").house], ["Realm", "Liege", "Countries", "Polity", "House"], "setting: existing words unchanged");
	eq(settingWords("plain").realm, "Group", "setting: plain is neutral");
	setWordOverrides({ realm: " Company ", house: "", nope: "x" });
	eq([settingWords("medieval").realm, settingWords("medieval").house, builtInWords("medieval").realm, settingWords("modern").liege], ["Company", "House", "Realm", "Superior"], "setting: overrides replace only the words given");
	setWordOverrides(undefined);
	eq(settingWords("medieval").realm, "Realm", "setting: no overrides, setting's words");
}
	eq([tierPresetOf(undefined), tierPresetOf(TIER_NAME_PRESETS[1][2]), tierPresetOf({ "3": { one: "Shire" } })], ["medieval", TIER_NAME_PRESETS[1][0], undefined], "setting: tier names as a preset, or the vault's own");
	eq([readCategory({ org_type: "Corporation" }, [], "culture"), readCategory({ event_type: "conflict" }, [], "event"), readCategory({ kind: "house", org_type: "nation" }, [], "culture")], ["corporation", "conflict", "house"], "setting: org_type and event_type are kinds, after kind:");
	const words = tierWordsWith("");
	eq([words.federation, words.commonwealth, words.municipality, words.kingdom], [1, 2, 6, 2], "setting: modern tier words");
	const cats = placeCategories("spaceport = #ff0000");
	eq([cats.get("spaceport")?.color, cats.get("airport")?.icon, parseMapCategories("").has("airport")], ["#ff0000", "plane", false], "setting: built-in extra kinds under the settings' own");
	setRankWords(settingWords("modern"));
	eq([relLabel("liege"), relLabel("liege", true)], ["Superior", "Subordinates"], "setting: rank labels follow it");
	setRankWords(settingWords("medieval"));
	eq(relLabel("vassals"), "Vassals", "setting: back to medieval");
}
{
	// The tag scheme: Type_Kind, Type_Kind_Name, Type_Field_Value.
	eq([parseTag("Group_Nation_United_States"), parseTag("Character_Status_Dead"), parseTag("Place_SpaceStation"), parseTag("Nation_England"), parseTag("Character"), parseTag("uv/Place_City", "uv")], [
		{ role: "member", type: "culture", kind: "nation", name: "United States" },
		{ role: "fact", type: "person", field: "status", value: "dead" },
		{ role: "kind", type: "place", kind: "space station" },
		null, null,
		{ role: "kind", type: "place", kind: "city" },
	], "scheme: parse");
	eq([kindTag("place", "space station"), kindTag("person"), memberTag("culture", "nation", "United States"), factTag("person", "status", "dead")], ["Place_SpaceStation", "Character_Person", "Group_Nation_United_States", "Character_Status_Dead"], "scheme: write");
	eq(tidyKinds(["Character", "Character_Person", "Character_Noble", "Group_Family_Tudors"]), ["Character_Noble", "Group_Family_Tudors"], "scheme: one kind tag");
	eq([typeFromTag("Place_County", ""), typeFromTag("Character_Status_Dead", ""), typeFromTag("Group_Nation_United_States", "")], ["place", "person", null], "scheme: kind and fact tags mark the type, belonging tags don't");
	eq([readCategory({}, ["Place_County", "Place_Size_Small"], "place"), readCategory({}, ["Character_England", "Character_Tudors"], "person"), readCategory({}, ["Character_Person"], "person"), readCategory({}, ["Character_Gender_Male", "Character_Noble"], "person")], ["county", undefined, undefined, "noble"], "scheme: kind tag read; several older Type_Word tags say nothing");
	const words: MigrateWords = { bareType: (w) => (w.includes("_") ? null : typeFromTag(w, "", { place: "Region" })), tiers: SCHEME_TIERS, regions: SCHEME_REGIONS };
	const base = { folders: ["The World", "England"], world: "England" };
	const targets: Record<string, MigrateTarget> = { tudors: { type: "culture", kind: "family", name: "Tudors" }, "united states": { type: "place", kind: "realm", name: "United States" } };
	const run = (n: MigrateNote) => applyMigration(n.tags, migrateTags(n, (name) => (name.toLowerCase() === n.name.toLowerCase() ? { type: n.type, kind: "", name: n.name, self: true } : targets[name.toLowerCase()]), words));
	const person: MigrateNote = { ...base, type: "person", name: "Mary", tags: ["Character", "Character_England", "Character_Female", "Character_Dead", "Character_Ruler", "Nation_Tudors", "Character_Noble"] };
	const migrated = run(person);
	eq(migrated, ["Character_Person", "Place_World_England", "Character_Gender_Female", "Character_Status_Dead", "Character_Role_Ruler", "Group_Family_Tudors", "Character_Class_Noble"], "scheme: a person's older tags");
	eq(run({ ...person, tags: migrated }), migrated, "scheme: migrating twice changes nothing");
	eq(run({ ...person, kind: "noble" }).slice(0, 1), ["Character_Noble"], "scheme: a word that is the note's own kind is its kind tag");
	eq(run({ ...base, type: "place", name: "United States", tags: ["Title", "Region", "Realm", "Region_Huge", "Nation_United_States"], kind: "region", land: { nature: "realm", tier: "Kingdom" } }), ["Place_Realm", "Place_Size_Huge"], "scheme: a realm drops #Title and tags of itself");
	eq(run({ ...base, type: "place", name: "Kent", tags: ["Title", "County", "Region_Small", "Nation_United_States", "Location_England"], kind: "county", land: { nature: "realm" } }), ["Place_County", "Place_Size_Small", "Place_Realm_United_States", "Place_World_England"], "scheme: a county");
	eq(run({ ...base, type: "place", name: "Greenwich", tags: ["Title", "Region", "Region_Small"], kind: "region", land: { nature: "realm", tier: "Barony" } }), ["Place_Barony", "Place_Size_Small"], "scheme: ruled land with no tier tag takes its tier");
	eq(run({ ...base, type: "place", name: "North", tags: ["Region", "Region_Enormous", "Continent"], kind: "continent", land: { nature: "region" } }), ["Place_Continent", "Place_Size_Enormous"], "scheme: geography");
	eq(run({ ...base, type: "place", name: "Port", tags: ["City", "City_Huge", "City_Capital", "Nation_England"], kind: "city", land: { nature: "realm" } }), ["Place_City", "Place_Size_Huge", "Place_Role_Capital", "Group_Nation_England"], "scheme: a settlement; an unknown realm keeps the old word as its kind");
	eq(run({ ...base, type: "event", name: "War", tags: ["Event", "Event_War", "Event_Massive", "Event_England"] }), ["Event_War", "Event_Size_Massive", "Place_World_England"], "scheme: an event");
	eq(run({ ...base, type: "culture", name: "House", tags: ["Family", "Family_Noble", "Family_Ruler"], kind: "family" }), ["Group_Family", "Group_Class_Noble", "Group_Role_Ruler"], "scheme: a family");
	eq(run({ ...base, type: "place", name: "Kent", tags: ["Title", "County", "County"], kind: "county", land: { nature: "realm" } }), ["Place_County"], "scheme: a tag written twice");
	const m = { rename: [["Character_Dead", "Character_Status_Dead"], ["Nation_England", "Group_Nation_England"]] as [string, string][], drop: ["Title"] };
	eq(migrateBodyTags("Mary #Character_Dead of #nation_england, see [[England#Title]].\nNot #Character_Deadly. #Title here\n`#Title` stays\n```\n#Title\n```", m),
		"Mary #Character_Status_Dead of #Group_Nation_England, see [[England#Title]].\nNot #Character_Deadly. here\n`#Title` stays\n```\n#Title\n```", "scheme: tags in the text, not in links or code");
	eq(splitBody("---\ntags: [a]\n---\nText #a"), ["---\ntags: [a]\n---\n", "Text #a"], "undo: text below the properties");
	const step: UndoStep = { label: "x", at: 1, notes: [] };
	addBodyToStep(step, "a.md", "one", "two");
	addBodyToStep(step, "a.md", "two", "three");
	eq(readHistory(writeHistory([step]))[0].notes[0].body, { before: "one", after: "three" }, "undo: a note's text, earliest before and latest after, kept in the history file");
	eq(run({ ...base, type: "person", name: "Ann", tags: ["Favourite"] }), ["Favourite", "Character_Person"], "scheme: other tags stay, the kind tag is added");

	// ---- Places: type of place, kind, traits (index/placekinds.ts) ----
	eq(resolvePlace("capital"), { kind: "settlement", group: "settlement", roles: ["capital"], status: undefined }, "places: kind capital is a settlement with the capital role");
	eq(resolvePlace("fortress"), { kind: "fort", group: "structure", roles: [], status: undefined }, "places: fortress is a fort, a structure");
	eq(resolvePlace("city", ["#Place_Role_Port", "Place_Status_Ruined", "Place_Size_Large"]), { kind: "city", group: "settlement", roles: ["port"], status: "ruined" }, "places: roles and status come from the scheme's tags");
	eq(resolvePlace("harbour").roles, ["port"], "places: harbour is the port role");
	eq([groupOfKind("kingdom"), groupOfKind("island"), groupOfKind("lake"), groupOfKind("ruins"), groupOfKind("planet"), groupOfKind("nothing")], ["territory", "land", "water", "site", "space", undefined], "places: every kind has one type of place");
	eq([styleKeyOf("city", ["Place_Role_Capital"]), styleKeyOf("city", []), styleKeyOf("capital", []), styleKeyOf(undefined, ["Place_Role_Port"])], ["capital", "city", "capital", "port"], "places: a role styles the pin, else the kind");
	eq([usualSize("village"), usualSize("Metropolis"), usualSize("castle")], ["small", "huge", undefined], "places: the settlement ladder says the usual size");
	eq(normaliseKind("Star System").kind, "system", "places: a spelling of a kind folds into it");
	const seen = new Set<string>();
	for (const d of PLACE_KINDS) for (const w of [d.kind, ...(d.alias ?? [])]) {
		if (seen.has(w)) throw new Error(`places: ${w} is in the catalogue twice`);
		seen.add(w);
	}
	eq(!PLACE_KINDS.some((d) => ["capital", "port", "kingdom", "fortress"].includes(d.kind)), true, "places: no role or tier word is a kind");
	eq(!/^capital =/m.test(defaultKindsText()) && /^hamlet =/m.test(defaultKindsText()), true, "places: the default Kinds list has no roles and has the ladder");
	eq(PLACE_ROLES.every((r) => new RegExp(`^${r.role} =`, "m").test(knownKindsText())), true, "places: every role has a style known in every vault");
	eq(run({ ...base, type: "place", name: "Greenwich", tags: ["Place", "Place_Capital"] }), ["Place_Settlement", "Place_Role_Capital"], "places: an old capital tag becomes a settlement with a role");
	eq(run({ ...base, type: "place", name: "Greenwich", tags: [], kind: "capital" }), ["Place_Settlement", "Place_Role_Capital"], "places: kind capital without tags gets both tags");
	eq(run({ ...base, type: "place", name: "Dunmere", tags: ["Place_Fortress"], kind: "fortress" }), ["Place_Fort"], "places: fortress becomes fort");
	// ---- Relationship kinds: no key or alias belongs to two kinds ----
	const relSeen = new Map<string, string>();
	const relClash: string[] = [];
	for (const k of REL_KINDS) for (const w of [k.key, ...k.aliases]) {
		const owner = relSeen.get(w);
		if (owner && owner !== k.key) relClash.push(`${w}: ${owner} and ${k.key}`);
		relSeen.set(w, k.key);
	}
	eq(relClash, [], "relationships: every key and alias belongs to one kind");
	eq(REL_KINDS.every((k) => REL_KINDS.some((o) => o.key === k.inverse)), true, "relationships: every kind's inverse is a kind");
	// ---- Ties: the bracketed part after a name (index/ties.ts) ----
	eq(splitParts('spouse, 1230 – 1255, "a secret, hidden wedding"'), ["spouse", "1230 – 1255", '"a secret, hidden wedding"'], "ties: commas inside quotes do not split");
	eq(parseDetails('spouse, 1230 – 1255, "a secret wedding"', ["spouse", "ex"]), { words: [], kind: "spouse", span: "1230 – 1255", label: "a secret wedding" }, "ties: kind, dates and custom text");
	eq(parseDetails("f, 1230", ["spouse"]), { words: [], gender: "female", span: "1230" }, "ties: a gender and dates");
	eq(parseDetails("king, 1220 – 1258", ["spouse"]), { words: ["king"], span: "1220 – 1258" }, "ties: other words are left for the reader");
	eq(splitDetails("Carol (f, 1230 – 1290)"), { name: "Carol", inside: "f, 1230 – 1290" }, "ties: a name and its brackets");
	eq(parseDetails('ex, 1230 – 1255, ended: divorce, "no heirs"', ["ex"]), { words: [], kind: "ex", span: "1230 – 1255", reason: "divorce", label: "no heirs" }, "ties: how it ended");
	eq(formatDetails({ kind: "ex", span: "1230 – 1255", reason: "divorce", label: "no heirs", words: [] }), ' (ex, 1230 – 1255, ended: divorce, "no heirs")', "ties: details written back in brackets");
	eq(formatDetails({ words: [] }), "", "ties: nothing to say, no brackets");
	eq(splitDetails("- [[Carol]]"), { name: "Carol", inside: undefined }, "ties: a link is unwrapped");
	// Partners and ex-partners: when a partnership is over, and what it is then called.
	eq(tieEnded({ kind: "lover", span: "7/26/25-11/14/26", reason: "Breakup" }), true, "ties: a reason means it ended");
	eq(tieEnded({ kind: "lover", span: "7/26/25-11/14/26" }), true, "ties: a date range means it ended");
	eq(tieEnded({ kind: "spouse", span: "1230" }), false, "ties: a single start date is still together");
	eq(tieEnded({ kind: "ex" }), true, "ties: an ex is over by its kind");
	eq(tieEnded({ kind: "widowed" }), true, "ties: widowed is over by its kind");
	eq(tieEnded({ kind: "spouse" }), false, "ties: a plain marriage is not over");
	eq(endedTieLabel("lover"), "Ex-lover", "ties: an ended lover is an ex-lover");
	eq(endedTieLabel("spouse"), "Former spouse", "ties: an ended marriage is a former spouse");
	eq(endedTieLabel(undefined), "Former spouse", "ties: an ended partnership with no kind reads as a former spouse");
	eq(endedTieLabel("concubine"), "Former concubine", "ties: other kinds get 'Former'");
	// The relationship list: every kind has a heading, and the new kinds read both ways.
	eq(REL_KINDS.filter((k) => k.on.length && relGroup(k.key) === "Other").map((k) => k.key), [], "relationships: every offered kind sits under a heading");
	eq(REL_GROUP_ORDER.every((g) => REL_KINDS.some((k) => relGroup(k.key) === g)), true, "relationships: every heading holds a kind");
	eq(relKind("heir")?.inverse, "heir-to", "relationships: heirs and heir-to are each other's inverse");
eq([normalizeType("artifact"), normalizeType("species"), rowOfKind("language"), rowOfKind("religion"), rowOfProperty("languages")], ["object", "person", "language", "faith", "language"], "new types: objects, creatures (as people) and languages are read");
eq([societySpec("language").members[1], societySpec("house").branches, societySpec("faith").leader, societySpec("language").leader, societySpec("realm").liege, societySpec("nonsense").label], ["Speakers", "Cadet branches", "Head of the faith", undefined, true, "Society"], "societies: each kind has its own words");
eq([creatorFieldsFor("culture", "language").some((f) => f.key === "leaders"), creatorFieldsFor("culture", "realm").some((f) => f.key === "liege"), creatorFieldsFor("culture", "house").find((f) => f.key === "end")?.label, creatorFieldsFor("person").length > 0], [false, true, "Died out", true], "societies: the quick creator asks what fits the kind");eq([kindTag("object", "sword"), parseTag("Creature_Beast")?.type, kindTag("person", "beast")], ["Object_Sword", "person", "Character_Beast"], "new types: their tags");
{
	const d = (n: number) => ({ start: n, end: n }) as unknown as ChronDate;
	const r = (k: string) => ({ key: k, name: k, resolved: true });
	const will = { key: "will", type: "person", residences: [{ ref: r("rouen"), to: d(1066) }, { ref: r("london"), from: d(1067) }], places: [], birthPlace: undefined } as unknown as Entity;
	const crown = { key: "crown", type: "object", cultures: [{ ref: r("will"), from: d(1060), to: d(1087) }], places: [], placeHistory: [{ ref: r("abbey"), from: d(1088) }] } as unknown as Entity;
	const stops = journeyOf({ get: (k: string) => (k === "will" ? will : undefined) }, crown);
	eq([stops.map((s) => s.place.key), whereAt(stops, 1070)?.place.key, whereAt(stops, 1100)?.place.key], [["rouen", "london", "abbey"], "london", "abbey"], "objects: a journey follows the holder's homes, then where it was kept");
}
{
	// Open ends, in years (a day is 1/365.25 of one): born 1605, today 2026.
	const Y = 365.25;
	const born = 1605 * Y;
	const today = 2026 * Y;
	const pe = (more: Partial<Entity> = {}) => ({ type: "person", start: { start: born, end: born }, ...more }) as unknown as Entity;
	const years = (d: number | undefined) => (d === undefined ? undefined : Math.round(d / Y));
	eq([50, 420, 421, 422, 750].map((m) => years(openEnd(pe({ maxAge: m }), today, true))), [1655, 2025, 2026, 2026, 2026], "open ends: max age draws the life to birth plus that, or today, for any value");
	eq([years(openEnd(pe({ maxAge: 50 }), undefined, true)), years(openEnd(pe({ maxAge: 50 }), today, false))], [1655, 1655], "open ends: max age works with no today and with open ends to today off");
	eq(years(openEnd(pe({ maxAge: 50 }), 1600 * Y, true)), undefined, "open ends: max age draws nothing for someone born after today");
	eq(openEnd(pe({ maxAge: 50, end: { start: born, end: born } } as Partial<Entity>), today, true), undefined, "open ends: a written death wins over max age");
	eq([years(openEnd(pe(), today, true)), years(openEnd(pe({ start: { start: 1950 * Y, end: 1950 * Y } } as Partial<Entity>), today, true))], [undefined, 2026], "open ends: with no max age, only someone born within 110 years is still alive");
	eq(years(openEnd(pe({ endAtLeast: 1700 * Y }), today, true)), 1715, "open ends: '1700 [' draws on to a 110-year lifetime");
}
	eq(relKind("predecessor")?.key, "predecessors", "relationships: predecessor is its own kind");
	eq(relKind("successor")?.inverse, "predecessors", "relationships: successors and predecessors are each other's inverse");
	eq(relKind("nemesis")?.key, "nemeses", "relationships: nemesis is a symmetric rivalry");

	// Relationships worked out from the rest.
	{
		const day = (n: number) => ({ start: n, end: n, precision: "day", approx: false, calendar: "g", raw: "" }) as unknown as import("../src/types").ChronDate;
		const R = (k: string) => ({ key: k, name: k, resolved: true });
		const E = (key: string, type: "person" | "culture" | "event" | "place", extra: Record<string, unknown> = {}) => ({ key, path: key, name: key, type, calendar: "g", parents: [], partners: [], relations: [], cultures: [], props: {}, ...extra }) as unknown as import("../src/types").Entity;
		const make = (ents: import("../src/types").Entity[], extra: { partners?: [string, string[]][]; members?: [string, { key: string; link: import("../src/types").TimedRef }[]][]; relations?: [string, import("../src/types").TimedRef[]][] } = {}) => {
			const byKey = new Map(ents.map((e) => [e.key, e]));
			return {
				all: (t?: string) => ents.filter((e) => !t || e.type === t),
				get: (k?: string) => (k ? byKey.get(k) : undefined),
				existsAt: (e: import("../src/types").Entity, d: number) => !(e.start && e.start.start > d) && !(e.end && e.end.end < d),
				relationsOf: new Map(extra.relations ?? []),
				partnersOf: new Map(extra.partners?.map(([k, os]) => [k, os.map((o) => ({ ref: R(o) }))]) ?? []),
				membersOf: new Map(extra.members ?? []),
			};
		};
		const noTree = { isHouse: () => false, tree: () => ({ nodes: new Map() }) as unknown as import("../src/index/realms").RealmTree };
		const kindsOf = (ix: ReturnType<typeof make>, k: string) => (ix.relationsOf.get(k) ?? []).map((r) => `${r.kind}:${r.ref.key}`).sort();

		// Widowed: one partner died, the other has no death date.
		const w = make([E("a", "person", { start: day(-9000), end: day(5000) }), E("b", "person", { start: day(-8000) })], { partners: [["a", ["b"]], ["b", ["a"]]] });
		deduceTies(w, noTree);
		eq(w.partnersOf.get("b")?.[0]?.reason, "death", "deduced: a partner who died ended the partnership");
		eq(w.partnersOf.get("b")?.[0]?.why, "the death of a", "deduced: a widowed tie says what it was worked out from");
		const noBirth = make([E("a", "person", { end: day(5000) }), E("b", "person")], { partners: [["a", ["b"]], ["b", ["a"]]] });
		deduceTies(noBirth, noTree);
		eq(noBirth.partnersOf.get("b")?.[0]?.reason, undefined, "deduced: no widowing when the other has no birth date to show they were alive");
		const ancient = make([E("a", "person", { start: day(-60000), end: day(5000) }), E("b", "person", { start: day(-50000) })], { partners: [["a", ["b"]], ["b", ["a"]]] });
		deduceTies(ancient, noTree);
		eq(ancient.partnersOf.get("b")?.[0]?.reason, undefined, "deduced: no widowing when the other would be over a hundred and ten");
		const bothDead = make([E("a", "person", { end: day(5000) }), E("b", "person", { end: day(6000) })], { partners: [["a", ["b"]], ["b", ["a"]]] });
		deduceTies(bothDead, noTree);
		eq(bothDead.partnersOf.get("b")?.[0]?.reason, undefined, "deduced: two partners who both died were together to the end");

		// Succession in a title, from holders.
		const s = make([E("t", "place", { holders: [{ ref: R("x"), from: day(1000) }, { ref: R("y"), from: day(2000) }] }), E("x", "person"), E("y", "person")]);
		deduceTies(s, noTree);
		eq([kindsOf(s, "x"), kindsOf(s, "y")], [["successors:y"], ["predecessors:x"]], "deduced: whoever held a title after whoever");

		// Siblings, half-siblings, step-siblings, and what a note already says.
		const fam = make([E("p1", "person"), E("p2", "person"), E("p3", "person"), E("k1", "person", { parents: [R("p1"), R("p2")] }), E("k2", "person", { parents: [R("p1"), R("p2")] }), E("k3", "person", { parents: [R("p1"), R("p3")] })]);
		deduceTies(fam, noTree);
		eq(kindsOf(fam, "k1"), ["half-siblings:k3", "siblings:k2"], "deduced: full and half-siblings from shared parents");
		const step = make([E("m", "person"), E("n", "person"), E("x", "person", { parents: [R("m")] }), E("y", "person", { parents: [R("n")] })], { partners: [["m", ["n"]], ["n", ["m"]]] });
		deduceTies(step, noTree);
		eq(kindsOf(step, "x"), ["step-siblings:y"], "deduced: step-siblings through a parent's partner");
		const said = make([E("p", "person"), E("k1", "person", { parents: [R("p")] }), E("k2", "person", { parents: [R("p")] })], { relations: [["k1", [{ ref: R("k2"), kind: "rivals" }]]] });
		deduceTies(said, noTree);
		eq(kindsOf(said, "k1"), ["rivals:k2"], "deduced: a written relationship wins");

		// Wars: the same side allied, the other side enemies.
		const war = make([E("w", "event", { start: day(100), end: day(200), sides: [{ party: R("a"), side: "x" }, { party: R("b"), side: "y" }, { party: R("c"), side: "x" }] }), E("a", "culture"), E("b", "culture"), E("c", "culture")]);
		deduceTies(war, noTree);
		eq(kindsOf(war, "a"), ["allies:c", "enemies:b"], "deduced: allies and enemies from the sides of a war");

		// Liege from the realm tree.
		const nodes = new Map([["county", { key: "county", under: "duchy", nature: "realm", holder: R("lo") }], ["duchy", { key: "duchy", nature: "realm", holder: R("hi") }]]);
		const realms = make([E("lo", "person"), E("hi", "person"), E("county", "place"), E("duchy", "place")]);
		deduceTies(realms, { isHouse: () => false, tree: () => ({ nodes }) as unknown as import("../src/index/realms").RealmTree });
		eq([kindsOf(realms, "lo"), kindsOf(realms, "hi")], [["liege:hi"], ["vassals:lo"]], "deduced: the holder of a county answers to the holder of the duchy");

		// Colleagues and employer in an organisation.
		const guild = make([E("g", "culture"), E("p", "person"), E("q", "person"), E("h", "person")], { members: [["g", [{ key: "p", link: { ref: R("g"), role: "Smith", from: day(1) } }, { key: "q", link: { ref: R("g"), role: "smith", from: day(2) } }, { key: "h", link: { ref: R("g"), role: "Chief", from: day(10) } }]]] });
		deduceTies(guild, noTree);
		eq(kindsOf(guild, "p"), ["colleagues:q", "employer:h"], "deduced: colleagues share a role; the head is the employer");
		eq((guild.relationsOf.get("p") ?? []).every((r) => r.maybe && !!r.why), true, "deduced: guesses are flagged and say what they come from");

		// Guardian: orphaned before sixteen, taken in by the eldest grandparent who was alive and grown.
		const orphan = make([E("gp", "person", { start: day(-30000) }), E("mum", "person", { parents: [R("gp")], start: day(-10000), end: day(3000) }), E("dad", "person", { start: day(-9000), end: day(3100) }), E("kid", "person", { parents: [R("mum"), R("dad")], start: day(1000) })]);
		deduceTies(orphan, noTree);
		eq(kindsOf(orphan, "kid"), ["guardians:gp"], "deduced: an orphaned child's guardian");
		const oneParent = make([E("gp", "person", { start: day(-30000) }), E("mum", "person", { parents: [R("gp")], start: day(-10000), end: day(3000) }), E("kid", "person", { parents: [R("mum")], start: day(1000) })]);
		deduceTies(oneParent, noTree);
		eq(kindsOf(oneParent, "kid"), [], "deduced: no guardian when only one parent is known (the other may be alive)");
		const crowd = make([E("g", "culture"), ...["a", "b", "c", "d", "e", "f", "g2"].map((k) => E(k, "person"))], { members: [["g", ["a", "b", "c", "d", "e", "f", "g2"].map((k, i) => ({ key: k, link: { ref: R("g"), role: "knight", from: day(i + 1) } }))]] });
		deduceTies(crowd, noTree);
		eq(kindsOf(crowd, "a"), [], "deduced: a crowd of seven with one role are not each other's colleagues");
		const divorced = make([E("m", "person"), E("n", "person"), E("x", "person", { parents: [R("m")] }), E("y", "person", { parents: [R("n")] })], { partners: [["m", ["n"]], ["n", ["m"]]] });
		for (const l of divorced.partnersOf.values()) l[0].reason = "divorce";
		deduceTies(divorced, noTree);
		eq(kindsOf(divorced, "x"), [], "deduced: no step-siblings once the parents divorced");
		const guess = make([E("p", "person"), E("k1", "person", { parents: [R("p"), R("q")] }), E("k2", "person", { parents: [R("p")] })]);
		deduceTies(guess, noTree);
		eq((guess.relationsOf.get("k1") ?? [])[0]?.maybe, true, "deduced: siblings with one parent unknown are a guess");
		const co = make([E("t", "place", { holders: [{ ref: R("x"), from: day(1000), to: day(3000) }, { ref: R("y"), from: day(2000) }] }), E("x", "person"), E("y", "person")]);
		deduceTies(co, noTree);
		eq(kindsOf(co, "x"), [], "deduced: co-holders whose terms overlap do not succeed each other");
	}
	const kin = parseKin("Bob + Mary (spouse) > Carol (f, 1230 – 1290), Dan (step)");
	eq(kin.partners, [["Bob", "Mary", "spouse"]], "kin: a kind word after a partner is the tie");
	eq(kin.parentOf, [["Bob", "Carol"], ["Bob", "Dan", "step"], ["Mary", "Carol"], ["Mary", "Dan", "step"]], "kin: a kind word on a child is how the parent is one");
	eq(kin.people.get("carol"), { name: "Carol", gender: "female", span: "1230 – 1290", label: undefined }, "kin: gender and dates belong to the person");
	eq(parseKin("Bob + Mary > Carol, Dan").parentOf.length, 4, "kin: lines without details read as before");
	const lines = ["Bob + Mary > Carol (f, 1230 – 1290)"];
	eq(addKinChildren(lines, ["Bob", "Mary"], ["Carol", "Dan (m)"]), 1, "kin: a child already there, with details, is not added twice");
	eq(lines, ["Bob + Mary > Carol (f, 1230 – 1290), Dan (m)"], "kin: a new child keeps its details");
	eq(forgetKin(["Bob + Mary > Carol (f, 1230 – 1290), Dan (m)"], "Dan"), ["Bob + Mary > Carol (f, 1230 – 1290)"], "kin: forgetting one keeps the others' details");
	// ---- What someone belongs to: realm, house, culture, faith, organisation (index/membership.ts) ----
	eq([rowOfKind("kingdom"), rowOfKind("County"), rowOfKind("family"), rowOfKind("dynasty"), rowOfKind("religion"), rowOfKind("guild"), rowOfKind("people"), rowOfKind("noble")], ["realm", "realm", "house", "house", "faith", "organisation", "culture", undefined], "membership: a group's kind word answers one question");
	eq([rowOfProperty("family"), rowOfProperty("Allegience"), rowOfProperty("faith"), rowOfProperty("cultures")], ["house", "realm", "faith", undefined], "membership: a property says what it answers, the general one nothing");
	const mfm = { family: "[[House Tudor]]", allegience: ["[[England]]", "[[House Tudor]]"], faith: "[[Church of England]]" };
	const nameOfLink = (raw: unknown) => /\[\[([^\]|]+)/.exec(String(raw))?.[1];
	const mem = readMembers(mfm, ["cultures", "family", "allegience", "faith"], nameOfLink);
	eq(mem.map((m) => `${m.prop}:${m.name}`), ["family:House Tudor", "allegience:England", "allegience:House Tudor", "faith:Church of England"], "membership: every group property is read, each entry once");
	const kinds: Record<string, GroupRow> = { "House Tudor": "house", England: "realm" };
	const rows = splitMembers(mem, (n) => kinds[n]);
	eq([rows.house.map((m) => m.name), rows.realm.map((m) => m.name), rows.faith.map((m) => m.name)], [["House Tudor", "House Tudor"], ["England"], ["Church of England"]], "membership: the linked note's kind decides the row, the property decides for a note that does not exist");
	const keepAll = Object.fromEntries(ROW_ORDER.map((r) => [r, rows[r].map((m) => ({ name: m.name, value: m.raw }))])) as Record<GroupRow, { name: string; value: unknown }[]>;
	eq(Object.keys(rebuildMembers(mfm, mem, keepAll)).sort(), ["allegience", "faith", "family"], "membership: nothing changed, the same properties");
	const edited = { ...keepAll, house: [{ name: "House Tudor", value: "[[House Tudor]] (\"the cadet line\")" }, { name: "House Stuart", value: "[[House Stuart]]" }], realm: [{ name: "England", value: "[[England]]" }] };
	const out = rebuildMembers(mfm, mem, edited);
	eq([out.family, out.allegience, out.faith], [["[[House Tudor]] (\"the cadet line\")", "[[House Stuart]]"], ["[[England]]"], "[[Church of England]]"], "membership: an edit stays in its property, a new house goes to the property used for houses, a lone value stays single");
	eq(rebuildMembers({ family: "[[House Tudor]]" }, [{ name: "House Tudor", prop: "family", raw: "[[House Tudor]]" }], { ...Object.fromEntries(ROW_ORDER.map((r) => [r, []])), faith: [{ name: "Church of England", value: "[[Church of England]]" }] } as Record<GroupRow, { name: string; value: unknown }[]>), { family: undefined, faith: "[[Church of England]]" }, "membership: a removed entry empties its property and a first faith goes to faith");
	// Several faiths and several cultures: a lone one grows into a list, in the property already used, and new ones start `faith:` / `culture:`.
	const empty = Object.fromEntries(ROW_ORDER.map((r) => [r, []])) as unknown as Record<GroupRow, { name: string; value: unknown }[]>;
	eq(
		rebuildMembers({ faith: "[[Catholic Church]]" }, [{ name: "Catholic Church", prop: "faith", raw: "[[Catholic Church]]" }], { ...empty, faith: [{ name: "Catholic Church", value: "[[Catholic Church]]" }, { name: "Church of England", value: "[[Church of England]]" }], culture: [{ name: "English", value: "[[English]]" }, { name: "Welsh", value: "[[Welsh]]" }] }),
		{ faith: ["[[Catholic Church]]", "[[Church of England]]"], culture: ["[[English]]", "[[Welsh]]"] },
		"membership: several faiths and several cultures",
	);
	// Roles and statuses come from the settings: your own join (or replace) the built-in few, and unset brings them back.
	setPlaceTraits([{ name: "Capital", icon: "crown" }, { name: "Spaceport hub", icon: "🚀", color: "#123456" }], [{ name: "Quarantined", icon: "biohazard" }]);
	eq(PLACE_ROLES.map((r) => r.role), ["capital", "spaceport hub"], "traits: the settings' roles replace the list");
	eq([PLACE_ROLES[1].icon, PLACE_ROLES[1].color, PLACE_ROLES[0].size], ["🚀", "#123456", "large"], "traits: your icon and colour, a built-in role keeps its pin size");
	eq([PLACE_STATUSES, STATUS_ICONS.quarantined], [["quarantined"], "biohazard"], "traits: your own status and icon");
	eq(styleKeyOf(undefined, ["Place_Role_Spaceport_hub"]) !== undefined, true, "traits: a custom role styles a pin");
	eq(withFactTag(["Place_Moon", "Place_Role_Port", "Place_Size_Small"], "place", "role", "Capital"), ["Place_Moon", "Place_Size_Small", "Place_Role_Capital"], "bulk: a role changes only its own tag");
	eq(withFactTag(["Place_Moon", "Place_Role_Port"], "place", "role", ""), ["Place_Moon"], "bulk: clearing a role leaves the kind");
	setPlaceTraits();
	eq([PLACE_ROLES.map((r) => r.role), PLACE_STATUSES], [["capital", "port", "holy", "market"], ["ruined", "abandoned", "lost", "destroyed"]], "traits: unset brings the built-in lists back");
	// ---- Fixing broken kinds (index/kindcheck.ts) ----
	const knownKinds = knownKindWords();
	const never = () => 0;
	eq(kindFix("capital", knownKinds, never), { from: "capital", to: "settlement", why: "capital is a role, not a kind", add: ["Place_Role_Capital"] }, "fix: capital is a settlement with a role");
	eq(kindFix("fortress", knownKinds, never)?.to, "fort", "fix: fortress is fort");
	eq(kindFix("cities", knownKinds, never)?.to, "city", "fix: a plural");
	eq(kindFix("villiage", knownKinds, never)?.to, "village", "fix: a typo");
	eq([kindFix("city", knownKinds, never), kindFix("tavern", knownKinds, never), kindFix("kingdom", knownKinds, never), kindFix("", knownKinds, never)], [undefined, undefined, undefined, undefined], "fix: good kinds and unknown words are left alone");
	eq(kindFix("villiage", knownKinds, () => 5), undefined, "fix: a word the vault uses often is its own kind");
	// ---- Titles and honorifics (index/titles.ts) ----
	eq([titleFor("medieval", 2, "female"), titleFor("medieval", 3, "male"), titleFor("modern", 2, "female"), titleFor("futuristic", 2), titleFor(undefined, 1, "female")], ["Queen", "Duke", "President", "Governor-General", "Empress"], "titles: the tier and gender give the title, by setting");
	eq([styleFor("medieval", 2, "female"), styleFor("medieval", 3, "male"), styleFor("modern", 2, "male")], ["Her Majesty", "His Grace", ""], "titles: how a holder is addressed");
	eq([rankTitle("Knight", "female"), rankTitle("knight", "male"), rankTitle("peasant")], ["Dame", "Sir", undefined], "titles: an honorific for rank without land");
	eq(holderTitle("medieval", [{ tier: 3, name: "Kent" }, { tier: 2, name: "England" }], "female"), "Queen of England", "titles: the highest land they hold");
	eq(holderTitle("medieval", [], "male"), "", "titles: nothing held, no title");
	// ---- Groups as a hierarchy (index/grouppath.ts) ----
	{
		const ref = (key: string) => ({ key, name: key, resolved: true });
		const group = (key: string, parent?: string) => [key, { key, name: key, type: "culture", parentCultures: parent ? [ref(parent)] : [] }] as const;
		const all = new Map<string, unknown>([group("Realm"), group("Main", "Realm"), group("Cadet", "Main"), group("Loop1", "Loop2"), group("Loop2", "Loop1")]);
		const get = (k: string) => all.get(k) as never;
		eq(groupChain(get, "Cadet").map((g) => g.key), ["Cadet", "Main", "Realm"], "group chain: a branch of a branch of a realm");
		eq(groupChain(get, "Loop1").length, 2, "group chain: a loop ends");
		const kids = new Map([["Realm", new Set(["Main"])], ["Main", new Set(["Cadet"])]]);
		const link = { ref: ref("x") } as never;
		const members: Record<string, { key: string; link: never }[]> = { Main: [{ key: "ann", link }], Cadet: [{ key: "bob", link }, { key: "ann", link }] };
		const roll = membersWithin({ members: (k) => members[k] ?? [], childCulturesOf: kids }, get, "Main");
		eq(roll.map((m) => `${m.key}${m.via ? ":" + m.via.key : ""}`), ["ann", "bob:Cadet"], "group members: its own, then its branches', each once");
		const ev = (n: string) => ({ key: n }) as never;
		eq(eventsOfGroup({ events: (k) => (k === "Realm" ? [ev("a")] : k === "Cadet" ? [ev("b")] : []), childCulturesOf: kids }, "Realm").length, 2, "group events: of the group and its branches");
	}
	// ---- Other names (index/aliases.ts) and the creator's new fields ----
	{
		eq(readAliases(["USA", " America ", "united states", "", "USA", 7], "United States"), ["USA", "America", "7"], "aliases: trimmed, no repeats, not the note's own name");
		eq(otherNames({ aliases: ["Henry VIII"], nickname: ["Bluff King Hal", "henry viii"] }, "Henry"), ["Henry VIII", "Bluff King Hal"], "aliases: a nickname is another name for the note");
		eq([readAliases("USA, America", "x"), readAliases(undefined), readAliases("[[Rome]]")], [["USA", "America"], [], ["Rome"]], "aliases: a comma text, nothing, a link");
		const notes = [{ name: "United States of America" }, { name: "Oklahoma County" }, { name: "Oklahoma City" }, { name: "Tulsa" }, { name: "England Mountains" }];
		eq([aliasCandidate("USA", notes)?.name, aliasCandidate("Oklahoma", notes)?.name, aliasCandidate("Oklahma County", notes)?.name, aliasCandidate("Tulsa", notes), aliasCandidate("Zzz", notes)], ["United States of America", undefined, "Oklahoma County", undefined, undefined], "alias sweep: initials, near spelling; never a guess between two");
		eq(aliasCandidate("England", notes)?.name, "England Mountains", "alias sweep: a whole word of one name");
		const ctx = { find: () => undefined, isDate: () => false };
		eq(parseQuickAdd("Rome, aka the Eternal City, also called Roma", ctx).aliases, ["the Eternal City", "Roma"], "quick add: aka and also called");
		const fm = quickAddFrontmatter({ ...parseQuickAdd("Ava", ctx), type: "person", aliases: ["Av", " "], partners: ["Bo"], children: ["Cy"], deathPlace: "Rome", color: "#112233", image: "ava.png" });
		eq([fm.aliases, fm.partners, fm.children, fm.deathplace, fm.color, fm.image], [["Av"], ["[[Bo]]"], ["[[Cy]]"], "[[Rome]]", "#112233", "[[ava.png]]"], "quick add: the new fields become properties");
		const house = quickAddFrontmatter({ ...parseQuickAdd("House Ash", ctx), type: "culture", liege: "Realm Oak", cultures: ["House Elm"] });
		eq([house.liege, house["parent-cultures"]], ["[[Realm Oak]]", ["[[House Elm]]"]], "quick add: a group's liege and what it descends from are separate");
		const place = quickAddFrontmatter({ ...parseQuickAdd("Rome", ctx), type: "place", population: "1,200", terrain: "Hills" });
		eq([place.population, place.terrain], [1200, "hills"], "quick add: population and terrain");
		// The creator's own extras: ties by kind, a logo, a place on a map.
		const tudor = quickAddFrontmatter({ ...parseQuickAdd("Henry VIII", ctx), type: "person", parents: ["Henry VII"], relations: { allies: ["Charles V"], rivals: [" "], parents: ["Someone Else"] } });
		eq([tudor.allies, "rivals" in tudor, tudor.parents], [["[[Charles V]]"], false, ["[[Henry VII]]"]], "creator: ties written when filled, never over the form's own");
		const crown = quickAddFrontmatter({ ...parseQuickAdd("House Tudor", ctx), type: "culture", logo: "rose.png", leaders: ["Henry VII"], relations: { leader: ["Nobody"], enemies: ["House York"] } });
		eq([crown.logo, crown.leader, crown.enemies], ["[[rose.png]]", ["[[Henry VII]]"], ["[[House York]]"]], "creator: a logo, and a tie that the leader field already writes is skipped");
		const onMap = quickAddFrontmatter({ ...parseQuickAdd("London", ctx), type: "place", map: "England", position: "512, 300" });
		const onWorld = quickAddFrontmatter({ ...parseQuickAdd("London", ctx), type: "place", position: "51.5 -0.12" });
		const badPos = quickAddFrontmatter({ ...parseQuickAdd("London", ctx), type: "place", position: "north" });
		eq([onMap.map, onMap.position, onWorld.coordinates, "map" in onWorld, Object.keys(badPos)], ["[[England]]", [512, 300], [51.5, -0.12], false, []], "creator: a position on an image map, coordinates without one, nothing for words");
		eq(creatorTieKinds("person", ["parents", "allies", "mentors", "partners"]), ["allies", "mentors"], "creator: ties the form already asks are not offered again");
eq(creatorFieldsFor("person").filter((f) => f.row).map((f) => f.key), ["allegiance", "family", "race", "culture", "faith", "organisations"], "creator: a person's groups are separate questions, species above culture");
eq(creatorFieldsFor("place").filter((f) => f.row).map((f) => f.label), ["Ruled by", "People"], "creator: a place is ruled by a realm and home to a people");
eq(quickAddFrontmatter({ ...parseQuickAdd("Anne", { find: () => undefined, isDate: () => false }), type: "person", family: ["House Tudor"], allegiance: ["England"] }).family, ["[[House Tudor]]"], "creator: a house is written in `family:`");
eq(memberKeyOf("race"), "race", "creator: a species has its own box");
eq(fitsMember("race", "race") && !fitsMember("culture", "race") && !fitsMember("culture", "house"), true, "creator: the species box takes species, the culture box cultures");
{
	const base = withFields({ ...parseQuickAdd("Union"), name: "Union", type: "culture" }, { cultures: ["A", "B"], inherits: ["lands"] });
	eq(quickAddFrontmatter(base).inherits, ["lands"], "inherits: written with two parents");
	eq("inherits" in quickAddFrontmatter({ ...base, cultures: ["A"] }), false, "inherits: not written with one parent");
}
eq(quickAddFrontmatter(withFields({ ...parseQuickAdd("Elves"), name: "Elves", type: "culture" }, { sovereign: "false" })).sovereign, false, "creator: sovereign is written as a yes/no");
eq(buildFieldAliases("").cultures.includes("race"), true, "fields: `race:` is read as a group");
	{ const al = buildFieldAliases(""); eq([noteKeyOf({ Birth: "1491" }, "born", al), noteKeyOf({}, "born", al), noteKeyOf({ my_field: 1 }, "my-field", al)], ["Birth", "born", "my_field"], "fields: the inspector and the Library edit the key a note already uses (an alias, any case)"); }
eq(new PropReader({ allegiance: "[[A]]", family: "[[B]]", culture: "[[C]]", faith: "[[D]]", organisations: "[[E]]" }, buildFieldAliases("")).getAll("cultures").map((x) => x.alias), ["culture", "family", "allegiance", "faith", "organisations"], "fields: every membership property fills the groups list the index reads");
		eq(creatorTieKinds("culture", ["allies", "leader", "liege", "vassals", "rivals"], ["allies", "rivals", "liege"]), ["allies", "rivals"], "creator: a society's ties follow its kind");
		const sections = new Set(CREATOR_SECTIONS.map((s) => s[0]));
		const kinds = [undefined, "realm", "house", "faith", "language", "culture", "organisation"];
		const loose = (Object.keys(CREATOR_FIELDS) as (keyof typeof CREATOR_FIELDS)[]).flatMap((t) => kinds.flatMap((k) => creatorFieldsFor(t, k))).filter((f) => !sections.has(f.section)).map((f) => f.key);
		eq(loose, [], "creator: every field of every type and kind sits in a section");
		// One field list for the creator and the inspector: each field's property is what the creator writes, and reads back the same.
		const types = Object.keys(CREATOR_FIELDS) as (keyof typeof CREATOR_FIELDS)[];
		const all = types.flatMap((t) => kinds.flatMap((k) => fieldsFor(t, k).map((f) => [t, f] as const)));
		eq(all.filter(([t, f]) => !writtenProp(t, { ...f, key: f.key as never })).map(([t, f]) => `${t}.${f.key}`), [], "fields: every field knows the property it writes");
		eq([fieldsFor("person").find((f) => f.key === "date")?.prop, fieldsFor("object").find((f) => f.key === "end")?.prop, fieldsFor("event").find((f) => f.key === "leaders")?.prop, fieldsFor("place").find((f) => f.key === "places")?.prop, fieldsFor("person").find((f) => f.key === "nicknames")?.prop], ["born", "destroyed", "lead", "located-in", "nickname"], "fields: properties come from the creator's writer");
		eq([fieldsFor("event").find((f) => f.key === "repeat")?.prop, fieldsFor("event").find((f) => f.key === "lasts")?.prop], ["repeat", "lasts"], "fields: an event can be made to repeat, for days at a time");
		const sample: Record<string, string | string[]> = { date: "1066", text: "a note", number: "1200", words: ["The Bold"], link: "York", links: ["York", "Kent"], image: "a.png", color: "#336699" };
		const bad = all.filter(([, f]) => sample[f.input] !== undefined).filter(([t, f]) => JSON.stringify(readValue(f, writeValue(t, f, sample[f.input]))) !== JSON.stringify(sample[f.input])).map(([t, f]) => `${t}.${f.key}`);
		eq(bad, [], "fields: what is written reads back the same");
		eq([creatorFieldsFor("place").some((f) => f.key === "sovereign"), creatorFieldsFor("culture", "culture").some((f) => f.key === "sovereign"), creatorFieldsFor("culture", "realm").some((f) => f.key === "sovereign")], [false, true, false], "fields: independence is asked of a people, not of a place or ruled land");
		registerFields("object", [{ prop: "owner", label: "Owner", input: "link", section: "ties" }]);
		for (const c of parseCustomFields("place/city: walls = Walls (number)\nnonsense: x = Y")) registerFields(c.type, [c.field], c.kind);
		eq([fieldsFor("object").at(-1)?.prop, fieldsFor("place", "city").at(-1)?.label, fieldsFor("place").some((f) => f.prop === "walls"), writeValue("object", fieldsFor("object").at(-1)!, "Sword"), writeValue("place", fieldsFor("place", "city").at(-1)!, "1,200")], ["owner", "Walls", false, "[[Sword]]", 1200], "fields: your own fields join a type, or one kind of it");
		clearCustomFields();
		eq(fieldsFor("object").some((f) => f.custom), false, "fields: your own fields can be cleared");
		const line = addCustomFieldLine(addCustomFieldLine("", "person", "title", "Title", "text"), "person", "title", "Rank", "words");
		loadCustomFields(line);
		eq([line, propName(" Coat colour! "), fieldsFor("person").at(-1)?.label, windowKey("person", "date"), windowKey("place", "places")], ["person: title = Rank (words)", "coat-colour", "Rank", "born", "locatedIn"], "fields: a field of your own added, replaced and read back");
		loadCustomFields("");
		eq([emblemOrder(undefined, "person", false), emblemOrder("", "culture", true), emblemOrder(undefined, "place", false), emblemOrder("Logo", "culture", true), emblemOrder("arms", "place", false), emblemOrder("banner", "event", false)], [["arms", "flag"], ["flag", "arms"], ["flag"], ["logo", "flag", "arms"], ["arms", "flag"], ["arms", "flag"]], "emblems: shown-emblem picks the one shown in small, else by kind of note");
		const greg = new GregorianCalendar();
		eq([dateReading(parseDate("1520-06-07..1520-06-24", greg)!, greg), dateReading(parseDate("1500..1510", greg)!, greg), dateReading(parseDate("1520-06-07", greg)!, greg)], ["7 June 1520 – 24 June 1520", "1500–1510", "7 June 1520"], "dates: a box reads out the whole of a span");
		const kindLines ="culture/house: motto = Motto (text)\nperson: badge = Badge (image)";
		eq(customFieldText(customFieldRows(kindLines)), kindLines, "fields: a field for one kind keeps its kind through the settings rows");
		const vaultNotes = [{ motto: "x", born: "1", house: "[[A]]" }, { motto: "y", titles: ["[[B]]"] }, { motto: "z", titles: ["[[C]]"], weight: 3 }, { titles: ["[[D]]"], weight: 4 }, { weight: 5, territory: { a: 1 } }];
		eq(suggestFields(vaultNotes, (k) => k === "born" || k === "house").map((s) => [s.prop, s.input, s.count]), [["motto", "text", 3], ["titles", "links", 3], ["weight", "number", 3]], "fields: properties several notes use are offered, with a box guessed from them");
	}
	// ---- The place hierarchy (index/placepath.ts) ----
	{
		const ref = (key: string, resolved = true) => ({ key, name: key, resolved });
		const place = (key: string, category: string, inside?: string) => [key, { key, name: key, type: "place", category, locatedIn: inside ? ref(inside) : undefined }] as const;
		const all = new Map<string, unknown>([place("US", "country"), place("OK", "state", "US"), place("OKC", "county", "OK"), place("City", "city", "OKC"), place("Odd", "county", "City")]);
		const get = (k: string) => all.get(k) as never;
		eq(placeLine(placeChain(get, "City")), "City, OKC, OK, US", "place chain: nearest first, to the top");
		eq(ancestorOfKind(placeChain(get, "City"), "state")?.name, "OK", "place chain: the state a city is in");
		eq(kindsAlong([placeChain(get, "City")]), ["country", "state", "county", "city"], "place chain: kinds largest first");
		eq([orderProblem(get("OKC"), get("OK")), orderProblem(get("OK"), get("OKC"))?.includes("smaller kind"), orderProblem(get("Odd"), get("City"))?.includes("smaller kind")], [undefined, true, true], "place order: a bigger kind inside a smaller one is flagged");
		const loop = new Map<string, unknown>([place("A", "city", "B"), place("B", "city", "A")]);
		eq([placeChain((k) => loop.get(k) as never, "A").length, chainLoop((k) => loop.get(k) as never, "A")?.length, chainLoop(get, "City")], [2, 2, undefined], "place chain: a loop ends and is found");
		const subs = new Map([["US", new Set(["OK"])], ["OK", new Set(["OKC"])], ["OKC", new Set(["City"])]]);
		eq([...placesInside(subs, "US")], ["OK", "OKC", "City"], "place chain: everything inside, at any depth");
		const person = { key: "p", birthPlace: ref("City"), residences: [], places: [], deathPlace: undefined } as never;
		const hold = { key: "ev", type: "event", name: "Fair", participants: [ref("p")], places: [ref("OKC")] } as never;
		eq(peopleAmong([person], () => [hold], new Set(["US", "OK", "OKC", "City"]))[0]?.why, ["Born", "Fair"], "place people: born or in an event anywhere inside");
		eq(peopleAmong([person], () => [], new Set(["Elsewhere"])).length, 0, "place people: others left out");
	}
	// ---- Where people have been (index/whereabouts.ts) ----
	{
		const ref = (key: string) => ({ key, name: key, resolved: true });
		const d = (n: number) => ({ start: n, end: n + 364 }) as never;
		const anna = { key: "anna", type: "person", start: d(0), end: d(9000), birthPlace: ref("york"), deathPlace: ref("rome"), places: [], residences: [{ ref: ref("dover"), from: d(1000) }, { ref: ref("bath"), from: d(4000) }] } as never;
		const siege = { key: "siege", type: "event", start: d(2000), end: undefined, participants: [ref("anna")], leads: [ref("anna")], places: [ref("calais")] } as never;
		const feast = { key: "feast", type: "event", start: d(3000), participants: [ref("bob")], leads: [], places: [ref("paris")] } as never;
		eq(placesBeen(anna, [siege, feast]).map((s) => `${s.place.key}:${s.how}`), ["york:born", "dover:lived", "calais:event", "bath:lived", "rome:died"], "where: born, homes and event places in date order, died last; others' events left out");
		const trip = { key: "trip", name: "Trip", props: {}, type: "event", start: d(6000), end: d(6010), participants: [ref("anna")], leads: [], presence: { anna: { from: d(6050) } }, places: [ref("york"), ref("rome")], startPlace: ref("york"), endPlace: ref("rome") } as never;
		const at = (n: number) => ({ key: "e" + n, name: "E", props: {}, type: "event", start: d(n), participants: [ref("anna")], leads: [], places: [ref("paris")] }) as never;
		eq(clashes(anna, [trip, at(9000)]).length, 0, "clash: events apart in time are fine");
		eq(clashes(anna, [trip, at(6200)]).map((c) => c.gap < 0), [true], "clash: overlapping events at different places clash");
		eq([clashes(anna, [trip, at(6500)], 400).map((c) => Math.round(c.gap)), clashes(anna, [trip, at(6500)]).length], [[126], 0], "clash: a close follow-up is reported with its gap, only when asked");
		eq(presenceIn(trip, "anna").from?.start, 6050, "presence: dated part of an event");
		eq([pathPoint([[0, 0], [0, 10]], 0.5), pathPoint([[0, 0], [0, 10], [10, 10]], 0.75), isMovement(trip), isMovement({ ...(feast as object), name: "Feast", props: {} } as never)], [[0, 5], [5, 10], true, false], "path: a point along the journey; a start and end place makes a movement");
		eq([locate(anna, [siege], 2100)?.why, locate(anna, [siege], 3000)?.why, locate(anna, [siege], 500)?.why, locate({ ...(anna as object), residences: [], birthPlace: undefined } as never, [], 500)], ["event", "home", "born", undefined], "locate: why a person is where they are");
		eq([locationAt(anna, [siege], 2100)?.key, locationAt(anna, [siege], 3000)?.key, locationAt(anna, [siege], 5000)?.key, locationAt(anna, [siege], 500)?.key], ["calais", "dover", "bath", "york"], "where: an event sets the place that day, else the home then, else birth");
	}
}
{
	const note = (type: string, props: Record<string, unknown>, tags: string[] = []) => ({ type, props, tags }) as never;
	const people = [note("person", { type: "character", born: "1200" }), note("person", { born: "1210", died: "1250" }, ["#Character_Person"]), note("place", { type: "place" })];
	const tagType = (t: string) => (t.replace(/^#/, "").startsWith("Character") ? "person" : null);
	const out = baseFor("Characters", "person", people, tagType) ?? "";
	eq(out.includes('- "type == \\"character\\""') && out.includes('- "file.hasTag(\\"Character_Person\\")"') && out.includes("      - note.born"), true, "bases: filter from the notes' own marks, columns from their properties");
	eq(baseFor("Maps", "map", people, tagType), null, "bases: no notes of a type, no base");
	// A base's rows in a UniverseView view: which map they are on, and whose tree to draw.
	const ents: Record<string, unknown> = {
		a: { key: "a", type: "place", map: { key: "m1" }, places: [] },
		b: { key: "b", type: "place", map: { key: "m2" }, places: [] },
		c: { key: "c", type: "place", map: { key: "m2" }, places: [] },
		ev: { key: "ev", type: "event", places: [{ key: "a" }] },
		hen: { key: "hen", type: "person", name: "Henry", places: [] },
		ann: { key: "ann", type: "person", name: "Anne", places: [] },
	};
	const look = { get: (k: string) => ents[k] as never, findByName: (n: string) => Object.values(ents).find((e) => (e as { name?: string }).name === n) as never };
	eq([baseMap(["a", "b", "c"], look), baseMap(["ev", "ev", "b"], look), baseMap(["hen"], look)], ["m2", "m1", undefined], "bases: the map most of its places (and its events' places) are on");
	eq([baseRoot("", ["a", "ann", "hen"], look), baseRoot("[[Henry]]", ["ann"], look), baseRoot("Nobody", ["a"], look)], ["ann", "hen", undefined], "bases: the tree of the person named, else the first person");
}
// Name forms: dressed names are read back, titles shorten to a full name with the house's surname.
eq([matchForm(NAME_FORMS.realm, "Kingdom of England"), matchForm(NAME_FORMS.house, "House Whitmore"), matchForm(NAME_FORMS.nationality, "The Whitmore people"), matchForm(NAME_FORMS.realm, "England"), matchForm(NAME_FORMS.group, "The Whitmore")], [{ form: "Kingdom of {name}", base: "England" }, { form: "House {name}", base: "Whitmore" }, { form: "The {name} people", base: "Whitmore" }, undefined, undefined], "name forms: a typed name is split into form and plain name");
eq([personFull(splitPerson("Henry VII of England"), "Tudor"), personFull(splitPerson("Henry VII, King of England"), "Tudor"), personFull(splitPerson("Richard, Duke of York"), "Plantagenet"), splitPerson("Henry VII, King of England").title], ["Henry VII Tudor", "Henry VII Tudor", "Richard Plantagenet", "King"], "name forms: titles after the name come off");
eq([titleSplit("King Henry I"), titleSplit("Henry I"), withSurname("Henry I", houseSurname("House Whitmore")), withSurname("Henry I Whitmore", "Whitmore"), withSurname("Henry I", undefined)], [{ title: "King", rest: "Henry I" }, undefined, "Henry I Whitmore", "Henry I Whitmore", "Henry I"], "name forms: a title shortens to a full name with the house's surname");
eq([personFull(splitPerson("King Henry I the Bold"), "Whitmore"), personFull(splitPerson("Henry the Bold of Whitmore"), "Whitmore"), personFull(splitPerson("Queen Mary"), "Tudor"), personFull(splitPerson("John Smith Jr."), "Smith"), splitPerson("Henry II").numeral, splitPerson("Ivan Ivanov").numeral], ["Henry I Whitmore the Bold", "Henry the Bold of Whitmore", "Mary Tudor", "John Smith Jr.", "II", undefined], "name forms: suffixes stay at the end, the surname goes before them");
eq([parseCustomForm("Free City of …"), parseCustomForm("… of the North"), parseCustomForm("Free City of {name}"), parseCustomForm("Free City"), parseCustomForm("… …"), parseCustomForm("…")], ["Free City of {name}", "{name} of the North", "Free City of {name}", undefined, undefined, undefined], "name forms: a custom form needs words around one placeholder");
eq([takesThe("realm"), takesThe("language"), takesThe("person"), NAME_FORMS.object.length > 0, Object.values(NAME_GROUPS).every((g) => g.length > 0), NAME_FORMS.nationality.includes("The {name}")], [true, false, false, true, true, false], "name forms: realms take a The of their own, languages do not; groups hold no bare The");
{
	const both = addForm(addForm([], "King {name}"), "{name} the Great");
	eq([applyForms(both, "Henry"), addForm(both, "Lord {name}"), addForm(["Kingdom of {name}"], "{name} Dynasty"), applyForms(["Kingdom of {name}", "{name} Dynasty"], "England"), addForm(["The {name} Empire"], "Kingdom of {name}")], ["King Henry the Great", ["{name} the Great", "Lord {name}"], ["Kingdom of {name}", "{name} Dynasty"], "Kingdom of England Dynasty", ["Kingdom of {name}"]], "name forms: a prefix and a suffix go together, two prefixes do not");
}
{
	// A renamed theme: an old id (in settings, a saved theme or a pasted look) becomes the new one; others are untouched.
	eq([currentThemeId("starfield"), currentThemeId("cosmos"), currentThemeId("neon"), currentThemeId(undefined)], ["cosmos", "cosmos", "neon", undefined], "themes: Starfield's old id becomes Cosmos");
	const s = { theme: "obsidian" } as unknown as UniverseViewSettings;
	applyThemeLook(s, { theme: "starfield" });
	eq(s.theme, "cosmos", "themes: a look copied from an older vault still finds the renamed theme");
	eq(savedLooks({ id: "x", name: "Mine", look: { theme: "starfield" } }).base.id, "cosmos", "themes: a saved theme built on Starfield starts from Cosmos");
}
{
	// Coats of arms: read loosely from properties, with defaults that read on the field.
	eq(readArms({ color: "#ff0000" }, "#ff0000"), null, "arms: no arms- property, no arms");
	const plain = readArms({ "arms-division": "plain" }, "#2457a6");
	eq([plain?.field, plain?.division, plain?.charge, plain?.chargeColour], ["#2457a6", "plain", "none", TINCTURES.or], "arms: the field takes the house's colour, a gold charge on a dark field");
	eq(["Per Pale", "per_pale", "party per pale", "per-bend", "Quarterly", "chequy"].map((d) => readArms({ "arms-division": d })?.division), ["per-pale", "per-pale", "per-pale", "per-bend", "quarterly", "plain"], "arms: divisions read loosely");
	eq([tincture("Gules"), tincture("red"), tincture("#AbC"), tincture("teal"), tincture(undefined)], [TINCTURES.gules, TINCTURES.gules, "#abc", undefined, undefined], "arms: heraldic names, plain names and hex");
	const pale = readArms({ "arms-field": "or", "arms-division": "per pale", "arms-charge": "a lion", "arms-charge-color": "sable" })!;
	eq([pale.field, pale.field2 !== pale.field, pale.field2, pale.charge, pale.chargeColour], [TINCTURES.or, true, TINCTURES.gules, "lion", TINCTURES.sable], "arms: a divided field's second half differs from the first; colour and color both read");
	eq([isLight("#f1efe9"), isLight("#1f1f22"), isLight("hsl(40, 80%, 75%)"), isLight("hsl(220, 60%, 30%)"), contrastOf(TINCTURES.argent)], [true, false, true, false, TINCTURES.sable], "arms: light and dark fields");
	// Older simple arms become an Armoria design, which is what is drawn: every charge reads and draws.
	eq([toCoa(plain!).t1, toCoa({ ...plain!, field: "#3a6b8c" }).t1, ...CHARGES.map((c) => renderCoa(toCoa({ ...plain!, charge: c })).length > 0)], ["azure", "#3a6b8c", true, true, true, true, true, true, true, true, true], "arms: the older simple arms all draw through Armoria, keeping the house's own colour");
	// Armoria: UniverseView's arms as its design, and its design read back.
	eq([nearestTincture(TINCTURES.vert), nearestTincture("#c01010"), nearestTincture("#f8f8f0"), nearestTincture("hsl(220, 60%, 30%)")], ["vert", "gules", "argent", "azure"], "armoria: the nearest heraldic tincture");
	eq(toCoa(pale), { t1: "or", shield: "heater", division: { division: "perPale", t: "gules", line: "straight" }, charges: [{ charge: "lionRampant", t: "sable", p: "e", size: 1.5 }] }, "armoria: a divided field and a charge");
	eq([toCoa({ ...plain!, charge: "saltire" }).ordinaries, toCoa({ ...plain!, charge: "star", division: "quarterly" }).division], [[{ ordinary: "saltire", t: "or" }], { division: "perCross", t: "argent", line: "straight" }], "armoria: crosses are ordinaries, quarterly is per cross");
	eq([readArms({ "arms-image": "[[Tudor arms.svg]]" })?.image, readArms({ "arms-image": "![[a.png|40]]" })?.image], ["Tudor arms.svg", "a.png"], "armoria: a picture of the arms, by link");
}
{
	// The story's order: chapters read from numbers, links and names, and lined up in reading order.
	eq([numberIn(3), numberIn("12"), numberIn("Chapter 4"), numberIn("Part IV"), numberIn("Prologue"), numberIn("2.5")], [3, 12, 4, 4, undefined, 2.5], "chapters: the number in a value, roman numerals too");
	const notes: Record<string, ChapterNote> = {
		"Field of the Cloth of Gold": { key: "story/cloth.md", name: "Field of the Cloth of Gold", props: { chapter: 3 } },
		"Chapter 7": { key: "story/ch7.md", name: "Chapter 7", props: {} },
		"Bosworth": { key: "story/bos.md", name: "Bosworth", props: { chapter: "[[Chapter 7]]" } },
	};
	const look = (n: string) => notes[n];
	eq([chapterOf(2, look), chapterOf("[[Field of the Cloth of Gold]]", look), chapterOf("[[Chapter 7|seven]]", look), chapterOf("Prologue", look), chapterOf("", look)],
		[{ order: 2, label: "Chapter 2" }, { order: 3, label: "Field of the Cloth of Gold", key: "story/cloth.md" }, { order: 7, label: "Chapter 7", key: "story/ch7.md" }, { order: Infinity, label: "Prologue" }, undefined], "chapters: a number, a link to a chapter note (its chapter: or its name), or words");
	eq([ownChapter(notes["Field of the Cloth of Gold"], look)?.order, ownChapter(notes.Bosworth, look)?.key, ownChapter({ key: "x", name: "Session 12", props: {} }, look)?.order, ownChapter({ key: "y", name: "Notes", props: {} }, look)],
		[3, "story/ch7.md", 12, undefined], "chapters: a story note is its own chapter, part of one, or numbered by its name");
	const story = storyChapters([
		{ key: "a", chapter: { order: 2, label: "Chapter 2" }, start: 500 },
		{ key: "b", chapter: { order: 1, label: "Chapter 1" }, start: 900 },
		{ key: "c", chapter: { order: 2, label: "Chapter 2" }, start: 100 },
		{ key: "d", chapter: { order: Infinity, label: "Epilogue" }, start: 1000 },
		{ key: "e", chapter: { order: 10, label: "Chapter 10" }, start: 950 },
	]);
	eq(story.map((c) => [c.label, c.members.map((m) => m.key + (m.back ? "↩" : ""))]), [["Chapter 1", ["b"]], ["Chapter 2", ["c↩", "a↩"]], ["Chapter 10", ["e"]], ["Epilogue", ["d"]]], "chapters: reading order, events in world order, the ones that go back in time marked");
	eq([shortChapter({ order: 3, label: "Chapter 3" }), shortChapter({ order: 3, label: "Field of the Cloth of Gold" }), shortChapter({ order: 4, label: "Part 4" })], ["Ch 3", "Field of the Cloth of Gold", "Ch 4"], "chapters: short labels");
	const scenes = [{ path: "story/cloth.md", name: "Field of the Cloth of Gold", date: { start: 1000, end: 1364 }, flashback: false, chapter: 3 }, { path: "story/dream.md", name: "Dream", date: { start: 1000, end: 1364 }, flashback: true }];
	const resolve = chapterLookup(scenes, () => undefined);
	const clashes = chapterDateClashes([
		{ name: "Early", start: { start: 500, end: 500 }, props: { chapter: "[[Field of the Cloth of Gold]]" } },
		{ name: "Inside", start: { start: 1200, end: 1200 }, props: { chapter: "[[Field of the Cloth of Gold]]" } },
		{ name: "Dreamt", start: { start: 100, end: 100 }, props: { chapter: "[[Dream]]" } },
		{ name: "Rough", start: { start: 100, end: 100, approx: true }, props: { chapter: "[[Field of the Cloth of Gold]]" } },
	], scenes, resolve);
	eq(clashes.map((c) => [c.path, c.message.split(" but ")[1].split(";")[0]]), [["story/cloth.md", "happens before its story-date"]], "chapters: an event outside its chapter's story-date, not in a flashback, not approximate");
}
{
	// Armoria's drawing, built in: designs from notes are read strictly, and what is drawn refers only to what it defines.
	eq([normalizeCoa('{"t1":"gules"}'), normalizeCoa({ t1: "nope" }), normalizeCoa("not json"), normalizeCoa({ t1: "chequy-or-azure-small" })?.t1], [{ t1: "gules" }, null, null, "chequy-or-azure-small"], "armoria: a field must be a tincture");
	{ const full = normalizeCoa({ t1: "semy_of_mullet-azure-or", zoom: 1.5, ordinaries: [{ ordinary: "fess", t: "or", stroke: "#112233", strokeWidth: 3 }], charges: [{ charge: "mullet", t: "gules", p: "e", stretch: 0.4, outside: "around", layered: 1, stroke: "#445566" }] }); eq([full?.t1, full?.zoom, full?.ordinaries?.[0].stroke, full?.ordinaries?.[0].strokeWidth, full?.charges?.[0].stretch, full?.charges?.[0].outside, !!full?.charges?.[0].layered, full?.charges?.[0].stroke, renderCoa(full!).includes("semy")], ["semy_of_mullet-azure-or", 1.5, "#112233", 3, 0.4, "around", true, "#445566", true], "forge: every option the forge now offers survives normalising and draws"); }
	const hostile = normalizeCoa({
		t1: "or", shield: "x\"><script>",
		division: { division: "perPale", t: "url(javascript:alert(1))", line: "wavy" },
		ordinaries: [{ ordinary: "fess", t: "gules", stroke: "red\" onload=\"x", line: "<b>" }, { ordinary: "nope", t: "or" }],
		charges: [{ charge: "x\"><script>", t: "or" }, { charge: "lionRampant", t: "gules", p: "e\" onload=\"x", size: 99, angle: "45" }],
	});
	eq(hostile, { t1: "or", ordinaries: [{ ordinary: "fess", t: "gules" }], charges: [{ charge: "lionRampant", t: "gules", p: "eonloadx", size: 5, angle: 45 }] }, "armoria: unknown names, bad colours and markup are left out; numbers held in range");
	eq([isTincture("semy_of_mullet-gules-or"), isTincture("semy_of_nothing-gules-or"), isTincture("#abc"), isTincture("chequy-or"), isTincture("chequy-or-azure-huge")], [true, false, true, false, false], "armoria: tinctures, patterns and semy");
	const svgOf = renderCoa({ t1: "azure", division: { division: "perPale", t: "or", line: "wavy" }, ordinaries: [{ ordinary: "bordure", t: "gules" }], charges: [{ charge: "lionRampant", t: "gules", p: "e", size: 1.5 }, { charge: "inescutcheon", t: "argent", p: "a", size: 0.5 }] });
	eq([svgOf.startsWith("<svg"), svgOf.includes('id="lionRampant"'), svgOf.includes('id="inescutcheonHeater"'), svgOf.includes('clip-path="url(#division)"'), svgOf.includes("<script"), renderCoa({ t1: "nope" })], [true, true, true, true, false, ""], "armoria: a standalone picture with its charges defined");
	eq([chargeCredit("lionRampant").license?.includes("by-nc-sa"), chargeCredit("mullet").license?.includes("zero")], [true, true], "armoria: each charge's licence travels with it");
	// Random arms: repeatable, and every one reads back whole and draws with nothing missing.
	eq(JSON.stringify(generate(42)) === JSON.stringify(generate(42)), true, "armoria: the same seed gives the same arms");
	let broken = 0;
	let changed = 0;
	for (let s = 1; s <= 400; s++) {
		const coa = generate(s);
		const back = normalizeCoa(coa);
		if (JSON.stringify(back?.charges?.map((c) => c.charge)) !== JSON.stringify(coa.charges?.map((c) => c.charge)) || back?.t1 !== coa.t1 || back?.division?.division !== coa.division?.division) changed++;
		const out = renderCoa(coa);
		const ids = new Set([...out.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
		const refs = [...out.matchAll(/(?:href="#|url\(#)([^")]+)/g)].map((m) => m[1]);
		if (!out || refs.some((r) => !ids.has(r))) broken++;
	}
	eq([changed, broken], [0, 0], "armoria: 400 random arms read back unchanged and draw with every reference defined");
	// The packed pictures come back byte for byte, and our inflater agrees with zlib's own (each file, then a mix).
	const dir = "src/armoria/charges/";
	const onDisk = fs.readdirSync(dir).filter((f) => f.endsWith(".svg"));
	eq([onDisk.length, CHARGE_NAMES.size, onDisk.every((f) => chargeText(f.slice(0, -4)) === slimSvg(fs.readFileSync(dir + f, "utf8"))), chargeText("nope")], [342, 342, true, undefined], "armoria: each packed charge unpacks to its file, slimmed");
	eq([slimSvg('<g>\n  <path d="M98.76 68.76c-.234 1.25" stroke-width=".338"/>\n</g>'), slimSvg('<polygon points="1.25,2.75 3,4"/>')], ['<g><path d="M98.7 68.7c-.2 1.2" stroke-width=".338"/></g>', '<polygon points="1.2,2.7 3,4"/>'], "armoria: slimming trims shape coordinates only");
	const samples = [Buffer.alloc(0), Buffer.from("a"), Buffer.from("abc".repeat(5000)), crypto.randomBytes(70000), fs.readFileSync(dir + "lionRampant.svg")];
	eq(samples.map((b, i) => [1, 6, 9].every((level) => Buffer.from(inflateRaw(zlib.deflateRawSync(b, { level: i === 3 ? 0 : level }))).equals(b))), [true, true, true, true, true], "armoria: inflate matches zlib (empty, tiny, repeated, stored, a real picture)");
}
{
	// Naming languages: name lists (from the Fantasy Map Generator) and invented languages, both repeatable.
	const elven = baseIndex("elven");
	eq([nameBases().length, elven >= 0, baseIndex("nope")], [43, true, -1], "languages: FMG's 43 name lists, found by name");
	const seq = (s: number) => namesInStyle({ kind: "list", base: elven }, 6, seeded(s));
	eq([JSON.stringify(seq(7)) === JSON.stringify(seq(7)), seq(7).length, seq(7).every((n) => n.length >= 2 && /^[A-Z]/.test(n))], [true, 6, true], "languages: list names repeat for a seed, start with a capital");
	const a = inventLanguage(42);
	const b = inventLanguage(42);
	eq([a.structure === b.structure && a.phonemes.C === b.phonemes.C, inventLanguage(43).phonemes.C !== a.phonemes.C || inventLanguage(43).structure !== a.structure], [true, true], "languages: a seed always makes the same language, another seed another");
	const inv = namesInStyle({ kind: "invented", seed: 42 }, 8, seeded("x"), "place");
	eq([inv.length, new Set(inv).size, inv.every((n) => n.length >= 3 && n.length <= 30)], [8, 8, true], "languages: an invented language makes different names");
	eq([readStyle({ naming: "Elven" }), readStyle({ naming: "invented", "naming-seed": 9 }), readStyle({ naming: "Klingon" }), readStyle({})], [{ kind: "list", base: elven }, { kind: "invented", seed: 9 }, null, null], "languages: a note's style reads back");
	eq([styleProps({ kind: "list", base: elven }), styleProps(null)], [{ naming: "Elven", "naming-seed": null }, { naming: null, "naming-seed": null }], "languages: a style writes as properties");
}
{
	// Map making: land cover strokes, lettering lines, and the three frontmatter lists reading back.
	const sq = (x: number, y: number, s: number): [number, number][] => [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
	let cover = applyStroke([], "forest", [sq(0, 0, 10)], false);
	cover = applyStroke(cover, "forest", [sq(5, 0, 10)], false);
	eq([cover.length, cover[0].kind, Math.round(ringArea(cover[0].ring))], [1, "forest", 150], "map making: two touching forest strokes become one area");
	cover = applyStroke(cover, "desert", [sq(12, 0, 10)], false);
	const area = (k: string) => Math.round(cover.filter((a) => a.kind === k).reduce((s, a) => s + ringArea(a.ring), 0));
	eq([area("forest"), area("desert")], [120, 100], "map making: painting desert over forest takes it off the forest");
	cover = applyStroke(cover, "forest", [sq(3, 3, 4)], true);
	eq([cover.find((a) => a.kind === "forest")?.holes.length, area("desert")], [1, 100], "map making: rubbing out the middle leaves a hole");
	eq(applyStroke(cover, "forest", [sq(100, 100, 1)], true, 0).length, cover.length, "map making: rubbing out nothing changes nothing");
	const back = readCover(writeCover(cover));
	eq([back.length, back.find((a) => a.kind === "forest")?.holes.length], [cover.length, 1], "map making: land cover reads back with its holes");
	eq(readCover([{ kind: "lava", points: "0,0 1,0 1,1" }, { kind: "forest", points: "0,0 1,0" }, "junk", { kind: "Forest", points: "0,0 4,0 4,4" }]).map((a) => a.kind), ["forest"], "map making: unknown kinds and broken areas are skipped");
	eq(labelLine([[10, 5], [0, 0]], 4), [[0, 0], [10, 5]], "map making: a label drawn right to left still reads left to right");
	eq(labelLine([[5, 5]], 4), [[3, 5], [7, 5]], "map making: a one-click label is a level line");
	eq(labelLine([[0, 0], [2, 0]], 10), [[-4, 0], [6, 0]], "map making: a name longer than its line stretches the line, so no letter is cut off");
	const curved = labelLine([[0, 0], [5, 5], [10, 0]], 1);
	eq([curved[0], curved[curved.length - 1], curved.length > 3], [[0, 0], [10, 0], true], "map making: a label's line is smoothed, ends kept");
	eq([labelHeight({ kind: "sea", size: 1 }, 1000) > labelHeight({ kind: "river", size: 1 }, 1000), labelHeight({ kind: "nope", size: 2 }, 1000)], [true, 22], "map making: seas letter larger than rivers; unknown kinds are other names");
	eq(readLabels(writeLabels([{ kind: "sea", text: "The North Sea", points: [[1, 2], [3, 4]], size: 1.6 }])), [{ kind: "sea", text: "The North Sea", points: [[1, 2], [3, 4]], size: 1.6 }], "map making: labels read back");
	eq(readMarkers([...writeMarkers([{ kind: "battlefield", at: [10, 20], name: "Bosworth Field", note: "[[Bosworth Field]]" }]), { kind: "volcano", at: "1,1" }, { kind: "mine" }]), [{ kind: "battlefield", at: [10, 20], name: "Bosworth Field", note: "[[Bosworth Field]]" }, { kind: "other", at: [1, 1] }], "map making: markers read back; unknown kinds are other; no place, no marker");
	eq([markerLink("[[Bosworth Field|the battle]]"), markerLink("Bosworth Field"), markerLink("")], ["Bosworth Field", "Bosworth Field", undefined], "map making: a marker's note link");
	eq(coverSummary(cover).map((x) => x.kind.id), ["forest", "desert"], "map making: the legend lists kinds present, in their order");
}
{
	// Reading the picture: colours to land cover kinds, a fill through texture, and "find all like this".
	const W = 120;
	const H = 80;
	const img = { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) };
	const put = (x: number, y: number, [r, g, b]: number[]) => img.data.set([r, g, b, 255], (y * W + x) * 4);
	for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) put(x, y, x < 60 ? [60, 130, 60] : [220, 190, 120]);
	// A textured forest: every other pixel lighter.
	for (let y = 0; y < H; y++) for (let x = 0; x < 60; x++) if ((x + y) % 2) put(x, y, [90, 160, 80]);
	// Five mountain stamps (an inverted V, 9 wide) on the desert, and one cross that is not a mountain.
	const stamp = (cx: number, cy: number) => {
		for (let i = 0; i <= 4; i++) {
			put(cx - 4 + i, cy + 4 - i * 2, [40, 30, 20]);
			put(cx - 4 + i, cy + 3 - i * 2, [40, 30, 20]);
			put(cx + 4 - i, cy + 4 - i * 2, [40, 30, 20]);
			put(cx + 4 - i, cy + 3 - i * 2, [40, 30, 20]);
		}
	};
	const peaks: [number, number][] = [[70, 15], [90, 20], [108, 14], [75, 50], [100, 60]];
	for (const [x, y] of peaks) stamp(x, y);
	for (let i = -4; i <= 4; i++) {
		put(85 + i, 40, [40, 30, 20]);
		put(85, 40 + i, [40, 30, 20]);
	}
	const found = matchTemplate(img, { x: 64, y: 8, w: 13, h: 13 }, 0.75);
	const near = (m: { at: [number, number] }, p: [number, number]) => Math.hypot(m.at[0] - p[0], m.at[1] - p[1]) <= 2;
	eq([found.length, peaks.every((p) => found.some((m) => near(m, p))), found.some((m) => near(m, [85, 40]))], [5, true, false], "image reading: find all like this finds the five peaks and not the cross");
	eq(matchTemplate(img, { x: 64, y: 30, w: 10, h: 10 }, 0.6), [], "image reading: a plain patch matches nothing");
	const rough = fillFrom(img, [10, 10], { tolerance: 8, seal: 0 });
	const soft = fillFrom(blurRaster(img, 2), [10, 10], { tolerance: 8, seal: 0 });
	const count = (m: Uint8Array) => m.reduce((s, v) => s + v, 0);
	eq([count(rough) < W * H * 0.4, count(soft) > W * H * 0.45 && count(soft) < W * H * 0.55], [true, true], "image reading: a soft copy lets a fill cover a textured forest, and stop at its edge");
	eq([guessCover([60, 130, 60]), guessCover([220, 190, 120]), guessCover([140, 130, 120]), guessCover([240, 245, 248]), guessCover([90, 140, 210]), guessCover([30, 80, 40])], ["forest", "desert", "mountains", "ice", undefined, "jungle"], "image reading: flat colours guess their land cover");
	const greys = findColourAreas({ width: 40, height: 20, data: Uint8ClampedArray.from(Array.from({ length: 800 }, (_, p) => (p % 40 < 20 ? [140, 130, 120, 255] : [60, 130, 60, 255])).flat()) }, 1, { keepGreys: true });
	eq(greys.length, 2, "image reading: colour areas for land cover keep grey mountains");
}
{
	// The forge: clicks on the picture find charges and places; exported files get safe names and carry their credits.
	const coa = { t1: "azure", shield: "heater", charges: [{ charge: "lionRampant", t: "or", p: "e", size: 1 }, { charge: "mullet", t: "argent", p: "abc", size: 0.5 }] };
	const [vx, vy, w, h] = viewBoxOf(coa);
	eq([w, h], [200, 200], "forge: a heater's picture is 200 units square");
	const mid = toShield(coa, 0.5, 0.5);
	eq([Math.round(mid[0]), Math.round(mid[1])], [Math.round(vx + w / 2), Math.round(vy + h / 2)], "forge: the middle of the picture is the middle of the shield");
	const places = placesOf("heater");
	eq([chargeAt(coa, places.e[0] + 5, places.e[1]), chargeAt(coa, places.c[0], places.c[1] + 3), chargeAt(coa, places.g[0], places.g[1])], [0, 1, -1], "forge: a click finds the lion in the middle, a star in chief, nothing in base");
	eq([nearestPlace("heater", places.f[0] + 4, places.f[1] - 3), nearestPlace("heater", places.e[0], places.e[1])], ["f", "e"], "forge: a dropped charge lands on the nearest place");
	// Free moves: a charge moved by x, y is found where it's drawn; turning goes round the shield's middle; the picture's points map back.
	const moved = { ...coa, charges: [{ ...coa.charges[0], x: 40, y: -30 }] };
	eq([chargeAt(moved, places.e[0] + 40, places.e[1] - 30), chargeAt(moved, places.e[0], places.e[1])], [0, -1], "forge: a moved charge is found where it now is");
	eq(copyCentre({ angle: 90 }, [150, 100]).map(Math.round), [100, 150], "forge: a turn goes round the shield's middle");
	const back = fromShield(coa, ...toShield(coa, 0.3, 0.7));
	eq(back.map((v) => Math.round(v * 1000) / 1000), [0.3, 0.7], "forge: fromShield undoes toShield");
	eq([emblemFileName("House of York", "arms", "svg"), emblemFileName("A/B: C?", "flag", "png"), emblemFileName("  ", "arms", "png")], ["House of York arms.svg", "A-B- C- flag.png", "Untitled arms.png"], "forge: exported file names are safe");
	const svgOut = withCredits('<svg viewBox="0 0 1 1"><g/></svg>', ["Lion: someone, CC BY"]);
	eq([svgOut.startsWith('<svg viewBox="0 0 1 1"><desc>'), svgOut.includes("CC BY"), withCredits("<svg/>", [])], [true, true, "<svg/>"], "forge: an exported SVG carries its charges' credits");
}
{
	// The map and the notes in step: a pin goes in the smallest land under it; views follow renamed notes.
	const sq = (x: number, y: number, s: number): [number, number][] => [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
	const areas = [{ key: "Duchy.md", ring: sq(0, 0, 100) }, { key: "County.md", ring: sq(10, 10, 30) }, { key: "Far.md", ring: sq(200, 200, 10) }];
	eq([landAt([20, 20], areas), landAt([80, 80], areas), landAt([150, 150], areas), landAt([20, 20], areas, "County.md")], ["County.md", "Duchy.md", undefined, "Duchy.md"], "map sync: a pin lies in the smallest land under it");
	const state = { options: { root: "People/Anne.md", focus: "People/Anne.md", views: { "Maps/Isle.md": [1, 2, 3] }, folder: "People", list: ["People/Anne.md", "X.md"], n: 3 } };
	eq(renameInState(state, "People/Anne.md", "People/Anne Boleyn.md"), { options: { root: "People/Anne Boleyn.md", focus: "People/Anne Boleyn.md", views: { "Maps/Isle.md": [1, 2, 3] }, folder: "People", list: ["People/Anne Boleyn.md", "X.md"], n: 3 } }, "map sync: a view's state follows a renamed note");
	eq([renameInState(state, "Maps/Isle.md", "Maps/Island.md")?.options.views, renameInState(state, "People", "Tudors")?.options.root, renameInState(state, "Nobody.md", "Y.md")], [{ "Maps/Island.md": [1, 2, 3] }, "Tudors/Anne.md", null], "map sync: keys and folders follow too; no mention, no change");
}
{
	// The realm ranking: biggest first, with shares; a realm without the figure goes last.
	const s = (area: number, population?: number, km2?: number) => ({ area, km2, population, titles: 0, places: 0, people: 0 });
	const rows = [{ key: "B.md", stats: s(100, 5000) }, { key: "A.md", stats: s(300) }, { key: "C.md", stats: s(100, 15000) }];
	eq(rankRealms(rows, "area").map((r) => [r.key, Math.round(r.share * 100)]), [["A.md", 60], ["B.md", 20], ["C.md", 20]], "ranking: by land, with shares, ties by name");
	eq(rankRealms(rows, "population").map((r) => [r.key, r.value, Math.round(r.share * 100)]), [["C.md", 15000, 75], ["B.md", 5000, 25], ["A.md", undefined, 0]], "ranking: by population; no figure, last");
	eq(rankRealms([{ key: "X.md", stats: s(10, undefined, 2500) }], "area")[0].value, 2500, "ranking: land in km² when the map has a scale");
	eq([sampleDays([1, 2, 3], 5), sampleDays([0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100], 3), sampleDays([], 4)], [[1, 2, 3], [0, 50, 100], []], "ranking over time: days sampled evenly, ends kept");
	eq([sparkPath([0, 5, 10], 10, 20, 11), sparkPath([3], 10, 20, 11), sparkPath([1, 2], 0, 20, 11)], ["M0.0,10.5L10.0,5.5L20.0,0.5", "", ""], "ranking over time: a share's line, bottom to top");
}

// Tools listed per type: the dashboard's Tools pages and each view's Tools menu
{
	const placed = Object.values(TYPE_TOOLS).flat().map((t) => t.id);
	eq(OLD_TOOL_IDS.filter((id) => !["normalise-tags", "tag-scheme", "standardise-land-tags", "tidy-kinds-tags"].includes(id)).every((id) => placed.filter((p) => p === id).length === 1), true, "tools: every old tool sits in exactly one type");
	eq(["tidy-tags", "land-palette", "check-borders", "new-person", "new-culture", "new-place", "new-event"].every((id) => placed.includes(id)), true, "tools: the new and per-type entries are listed");
	eq(new Set(placed).size, placed.length, "tools: no tool listed twice");
	eq(toolsFor("groups", () => false).some((t) => t.module && t.module !== "heraldry"), false, "tools: a module that is off hides its tools");
	eq(toolsFor("groups", () => false).some((t) => t.id === "open-heraldry"), true, "tools: heraldry is listed even while its modules are off (opening it switches them on)");
	eq(toolsFor("groups", (m) => m === "flags").some((t) => t.id === "open-heraldry"), true, "tools: heraldry shows while flags alone are on");
	eq(toolsFor("people", () => true, "chronicle-family")[0].id, "add-relatives", "tools: the view's own tools come first");
	eq(toolsFor("nowhere", () => true), [], "tools: an unknown tab has none");
	eq([heatBins([0, 1, 5, 9, 10, 11, -1], 0, 10, 2), heatBins([3], 5, 5, 3)], [[2, 3], [0, 0, 0]], "timebar: days counted per stretch, the last day included, outside ones ignored");
	eq(barHeights([0, 1, 4]), [0, 0.5, 1], "timebar: heights scale to the busiest stretch, quiet ones still show");
	eq(barHeights([0, 0]), [0, 0], "timebar: nothing dated, no bars");
	eq([niceStep(30, 6), niceStep(600, 6), niceStep(2400, 6)], [5, 100, 500], "timebar: a round step between labels");
	const yr = (d: number) => Math.floor(d / 365);
	eq(scaleTicks(1431 * 365, 1620 * 365, yr, (y) => y * 365).map((t) => t.year), [1450, 1500, 1550, 1600], "timebar: scale years are round and inside the span");
	eq(scaleTicks(0, 100, () => undefined, () => 0), [], "timebar: no scale for a calendar without numbered years");
	const own = (a: number, b: number, starts: number[], back = false) => scaleTicks(a, b, (d) => d, (y) => y, 6, { starts, back }).map((t) => t.year);
	eq(own(5000, 12000, [1, 5000, 9000]), [5000, 6999, 9000, 10999], "timebar: each era starts at its own 1 and counts round years from there");
	eq(own(-600, 600, [1], true), [-599, -399, -199, 1, 200, 400, 600], "timebar: years before the first era count back, so 200 BCE is round");
	eq([phaseOf("yes", 5, 9), phaseOf("maybe", 5, 3), phaseOf("no", 5, 3), phaseOf("no", 5, 9), phaseOf("no", undefined, 9)], ["now", "unsure", "future", "past", "past"], "timebar: past, present, future and unsure on the clock");
	eq([allTools(() => true).length, new Set(allTools(() => true).map((x) => x.tool.id)).size], [Object.values(TYPE_TOOLS).flat().length, Object.values(TYPE_TOOLS).flat().length], "tools: the one Tools tab lists every tool once");
	eq(allTools(() => false).some((x) => x.tool.module && x.tool.module !== "heraldry"), false, "tools: the one Tools tab hides tools whose module is off");
	eq(orderSections(["home", "tools", "people"], ["home", "people", "groups"]), ["home", "people", "groups"], "hub: an old saved Tools tab is ignored");
	eq([orderSections(undefined, ["a", "b"]), orderSections(["b", "b", "x"], ["a", "b"])], [["a", "b"], ["b", "a"]], "hub: no saved order keeps the first; repeats and unknown ids dropped");
}
{
	// One toolbar layout: the same slots in the same order, keys that never fire while typing.
	const none = { ctrl: false, shift: false, alt: false, meta: false };
	eq(SLOT_ORDER, ["mode", "subject", "time", "tools", "options", "history", "zoom", "create", "more"], "slots: one order everywhere");
	eq([slotKey("n", none, false, false), slotKey("/", none, false, false), slotKey("f", none, false, false), slotKey("t", none, false, false), slotKey("o", none, false, false), slotKey("x", none, false, false)], ["create", "search", "fit", "tools", "options", undefined], "slots: keys");
	eq([slotKey("n", none, true, false), slotKey("n", none, false, true), slotKey("n", { ...none, ctrl: true }, false, false), slotKey("N", { ...none, shift: true }, false, false)], [undefined, undefined, undefined, undefined], "slots: no key action while typing, in a modal or with a modifier");
	eq(toolsForView("chronicle-map"), [], "slots: no tools until a provider is set");
	setToolsProvider((vt) => (vt === "chronicle-map" ? [{ id: "land-palette", name: "Land palette", icon: "palette", group: "make" }, { id: "check-borders", name: "Check borders", icon: "shield-check", group: "check" }, { id: "new-place", name: "New place", icon: "plus", group: "make" }] : []));
	eq([toolsForView("chronicle-map").length, toolsForView("chronicle-family")], [3, []], "slots: tools come from the provider");
	eq(groupTools(toolsForView("chronicle-map")).map(([g, list]) => [g, list.map((t) => t.id)]), [["Make", ["land-palette", "new-place"]], ["Check", ["check-borders"]]], "slots: tools grouped in a fixed order, headings capitalised");
	eq(groupTools([{ id: "a", name: "A", icon: "x", group: "share" }, { id: "b", name: "B", icon: "x", group: "check" }, { id: "c", name: "C", icon: "x", group: "design" }, { id: "d", name: "D", icon: "x", group: "make" }, { id: "e", name: "E", icon: "x", group: "ask" }]).map(([g]) => g), ["Make", "Design", "Ask", "Check", "Share"], "slots: every view's Tools menu lists its groups in the same order");
	setToolsProvider(() => []);
}
{
	// The land palette: what opening it does, and the next free colour.
	eq([paletteOpening(false, "toggle"), paletteOpening(true, "toggle")], [{ action: "open", form: true }, { action: "close", form: false }], "palette: the tile opens it with the form, a second press closes it");
	eq([paletteOpening(false, "new"), paletteOpening(true, "new"), paletteOpening(false, "paint"), paletteOpening(true, "paint")], [{ action: "open", form: true }, { action: "keep", form: true }, { action: "open", form: true }, { action: "keep", form: true }], "palette: paint a new land and Paint with no land picked never close it");
	eq([nextLandColour([]), nextLandColour(["#3D6FB5", "#b5503d"]), nextLandColour(["a", "b"], ["a", "b"])], [NEW_LAND_COLOURS[0], NEW_LAND_COLOURS[2], "a"], "palette: a colour no land has, case ignored, wrapping when all are taken");
}
{
	// The Library and the Files panel share open folders, search, filters and the picked row; the rest stays each view's own.
	const owner = {};
	const shared = treeStateOf(owner);
	eq(treeStateOf(owner) === shared && treeStateOf({}) !== shared, true, "tree state: one per plugin");
	const library = linkTreeState({ expanded: [] as string[], search: "", onlyNotes: true } as { expanded: string[]; search: string; onlyNotes: boolean; typeFilter?: string }, shared);
	const panel = linkTreeState({ expanded: [] as string[], search: "", onlyNotes: false } as { expanded: string[]; search: string; onlyNotes: boolean; typeFilter?: string }, shared);
	const before = sharedKey(shared);
	library.expanded = ["Tudors"];
	panel.search = "anne";
	panel.typeFilter = "person";
	eq([panel.expanded, library.search, library.typeFilter, library.onlyNotes, panel.onlyNotes], [["Tudors"], "anne", "person", true, false], "tree state: folders, search and filter shown in both, own settings kept apart");
	eq(sharedKey(shared) !== before && JSON.parse(JSON.stringify(panel)).search === "anne", true, "tree state: a change is noticed, and still saves with the view");
	// Only the first saved layout seeds; a short link state always applies.
	const fresh = treeStateOf({});
	seedShared(fresh, { expanded: ["A"], search: "x" });
	seedShared(fresh, { expanded: ["B"], search: "y" });
	eq([fresh.expanded, fresh.search], [["A"], "x"], "tree state: the first saved layout wins");
	fillShared(fresh, { selected: "A/n.md", isFolder: false });
	eq([fresh.selected, fresh.isFolder, fresh.expanded], ["A/n.md", false, ["A"]], "tree state: a link's pick applies without touching the rest");
}
// W3a: tag standard questions and the Languages styles as tiles.
{
	const sizes = sizeChoices(["", "Gigantic", "Enormous", "Huge", "Large", "Medium", "Small", "Tiny"], "duchy");
	eq([sizes.length, sizes[0], sizes[4]], [8, ["", "No size", "No size"], ["Large", "Large", "Large duchy"]], "tiles: sizes are the tag words, the sized thing in the tooltip");
	const levels = regionLevelChoices();
	eq([levels.length, levels[0][0], levels[1][0], levels[6][0]], [7, "", "1", "6"], "tiles: region levels are Not set, then 1 to 6");
	const split = splitBases(["Elven", "German", "Orc", "Levantine"]);
	eq([split.real, split.fantasy], [[[1, "German"], [3, "Levantine"]], [[0, "Elven"], [2, "Orc"]]], "languages: name lists split into real-world and fantasy");
	eq([styleId(null), styleId({ kind: "invented", seed: 3 }), styleId({ kind: "list", base: 4 }), styleFromId("list:4", 1), styleFromId("invented", 9), styleFromId("", 1)], ["", "invented", "list:4", { kind: "list", base: 4 }, { kind: "invented", seed: 9 }, null], "languages: a style tile's id reads back as the style");
}
// ---- New note window: essentials first ----
{
	const ctx = { find: (n: string) => (n === "Thomas Boleyn" ? { name: n, type: "person" as const } : undefined), isDate: (s: string) => /^\d{3,4}$/.test(s) };
	const types = ["person", "event", "culture", "place", "object", "map"] as const;
	for (const t of types) {
		const e = essentialFields(t);
		eq([e[0], new Set(e).size === e.length, e.length + 1 <= 12], ["name", true, true], `essentials: ${t} starts with the name, has no repeats and fits in 12 controls with the sentence box`);
	}
	eq(essentialFields("person"), ["name", "born", "died", "parents", "birthPlace", "allegiance", "family", "race", "culture"], "essentials: person");
	eq(essentialFields("event"), ["name", "date", "places", "war", "participants"], "essentials: event");
	eq(essentialFields("place"), ["name", "kind", "locatedIn", "map", "position"], "essentials: place");
	eq([essentialFields("culture", "realm").includes("leaders"), essentialFields("culture", "language").includes("leaders")], [true, false], "essentials: a language has no leader to ask for");
	eq(splitBatch("Anne\nMary\nall: daughter of Thomas Boleyn"), ["Anne, daughter of Thomas Boleyn", "Mary, daughter of Thomas Boleyn"], "batch: an all: line goes onto every line");
	eq(splitBatch("  \nAnne Boleyn, born 1501\n"), ["Anne Boleyn, born 1501"], "batch: blank lines are skipped, one line stays one note");
	// The sentence fills the window by the window's own keys; the properties are the ones the Quick creator writes for the same line.
	const q = parseQuickAdd("Anne Boleyn, born 1501, daughter of Thomas Boleyn", ctx);
	const w = fullWindowPrefill(q);
	const fm = quickAddFrontmatter(q);
	eq([w.type, w.name, w.dates, w.lists?.parents], ["person", "Anne Boleyn", { born: "1501" }, ["Thomas Boleyn"]], "window prefill: a person's sentence fills born and parents");
	eq([fm.born, fm.parents], [w.dates?.born, w.lists?.parents?.map((n) => `[[${n}]]`)], "window prefill: the same facts become the same properties");
}
{
	// Small panels and toolbars fold to their arrow, and the choice is kept.
	eq([isFolded(undefined, "picked-card"), isFolded(["toolbar:chronicle-map"], "toolbar:chronicle-map"), isFolded(["a"], "b")], [false, true, false], "fold: a panel is folded only when listed");
	eq([toggleFolded(undefined, "a"), toggleFolded(["a", "b"], "a"), toggleFolded(["b"], "a")], [["a"], ["b"], ["b", "a"]], "fold: toggling adds or removes, keeping the others");
}
{
	// Settings search: every word, any order, in name, description or section; blank finds nothing.
	const row = { name: "Default calendar", desc: "Which calendar dates are shown in", heading: "Calendars" };
	eq([matchesSetting(row, "calendar"), matchesSetting(row, "SHOWN dates"), matchesSetting(row, "calendars"), matchesSetting(row, "calendar map"), matchesSetting(row, "  "), matchesSetting(row, "")], [true, true, true, false, false, false], "settings search: all words must match, case ignored, blank finds nothing");
}
{
	// The story clock: tells everyone but the one that moved it, stays quiet on a repeat, and stops when told.
	const clock = new StoryClock(), heard: [number | undefined, boolean][] = [], me = {};
	const off = clock.on((d, s) => heard.push([d, s === me]));
	clock.set(5, me); clock.set(5, me); clock.set(undefined);
	off(); clock.set(9);
	eq([heard, clock.get()], [[[5, true], [undefined, false]], 9], "clock: one change, one message, none after it is turned off");
}
{
	// spanAt / aliveAt / ageAt (time spec 2.4, 2.5): yes, no or maybe, never a false exact answer.
	const Y = 365.25;
	const dt = (a: number, b = a, o: Partial<ChronDate> = {}): ChronDate => ({ start: a, end: b, precision: "day", approx: false, calendar: "", raw: "", ...o });
	const yr = (n: number, o: Partial<ChronDate> = {}) => dt(n * Y, (n + 1) * Y - 1, { precision: "year", ...o });
	eq([spanAt(undefined, undefined, 5), spanAt(dt(100), undefined, 99), spanAt(dt(100), undefined, 100), spanAt(dt(100), dt(200), 201)], ["yes", "no", "yes", "no"], "spanAt: exact dates and none at all");
	eq([spanAt(yr(10), undefined, 10 * Y - 1), spanAt(yr(10), undefined, 10 * Y + 5), spanAt(yr(10), undefined, 11 * Y + 5)], ["no", "maybe", "yes"], "spanAt: a year-only start is maybe inside the year");
	eq([spanAt(yr(10, { approx: true }), undefined, 10 * Y - 6 * Y), spanAt(yr(10, { approx: true }), undefined, 10 * Y - 2 * Y)], ["no", "maybe"], "spanAt: c. means loose by the fuzz");
	eq([spanAt(yr(10, { qualifier: "before" }), undefined, 5 * Y), spanAt(yr(10, { qualifier: "after" }), undefined, 12 * Y)], ["maybe", "maybe"], "spanAt: before and after never give a firm yes");
	eq([spanAt(undefined, dt(200), 200), spanAt(undefined, dt(200), 201), spanAt(undefined, dt(200, 200, { openEnded: true }), 900)], ["yes", "no", "yes"], "spanAt: an end, and an open end");
	eq([spanAt(dt(0), yr(10), 9 * Y), spanAt(dt(0), yr(10), 10 * Y + 3), spanAt(dt(0), yr(10), 12 * Y)], ["yes", "maybe", "no"], "spanAt: a year-only end is maybe inside the year");
	const txt = (c: ChronDate) => String(Math.round(c.start / Y));
	eq([atText({ type: "person", start: yr(1491), end: yr(1547) }, 1520 * Y, txt), atText({ type: "person", start: yr(1491), end: yr(1547) }, 1480 * Y, txt), atText({ type: "person", start: yr(1491), end: yr(1547) }, 1560 * Y, txt), atText({ type: "culture", start: yr(1500) }, 1600 * Y, txt)], ["Alive, age 28 or 29", "Not born yet (born 1491)", "Died 1547, 12 years before", "Exists"], "atText: the inspector line at a date");
	const born = (n: number, extra: { end?: ChronDate; maxAge?: number } = {}) => ({ start: yr(n), ...extra });
	eq([aliveAt(born(1491), 1491 * Y + 400), aliveAt(born(1491), 1560 * Y), aliveAt(born(1491), 1580 * Y), aliveAt(born(1491), 1603 * Y)], ["yes", "yes", "maybe", "no"], "aliveAt: no death date is yes to 80, maybe to 110, then no");
	eq([aliveAt(born(1491, { maxAge: 120 }), 1610 * Y), aliveAt(born(1491, { end: yr(1547) }), 1548 * Y + 10), aliveAt(born(1491, { end: yr(1547, { openEnded: true }) }), 1560 * Y)], ["maybe", "no", "yes"], "aliveAt: max-age, a written death, and an open end");
	eq([ageAt(born(1491), 1520 * Y)?.text, ageAt(born(1491, {}), 1520 * Y + 100)?.min, ageAt({ start: yr(1491, { approx: true }) }, 1520 * Y)?.text, ageAt({ start: yr(1491, { qualifier: "before" }) }, 1520 * Y)?.text, ageAt(born(1491), 1480 * Y)], ["28 or 29", 28, "about 29", "at least 28", undefined], "ageAt: a range, never a false exact age");
	eq([ageAt({ start: dt(0) }, 364)?.text, ageAt({ start: dt(0) }, 365)?.text, ageAt({ start: dt(0) }, 4 * 365)?.text, ageAt({ start: dt(0) }, 4 * 365 + 1)?.text], ["0", "1", "3", "4"], "ageAt: the birthday itself is a year on");
}
{
	// Changes over time (spec time-polities): merge, absorb, split, break away, rename-not-merge, conquest, union, and no change from nothing.
	const D = 365;
	const g = (key: string, start?: number, end?: number, holders?: { key: string; from?: number }[]) => ({ key, name: key, start, end, holders });
	const ev = (key: string, day: number, transfers: { land: string; from?: string; to?: string }[], sides: { party: string; side: string; outcome?: string }[] = []) => ({ key, name: key, day, transfers, sides });
	const lands = (n: number, from: string, to: string) => Array.from({ length: n }, (_, i) => ({ land: `${from}${i}`, from, to }));
	const kinds = (m: Map<string, { kind: string }[]>, k: string) => (m.get(k) ?? []).map((c) => c.kind);
	const merge = changesOf([g("Aragon", 0), g("Castile", 0), g("Spain", 1000 * D)], [ev("Union", 1000 * D, [...lands(3, "Aragon", "Spain"), ...lands(4, "Castile", "Spain")])]);
	eq([kinds(merge, "Aragon"), kinds(merge, "Castile"), kinds(merge, "Spain")], [["founded", "merged-into"], ["founded", "merged-into"], ["formed-from"]], "changes: two groups merged into a new one");
	eq([...merge.get("Spain")![0].others].sort(), ["Aragon", "Castile"], "changes: the new group lists both sources");
	eq(changeSentence(merge.get("Spain")![0], (k) => k), "Formed from Aragon and Castile", "changes: the sentence");
	const absorb = changesOf([g("A", 0), g("B", 0)], [ev("Annex", 500 * D, lands(2, "B", "A"))]);
	eq([kinds(absorb, "B"), kinds(absorb, "A")], [["founded", "merged-into"], ["founded", "absorbed"]], "changes: absorbed into one that already existed");
	const part = changesOf([g("A", 0), g("B", 0)], [ev("Cession", 500 * D, [{ land: "x", from: "B", to: "A" }, { land: "y", from: "B", to: "B" }])]);
	eq(kinds(part, "B"), ["founded"], "changes: a group that keeps land is not merged");
	// Lands that never move still count: 3 stay, 2 go, so no merge and no "last land left".
	const stay = changesOf([g("G", 0), g("X", 0)], [ev("Treaty", 500 * D, lands(2, "G", "X"))], undefined, new Map([["G0", "G"], ["G1", "G"], ["s1", "G"], ["s2", "G"], ["s3", "G"]]));
	eq(kinds(stay, "G"), ["founded"], "changes: lands that never change hands keep a group from being merged");
	const split = changesOf([g("Old", 0), g("N", 700 * D), g("S", 700 * D)], [ev("Partition", 700 * D, [...lands(2, "Old", "N"), ...lands(2, "Old", "S").map((l) => ({ ...l, land: l.land + "s" }))])]);
	eq([kinds(split, "Old"), [...split.get("Old")!.find((c) => c.kind === "split-into")!.others].sort()], [["founded", "split-into"], ["N", "S"]], "changes: one group split into two");
	const away = changesOf([g("Old", 0), g("N", 700 * D)], [ev("Revolt", 700 * D, [...lands(2, "Old", "N"), { land: "k", from: "Old", to: "Old" }])]);
	eq([kinds(away, "N"), away.get("N")![0].others], [["broke-away"], ["Old"]], "changes: breaking away leaves the old group standing");
	const ren = changesOf([g("Muscovy", 0), g("Russia", 900 * D)], [ev("Coronation", 900 * D, lands(10, "Muscovy", "Russia"))]);
	eq([kinds(ren, "Muscovy"), kinds(ren, "Russia")], [["founded", "continues-as"], ["founded"]], "changes: all lands carried to a new name is a continuation");
	const con = changesOf([g("Loser", 0, 600 * D), g("Winner", 0)], [ev("War", 600 * D - 10, [], [{ party: "Loser", side: "A", outcome: "lost" }, { party: "Winner", side: "B", outcome: "won" }])]);
	eq([kinds(con, "Loser"), con.get("Loser")!.find((c) => c.kind === "conquered-by")?.certainty, con.get("Loser")!.find((c) => c.kind === "conquered-by")?.others], [["founded", "ended", "conquered-by"], "probably", ["Winner"]], "changes: lost its last war, then ended, is probably conquered");
	eq(successorTies(con).map((t) => [t.from, t.to]), [["Loser", ["Winner"]]], "changes: a conquest gives an heir tie");
	const uni = changesOf([g("E", 0, undefined, [{ key: "King", from: 100 * D }]), g("S", 0, undefined, [{ key: "King", from: 100 * D }])], []);
	eq([kinds(uni, "E"), uni.get("E")!.find((c) => c.kind === "united")!.others], [["founded", "united"], ["S"]], "changes: one ruler of two groups is a union");
	eq(kinds(changesOf([g("Q")], [ev("Undated", 0, [])]), "Q"), [], "changes: nothing known, nothing said");
	eq(kinds(changesOf([g("L", 0)], [{ key: "e", name: "e", day: undefined, transfers: lands(1, "L", "M"), sides: [] }]), "L"), ["founded"], "changes: an undated event changes nothing");
}
{
	const D = 365;
	const r = (n: string) => ({ key: n, name: n, resolved: true });
	const dt = (y: number) => ({ start: y * D, end: y * D + D - 1, precision: "year" as const, approx: false, calendar: "", raw: "" });
	const held = (n: string, a?: number, b?: number) => ({ ref: r(n), from: a === undefined ? undefined : dt(a), to: b === undefined ? undefined : dt(b) });
	const chain = leadershipChain({ holders: [held("C", 1409), held("A", 1380, 1402), held("B", 1403, 1403)], relations: [] } as never, 1405 * D);
	eq(chain.map((t) => (t.kind === "vacant" ? "vacant" : t.ref!.name)), ["A", "B", "vacant", "C"], "leadership: sorted, a gap between B and C");
	eq(chain.map((t) => !!t.now), [false, false, true, false], "leadership: the gap holds the clock's day");
	eq(leadershipChain({ holders: [held("A", 1380), held("B", 1400)], relations: [] } as never, 1390 * D).map((t) => !!t.now), [true, false], "leadership: an open term runs until the next starts, no gap");
	eq(leadershipChain({ holders: [held("A", 1380), held("B", 1400)], relations: [] } as never, 1500 * D).map((t) => !!t.now), [false, true], "leadership: the last open term runs on");
	eq(leadershipChain({ relations: [{ ref: r("Q"), kind: "ruler" }, { ref: r("X"), kind: "ally" }] } as never).map((t) => t.ref?.name), ["Q"], "leadership: without holders, ruler ties count");
	eq(leadershipChain({ relations: [] } as never, 5), [], "leadership: nothing known, empty chain");
}
{
	// Terminology sweep (5.2 rule): no file gains a hard-coded medieval word in its text. Lower the baseline with `node dev/word-sweep.mjs --write` after removing some.
	const base: Record<string, number> = JSON.parse(readFileSync("dev/word-baseline.json", "utf8"));
	const now: Record<string, number> = sweep("src");
	const worse = Object.entries(now).filter(([f, n]) => n > (base[f] ?? 0)).map(([f, n]) => `${f}: ${base[f] ?? 0} -> ${n}`);
	eq(worse, [], "words: no file has more hard-coded medieval words than its baseline");
}
{
	// Wording rule: one term per concept, so these retired phrases must not come back.
	const RETIRED = ["That date was not understood", "the set date", "a set date", "Add a perspective", "Forget a saved moment", "Save this date"];
	const files: string[] = [];
	const walkSrc = (d: string) => { for (const x of fs.readdirSync(d, { withFileTypes: true })) { const p = `${d}/${x.name}`; if (x.isDirectory()) walkSrc(p); else if (p.endsWith(".ts")) files.push(p); } };
	walkSrc("src");
	const back = files.flatMap((f) => { const t = readFileSync(f, "utf8"); return RETIRED.filter((w) => t.includes(w)).map((w) => `${f}: ${w}`); });
	eq(back, [], "wording: no retired phrase is back in src");
}// Calendar presets with eras: the star calendar writes "SE 412" and reads a bare year in its default era.
{
	const p = CALENDAR_PRESETS.find((x) => x.id === "star-calendar")!;
	const sreg = new CalendarRegistry([{ id: "s", name: "Star", ...p.make() }], "s");
	const sc = sreg.get("s");
	eq(fmt("412", sc), "SE 412", "preset era: bare year takes the default era");
	eq(fmt("SE 412", sc), "SE 412", "preset era: era first");
	eq(settingWords("futuristic").calendar, "star-calendar", "setting: futuristic starts on the star calendar");
	eq(CALENDAR_PRESETS.some((x) => x.id === settingWords("futuristic").calendar), true, "setting: its calendar is a preset");
}

// A place that moves: rows by date, oldest first.
{
	const { readMoves } = require("../src/index/periods");
	const { readPair } = require("../src/index/reader");
	const g = new CalendarRegistry().get();
	const m = readMoves({ 1300: "40, 50", 1100: [10, 20] }, g, readPair);
	eq(m.map((x: { from: number }) => x.from < 0 || x.from > 0), [true, true], "moves: two rows");
	eq(m[0].pos, [10, 20], "moves: oldest first");
	eq(readMoves(undefined, g, readPair), undefined, "moves: none written");
}

// A state under a country is a state (tier 3), whatever the vault's tier names are.
{
	const mkc = (path: string, extra: Record<string, unknown> = {}) => ({ key: path, path, name: path.replace(/\.md$/, ""), type: "culture", folder: "", tags: [], props: {}, cultures: [], relations: [], parentCultures: [], places: [], territories: [], ...extra } as never);
	const ents = [mkc("USA.md", { tags: ["Group_Country", "Group_Size_Enormous"] }), mkc("South Carolina.md", { tags: ["Group_State", "Group_Size_Small"], props: { under: "[[USA]]" } })];
	const src = { all: () => ents as never[], get: (k?: string) => ents.find((e) => (e as { key: string }).key === k) as never, findByName: (n: string) => ents.find((e) => (e as { name: string }).name === n) as never };
	setTierNames({ "1": { one: "Union" }, "2": { one: "Country", many: "Countries" }, "3": { one: "State" }, "4": { one: "County", many: "Counties" }, "5": { one: "District" }, "6": { one: "City", many: "Cities" } });
	const tr = realmTree(src, () => false, undefined, tierWordsWith(""));
	eq([tr.nodes.get("USA.md")?.source, tr.nodes.get("South Carolina.md")?.rank], [undefined, 3.2], "realms: a state under a country stays a state");
	setTierNames(undefined);
}// Custom size names change the label only.
{
	const { setSizeNames, sizeName } = require("../src/index/realms");
	setSizeNames({ Gigantic: "Megacity" });
	eq([sizeName("Gigantic"), sizeName("Huge")], ["Megacity", "Huge"], "sizes: own name shows, others keep the standard one");
	setSizeNames(undefined);
}
// Canon labels.
{
	const { canonOf } = require("../src/index/canon");
	eq([canonOf("Rumor")?.id, canonOf("canon"), canonOf(undefined), canonOf(["disputed"])?.id], ["rumour", undefined, undefined, "questionable"], "canon: loose words, canon is the default");
}
// Races: ages come from the race, never from a realm or culture.
{
	const { agesOf, isRace } = require("../src/index/races");
	const elf = { type: "culture", key: "Elf.md", category: "race", tags: [], props: { "adult-age": 100, lifespan: "750" }, cultures: [] };
	const realm = { type: "culture", key: "Realm.md", category: "kingdom", tags: [], props: { lifespan: 5 }, cultures: [] };
	const get = (k: string) => [elf, realm].find((x) => x.key === k);
	const mkp = (...keys: string[]) => ({ type: "person", cultures: keys.map((k) => ({ ref: { key: k } })), props: {}, tags: [] });
	eq([isRace(elf), isRace(realm)], [true, false], "races: a race note is a race, a realm is not");
	eq([agesOf(mkp("Realm.md", "Elf.md"), get).adult, agesOf(mkp("Elf.md"), get).lifespan, agesOf(mkp("Realm.md"), get).adult], [100, 750, 16], "races: ages from the race, default otherwise");
}// What changed between two dates.
{
	const { diffBetween } = require("../src/index/datediff");
	const ev = (name: string, day: number, importance = 3) => ({ type: "event", key: name, name, start: { start: day }, importance, names: undefined });
	const lines = diffBetween([ev("Early", 10), ev("Middle", 50), ev("Late", 90, 5)], 100, 20, (k: string) => k);
	eq(lines.map((l: { text: string }) => l.text), ["Middle", "Late"], "diff: only what lies between, in order, either way round");
}// Perspectives: headings and rows, merged per group.
{
	const { perspectivesOf, groupOfHeading } = require("../src/index/perspectives");
	eq([groupOfHeading("Seen by the Dwarves"), groupOfHeading("Elven view"), groupOfHeading("Aftermath")], ["Dwarves", "Elven", undefined], "perspectives: heading forms");
	const ps = perspectivesOf({ perspectives: [{ by: "[[Dwarves]]", name: "The Sundering", canon: "rumor" }] }, ["Seen by Dwarves", "Seen by Elves"]);
	eq([ps.length, ps[0].name, ps[0].canon, ps[0].heading, ps[1].by], [2, "The Sundering", "rumour", "Seen by Dwarves", "Elves"], "perspectives: rows win, headings fill in");
}// Tabs inside a note.
{
	const { parseTabs } = require("../src/index/tabs");
	const tabs = parseTabs("Intro line\n=== Seen by The Dwarves | rumor\nThey say it was a betrayal.\n=== Elves\nA tragedy.");
	eq(tabs.map((t: { title: string }) => t.title), ["Neutral", "The Dwarves", "Elves"], "tabs: text before the first === is Neutral; Seen by is dropped");
	eq([tabs[1].canon, tabs[1].text, tabs[2].canon], ["rumour", "They say it was a betrayal.", undefined], "tabs: canon after the bar, text kept");
}// story blocks
{
	const { parseFields, inWindow, nameList, knows, parseDated, parseCustomPresets, tabsFromPreset, TAB_PRESETS } = require("../src/index/blocks");
	const b = parseFields("from: 1450\nto: 1500\n\nHello **there**");
	eq(b.fields.from, "1450", "block field from");
	eq(b.body, "Hello **there**", "block body");
	eq(parseFields("Just text").body, "Just text", "no fields");
	eq(inWindow(undefined, 5, 6), true, "no clock shows all");
	eq(inWindow(4, 5, 6), false, "before window");
	eq(inWindow(5, 5, undefined), true, "open ended");
	eq(nameList("[[Dwarves]], Elves").join("|"), "dwarves|elves", "names");
	eq(knows("", ["elves"]), true, "empty reader sees all");
	eq(knows("[[Elves]]", ["elves"]), true, "reader in list");
	eq(knows("Orcs", ["elves"]), false, "reader not in list");
	const d = parseDated("- 1450: gates fall\nplain line", (s) => /^\d+$/.test(s));
	eq(d.length, 2, "dated lines");
	eq(d[0].date, "1450", "dated date");
	eq(d[1].date, undefined, "plain line has no date");
	const custom = parseCustomPresets("Trial = Charge | Defence: rumour | Verdict");
	eq(custom.length, 1, "custom preset");
	eq(custom[0].tabs[1][2], "rumour", "custom canon");
	eq(tabsFromPreset(TAB_PRESETS[1]).includes("=== What if | draft"), true, "preset marks draft");
	eq(tabsFromPreset(TAB_PRESETS[0], ["Elves"]).includes("=== Elves"), true, "perspectives uses groups");
}
// relations over time
{
	const { relationTimeline, relationsAt, stateOfKind } = require("../src/index/diplomacy");
	eq(stateOfKind("allies"), "allied", "allies is allied");
	eq(stateOfKind("enemies"), "war", "enemies is war");
	eq(stateOfKind("rivals"), "rivals", "rivals state");
	eq(stateOfKind("peace treaty"), "peace", "treaty is peace");
	eq(stateOfKind("liege"), undefined, "liege is not a standing");
	const ties = [
		{ other: "b", kind: "allies", from: 0, to: 99 },
		{ other: "b", kind: "enemies", from: 100, to: 199, source: "war1" },
		{ other: "b", kind: "rivals", from: 300, label: "wary of" },
		{ other: "c", kind: "enemies", from: 50, to: 60, source: "war2" },
	];
	const tl = relationTimeline(ties).get("b");
	eq(tl.map((c: { state: string }) => c.state).join(), "allied,war,peace,rivals", "b's changes in order");
	eq(tl[2].day, 200, "peace starts the day after the war");
	eq(relationsAt(ties, 150).find((r: { other: string }) => r.other === "b").now.source, "war1", "war source at 150");
	eq(relationsAt(ties, 350).find((r: { other: string }) => r.other === "b").now.phrase, "wary of", "opinion phrase");
	eq(relationsAt(ties, 10).some((r: { other: string }) => r.other === "c"), false, "no standing before it began");
	eq(relationsAt(ties, 70)[0].other + relationsAt(ties, 70)[0].now.state, "cpeace", "ended war reads as peace; war sorts first otherwise");
}
// ---- Time checks and saved moments (5.2) ----
{
	const fmt = (c: ChronDate) => formatDate(c, g);
	const d = (s: string) => parseDate(s, g)!;
	const rf = (key: string) => ({ key, name: key, resolved: true });
	const mk = (key: string, type: string, o: Record<string, unknown> = {}) => ({ key, name: key, type, calendar: "", props: {}, parents: [], participants: [], places: [], residences: [], holders: [], ...o });
	const ents = new Map<string, unknown>([
		["Young", mk("Young", "person", { start: d("1500"), end: d("1520") })],
		["Old", mk("Old", "person", { start: d("1480"), end: d("1510") })],
		["Late", mk("Late", "person", { start: d("1600"), end: d("1650") })],
		["Blank", mk("Blank", "person")],
		["Crown", mk("Crown", "culture", { holders: [{ ref: rf("Old"), from: d("1490"), to: d("1500") }, { ref: rf("Young"), from: d("1509"), to: d("1515") }, { ref: rf("Late"), from: d("1530") }, { ref: rf("Blank"), from: d("1540") }] })],
		["Fete", mk("Fete", "event", { props: { date: "1500", when: "1510" } })],
	]);
	const idx = { entities: ents, get: (k: string) => ents.get(k), events: () => [] };
	const ctx = { fmt, parse: (v: unknown) => parseDate(v, g) ?? undefined, dateValues: (e: { props: Record<string, unknown> }) => Object.values(e.props) };
	const msgs = timeChecks(idx as never, ctx).map((i) => i.message);
	eq(msgs.some((m) => m.startsWith("Vacant ") && m.includes("1500") && m.includes("1509")), true, "gap between holders");
	eq(msgs.some((m) => m.includes("Late holds Crown") && m.includes("not born yet")), true, "holder before birth");
	eq(msgs.some((m) => m.includes("Old holds") || m.includes("Young holds")), false, "holders inside their lives are fine");
	eq(msgs.some((m) => m.startsWith("Two dates that disagree")), true, "event with two dates");
	eq(msgs.some((m) => m.includes("Has no dates") && m.includes("holds a title")), true, "undated holder");
	eq(timeChecks(idx as never, ctx).every((i) => i.group === "time"), true, "time group");
	eq(couldHaveMet({ get: () => undefined, events: () => [] }, ents.get("Young") as never, ents.get("Old") as never, fmt).startsWith("Both alive"), true, "lifetimes overlap");
	eq(couldHaveMet({ get: () => undefined, events: () => [] }, ents.get("Old") as never, ents.get("Late") as never, fmt).startsWith("Never alive"), true, "lifetimes apart");
	eq(couldHaveMet({ get: () => undefined, events: () => [] }, ents.get("Old") as never, ents.get("Blank") as never, fmt).startsWith("Can't tell"), true, "no birth date");
	const plc = rf("Calais");
	const a2 = mk("A2", "person", { start: d("1500"), end: d("1540"), residences: [{ ref: plc }] }), b2 = mk("B2", "person", { start: d("1510"), end: d("1560"), birthPlace: plc });
	eq(couldHaveMet({ get: () => undefined, events: () => [] }, a2 as never, b2 as never, fmt).includes("Shared places: Calais"), true, "shared place");
	let list = saveMoment([], "Coronation", 500);
	list = saveMoment(list, "Wedding", 100);
	eq(list.map((m) => m.name), ["Wedding", "Coronation"], "moments sorted by day");
	list = saveMoment(list, "coronation", 600);
	eq(list.length === 2 && list[1].day === 600, true, "same name moves the moment");
	eq(saveMoment(list, "  ", 5).length, 2, "blank name ignored");
	eq(forgetMoment(list, "WEDDING").length, 1, "forget by name");
	eq(momentOn(list, 600)?.name, "coronation", "moment on a day");
}
{
	const { legendRows, isolate, isDimmed, lastChange, whyHeld } = require("../src/index/mapmodes");
	const rows = legendRows(new Map([["", { label: "No culture", color: "#999", lands: new Set(["a", "b", "c"]) }], ["x", { label: "Beta", color: "#111", lands: new Set(["a"]) }], ["y", { label: "Alpha", color: "#222", lands: new Set(["b"]) }], ["z", { label: "Big", color: "#333", lands: new Set(["c", "d"]) }]]));
	eq(rows.map((r: { id: string }) => r.id).join(","), "z,y,x,", "map modes: biggest first, ties by name, none last");
	eq(rows[0].count, 2, "map modes: legend count");
	eq(isolate(undefined, "x"), "x", "map modes: click isolates");
	eq(isolate("x", "x"), undefined, "map modes: click again clears");
	eq(isolate("x", "y"), "y", "map modes: click another switches");
	eq(isDimmed(undefined, ["x"]), false, "map modes: nothing isolated, nothing dim");
	eq(isDimmed("x", ["x", "y"]), false, "map modes: land of the isolated group stays");
	eq(isDimmed("x", ["y"]), true, "map modes: other lands dim");
	eq(isDimmed("", []), false, "map modes: land of no group is the empty group");
	eq(isDimmed("x", []), true, "map modes: land of no group dims");
	const ch = [{ day: 10, kind: "founded", others: [], certainty: "written", why: "" }, { day: 50, kind: "conquered-by", others: ["K"], event: "Siege", certainty: "written", why: "" }, { day: undefined, kind: "ended", others: [], certainty: "sure", why: "" }];
	eq(lastChange(ch, 40)?.kind, "founded", "map modes: last change by the date");
	eq(lastChange(ch, 60)?.kind, "conquered-by", "map modes: later date sees the later change");
	eq(lastChange(ch, 5), undefined, "map modes: nothing before the first change");
	eq(lastChange(undefined, 5), undefined, "map modes: no changes");
	const w = whyHeld(ch, 60, (k: string) => `the ${k}`, (d: number) => `day ${d}`);
	eq(w?.text, "Conquered by the K, day 50", "map modes: the why sentence");
	eq(w?.event, "Siege", "map modes: the why links its event");
}
{
	const D = 365;
	const r = (n: string) => ({ key: n, name: n, resolved: true });
	const dt = (y: number) => ({ start: y * D, end: y * D + D - 1, precision: "year" as const, approx: false, calendar: "", raw: "" });
	const none = { seats: [], holderSeats: [], moves: [], transfers: [] };
	eq(capitalHistory(none), [], "capitals: nothing known, nothing listed");
	const one = capitalHistory({ ...none, seats: [{ place: r("A") }] });
	eq(one.map((c) => [c.place.name, c.moved]), [["A", false]], "capitals: one undated seat is the capital");
	const moved = capitalHistory({ ...none, seats: [{ place: r("A") }], moves: [{ date: dt(1402), event: r("Move"), to: r("B") }, { date: dt(1450), event: r("Move2"), to: r("C") }] }, 1420 * D);
	eq(moved.map((c) => [c.place.name, c.moved, !!c.now]), [["A", false, false], ["B", true, true], ["C", true, false]], "capitals: an undated seat is first, moves follow, the clock marks one");
	eq(moved[0].to, dt(1402), "capitals: a capital ends when the next begins");
	eq(capitalHistory({ ...none, seats: [{ place: r("B") }], moves: [{ date: dt(1402), event: r("Move"), to: r("B") }] }).map((c) => c.place.name), ["B"], "capitals: a seat named by a move is not listed twice");
	eq(capitalHistory({ ...none, seats: [{ place: r("A"), from: dt(1300), to: dt(1350) }, { place: r("B"), from: dt(1351) }] }).map((c) => c.place.name), ["A", "B"], "capitals: dated seats in order");
	eq(capitalHistory({ ...none, seats: [{ place: r("A") }], transfers: [{ date: dt(1380), event: r("Siege"), land: r("A"), gained: true }] })[0].from, dt(1380), "capitals: a land taken dates the seat");
	eq(capitalHistory({ ...none, holderSeats: [{ place: r("X"), from: dt(1300) }, { place: r("X"), from: dt(1320) }, { place: r("Y"), from: dt(1340) }] }).map((c) => c.place.name), ["X", "Y"], "capitals: ruler homes only when nothing else is dated, repeats joined");
	eq(capitalHistory({ ...none, seats: [{ place: r("A") }], holderSeats: [{ place: r("Z"), from: dt(1300) }] }).map((c) => c.place.name), ["A"], "capitals: ruler homes do not override a seat");

	// A realm's own capital: joins its capital history, read the way the index reads it.
	{
		const gcal = new GregorianCalendar();
		const link = ((t: string) => ({ key: t.replace(/^\[\[|\]\]$/g, ""), name: t.replace(/^\[\[|\]\]$/g, ""), resolved: true })) as never;
		const own = (fm: Record<string, unknown>) => readTimedRefs(capitalEntries(fm), link, gcal, ["capital", "seat"], []);
		// `seat:` is also read into the realm's places, so both reach the history.
		const both = realmSeats(own({ capital: "[[London]]", seat: "[[London]]" }), [r("London")]);
		eq(both.map((s) => s.place.name), ["London"], "capitals: a capital written as both capital: and seat: is listed once");
		eq(capitalHistory({ ...none, seats: realmSeats(own({ capital: "[[London]]" }), []) }).map((c) => c.place.name), ["London"], "capitals: a realm's capital: is its capital");
		eq(realmSeats(own({ seat: "[[Greenwich Palace]]", capital: "[[London]]" }), [r("Greenwich Palace")])[0].place.name, "London", "capitals: capital: comes before seat: and the other places");
		const dated = capitalHistory({ ...none, seats: realmSeats(own({ capital: [{ place: "[[London]]", from: "1530" }], seat: "[[London]]" }), [r("London")]) });
		eq(dated.map((c) => [c.place.name, !!c.from]), [["London", true]], "capitals: a dated capital keeps its date over an undated seat of the same place");
		const moved = capitalHistory({ ...none, seats: realmSeats(own({ capital: [{ place: "[[Westminster]]", to: "1530" }, { place: "[[London]]", from: "1530" }] }), []), moves: [{ date: parseDate("1558", gcal)!, event: r("Coronation of Elizabeth I"), to: r("Greenwich Palace") }] });
		eq(moved.map((c) => [c.place.name, c.moved]), [["Westminster", false], ["London", true], ["Greenwich Palace", true]], "capitals: dated capitals and a later move, in date order");
		eq(capitalEntries({ "moves-capital": "[[London]]" }), [], "capitals: only capital: and seat: are a group's own capital");
	}

	const held = (n: string, a?: number, b?: number) => ({ ref: r(n), from: a === undefined ? undefined : dt(a), to: b === undefined ? undefined : dt(b) });
	const led = leadershipChain({ holders: [held("A", 1380, 1402), held("B", 1403)], relations: [] } as never);
	eq(led.map((t) => t.years), [23, undefined], "leadership: years of a term, none while it is open");
	eq(leadershipChain({ holders: [held("A", 1380), held("B", 1400)], relations: [] } as never).map((t) => t.years), [20, undefined], "leadership: an open term lasts until the next begins");
	const grp = (key: string, places: string[], holders: ReturnType<typeof held>[]) => ({ key, places: places.map(r), holders, relations: [] });
	const land = { key: "P", cultures: [] };
	eq(ledVia(land as never, [grp("G", ["P"], [held("A", 1380)]) as never])?.key, "G", "leadership: a place is led through the group seated there");
	eq(ledVia(land as never, [grp("G", ["P"], []) as never]), undefined, "leadership: a group with no leaders leads nothing");
	eq(ledVia({ key: "P", cultures: [{ ref: r("H") }] } as never, [grp("H", [], [held("A", 1380)]) as never])?.key, "H", "leadership: a place is led through a group it belongs to");

	// Capital and seat, from the realm's side: the place knows whose capital it is; the realm's places are left alone.
	const realm = (key: string, props: object, places: string[] = []) => ({ key, name: key, type: "culture", props, places: places.map(r), holders: [held("Elizabeth I", 1558)], relations: [] });
	const london = { key: "London", name: "London", cultures: [] };
	const england = realm("Kingdom of England", { capital: "[[London]]" });
	eq(capitalOf(london, [england as never]).map((g) => g.key), ["Kingdom of England"], "capitals: a realm's capital: tells the place whose capital it is");
	eq(capitalOf(london, [realm("Kingdom of England", { seat: ["[[Tudors/Places/London|the City]]"] }, ["London"]) as never]).length, 1, "capitals: a realm's seat: counts too, written as any link");
	eq(capitalOf(london, [{ key: "Coronation of Elizabeth I", type: "event", props: { capital: "[[London]]" } } as never]), [], "capitals: an event's capital: is a move, not a capital");
	eq(capitalOf(london, [{ ...realm("Kingdom of England", { capital: "[[London]] (1530 – )" }), capitals: [{ ref: r("London"), from: dt(1530) }] } as never]).length, 1, "capitals: a dated capital: tells the place too");
	eq(ledVia(london as never, [england as never])?.key, "Kingdom of England", "leadership: a place named as a realm's capital is led through that realm");
	eq(england.places, [], "capitals: a realm's capital is not added to its places, so capital history and what it lies under stay as they were");

	const caps = capitalHistory({ ...none, seats: [{ place: r("A") }], moves: [{ date: dt(1402), event: r("Move"), to: r("B") }] });
	const chain = leadershipChain({ holders: [held("K", 1390), held("L", 1410)], relations: [] } as never);
	const ch = [{ day: 1405 * D, kind: "ended" as const, others: [] as string[], certainty: "written" as const, why: "" }, { day: undefined, kind: "founded" as const, others: [] as string[], certainty: "written" as const, why: "" }];
	const tl = timelineOf({ capitals: caps, chain, changes: ch, fallback: "Leader", self: "Me" }, { capital: "Capital", title: (t) => (t.ref?.name === "K" ? "King" : undefined), name: (k) => k });
	eq(tl.map((i) => [i.kind, i.text]), [["ruler", "King"], ["capital", "Moved capital to B"], ["change", "Ended"], ["ruler", "Leader"]], "timeline: capitals, rulers and changes in date order, undated left out");
	eq(tl.map((i) => i.key), ["K", "B", "Me", "L"], "timeline: each item points at its note");
}
// Holders written from either side: the title's holders: rows, or a person's membership with a ruler's role.
{
	const D = 365;
	const dt = (y: number) => ({ start: y * D, end: y * D + D - 1, precision: "year" as const, approx: false, calendar: "", raw: String(y) });
	const r = (key: string) => ({ key, name: key, resolved: true });
	type T = { key: string; holders?: { ref: { key: string; inferred?: boolean }; from?: { start: number }; to?: { end: number } }[] };
	const note = (key: string, type: string, o: object = {}) => ({ key, name: key, type, props: {}, tags: [] as string[], relations: [], cultures: [], ...o });
	const member = (group: string, role?: string, a?: number, b?: number) => ({ ref: r(group), role, from: a === undefined ? undefined : dt(a), to: b === undefined ? undefined : dt(b) });
	const run = (all: ReturnType<typeof note>[]) => {
		foldPersonHolders(all as never, (k) => all.find((e) => e.key === k) as never);
		return (k: string) => all.find((e) => e.key === k) as never as T;
	};

	let get = run([note("Kingdom of England", "culture"), note("Henry VIII", "person", { cultures: [member("Kingdom of England", "King", 1509, 1547)] })]);
	const h = get("Kingdom of England").holders ?? [];
	eq(h.map((x) => [x.ref.key, !!x.ref.inferred, x.from?.start, x.to?.end]), [["Henry VIII", true, 1509 * D, 1547 * D + D - 1]], "holders: a person's membership with a ruler's role holds the title, with its dates");
	eq(leadershipChain(get("Kingdom of England") as never).map((t) => [t.ref?.name, t.years]), [["Henry VIII", 39]], "holders: the leadership chain reads a holder written on the person's note");

	get = run([note("Kingdom of England", "culture", { holders: [{ ref: r("Henry VIII"), from: dt(1509), to: dt(1547) }] }), note("Henry VIII", "person", { cultures: [member("Kingdom of England", "king", 1509, 1547)] })]);
	eq(get("Kingdom of England").holders?.length, 1, "holders: written on both sides, held once");

	get = run([
		note("Kingdom of England", "culture", { holders: [{ ref: r("Henry VII"), from: dt(1485), to: dt(1509) }] }),
		note("Elizabeth I", "person", { cultures: [member("Kingdom of England", "Queen", 1558, 1603)] }),
		note("Henry VIII", "person", { cultures: [member("Kingdom of England", "the King", 1509, 1547)] }),
	]);
	eq(get("Kingdom of England").holders?.map((x) => [x.ref.key, !!x.ref.inferred]), [["Henry VII", false], ["Henry VIII", true], ["Elizabeth I", true]], "holders: the title's own rows stay, the people's are added in date order");

	get = run([note("Kingdom of England", "culture"), note("Thomas More", "person", { cultures: [member("Kingdom of England", "Lord Chancellor", 1529, 1532)] }), note("Edward VI", "person", { cultures: [member("Kingdom of England")] })]);
	eq(get("Kingdom of England").holders, undefined, "holders: a role that is not a ruler's (Lord Chancellor), or none, holds nothing");
	get = run([note("Kingdom of England", "culture"), note("Charles Brandon", "person", { cultures: [member("Kingdom of England", "duke", 1514, 1545)] }), note("Thomas Cromwell", "person", { cultures: [member("Kingdom of England", "lord", 1536, 1540)] })]);
	eq(get("Kingdom of England").holders, undefined, "holders: a rank inside a kingdom (duke, lord) does not hold it");

	get = run([note("House of Tudor", "culture", { category: "house" }), note("Henry VIII", "person", { cultures: [member("House of Tudor", "head", 1509, 1547)] })]);
	eq(get("House of Tudor").holders, undefined, "holders: the head of a house does not make the house a title with holders");

	get = run([note("Kingdom of England", "culture", { relations: [{ ref: r("Henry VII"), kind: "ruler" }] }), note("Henry VIII", "person", { cultures: [member("Kingdom of England", "king", 1509, 1547)] })]);
	eq(get("Kingdom of England").holders, undefined, "holders: a title that names its ruler another way keeps it (holders would hide it)");
}
// Capital moves: the written property first, the name only as a fallback.
{
	const r = (n: string) => ({ key: n, name: n, resolved: true });
	const ev = (o: object) => ({ name: "Some event", places: [] as ReturnType<typeof r>[], ...o });
	eq(capitalMove(ev({ movesCapital: r("York"), name: "Quiet year" }))?.how, "written", "capital move: moves-capital counts with no matching word");
	eq(capitalMove(ev({ movesCapital: r("York"), name: "Capital lost", places: [r("Bath")] }))?.to.key, "York", "capital move: the written place beats the name's guess");
	const named = capitalMove(ev({ name: "Relocation of the court", places: [r("Bath")] }));
	eq([named?.how, named?.to.key], ["name", "Bath"], "capital move: a name still counts as a fallback");
	eq(capitalMove(ev({ name: "A feast", category: "seat", endPlace: r("Ely"), places: [r("Bath")] }))?.to.key, "Ely", "capital move: kind 'seat' and the end place");
	eq(capitalMove(ev({ name: "A feast", places: [r("Bath")] })), undefined, "capital move: nothing matches, nothing moves");
	eq(capitalMove(ev({ name: "Moved the metropole", places: [r("Bath")] })), undefined, "capital move: an unknown word does not match");
	eq(capitalMove(ev({ name: "Moved the metropole", places: [r("Bath")] }), "metropole")?.to.key, "Bath", "capital move: the setting pack's word counts");
	eq(capitalMove(ev({ name: "Capital move" })), undefined, "capital move: no place, no move");
}
// Relation lines and front lines (War and Diplomacy map modes)
{
	const { relationLines, isFrontArc } = require("../src/index/dipmap");
	const rel = (key: string, kind: string, from?: number, to?: number) => ({ ref: { key }, kind, from: from === undefined ? undefined : { start: from }, to: to === undefined ? undefined : { end: to } });
	const rels = new Map<string, unknown[]>([["a", [rel("b", "allies", 0, 99), rel("b", "enemies", 100), rel("c", "rivals", 0)]], ["b", [rel("a", "allies", 0, 99), rel("a", "enemies", 100)]], ["p", [rel("a", "enemies", 0)]]]);
	const isG = (k: string) => k !== "p";
	eq(relationLines(rels, isG, 50).map((l: { a: string; b: string; state: string }) => `${l.a}${l.b}${l.state}`), ["acrivals", "aballied"], "relation lines: allies and rivals, each pair once, non-groups left out");
	eq(relationLines(rels, isG, 150).map((l: { a: string; b: string; state: string }) => `${l.a}${l.b}${l.state}`), ["abwar", "acrivals"], "relation lines: war takes the pair over at its date, war first");
	eq(relationLines(rels, isG, 150).length, 2, "relation lines: no duplicate for the other direction");
	const arc = (a: boolean, b: boolean) => ({ uses: [{ ring: "x#0", reversed: a }, { ring: "y#0", reversed: b }] });
	const side = (r: string) => (r === "x#0" ? 0 : r === "y#0" ? 1 : undefined);
	eq(isFrontArc(arc(false, true), side), true, "front lines: a border between opposing sides");
	eq(isFrontArc(arc(false, true), () => 0), false, "front lines: the same side is no front");
	eq(isFrontArc(arc(false, false), side), false, "front lines: a nested ring is no border");
	eq(isFrontArc({ uses: [{ ring: "x#0", reversed: false }] }, side), false, "front lines: a coast is no front");
	eq(isFrontArc(arc(false, true), (r: string) => (r === "x#0" ? 0 : undefined)), false, "front lines: a land not at war is no front");
}
// Diplomacy and War map modes
{
	const { standingMap, landStanding, ancestry, warSides, landSide } = require("../src/index/dipmap");
	const rel = (key: string, kind: string, from?: number, to?: number, label?: string) => ({ ref: { key }, kind, from: from === undefined ? undefined : { start: from }, to: to === undefined ? undefined : { end: to }, label });
	const isG = (k: string) => k !== "person";
	const rels = [rel("b", "allies", 0, 99), rel("b", "enemies", 100, 199, "bitter"), rel("c", "rivals", 10), rel("person", "enemies", 0)];
	const m = standingMap(rels, isG, 150);
	eq(m.get("b").state, "war", "dipmap: war at 150");
	eq(m.get("b").phrase, "bitter", "dipmap: opinion phrase kept");
	eq(m.get("c").state, "rivals", "dipmap: rivals");
	eq(m.has("person"), false, "dipmap: non-groups left out");
	eq(standingMap(rels, isG, 250).get("b").state, "peace", "dipmap: ended war is peace");
	eq(landStanding("a", ["x", "b"], m).id, "war", "dipmap: land takes the first standing among its titles");
	eq(landStanding("a", ["a"], m).id, "self", "dipmap: picked realm's own land");
	eq(landStanding("a", ["z"], m).id, "", "dipmap: no standing");
	eq(ancestry("k", (x: string) => ({ k: "d", d: "r" } as Record<string, string>)[x]).join(), "k,d,r", "dipmap: ancestry up the chain");
	eq(ancestry("k", () => "k").join(), "k", "dipmap: ancestry stops on a loop");
	const wars = new Map<string, unknown>([["a", [rel("b", "enemies", 0, 50)]], ["b", [rel("a", "enemies", 0, 50), rel("c", "allies", 0)]], ["c", [rel("d", "enemies", 0)]], ["d", [rel("c", "enemies", 0)]]]);
	const s = warSides(wars, isG, 10);
	eq(s.side.get("a") + "" + s.side.get("b"), "01", "dipmap: enemies on opposite sides");
	eq(s.side.get("c") + "" + s.side.get("d"), "01", "dipmap: a second war has its own sides");
	eq(warSides(wars, isG, 60).side.size, 2, "dipmap: ended war drops out (only c and d at war)");
	eq(landSide(["x", "b"], s.side).group, "b", "dipmap: land side by its titles");
	eq(landSide(["x"], s.side), undefined, "dipmap: land not at war");
	eq(s.lead[0], "a", "dipmap: a side is named by a group on it");
}
// UV 5.2.0 choices: the realms word, per-setting tier names, dimming default.
{
	const word = (s: string | undefined) => { setWorldSettingNow(s); return realmsWord(); };
	eq(word(undefined), undefined, "choices: medieval keeps Realms");
	eq(word("modern"), "Countries", "choices: modern realms word");
	eq(word("plain"), "Groups", "choices: plain realms word");
	eq(word("futuristic"), "Polities", "choices: futuristic realms word");
	setWorldSettingNow("modern");
	eq(hubText("chronicle-realms", "Realms"), "Countries", "choices: dashboard tab takes the word");
	eq(hubText("chronicle-realms", "x", ".desc"), "Countries and groups, tier by tier.", "choices: tab description takes the word");
	setWordOverrides({ realms: "Companies" });
	eq(realmsWord(), "Companies", "choices: the vault's own word wins");
	setWordOverrides(undefined);
	setWorldSettingNow(undefined);
	eq(hubText("chronicle-realms", "Realms"), "Realms", "choices: medieval tab unchanged");
	// Tier names: each setting's preset; existing settings read as before; plain is neutral; custom names win.
	const second = (s: string | undefined, own?: Record<string, { one: string }>) => { setTierNames(own ?? TIER_NAME_PRESETS.find(([id]) => id === builtInWords(s).tiers)![2]); return tierName(2) + "/" + tierName(6); };
	eq(second(undefined), "Kingdom/Settlement", "choices: medieval tiers as before");
	eq(second("modern"), "Country/City", "choices: modern tiers as before");
	eq(second("futuristic"), "Sector/Colony", "choices: futuristic tiers as before");
	eq(second("plain"), "Second level/Sixth level", "choices: plain tiers are neutral");
	eq(tierPresetOf(TIER_NAME_PRESETS.find(([id]) => id === "neutral")![2]), "neutral", "choices: neutral preset is found");
	eq(second("plain", { "2": { one: "Fief" } }), "Fief/Settlement", "choices: custom names win");
	setTierNames(undefined);
}
// No source file holds mojibake (UTF-8 read as Windows-1252: "â€", "Ã¢", "Â·").
{
	const fs = require("node:fs") as typeof import("node:fs");
	const path = require("node:path") as typeof import("node:path");
	const bad = /[ÃÂâ][\u0080-¿ŒœŠšŸŽžƒˆ˜–—‘-„†-•…‰‹›€™]/;
	const hits: string[] = [];
	const walk = (dir: string) => {
		for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
			const p = path.join(dir, f.name);
			if (f.isDirectory()) walk(p);
			else if (bad.test(fs.readFileSync(p, "utf8"))) hits.push(p);
		}
	};
	walk(path.resolve(__dirname, "../../src"));
	eq(hits, [], "source: no mojibake in src");
}
// Change borders: rows, merging, validation, words.
{
	const b = require("../src/index/borderchange");
	const rows = b.changeRows([{ name: "Kent", from: "Wessex" }, { name: "Essex", from: "Mercia" }, { name: "Sussex", from: "Mercia" }, { name: "Kent" }], "Mercia");
	eq(rows.map((r: { land: string }) => r.land), ["Kent"], "borders: lands already held by the new holder, and repeats, are left out");
	eq(b.changeRows([{ name: "Kent", from: "Wessex" }], undefined), [{ land: "Kent", from: "Wessex" }], "borders: no holder means independent");
	eq(b.checkChange({ lands: [], to: "A", independent: false, day: 1 }), "Choose at least one land.", "borders: needs a land");
	eq(b.checkChange({ lands: ["K"], to: "", independent: false, day: 1 }), "Choose who holds them after.", "borders: needs a holder");
	eq(b.checkChange({ lands: ["K"], to: "A", independent: false, day: undefined }), "Couldn't read that date.", "borders: needs a date");
	eq(b.checkChange({ lands: ["K"], to: "k", independent: false, day: 1 }), "A land can't be handed to itself.", "borders: not to itself");
	eq(b.checkChange({ lands: ["K"], independent: true, day: 1 }), undefined, "borders: independent is fine");
	const merged = b.mergeTransfers(["[[Kent]]: [[Wessex]] > [[Mercia]]", "[[Essex]] > [[Mercia]]"], [{ land: "Kent", from: "Mercia", to: "Wales" }]);
	eq(merged, ["[[Essex]] (to [[Mercia]])", "[[Kent]] (from [[Mercia]] to [[Wales]])"], "borders: a land's row is replaced, others kept");
	eq(b.dropTransfer(["[[Kent]] > [[Mercia]]"], "kent"), undefined, "borders: dropping the last row leaves nothing");
	eq(b.dropTransfer(["[[Kent]] > [[Mercia]]", "[[Essex]] > [[Mercia]]"], "Kent"), ["[[Essex]] (to [[Mercia]])"], "borders: dropping one row keeps the rest");
	const p = b.eventProps({ dateText: "1066", reason: "treaty", rows: [{ land: "Kent", to: "Mercia" }] });
	eq([p.date, p.kind, p.transfers], ["1066", "treaty", ["[[Kent]] (to [[Mercia]])"]], "borders: event properties");
	eq(b.eventProps({ dateText: "1066", reason: "other", rows: [] }).kind, undefined, "borders: other writes no kind");
	eq(b.beforeAfter([{ land: "Kent", from: "Wessex" }, { land: "Essex", from: "Wessex" }], "Mercia"), "Before: Wessex held Kent, Essex. After: Mercia holds Kent, Essex.", "borders: before and after line");
	eq(b.beforeAfter([{ land: "Kent", from: "Wessex" }], undefined), "Before: Wessex held Kent. After: Kent is independent.", "borders: independent line");
	eq(b.changeTitle([{ land: "Kent" }], "Mercia", "Conquest"), "Kent to Mercia (conquest)", "borders: default title");
	const ev = [{ key: "e2", name: "Two", day: 20, transfers: [{ land: "k", to: "b" }] }, { key: "e1", name: "One", day: 10, transfers: [{ land: "k", from: "a", to: "b" }, { land: "z", to: "c" }] }, { key: "e0", name: "None", transfers: [{ land: "k" }] }];
	eq(b.landChanges(ev, "k").map((c: { event: string }) => c.event), ["e1", "e2"], "borders: a land's changes, oldest first, undated left out");
	const w = (s: string | undefined) => settingWords(s).reasons;
	eq([w(undefined).conquest, w("modern").conquest, w("plain").treaty, w("futuristic").marriage], ["Conquest", "Annexation", "Agreement", "Union"], "borders: reasons come from the setting pack");
	eq(Object.keys(w(undefined)), b.REASON_KINDS, "borders: every reason has a word");
}
// Wizards: steps by setting, validation, and what the answers write.
{
	const env = (setting: string | undefined): WizardEnv => ({
		setting,
		field: (f) => ({ born: "born", parents: "parents", partners: "partners", residences: "residences", cultures: "cultures", date: "date", participants: "participants", places: "places", locatedIn: "located-in", founded: "founded" } as Record<string, string>)[f] ?? f,
		isDate: (s) => /^\d{3,4}(-\d\d-\d\d)?$/.test(s),
		clock: "1540-01-01",
		typeOf: (n) => (n === "England" ? "culture" : n === "Anne" ? "person" : undefined),
		folderOf: (t) => (t === "person" ? "People" : ""),
		eventKinds: guidedEventKinds(setting).map((k) => [k, k]),
		placeKinds: guidedPlaceKinds(setting).map((k) => [k, k]),
		groupKinds: [["realm", "Realm"], ["house", "House"]],
	});
	const ids = (id: WizardId, s: string | undefined, a: Answers = {}) => stepsFor(id, env(s), a).map((x) => x.id).join(",");
	eq(ids("person", undefined), "name,born,parents,partners,home,group", "wizard: person steps");
	eq(ids("event", undefined), "kind,name,date,people,place,capital,land", "wizard: event steps, no land picked");
	eq(ids("event", undefined, { land: "England" }), "kind,name,date,people,place,capital,land,from,to", "wizard: a land asks who held it");
	eq(ids("event", "plain", { land: "England" }), "kind,name,date,people,place", "wizard: plain story has no lands changing hands");
	eq(ids("group", undefined, { kind: "realm" }), "kind,name,superior,founded,leader,seat", "wizard: a realm has a superior");
	eq(ids("group", undefined, { kind: "house" }), "kind,name,founded,leader,seat", "wizard: a house has none");
	eq(ids("group", "plain", { kind: "realm" }), "kind,name,founded,leader,seat", "wizard: plain story has no realms");
	eq(guidedEventKinds("modern").includes("inauguration"), true, "wizard: event kinds come from the setting");
	eq(startAnswers("event", env(undefined)).date, "1540-01-01", "wizard: the event starts at the story clock");
	const e = env(undefined);
	eq(problem(stepsFor("person", e)[0], { name: "  " }, e), "Give it a name first.", "wizard: a name is needed");
	eq(problem(stepsFor("person", e)[1], { born: "soon" }, e), "Couldn't read that date.", "wizard: a bad date is refused");
	eq(problem(stepsFor("person", e)[1], { born: "1501" }, e), undefined, "wizard: a good date passes");
	const p = build("person", { name: "Mary / Tudor", born: "1516", parents: ["Anne", "Harry"], partners: ["Philip"], home: ["London"] }, e);
	eq(p.name, "Mary - Tudor", "wizard: bad file characters become dashes");
	eq(p.fm, { born: "1516", parents: ["[[Anne]]", "[[Harry]]"], partners: ["[[Philip]]"], residences: ["[[London]]"] }, "wizard: person properties");
	eq(p.make.map((m) => m.name).join(","), "Harry,Philip", "wizard: unknown parents and partners are created");
	const ev = build("event", { kind: "treaty", name: "Peace", date: "1540", land: "Calais", from: "England", to: "France" }, e);
	eq(ev.fm, { __kind: "treaty", date: "1540", transfers: ["[[Calais]] (from [[England]] to [[France]])"] }, "wizard: a land changing hands writes transfers");
	eq(build("event", { kind: "other", name: "x" }, e).fm, {}, "wizard: other writes no kind");
	eq(build("event", { name: "Court moves", capital: ["York"] }, e).fm["moves-capital"], "[[York]]", "wizard: a new capital writes moves-capital");
	eq(build("event", { name: "Court moves", capital: ["York"] }, env("plain")).fm["moves-capital"], undefined, "wizard: plain story has no capitals to move");
	eq(build("group", { kind: "realm", name: "Wales", superior: ["England"], leader: ["Anne"] }, e).fm, { __kind: "realm", leader: ["[[Anne]]"], under: "[[England]]" }, "wizard: a realm under a realm is under");
	eq(build("group", { kind: "house", name: "Boleyn", superior: ["Anne"] }, e).fm.liege, undefined, "wizard: only a realm has a superior");
	const pl = build("place", { kind: "city", name: "Dover", in: ["Kent"], pin: "yes" }, e);
	eq([pl.fm["located-in"], pl.pin], ["[[Kent]]", true], "wizard: place lies in, and pins");
	eq(preview("person", { name: "Anne", born: "1501" }, e), { file: "People/Anne.md", lines: ["born: 1501"] }, "wizard: live preview");
}
{
	// Undo of a change that made a note takes the note whole; the step remembers it for Redo.
	const step: UndoStep = { label: "Change borders", at: 1, notes: [{ path: "Events/War.md", before: { date: undefined } }], created: ["Events/War.md"] };
	const back = readHistory(writeHistory([step]));
	eq(back[0].created, ["Events/War.md"], "undo: a note a step made is kept in the history file");
	const gone: UndoStep = { label: "Change borders", at: 2, notes: [], removed: [{ path: "Events/War.md", text: "---\ndate: 1066\n---\n" }] };
	eq(readHistory(writeHistory([gone]))[0].removed, gone.removed, "undo: the removed note's text is kept for Redo");
	eq(readHistory('[{"label":"x","at":1,"notes":[],"created":[3,"A.md"],"removed":[{"path":1}]}]')[0].created, ["A.md"], "undo: bad entries in created and removed are dropped");
	const moved = [{ label: "m", at: 1, notes: [], created: ["Events/War.md"], removed: [{ path: "Events/Old.md", text: "t" }] }] as UndoStep[];
	renameInSteps(moved, "Events", "Wars");
	eq([moved[0].created, moved[0].removed?.[0].path], [["Wars/War.md"], "Events/Old.md".replace("Events", "Wars")], "undo: a renamed folder is followed by created and removed notes");
}
// New world wizard: presets, steps and what the answers write.
{
	const mk = (firstWorld: boolean): WorldEnv => ({
		setting: "medieval", firstWorld,
		isDate: (t) => /^\d+$/.test(t), hasWorld: (f) => f === "Taken",
		field: (f) => (f === "locatedIn" ? "located-in" : f),
		folderOf: (w, t) => [w, t === "person" ? "People" : ""].filter(Boolean).join("/"),
	});
	const e = mk(true);
	const a = startWorldAnswers(e);
	eq(worldSteps(e, a).map((s) => s.id).join(","), "name,folder,preset,setting,calendar,today,scale,look,starter,summary", "world wizard: steps in a fresh vault");
	eq(worldSteps(mk(false), a).map((s) => s.id).join(","), "name,folder,preset,setting,calendar,today,scale,look,starter,summary", "world wizard: a later world is asked the setting, size names, look and modules too");
	eq(WORLD_PRESETS.map((p) => p.label), ["Just people and places", "Family saga", "Full world"], "world wizard: presets");
	a.name = "Test World";
	const def = planWorld(a, e);
	eq([def.folder, def.worldNote, def.calendar.kind, def.starter.length, def.scale], ["Test World", "Test World/Test World world.md", "real", 6, "none"], "world wizard: defaults need only a name");
	afterAnswer("preset", Object.assign(a, { preset: "full-world" }), e);
	const full = planWorld(a, e);
	eq([full.scale, full.tabsOff.length, full.look, full.theme], ["setting", 0, true, "manuscript"], "world wizard: full world bundles");
	afterAnswer("preset", Object.assign(a, { preset: "people-places" }), e);
	const pp = planWorld(a, e);
	eq([pp.starter.length, pp.look, pp.prefs.mapLook], [0, false, undefined], "world wizard: people and places is bare");
	eq(pp.tabsOff.includes("chronicle-lineage") && pp.prefs.tabsOff!.includes("chronicle-lineage"), true, "world wizard: people and places hides tabs");
	afterAnswer("setting", Object.assign(a, { setting: "futuristic" }), e);
	eq([a.calendar, settingCalendar("futuristic"), settingCalendar("medieval")], ["preset:star-calendar", "star-calendar", undefined], "world wizard: a setting brings its calendar");
	const plain = planWorld({ ...a, setting: "plain", preset: "full-world" }, e);
	eq(plain.tabsOff.includes("chronicle-realms") && plain.prefs.tabsOff!.includes("chronicle-orgchart"), true, "world wizard: plain story keeps group tabs off");
	const other = planWorld({ ...a, setting: "modern", look: "setting", scale: "setting" }, mk(false));
	eq([other.firstWorld, other.setting, other.scale, other.look, other.theme], [false, "modern", "setting", true, undefined], "world wizard: a later world gets its own setting and leaves the vault's theme alone");
	eq([other.prefs.setting, other.prefs.tierNames?.["2"]?.one, other.prefs.mapLook], ["modern", "Country", "clean-political"], "world wizard: the world note gets the setting, size names and map look");
	eq(planWorld({ ...a, setting: "medieval", scale: "setting", look: "keep" }, mk(false)).prefs.tierNames, {}, "world wizard: built-in size names are written as none, so the vault's do not leak in");
	eq(worldProblem(worldSteps(e, a)[0], { name: " " }, e), "Give the world a name first.", "world wizard: a name is needed");
	eq(worldProblem(worldSteps(e, a)[1], { name: "Taken" }, e), "That folder already holds a world.", "world wizard: a taken folder is refused");
	eq(worldProblem(worldSteps(e, a).find((s) => s.id === "today")!, { today: "x", calendar: "real" }, e), "Couldn't read that date in this calendar.", "world wizard: a bad date is refused");
	eq(planWorld({ ...a, name: "A/B: c", folder: "" }, e).folder, "A/B- c", "world wizard: a slash nests folders, other bad characters become dashes");
	const st = starterNotes("modern", "real", "W", e);
	eq([st.map((n) => n.name).join("|"), st[2].fm.parents], ["Ada Whitmore|Ben Whitmore|Cara Whitmore|Whitmore Family|Brightwater|The Whitmores settle in Brightwater", ["[[Ben Whitmore]]", "[[Ada Whitmore]]"]], "world wizard: starter is neutral and in the setting's words");
	eq(st[0].folder, "W/People", "world wizard: starter goes in the world's folder");
}
// Per-world setting, size names, words, tabs and map look, falling back on the vault's.
{
	const vault = { setting: "medieval", tierNames: { "3": { one: "Province" } }, wordOverrides: undefined, modulesOff: ["arms", "chronicle-lineage"] };
	const plain = resolvePrefs(undefined, vault);
	eq([plain.setting, plain.tierNames, plain.wordOverrides, plain.modulesOff, plain.mapLook], ["medieval", vault.tierNames, undefined, vault.modulesOff, undefined], "world prefs: no world means the vault's values");
	eq(resolvePrefs(readPrefs({ type: "world", calendar: "gregorian", today: "1 Jan" }), vault).key, plain.key, "world prefs: a world note that says nothing reads exactly like the vault");
	eq(resolvePrefs(readPrefs({ setting: "modern" }), vault).tierNames, vault.tierNames, "world prefs: a field the world leaves out is the vault's");

	eq(parseTierNames("2 Country/Countries; 3 State"), { "2": { one: "Country", many: "Countries" }, "3": { one: "State" } }, "world prefs: size names read from text");
	eq(parseTierNames(formatTierNames({ "4": { one: "Parish", many: "Parishes" } })), { "4": { one: "Parish", many: "Parishes" } }, "world prefs: size names round-trip");
	eq([parseTierNames("none"), parseTierNames(""), parseTierNames(undefined), formatTierNames({})], [{}, undefined, undefined, "none"], "world prefs: none is its own answer, empty is not set");
	eq(parseWords("house=Clan; realms=Nations"), { house: "Clan", realms: "Nations" }, "world prefs: words read from text");
	eq([parseTabsOff("none"), parseTabsOff("chronicle-network, chronicle-today"), parseTabsOff(["a", "b"])], [[], ["chronicle-network", "chronicle-today"], ["a", "b"]], "world prefs: tabs off read from text or a list");
	const fm: Record<string, unknown> = { setting: "modern", words: "house=Clan", "map-look": "old-atlas" };
	writePrefs(fm, { setting: undefined, tierNames: {}, wordOverrides: undefined, tabsOff: ["chronicle-today"], mapLook: undefined });
	eq([fm.setting, fm["size-names"], fm.words, fm["tabs-off"], fm["map-look"]], [undefined, "none", undefined, "chronicle-today", undefined], "world prefs: what is left on the vault's is taken off the note");

	// Two worlds in one vault: the readers without a note follow the world in play.
	const fantasy = readPrefs({ setting: "medieval", "size-names": "none" });
	const modern = readPrefs({ setting: "modern", "size-names": "2 Country/Countries; 3 State", words: "house=Clan; realms=Nations", "tabs-off": "chronicle-network", "map-look": "clean-political" });
	const enter = (w: ReturnType<typeof readPrefs> | undefined) => {
		const e = resolvePrefs(w, vault);
		setTierNames(e.tierNames);
		setWordOverrides(e.wordOverrides);
		setWorldSettingNow(e.setting);
		return e;
	};
	const a = enter(fantasy);
	eq([tierName(3), tierName(2, true), realmsWord(), settingWords(a.setting).house], ["Duchy", "Kingdoms", undefined, "House"], "world prefs: a medieval world with its own built-in names");
	const b = enter(modern);
	eq([tierName(3), tierName(2, true), realmsWord(), settingWords(b.setting).house, settingWords(b.setting).liege], ["State", "Countries", "Nations", "Clan", "Superior"], "world prefs: a modern world in the same vault reads its own names and words");
	eq([b.modulesOff.slice().sort(), b.mapLook, a.mapLook], [["arms", "chronicle-network"], "clean-political", undefined], "world prefs: a world's tabs replace the vault's managed ones only; look is per world");
	const c = enter(undefined);
	eq([tierName(3), realmsWord(), settingWords(c.setting).house, c.modulesOff], ["Province", undefined, "House", vault.modulesOff], "world prefs: a note in no world falls back on the vault's values");
	enter(undefined);
	setTierNames(undefined);
	setWordOverrides(undefined);
	setWorldSettingNow(undefined);

	// One resolution per world, until the notes or the vault change.
	const cache = new PrefsCache();
	let made = 0;
	const make = () => (made++, resolvePrefs(modern, vault));
	const first = cache.get(1, "w:Modern", make);
	eq([cache.get(1, "w:Modern", make) === first, made], [true, 1], "world prefs: cached per world");
	cache.get(2, "w:Modern", make);
	cache.clear();
	cache.get(2, "w:Modern", make);
	eq(made, 3, "world prefs: a new index version or a cleared cache resolves again");
}
// ---- Relation lines: anchors on land, bent lines, shortened and kept on the map ----
{
	// A C shape: its bounding box centre (5, 5) is in the sea inside the C.
	const cShape: [number, number][] = [[0, 0], [10, 0], [10, 3], [3, 3], [3, 7], [10, 7], [10, 10], [0, 10]];
	eq(inRing([5, 5], [[0, 0], [10, 0], [10, 10], [0, 10]]) && !inRing([6.5, 5], cShape), true, "relation anchor: the C's box centre side is open sea");
	const anchor = anchorIn([cShape]);
	eq(anchor !== undefined && inRing(anchor, cShape), true, "relation anchor: inside a concave shape");
	const ell: [number, number][] = [[0, 0], [10, 0], [10, 2], [2, 2], [2, 10], [0, 10]];
	const spiky: [number, number][] = [[0, 0], [20, 0], [20, 1], [1, 1], [1, 20], [0, 20]];
	eq([ell, spiky, cShape].every((r) => { const p = insidePoint(r); return inRing(p, r); }), true, "relation anchor: the fallback point is inside too");
	const small: [number, number][] = [[50, 50], [51, 50], [51, 51], [50, 51]];
	const big = anchorIn([small, ell]);
	eq(big !== undefined && inRing(big, ell), true, "relation anchor: the largest piece is used");
	eq(pickAnchor([5, 5], [cShape]) !== undefined && inRing(pickAnchor([5, 5], [cShape])!, cShape), true, "relation anchor: a seat in the sea is passed over");
	eq(pickAnchor([1, 1], [cShape]), [1, 1], "relation anchor: a seat on land is kept");
	eq(anchorIn([]), undefined, "relation anchor: no land, no anchor");

	const bent = curveBetween([0, 0], [10, 0], 0.2, 4);
	eq([bent.length, bent[0], bent[4], Math.abs(bent[2][1] - 1) < 1e-9], [5, [0, 0], [10, 0], true], "relation curve: runs a to b and bends to one side by the bend times its length");
	const parts = spreadBends([{ a: [0, 0], b: [10, 0] }, { a: [0, 0], b: [10, 0.5] }, { a: [0, 50], b: [10, 50] }]);
	eq([parts[0] !== parts[1], parts[2]], [true, parts[0]], "relation curve: lines on top of each other part; a distant one bends as the first");
	const mid = curveBetween([0, 0], [20, 0], 0.1);
	const trimmed = shortenToEdges(mid, [[[-1, -5], [5, -5], [5, 5], [-1, 5]]], [[[15, -5], [21, -5], [21, 5], [15, 5]]]);
	eq([trimmed[0][0] > 4.9 && trimmed[0][0] < 5.2, trimmed[trimmed.length - 1][0] < 15.1 && trimmed[trimmed.length - 1][0] > 14.8], [true, true], "relation line: shortened to the realms' edges");
	const touching = shortenToEdges(curveBetween([0, 0], [2, 0], 0), [[[-1, -1], [1, -1], [1, 1], [-1, 1]]], [[[1, -1], [3, -1], [3, 1], [1, 1]]]);
	eq(touching.length >= 2, true, "relation line: two touching realms still get a line");
	const cut = stopAtBox([[1, 1], [5, 5], [20, 5]], { x0: 0, y0: 0, x1: 10, y1: 10 });
	eq([cut.length, cut[2]], [3, [10, 5]], "relation line: stops at the map edge");
	// Roughening: the same arc roughens the same way either way round, and again on a second call.
	const arcPts: [number, number][] = [[0, 0], [100, 20], [210, 0]];
	const f1 = roughenLine(arcPts, ROUGHNESS.medium, 10, false);
	const f2 = roughenLine([...arcPts].reverse(), ROUGHNESS.medium, 10, false).reverse();
	eq([f1.length === f2.length, f1.every((p, i) => Math.abs(p[0] - f2[i][0]) < 1e-6 && Math.abs(p[1] - f2[i][1]) < 1e-6), JSON.stringify(f1) === JSON.stringify(roughenLine(arcPts, ROUGHNESS.medium, 10, false))], [true, true, true], "roughen: an arc wobbles the same either way round and every time");
}
// ---- Connections by kind, the realm outline, and the inspector's card order (5.2) ----
{
	const types: Record<string, string | undefined> = { "Ann.md": "person", "England.md": "culture", "Kent.md": "place", "Battle.md": "event", "Sword.md": "object" };
	const typeOf = (k: string) => types[k];
	const items = ["England.md", "Ann.md", "Kent.md", "Missing.md", "Battle.md", "Sword.md"].map((key) => ({ key }));
	const grouped = groupConnections(items, typeOf);
	eq(grouped.map((g) => g.kind), ["people", "groups", "places", "events", "other"], "connections: people, groups, places, events, then anything else, in that order");
	eq(grouped.map((g) => g.items.map((i) => i.key)), [["Ann.md"], ["England.md"], ["Kent.md"], ["Battle.md"], ["Missing.md", "Sword.md"]], "connections: a nation or group is never under People; a note not made yet goes with the others");
	eq(groupConnections([{ key: "Kent.md" }], typeOf).map((g) => g.kind), ["places"], "connections: empty groups are left out");
	eq([connectionHeading("groups", "Nations"), connectionHeading("groups", "Realms"), connectionHeading("people", "Nations")], ["Groups and nations", "Groups and realms", "People"], "connections: the groups heading takes the setting pack's word");
	eq(connectionKind("culture"), "groups", "connections: a culture-typed note is a group");

	// A small tree: two independent kingdoms, one with a duchy (answers to it) and a forest (lies inside it); a continent nobody rules.
	const node = (key: string, children: string[], extra: Record<string, unknown> = {}) => [key, { key, children, depth: 0, rank: 2, nature: "realm", ...extra }] as const;
	const tree = {
		nodes: new Map([
			node("A", ["Forest", "Duchy"], { holder: { key: "x", name: "Ann", resolved: true } }),
			node("Duchy", ["Town"], { under: "A", rank: 3 }),
			node("Town", [], { under: "Duchy", rank: 6 }),
			node("Forest", [], { under: "A", nature: "region", rank: 5 }),
			node("B", [], { holder: { key: "y", name: "Bob", resolved: true } }),
			node("Empty", []),
			node("Continent", ["Island"], { nature: "region", rank: 1 }),
			node("Island", [], { under: "Continent", nature: "region", rank: 4 }),
		]),
		roots: ["A", "B", "Empty", "Continent"],
	} as never as RealmTree;
	eq(splitChildren(tree, "A"), { answers: ["Duchy"], lies: ["Forest"] }, "outline: what answers to a title comes before the lands lying inside it");
	const secs = outline(tree);
	eq(secs.map((s) => s.id), ["independent", "lands"], "outline: independent groups first, then lands nobody rules");
	eq(secs[0].rows.map((r) => `${r.depth}${r.key}`), ["0A", "1Duchy", "2Town", "1Forest", "0B"], "outline: a title, what answers to it, then its lands; a top title with nothing under it and no holder is left out");
	eq([secs[0].rows[0].answers, secs[0].rows[0].lies, secs[0].rows[0].below, secs[0].rows[0].kids], [1, 1, 3, 2], "outline: counts per node (answers, lies, all below, shown)");
	eq(outline(tree, { closed: new Set(["A"]) })[0].rows.map((r) => r.key), ["A", "B"], "outline: a folded node hides everything below it");
	eq(outline(tree, { closed: new Set(["A"]) })[0].rows[0].open, false, "outline: a folded row says it is closed");
	const found = outline(tree, { matches: (k) => k === "Town", closed: new Set(["A"]) });
	eq([found.length, found[0].rows.map((r) => `${r.key}${r.context ? "?" : "!"}`)], [1, ["A?", "Duchy?", "Town!"]], "outline: a filter shows the match with the rows above it, all open");
	eq(outline(tree, { inScope: (k) => k !== "Forest" })[0].rows.map((r) => r.key), ["A", "Duchy", "Town", "B"], "outline: a folder scope leaves out what lies outside it");
	const unmarked = outline(tree, { isLand: (k) => k === "B" || k === "Town" });
	eq(unmarked.map((s) => s.rows.filter((r) => !r.depth).map((r) => r.key)), [["A"], ["B", "Continent"]], "outline: a place that nothing marks as a title goes with the lands, a held or tiered one stays");
	const duchy = unmarked[0].rows.find((r) => r.key === "Duchy")!;
	eq([duchy.answers, duchy.lies], [0, 1], "outline: an unmarked place lies in its parent, it doesn't answer to it");
	const rows = [{ key: "A", depth: 0, kids: 2, open: false }, { key: "Duchy", depth: 1, kids: 0, open: false }, { key: "B", depth: 0, kids: 0, open: false }];
	eq([treeMove(rows, "A", "ArrowDown"), treeMove(rows, "B", "ArrowDown"), treeMove(rows, "B", "Home"), treeMove(rows, "A", "End")], [{ focus: "Duchy" }, {}, { focus: "A" }, { focus: "B" }], "outline keys: down, the end of the list, home and end");
	eq([treeMove(rows, "A", "ArrowRight"), treeMove([{ ...rows[0], open: true }, ...rows.slice(1)], "A", "ArrowRight"), treeMove([{ ...rows[0], open: true }, ...rows.slice(1)], "A", "ArrowLeft"), treeMove(rows, "Duchy", "ArrowLeft"), treeMove(rows, "B", "Enter")], [{ toggle: { key: "A", open: true } }, { focus: "Duchy" }, { toggle: { key: "A", open: false } }, { focus: "A" }, { select: "B" }], "outline keys: right opens then steps in, left folds then goes to the parent, Enter picks");

	eq(["Held by", "Diplomacy at 1066 (3)", "Story (2)", "What changed", "Led by (via England)", "Holders over time", "Parents", "Relationships (4)", "Events (6)", "Members", "Anything else"].map((h) => cardPhase(h)), ["at", "at", "story", "story", "led", "led", "relations", "connections", "connections", "relations", "relations"], "card order: each card's heading names its phase");
	eq(cardPhase("Details", "notes"), "notes", "card order: a card can name its own phase (so a translated heading still sorts)");
	const built = ["Relationships (2)", "Parents", "Story", "Held by", "Details", "Led by", "Children"];
	eq(orderCards(built, (h) => (h === "Details" ? "notes" : cardPhase(h))), ["Held by", "Story", "Led by", "Parents", "Children", "Relationships (2)", "Details"], "card order: the same sequence for every note, built order kept inside a phase");
}

{
	const vars = (n: string) => ({ "--color-red": "#e93147", "--x": "var(--color-red)" } as Record<string, string>)[n];
	eq([parseColour("#fff"), parseColour("#0072B2"), parseColour("rgb(255, 0, 128)"), parseColour("rgb(10 20 30 / 50%)"), parseColour("hsl(120, 100%, 25%)")], [[255, 255, 255], [0, 114, 178], [255, 0, 128], [10, 20, 30], [0, 128, 0]], "colour: hex, rgb() and hsl() read");
	eq([parseColour("var(--color-red)", vars), parseColour("var(--x)", vars), parseColour("var(--none, #000)", vars), parseColour("var(--none)", vars), parseColour("color-mix(in srgb, red, blue)")], [[233, 49, 71], [233, 49, 71], [0, 0, 0], undefined, undefined], "colour: theme tokens resolve (also through another token), a fallback is used, the unreadable is undefined");
	eq([contrast([0, 0, 0], [255, 255, 255]).toFixed(1), contrast([255, 255, 255], [255, 255, 255]).toFixed(1)], ["21.0", "1.0"], "colour: contrast ratio runs 1 to 21");
	eq([readableOn([255, 255, 0]), readableOn([0, 0, 80]), readableOn([128, 128, 128])], ["#000000", "#ffffff", "#000000"], "colour: the icon is black on light fills and white on dark ones");
	eq([iconContrast("#777777", "#808080")?.ok, iconContrast("#ffffff", "#0072b2")?.ok, iconContrast("nonsense", "#fff")], [false, true, undefined], "colour: low contrast is flagged, unreadable colours are not judged");
	eq([forTheme([10, 10, 40], true) !== "#0a0a28", forTheme([10, 10, 40], false), forTheme([250, 250, 200], false) !== "#fafac8", forTheme([250, 250, 200], true)], [true, "#0a0a28", true, "#fafac8"], "colour: lightness is nudged only where the theme would hide it");
	const note = { color: "#111111", style: "stripe" as const, color2: "#222222" };
	eq(resolvePlaceColours({ note, kind: { color: "#333333", iconColor: "#444444" }, setting: { color: "#555555", iconColor: "#666666" } }), { from: { color: "note", color2: "note", iconColor: "kind" }, color: "#111111", color2: "#222222", iconColor: "#444444", style: "stripe" }, "colour: note, then kind, then setting, part by part");
	eq(resolvePlaceColours({ kind: { color: "#333333" }, setting: { color: "#555555", color2: "#777777" } }).color2, "#777777", "colour: a part only the setting gives still comes through");
	eq(resolvePlaceColours({}), { from: {}, style: "none" }, "colour: nothing set means nothing (so views keep their old colours)");
	eq([resolvePlaceColours({ note: { color2: "#222222" } }).style, resolvePlaceColours({ note: { style: "glow" } }).style], ["ring", "none"], "colour: a second colour alone is a ring; a style without one is none");
	eq([readColourStyle(" Gradient "), readColourStyle("wavy"), PALETTES.every((p) => p.colours.length >= 7)], ["gradient", undefined, true], "colour: styles read back, palettes are full");
}

// ---- Map painter: which lands a stroke touches and what it may change ----------------------------
{
	const sq = (key: string, x: number, y: number, s = 10) => ({ key, ring: [[x, y], [x + s, y], [x + s, y + s], [x, y + s]] as [number, number][] });
	const areas = [sq("Kent", 0, 0), sq("Sussex", 10, 0), sq("Essex", 20, 0), sq("Wessex", 0, 0, 30), sq("Mann", 60, 60, 2)];
	const leaves = areas.filter((a) => a.key !== "Wessex");
	eq(landsUnderBrush(leaves, [10, 5], 3).sort(), ["Kent", "Sussex"], "paint: a brush on a border takes both lands");
	eq(landsUnderBrush(leaves, [61, 61], 8), ["Mann"], "paint: a land wholly under the brush is taken");
	eq(landsInLasso(leaves, [[1, -1], [19, -1], [19, 12], [1, 12]]).sort(), ["Kent", "Sussex"], "paint: a lasso takes the lands whose middle it goes round");
	const holder: Record<string, string | undefined> = { Kent: "Wessex", Sussex: "Wessex", Essex: "Mercia", Mann: "Wessex" };
	eq(bucketLands(leaves, "Kent", (k) => holder[k]).sort(), ["Kent", "Sussex"], "paint: the bucket floods joined lands with one holder, not distant ones");
	const under: Record<string, string | undefined> = { Mercia: "England", England: undefined, Kent: "Mercia", Essex: undefined };
	const holderOf = (k: string) => under[k];
	const hasHistory = (k: string) => k === "Essex";
	eq(planPaint({ lands: ["Kent", "Essex", "England", "Mercia"], to: "Mercia", day: 100, holderOf, hasHistory }), { lands: ["Essex"], circular: ["England"], dated: [] }, "paint: no circle, no repeat, the holder itself left alone");
	eq(planPaint({ lands: ["Essex", "Kent"], to: "England", holderOf, hasHistory }), { lands: ["Kent"], circular: [], dated: ["Essex"] }, "paint: with no date a land with a dated history is refused, never silently unchanged");
	eq(planPaint({ lands: ["Kent", "Essex"], day: 1, holderOf, hasHistory }), { lands: ["Kent"], circular: [], dated: [] }, "paint: no one takes only lands that have a holder");
}

{
	const held = mergeOccupied(["[[Kent]] by [[Mercia]] (1000 –)", "[[Essex]] by [[Mercia]]"], ["Kent", "Sussex"], "Wessex", "1010");
	eq(held, ["[[Kent]] by [[Mercia]] (1000 – 1010)", "[[Essex]] by [[Mercia]] (throughout)", "[[Kent]] by [[Wessex]] (1010 –)", "[[Sussex]] by [[Wessex]] (1010 –)"], "occupation: a new holder ends the one before and keeps the others");
	eq(endOccupied(held, ["Sussex", "Essex"], "1010"), ["[[Kent]] by [[Mercia]] (1000 – 1010)", { land: "[[Essex]]", by: "[[Mercia]]", to: "1010" }, "[[Kent]] by [[Wessex]] (1010 –)"], "occupation: a row begun that day goes; one with no start keeps its end date");
	eq(endOccupied(["[[Kent]] by [[Wessex]] (1010 –)"], ["Kent"], "1012"), ["[[Kent]] by [[Wessex]] (1010 – 1012)"], "occupation: ending writes the end date");
	eq(endOccupied(["[[Kent]] by [[Wessex]] (1010 –)"], ["Kent"], "1010"), undefined, "occupation: nothing left removes the property");
}
{
	// Rulers over time (the lane under the map). Dates here are bare years, read as that year's span.
	const read = (s: string) => { const y = Number(s); return Number.isFinite(y) && s.trim() ? ({ start: y * 1000, end: y * 1000 + 999, precision: "year", approx: false, calendar: "", raw: s } as const) : null; };
	const short = readReigns({ "1509": "[[Henry VIII]]", "1485": "[[Henry VII]]", "1547": "[[Edward VI]]" }, read);
	eq(short, [{ holder: "Henry VII", from: "1485", to: "1509" }, { holder: "Henry VIII", from: "1509", to: "1547" }, { holder: "Edward VI", from: "1547", to: "" }], "reigns: the short form is read oldest first, each until the next");
	eq(writeReigns(short), { "1485": "[[Henry VII]]", "1509": "[[Henry VIII]]", "1547": "[[Edward VI]]" }, "reigns: unchanged, it is written short again");
	eq(moveEnd(short, 1, "from", "1510").slice(0, 2).map((r) => `${r.from}-${r.to}`), ["1485-1510", "1510-1547"], "reigns: moving a handover moves both sides");
	const apart = moveEnd(short, 1, "from", "1515", true);
	eq([apart[0].to, apart[1].from], ["1509", "1515"], "reigns: moved alone, the other end stays");
	eq(writeReigns(apart), ["[[Henry VII]] (1485 – 1509)", "[[Henry VIII]] (1515 – 1547)", "[[Edward VI]] (1547 –)"], "reigns: a gap is written as full lines, so it is not lost");
	eq(reignProblems(apart, read), [{ kind: "gap", from: "1509", to: "1515", after: "Henry VII", before: "Henry VIII" }], "reigns: a gap is found");
	eq(reignProblems(moveEnd(short, 0, "to", "1520", true), read).map((p) => p.kind), ["overlap"], "reigns: an overlap is found");
	eq([reignProblems(short, read), reignProblems([{ holder: "A", from: "1000", to: "1010" }, { holder: "B", from: "1011", to: "" }], read)], [[], []], "reigns: a handover in one year, or the next, is no problem");
	eq(addReign(short, "Jane Grey", "1553", read).slice(-2), [{ holder: "Edward VI", from: "1547", to: "1553" }, { holder: "Jane Grey", from: "1553", to: "" }], "reigns: a new holder ends the one before");
	eq(addReign(short, "Richard III", "1483", read)[0], { holder: "Richard III", from: "1483", to: "1485" }, "reigns: one added before the first runs until it");
	eq(readReigns({ who: "[[Mary I]]", from: "1553", to: "1558" }, read), [{ holder: "Mary I", from: "1553", to: "1558" }], "reigns: one row written with other words keeps its end");
	eq([writeReigns(removeReign(removeReign(removeReign(short, 0), 0), 0)), removeReign(short, 1).length], [undefined, 2], "reigns: removing the last one removes the property");
}
// Obsidian writes its own prefix into `name`: a name that is only a getter stops the plugin loading.
{
	const command = { id: "open-x", get name() { return "Open x"; } };
	plainName(command);
	command.name = `UniverseView: ${command.name}`;
	eq(command.name, "UniverseView: Open x", "commands: a name built by a getter can still be written over");
}
// The clock is the pen: the date as it was typed, the change before and after, and the event a stroke goes into.
{
	const c = new StoryClock();
	const heard: (number | undefined)[] = [];
	c.on((d) => heard.push(d));
	c.set(100, undefined, "c. 1550");
	eq([c.textAt(100), c.textAt(101)], ["c. 1550", undefined], "clock: keeps the typed text for its day only");
	c.set(100);
	eq([c.textAt(100), heard.length], ["c. 1550", 1], "clock: a slider repeating the day keeps the text");
	c.set(101);
	eq(c.textAt(101), undefined, "clock: moving drops the text");
	eq([nextChange([10, 20, 30], 20, 1), nextChange([10, 20, 30], 20, -1), nextChange([10, 20, 30], 25, -1)], [30, 10, 20], "ticks: the change after and before");
	eq([nextChange([10, 20], 20, 1), nextChange([10, 20], 10, -1), nextChange([10, 20], undefined, 1), nextChange([10, 20], undefined, -1), nextChange([], 5, 1)], [undefined, undefined, 10, 20, undefined], "ticks: at the ends and with no date");
	const ev = (path: string, day: number, moves = true) => ({ path, start: { start: day }, transfers: moves ? [{}] : [] });
	eq(changeEventFor([ev("a", 5), ev("b", 5)], "b", 5), "b", "pen: the remembered event while the day stands");
	eq(changeEventFor([ev("a", 5), ev("battle", 5, false), ev("c", 6)], "c", 5), "a", "pen: else the one change of borders on that day");
	eq([changeEventFor([ev("a", 5), ev("b", 5)], undefined, 5), changeEventFor([ev("battle", 5, false)], undefined, 5)], [undefined, undefined], "pen: two or none means a new one");
}
// Outlines over time: an edit at a date forks an outline that began earlier; handovers never draw twice.
{
	const pen = { day: 100, text: "1803" };
	eq([penStep({ fromDay: 50 }, pen, false), penStep({ fromDay: 100 }, pen, false), penStep({ fromText: " 1803" }, pen, false), penStep({ fromDay: 50 }, undefined, false)], ["fork", "edit", "edit", "edit"], "outlines: fork an older outline, edit one that starts that day or with no date");
	eq([penStep({}, pen, true), penStep({ fromDay: 100 }, pen, true), penStep({}, undefined, true)], ["end", "delete", "delete"], "outlines: a delete at a date ends it, unless it starts that day");
	const rows = [{ map: "m", points: "a" }, { map: "m", points: "b", from: "1783", to: "1900" }];
	eq(applyPen(rows, 1, "fork", "1803"), { list: [{ map: "m", points: "a" }, { map: "m", points: "b", from: "1783", to: "1803" }, { map: "m", points: "b", from: "1803", to: "1900" }], at: 2 }, "outlines: a fork ends the old at the date and the copy keeps its end");
	eq(applyPen(rows, 0, "end", "1803"), { list: [{ map: "m", points: "a", to: "1803" }, rows[1]], at: -1 }, "outlines: end writes to:");
	eq(applyPen(rows, 0, "delete", "x").list.length, 1, "outlines: delete removes the row");
	eq(applyPen(rows, 5, "edit", "x").at, -1, "outlines: a missing row edits nothing");
	const y = (a: number) => ({ start: a, end: a + 364 });
	const areas = [{ map: "m", from: y(0), fromText: "1783", to: y(7300), toText: "1803" }, { map: "m", from: y(7300), fromText: "1803" }, { map: "n", to: y(7300), toText: "1803" }];
	settleHandovers(areas);
	eq([areas[0].to, areaAt(areas[0], 7300), areaAt(areas[1], 7300), areas[2].to], [{ start: 7299, end: 7299 }, false, true, y(7300)], "outlines: a handover year shows only the new outline; other maps untouched");
	eq([areaAt({}, 5), areaAt({ from: { start: 6 } }, 5), areaAt({ to: { end: 4 } }, 5), areaAt({ to: { end: 4 } }, undefined)], [true, false, false, true], "outlines: an area at a day");
}
// A line of rulers typed at once, the heir offered next, and gaps closed in one click.
{
	const read = (s: string) => {
		const m = /^(c\. )?(\d{3,4})$/.exec(s.trim());
		return m ? ({ start: Number(m[2]) * 1000, end: Number(m[2]) * 1000 + 999, precision: "year", approx: !!m[1], calendar: "", raw: s } as const) : null;
	};
	const typed = "1485 Henry VII\n- Henry VIII 1509\n1547: [[Edward VI]]\nJane Grey (1553)\nc. 1553 Mary I\n\nElizabeth I\n";
	const list = parseReignList(typed, read);
	eq(list.rows, [{ holder: "Henry VII", from: "1485" }, { holder: "Henry VIII", from: "1509" }, { holder: "Edward VI", from: "1547" }, { holder: "Jane Grey", from: "1553" }, { holder: "Mary I", from: "c. 1553" }], "rulers: every line form, links unwrapped, fuzzy dates kept");
	eq(list.unread, ["Elizabeth I"], "rulers: a line with no date is handed back");
	const rows = addReigns([], list.rows.slice(0, 3), read);
	eq(rows, [{ holder: "Henry VII", from: "1485", to: "1509" }, { holder: "Henry VIII", from: "1509", to: "1547" }, { holder: "Edward VI", from: "1547", to: "" }], "rulers: each ends the one before");
	eq(writeReigns(rows), { "1485": "[[Henry VII]]", "1509": "[[Henry VIII]]", "1547": "[[Edward VI]]" }, "rulers: written back in the short form");
	const gap = [{ holder: "A", from: "1000", to: "1010" }, { holder: "B", from: "1020", to: "" }];
	eq(fixReign(gap, reignProblems(gap, read)[0]), [{ holder: "A", from: "1000", to: "1020" }, gap[1]], "rulers: a gap is closed by stretching the one before");
	const over = [{ holder: "A", from: "1000", to: "1030" }, { holder: "B", from: "1020", to: "" }];
	eq(fixReign(over, reignProblems(over, read)[0]), [{ holder: "A", from: "1000", to: "1020" }, over[1]], "rulers: an overlap hands over when the next begins");
	const sg = { children: (k: string) => (k === "K" ? ["S", "D"] : []), parents: (k: string) => (k === "S" || k === "D" ? ["K"] : []), born: (k: string) => ({ K: 1, S: 30, D: 20 } as Record<string, number>)[k], died: (k: string) => (k === "K" ? 50 : undefined), gender: () => undefined };
	eq([nextHeir(sg, "K", 50), nextHeir(sg, "Z", 50)], ["D", undefined], "rulers: the heir at the holder's death, none without family");
}
// Wars on the strip and making peace: kept lands change hands, every occupation ends.
{
	eq(warTicks([{ start: { start: 30 } }, {}, { start: { start: 10 } }], [{ firstDay: 10, lastDay: 19 }, { firstDay: 25 }]), [10, 20, 25, 30], "peace: ticks for battles and occupations, once each");
	const running = [
		{ land: "California", by: "United States", event: "War", holder: "Mexico" },
		{ land: "Sonora", by: "United States", event: "Battle", holder: "Mexico" },
		{ land: "Texas", by: "Mexico", event: "War", holder: "United States" },
		{ land: "California", by: "United States", event: "Battle", holder: "Mexico" },
	];
	eq(running.map((o) => peaceDefault(o, ["united states"])), ["keep", "keep", "give", "keep"], "peace: the winner keeps by default");
	const plan = peacePlan(running, (o) => (o.land === "Sonora" ? "give" : peaceDefault(o, ["United States"])));
	eq(plan.rows, [{ land: "California", from: "Mexico", to: "United States" }], "peace: only kept lands change hands, once each");
	eq([...plan.ends], [["War", ["California", "Texas"]], ["Battle", ["Sonora", "California"]]], "peace: every running occupation ends, on its own note");
	eq(peacePlan([{ land: "A", by: "B", event: "E", holder: "B" }], () => "keep").rows, [], "peace: nothing moves to whoever already holds it");
}
// The land's lanes: what it belonged to, its outlines' ends, its occupations' ends.
{
	eq(belongsBars("Mexico", [{ day: 50, to: "United States", event: "T" }, { day: 20, to: "Texas", event: "R" }]), [
		{ label: "Mexico", to: 19 },
		{ label: "Texas", from: 20, to: 49, source: "R" },
		{ label: "United States", from: 50, to: undefined, source: "T" },
	], "lanes: each holder until the next change");
	eq(belongsBars(undefined, [{ day: 5, event: "E" }, { day: 5, to: "B", event: "F" }]), [{ label: "B", from: 5, to: undefined, source: "F" }], "lanes: no holder first, two changes in a day keep the last");
	eq(belongsBars(undefined, [], "No one"), [{ label: "No one", to: undefined }], "lanes: never held");
	const outlines = [{ n: 0, from: "1783", to: "1803" }, { n: 1, from: "1803", to: "" }];
	eq([moveEnd(outlines, 0, "to", "1804"), moveEnd(outlines, 0, "to", "1804", true)], [[{ n: 0, from: "1783", to: "1804" }, { n: 1, from: "1804", to: "" }], [{ n: 0, from: "1783", to: "1804" }, outlines[1]]], "lanes: a shared outline end moves both, Alt moves one");
	eq(setOccupiedEnd([{ land: "[[California]]", by: "[[United States]]", from: "1846", to: "" }], "California", "to", "1848"), ["[[California]] by [[United States]] (1846 – 1848)"], "lanes: an occupation's end moves on its own row");
	eq(setOccupiedEnd([], "Texas", "to", "1848"), undefined, "lanes: no row, nothing written");
}
// A second occupation of a land keeps the record of the first.
{
	const first = mergeOccupied(undefined, ["Calais"], "France", "1500");
	eq(ROW_FORMATS.occupied.read(mergeOccupied(first, ["Calais"], "Spain", "1510")).map((r) => `${r.by} ${r.from}-${r.to}`), ["France 1500-1510", "Spain 1510-"], "occupation: the one before ends where the new one begins");
	eq(ROW_FORMATS.occupied.read(mergeOccupied(first, ["Calais"], "Spain", "1500")).map((r) => r.by), ["Spain"], "occupation: the same day replaces");
	eq(ROW_FORMATS.occupied.read(mergeOccupied([{ land: "Calais", by: "France", from: "1500", to: "1505" }], ["Calais"], "Spain", "1510")).map((r) => `${r.by} ${r.to}`), ["France 1505", "Spain "], "occupation: a finished one is left alone");
}

// Area tools: smoothing leaves borders shared with a neighbour; moving shifts every corner.
{
	const square: [number, number][] = [[0, 0], [8, 0], [8, 8], [0, 8]];
	const round = smoothRing(square, [[8, 0], [8, 8]]);
	eq([round.length, round.some((p) => p[0] === 8 && p[1] === 0), round.some((p) => p[0] === 0 && p[1] === 0)], [6, true, false], "smooth: free corners are cut, shared ones stay");
	eq(moveRing(square, 2, -1)[1], [10, -1], "move: every corner by the same step");
}

// Every tool of the old Create menu and land window is in the rail's mode panels, their one home.
{
	const read = (p: string) => readFileSync(p, "utf8");
	const panels = [...[read("src/render/map/tools/modes.ts"), read("src/render/map/tools/provinces.ts"), read("src/index/mapkeys.ts")].join("\n").matchAll(/label: "([^"]+)"/g)].map((m) => m[1]);
	const HOME: Record<string, string> = {
		"Place a pin": "Place a pin", "New place": "New place", "Move pins": "Move pins", Paint: "Brush", "Change hands": "Change hands", "Draw an area": "Lasso", Fill: "Fill",
		"From colours": "Lands from colours", "From seats": "Lands from seats", "Land cover": "Land cover", Names: "Names", Markers: "Markers", "Cover from colours": "Cover from colours",
		"Find all like this": "Find all like this", Route: "Route", "Map notes": "Notes", "Find coasts": "Coasts", "Trace roads": "Roads and rivers", "Erase in a box": "Erase in a box", "Check borders": "Check borders",
		Reshape: "Reshape", Simplify: "Simplify", Expand: "Expand", Brush: "Brush", Occupied: "Occupied", Grow: "Grow", "New area": "New area", Dates: "Dates", "New borders": "New borders", End: "End",
		Split: "Split", "New land": "New land", Import: "Lands from colours", Check: "Check borders", Erase: "Erase", Delete: "Delete",
	};
	eq(panels.length > 30, true, "tool homes: the mode panels were read");
	eq(Object.values(HOME).filter((label) => !panels.includes(label)), [], "tool homes: every tool the old toolbars had is in the mode panels");
}
// The tool's area follows a dated edit.
{
	const areas = [{ n: 0, shown: false }, { n: 1, shown: true }, { n: 2, shown: true }];
	eq([liveArea(areas, 1), liveArea(areas, 0), liveArea([{ n: 0, shown: false }], 0)], [1, 2, undefined], "outlines: the picked area stays while shown, else the last shown, else none");
}
// Cutting an outline into several.
{
	const square: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10]];
	const two = cutPieces([square], [[7, -1], [7, 11]])!;
	const three = cutPieces(two, [[-1, 5], [8, 5]]);
	eq([two.length, three?.length, cutPieces([square], [[20, 0], [20, 10]])], [2, 3, undefined], "cut: each line splits what it crosses; a miss changes nothing");
}
// The map's own shortcut keys.
{
	eq([keyFor(undefined, "paint"), keyFor({ paint: "q" }, "paint")], ["p", "q"], "map keys: a chosen key replaces the usual one");
	eq([!!keyProblem(undefined, "paint", "v"), !!keyProblem(undefined, "paint", "b"), keyProblem(undefined, "paint", "q"), keyProblem({ select: "q" }, "paint", "v")], [true, true, undefined, undefined], "map keys: no key twice, none of Paint's; a freed key can be used");
	{ const tools = Object.values(SHAPE_TOOLS) as { label: string; key?: string }[]; const keys = tools.flatMap((t) => (t.key ? [t.key] : [])); eq([new Set(tools.map((t) => t.label)).size === tools.length, new Set(keys).size === keys.length, keys.filter((k) => k !== "r" && MAP_KEYS.some((m) => m.key === k)), keyProblem(undefined, "draw", "s"), toolTip(SHAPE_TOOLS.reshape).startsWith("Reshape (R): ")], [true, true, [], "Shape already uses S.", true], "map tools: one name and one key each; Shape keys never take a mode letter, and a mode can't be moved onto one"); }
	{ const own = { "shape:simplify": "q" }; eq([shapeKey(own, "simplify"), shapeKey(undefined, "simplify"), shapeKeyProblem(own, "grow", "q"), shapeKeyProblem(own, "grow", "d"), shapeKeyProblem(own, "grow", "z"), keyProblem(own, "draw", "s"), keyProblem(own, "draw", "q"), toolTip(SHAPE_TOOLS.simplify, "q").startsWith("Simplify (Q)")], ["q", "s", "Simplify already uses Q.", "Draw already uses D.", undefined, undefined, "Shape already uses Q.", true], "map tools: Shape keys can be changed; a key can't be a mode's or another tool's, and the tip shows the new one"); }
}
// Era themes, website family trees, time-lapse captions.
{
	const eras = [{ day: 200, theme: "b" }, { day: 100, theme: "a" }, { theme: "x" }];
	eq([undefined, 50, 100, 199, 900].map((d) => periodAt<{ day?: number; theme: string }>(d, eras)?.theme), [undefined, undefined, "a", "a", "b"], "era themes: the latest period begun; none before the first or with no date");
	const p = (key: string, parents: string[], children: string[], partners: string[] = []) => ({ key, parents, children, partners });
	const trees = familyTrees([p("anne", [], ["liz"], ["henry8"]), p("henry7", [], ["henry8"]), p("henry8", ["henry7"], ["liz"], ["anne"]), p("liz", ["henry8", "anne"], [])]);
	eq(trees.map((t) => [t.key, t.children.map((c) => c.key)]), [["henry7", ["henry8"]]], "website trees: one line, and a partner who married in is not a second head");
	eq([frameNote([{ name: "A", day: 5, importance: 1 }, { name: "B", day: 6, importance: 5 }, { name: "C", day: 7, importance: 3 }, { name: "D", day: 20, importance: 5 }], 0, 10), frameNote([], 0, 10)], ["B, C and 1 more", ""], "time-lapse: the two weightiest events since the frame before");
}
// A parent too old at a birth.
{
	const day = (y: number) => ({ start: y * 365.25, end: y * 365.25, precision: "day", approx: false });
	const who = (key: string, born: number, extra: Record<string, unknown> = {}) => ({ key, name: key, path: key, type: "person", start: day(born), parents: [], adoptiveParents: [], participants: [], partners: [], places: [], cultures: [], parentCultures: [], leads: [], territories: [], tags: [], props: {}, issues: [], relations: [], causes: [], effects: [], titles: [], leaders: [], seen: [], residences: [], journeys: [], occupations: [], ...extra });
	const all = [who("Mum", 1400, { gender: "female" }), who("Dad", 1400, { gender: "male" }), who("Child", 1460, { parents: [{ key: "Mum", name: "Mum", resolved: true }, { key: "Dad", name: "Dad", resolved: true }] })];
	const idx = { entities: new Map(all.map((e) => [e.key, e])), all: (type?: string) => all.filter((e) => !type || e.type === type), get: (k: string) => all.find((e) => e.key === k), findByName: () => undefined, scenes: [], relationsOf: new Map(), members: () => [], partners: () => [], children: () => [], events: () => [] };
	eq(validate(idx as never).map((i) => i.message).filter((m) => m.includes("at the birth")), ["Parent Mum was over 55 at the birth"], "check data: a mother of 60 is flagged, a father of 60 is not");
}
// Who lives where, in broad strokes, and eclipses.
{
	const held = [{ key: "old", to: { end: 99 } }, { key: "new", from: { start: 100 }, role: "most" }, { key: "old", from: { start: 100 }, role: "some" }];
	eq([sharesAt(held, 50), sharesAt(held, 150).map((s) => [s.key, Math.round(s.weight * 100)])], [[{ key: "old", weight: 1 }], [["new", 70], ["old", 25], ["", 5]]], "belief: dated groups with their parts; what no one is named for stays blank");
	const years = { parse: (t: string) => (t ? { start: Number(t), end: Number(t) } : undefined), write: (d: number) => String(d) };
	const after = paintBelief(["[[Catholic]]"], { name: "Lollard", share: "some", day: 1400, on: "1400", ...years });
	eq(after, ["[[Catholic]]", "[[Lollard]] (some, 1400 –)"], "belief: a minority joins those already there");
	eq(paintBelief(["[[Catholic]]", "[[Reformed]] (1560 –)"], { name: "Anglican", share: "all", day: 1534, on: "1534", ...years }), ["[[Catholic]] (– 1533)", "[[Reformed]] (1560 –)", "[[Anglican]] (1534 – 1559)"], "belief: everyone replaces who was there, up to the next change written");
	eq(paintBelief(["[[Catholic]] (1000 –)"], { name: "Anglican", share: "all", ...years }), "dated", "belief: no undated stroke over a history");
	const cal = new GregorianCalendar();
	{
		const at = (y: number, m: number, d: number) => cal.toDays(y, m, d);
		eq(stepBy(at(1500, 1, 31), "month", cal), at(1500, 2, 28), "time step: a month from 31 January keeps to February's last day");
		eq(stepBy(at(1500, 12, 5), "month", cal), at(1501, 1, 5), "time step: a month past December is next January");
		eq(stepBy(at(1500, 1, 5), "month", cal, -1), at(1499, 12, 5), "time step: a month back from January");
		eq(stepBy(at(1500, 3, 1), "decade", cal), at(1510, 3, 1), "time step: a decade");
		eq(stepBy(at(1500, 3, 1), "week", cal), at(1500, 3, 8), "time step: a week");
	}
	const found = (month: number) => { const out: string[] = []; for (let d = 1; d <= 31; d++) { const k = eclipseOn(cal.toDays(2025, month, d), cal.moons[0]); if (k) out.push(k); } return out; };
	eq([found(3), found(6), found(9)], [["lunar", "solar"], [], ["lunar", "solar"]], "eclipses: 2025 had them in March and September, none in June");
}
// Events that come round again, eclipses and the sky, ages of the world and of societies.
{
	eq(["yearly", "every 4 years", "every other week", "fortnightly", "every 3rd month", "every seven years", "daily", "full moon", "every new moon of the Red Moon", "annual fair", "none", "x"].map((t) => parseRepeat(t)), [
		{ unit: "year", every: 1 }, { unit: "year", every: 4 }, { unit: "week", every: 2 }, { unit: "week", every: 2 }, { unit: "month", every: 3 }, { unit: "year", every: 7 },
		{ unit: "day", every: 1 }, { unit: "moon", every: 1, phase: "full" }, { unit: "moon", every: 1, phase: "new", moon: "red moon" }, { unit: "year", every: 1 }, undefined, undefined,
	], "repeat: written how people say it, older words still read");
	eq([repeatText({ unit: "year", every: 1 }), repeatText({ unit: "year", every: 2 }), repeatText({ unit: "month", every: 6 }), repeatText({ unit: "moon", every: 1, phase: "full" })], ["Every year", "Every other year", "Every 6 months", "Every full moon"], "repeat: said back in words");
	eq([parseLasts("3 days"), parseLasts("2 weeks"), parseLasts(5), parseLasts("soon"), parseLasts(0)], [3, 14, 5, undefined, undefined], "repeat: how long each time");
	const cal = new GregorianCalendar();
	const at = (y: number, m: number, d: number) => cal.toDays(y, m, d);
	const fmt = (days: number[]) => days.map((x) => { const c = cal.fromDays(x); return `${c.y}-${c.m}-${c.d}`; });
	eq(fmt(occurrences(at(2000, 2, 29), { unit: "year", every: 1 }, cal, at(2000, 1, 1), at(2004, 12, 31))), ["2000-2-29", "2001-2-28", "2002-2-28", "2003-2-28", "2004-2-29"], "repeat: a leap day comes round on the month's last day in other years");
	eq(fmt(occurrences(at(1500, 6, 1), { unit: "year", every: 4 }, cal, at(1500, 1, 1), at(1512, 12, 31))), ["1500-6-1", "1504-6-1", "1508-6-1", "1512-6-1"], "repeat: every 4 years");
	eq(fmt(occurrences(at(1500, 1, 31), { unit: "month", every: 1 }, cal, at(1500, 1, 1), at(1500, 4, 30))), ["1500-1-31", "1500-2-28", "1500-3-31", "1500-4-30"], "repeat: monthly on the 31st falls on short months' last day");
	eq(fmt(occurrences(at(2024, 1, 1), { unit: "week", every: 2 }, cal, at(2024, 1, 1), at(2024, 2, 1))), ["2024-1-1", "2024-1-15", "2024-1-29"], "repeat: every other week");
	eq(fmt(occurrences(at(1500, 7, 10), { unit: "year", every: 1 }, cal, at(1501, 7, 12), at(1501, 7, 20), Infinity, 3)), ["1501-7-10"], "repeat: a three-day festival that began before the page still shows");
	eq(occurrences(at(1500, 7, 10), { unit: "year", every: 1 }, cal, at(1499, 1, 1), at(1503, 12, 31), at(1502, 1, 1)).length, 2, "repeat: none before the first time or after the end");
	eq(fmt(occurrences(at(2024, 1, 1), { unit: "moon", every: 1, phase: "full" }, cal, at(2024, 1, 1), at(2024, 4, 30))), ["2024-1-26", "2024-2-24", "2024-3-25", "2024-4-23"], "repeat: every full moon, within a day of our real ones (Jan 25, Feb 24, Mar 25, Apr 23)");
	eq(moonOccurrences(at(2024, 1, 1), { unit: "moon", every: 2, phase: "full" }, cal.moons[0], at(2024, 1, 1), at(2024, 4, 30)).length, 2, "repeat: every second full moon");
	{
		const how = (s: string, days?: string[]) => { const r = parseRepeat(s, days); return r ? repeatText(r) : ""; };
		eq(["every Monday and Thursday", "mondays", "every other tue", "every week on friday", "every 3 weeks on friday", "every 2nd tuesday", "weekends", "second Tuesday of every month",
			"the last friday of each month", "last Friday of November", "monthly, 6 times", "every birthday", "every harvest"].map((s) => how(s)), [
			"Every Monday and Thursday", "Every Monday", "Every other week on Tuesday", "Every Friday", "Every 3 weeks on Friday", "Every other week on Tuesday", "Every Saturday and Sunday",
			"The second Tuesday of every month", "The last Friday of every month", "The last Friday of November", "Every month, 6 times", "Every year", "",
		], "repeat: weekdays, the nth of a month and a count");
		const own = ["Sunsday", "Starfall", "Market"];
		eq([how("every starfall and market", own), how("first Market of every month", own), how("every monday", own)], ["Every Starfall and Market", "The first Market of every month", ""], "repeat: a calendar's own weekday names");
		const run = (s: string, from: number, to: number, extra = {}) => fmt(occurrences(from, { ...parseRepeat(s)!, ...extra }, cal, from, to));
		eq(run("every monday and thursday", at(2024, 1, 2), at(2024, 1, 12)), ["2024-1-4", "2024-1-8", "2024-1-11"], "repeat: two days a week, from the first date on");
		eq(run("fifth tuesday of every month", at(2024, 1, 1), at(2024, 5, 31)), ["2024-1-30", "2024-4-30"], "repeat: months without a fifth are passed over");
		eq(run("last friday of november", at(2024, 1, 1), at(2025, 12, 31)), ["2024-11-29", "2025-11-28"], "repeat: the last Friday of a named month");
		eq(run("every monday, 3 times", at(2024, 1, 2), at(2024, 3, 1)), ["2024-1-8", "2024-1-15", "2024-1-22"], "repeat: a count counts what shows");
		eq(run("daily, 700 times", at(2000, 1, 1), at(2010, 1, 1), { skip: [at(2000, 1, 2)] }).length, 499, "repeat: a long count, shown a page at a time");
		eq(occurrences(at(2000, 1, 1), { unit: "day", every: 1, times: 700 }, cal, at(2001, 12, 1), at(2002, 1, 1)).length, 0, "repeat: a count above 500 still ends");
		eq(run("weekly, 3 times", at(2024, 1, 1), at(2024, 3, 1), { skip: [at(2024, 1, 8)], also: [at(2024, 1, 10)] }), ["2024-1-1", "2024-1-10", "2024-1-15"], "repeat: skipped and added days");
	}
	const e = (y: number, m: number, d: number) => eclipseDetail(at(y, m, d), cal.moons[0]);
	eq([e(2024, 4, 8), e(2022, 10, 25), e(2025, 9, 7), e(2024, 9, 18), e(2024, 6, 1)], [{ kind: "solar", total: true }, { kind: "solar", total: false }, { kind: "lunar", total: true }, { kind: "lunar", total: false }, undefined], "eclipses: total and partial, as our own were");
	eq([eclipseName({ kind: "solar", total: true }, cal.moons[0]), eclipseName({ kind: "lunar", total: false }, { name: "Red", cycle: 20, offset: 0 }, 2)], ["Total or annular solar eclipse", "Partial lunar eclipse (Red)"], "eclipses: named, our moon's central ones may be rings");
	eq(fmt([nextEclipse(at(2024, 1, 1), cal.moons)!.day]), ["2024-4-8"], "eclipses: the next one after a day");
	eq(nextEclipse(0, [{ name: "Moon", cycle: 29.5, offset: 0 }]), undefined, "eclipses: none for a moon with no eclipse cycle");
	const two = [{ name: "A", cycle: 10, offset: 0 }, { name: "B", cycle: 20, offset: 5 }];
	eq([moonsTogether(15, two), moonsTogether(5, two), moonsTogether(0, two), moonsTogether(15, two.slice(0, 1))], ["full", undefined, undefined, undefined], "sky: both moons full on one night");
	eq([isAgeKind("golden age"), isAgeKind("Age of Sail"), isAgeKind("heroic era"), isAgeKind("war"), isAgeKind("battle"), isBandKind("war"), isBandKind("silver age")], [true, true, true, false, false, true, true], "ages: which kinds name an age");
	eq([normalizeType("age"), normalizeType("Epoch"), readCategory({ type: "age" }, [], "event"), readCategory({ type: "event", kind: "Golden Age" }, [], "event")], ["event", "event", "age", "golden age"], "ages: type: age is an event whose kind is an age");
	const ages = ageSpans([
		{ key: "first", name: "First Age", start: 0, societies: [] },
		{ key: "second", name: "Second Age", start: 1000, societies: [] },
		{ key: "gold", name: "Golden Age", start: 300, end: 500, societies: ["realm"] },
		{ key: "dark", name: "Dark Age", start: 600, societies: ["realm"] },
		{ key: "now", name: "Now", start: 1500, open: true, end: 1600, societies: ["other"] },
	]);
	const span = (k: string) => ages.find((a) => a.key === k)!.last;
	eq([span("first"), span("second"), span("gold"), span("dark"), span("now")], [999, Infinity, 500, Infinity, Infinity], "ages: one with only a start lasts until its society's next age, or on");
	eq([agesAt(400, ages).map((a) => a.key), agesAt(400, ages, "other").map((a) => a.key), agesAt(1200, ages, "realm").map((a) => a.key), agesOf("realm", ages).map((a) => a.key)], [["first", "gold"], ["first"], ["second", "dark"], ["gold", "dark"]], "ages: the world's first, then a society's; another society's left out");
	const rows = [{ day: 100, end: 199, theme: "a" }, { day: 150, end: 160, theme: "b" }];
	eq([120, 155, 170, 250].map((d) => periodAt(d, rows)?.theme), ["a", "b", "a", undefined], "era themes: an age inside an age has its look, and the outer one's returns after it");
	const worlds = ageSpans([{ key: "a1", name: "A1", start: 0, societies: [], world: "A" }, { key: "b1", name: "B1", start: 50, societies: [], world: "B" }, { key: "a2", name: "A2", start: 100, societies: [], world: "A" }]);
	eq(worlds.map((a) => [a.key, a.last]), [["a1", 99], ["b1", Infinity], ["a2", Infinity]], "ages: one world's age never ends another world's");
	eq([parseLasts(90, true), parseLasts("90", true), parseLasts("2 days", true), parseLasts("1 week", true)], [undefined, undefined, 2, 7], "repeat: duration counts only when it says days or weeks");
}
// Who else knows: what is asked once someone learns of a note.
{
	const ref = (k: string) => ({ key: k, name: k, resolved: true });
	const blank = (key: string, type: string, extra: Record<string, unknown> = {}) => ({ key, name: key, type, props: {}, participants: [], places: [], cultures: [], causes: [], effects: [], relations: [], relatedCultures: [], residences: [], territories: [], routes: [], ...extra });
	const sq = (x: number) => ({ map: "m", points: [[x, 0], [x + 10, 0], [x + 10, 10], [x, 10]] as [number, number][] });
	const all = [
		blank("Fire", "event", { places: [ref("York")], participants: [ref("Ann")] }),
		blank("York", "place", { position: [5, 5], territories: [sq(0)] }),
		blank("Hull", "place", { position: [200, 5], cultures: [{ ref: ref("Traders") }] }),
		blank("North", "culture", { territories: [sq(0)] }),
		blank("East", "culture", { territories: [sq(10)] }),
		blank("Far", "culture", { territories: [sq(100)] }),
		blank("Traders", "culture"),
		blank("Road", "place", { routes: [{ map: "m", points: [[5, 5], [200, 5]] }] }),
		blank("Ann", "person"),
		blank("Bo", "person", { residences: [{ ref: ref("York") }] }),
	];
	const idx = { all: (t?: string) => all.filter((e) => !t || e.type === t), get: (k: string) => all.find((e) => e.key === k), knowledgeOf: new Map(), scenes: [] };
	const asks = whoElse(idx as never, "Fire", "North").map((a) => `${a.section}:${a.key}`);
	eq(asks, ["linked:Ann", "linked:York", "neighbours:East", "routes:Traders", "passing:Bo"], "who else: linked notes, the bordering group, the group down the road, the resident; not the far group");
	idx.knowledgeOf.set("East", [{ ref: ref("Fire") }]);
	eq(whoElse(idx as never, "Fire", "North").some((a) => a.key === "East"), false, "who else: someone who knows already is not asked again");
}
// Territory: changed, ended, deleted (5.3).
{
	const d = (start: number, end = start) => ({ start, end });
	eq([areaState({}, 5), areaState({ from: d(6) }, 5), areaState({ to: d(4) }, 5), areaState({ from: d(1), to: d(5) }, 5), areaState({ to: d(4) }, undefined)], ["live", "before", "ended", "live", "live"], "area state: live, before, ended; no day is live");
	eq([areaSpanWords(), areaSpanWords("1400"), areaSpanWords(undefined, "1500"), areaSpanWords("1400", "1500")], ["always", "from 1400", "until 1500", "1400 \u2013 1500"], "area words");
	eq(changedBorders({ points: "a", from: "1000" }, "1200"), { kept: { points: "a", from: "1000", to: "1200" }, next: { points: "a", from: "1200" } }, "new borders from a date");
	eq(changedBorders({ points: "a", to: "1500" }, "1200", "1300"), { kept: { points: "a", to: "1200" }, next: { points: "a", to: "1300", from: "1200" }, back: { points: "a", to: "1500", from: "1300" } }, "new borders between two dates, the old ones back after");
	eq(changedBorders({ points: "a" }, "1200", "1300", false).back, undefined, "nothing comes back once the area has ended");
	const old = { from: d(1), to: d(9) }, next = { from: d(10) }, gone = { from: d(1), to: d(20) };
	eq([endedNotReplaced([old, next], 0), endedNotReplaced([gone], 0), endedNotReplaced([next], 0)], [false, true, false], "ended: an outline replaced by a new one is changed, not ended");
	// Ending writes `to:` (the area stays); deleting removes the row.
	const rows = [{ points: "a" }, { points: "b", from: "1400" }];
	eq(applyPen(rows, 1, "end", "1499").list[1], { points: "b", from: "1400", to: "1499" }, "end keeps the row and sets to");
	eq(applyPen(rows, 1, "delete", "").list.length, 1, "delete removes the row");
}
// A nation's lands changing hands: gained and lost, once per change day.
{
	const top: Record<number, Record<string, string>> = {
		99: { Kent: "Wessex", Essex: "England", Sussex: "England" },
		100: { Kent: "England", Essex: "England", Sussex: "Wessex" },
	};
	let built = 0;
	const topAt = (day: number) => { built++; const m = top[day] ?? {}; return (l: string) => m[l]; };
	const r = nationChanges([
		{ day: 100, land: "Kent", event: "War", reason: "conquest" },
		{ day: 100, land: "Sussex", event: "War", reason: "conquest" },
		{ day: 100, land: "Essex", event: "Move" },
	], topAt);
	eq([r.get("England")?.map((c) => `${c.kind} ${c.land}`), r.get("Wessex")?.map((c) => `${c.kind} ${c.land}`)], [["gained Kent", "lost Sussex"], ["lost Kent", "gained Sussex"]], "nation changes: gained and lost; a land staying in its nation is no change");
	eq(built, 2, "nation changes: one tree for the day before and one for the day, not one per land");
	eq(nationChanges([{ day: 100, land: "Kent", event: "War" }, { day: 100, land: "Kent", event: "Treaty" }], topAt).get("England")?.length, 1, "nation changes: a land named by two events on one day is one change");
	eq(describeChange(r.get("England")![0], (k) => k), "gained Kent from Wessex (conquest)", "nation change words");
	const free = nationChanges([{ day: 100, land: "Kent", event: "Revolt" }], (day) => (l) => (day < 100 ? "England" : undefined));
	eq([free.get("England")?.[0].kind, free.get("England")?.[0].other], ["lost", undefined], "nation changes: independence is a loss to no one");
}
// Houses: a continuation is not a cadet branch.
{
	const list = [{ from: "Wessex", to: "England", day: 10, written: true }, { from: "Mercia", to: "England", day: 10, written: true }];
	eq(houseTies({ key: "England", parentCultures: [{ key: "Wessex" }] }, list), [{ key: "Wessex", continues: true }, { key: "Mercia", continues: true }], "house ties: a merger draws both links, written ones too");
	eq(houseTies({ key: "Cadet", parentCultures: [{ key: "Main" }] }, list), [{ key: "Main", continues: false }], "house ties: a parent that goes on is a branch");
	eq([housesContinue(list, "Wessex", "England"), housesContinue(list, "England", "Wessex")], [true, false], "house ties: continues is one way");
}
// flags: rows: every written form gives the link's target on the day.
{
	eq([valueLink("[[Union Flag]]"), valueLink("![[flag.svg]]"), valueLink("[[Union Flag|the flag]]"), valueLink("[[Note#Part]]"), valueLink("Union Flag")], ["Union Flag", "flag.svg", "Union Flag", "Note", "Union Flag"], "flag rows: the link's target");
}// <body> takes uv-tabs-<style> for the tab style: no rule may style that bare class as a box (a note's tabs block once did).
{
	const css = readdirSync("src").filter((f) => f.endsWith(".css")).map((f) => readFileSync("src/" + f, "utf8")).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
	const bare = TAB_STYLES.map((s) => `uv-tabs-${s.id}`).filter((c) => new RegExp(`(^|[},])\\s*\\.${c}\\s*[,{]`).test(css));
	eq(bare, [], "body tab-style classes are not also component classes");
}
// Organisation chart: big groups wrap into a grid, and a tie the tree already draws is not drawn again.
{
	eq([1, 2, 6, 9, 12, 30, 36, 200].map(wrapColumns), [2, 2, 2, 4, 4, 6, 6, 6], "org chart: grid columns are even and at most six");
	const kids = Array.from({ length: 12 }, (_, i) => ({ id: i, leaf: i % 4 !== 0 }));
	const split = wrapSplit(kids, (k) => k.leaf);
	eq([split.block.length, split.row.map((k) => k.id)], [9, [0, 4, 8]], "org chart: more than eight leaves go in the grid, groups with branches keep the row");
	eq(wrapSplit(kids.slice(0, 8), (k) => k.leaf).block, [], "org chart: eight or fewer leaves stay in the row");
	eq(WRAP_AFTER, 8, "org chart: the grid starts after eight leaves");
	eq([0, 5, 6, 13].map((i) => gridCell(i, 6)), [{ col: 0, row: 0 }, { col: 5, row: 0 }, { col: 0, row: 1 }, { col: 1, row: 2 }], "org chart: grid cells fill rows left to right");
	const parents = new Map([["Ohio", "US"], ["Iowa", "US"]]);
	eq(
		[
			repeatsTree({ a: "US", b: "Ohio", tone: "rank" }, parents),
			repeatsTree({ a: "Ohio", b: "US", tone: "rank" }, parents),
			repeatsTree({ a: "Ohio", b: "Iowa", tone: "ally" }, parents),
			repeatsTree({ a: "US", b: "Ohio", tone: "ally" }, parents),
			repeatsTree({ a: "Ohio", b: "Iowa", tone: "rank" }, parents),
		],
		[true, true, false, false, false],
		"org chart: only a rank tie between a parent and its child repeats the tree",
	);
}
// Home's header and At a glance share one set of counts.
{
	const d = describeCounts({ people: 15, events: 1, places: 9, societies: 14 }, [{ one: "realm", many: "realms", n: 5 }, { one: "faith", many: "faiths", n: 1 }, { one: "house", many: "houses", n: 0 }]);
	eq(d.main, ["15 people", "1 event", "9 places", "14 societies"], "counts: one list in one order, singular for one");
	eq(d.kinds, ["5 realms", "1 faith"], "counts: kinds with none are left out");
	eq(describeCounts({ people: 1, events: 0, places: 0, societies: 1 }, []).main, ["1 person", "0 events", "0 places", "1 society"], "counts: one person, one society");
}
// Timeline: long names don't make a staircase, and the hover card doesn't cover the item.
{
	eq([labelReserve(500, 1400), labelReserve(500, 375), labelReserve(100, 1400), labelReserve(500, 800)], [240, 140, 100, 144], "timeline labels: a long name reserves a capped width");
	eq(labelRoom(100, undefined, 300), { show: true }, "timeline labels: nothing next, the whole name");
	eq(labelRoom(100, 500, 300), { show: true }, "timeline labels: room enough, the whole name");
	eq(labelRoom(100, 250, 300), { show: true, max: 144 }, "timeline labels: some room, cut with an ellipsis");
	eq(labelRoom(100, 140, 300), { show: false }, "timeline labels: hardly any room, left off");
	const long = Array.from({ length: 40 }, (_, i) => ({ id: `p${i}`, start: i * 20, end: i * 20 + 5, point: true, labelWidth: 600 }));
	const wide = packRows(long, 1);
	const capped = packRows(long, 1, 240);
	eq(wide.count > capped.count, true, "timeline rows: a cap on label width gives fewer rows");
	eq(packRows(long.map((l) => ({ ...l, whole: true })), 1, 240).count, wide.count, "timeline rows: a whole label is never capped");
	eq(packLane(long, 1, 1400, 8).count <= 8, true, "timeline rows: a crowded lane lets labels give way until it fits");
	eq(packLane(long, 1, 1400, 1000).count, capped.count, "timeline rows: a lane that fits keeps the usual cap");
	eq(packLane(long, 1, 1400, 8).rows.get("p3"), packLane([...long].reverse(), 1, 1400, 8).rows.get("p3"), "timeline rows: still the same whatever order they arrive in");
	const item = { left: 100, right: 160, top: 300, bottom: 320 };
	eq(cardBeside(item, 320, 200, 1400, 800)?.placement, "right", "hover card: beside the item, on the side with room");
	eq(cardBeside({ ...item, left: 1100, right: 1160 }, 320, 200, 1400, 800)?.placement, "left", "hover card: the left when the right has none");
	eq(cardBeside(item, 320, 200, 375, 700), undefined, "hover card: none beside on a narrow screen");
	const sidePlace = cardBeside(item, 320, 200, 1400, 800)!;
	eq(sidePlace.left >= item.right, true, "hover card: never over the item");
	eq(cardAboveOrBelow({ ...item, top: 700, bottom: 720 }, 320, 200, 1400, 800).placement, "above", "hover card: above when below has no room");
	eq(cardAboveOrBelow(item, 320, 200, 1400, 800).placement, "below", "hover card: below when it fits");
	eq(cardAboveOrBelow({ ...item, top: 400, bottom: 420 }, 320, 500, 1400, 800).placement, "above", "hover card: the roomier side when neither fits");
}
// Connections: names go only where they touch no dot and no other name.
import { labelAnchor, labelPriority, nameWidth, placeLabels, shortName } from "../src/render/netlabels";
{
	const dot = (key: string, x: number, y: number, priority = 1, more: object = {}) => ({ key, x, y, r: 6, w: 60, priority, ...more });
	eq([...placeLabels([dot("a", 100, 100)]).entries()], [["a", "below"]], "net labels: a lone dot is named below it");
	const five = placeLabels([1, 2, 3, 4, 5].map((i) => dot(`d${i}`, 100, 100, i)));
	eq([five.size, five.has("d5"), five.has("d1")], [4, true, false], "net labels: five dots on one spot, four sides: the least important waits");
	eq(placeLabels([dot("a", 100, 100, 1), dot("b", 400, 100, 1)]).size, 2, "net labels: dots far apart both keep names");
	// A name never lands on another dot: "b" sits right below "a", so "a" is named above instead.
	eq(placeLabels([dot("a", 100, 100, 9), dot("b", 100, 118, 1)]).get("a"), "above", "net labels: a name moves to a free side instead of covering a dot");
	eq(placeLabels([dot("a", 100, 100, 1, { quiet: true })]).size, 0, "net labels: a quiet note has no name unless it must");
	eq(placeLabels([dot("a", 100, 100, 1, { quiet: true, must: true })]).get("a"), "below", "net labels: a picked or hovered note always has its name");
	// Must-show names go first even over higher priority ones.
	const must = placeLabels([dot("a", 100, 100, 99), dot("b", 100, 105, 1, { must: true })]);
	eq([must.has("a"), must.has("b")], [true, true], "net labels: a must-show name still finds a side beside a busy one");
	const crowd = Array.from({ length: 300 }, (_, i) => dot(`n${i}`, (i % 20) * 12, Math.floor(i / 20) * 12, i));
	const got = placeLabels(crowd);
	eq([got.size > 0, got.size < 300, got.has("n299")], [true, true, true], "net labels: a packed grid keeps some names, the top-priority one among them");
	eq(shortName("Short"), "Short", "net labels: a short name stays whole");
	eq([shortName("A".repeat(40)).length, shortName("A".repeat(40)).endsWith("…")], [26, true], "net labels: a long name is cut with an ellipsis");
	eq(nameWidth("abcd") < nameWidth("abcdefgh"), true, "net labels: longer names take more room");
	eq(labelPriority(5, true, 3) > labelPriority(5, false, 3) && labelPriority(9, false, 3) > labelPriority(2, false, 3), true, "net labels: societies and well-tied notes rank first");
	eq([labelAnchor("below", 6).anchor, labelAnchor("right", 6).anchor, labelAnchor("left", 6).anchor, labelAnchor("above", 6).y < 0], ["middle", "start", "end", true], "net labels: text sits against its side of the dot");
}
// 5.4 family tree and lineage: crowded-tree layout and labels that stay on screen.
{
	eq([familyName("Sir Roger Vane, 3rd Earl of Ashbury"), familyName("Alexandra Montgomery-Ashworth-Delacroix", 20), familyName("Anne")], ["Sir Roger Vane", "Alexandra Montgomer…", "Anne"], "short names: before the comma, then cut");
	// A first partner is joined in the gap; later marriages by brackets under the cards, nested so none crosses a card.
	const W = 180;
	const levels = coupleLevels([
		{ key: 0, ax: 0, bx: 198, row: 0 },
		{ key: 1, ax: 0, bx: 396, row: 0 },
		{ key: 2, ax: 0, bx: 594, row: 0 },
		{ key: 3, ax: 0, bx: 198, row: 1 },
	], W, 24);
	eq([levels.get(0), levels.get(1), levels.get(2), levels.get(3)], [-1, 0, 1, -1], "couple levels: adjacent in the gap, the shorter bracket nearer the cards");
	eq(coupleLevels([{ key: 0, ax: 0, bx: 400, row: 0 }, { key: 1, ax: 600, bx: 1000, row: 0 }], W, 24).get(1), 0, "couple levels: brackets that share no ground stay level");
	const steps = busSteps([{ key: 0, ox: 500, row: 0 }, { key: 1, ox: 100, row: 0 }, { key: 2, ox: 300, row: 1 }]);
	eq([steps.get(1), steps.get(0), steps.get(2)], [0, 1, 0], "bus steps: left to right within a row, a row of its own starts again");
	const all = { x: 0, y: 0, width: 3600, height: 560 };
	const mine = { x: 1400, y: 0, width: 800, height: 300 };
	const v = openingView(all, mine, { width: 1200, height: 800 });
	eq([v.fit, v.k, v.cx, v.cy], [false, 1, 1800, 280], "opening view: a wide tree keeps readable cards, centred across on the family and down on the whole drawing");
	eq(openingView({ x: 0, y: 0, width: 800, height: 400 }, mine, { width: 1200, height: 800 }).fit, true, "opening view: a small tree fits");
	eq(openingView({ x: 0, y: 0, width: 3600, height: 2400 }, mine, { width: 1200, height: 800 }).cy, 150, "opening view: a tall one centres on the family");
	// A bar's name: inside when it fits, else beside, else cut; never off screen, never lost.
	const lab = (left: number, width: number, name = "House of Calloway", meta = "1620 – 1800") => labelPlan({ name, meta, left, width, h: 26, viewLeft: 0, viewRight: 1000 });
	eq([lab(100, 600).inside, lab(100, 600).meta], [true, "1620 – 1800"], "label plan: roomy bar holds its name and dates");
	const beside = lab(100, 60);
	eq([beside.inside, beside.x, beside.end, beside.meta], [false, 168, false, "1620 – 1800"], "label plan: a short bar's name goes after it");
	const edge = lab(700, 900);
	eq([edge.inside, edge.name, edge.x >= 700], [true, "House of Calloway", true], "label plan: a bar running off the right keeps its name inside the part in view");
	const tight = labelPlan({ name: "House of Calloway", meta: "1620 – 1800", left: 900, width: 60, h: 26, viewLeft: 700, viewRight: 1000 });
	eq([tight.inside, tight.end, tight.x, tight.meta], [false, true, 892, ""], "label plan: no room after a bar, so before it, without the dates");
	const cut = labelPlan({ name: "Order of the Silver Stag", meta: "", left: 20, width: 90, h: 26, viewLeft: 0, viewRight: 120 });
	eq([cut.inside, cut.name.endsWith("…"), cut.name.length < 24], [true, true, true], "label plan: nowhere else, cut short inside");
	eq(labelPlan({ name: "Order of the Silver Stag", meta: "", left: 20, width: 40, h: 26, viewLeft: 0, viewRight: 60 }).name, "", "label plan: too small for a name draws none");
}
{
	// 5.4: the Tools page lists every tool once, each in a group that has a heading.
	const ids = allTools(() => true).map((x) => x.tool.id);
	eq(ids.length, new Set(ids).size, "tools page: no tool twice");
	eq(allTools(() => true).every((x) => x.tool.group in GROUP_LABELS), true, "tools page: every group has a heading");
}
{
	eq(chipLines(0, "month"), 2, "calendar: an empty day gives names two lines");
	eq(chipLines(2, "month"), 2, "calendar: two things still get two lines");
	eq(chipLines(3, "month"), 1, "calendar: a busy day keeps one line each");
	eq(chipLines(9, "week"), 2, "calendar: week cells are tall, so two lines");
}
// Heraldry page: group order and the name filter.
{
	const named = (k: string) => ["realm", "house", "faith"].includes(k);
	eq(sortGroupKeys(["place", "house", "faith", "realm", "culture"], named), ["realm", "house", "faith", "culture", "place"], "heraldry groups: realms, houses, other named kinds, then the rest");
	eq(sortGroupKeys([], named), [], "heraldry groups: none");
	eq(nameMatches("House of Lancaster", "lanc"), true, "heraldry filter: a part of a word");
	eq(nameMatches("House of Lancaster", "house  LANC"), true, "heraldry filter: words in any case, any gaps");
	eq(nameMatches("House of Lancaster", "york"), false, "heraldry filter: no match");
	eq(nameMatches("House of Lancaster", "  "), true, "heraldry filter: empty shows all");
}
{
	const note = (name: string, type: string, creature?: boolean) => ({ name, type, creature }) as never;
	const all = [note("Mary I", "person"), note("Red Dragon", "person", true), note("Hampton Court", "place")];
	eq(tableRows(all.slice(0, 2), "person").map((e) => e.name), ["Mary I"], "table rows: people leave the creatures out");
	eq(tableRows(all, "creature").map((e) => e.name), ["Red Dragon"], "table rows: creatures list only creatures");
	eq(tableRows(all, "place").length, 3, "table rows: other types are untouched");
	eq(moreToRight(0, 300, 600), true, "edge fade: more to the right at the start");
	eq(moreToRight(300, 300, 600), false, "edge fade: none at the end");
	eq(moreToRight(0, 300, 300), false, "edge fade: none when it all fits");
}
// Statistics: who counts in the years chosen, and where a group's line is drawn.
{
	const d = (y: number) => ({ start: y * 365.25, end: y * 365.25 + 364, raw: String(y) }) as never as ChronDate;
	const range = { from: 1500 * 365.25, to: 1550 * 365.25 };
	eq([livesIn({ start: d(1491), end: d(1547) }, range), livesIn({ start: d(1430), end: d(1456) }, range), livesIn({ start: d(1558), end: d(1603) }, range)], [true, false, false], "statistics: a life counts when it overlaps the years");
	eq([livesIn({}, range), livesIn({}), livesIn({ start: d(1440) }, range), livesIn({ start: d(1400) }, range)], [false, true, true, false], "statistics: undated people count only with no years chosen; no death date means a typical life");
	eq([aliveRuns([0, 0, 2, 3, 0, 0, 1]), aliveRuns([0, 0]), aliveRuns([1, 0, 1]), aliveRuns([1, 1])], [[[1, 4], [5, 6]], [], [[0, 1], [1, 2]], [[0, 1]]], "statistics: a line runs from the zero before a group to the zero after it");
	const parse = (v: string) => (/^\d+$/.test(v) ? d(Number(v)) : null);
	eq(["1480 to 1600", "1480-1600", "1480 – 1600", "1500"].map((x) => { const r = readYears(x, parse); return r && [Math.round(r.from / 365.25), Math.round((r.to - 364) / 365.25)]; }), [[1480, 1600], [1480, 1600], [1480, 1600], [1500, 1500]], "statistics: years are read however they are joined");
	eq([readYears("1600 to 1480", parse), readYears("someday", parse)], [undefined, undefined], "statistics: years backwards or unreadable are refused");
}
{
	// Settings: every section on exactly one tab, links into them, and no row lost in a reorganisation.
	const heads = "World setting|Appearance|Era themes|Selected theme|Buttons, tabs and edges|Icons and headings|Fonts|Roundness|Surface and tactile|Motion and density|Sounds|My themes|Views|About|Inspector|Icons|Hover cards|Drawing and snapping|Fill|Shaping borders|Coats of arms and flags|Recognising notes|New notes|Folder notes|Timeline|Writing and families|Relationships|Changes over time|Calendars|Maps|Map look|Realms and tiers|Kinds of place|Territory styles|General|File explorer".split("|");
	eq(heads.filter((h) => PAGES.filter((p) => p.heads.includes(h)).length !== 1), [], "settings: every section is on one page");
	eq(PAGES.filter((p) => SETTINGS_GROUPS.filter((g) => g.pages.includes(p.id)).length !== 1).map((p) => p.id), [], "settings: every page is on one tab");
	eq(["common", "appearance", "surface", "views", "notes", "time", "maps", "realms", "tools", "about"].map((id) => settingsTarget(id).group), ["common", "look", "look", "look", "notes", "time", "maps", "maps", "maps", "about"], "settings: page links lead to their tab");
	eq(settingsTarget("File explorer"), { group: "look", heading: "File explorer" }, "settings: a section's heading is a link too");
	eq(sectionsOf(PAGES[0], ["Maps", "General", "Something new"]), ["General", "Something new"], "settings: a section no page names goes on the first");
	eq(sectionsOf(PAGES[6], ["Kinds of place", "Maps"]), ["Maps", "Kinds of place"], "settings: sections show in the page's order");
	const worlds = [{ presets: {}, prefs: { mapLook: "ink" }, calendar: "" }, { presets: { person: "allies" }, prefs: {} }];
	eq([worldsWithOwn(worlds, "look"), worldsWithOwn(worlds, "person"), worldsWithOwn(worlds, "setting")], [1, 1, 0], "settings: how many worlds have their own");
	const source = readFileSync(join(__dirname, "..", "..", "src", "ui", "SettingsTab.ts"), "utf8");
	// The rows of 5.3, by the key or the words they are named with. A row may move; take one off this list only when its setting is really gone.
	const keys = `
		brush-size fill-by close-gaps colour-tolerance simplify-strength setting use-tags-as-types tag-prefix read-dataview-inline-fields mark-new-notes-with tag-scheme older-tags
		folders-and-templates sidebar-button-for-every-view open-notes-in-a-new clicking-a-note-in-the clicking-a-note-in-the-2 the-folder-notes-plugin-is folder-notes-in-the-file
		hide-folder-notes-in-the open-on-click keep-names-in-step template-for-new-folder-notes where-new-notes-go move-notes-into-their-folder when-the-map-moves-something
		living-and-dead-folders show-births-and-deaths-by suggest-family-links-while-writing succession default-calendar draw-open-spans-to-the world-settings add-a-calendar
		tile-server tile-attribution default-view pin-colors hide-overlapping-labels fade-small-areas-when-zoomed traits look-preset save-this-look name-size lettering paper
		ruled-frame compass-rose pin-size fill-strength border-colour roughen-borders realm-border-band rivers names-of-regions split-realms-at tier-names territory-styles
		standardise-land-tags colors how-much-the-theme-does theme-colours-the-maps back-to-the-theme-s share-this-look vary-the-hand-drawn-edge corner-style fine-tune
		use-my-own-surface surface parts strength folder-colour motion density animations writing-sounds volume try-it theme-maker save-as-a-new-theme tint-cards-by-gender
		relationship-names-on-family-tree show-what-s-new-after welcome-video tour guide identity-strip opens-on tabs spacing hover-card-parts icons-in-the-file-explorer
		colour-the-file-explorer-by note-in-the-status-bar style-tags-in-notes suggested-shortcuts show-hover-cards in-notes delay switch-straight-to-the-next show-a-timer-ring
		close-after`.trim().split(/\s+/);
	const words = [
		"Coats of arms and flags", "Show on the map", "Show on cards and icons", "Show on notes", "Export folder", "PNG size", "Drawing and snapping", "Tool panels", "Panel tone",
		"Snap to coasts and rivers", "Follow borders and coasts", "Keep off other lands", "Fill", "Cross rivers", "Shaping borders", "Shape tool keys", "Era themes",
		"Looks follow the story clock", "World setting", "Words of your own", "Recognising notes", "New notes", "Folder notes", "Folder overview in new folder notes",
		"Hover cards in the file explorer", "Map outline in hover cards", "Realm colours in the note's path", "Order the file explorer by tier", "Offer to update tags on rename",
		"Offer to move people who die", "Timeline", "Writing and families", "Read notes as", "Your tab presets", "Relationships", "Changes over time",
		"Days that count as the same moment", "Days a land change stays marked on the map", "Show lost lands", "Lands that must carry over for a new name", "Calendars", "Maps",
		"Default place colour", "Map look", "Realms and tiers", "Size names", "Appearance", "Selected theme", "Buttons", "Tabs", "Edges", "Icons", "Headings", "Fonts",
		"Dim unsure notes", "Pad volume", "Views", "About", "Inspector", "Hover cards", "Fade in", "Card width", "Timer ring size", "Help tips: delay", "Help tips: fade",
		"Map: tier fade", "Map: name fade",
	];
	eq([...keys.filter((k) => !source.includes(`"settings.name.${k}"`)), ...words.filter((w) => !source.includes(`"${w}"`))], [], "settings: every row is still there");
}
{
	const d = (s: string) => parseDate(s, g)!;
	eq(yearSpan(d("1491-06-28"), d("1547-01-28"), g), "1491 – 1547", "card text: a life in years");
	eq(yearSpan(d("c. 1491-06-28"), undefined, g), "c. 1491", "card text: a guess stays a guess");
	eq(yearSpan(d("1520-06-07"), d("1520-06-24"), g), "1520", "card text: one year is said once");
	eq(yearSpan(undefined, d("1649"), g), "? – 1649", "card text: an unknown start");
	eq(wholeYears(d("1485-08-22"), d("1603-03-24"), g), 117, "card text: whole years, not rounded up");
	eq(wholeYears(d("1262"), d("1294"), g), 32, "card text: years between two plain years");
	eq(wholeYears(d("1900-05-01"), d("1950-04-30").start, g), 49, "card text: an age to today");
	eq(wholeYears(d("1640-06-01"), d("1640"), g), 0, "card text: never below nothing");
	eq(byBirth([{ n: "x" }, { n: "late", start: d("1610") }, { n: "early", start: d("1601") }] as { n: string; start?: ReturnType<typeof d> }[]).map((x) => x.n), ["early", "late", "x"], "card text: eldest first, no date last");
}
{
	// Paint's realm list: one entry for each name, the first kept.
	const { oneEach } = require("../src/index/mapmodes");
	eq(oneEach(["England", "england ", "Kingdom of England", "London"], (s: string) => s), ["England", "Kingdom of England", "London"], "paint list: a name appears once");
}
{
	// 6.0: canon/legitimacy, importance, perspectives, tabs, viewpoint, legends, importers.
	const { canonOf, legitimacyOf, meetsLegitimacy, effectiveLegitimacy } = require("../src/index/canon");
	eq(canonOf("propaganda")?.id, "propaganda", "6.0 canon: propaganda recognised");
	eq(canonOf("confirmed"), undefined, "6.0 canon: confirmed is default canon");
	eq(legitimacyOf(undefined).id, "canon", "6.0 canon: legitimacyOf defaults to canon");
	eq(meetsLegitimacy("rumour", 3), false, "6.0 canon: rumour below disputed weight");
	eq(meetsLegitimacy("questionable", 3), true, "6.0 canon: disputed meets weight 3");
	eq(effectiveLegitimacy({ canon: "propaganda", perspectives: [{ by: "[[Tudors]]", canon: "rumour" }] }, "Tudors").id, "rumour", "6.0 canon: perspective overrides note canon");
	eq(effectiveLegitimacy({ canon: "propaganda", perspectives: [{ by: "Tudors" }] }, "Tudors").id, "propaganda", "6.0 canon: falls back to note canon");

	const { importanceLevel, importanceLabel, minImportanceForZoom } = require("../src/index/importance");
	eq(importanceLevel("major"), 5, "6.0 importance: major -> 5");
	eq(importanceLevel("detail"), 1, "6.0 importance: detail -> 1");
	eq(importanceLevel(9), 5, "6.0 importance: clamped to 5");
	eq(importanceLabel(4), "Notable", "6.0 importance: label for 4");
	eq(minImportanceForZoom(-3) >= 4, true, "6.0 importance: zoomed out hides minor");

	const { splitPerspectiveSections, perspectiveBodyFor } = require("../src/index/perspectives");
	const md = "Base text.\n\n## Seen by The Tudors\nTudor account.\n\n### Details\nSub detail.\n\n```\n## Seen by Fake\n```\n\n## Seen by Spain\nSpanish account.";
	const split = splitPerspectiveSections(md);
	eq(split.versions.length, 2, "6.0 perspectives: ignores heading inside code fence");
	eq(split.versions[0].by, "Tudors", "6.0 perspectives: strips leading The");
	eq(split.versions[0].body.includes("### Details"), true, "6.0 perspectives: keeps nested sub-headings");
	eq(perspectiveBodyFor(md, "[[Tudors|The Tudors]]").fallback, false, "6.0 perspectives: matches wikilink viewpoint");
	eq(perspectiveBodyFor(md, "France").fallback, true, "6.0 perspectives: unmatched falls back to base");

	const { parseTabs } = require("../src/index/tabs");
	const tabs = parseTabs("=== Official | propaganda | by: [[England|Kingdom of England]]\nText A\n=== Rumoured | rumour\nText B");
	eq(tabs[0].canon, "propaganda", "6.0 tabs: propaganda parsed");
	eq(tabs[0].by, "England", "6.0 tabs: by wikilink parsed");
	eq(tabs[1].canon, "rumour", "6.0 tabs: legacy syntax unchanged");

	const { knownForViewpoint, perspectiveFor } = require("../src/index/viewpoint");
	const vpEntities = new Map<string, any>([
		["p1", { key: "p1", path: "p1.md", name: "Public Event", type: "event", importance: 3, parents: [], adoptiveParents: [], places: [], participants: [], cultures: [], props: {} }],
		["s1", { key: "s1", path: "s1.md", name: "Secret Plot", type: "event", importance: 3, parents: [], adoptiveParents: [], places: [], participants: [], cultures: [], props: { secret: true } }],
		["d1", { key: "d1", path: "d1.md", name: "Draft Idea", type: "event", importance: 3, parents: [], adoptiveParents: [], places: [], participants: [], cultures: [], props: { canon: "draft" } }],
		["sh1", { key: "sh1", path: "sh1.md", name: "Shared Secret", type: "event", importance: 3, parents: [], adoptiveParents: [], places: [], participants: [], cultures: [], props: { secret: true, "known-by": ["Players"] } }],
	]);
	const vpIdx = {
		all: () => [...vpEntities.values()],
		get: (k: string) => vpEntities.get(k),
		children: () => [],
		partners: () => [],
		members: () => [],
		knowledgeOf: new Map(),
		relationsOf: new Map(),
		scenes: [],
	};
	eq(knownForViewpoint(vpIdx, { kind: "omniscient" }), null, "6.0 viewpoint: omniscient returns null");
	const playersKnown = knownForViewpoint(vpIdx, { kind: "players" })!;
	eq(playersKnown.has("p1"), true, "6.0 viewpoint: players see public note");
	eq(playersKnown.has("s1"), false, "6.0 viewpoint: players do not see secret note");
	eq(playersKnown.has("d1"), false, "6.0 viewpoint: players do not see draft note");
	eq(playersKnown.has("sh1"), true, "6.0 viewpoint: players see secret explicitly shared with Players");
	eq(perspectiveFor([{ by: "England", stance: "proud" }], { kind: "realm", name: "England" })?.stance, "proud", "6.0 viewpoint: perspectiveFor matches");

	const { buildLegends, legendsToMarkdown } = require("../src/index/legends");
	const legReport = buildLegends({ ...vpIdx, ages: () => [] }, "p1", { includeUndated: true });
	eq(legReport.subjectName, "Public Event", "6.0 legends: report built for subject");
	eq(legendsToMarkdown(legReport).includes("# Public Event"), true, "6.0 legends: markdown export has heading");

	const { parseAzgaarJson, importAzgaarMap } = require("../src/import/azgaar");
	eq(parseAzgaarJson("{bad").ok, false, "6.0 azgaar: rejects invalid JSON");
	eq(parseAzgaarJson("{}").ok, false, "6.0 azgaar: rejects missing pack");
	const az = importAzgaarMap({
		info: { mapName: "Test Isles", width: 1000, height: 600 },
		pack: {
			states: [{ i: 0, name: "Neutrals" }, { i: 1, name: "England", culture: 1, capital: 1 }],
			provinces: [{ i: 0 }, { i: 1, name: "Kent", state: 1, burg: 1 }],
			burgs: [{ i: 0 }, { i: 1, name: "London", state: 1, province: 1, culture: 1, x: 500, y: 300 }],
			cultures: [{ i: 0, name: "Wildlands" }, { i: 1, name: "English" }],
			religions: [{ i: 0, name: "No religion" }, { i: 1, name: "Anglican" }],
		},
	});
	eq(az.notes.length, 5, "6.0 azgaar: imports state, province, burg, culture, religion, skips placeholders");
	eq(az.skipped >= 4, true, "6.0 azgaar: counts skipped placeholders");

	const { parseWatabouGeoJson, importWatabouGeoJson } = require("../src/import/watabou");
	eq(parseWatabouGeoJson("[]").ok, false, "6.0 watabou: rejects non-FeatureCollection");
	const wb = importWatabouGeoJson({
		type: "FeatureCollection",
		features: [
			{ type: "Feature", properties: { name: "West Gate", type: "gate" }, geometry: { type: "Point", coordinates: [10, 20] } },
			{ type: "Feature", properties: { type: "building" }, geometry: { type: "Polygon", coordinates: [[[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]]] } },
		],
	}, "York");
	eq(wb.notes.length, 1, "6.0 watabou: imports named feature, skips unnamed");
	eq(wb.skipped, 1, "6.0 watabou: skipped count matches");

	// 6.0 line of succession (new SuccessionLaw / lineOfSuccession overload).
	const { lineOfSuccession } = require("../src/index/succession");

	const famMap = new Map<string, any>([
		["king", { key: "king", name: "Henry VII", type: "person", gender: "male", importance: 5, start: { start: 100 }, end: { start: 999 }, cultures: [{ ref: { key: "tudor", name: "House of Tudor" } }], props: {} }],
		["c1", { key: "c1", name: "Arthur", type: "person", gender: "male", importance: 4, start: { start: 120 }, end: { start: 150 }, cultures: [{ ref: { key: "tudor", name: "House of Tudor" } }], props: {} }],
		["gc1", { key: "gc1", name: "Arthur's Heir", type: "person", gender: "female", importance: 3, start: { start: 145 }, cultures: [{ ref: { key: "tudor", name: "House of Tudor" } }], props: {} }],
		["c2", { key: "c2", name: "Margaret", type: "person", gender: "female", importance: 4, start: { start: 125 }, cultures: [{ ref: { key: "tudor", name: "House of Tudor" } }], props: {} }],
		["c3", { key: "c3", name: "Henry VIII", type: "person", gender: "male", importance: 5, start: { start: 130 }, cultures: [{ ref: { key: "tudor", name: "House of Tudor" } }], props: {} }],
		["sib", { key: "sib", name: "Edmund", type: "person", gender: "male", importance: 2, start: { start: 105 }, cultures: [{ ref: { key: "tudor", name: "House of Tudor" } }], props: {} }],
		["unborn", { key: "unborn", name: "Future Child", type: "person", gender: "male", importance: 1, start: { start: 500 }, cultures: [], props: {} }],
	]);
	const famKids = new Map<string, string[]>([
		["king", ["c1", "c2", "c3", "unborn"]],
		["c1", ["gc1"]],
	]);
	const famIdx = {
		get: (k: string) => famMap.get(k),
		all: () => [...famMap.values()],
		children: (k: string) => famKids.get(k) ?? [],
		members: (k: string) => k === "tudor" ? [...famMap.values()].filter((e) => e.cultures.length).map((e) => ({ key: e.key })) : [],
	};
	const primo = lineOfSuccession(famIdx, "king", { law: "primogeniture", at: 200 });
	eq(primo.heirs.map((h: any) => h.key), ["gc1", "c2", "c3"], "6.0 succession: dead eldest passes to living grandchild, unborn skipped");
	const agnatic = lineOfSuccession(famIdx, "king", { law: "agnatic", at: 200 });
	eq(agnatic.heirs[0].key, "gc1", "6.0 succession: agnatic walks eldest son's branch first");
	const enatic = lineOfSuccession(famIdx, "king", { law: "enatic", at: 200 });
	eq(enatic.heirs[0].key, "c2", "6.0 succession: enatic picks living daughter ahead of son's line");
	const ultimo = lineOfSuccession(famIdx, "king", { law: "ultimogeniture", at: 200 });
	eq(ultimo.heirs[0].key, "c3", "6.0 succession: ultimogeniture picks youngest living child");
	const senior = lineOfSuccession(famIdx, "king", { law: "seniority", at: 200, dynastyKey: "tudor", maxHeirs: 2 });
	eq(senior.heirs.length, 2, "6.0 succession: seniority honours maxHeirs");
	eq(senior.heirs[0].key, "sib", "6.0 succession: seniority picks oldest living dynasty member");
	const elective = lineOfSuccession(famIdx, "king", { law: "elective", at: 200, dynastyKey: "tudor" });
	eq(elective.heirs[0].key, "c3", "6.0 succession: elective picks highest importance");
	// Cycle safety check
	const cycIdx = { ...famIdx, children: (k: string) => k === "king" ? ["c2"] : k === "c2" ? ["king"] : [] };
	eq(lineOfSuccession(cycIdx, "king", { law: "primogeniture", at: 200 }).heirs.length, 1, "6.0 succession: cycle does not loop");

	// 6.0 wikidata SPARQL JSON parser.
	const { parseWikidataJson } = require("../src/import/wikidata");
	eq(parseWikidataJson("{").ok, false, "6.0 wikidata: rejects invalid JSON");
	const wd = parseWikidataJson(JSON.stringify({
		results: {
			bindings: [
				{ item: { value: "http://www.wikidata.org/entity/Q1" }, itemLabel: { value: "Henry VIII" }, typeLabel: { value: "human" }, born: { value: "1491-06-28T00:00:00Z" }, died: { value: "1547-01-28T00:00:00Z" } },
				{ item: { value: "http://www.wikidata.org/entity/Q2" }, itemLabel: { value: "London" }, typeLabel: { value: "city" }, coords: { value: "Point(-0.1276 51.5072)" } },
				{ item: { value: "http://www.wikidata.org/entity/Q3" } },
			],
		},
	}));
	eq(wd.ok, true, "6.0 wikidata: parses valid SPARQL JSON");
	if (wd.ok) {
		eq(wd.data.notes.length, 2, "6.0 wikidata: imports person and place, skips unnamed");
		eq(wd.data.skipped, 1, "6.0 wikidata: counts skipped row");
	}

	// 6.0 player-safe Markdown export.
	const { buildPlayerExport } = require("../src/index/playerexport");
	const exp = buildPlayerExport([
		{ key: "n1", name: "Treaty", type: "event", importance: 4, body: "Public treaty.\n\n## Seen by England\nEnglish version.", props: { canon: "propaganda" } },
		{ key: "n2", name: "Secret Plot", type: "event", importance: 5, body: "Shh.", props: { secret: true } },
		{ key: "n3", name: "Draft Note", type: "event", importance: 3, body: "WIP.", props: { canon: "draft" } },
		{ key: "n4", name: "Tiny Fact", type: "place", importance: 1, body: "Minor.", props: {} },
	], new Set(["n1", "n2", "n3", "n4"]), { viewpoint: { kind: "players", name: "England" }, minImportance: 2 });
	eq(exp.exported.length, 1, "6.0 playerexport: keeps only allowed non-secret non-draft note");
	eq(exp.exported[0].perspective, "England", "6.0 playerexport: picks matching Seen by version");
	eq(exp.exported[0].body.includes("Account status: Propaganda"), false, "6.0 playerexport: never tells players an account is propaganda");
	eq(exp.skipped.length, 3, "6.0 playerexport: records secret, draft, importance skips");

	// 6.0 player copy: nothing hidden gets through.
	const { scrubForViewer } = require("../src/index/scrub");
	const dirty = ["---", "secret: true", "---", "Seen. %% gmnote %%", "<!-- gmhtml -->", "```uv-know", "for: Elves", "", "elfsecret", "```", "```uv-know", "for: Players", "", "forplayers", "```", "```uv-tabs", "=== Neutral", "public", "=== Elves", "elftale", "```", "Ask [[Hidden King]] or [[Town|the town]]. ![[portrait.png]]", "%% unclosed gmtail"].join("\n");
	const clean = scrubForViewer(dirty, { viewer: "Players", hidden: (l: string) => l === "Hidden King" });
	for (const leak of ["secret: true", "gmnote", "gmhtml", "elfsecret", "elftale", "Hidden King", "portrait", "gmtail", "uv-know"]) eq(clean.includes(leak), false, "6.0 scrub: no " + leak);
	for (const kept of ["Seen.", "forplayers", "public", "(unknown)", "the town"]) eq(clean.includes(kept), true, "6.0 scrub: keeps " + kept);
	const linked = scrubForViewer("[[Hidden King|King Osric]] | [[Hidden King\\|Osric]] | [Osric](Hidden%20King.md) | ![x](y.png)", { viewer: "Players", hidden: (l: string) => l === "Hidden King" });
	eq([linked.includes("Osric"), linked.includes("Hidden")], [false, false], "6.0 scrub: no alias, table or Markdown link names a hidden note");
	const { meanwhile } = require("../src/index/meanwhile");
	const at = (key: string, type: string, y: number, dies?: number) => ({ key, name: key, type, importance: 3, start: { start: y * 365.25, end: y * 365.25 }, end: dies ? { start: dies * 365.25, end: dies * 365.25 } : undefined });
	const war = at("war", "event", 100);
	eq(meanwhile([war, at("fair", "event", 100.5), at("old", "event", 90), at("sage", "person", 40, 100.2), at("heir", "person", 99.5)], war).map((r: { key: string; what: string }) => r.key + " " + r.what), ["heir born", "sage died", "fair event"], "6.0 meanwhile: a year either side, births and deaths included");
	eq(buildPlayerExport([{ key: "d", name: "D", type: "event", importance: 3, body: "x", props: { canon: "draft", "known-by": ["players"] } }], null, { viewpoint: { kind: "players" } }).exported.length, 1, "6.0 playerexport: a draft revealed to players goes in");
	const { weatherFor } = require("../src/dates/calendars");
	eq(["Winter", "Autumn", "Fall", "Deepfrost", "Summer", "Nightfall", undefined].map(weatherFor), ["snow", "leaves", "leaves", "snow", undefined, undefined, undefined], "6.0 weather: by the season's name");
	const { isStruggling } = require("../src/index/slow");
	eq([Array(120).fill(16), Array(20).fill(100), [16, 16, 5000, 16], Array(100).fill(16).concat(Array(2).fill(80)), []].map(isStruggling), [false, true, false, false, false], "6.0 slow: only sustained slow frames count, not a sleeping window");
	const { bondsFor, chainBetween } = require("../src/index/bonds");
	const mk = (key: string, more: object = {}) => [key, { key, type: "person", cultures: [], causes: [], effects: [], places: [], residences: [], ...more }];
	const notes = new Map<string, any>([mk("a", { cultures: [{ ref: { key: "n" } }] }), mk("b"), mk("c"), mk("n", { type: "culture" }), mk("k", { type: "culture" }), mk("v", { type: "culture" }), mk("w", { type: "culture" }), mk("sword", { type: "object", holders: [{ ref: { key: "b" }, from: { start: 20 } }, { ref: { key: "a" }, from: { start: 10 } }] })] as [string, any][]);
	const world = { get: (k: string) => notes.get(k), all: () => [...notes.values()], relationsOf: new Map([["a", [{ kind: "enemies", ref: { key: "c" } }]], ["b", []]]), parentsOf: (k: string) => (k === "a" ? [{ key: "b" }] : []), children: (k: string) => (k === "b" ? ["a"] : []), partners: () => [], siblings: () => [] };
	const realm = { under: (k: string) => (k === "n" ? "k" : undefined), below: (k: string) => (k === "k" ? ["v"] : k === "v" ? ["w"] : []) };
	const show = (list: any[]) => list.map((b) => `${b.from}>${b.to} ${b.kind} ${b.step}`);
	eq(show(bondsFor(world, "a", { realm })), ["a>c enemy 0", "a>b family 0", "a>n nation 0", "n>k liege 1"], "6.0 bonds: a person's enemy, family, nation and its liege");
	eq(show(bondsFor(world, "k", { realm })), ["k>v vassal 0", "v>w vassal 1"], "6.0 bonds: vassals arrive a tier at a time");
	eq(show(bondsFor(world, "sword", {})), ["sword>a owner 0", "a>b owner 1"], "6.0 bonds: holders in order");
	eq(show(bondsFor(world, "a", { known: (k: string) => k !== "c" && k !== "n" })), ["a>b family 0"], "6.0 bonds: what the viewpoint doesn't know stays hidden");
	eq([chainBetween(world, "b", "c"), chainBetween(world, "b", "c", { known: (k: string) => k !== "a" })], [["b", "a", "c"], undefined], "6.0 bonds: shortest chain, never through the unknown");
	const across = buildPlayerExport([{ key: "c", name: "C", type: "event", importance: 3, body: "Open. %%\n## Seen by Players\nburied\n%%", props: {} }], null, { viewpoint: { kind: "players" } });
	eq(across.exported[0].body, "Open.", "6.0 playerexport: a comment across a telling's heading stays hidden");
	const shared = buildPlayerExport([{ key: "s", name: "Map", type: "event", importance: 3, body: "Shown.", props: { secret: true, "known-by": "players", canon: "rumour" } }], new Set(["s"]), { viewpoint: { kind: "players" } });
	eq([shared.exported.length, shared.exported[0]?.body], [1, "Shown."], "6.0 playerexport: a secret shared with players is kept, with no status tag");

	const { writtenRule } = require("../src/index/succession");
	eq(["female line", "matrilineal", "male-preference", "agnatic", "absolute", "youngest", "tanistry", "elected", "by arms", "", "female"].map(writtenRule), ["enatic", "enatic", "male-preference", "agnatic", "absolute", "ultimogeniture", "seniority", "elective", undefined, undefined, "enatic"], "6.0 succession: what a note writes");
	const { heirsBy } = require("../src/index/succession");
	const stranger = { key: "x", name: "Stranger", type: "person" };
	const lone = { get: (k: string) => (k === "x" ? stranger : { key: k, name: k }), all: () => [stranger], children: () => [], members: () => [] };
	eq([heirsBy({}, lone, "h", 10, "seniority", 5, "empty"), heirsBy({}, lone, "h", 10, "elective", 5)], [[], []], "6.0 succession: an empty or missing group has no heirs, never a stranger");

	const { clearsBar } = require("../src/index/canon");
	const note = { importance: 2, props: { canon: "rumour", perspectives: [{ by: "Elves", canon: "canon" }] } };
	eq([clearsBar(note, {}), clearsBar(note, { minImportance: 3 }), clearsBar(note, { minLegitimacy: 3 }), clearsBar(note, { minLegitimacy: 5, by: "Elves" })], [true, false, false, true], "6.0 filters: importance, certainty, the viewer's own verdict");

	const { perspectiveLines } = require("../src/index/perspectives");
	const told = perspectiveLines("---\ntype: event\n---\nPlain.\n## Seen by Elves\n```\n## Seen by Nobody\n```\n## After\nBoth.");
	eq([told.names, told.first, told.lines], [["Elves"], 4, [null, null, null, undefined, "Elves", "Elves", "Elves", "Elves", undefined, undefined]], "6.0 seen by: which account each line belongs to");

	const { partnerLine, linePartners } = require("../src/index/ties");
	eq([partnerLine({ person: "[[A]]", from: "1486-01-18", to: 1503 }), partnerLine({ person: "[[B]]", kind: "betrothed" }), partnerLine({ person: "[[C]]", to: "1503", reason: "death" }), partnerLine({ person: "[[D]]", from: "3 May, 1500" }), partnerLine({ person: "[[E]]", why: "x" })], ["[[A]] (1486-01-18 – 1503)", "[[B]] (betrothed)", "[[C]] (? – 1503, ended: death)", undefined, undefined], "6.0 partners: one readable line, or left as written");
	const front = { partners: [{ person: "[[Old]]" }, { person: "[[New]]" }], other: [{ person: "[[X]]" }] };
	eq([linePartners(front, ["partners"], new Set([JSON.stringify({ person: "[[Old]]" })])), front.partners, front.other], [1, [{ person: "[[Old]]" }, "[[New]]"], [{ person: "[[X]]" }]], "6.0 partners: only rows written now are rewritten");
	const { readTimedRefs } = require("../src/index/reader");
	const cal = new GregorianCalendar();
	const back = readTimedRefs([{ alias: "partners", value: ["[[A]] (1486-01-18 – 1503)", "[[C]] (? – 1503, ended: death)"] }], (n: string) => ({ key: n, name: n }), cal, ["partners"], []);
	eq(back.map((r: any) => [r.ref.name, !!r.from, !!r.to, r.reason]), [["A", true, true, undefined], ["C", false, true, "death"]], "6.0 partners: the line reads back with its dates");
	eq([partnerLine({ person: "[[A]]", kind: "annulled", from: "1509", to: "1533" }), readTimedRefs([{ alias: "partners", value: ["[[A]] (annulled, 1509 – 1533)"] }], (n: string) => ({ key: n, name: n }), cal, ["partners"], [])[0].kind], ["[[A]] (annulled, 1509 – 1533)", "annulled"], "6.0 partners: an annulled marriage keeps its kind");

	const { parseDate: rel, setDateAnchor } = require("../src/dates/parser");
	const coronation = rel("1533-06-01", cal);
	setDateAnchor((n: string) => (n === "Coronation" ? coronation : null));
	eq([rel("3 days after [[Coronation]]", cal).start - coronation.start, rel("1 week before [[Coronation|it]]", cal).start - coronation.start, rel("same day as [[Coronation]]", cal).start - coronation.start, rel("a year after [[Coronation]]", cal).start - coronation.start, rel("3 days after [[Nothing]]", cal)], [3, -7, 0, 365, null], "6.1 dependent dates: offsets from another note's date");

	const { hexCells, hexSteps } = require("../src/render/hex");
	eq([hexCells(100, 100, 50).length > 4, hexCells(100000, 100000, 2).length, hexSteps([[0, 0], [100, 0]], 50), hexSteps([[0, 0], [25, 43.3]], 50), hexSteps([[0, 0], [1, 1]], 50)], [true, 0, 2, 1, 0], "6.1 hex grid: cover, cap and steps");

	const { movePlotline, plotlinesOf } = require("../src/index/plotlines");
	eq([plotlinesOf(["[[Heist]]", "Heist", "War"]), movePlotline(["[[Heist]]", "War"], "Heist", "Love"), movePlotline("War", "War", ""), movePlotline(undefined, "", "War")], [["Heist", "War"], ["War", "Love"], undefined, "War"], "6.1 plotlines: read and move");
	setDateAnchor(undefined);

	const { encodeGif } = require("../src/render/gif");
	const red = [200, 0, 0, 255], blue = [0, 0, 200, 255];
	const gif = encodeGif([[...red, ...blue], [...blue, ...red]], 2, 1, 1200);
	eq([String.fromCharCode(...gif.slice(0, 6)), gif[6], gif[8], gif[gif.length - 1], gif.filter((_: number, i: number) => gif[i] === 0x21 && gif[i + 1] === 0xf9).length], ["GIF89a", 2, 1, 0x3b, 2], "6.0 gif: header, size, two frames, end");

}
console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
