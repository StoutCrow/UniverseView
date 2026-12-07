# Map toolbar and time: design (2026-12-06, waiting for Oli_G)

## What went wrong in the first pass

Tools were removed or folded away, and time only moved to a new place. The ask: keep every tool, organise
them well, add more, and rebuild how time works.

## 1. Toolbars: nothing removed

Everything that exists stays where it is. The mode rail's bars are **added** beside it and organised:

- Each mode has one bar along the bottom, in named groups, every tool visible as icon and word. A tool that
  needs a land is greyed until one is picked.
- Removing, folding away or shrinking anything needs Oli_G's yes (question 3).

### Every entry point and where it also lives in the bars

| Entry point today | Bar |
|---|---|
| Create: Place a pin, New place, Move pins; map menu: New place here, Put an existing place here | Pins |
| Create: Paint, Change borders; actions: Land palette, Change borders; card: Paint for it, Change borders | Paint |
| Create: Draw an area, Fill; pin menu: Paint or Fill a territory for this place | Paint (area) |
| Editor and card: Reshape (Edit borders), Simplify, Expand, Brush, Grow, New area, Fill; menu: Edit territory | Shape: Shape |
| Editor: Occupied, Dates, New borders | Shape: Over time |
| Editor: Split, New land; check fix: New land within | Shape: Lands |
| Editor: Delete; card: Delete this area; Delete key | Shape: Remove |
| Create and actions: Check borders (and its fixes: Close gap, Simplify, Trim, Untangle, Delete, Reshape) | Shape: Tidy |
| Create: Erase in a box; note menu: Erase in a box | Shape: Tidy |
| Create and editor: Route, Map notes; route menu: Edit this route, Draw another | Draw |
| Create: Land cover, Names, Markers; map menu: Marker here, Name here | Draw |
| Marker, name and note menus: edit, move, open | on the thing itself, unchanged |
| Create: From colours, From seats, Cover from colours, Find all like this, Coasts, Roads; editor: Import | Draw: Read the picture |
| Travel menu: Measure, Journey, Rings; map and pin menus: Measure from here, Plan a journey, How far | Travel |
| Card: Zoom in, Zoom out, Inspect, Open note; menu: Show X whole; double-click | Select |
| Options: Put pins in their lands, Only in a place, Compare; ⋯: Trace, Seen by, Time-lapse, Move all pins and areas | unchanged |
| Map menu: New event here, Copy position, Centre here | unchanged |
| Again | left end of every bar |
| Inspector's draw buttons; the editor on embedded maps | unchanged |

The bars render from one exported list of tool ids with homes; a test fails when an old tool has none.

### One key map

The editor binds R S E B G F X T C D while it is open, which hides the rail's R (Shape), D (Draw) and T
(Travel) and clashes with Paint's B F E. Proposed: mode letters always work; a tool's letter works only
inside its mode; the editor's letters move to Shape mode.

### Room on screen

Today the ranking, card, editor bar and date strip can all be up at once. Proposed: one bottom dock with the
time control on top of the mode's bar; the land's lanes show one row (Ruler) and open on a click; the bar
scrolls sideways in groups; under 800 px wide the tool names hide and the icons stay.

### New tools

- Merge two areas into one (`unionOutline` already does the geometry).
- Move a whole area.
- Smooth.
- Select several lands (Shift-click or box), then paint, move or date them together.
## 2. Time: auto-key painting

### What is clumsy today (read from the code)

- **No typed date.** `TimeSlider` is a 0–1000 range over the whole span: landing on 1803 is a fiddly drag.
- **A prompt per date.** Paint at a date runs `withEvent`, which opens "Name the event" (`TextPrompt`) for
  every new day. Occupy does the same.
- **Outlines over time are forms.** "New borders" is open the editor, New borders, type a date, submit, a
  700 ms wait, then Reshape. "Dates" is another form. Brush, Grow, Expand and Simplify ignore the date
  entirely, and a new area drawn at 1803 is saved with no `from:` (`saveShapes`), so it shows in every era.
- **Fuzzy text is lost.** `host.dayText` writes `formatDay(day)` at day precision: a typed "c. 1550" becomes
  a full day, and `eventsOn(day)` only finds events that start on that exact day.
- **Year handovers overlap.** `shapeDates` writes the same text as the old outline's `to:` and the new one's
  `from:`. `renderer.ts:396` hides an area only once `to.end < at`, so in 1803 both outlines draw.
- **Gap closing skips dated land.** `saveShapes` only welds to neighbours with no dates, so the more a world
  is dated, the less it closes gaps.
- **Rulers one at a time.** Each one is "Add a holder…", the picker, and a date (scrub or prompt).
- **Occupations never end or settle.** The only way to end one is to paint "for no one" with Occupy on.
  The only way to turn one into a gain is a second, separate stroke (another prompt). Occupied ground
  (`occupied-areas:`) always asks "from – to" in a prompt.

### The one idea: the clock is the pen

