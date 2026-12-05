# UniverseView wording guide (5.2)

Follow this when adding or changing anything a person reads: labels, menus, notices, tooltips, setting descriptions, empty states. One term per concept; if a word is missing here, add it here first.

## Terms

| Concept | Word | Not |
|---|---|---|
| The shared date every view looks at | **story clock** (the control); "the story clock's date" (its value) | set date, chosen date, the date every view shows |
| A named, saved story-clock date | **moment** ("Save this moment…", "Delete a moment…") | saved date, bookmark |
| How a group tells a note | **Seen by** (tab, chip, heading, key `perspectives:`); a group's entry is added with "Add a group" | perspective (in labels), "Add a perspective" |
| Diplomacy between groups at a date | **Diplomacy** (inspector card, map mode, map key, hover row) | Relations, Standing (as a heading) |
| Personal and other ties on a note | **Relationships** | Relations |
| Rumour, legend and other sureness levels | British spelling: rumour | rumor |
| Name of the ruled-country kind and the family kind | from the world setting: `realmWord()`, `realmsWord()`, `GROUP_KINDS.realm/house` | hard-coded realm, house, lord, vassal |
| The plugin's checks on notes | **Check UniverseView data**, with filters All, Errors, Warnings, Info, Place checks, Time checks | Notes (for the info level), Where things sit, Over time |
| One of the setting's words, renamed by the user | "Words of your own" (Settings, World setting) | |
| Error for text that is not a date | "Couldn't read that date." (notice); "Not a date yet" (live hint while typing) | "That date was not understood" |

## Rules

- **Sentence case** everywhere: first word and proper nouns only. Proper nouns (UniverseView, GEDCOM) stay as they are; follow the eslint rule otherwise, and put a quoted command name in lower case if the rule asks.
- **Buttons and menu verbs**: Save (keep something new or changed), Add (put an item in a list or a note), Remove (take an item out of a list or tie, nothing is destroyed), Delete (destroy a note, board, theme or moment the person made), Reset (back to the built-in state). "Forget" is not used.
- **Ellipsis** (single character …) on a menu item or button that opens a prompt or window before acting ("Set a date…"); none on one that acts at once ("Back to now"). Never three dots.
- **Punctuation**: setting descriptions and notices are sentences and end with a full stop; tooltips and menu items do not. No colon after a verb in a menu item ("Play event to event", not "Play: event to event").
- **Dates** always go through the vault's calendar (`formatDate`, `formatDay`, `formatSpan`, `parseDate`). Real-world times (when a note was edited) use the device's locale and are the only exception.
- **Cards** in the inspector: heading is a short noun phrase or question, sentence case, an icon from the lists below, a help tip (`helpTip`) for anything longer than a line, never an always-visible paragraph. Counts in brackets only on lists. Empty state: one muted line (`universeview-dash-muted`) saying what is missing, "No groups have told this note yet."
- **Icons**: one icon per concept. clock = story clock, handshake = Diplomacy, waypoints = Relationships, eye = Seen by, crown = Led by, scroll-text = Story, git-compare = What changed, landmark = Capital history, milestone = Timeline of this land, map-pin = Where they were, calendar-check = What happened (an event's card), land-plot = Change borders.
- **Controls**: one home each. The story clock chip sits in the toolbar's time slot; Undo history sits in the history slot; nothing is repeated in the options menu. Run `node dev/lint-css.mjs` after CSS changes.
- **World words**: any user-visible "realm", "house", "liege", "vassal", "county" must come from the setting pack (`settingWords`, `realmWord()`, `GROUP_KINDS`). `node dev/word-sweep.mjs` baseline may only go down. Module-level constants are read once at load, so build such text inside a function.

## Inspector card order and connections

One sequence for every kind of note (`ui/cardorder.ts`; a card places itself by its heading, or by `data-uv-phase`). The header (name, chips, where it sits, span, numbers, summary) always comes first.

1. **At the story clock's date**: Held by, Where were they?, Diplomacy, Occupied by.
2. **Story and what changed**: Story, What changed, What happened, Caused by, Led to, Part of, Battles, Lands changing hands, Lands occupied.
3. **Led by and history**: Led by, Holders over time, Capital history, Timeline of this land.
4. **Relations**: every other card: family, residences, members, branches, what answers to it, Lands lying inside, who was there.
5. **Connections**: Relationships, Knows about, Events.
6. **Notes**: Details.

Connections are grouped by what they connect to (`index/connections.ts`), in this order: People, Groups and nations (the setting pack's word for ruled countries: `Groups and ${realms}`), Places, Events, Other notes (also a note not made yet). A nation or group is never listed under People. The same helper groups the Library's "Relationships with ..." and "Links to ..." / "Linked from ..." lists. The Realms list is ordered by kind: independent groups, then what answers to each, then the lands lying inside it; a ruler is the holder shown under a title, never a row.

## Decisions made in 5.2

- Story clock: tooltip names it; "At a set date" is now "At the story clock's date" (Library options); notices and aria labels follow.
- Clock chip menu: "Save this moment…", "Delete a moment…" (was "Save this date…", "Forget a saved moment…"); "Play a year at a time", "Play event to event".
- Time checks tab replaces "Over time"; "Place checks" replaces "Where things sit"; "Info" replaces "Notes" (which clashed with notes).
- Inspector: card "Relations" is "Diplomacy"; Relationships uses a different icon from Diplomacy; Story and What changed no longer share an icon; the Seen by tab uses the same section head, help tip and empty state as the other tabs.
- Map key: "Standing" is "Diplomacy"; legend help and the Realms mode name read the world setting's word.
- Words of your own: "Leave a box empty to keep the setting's word."
- A story block preset "Perspectives…" reads "Seen by: each side tells it".
- An event's inspector card is "What happened" (Date, Kind, Who took part, Where, Lands moved), with a "Change borders…" button; the window's map picker is "Pick on map" with "N chosen", Done and Cancel.
