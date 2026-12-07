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
## 2. Time: one control

One bar at the foot of the map, the only date control on it.

- **Scrubber with ticks.** A tick on every day the map changes (`mapChangeDays`); with a land picked, only
  that land's changes. Clicking a tick goes there.
- **Previous and next change** buttons (and `,` `.` keys). **Play** goes from change to change, not day by day.
- **Type a date** in the bar: any text the calendar reads.
- **Maybe dates.** A "c. 1200" date draws striped, and the land reads "maybe" on those days (`dates/at.ts`).

### The land's timeline

Picking a land opens lanes under the scrubber, one row each:

| Lane | Shows | Edits write |
|---|---|---|
| Held by (the setting's word for ruler) | reigns and succession, gaps and overlaps | `holders:`, `title-holders:`, `succession:` |
| Belongs to | what it was under (the setting's word) | `transfers:` on events |
| Outline | each outline and when it applies: how it grew and shrank | the area's dates |
| Occupied | who held it by force | `occupied:` |

- Drag an end to move a date; drag between two bars moves both. Alt moves one.
- Click an empty stretch to add. Delete removes. Each edit is one undo step.
- A gap offers "Nobody ruled" or "Stretch the one before". An overlap offers "Hand over here".

### Painting over time

- With a date set, a stroke writes the change at that date. The bar says what will be written before you
  paint: "From 1550: Wales to England".
- **Key outline:** in Shape with a date set, reshaping makes a new outline from that date automatically
  instead of changing the old one. A switch, "Change the old outline", does the other.
- **Compare:** hold a key to see the outline before this date as a dashed line (onion skin).

## 3. Performance

- Scrubbing redraws only when the day crosses a change.
- The lanes are built from one read of the picked land, not the whole index.
- Measure on the generated 500-land vault before and after.

## Order of work

1. Time bar: ticks, previous/next, typed date, play by change.
2. Land timeline lanes (Ruler, Belongs to, Outline, Occupied).
3. Key outlines and onion skin.
4. Mode bars with the home table and its test.
5. New tools.

## Questions for Oli_G

1. Should reshaping at a date make a new outline by default (proposed), or ask each time?
2. Which tools do you want that are not listed under "New tools"?
3. Once the bars work, may the editor panel, the Create panel and the card be merged into them, or do all stay?
