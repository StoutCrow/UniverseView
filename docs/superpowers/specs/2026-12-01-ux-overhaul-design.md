# UX overhaul: one place for each kind of thing, fewer steps for each task

Status: approved by Oli_G, 2026-12-01. **All three phases ship together in 5.1.0** (Oli_G, 2026-12-01), so 5.1.0 moves from ~2026-12-08 to about 2026-12-22 (estimate: phase 1 four days, phase 2 three to four, phase 3 five to seven, then two days of freeze, trailer re-render and release). Phase 3 gets its own short design when phase 1 is done; phase 2 is planned from phase 1's step counts.

## Why

Doing work in UniverseView feels clunky: many buttons, click, type, click, type more, to make a person, paint a land, make a society or design arms. 5.0 promised one central system (the dashboard) and fell a little short: things are organised partly by type (People, Societies, Places, Time) and partly by verb (the Tools tab: Write, Ask, Check, Tidy, Share), and making something happens in three different windows (the Quick creator, the New note window, the map's Create panel), none of them inside the type's own tab. The aim is the polish of professional tools: you always know where a thing lives, and common tasks take few steps.

## The plan, in three phases

1. **Reorganise (5.1.0).** Every big tab is a kind of thing, with the same sub-tabs in the same order. The Tools tab goes away: each tool moves to the type it is about. Duplicate tools merge into one entry. Count the steps of six common tasks as a baseline.
2. **Streamline (5.1.x, 5.2, one or two tasks per release, worst first).** Using the baseline, cut steps from each task: making a person, painting a land, making a society, designing arms or a flag, adding an event, adding a card to Home. Each gets measured again after.
3. **One shared way of making things (a release of its own, after phase 2).** A single creator for every type that replaces the Quick creator, the New note window and the map's Create panel: type a line, links and dates fill in as you type, keyboard first, opened in context (the + on a tree card makes a child already linked). Phase 2's findings shape it.

## Goals, non-goals, anti-goals

- **Goals (phase 1):** every action has one home, under the type it is about; every type tab reads the same way; nothing a user could do before becomes unreachable; a measured baseline for phase 2.
- **Non-goals (phase 1):** no new features, no new creator, no change to how notes are written, no restyling (the tool-panel look from 5.1 is reused as is).
- **Anti-goals:** losing saved state (tab order, hidden tabs, each view's saved options, Home's board); breaking hotkeys or command ids; a "Make" page that is just a second, worse copy of the Quick creator; more clicks to reach a tool than today.

## Constraints

- Saved ids never change: view types (`chronicle-*`), module ids, command/action ids (`quick-add`, `normalise-tags`…), embed names. `settings.hubOrder` and `settings.hubHidden` hold section ids: an id that no longer exists must be ignored, not crash or leave a gap.
- One source for each thing (CLAUDE.md): commands stay in `registerCommands`; views in `VIEWS` + `HUB_SECTIONS`; settings in `PAGES`.
- The "Actions…" picker, the quick menu and Obsidian's palette keep finding every action as today.
- 5.1.0 now ships with all three phases, about 2026-12-22. Phase 1 (with the toolbar layout and brief 7 inside it) is about four days of work.
- Follow unslop-design: start from the task, density over chrome, one accent for the current thing, a click answers at once.

## Approaches considered

- **A. Reorganise first, then streamline, then one creator** (picked by Oli_G, 2026-12-01). Low risk in a week, people find things at once, and each later fix is designed inside the structure it will live in.
- **B. Streamline the two worst tasks first, reorganise later.** Fewer clicks sooner, but fixes made before their home exists get redone.
- **C. Build the shared creator first.** The biggest gain, but too big for 5.1; it becomes phase 3.

## Phase 1 in detail (5.1.0)

### The type tabs

Each big tab keeps its views as today and gains one more sub-tab at the end, **Tools**, holding every action about that type as tiles (the shared `panelTile`, rows layout, in titled sections). Order in every tab: its views first, then Tools. Proposed homes (the builder may move an action where it plainly fits better, and says so):

| Tab | Views (unchanged) | Tools sub-tab: Make · Ask · Check |
|---|---|---|
| Home | Overview (with the board), Statistics | Make: New note, Quick creator, World settings · Check: How complete is the world? |
| People | Family tree (Relationships mode), Portraits | Make: New person, Add relatives, Suggest relationships, Name ideas · Ask: How are two people related?, Who knows what · Check: Find duplicates |
| Societies | Realms (Organisation mode), Heraldry, Languages | Make: New society, Coats of arms and flags (goes to the Heraldry page) · Ask: Line of succession |
| Places | Map | Make: New place, New map, Land palette · Check: Check borders |
| Time | Timeline (Lineage, Houses), Calendar (Today) | Make: New event, Story ideas · Ask: Why did this happen?, Convert a date · Check: Story continuity |
| Library | Browse (Table), Files panel | Check: Check data, Loose ends, Skipped notes, Text that disagrees, Smart reader · Tidy: Tidy tags and kinds, Detect types, Move into folder notes, Undo history, Rebuild index · Share: Export a website, Export a world book, Export GEDCOM, Import GEDCOM |

Calls made in the design (Claude, 2026-12-01; correct any):
- *World settings* sits under Home (it is about the whole world), not under Share.
- *Land palette* and *Check borders* are map tools today, not actions. Phase 1 adds two actions through `addCommand` (`land-palette`, `check-borders`, not in the palette) that open the map, on the last map used, and start the tool; the Places tiles run them. One source stays one source.
- *Coats of arms and flags* goes to the Heraldry page, where every society's shield is one click from the forge, rather than asking which society first.
- `dev/tests.ts` checks a dashboard text by the old id `tools-ask`: that test moves to an id that still exists.
| Settings | as today | — |

- The **Tools** big tab is removed from `HUB_SECTIONS`. Its five modules (`tools-write`…`tools-share`) go; their action lists move into each type's Tools sub-tab.
- A tab whose module is off still shows its Tools sub-tab only with the tools that work without it.
- "Make" tiles that open a creator pre-fill the type (New person opens the Quick creator set to person), as the + buttons already do.

### The same tools inside every view (Oli_G: "do both")

Each view's toolbar also gets a **Tools** button that opens a menu of that type's tools, the ones that fit the view first (the family tree: Add relatives, How are two people related?; the map: Land palette, Check borders). The menu and the Tools sub-tab are built from one list per type, so they never disagree.

### One toolbar layout for every view: same function, same spot

Toolbars are built by hand in each view today (`group()`, `spacer()` in `views/base.ts`). Phase 1 adds one shared helper that lays out fixed slots, left to right, and moves every view onto it. A view leaves a slot empty when it has nothing for it; the slot keeps its place, so buttons don't shift between views.

```
[ Mode ] [ Subject / search ] [ Time ]  ……  [ Tools ▾ ] [ Options ] [ ↶ ↷ ] [ − + ⤢ ] [ + New ] [ ⋯ ]
  what you look at              when            this type's    how it's    undo/   zoom and    make one   save, export,
  (modeSwitch, chips)           (slider/date)   tools          drawn        redo    fit         of these   settings
```

- **Mode**: the view's `modeSwitch` (Family tree ↔ Relationships, Timeline ↔ Lineage ↔ Houses…).
- **Subject / search**: whose tree, which map, find a place, filter; "Seen by" stays a chip here.
- **Time**: the time slider or the go-to-date control, where the view has one.
- **Tools**: the menu above. **Options**: the existing `optionsButton`. **Undo / redo**: only where a view edits (the map). **Zoom**: out, in, fit. **New**: makes the type this view shows, pre-filled from where you are. **⋯**: the existing More menu (save the view, export, this view's settings).
- The map toolbar overhaul (brief 7) is this layout applied to the map, so brief 7 is done as part of phase 1, not apart from it.

### More of the same order everywhere

- **Sub-tabs**: in every big tab, the views first, then Tools last, the same way round each time.
- **Right-click menus**, in one order on every view: Inspect · Open note · Open beside (the order already in use) · Make (add a relative, a land inside…) · Show in (other views) · Ask · Delete last, apart.
- **Each Tools page ends with a link** to that type's settings page (People → Notes & families, Places → Maps & realms…), so settings are one click from the work they change.
- **Keys** (proposal; only when focus is not in a text box): `N` New, `/` search, `T` Tools, `O` Options, `F` fit, `Ctrl+Z`/`Ctrl+Shift+Z` undo/redo where the view edits. Listed in the shortcuts window.

### One entry for the tag tools

*Normalise all tags*, *Fix kinds and tags*, *Standardise land tags* and *Tidy kinds and tags* become one tile, **Tidy tags and kinds**, which opens a small chooser (four tiles, each with one line on what it does) and then the existing window. No logic is merged in phase 1. The four action ids stay, so hotkeys and the Actions picker still reach each one directly.

### Step baseline

Count, in real Obsidian on the example vault, the clicks and the separate typing stops for: (1) a new person with two parents, (2) a new event in a war at a place, (3) painting a new land on an image map, (4) a new society (a house) with its arms, (5) renaming a realm from the map, (6) adding a card to Home. Write the counts in the notes vault (Hotfixes item 7, "Fewer clicks audit") as the baseline for phase 2. Count before the phase 1 change and after it.

### Done means

- Every action reachable before is reachable now (a test lists every id in the old Tools lists and checks each sits in exactly one type's Tools list).
- Every view's toolbar is built by the shared slot helper, and the same control sits in the same slot on every view (checked by reading each toolbar's slot order in the harness).
- The trailer (`dev/showcase/trailer-5.1.html`) still finds every control it drives (it clicks by class and label).
- Saved `hubOrder`/`hubHidden` holding `tools` load without errors or gaps (test).
- Checked in real Obsidian under 3–4 themes and at a phone width; tests, typecheck and lint pass; CHANGELOG 5.1.0 and the notes vault updated; installed.

## Pitfalls (read before building)

- **Saved state.** `settings.hubOrder`/`hubHidden` hold section ids, `settings.viewStates` each view's saved options, Home's board its cards by module id: none may break when the Tools section goes. Test with a settings object that still lists `tools`.
- **Dashboard text keys.** `hubText()` looks names up by id (`tools-ask` in `dev/tests.ts:251`); removed ids need their test moved, new Tools pages need their keys.
- **Embedded views.** Views also run inside the Home board and as embeds in notes (`embed`, `this.embedded` in `map.ts`). The slot helper must cope with a view drawn without a toolbar, or with a short one.
- **Phone widths.** A row of fixed slots overflows at 375 px. Empty slots take no width; below a width, Tools, Options and ⋯ fold into one menu. Check at 375 and 768 px.
- **Popout windows.** Menus and listeners use the element's document (`.doc`, `onEachDocument`), never a bare `document` (`src/ui/windows.ts`).
- **The trailer and the showcase** (`dev/showcase/`) click controls by class and label: keep the classes of moved controls, or update the scripts in the same commit.
- **Keys.** Single-letter keys must never fire while typing (inputs, textareas, contenteditable, the CodeMirror editor) or while a modal is open; Obsidian's own hotkeys win on a clash.
- **Modules off.** A type tab whose views are all off still exists if its Tools page has anything; a Tools tile whose module is off is hidden, not greyed.
- **One source.** New actions go through `addCommand`; the Tools lists name action ids only, never call view methods directly.

## Old design quirks to fix in the overhaul

Phase 1 (they are about organisation):
- **Four tag tools that look the same** (*Normalise all tags*, *Fix kinds and tags*, *Standardise land tags*, *Tidy kinds and tags*): one entry, above.
- **Toolbars built by hand in every view** (about a hundred builder calls across 15 views): the slot helper.
- **The picked-realm card overlaps the realm ranking panel** at the map's top left: the map's panels get fixed corners (ranking top left, picked card under it or top right, palette right, tool dock bottom).
- **Invented example names** (made-up people and battles) in code comments (`quickadd.ts`, `reader.ts`, `tidy.ts`, `main.ts`, `writing.ts`) and 23 places in `dev/tests.ts`, against the rule to use the Tudors or the United States. Swap them; no behaviour change.

Phase 2 (they are about steps):
- **Dropdowns where tiles or chips would be one click**: the realm form's Tier, Size and Level (`tagstandard.ts`), the Quick creator's *Add a tie*, the map tone picker.
- **The Library and the sidebar Files panel keep separate folders, search and selection** (same code, two states): one state.
- **Faint text in light mode** (#ababab on white) fails contrast.
- **Statistics and Portraits as separate pages** (pool items: fold Statistics into Home's board, Portraits into People).

Phase 3: the three creators (Quick creator, New note window, map Create panel) become one.

## Left to the builder

- The exact section labels inside each Tools sub-tab, and whether a tab with only one or two tools shows them inline under its views instead of as a sub-tab.
- How the chooser for the tag tools looks (it uses the tool panel).

## Phases 2 and 3 (outline only)

- **Phase 2** starts from the baseline counts, cuts the worst task first, one commit per task, and measures again. Likely moves: create in context (the + on tree cards and map lands), fewer required fields up front, keyboard to submit, sensible defaults from where you are.
- **Phase 3** designs the shared creator (its own design doc), replacing the three creators. Brief 8 (Languages page as tiles) waits until after phase 1 settles where Languages lives.