This is the animator's auto-key model. **When the clock has a date, every edit is written from that date, into
one visible current change. With no date, edits fix the drawing in every era.** No new property and no new
note type: only who writes the dates changes, from the writer to the tool.

The bar at the foot of the map (the strip `ModeHost` already has) holds, left to right:

1. **Date box**: type any text the calendar reads ("1803", "c. 1550", "spring 1846"). The clock keeps the typed
   text with the day, so the text is what gets written. `,` and `.` go to the previous and next change.
2. **Scrubber with ticks**: one tick per change day (`mapChangeDays`). With a land picked, only its changes;
   with a war picked, its battles and occupations too. Play steps from tick to tick. The old even play and
   speeds stay, in the ⋯ menu.
3. **Pen chip**: "From 1803 · into ‹Louisiana to United States›". Click the name to rename the event, or
   pick another event on that day. "All time" clears the clock. Alt held during one stroke flips the pen to
   "fix in every era" for that stroke.
4. **War chip** (only when a war is picked): "In ‹Mexican–American War›" · Make peace here.

What each action writes when the clock is set. Each stroke is one `undoGroup`, so Undo also removes an event
note made for it (`openStep.created`, already done in `borderwrite.ts`).

| Action | Writes | Reuses |
|---|---|---|
| Paint a land (Paint mode) | a row in `transfers:` on the current change's event | `planPaint`, `changeRows`, `writeBorderChange` |
| First stroke on a new day | a new event, named by `changeTitle`, `date:` = typed text, with no prompt | `writeBorderChange` |
| Occupy stroke | a row in `occupied:` on the picked war's note, else on the current change | `mergeOccupied` |
| Occupy "for no one" | ends those rows at the date | `endOccupied` |
| Shape tools (Reshape, Brush, Grow, Expand, Simplify, Fill) | edits the outline that applies then. If it started earlier, it is forked first: the old one gets `to:`, the copy gets `from:` | `shapeDates` + `saveShapes` |
| New area / Paint an area | the area with `from:` = the date | `saveShapes` |
| Delete an area | `to:` = the date (it ends). "In every era" deletes, as today | `shapeDates` |
| Occupied tool | `occupied-areas:` with `from:` = the date. No prompt; the end comes from peace or the lane | `saveFront` |
| Add a holder | `holders:` from the date | `addReign` |

The explicit tools stay as shortcuts and fine control: Dates, New borders, Occupied, Change borders, and
the holder lane.

**Two rules that make it safe:**
- **Handover.** An outline whose `to:` text equals a sibling outline's `from:` text ends the day before that
  sibling starts. This is the same handover as `reignProblems`, in a pure `outlinesAt(areas, day)` that the
  renderer and `saveShapes`'s gap welding both use. Welding uses "applies on that day", not "has no dates".
- **Fork on save, never on tool start.** A cancelled Reshape leaves no copy.

### Walkthrough 1: a land grows over three eras (the United States, 1783, 1803, 1848)

| | Today | New |
|---|---|---|
| Outline drawn by hand | Draw area, then open the editor, Dates, type 1783, Save. Each later era: open the editor, New borders, type a date, submit, wait, Reshape, finish. About 14 clicks, 3 forms. 1803 and 1848 draw two outlines at once | Type 1783, draw the area (it gets `from: 1783`). Type 1803, then Brush or Expand. Type 1848, then Brush. 3 typed dates and strokes, 0 forms |
| States as lands (Paint) | Drag the slider near 1803, P, pick the holder, stroke, then "Name the event" with typing and Enter. ×3 | Type 1803, stroke: the event "Louisiana to United States" is made and shown on the pen chip. ×3, 0 prompts |
| Checking it | Scrub and look | `.` jumps tick to tick. The Outline lane shows 1783 · 1803 · 1848 as bars whose ends drag |

### Walkthrough 2: a line of rulers (Henry VII 1485 … Elizabeth I 1558, on England)

- **Today:** pick England, drag to near 1485, "Add a holder…", the picker, choose. ×5: about 15 clicks and 5
  drags, or a date prompt each time if no clock is set.
- **New, two ways (the old way stays):**
  - **"Add a line…"**: one box, one "1509 Henry VIII" per line. Pure `parseReignList(text, read)` gives
    rows, folded through `addReign` and written in the short form by `writeReigns`. Names with no note yet
    become links. 3 clicks for any number of rulers.
  - **"Next"** at the end of the open reign: it offers `lineOfSuccession(holder, end)[0]` from the current
    holder's death, and one click accepts. Off when no family is recorded.
- Gaps and overlaps (`reignProblems`) get one-click fixes: "Stretch the one before" and "Hand over here"
  (both `moveEnd`).

### Walkthrough 3: a war, its occupations and the peace (Mexican–American War, 1846–1848)

- **Pick the war**: its inspector's "Play on the map" (`playWar`, kept), or the war chip. The scrubber
  ticks battles (`battlesOf`) and the start and end of each occupation (`occupationsByLand`). Play walks
  battle to battle. The War paint mode and the battle swords (`drawWars`) are unchanged.
- **Occupy:** type 1846, P, switch Occupy on, stroke over California. The row goes on the war note, so with
  no `to:` it lasts until the war's end (`occupationDays` already does this). Occupied ground: the
  Occupied tool, then draw. Its `from:` is the date, with no prompt. Today: the same strokes, plus a
  name-the-event prompt per date and a from–to prompt per occupied area.
- **Make peace here** (type 1848, then the war chip): one sheet lists every occupation running that day
  (`occupationsAt`). Each one is **Keep** (it becomes a gain) or **Give back**, defaulting to Keep for the
  winner (`victorOf`). One undo step writes:
  - for kept lands, a `transfers:` row on the peace event (`changeRows`, `mergeTransfers`);
  - for all of them, `endOccupied` at the date;
  - for each occupied area, `to:` the date, and for kept ones also a dated territory (`saveTerritory`,
    `from:` the date).
  
  Today this has no tool: the writer paints each land twice, once to end the occupation and once to
  transfer it.

### The land's lanes (as the draft, built on the pen)

Held by · Belongs to · Outline · Occupied. Each lane shows bars with draggable ends (`moveEnd`, generalised
from reigns to any dated row), and a tick on the scrubber for each change. Alt moves one end alone. The lanes
are read from the picked land only.

## 3. Performance

- Scrubbing redraws only when the day crosses a change.
- The lanes are built from one read of the picked land, not the whole index.
- Measure on the generated 500-land vault before and after.

## Order of work (each slice is a separate commit; node tests first)

1. **The pen** (the biggest felt difference: it removes every prompt from dated paint and occupy).
   - `StoryClock` keeps `{ day, text }`. Pure `clockText(clock, day)` returns the typed text when the day
     matches, else `formatDay`. `host.dayText` uses it.
   - Pure `nextChange(days, at, dir)`, built on `timeStep`.
   - Pure `changeEventFor(eventsOnDay, remembered, day)`: which event a stroke goes into, or "make one".
   - The strip gets the date box, ticks, `,` `.` and the pen chip. `withEvent` stops prompting.
   - Tests: fuzzy text round trip ("c. 1550" stays), prev/next at the ends and between ticks, reusing the
     event on that day, and a new event name from `changeTitle`.
2. **Key outlines.**
   - New `src/index/outlines.ts`, pure: `outlinesAt(areas, day)` (with the handover rule) and
     `outlineEdit(areas, n, day, text)` ("edit in place" or "fork": the rows to write).
   - The renderer and `saveShapes`'s gap welding use `outlinesAt`. Every Shape tool's save forks inside its
     `undoGroup`. New areas get `from:`, and Delete at a date ends the area.
   - Tests: no overlap in the handover year, a fork keeps the old `to:`, editing an outline that already
     starts that day doesn't fork, no fork with no date, and welding to dated neighbours.
3. **Rulers.**
   - Pure `parseReignList(text, read)` and `nextHeir(graph, holder, end)` (wraps `lineOfSuccession`).
   - "Add a line…", "Next", and the gap and overlap fixes in `holderlane.ts`.
   - Tests: mixed line forms, unknown names, short form written back, no heir means no button.
4. **Wars and peace.**
   - Pure `warTicks(battles, occupations)` and `peacePlan(running, day, choices)`, which returns the
     `transfers:` rows, `endOccupied` targets and area ends.
   - The war chip, occupations written on the war note, `askFrontDates` skipped when the clock is set, and
     the "Make peace here" sheet.
   - Tests: Keep and Give back, the default from `victorOf`, an occupation already ended before the peace,
     and occupied areas.
5. **Lanes**: Belongs to, Outline and Occupied, beside Held by.
   - Pure `laneRows(entity, events)`, from one read of the picked land.
   - `moveEnd` generalised to any `ROW_FORMATS` row and to area `from:`/`to:`.
   - Tests: dragging a shared end moves both, Alt moves one.
6. **Mode bars**, with the home table and its test (section 1).
7. **New tools**: Merge, Move area, Smooth, Select several. Onion skin: hold `O` to see the outline from the
   previous tick, dashed, from `outlinesAt(day - 1)`.

Performance (section 3) is measured after slices 1 and 2 on the 500-land vault. `outlinesAt` replaces a filter
that already runs, so it should cost nothing extra.

## Questions for Oli_G

1. With the clock set, should every edit be dated from that day (proposed: the pen, with Alt for "fix in every
   era" and "All time" one click away), or should it ask each time?
2. Which tools do you want that are not listed under "New tools"?
3. Once the bars work, may the editor panel, the Create panel and the card be merged into them, or do all stay?
4. Should occupations painted while a war is picked go on the war note, so that they end with the war unless
   ended sooner (proposed)?
5. All new words in the bar ("From", "Make peace here", "Keep", "Give back") go through `settingWords`. Do you
   want other wording for a non-medieval world?
