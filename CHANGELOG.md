# Changelog

What changed in each version of UniverseView. The [README](README.md) describes every feature in full.

**Which versions are out**: every version with a date is published on GitHub. A version marked *internal build* or *development build* is installed for testing and not released yet; planned versions are not listed here.

**The eras**: versions 1 to 4 built the plugin itself. The 5 line is about functions and seeing the worlds you have: 5.0 overhauled the functions, 5.1 brings styles, themes and the way you work together into one workspace, 5.2 adds worldbuilding (successions, diplomacy, fog of war), and later 5.x versions fix things and add smaller features. The 6 line starts with storytelling; looks and making a world from nothing come after.

## 6.0.0 — not released yet

Storytelling, point-of-view lore, continuity checking, external importers, and smoother navigation.

### Maps, dates and stories

- **French.** Every setting, action and dashboard tab that can be translated now is (a French speaker has yet to proofread it). Other screens are still in English.
- **A new welcome trailer** for 6.0, shown once after the update.
- **Plot grid.** A scene or chapter note can name its `plotline:`. *Plot grid…* (in *Actions…*, and a button under story order on the Timeline) lays chapters down the side and plotlines across as tracks; drag a scene card, or right-click it, and the note's properties are updated.
- **Maps inside maps.** Right-click a place → *Map inside this place…* to give it a map of its own (a castle's floors, a city in a region). *Go inside* opens it, and a button on that map leads back out.
- **Hex grid on your own maps.** *Map options → Hex grid and scale…* sets a map's hex width and scale; measuring then counts hexes beside the distance and travel days.
- **Dates that follow other dates.** Write `date: 3 days after [[Coronation]]` (or weeks, months, years, before, or *same day as*) in a note's properties. Move the coronation and it moves too. A loop of dates is reported as unreadable.

### Finishing what was promised

- **Seen by sections switch as you read.** In reading view and the Library's note card, a row of buttons picks whose account of the note you see; without a pick it is the note's own text. Previewing as players shows only theirs.
- **Partners read as plain lines** in Obsidian's Properties panel, such as `[[Anne]] (spouse, 1533 – 1536)`. New partners are written that way; old ones are still read and stay as they are until you run *Write partners as readable lines in properties* (Undo puts them back).
- **Reshaping detailed borders** no longer stalls when you let go of a corner.
- **Time-lapse as a GIF**, saved beside the video and the pictures.

### Running a table

- **Preview as players** (Tools, or a command): timeline, calendar, family tree, organisation, relationships, map and secret blocks show only what players know, until switched off. Other views say they are not filtered.
- **Reveal to players** on a secret or draft note's right-click menu, with a wax seal breaking.
- The player-safe copy now lists what it leaves out, and why, before writing.
- The continuity report has the same one-click fixes as Check data.
- **Meanwhile…** on a dated note's right-click menu: what else happened within a year.

### Motion

Family tree and organisation chart cards glide when the layout changes; the map rings a place it flies to; on the story clock's date, family tree cards for the unborn are faint and the dead are greyed; the history reader turns each era in like a page. All follow the motion setting and reduced motion.

Also: a family line lights up person by person on hover; a crown drops when the story clock passes someone's taking a seat; timeline bars grow in when the view opens; new cards and pins stamp into place; swords clash over a battle on its date; clouds part where players learn of a place; land just lost by a fallen realm cracks and greys; overview numbers count up; board cards tilt while dragged; a candle-lit edge while previewing as players; dots flowing along a traced journey; and, if you turn on **Seasons over the map**, snow in winter and leaves in autumn of the date shown. The moving layers cost one element each, rest while the map moves and are not drawn with motion off.

Small touches: buttons press the way your theme’s button style would (stamps slam, pills squash, glass swells), undo and redo turn, the eye blinks when the viewpoint changes, timeline matches flash, the clock's date rolls, a fixed problem folds away, a copied link ticks, inspector fields glow when changed, unfolded branches slide, pins lift under the pointer, empty views' icons drift once and switches pop.

**Tie lines.** Rest the pointer on a person to see family, allies, enemies, rivals, nation and house; on a realm, its liege, vassals tier by tier, wars and alliances; on a battle, its sides; on an event, its causes and effects; on a place, who was born, lived or died there; on a thing with holders, who held it in order. Hold Shift on a second one for the shortest chain between the two. Each kind has its own colour; the lines grow out, a bead runs along them and what they reach is tagged. In the Files panel each kind of tie gets its own rail beside the names, with a tag on every row it reaches and a count on a closed folder. Lines follow the story clock and Seen by, and can be turned off in the settings.

In UniverseView's Files panel: a folder's icon tips as it opens, new notes stamp in, renamed ones light up, deleted ones fold away, a dragged row lifts and the folder under it breathes, revealing a note sweeps a light to it, counts roll up or down, secret notes wear a wax dot that cracks when revealed, and the story clock's greying eases.

**Animations on or off** (Tools, a command, or the settings) stops all motion at once. If views run slowly, UniverseView offers to turn it off, with "Dismiss and don't show again".

- **History reader** (`Ctrl+P` / Tools → *History reader*). Dwarf Fortress-style chronological chronicle grouped by era, filtered by Viewpoint, Legitimacy, and Importance, with Markdown export.
- **Continuity report** (`Ctrl+P` / Tools → *Continuity report*). Unified contradiction checker with severity filters, search, and Markdown export.
- **Overhauled "Seen by" & Fog of war.** Unified Viewpoint (`Omniscient`, `Players`, `Person`, `Culture`, `Faith`, `Realm`), `secret:` / `known-from-day:` / `known-by:` frontmatter controls, and `## Seen by <X>` multi-perspective note sections.
- **Legitimacy & Importance layers.** Added a `Propaganda` level alongside per-perspective legitimacy overrides, plus shared 1–5 importance tiers across views.
- **Importers.** One import window for Azgaar FMG JSON, Watabou city GeoJSON and Wikidata SPARQL JSON.
- **Player-safe copy** (Tools → *Export a player-safe copy*). One Markdown file for players, a group or a person, without secrets, comments, other sides' accounts or the names of notes they don't get. Read it through before you send it.
- **More succession laws.** Daughters before sons, youngest child first, oldest of the house, and elected, beside the three from before.
- **Seen by and filters in more views.** Calendar, Family tree and Organisation chart can be seen by a viewpoint (the Inspector's Seen by tab sets whose telling notes show). Timeline, Calendar and map pins filter by how sure a note is; Calendar and map pins by importance too.
- **UX & Speed.** Damped wheel zoom on Timeline and trees, 34 px desktop toolbar targets, surfaced Tools entries, and incremental map label and territory caching.

### Every view gone over

Planned as 5.4, released here. The same tools, laid out so they are easier to read and use. No note format changes.

- **Organisation chart.** Ties between two societies are drawn once, a realm with many small branches lays them out in a grid, Fit shows the whole chart, and a strip under it says what the lines mean.
- **Heraldry** has the same toolbar as the other views, with a name filter. In the arms window the layers are a plain list, each button under the shield says what it does, and there is a Cancel.
- **Board and Home.** Long names take two lines, dates line up on the right, timelines open fitted to their events, and every count uses the same rule.
- **Family tree** opens at a readable size on the person's own family, keeps the generation names in view, and shows later marriages as brackets. A tree inside a note opens whole when it fits.
- **Lineage and Houses.** A name that doesn't fit its bar sits beside it instead of being cut. Groups with no dates wait under "Not dated yet". Houses are larger, and a double-click opens one.
- **Map.** The mode that is on shows its name, the plates at the bottom left are small and side by side, and on a narrow map the date plate is one row until you open its slider. Every Shape tool is in one of five short groups, so the list no longer scrolls, and Paint says why Occupation is off.
- **Large worlds are faster on the map.** Moving the date redraws only the pins that change and keeps unchanged territories, occupation overlays, ended outlines, and tier labels in place instead of rebuilding them. In a test world of 500 lands and 1,000 pins a date step took about a quarter of the time, and opening the map less than half.
- **Realm names stay readable above pins** while pins underneath stay clickable.
- **Map touch controls.** Buttons, rail items, mode icons, legend toggles, land window actions, and pin tap areas now meet 44 px tap targets on touch screens, and a long press on the map opens its context menu.
- **Organisation chart.** "Unfold all branches" also opens folded top-level places.
- **Inspector Edit tab.** Fields line up at full width in a compact vertical stack with less dead space and no horizontal overflow at 300 px.
- **Land window.** It has its own date box, its buttons have words, and holders are a list with their dates; the draggable bars are under "Drag on a timeline".
- **Timeline.** Labels no longer run over each other, the grid fills the height, and the hover card opens beside the item instead of on it.
- **Connections.** Names stay the same size and off each other at any zoom, each kind of link has its own line, and the key at the bottom switches kinds on and off.
- **Calendar and Today.** Names take two lines on days with room, the buttons for the world's today are in Options, and Today's cards are only as tall as what they hold.
- **Library, Files and Table.** The counts are one row, the date bar is slim until a date is set, and problems are listed once for each note. Files that aren't notes are hidden until you ask for them in Options. In the Table, creatures have their own list, long names no longer cover the next column, and a fade shows there is more to the right.
- **Societies.** Rows are two lines at most, places nobody holds are under "Lands and regions", and the list keeps its place when you fold a row.
- **Statistics.** The charts are drawn at their real size, start at zero and mark the clock's date.
- **Blocks in notes.** A timeline is as tall as its rows, the zoom buttons no longer cover events, and a block that couldn't find its note repairs itself once the note exists.
- **Tools page and windows.** Tools are one-line tiles in rows. Every window has its buttons in the same place. New note shows the folder once, and Detect types no longer offers Apply with nothing picked.
- **Inspector and hover cards.** Linked notes stand in even columns with their dates always shown, nothing is said twice, children and siblings are in birth order, and "+N more" opens in place. A hover card closes when you change tab; creatures have a paw print.
- **Settings.** Seven short tabs instead of tabs inside tabs, every setting in one place, and a search on every tab that also finds modules and themes. A globe marks what each world can set for itself, and a reset that clears several things says which and asks first.
- **Narrow panes.** The toolbar's buttons fill each row, so it takes two or three rows instead of four or five, and the map's date plate keeps its Play button inside.
- **No more black bar above the tabs.** With the Block tab style (Woodcut and others), a style meant for tabs inside a note also reached the whole window, pushing it down and giving it a scrollbar.
- **The side panel's time slider fills in.** Built before the notes were read, it stayed blank; it now follows your dates.
- **Time slider labels count by era.** Each era starts at 1 and labels round years from there (1000 C.E., not 1001), BCE years included, and the end labels stay inside the bar.
- **Cut-off event names show in full on hover** in the Overview and Board lists.
- **Timelines open on the story.** Bars still running to today no longer stretch the opening view over centuries (Timeline and Lineage).
- **Toolbars stay on one row longer.** The pickers give up width first, and a map's name shows in full when there is room.
- **Maps with many places read clearly.** A name hidden for lack of room no longer comes back over its neighbours after the next move.
- **Charts open readable.** The Organisation chart starts at a larger zoom, and Organisation and Houses start at their top.
- **Narrow windows.** At a glance tiles wrap evenly and the card grows to hold them; in lists, a date or type drops under a long name instead of cutting it.
- **Hover cards** keep a year-only date as written ("927", not "1 January 927"), line up "Held by", and close when the page changes or a window opens.
- **One clock in every view.** Every date control (the toolbar's clock, a time bar's date, the map's plate) opens the same menu: set a date, jump between events, play, step, saved moments. The step (day to decade) is one choice for all of them, and "No date" is the one word for no date. Playing from the menu or from a bar never runs twice.
- **The same toolbar everywhere.** Tools, Options, undo, redo, zoom and New stay together at the right end of every view and never split across the toolbar. The Map's zoom buttons are in the toolbar like the other views (on the map itself only in embeds and boards). Every view has an Options button; the Board's layout lock is in it and its board actions are under Tools.
- **Tools menus in one order.** Make, Design, Ask, Check, Tidy, Share in every view; "Settings for this view" only in Options; no tool listed twice. The Map's mode dropdown and Travel submenu are gone from Options and Tools (the modes are on the plate; its tools stay in the rail).
- **The same clicks everywhere.** Click picks, double-click opens the note, Alt+click inspects, right-click has the view's own action (centre the tree, focus the graph, put at the top of the chart). In embeds one click opens.
- **Names and buttons.** The graph view is "Connections", the Home page "Overview", the side panel "Files panel". Prompts say what they do (Rename, Create, Show) instead of OK. The welcome window's button says Continue when the tour follows.
- **Small fixes.** The Change hands window no longer opens with its help showing; New note boxes line up with less empty space; names stay readable in dark Library rows; branch lines no longer strike through names in Houses; the duplicate "Open dashboard to the right" action is gone; the dashboard tab says Home.

## 5.3.1 — 2026-12-12

New borders between two dates, events that repeat in more ways, eclipses and named ages, every Settings page open again, map edits made in quick succession kept, and a round of smaller fixes from a second check of the code.

- **Events that come round again.** `repeat:` now takes `every 4 years`, `every other month`, `fortnightly`, `daily`, `every full moon` (of any moon) and more, and `lasts: 3 days` for an event that runs on. Old `repeat: yearly`, `monthly` and `weekly` notes work as before, and an event on the 29th, 30th or 31st now also shows in shorter months (on their last day). The New note window and the editor have **Repeats** and **Lasts** for events.
- **What older notes will notice.** `repeat: true` means yearly; a bare number in `duration:` is not a number of days (use `lasts:`); age and era notes show as bands rather than calendar chips, and one with only a start runs until the next age.
- **Map tools use the usual windows.** A new land, culture or faith from the painter, the dates of occupied ground, a new holder's date and moving a place from a date are asked in the same window as the other map tools, with each date checked as you type.
- **More ways to repeat.** Several weekdays (`every Monday and Thursday`, `weekends`), the nth of a month (`second Tuesday of every month`, `last Friday of November`), a set number of times (`times: 6`), days left out (`skip:`) and extra days (`also:`). Your calendar's own day names work.
- **Events dated only to a month or a year** are listed above the month (*This month*, *This year*) and counted on the year view, instead of missing.
- **Eclipses** are total or partial, named as such, and the day panel shows the next one. Nights when all your moons are full or new together are marked, and sky events (comets, meteor showers, conjunctions…) get their own mark.
- **Moon days line up**: a moon's full, new and quarter days, its eclipses and events that repeat with it now all fall on the day its exact moment falls in.
- **Ages beyond the current era.** Notes of type `age`, `era` or `epoch`, or events of kind `golden age`, `dark age` and similar, name a stretch of history, for the whole world or for one society. They show in the calendar, as timeline bands (a start alone lasts until that society's next age), on the society's page and in the clock's tooltip.
- **Era themes by age, with an end.** An age note's `theme:` changes the look while the clock is in that age, and an era theme row in Settings can have an end date.

- **Borders between two dates.** *New borders* has an optional **To** date: the land takes the new shape from one date to the other, and the old borders come back after it. Each stretch is listed in the land window and can be edited on its own.
- **New borders keeps to your From date.** With the time slider on a later year, saving the reshaped outline split the new stretch at the slider's year. The slider now moves to From.
- **Settings open again.** Every page of UniverseView's Settings tab (Common, Look & cards, Notes & families…) said it "couldn't open here": the built-in note-type icons were copied before they existed, so the icon rows had nothing to draw. The pages draw again, and the type icons you choose in Views & panels are used again.
- **Quick map edits all stay.** Two edits to the same land in quick succession (the peace tool, Simplify all, Grow to neighbours, a brush stroke right after another) could write the second over the first. Edits now start from the note as it is written, and keep any other keys on an area, areas with too few points, and areas whose map isn't found, as they were.
- **Names that aren't dates stay whole**: "Gate to the North" and "Charles (the Bold)" are no longer cut at "to" or the bracket.
- **Move this place from a date** adds to a `moves:` list instead of replacing it.
- **Forget this relative** also clears a single link (`father: "[[Name]]"`), not only one in a list.
- **Ages** count the birthday itself as a year on.
- **Calendars**: a leap rule whose exception isn't a multiple of it ("every 4, except every 6") now adds up the same everywhere.
- **Hover cards in popout windows** open, fit the window and close on Escape, a scroll or a click there.
- **Keyboard**: icon buttons and the time bar's arrows and play button can be reached with Tab and pressed with Enter or Space.
- **Recently edited keeps the type readable**: a long name is cut first ("Mary Tudor, …  Person", not "Per…").
- **World setting cards line up**: the picked card's text sat lower than the cards beside it.
- Smaller fixes: GEDCOM export works with surnames that have brackets or dots; Merge societies can't make the society twice; turning off Hand-drawn edges takes the wobble off at once; an edit that changed nothing keeps Redo; an embedded block shows one error, not many; UniverseView's phone layout no longer touches other plugins' maps. Built against Obsidian 1.16.

## 5.3.0 — 2026-12-12

Fixes and polish: a full check of the plugin's code, views and words, everything it found put right, and with it one field list for making and editing notes, one land window, and creatures and objects on the map.

### Tips behind a "?"
- **Long explanations wait behind a "?".** Hover the mark for the text. Settings sections, a few windows (GEDCOM import, Merge societies, Remove empty properties, Undo history, Shortcuts, Smart reader) and some dashboard notes now show only a short label.

### One field list for making and editing
- **One field list.** Every field of every kind of note (person, event, place, society, object, map) now comes from one list, with the property it writes and its "?" help. The New note window, the inspector's edit tab and the quick edit all draw their fields from it, with the same boxes, and the New note window writes them the same way as the inspector. Places now get founding and abandonment dates there, and events a kind.
- **Settings in one place.** Obsidian's Community plugins page for UniverseView now holds one button that opens UniverseView's own Settings tab in the dashboard, where every setting, page and module switch lives with its own search. Settings buttons in views open it there too.
- **Emblems for any note.** The New note window and the inspector show a note's emblems in tabs, Coat of arms, Flag and Logo, for every type, with "Shown in small" to pick which one stands for it on cards, pins and hover cards (written as `shown-emblem:`). The Heraldry page gains a Logos tab.
- **The same boxes in the Library.** The Library's About card asks dates, importance and colour with the inspector's boxes, and writes each when you leave it. A colour left as it is shows the one it has from its type or group, with Default to go back to it. A date written as a span reads out in full ("7 June 1520 – 24 June 1520"), and an event shorter than a year says how many days it lasted instead of "0 years".
- **Era themes no longer make the theme menu look broken**: while an era's theme is showing, the menu says so, and picking another theme says it's saved for after the era.
- **The Library's Basics card shows the type's own fields** (gender, occupation, a society's kind fields, your custom fields…), the same list and boxes as the inspector and the New note window. A button by "Details" picks which fields show for every note of that type, in the Library, the inspector and the New note window alike.
- **Note pages in the Library are arranged per type**: hide, move and resize a person's cards without changing a place's. Each type starts as a copy of the shared layout; while customising, the bar says it is the type's own and offers Reset to shared layout.
- **Connections has a New button** at the end of its toolbar, like the other views.
- **Ties written on either side count**: a place's `contains:` puts those places inside it, and a society's `members:` makes those people members, for the realm tree, the map and every view, as if each had written it on its own note.
- **The map's options use your world's words** (Realm, Country, Polity…) for realms, their tiers and ranking.
- **Creatures and objects on the map**: the map's "People and things at this date" switch now also pins creatures (where they live, when nothing else says where they are) and objects (where their journey has them: kept somewhere or carried). Objects are square dots, creatures have a cut corner.
- **The Calendar's toolbar follows the other views**: on the left what you look at (world, Month/Week/Year/Coming up), one options button, then zoom out and in (week, month, year) and Back to today, then New event. The Today chip in the calendar's own header is gone from the view (calendars on a board keep it).
- **Faint text is readable in light mode**, in every theme: it takes the theme's muted colour (Obsidian's own faint grey and several themes' were under 4.5:1 contrast).
- **How a society descends**: next to Descends from, a new field says whether it continues its parent (the old one ended; it takes over the lands and vassals from its date) or splits off (the parent goes on, and the child answers to it until it becomes independent). Two parents it continues make a merger. Left blank, UniverseView guesses from the dates and shows the guess with a Confirm button, in the inspector and the Library. The realm tree, the map, Lineage, Houses and Connections follow it; Lineage and Connections say "continues as" or "branch of".
- **Land forms check more**: New borders refuses a date before the area begins or after it ends; Delete only offers End when the story clock is after the area begins; a new or split-off land's name can't hold characters a file name can't.
- **One set of land tools.** The Shape panel, the inspector's Borders card, right-click and Check borders now use the same names, icons and tips, from one list. Each Shape tool has a key, shown on its tip, that works while Shape is the mode: R reshape, S simplify, X split, K cut into lands, G grow, L expand, B brush, E erase, A new area, F fill, M move area, C check borders (B, F, L and E match Paint). Each key can be changed, with a reset per tool, in Settings (Drawing, Shape tool keys) or the Map shortcut keys window; the tips show the key in force. Right-click on an area and the inspector's Shape tools open the Shape panel on it; Reshape from the inspector or Check borders starts reshaping inside it.
- **The forge does everything Armoria does.** Charges can be stretched, placed over the edge, behind or around the shield, drawn in layers and given their own outline; ordinaries take an outline and its width; the whole design can be zoomed; and a field, division or ordinary can be semy (strewn with any charge).
- **Logos on the Heraldry page** open a picture picker, or draw one in the forge (saved as a picture and linked as the note's logo).
- **One creator.** The old Quick creator form is gone; its sentence box lives on at the top of the New note window, several lines still make several notes, and the Quick creator command and hotkey open the New note window as before.
- **The inspector gains what only the creator had.** Its edit tab now also asks a person's gender, occupation, other names, birth and death places, homes and children; an event's leaders and start and end places; a society's independence, species, lifespan and logo; a place's terrain; an object's holders and where it is kept; and every note's picture. The boxes are the creator's own, each with its "?".
- **Place, region or ruled land, said plainly.** Choosing a kind in the New note window shows one line saying what it is: a place is one spot (a pin), a region an area of land on the map that can hold places, a realm a society that rules land, with ranks and rulers over time. The "?" beside it compares all three, in the world's own words (Country in a modern world).
- **Fixed: a date read as a founder.** In the inspector, a society's `founded:` date also showed as a "Founded" relationship with the year as a link; a property another row edits is no longer read as a relationship.
- **Fields of your own.** "Add a field" in the New note window (More about it) and the inspector (Other properties) gives every note of that type a field of your own: a name and a box (text, number, date, words, links, a picture, a colour), written as its own property, for every note of a type or only one kind of it (a house, say). Under it, "Found in your notes" offers the properties several notes of that type already use that no field asks; one click adopts one. Manage them all in Settings, Notes & families, Fields of your own.

### Territory: one window, and changed, ended, deleted
- **One land window.** The inspector's Borders card, the right-click menu, the Delete key and the Shape panel now use the same forms and the same tool names as the land window (Split, Occupied, New land, New borders, End, Dates, Delete).
- **Changed, ended, deleted.** *New borders* changes a land from a date (the old borders stay in the history). *End* makes it stop existing from a date (hidden after, kept before). *Delete* removes the area for good, with its history, and says so; Undo puts it back. Delete used to quietly End when the story clock was set; now it always deletes.
- **Area list.** The land window lists every area of the land on this map, with its dates and whether it is drawn now, not drawn yet, or ended.
- **Ended areas leave a ghost.** With Ghost borders on, an area that ended within the "changed lately" window and that no newer outline replaces shows as a faint outline, like a land that just changed hands.
- **Delete asks when the story clock is set.** Delete then offers End first (gone from the clock's date, kept in the history), so a Delete that meant "ended" does not erase the past.
- **Change hands.** "Change borders" is now "Change hands" everywhere (the window, the form, the command, the map panels, the inspector): it moves lands to a new holder from a date. The form says "Belongs after to" and explains New borders and End. The window's sub-title says "ruled by" for the holder.
- **Nation roll-up.** A nation's History tab and inspector card list its lands changing hands ("1476: gained Kent from Wessex (conquest)"), each linked.
### Flags over time
- **`flags:` is drawn.** A realm's flag now follows the date: the `flags:` row that applies on the day (written like `names:`, for example `1707: "[[Union Flag]]"`, or a link to an image) names a note whose flag (else arms) design is shown, or an image. With no row for the day, its own flag shows, as before. The map, hover card, inspector and cards follow the story clock.

### Heraldry settings
- **Where heraldry shows.** Settings, Realms and tiers, Coats of arms and flags: switches for heraldry on the map and on cards and icons, with the explanation behind a ? tip.

### Heraldry on any note
- **Any note can have heraldry.** People, events, items and places show their own arms (else flag) wherever a society's do. Commands: Design arms for this note, Design a flag for this note.
- **Heraldry on the note.** A note with arms or a flag shows them small among its header buttons (so they never cover the properties or a long title, on phones too); click them to open the forge. Switch it under Settings, Show on notes; the map and card switches redraw every view at once.

### One home for map tools
- **The map toolbar's Create menu is gone.** It listed the same tools as the rail's Shape, Paint, Draw, Pins and Travel panels. The rail is the one place; the toolbar keeps a New place button like every other view.

### One home for land tools, heraldry for any note
- **The land window no longer repeats the Shape tools.** It shows the areas, Holders and History, with a Shape tools button that opens the rail's Shape panel on that land.
- **The Heraldry page covers any note.** Its galleries list every note that has arms or a flag, grouped by type, and a button designs one for any other note.

### Houses: continues as, and branch of
- **A house that carries on another is drawn as a continuation.** In Houses, Lineage, Connections and the Org chart (Dynasties), a house whose predecessor ended (or that writes `predecessors:` / `successors:` / `inherits:`) shows a solid line titled "X continues as Y", apart from a cadet branch of a house that goes on. Two predecessors (a merger) draw both links.

### Successors, offshoots and vassals
- **Successor or offshoot.** A realm that carries on from one that ended (written `predecessors:` / `successors:`, or a `parent-cultures:` parent that had ended before it began) answers to nobody above what it replaced and takes over that realm's liege and vassals on its start date; the inspector says "taken over from what it replaced". Two predecessors make a merger. A parent that goes on is an offshoot and stays over its child. On the map, an ended realm's land with none of the successor's own drawn is shown in the successor's colour. Houses and the family-line views do not use this yet: they still read every `parent-cultures:` link as a branch.
- **What passes on.** A successor's `inherits:` list (`lands`, `vassals`) says what it takes over; without it, everything. A predecessor counts as gone from the day its successor took over, even with no end date of its own.
- **Ranks over time.** `ranks:` (Duchy until 1065, Kingdom from 1066) sets a realm's tier on the day you view, written like `names:`.
- **Peoples are not realms.** A culture, race, language or faith with land drawn on the map is an area of the map, not a realm, unless the note says `sovereign: true` (or gives a tier such as Kingdom). A culture sits inside its race as an area. `sovereign: false` makes anything an area.
- **A name never decides what something is.** "House of…", "Church of…" and the like no longer make a note a house, faith or order; its kind and tags do.
- **Capital history only for realms.** A language, faith or house no longer shows a capital, in the inspector or on the map.
- **The inspector's Relationships list shows both sides** of every tie: what the note says and what other notes say about it.
- **A lord's vassals count.** `vassals:` on a lord, and `overlord:`, `suzerain:`, `sovereign:` or `liege-lord:` on a vassal, now place it under that lord, including dated entries; when two notes disagree the conflicts report shows both.
- **A ended society no longer stands over the one descended from it.**

### Tools and the time bar
- **One Tools tab.** The six Tools pages (one per type tab) are now a single **Tools** tab on the dashboard: every tool in Make, Ask, Check, Tidy and Share, each naming its area, with a search box. A view's Tools menu keeps that view's own tools and ends with **All tools…**.
- **A new time bar.** One bar everywhere (map, Relationships, Organisation and the file tree): the date is the switch, arrows jump to the previous or next change, and behind the slider a bar for each stretch shows how much starts then, with round years underneath that thin out on a narrow bar.
- **The time bar in the file tree.** The Library and the Files panel have the bar at the top. It moves the same story clock as the other views: what is over is dimmed, what has not begun is whited out, and the rows change without rebuilding the tree.

### Shortcuts and names
- **Suggested shortcuts work for every view.** With *Suggested shortcuts* on, Ctrl+Alt (⌘⌥ on a Mac) and a letter opens each view, and Ctrl+Alt+Shift+Z opens the undo history. Since 2.4 the view shortcuts were promised but never set. Calendar is now **A** and Today **W**, so no view clashes with a command.
- **Hints name the shortcut you really have**, or none: buttons and tips no longer say Ctrl+Alt+Z when no shortcut is set, and say Cmd on a Mac.
- **Views are called the same thing everywhere**: a command, a ribbon button, a tab and a menu all say Library, Relationships, Lineage, Organisation, Today. The right-click *Show in* menu said Dashboard but opened the Library; it says Library now, and so does a folder's menu.
- **One word for the same button**: every fit button reads *Fit everything*; *Show on the map*, *Show on the timeline* and *Open beside* read the same in every menu and card.
- **A person's initials** are the same letters in the hover card and the family tree.
- **The Actions list** shows plain names (no *UniverseView:* in front of some), no longer lists itself, and is in A to Z order.
- **Obsidian's settings window has a Modules page** like the dashboard's, and a page no longer shows its own name twice.
- **Two tag tools had nearly the same name**: the one that renames or merges is now *Rename or merge kinds and tags*. The four tag tools sit two by two.
- **The layout menus** say *Tree* instead of repeating the button beside them (*Family tree*, *Chart*). *GEDCOM* is written in capitals.

### Layout
- **The calendar's Month and Coming up pages are redrawn.** The month fills the pane, single-day events are a dot and a name (only events lasting days keep a coloured band), *+N more* opens the day, and in a narrow pane the month is a list of days. Coming up groups by month, lists a long event once with its dates, and says so when nothing is due. Anniversaries name what they are again (they had lost the name). Rows on the Today page open with Enter.
- **A Note module on Home is cards, arranged per type.** For a note UniverseView knows, the Note module shows Facts, Life at a glance (people) and the note's own text as cards; the grid button in its header lets you hide, move and resize them, and each type (a person's, a place's…) keeps its own arrangement, starting from the shared one, with *Reset to shared layout* as in the Library. A plain note with no type still shows just its text.
- **The title under the tab follows the page** you are on in the dashboard and on a board.
- **In a narrow pane** the dashboard's side menu folds to icons, so graphs, the map's time box and the timeline's last year stay in view.
- **Charts open fitted to what they show**: the timeline leaves out one very long open bar when it would squash everything else; graphs centre once their pane has a size; the Realms chart opens readable from the top (*Fit everything* still shows all of it); the houses chart fills its pane.
- **Names don't sit on each other**: graph labels get room; on the map a count badge sits left of its dot and a name that runs under another pin's marker waits until there's room; a society bar's name goes after the bar when name and dates don't both fit inside; a house's box takes in its longest name.
- **Toolbars stay on one row longer**: in a medium-width pane the filter boxes shrink first, so a lone button doesn't wrap onto a row of its own.
- **Statistics charts count in round steps** (0, 2, 4, 6) and mark round years.
- **The calendar opens** on the story clock's date or the latest event, not on this month in a world that ended centuries ago.
- **The family tree starts** on the person with the most family when no person is open.
- **Smaller things**: the Library's opening line is in the normal font; the inspector's open tab keeps its whole name; a timeline card's zoom buttons sit under its years; realm icons read in dark themes; the borders window waits before saying a land is needed; *1 note* is singular; the data check says which notes it leaves out.
- **A title and its holder count from either side**: a person's ruler role (`realm: "[[Kingdom of England]] (king, 1509 – 1547)"`; king, queen, ruler, monarch, emperor, president and the like) makes them a holder of that title for those dates, in the realm tree, the map's holder lane, reigns, leadership and succession. What the title's own note says wins, and nothing is written into your notes.
- **A realm's `capital:` or `seat:` leads the place**: a place with no leader of its own is led through the realm that names it.
- **A capital says whose it is**: a place that a realm names as its `capital:` or `seat:` shows "Capital of" with the realm linked, in the inspector and on its hover card, with the dates written there.
- **A realm's `capital:` is in its Capital history** (and the map draws the realm's ties from it), with the dates written there. A place given as both `capital:` and `seat:` is listed once, and an event's `capital:` still counts only as a move.
- **The Societies chart opens fitted**: it fills the width and starts at the top, and in a pane too narrow to read it whole it opens on its first card instead of a slice from the middle. *Fit everything* still shows all of it.
- **Rename and Delete note in every note menu.** Right-click a note in any view (timeline, map, trees, lists, the Library) for Rename… (links follow) and Delete note… (asks first, goes to the trash); Undo puts either back, as in the file tree.
- **Enter creates from the Name box** of the New note window, as it does from the sentence box (not while typing with an input method).
- **"Nothing matches" in the Library offers New note named …** with what you searched for, opening the New note window with that name filled in.
- **Undo and Redo in every view's toolbar**, not only the Map's and the Library's, in the same place, with what they would undo or redo in their tips.
- **The Note module can follow the open note**: turn on "Follow the open note" in its options and it shows whichever note you open, without redrawing the rest of the board.
- **Card layouts stay in step**: two Note modules (or Library pages) showing the same type take a hidden, moved or resized card at once.

### Fixes
- **Undo covers more**: bulk tools, moving notes and merging can be undone, and merging relinks every note that pointed at the old one.
- **Drags work in popout windows**, and fewer changes rebuild a whole view.
- **The map** stops drawing itself once it is closed, and Leaflet's styles only touch UniverseView's maps.
- **Organisation cards**: a ruler from the realm above shows as *Answers to*, not as each sub-realm's own ruler.
- **Lineage** lists the realms that stand alone; lands under another realm get rows only when you ask (*Rows for lands under another*).
- **Suggest a type** works on the one note you asked from.
- **Dialogs** put Cancel first and the main button last, and the family tree import and *What changed* windows take UniverseView's colours like the rest.
- **Typing in Japanese, Chinese or Korean**: Enter no longer submits a box while you are still choosing a word.
- **A switch for "Offer to move people who die"**, a setting that had none.
- **A note named by a link to a heading** (`[[Name#Section]]`) is found like any other link.
- **From the 5.1 trailer**: the time switch has its own icon (it shared undo history's), the realm ranking shows whole names, heraldry groups get room and forge layer names wrap.
- **Theme cards animate again**, and the website export escapes text in its search.
- **The calendar's Week shows the month you turned to**, not this week in the real world, and is named by its first day ("Week of 27 June 1588"); its arrows say week.
- **The calendar's Coming up follows its arrows**: turning the month lists from that month, and it opens on the world's dates instead of an empty "next 120 days".
- **The season beside the calendar's month** is the season of the page on show, not of today.
- **Week columns name each day's own weekday**, so a week that starts on a festival day no longer labels it with the first weekday.
- **Short weekday names stay apart**: a calendar whose days share a start ("Day 1", "Day 2"…) shows 1, 2… in narrow columns instead of "Day" seven times; Week columns switch to short names when narrow too.
- **A calendar in a note or on a board, in a narrow pane**, lists its days at the same height as the Calendar view's, and the Week view's days are no longer 260px tall each there.
- **The calendar's Week fills the pane's height**, like the month.
- **The calendar's day panel** writes long day counts with separators ("184,998 days ago").
- **A board's Note module with no note chosen** has a Choose a note button that opens its options.
- **Deleting a board asks first**, and removing a module from a board shows a notice that puts it back when clicked.
- **The New note window** puts the cursor in Name when you press Create without one, and the Create button's tip names its shortcut.
- **Up and Down in the narrow calendar list** move one day.
- **Enter in the Tools tab's search** runs the first tool shown.
- **Lineage on a phone**: the mark key no longer sits on the kind chips when they wrap to two rows.
- **The map's time plate on a phone** spans the top in two rows instead of a 25px-wide column over the map, with Play and Year inside it.
- **The Houses chart in a narrow pane** opens readable at its left edge, to pan across, instead of shrunk to fit.
- **Clickable notices** (put a module back, redo, move back) work wherever you click them, not only on their text.

### Under the hood
- Dead code and about 40 unused styles removed; helpers that were written two to seven times now have one copy.
- The README and the site describe the note blocks (`uv-tabs`, `uv-when`, `uv-know`, `uv-dated`, `uv-doc`, `uv-quote`, `uv-folder`), the right-click menu as it is, and the install from Community plugins.
- Releases: `npm version` makes bare tags and *UV x.y.z* titles; CI runs the lint too; third-party notices name the bundled versions. Design notes no longer live in the public repository.

## 5.2.1 — 2026-12-08

### Fixes
- **Plugin review fixes.** The place style window sets its colours through Obsidian's own style helper instead of writing styles directly, an unused import is gone, and one piece of text follows sentence case. Nothing changes in how the plugin looks or works.

## 5.2.0 — 2026-12-07

### A calmer map, a better time bar, and speed
- **The map's controls sit in its corners**, like a strategy game: the land window top left (tabs for Borders, Holders and History), the story clock top right, the border-problem count top centre, the ranking and key folded bottom left, and the map modes as icons bottom right. They follow your theme and the map's tone (ink or parchment).
- **The time bar steps by Day, Week, Month, Year or Decade.** Play moves one step at a time (a year by default) instead of crossing all of history in sixteen seconds, scrolling over the bar steps forward or back, and a heat strip behind it shows where events cluster. On the map it shows even with the clock folded, and the date box grows to fit long dates.
- **One Erase tool** in the land window, with two modes: a brush, or a lasso round the land to take out. The box eraser is now *Erase in a box*.
- **Realm flags** sit over the middle of the whole realm, not over its biggest land.
- **Faster maps.** The grain texture is drawn once in a small tile instead of a noise filter over every land (zooming in no longer gets slower the closer you go); big map images are cut into pieces in a background worker, so the map no longer freezes for a moment after you stop moving it; textures and shadows are dropped while the map moves; and the border check and image cutting wait while you pan, zoom or paint.
- **Tidier pages.** One tooltip per button (no second system tooltip), the Societies switch reads *List* and *Chart*, and each Tools page sets its sections side by side.
- **Fixes.** The map's time bar spans your whole history again when the map opens before your notes have loaded (it had fallen back to a single year).

### Era themes and finished requests
- **Border change lines are readable in Properties.** They are now written as "Land (from A to B)"; the old form still reads. *Tidy border change lines in properties* (Actions…) rewrites the old ones.
- **Painting has sounds** and **occupation has three looks** (stripes, tint, heavy edge), both set in the Paint panel.
- **Houses, Cultures and Faiths by smallest areas** also take the ruler of the realm above where a land says nothing of its own.
- **Moving a huge map** no longer stutters while its picture is still being prepared.
- **Story clock:** playing and Next event work before a date is set; the date box shows an example. **New note:** Guided shows only for kinds that have it.
- **Calendar joins the timeline's switch** (Events, Lineage, Houses, Calendar), in one Time tab. Today opens from the sunrise button on the calendar.
- **Culture and faith maps by smallest areas.** Each land is striped by how much of its people each culture or faith is (everyone, most, about half, some, a few), and the key says roughly how many people that is where populations are given. Options → Coloured by switches back to colouring by who rules.
- **Paint cultures and faiths.** In the Cultures or Faiths map mode, the Paint tool paints people instead of holders. With a date set, the change is kept in the land’s history and written into an event.
- **Eclipses.** Moons can have an eclipse cycle; the real Moon’s eclipses are built in. They show in the calendar.
- **Sky layer on the timeline** (off by default): seasons, moon quarters and eclipses.
- **Era themes.** Give a period of your history its own theme (Settings → Look & cards → Theme & colours → Era themes). The look follows the story clock and your own theme is left as it is.
- **Time-lapse video.** The map's time-lapse now saves a video beside the pictures, and names the events under each date.
- **Family trees in the website export**, on a page of their own.
- **Check data** also warns about a parent too old at a birth (over 55 for a woman, over 80 otherwise).
- **Seen by** on the timeline follows the story clock: only what they had learned by then.

### Painting the map over time
- **One rail of modes on the map** (Select V, Paint P, Shape R, Draw D, Pins N, Travel T), beside the Create panel and the territory editor.
- **More map tools.** Take in a neighbouring area, move a whole area, smooth its corners, delete all of a land's areas, gather several lands with Ctrl+Shift-click and change them together, and hold O (or Before) to see the outlines as they stood. A second occupation of a land now keeps the record of the first, and an area deleted at a date ends the day before it.
- **Fixes.** A second dated change to a shape builds on the first instead of the old outline; the territory editor follows the change; the map picker is no longer empty after starting Obsidian; bracket buttons in toolbars read as [ ].
- **Cut into lands** (several cuts, then name each piece), **hold Space and drag** to move the map while any tool is running, a **Read the picture** window, a **border problems** mark on maps with up to 150 areas, and **Shape mode** and **Paint lands to it** in the inspector's Borders card. Tool bars no longer hide behind the date strip.
- **Your own map keys.** The keyboard button under the modes (or the action "Map shortcut keys") changes the key for each mode, the change steps and the earlier outlines.
- **Type a date and paint.** The date strip takes any date as you write it ("c. 1550") and keeps your words, marks every change along the slider, and steps between changes with the arrows or , and . . Painting at a date no longer asks you to name an event: it goes into the event on that day, or a new one.
- **Outlines follow the date.** With a date set, reshaping, brushing, growing or filling a land starts a new outline from that date and the old one ends there; a new area starts then, and deleting ends it. "Every era" on the date strip (or Alt) changes every era instead. An outline that ends the year the next begins no longer draws twice that year.
- **A line of holders at once.** "Add a line…" under the map takes one holder per line with the date each took over ("1509 Henry VIII"); "Next" offers the first in line from the family tree when the last one died; a gap or overlap between two is closed with one click.
- **Wars on the date strip, and making peace.** In Paint, pick the war going on at the date: occupations you paint go on the war's note (they last until it ends), the strip marks its battles and occupations, and "Make peace here…" ends every occupation still running, each land kept by its occupier (written as a change of hands) or given back. Occupied ground drawn at a date no longer asks for dates; "Play on the map" picks its war for Paint.
- **A land's story under the map.** Below its holders, a picked land shows what it belonged to over time, its outlines on this map and its occupations, on one scale. Drag an outline's or an occupation's end to move it (a shared end moves both; Alt moves one); click a bar to go to its start.
- **Paint lands over time.** Give lands to a holder at the story clock's date, or with no date, with brush, bucket, lasso, eraser, eyedropper and an occupation switch. One stroke is one undo.
- **Who held it, as bars under the map.** Pick a land or group, drag the start or end of each holder, add or remove one; gaps and overlaps are warned about.

### Guided windows
- **New person, event, place and group (guided).** One question at a time, with Back and Next, progress dots and a live box showing what will be written. Enter moves on, Esc cancels. Skipped when they do not apply: Plain story has no realms or lands changing hands. An event starts at the story clock's date and can write `transfers:`. Found in the command list, the New note window (Guided) and Home.

### Realm tree, connections and inspector order
- **The Realms list is an outline by kind:** independent groups first, then what answers to each, then the lands lying inside it, with a count on every row, the holder as a line under the name (never a row), the kind's icon from the setting pack, folding, a filter, arrow keys (Right opens, Left folds, Enter picks) and the story clock's date, which it follows and shows ("As at ..."); lands not yet founded or already ended on that date are dimmed.
- **Connections are grouped by what they connect to:** People, Groups and nations (the setting's word), Places, Events, then other notes. A nation or group is never listed under People. The inspector's Relationships card and the Library's relationship and link lists use the same helper.
- **The inspector's cards come in one order for every kind of note:** at the story clock's date, story and what changed, led by and history, relations, connections, notes. The wording guide has the list.

### Change borders and events
- **Capital moves are written, not guessed.** An event's `moves-capital:` (also `capital:` or `seat:`) names the new capital; the Event guide and Change borders write it. A name or kind with capital, seat or relocate (or the setting's capital word) still counts when it is missing.
- **Lines between realms.** The Diplomacy and War map modes draw thin lines between realm centres: allied solid, rivals dashed, at war crossed, with a Lines switch in the modes bar and a key. War mode also thickens the border between lands on opposing sides.
- **Pick on map.** Change borders has a Pick on map button: the window steps aside, you click lands on the open map (a bar shows how many are chosen, a second click takes one out), and Done brings the window back with them chosen. A land selected on the map has a Change borders button in its panel, and the Change borders action starts with it chosen.
- **Undo of a change that made a new event removes the note whole** (it goes to the trash), and Redo makes it again. A save that fails halfway leaves no half-made note.
- **An event's inspector has a What happened card:** date, kind, who took part, where, the lands moved (from to) and a Change borders button for that event.
- **The guided windows' progress dots are buttons** with labels, and Left and Right walk the steps. The Guided menu on Home is a plain popover that works by touch.
### Relations over time
- **A group's inspector has a "Relations at <date>" card.** For each other group it says how they stand on the story clock's date (allied, at war, rivals, at peace), worked out from `allies:`, `enemies:` and `rivals:` rows and from the `sides:` of wars, with a short timeline of when it changed and a link to the war it came from. A war that ended with nothing after it reads as peace. The words come from the world setting.
- **A tie's `label` is an opinion.** "wary of" or "owes a debt to" shows beside the standing, as plain text. There are no numbers or scores.
- Two wars between the same groups are now two ties, not one.

### Where things sit
- **One fixed order decides what a land or group answers to.** A written `under:` (or a group's `liege:`) comes first, then a dated transfer, then *located in* a realm, a belonging tag, the folder note, and last location, allegiance and parent cultures. The old scoring is gone.
- **A group's `liege:` now counts.** It puts the group under that realm in the realm tree (it used to be ignored). The New group form writes `under:` for a realm and `liege:` only for a person.
- **Dated transfers decide who holds a land on any day.** The latest transfer on or before the day wins; before the first one the land stays with its own parent; with no date, the latest state counts, so no date means now.
- **The inspector says where it came from.** *Ruled under* shows the source, with a **Keep** button that writes a worked-out parent as `under:` (one undo step).
- **Check data has a "Where things sit" tab** that lists lands whose sources disagree ("answers to A, but its folder says B").
- **A district now ranks below a city**, level with settlements. The Modern tier-name preset calls tier 5 "Borough"; vaults already using the old Modern names keep them.

### Maps, time and history
- **A map modes bar** picks what colours the map: realms, titles, houses, cultures, faiths, and two new ones. **Diplomacy** tints every group by how it stands with the one you pick, and **War** tints the groups at war in a colour for each side, both at the story clock's date.
- **A Time checks tab** in Check data lists what your dates say about each other over time, next to the checks it already had.
- **Saved moments**: save a day on the story clock under a name ("the coronation") and jump back to it later.
- **Led by, capital history and Timeline of this land**: an event's inspector has a **Led by** row (`lead:`), and a land's has its capitals over time and a timeline of what changed in it.

### Settings and words
- **A setting gallery**: the world setting is picked from cards instead of a drop-down.
- **Plain story** is a world setting with no ranks or territories; the realm options stay hidden and your saved values are kept.
- **Words of your own**: rename any word of the world setting for this vault (house to clan, say); an empty box keeps the setting's word.
- **Each setting has its own Realms word and size names** (Companies, Kingdoms; what your world calls each size).
- **Dim unsure notes** is a switch: rumours, drafts, legends and questionable notes fade on the timeline and the map.
- **A wording guide** says which word to use where, so help, notices and labels agree.
- Action names that use the Realms word (such as "Open realms and groups") follow the setting at once, without a reload.

### Faster
- **The map redraws only what changed.** Each land is kept and rebuilt only when its shape, roughening or tool changes; scrubbing the time slider redraws only on days when something changes; several saved notes give one refresh; the realm ranking is worked out after the map is drawn. On a test vault of 500 lands, opening is about three times faster and a scrub step about three times faster.

### Settings
- **Search all settings** in the dashboard's Settings tabs, and a new first page, **Common**, with the settings changed most (theme, colours, motion, sounds, calendar, hover cards).
- **"Settings for this view…"** in a view's options menu opens the dashboard's own Settings tab on that view's page when the view is shown there (the Portraits page has it too), and Obsidian's settings window otherwise. The family tree's link opens the Views page.
- **Obsidian's own settings search finds every row** again, including the folded Motion, Sounds, Fonts and Roundness rows.
- **Dashboard settings pages open faster**: a page no longer builds the Common rows it doesn't show.

### Smoother
- **Inspector tabs no longer move when you switch**: in a narrow panel every tab gets the same width, so the tab under the pointer stays put.

### For people who build it
- A `UV_TIMING` build flag with timing spans and counters (off in release builds), `dev/bench.ts` and a generated 500-land test vault (`dev/gen-vault.mjs`).
- `src/main.ts` is split into `src/plugin/*.ts` and `src/render/map.ts` into `src/render/map/`, with no change in behaviour.
- A dev-only dependency (cross-spawn) is updated for a Dependabot alert.

## 5.1.3 — 2026-12-02

- **The welcome video is the new 5.1 trailer** (45 seconds, remade for the 5.1 look), shown once, on a first install and after this update. *Skip* closes it and a tick turns it off for good; the *Watch the trailer* action plays it again.

## 5.1.2 — 2026-12-02

### Smoother
- **Switching tabs no longer flickers.** A click inside a big tab leaves the side rail alone, the page you leave goes at once and the new one fades in (it used to cross-fade through half opacity), and entrance animations no longer blur.
- **The dashboard builds its pages only when you pause**, so it stops stuttering while you click around in the first minute.
- **The map is smoother to pan and zoom**: the drop shadows on realm edges, flags and territories are drawn again once the map stops moving.

### Fixed
- **Toolbar icons line up** in every button look (Woodcut's stamp look pushed icon chips off-centre and squeezed the "9/11" count): every toolbar icon is the same size, centred in the same box.
- **Garbled text such as "Add…" shown as "Addâ€¦"** in the New note window (placeholders, Name forms, Custom…) is fixed.
- **Coats of arms and flags can be found again.** They are optional and start switched off, which hid the forge with no hint; *Coats of arms and flags* is now always in the Tools tab and switches them on when you open it.

### New
- **Heraldry finish**: light direction, light strength and outline width and colour for every shield and flag (exports keep the standard finish). A Finish tab in the forge, a Heraldry finish window and a sun button on the Heraldry page. New tools: *Heraldry finish*, *Export all arms and flags*, *Realm flags* and *House arms*.

### For people who build it
- `npm run lint` and the install script also check the CSS for `:has`, multicolumn properties and `!important`.

## 5.1.1 — 2026-12-01

A hotfix that clears the warnings the Obsidian directory review found in 5.1.0. Nothing changes in how UniverseView looks or works.

### Fixed
- An unnecessary type assertion in the coats-of-arms code is gone.
- The Create panel and tool tiles use `gap` instead of `column-gap`, and the map's Create panel no longer uses the slow `:has` selector (the view gets a class while the panel is open).

### For people who build it
- `npm run lint` and the install script now also check the CSS for `:has`, multicolumn properties and `!important`, and eslint warns on unnecessary type assertions, so the review's warnings show up before publishing.

## 5.1.0 — 2026-12-01

### Find everything by type
- **Every big tab is one kind of thing, with its tools.** People, Societies, Places, Time, Library and Home each end with a **Tools** sub-tab: what you can make, ask and check about that type, as tiles (New person, Add relatives, How are two people related?, Land palette, Check borders, Line of succession, Why did this happen?…), and a link to that type's settings. The old Tools tab is gone; every tool is in the tab it is about, and the Actions… picker still finds each one.
- **The same tools inside every view**: a **Tools** button on each toolbar opens that type's list, the tools that fit the view first.
- **One toolbar layout for every view**: what you look at (mode, subject), when (time), Tools, Options, undo, zoom, then New and ⋯, always in that order, so a button is where you expect it. Keys, when you are not typing: **N** new, **/** search, **T** tools, **O** options, **F** fit.
- **The map's toolbar is grouped**: one **Create** button holds the drawing tools (move pins, routes and the rest), and travel and the trace and *seen by* menus are under ⋯.
- **One entry for the tag tools**: *Tidy tags and kinds* offers the four (normalise, fix kinds, standardise land tags, tidy kinds) with a line on each. New actions: *Land palette*, *Check borders*, *Add relatives* and *Coats of arms and flags*.
- **Map panels keep to their corners**: the ranking, the picked realm's card and the land palette no longer sit on top of each other.
- **Fold what you don't need.** Each view's toolbar, the map's picked-realm card and its land palette fold down to a small arrow (the realm ranking and the key already did), for more room; the arrow stays to open them again, and the choice is kept.
- **Right-click menus** on a note read the same on every view.
- **One creator for everything.** The New note window is the one place that makes a note, from every "+", from the map and from the *Quick creator* command (same shortcut, same name). It opens on a sentence box ("Anne Boleyn, born 1501, daughter of …") that fills the boxes below as you type, shows only the few boxes a type usually needs (a person: name, born, died, parents, birthplace, societies), and keeps everything else under *More about it*. Enter creates; several lines make several notes; Ctrl+Enter creates from anywhere. A new person with two parents takes a sentence and one key press.

### Easier to read

- Faint text in light themes is darker, so it passes the contrast standard.

### The Quick creator holds everything, compactly
- **Every field for the type in one card**, in four short sections (Identity · Dates and places · Family and ties · Look and links), labels above the boxes, in two or more columns wherever the inspector is wide enough. Nothing is folded under *More about it* any more: a person shows every field, relationships included, in the height the old form took with *More about it* open, and a fifth less from a medium-width inspector up.
- **Relationships in the creator**: *Add a tie* picks a kind (allies, rivals, mentors… or, for a society, allies, enemies, vassals…) and adds a box for it. Only the kinds your vault or world uses, and only those that suit the society's kind.
- **More from the full window**: a society's logo, a house's coat of arms and a realm's flag (*Design…*), and a place's map with its position (x, y on an image map, lat, lng on the world map).
- **A live list of the properties to be written**, under the tags: what the note gets besides the mark of its type.
- *Name forms in the full window…* takes everything filled in so far along: dates, every box, links, relationships, arms and flag.
- Dates show how they read beside their label; the type chips are one row of icon squares, the chosen one with its name.

### The New note window, essentials first
- **A sentence box on top.** Type "Anne Boleyn, born 1501, daughter of …" and the fields below fill in as you type (a field you change by hand wins); Enter creates, and several lines make several notes, as in the Quick creator.
- **Only the few fields that matter are shown** for each type (a person: name, born, died, parents, born at, societies); everything else is still there under a closed *More about it* (it opens by itself when something in it is filled in). The name forms wait in a closed box until you need them.
- Tab walks the essentials from the name; Ctrl or Cmd+Enter creates; Escape closes.
- Gender, the image map and the Quick creator's *Add a tie* and *Importance* are tiles instead of dropdowns. The same properties are written as before.

### UniverseView views in Bases
- **Timeline, map and family tree as Bases views.** In any base, add a view and pick *UniverseView timeline*, *UniverseView map* or *UniverseView family tree*: the base's notes, filtered and sorted by the base, are drawn just as in UniverseView's own views. Notes UniverseView doesn't read are left out.
- The timeline's lanes, the map (the one most of the base's places are on, unless you pick one) and whose tree to draw (the first person in the base, unless you name one) are the view's options in the base.

### The Library and the Files panel agree
- **Open folders, search, filters and the picked row are shared**: open a folder or search in one and the other shows it too (until you restart Obsidian).

### Coats of arms, drawn with Armoria
- **A coat of arms for every house** (or any society), drawn with the heraldry of [Armoria](https://github.com/Azgaar/Armoria) by Azgaar, built in: it works offline and on phones, and nothing is loaded from the internet.
- **The arms editor**: the shield beside its parts. Pick the shield's shape and the field (a tincture or a pattern: chequy, vair, ermine, masoned…), divide it (per pale, per bend, quarterly, gyronny… with a line such as wavy, engrailed or embattled), add ordinaries (fess, pale, chevron, bordure…) and charges from 342 pictures by category, and set where each stands, its size, which way it faces and whether it is counterchanged. **Random** designs arms for you; **Undo** steps back.
- **Where it shows**: the house's bar on the timeline and in the lineage, the Houses view, hover cards and the inspector, in place of its logo.
- **Opening it**: *Societies › Coats of arms* (every house's shield, and the ones still without arms), the *Coat of arms* row in the edit form's *Appearance* group, the New note window for a new house, or a click on a shield.
- **In the note**: one property, `arms-coa`, holds the design in Armoria's own form. `arms-image: [[file]]` shows any picture of the arms instead (*Use a picture* in the editor). The simple properties of the first 5.1 builds (`arms-field`, `arms-division`…) are still read and become `arms-coa` when the arms are next saved.
- **Its own module**: switched off in the dashboard, no shield is drawn anywhere.
- **Credits and licences**: the code is Armoria's (MIT). Each charge picture keeps its own licence (CC0, CC BY, CC BY-SA, CC BY-NC-SA, Free Art License), credited in the editor and listed in `docs/armoria-charges.md`; many detailed ones (from WappenWiki) are for non-commercial use only. Left out: Armoria's Middle-earth shields, the charges under the GNU FDL, one with no licence, and inscriptions (they need web fonts).

### The forge (the arms and flag editor, rebuilt)
- **Arms and flags follow your theme**: shields and flags are drawn in each theme's colours and finish (muted inks on the paper themes, vivid on the dark ones, flat on Brutalist, clean by default). Saved pictures (SVG, PNG, Copy as SVG) keep the standard colours.
- **Drag a charge anywhere, live**: drag it to move it freely (no longer snapped to set places), its corner to resize it and the dot above it to turn it; every move shows as you drag, one Undo step each. Stored the way Armoria stores a moved charge.
- **A tidier forge**: one icon toolbar on the picture's corner, mirror and flip as icons, Colour and Pattern as two chips instead of a fold-out, and one fixed size that doesn't jump as you pick parts. It now follows the theme rather than the map's game-style panels.
- **Fewer choices on screen in the forge**: a charge drawn in two or three colours picks which one with Main, Second and Third chips over a single row of swatches; the six usual arrangements show, the rest behind *All arrangements*; the Divide, Ordinary and Charge tiles are plain icons in every theme.
- **Flags fly by default** on maps (when the Flags or Arms module is on; Options can turn them off) and change colour with the theme straight away.
- The *No places on this map yet* hint no longer shows on a map that has realms, land cover, names or markers.
- **The Heraldry page groups emblems by kind** (Realms, Houses… in your vault's own words), without boxes, with the ones still lacking a design gathered at the end.
- **Pictures, not dropdowns**: the design large on the left; beside it its layers as pictures (shield, field, division, each ordinary and charge, then *Divide*, *Ordinary* and *Charge* to add one). Pick a layer and choose from picture tiles (shield shapes, divisions, lines, ordinaries, where a charge stands) and round tincture swatches grouped as metals, colours and stains, plus your own colour. Patterns (ermine, vair, chequy…) are tiles too.
- **On the shield itself**: click a charge to pick it; drag it to move it to another place.
- **Export**: the forge's export button saves the design as SVG or PNG in a folder of the vault (or copies the SVG); the *Coats of arms* and *Flags* pages save every design at once, with a *Credits* note listing who drew each charge. Exported SVGs carry their credits inside. Folder and PNG size: *Settings › Realms & tiers › Coats of arms and flags*.
- **Two looks**: the forge follows *Tool panels*: game style (ink or parchment) or Obsidian style.

### Flags
- **A flag for every realm** (*Societies › Flags*): designed in the same editor as coats of arms, on a flag's shape (flag, banner, gonfalon, pennon, pennant, guidon, dovetail), and kept in `flag-coa`. Realms that are societies and the top lands of the realm tree (a place like England) both fly one.
- A realm's flag stands for it on its timeline bar, its hover card and the inspector (its coat of arms if it has no flag); houses keep showing their arms. The edit form and the New note window (for a realm) have a *Flag* row.

### Languages
- **How each language sounds** (*Societies › Languages*): give a language (or any society) a style, either an invented language of its own (its own sounds, syllables and spelling, from Martin O'Leary's naming-language) or names that sound like one of the Fantasy Map Generator's 43 name lists (Elven, Dwarven, Draconic, Nordic, Celtic, Arabic, Japanese…). Kept as `naming:` (and `naming-seed:`).
- **Name ideas speaks it**: a *Sounds like* choice, which also follows the society you pick (or the language it belongs to).
- **Tiles instead of dropdowns**: the Languages page shows each language as a card with a few names it makes and style tiles to change how it sounds; the tag standard's Tier, Kind of settlement, Landform, Level and Size, and the map's tool panel look (in Options and Settings), are tiles too. The same things are saved.

### Map making (image maps)
- **Land cover**: *Draw › Land cover* paints forest, jungle, farmland, steppe, desert, swamp, hills, mountains, tundra or ice over your map picture with a brush, with scattered symbols (trees, peaks, dunes, reeds…). Each spot has one cover: painting desert over forest replaces it; *Rub out* takes any off. It sits under the realms' colours, and shows in full in the *Terrain* map mode.
- **Read from the picture**: *From image › Land cover from the map's colours* finds each flat colour and guesses what it is (green forest, tan desert, grey mountains), for you to change or skip before anything is added; *Fill by click* in the land cover tool fills an area drawn on the map up to its edges (*Through texture* for painted maps); *From image › Find all like this*: box one symbol drawn on the map (a mountain, a tree, a castle), and every other place it appears is found, to untick the wrong ones and save as markers or as land cover.
- **Names**: *Draw › Names* letters seas, mountain ranges, regions, forests and rivers along a line you click (one click for a level name), styled per kind and growing with the map as you zoom.
- **Markers**: *Draw › Markers* places ruins, battlefields, mines, shrines, ports, caves, camps, towers, dangers, treasures and wonders as pins with an icon, a name, a description and, if you like, a linked note that opens on click. No place note needed. Right-click the map for *Marker here* and *Name here* too.
- Kept in the map note (`land-cover:`, `map-labels:`, `markers:`), undoable, taken off by *Erase in a box*, and moved by *Move all pins and areas*. The map key lists the land cover; *Options* shows or hides each layer and the symbols.
- **Its own module**: *Map making* starts off; turn it on in the dashboard's *Settings › Modules*.

### Map tool panels
- **Game style** (the new default): each map tool's controls dock at the foot of the map in a panel of its own, its name first and its how-to behind **?**; land cover and marker kinds are picture tiles. The land palette, the map key, the picked realm's card and the territory editor share the look. Three tones: **the theme's** (the default: each UV theme dresses the panels in its own colours, display font and button style, so Woodcut's are stamped, Cosmos's navy and cyan, Neon's magenta), or always **Ink** (dark) or **Parchment** (light); every colour is a CSS variable (`--uv-hud-bg`, `--uv-hud-text`, `--uv-hud-accent`…) for snippets.
- **One editor look**: the Create panel's style (titled sections of tiles in the panel's tone, the running tool's tile lit) is shared by the territory editor, the tool panels, the territory styles in Settings, the marker and other tool windows, the land cover import, *Find all like this* and the forge. Kinds to pick (markers, land cover, what found symbols become) are picture tiles everywhere, the marker window's included. Panels take their corners from *Appearance › Edges*; tiles take the same corners, capped so round styles stay tidy, and keep the tone's colours.
- **The same look in the rest of the windows**: the land palette (its *New land* a tile, the picked land lit), the picked realm's card (its actions as tiles, *Delete* in red, edged in the realm's colour like the territory editor), the forge's charge picker, *Normalise tags*, *Fix kinds and tags*, the *Smart reader*, *Detect types*, *Add relatives* (its kinds as picture tiles) and the New note window (its types as tiles) all take the panel's tone: dark in Ink, light in Parchment, the theme's own otherwise.
- **A realm in the Quick creator is shorter**: *What land it is* lays its tier, size and level side by side with labels above, and leaves the long explanations to the tooltips.
- **Obsidian style**: the plain bar across the top, in your theme's colours, as before. Switch in *Settings › Map tools › Tool panels* or the map's *Options › Tool panels*.
- **The land palette** (*Draw › Land painter*): lands ranked by their share of the painted map; click the colour dot to recolour a land (its note's `color:` changes and the map follows); **New land** makes a realm (or a land inside the one picked) with a name and a colour, and starts painting it, without leaving the map.
- **Painting a land in fewer steps**: *Create › Paint a new land* opens the palette with the New land form ready (name box focused, a free colour chosen); Enter makes the land and starts painting it; when you finish, the form opens again for the next land. *Paint* with no land picked opens the palette instead of asking.
- **Name ideas for lands and markers**: with the *Languages* module on, a dice beside the name in *New land* (the palette's and *New land inside*) and in the marker window fills a name in the land's language: its own naming style, else its culture's, else the nearest realm's above it. A marker speaks the language of the land it stands on.
- **Every view follows a renamed note or folder**: a map keeps its picture and viewport, a family tree its person, a timeline what it is focused on, instead of losing them.

### The map and the notes in step
- **Pins in their lands**: drag a pin into a painted land and a notice offers to make that land where the place is located (a click writes `located-in:`). *Options › Put pins in their lands…* does it for every pin on the map whose note doesn't say where it is: you see the list first, places naming another land are left alone, and Undo takes it all back.
- **New place here** (right-click the map) inside a painted land starts the new place out located in it.
- The smallest land under a pin wins: a county before its duchy.

### A map for the Tudors
- The example vault has an image map at last: Christopher Saxton's *Anglia*, England and Wales in 1579 (*Tudors/Maps/England and Wales, 1579*), public domain (CC0) from the University of Exeter's Special Collections via Wikimedia Commons. It is where the map-making tools can be tried on a real old map.

### Fewer tabs: views merged
- **Library**: *Browse* and *Table* are one tab with a switch.
- **Time**: *Calendar* and *Today* are one tab; the timeline's switch is now *Events*, *Lineage* and *Houses*.
- **Societies**: *Realms* and its *Chart* are one tab; Coats of arms and Flags are one **Heraldry** tab with a tab for each (shown while either module is on).
- **Home and the Board are one page**: under the world's summary and quick actions, Home now shows your board. **Customise** (the grid button) lets you move, resize and add its cards, pick another board or start from a template; press it again to finish. Without a board of your own, Home shows key events, groups, people, places and recent edits, as before, and saves it as a board the first time you change it. If you already had a board, Home shows it (the one for that world, if you made one). The action *Add this view to Home* adds the view you're in to it. The Board still opens on its own tab with Ctrl+Alt+B.
- The board's *Add module* is now the **+** at the right end of its toolbar.
- Each switch keeps the view's own state; old layouts, hotkeys and links to the separate views still open them.

### Inspector and hover cards
- **A person's crest**: with the Coats of arms module on, a person wears their house's arms as a small badge on the corner of their picture, in the inspector and on their hover card.
- **Tabs on one line**: in a narrow inspector the tabs you're not on show as icons, so they never wrap onto a second row.
- **Quicker family**: a person's Parents, Partners, Children and Siblings each have **+ Add**, opening Add relatives on that kind.
- **Quieter headings**: each section's **?** stays out of sight until you point at (or tab to) its heading; on touch screens it always shows.

### Tidier toolbars
- **Connections**: the six kind chips (People, Societies, Places…) and the Links menu are one **Show** button with a count (kinds of note shown · kinds of link shown), opening a panel of switches that stays open while you change several.
- **Map**: *Place a pin* and *New place* are in the Create panel, under Places; the Create button stays lit while you place a pin.
- Every toolbar keeps the one layout: what you're looking at on the left, then Options, then zoom and fit, then New.

### Create, and flags on the map
- **One Create panel**: the map's *Draw* and *From image* menus are now one **Create** button, opening a panel of picture tiles in sections (Lands, Map making, Lines and notes, Tidy), each tile with its name and what it does. The running tool's tile is lit; *Again* still repeats the last one.
- **Flags on the map** (*Options › Flags on the map*, off unless chosen, with the Flags or Coats of arms module on): every realm shown whole flies its flag, or its arms, above its name, following the tiers as you zoom. The realm ranking shows them too.

### Realm ranking
- **A ranking panel on the map**, under the zoom buttons: the top realms on that map ranked by **Land** (their share of the painted map, in km² on hover when the map has a scale), **People living** (population), **Places** or **Notables** (people tied to them), each with its flag or arms (or colour) and a bar for its share. It follows the time slider; click a realm to go there. *Options › Realm ranking* shows or hides it; it collapses to its title.
- **Ranking over time**: as the date changes (or the time slider plays), realms slide up and down to their new places and their bars grow and shrink. Each row has a small line of its share across the world's history, with a dot at the date on show, so a realm's rise and fall reads at a glance.

### Cultures and faiths on the map
- **A key**: in the *Cultures* and *Faiths* map modes the map key lists each culture or faith with its colour and how many lands it holds.
- **Borders between them**: a dashed line runs round each culture's (or faith's) lands where they meet another's, whatever realms they're split into (*Options › Borders between cultures*).
- A land's `culture:` or `faith:` now colours it even when that group's own note doesn't say it is a culture or a faith.
- Fixed: the *Terrain* map mode still filled realms with colour in the strategy look.

### Optional modules start off
- Coats of arms, Flags, Portraits, Languages and Map making are switched off until you turn them on (the dashboard's *Settings › Modules*). A vault meets each once: after that it keeps your choice. Vaults that had coats of arms on will find them off once, after this update.

### Portraits
- **A Portraits page** (*People › Portraits*): everyone with their portrait, and the pictures in your portraits folder that aren't anyone's yet. Click a new picture to give it to someone, or a person to choose theirs; it is written as `image:` (or the property the note already uses).
- **Your portrait app beside it**: on the desktop, *Open portrait app* starts the program you name in the page's Options (PortraitBuilder, for example). Save portraits into the vault's *Portraits* folder (also set in Options) and they appear on the page, ready to give out.

### Story planner on the timeline
- **Chapters on events**: give an event (or a scene) `chapter: 3`, or a link to its chapter note (`chapter: [[Chapter 3]]`). Any note can be the chapter: it is numbered by its own `chapter:` or the number in its name. *Options › Chapter labels* shows each event's chapter before its name.
- **Story order**: *Options › Story order* puts the chapters in reading order above the timeline, each event a dot in its chapter with a line down to when it happens. Lines that go back before an earlier chapter's events are dashed, so flashbacks and stories told out of order stand out. Events drawn as marks on a house's or realm's bar are included.
- **Continuity**: the story continuity check also flags an event told in a chapter but happening outside that chapter's `story-date:`, unless the chapter is a flashback.

### Fixes
- **Map names are no longer cut off**: a name longer than the line drawn for it lost its first and last letters where the line ended; the line now stretches to fit.
- **Add this view to Home** works inside the dashboard: it adds the view on the open tab.
- **Tidy**: the views' drawers no longer keep an unused reference to their box.
- **"Seen by" chip** shows the note's name, never its path, right after a reload too; the timeline and the Relationships web redraw it when notes change.

### Also in this release (planned as 5.0.1, which was not released on its own)
- **Settings → About has a Guide and help row**: *Open the guide* opens the new UniverseView website (getting started, properties, making maps, embeds), and *Report a problem* opens GitHub's issue forms.
- **Dependency updates** for building and testing (esbuild 0.28, minimatch 11, moment, tslib, Obsidian's review rules 0.6) and the release workflow (build provenance v4), from Dependabot.

## 5.0.0 — 2026-11-30

### A welcome video
- **New users, and everyone updating to 5.0, see the 45-second trailer once**, before the tour or What's new. *Skip* closes it, and a tick turns it off for good. It streams from GitHub only when shown (on a phone it waits for a tap). Watch it again from Settings → About or the *Watch the trailer* action.

### Every "+" opens the New note window
- **Every + button opens the New note window** again (toolbars, right-click *New…*, the overview's New buttons, the `New <type>` commands), filled in with what the button knew. In 4.6.1 they opened the Quick creator. The **Quick creator** keeps its own way in: the inspector's **+** and Ctrl+Alt+Q.
- **The New note window fits each kind**: one button per type with its kinds under it, and each kind asks its own questions and offers only the relationships that make sense for it (a language has no enemies).
- **Name forms**: tick the forms a name takes (*Kingdom of …*, *House …*, *King …*), or write your own under Custom. *The* is its own tick for societies, and a name typed already dressed (*The Kingdom of England*) is read back into form and name.
- **Titles after the name are read too**: *Henry VII, King of England* and *Henry VII of England* both offer *Henry VII Tudor*, keeping what you typed as an alias.
- **The Quick creator knows the name forms**: a line such as *Kingdom of England*, *Church of England* or *Order of the Garter* is made as a realm, a faith or an organisation, with the questions for that kind. Before, only *House …* was recognised.

### Options everywhere
- **Every view has one Options button**, with a **?** on each choice saying what it does, and *More settings for this view…* at the bottom. The Library, Table and Realms toolbars now follow it too: the Library's tree look, folder and page switches, the Table's *Add a column* (and switches to remove added columns), and the Realms view's *Open as a chart*, *lineage* and *map* moved into Options.
- Toolbar drop-downs show their name when you hover them.

### Timeline
- **Open-ended lives**: a person known to have lived at least to a year (`1888 [`) is drawn on as a fading bar, up to a lifetime past birth or today, whichever is sooner.
- **Long bars stay steady while you pan**: a bar many screens wide is drawn only a little past each edge of the view, and an approximate or open end stays marked when the bar is cut at the edge.

### Look and sound
- **Starfield is now called Cosmos.** A vault set to Starfield opens in Cosmos, and saved and pasted looks are renamed too.
- **Framed panels have room inside** in every theme that frames them, the default included.
- **Desktop headings are plain.**
- **Interface sounds**: an optional soft cue when you change tab, open a panel, or pick a pin or a card (on press, never on hover), and an optional quiet pad of chords in the key of the sound set, which rests while Obsidian is hidden. The keyboard set's key sound is a dry click.

### Translation
- **Settings can be translated.** Its texts, and the dashboard's tab, module and Tools names, read through one list of English texts (`src/i18n/en.ts`); Obsidian's language picks a translation, and anything untranslated stays English. French has its first words; see GitHub issue 1 to help.

### Faster to load
- **The plugin's files are minified**: `main.js` is about 40% smaller (2.7 MB to 1.6 MB) and `styles.css` about 17% smaller, so Obsidian reads and starts UniverseView faster, on phones most of all. Nothing looks or works differently.

### Fixes
- **Dark mode is easier to read**: faint text in UniverseView's views is about twice as legible on dark pages, and Library counts stand out from their type colour.
- **Phones**: buttons, rows and fields are at least 44 px to tap, the map's tools stay on one scrolling row instead of four, and the calendar's last week, the overview's end and the lineage legend sit above Obsidian's floating bar.
- **Max age works with any value.** A person with a `max-age` and no death date is now drawn as a fading bar up to birth plus that many years (or today, if sooner). Before, the max age only decided whether someone was still alive today, so a person born long ago showed as a dot unless the max age reached the present.

## 4.6.1 — 2026-11-18

### One creator for every "+"
- **Every + button opens the Quick creator** in the inspector (toolbar buttons, right-click *New…* and *Add … here* entries, the overview buttons and the `New <type>` commands), already filled in with what the button knew: type, name, date, places, people and groups. The full New note window is still one click away (*Relationships, colour, logo and more…*) and is used for a pin placed on a map, another calendar, and Map notes.
- **Object and Creature** are in the overview's New buttons and in the command list (*New object*, *New creature*). The overview's buttons use the type names (*New society*).
- **People have a Number and Nicknames** (II, 3rd; The Bold) in the Quick creator and in the inspector's edit form. They are written as `number:` and `nickname:`, and a nickname is also an alias, so a link written with it finds the note.
- **The typed line knows the new types**: start it with `object:`, `item:`, `artifact:`, `relic:`, `creature:`, `beast:`, `monster:` or `animal:` (also as `type: …`). With no prefix, a name with a sword, crown, ring or ship in it reads as an Object, and one with a dragon, wolf or ghost as a Creature.

### Smoother timeline and buttons
- **Scrolling or zooming the timeline no longer replays its entrance animations.** Every pan and zoom redraws the lanes, and each redraw wrote the titles out and faded the bars in again. They now animate on the first draw only.
- **Buttons no longer play two animations at once**: the hand-drawn outline stops while a button is pressed, so only the fill shows.

### Plugin review
- The written-in titles, tabs and button fills, and the arrow-ended Tag tabs, are drawn with masks instead of `clip-path`, and underlines use the `text-decoration-line` family, so the review no longer flags those two browser features as partly supported.

### Name forms, sorted and open-ended
- **Forms are grouped by what they do** (*Titles before the name* and *Epithets after the name* for people, *Titles of rule* and *Empires, republics and unions* for realms, and so on), and the built-in ones are general enough for any world: *Federation of …*, *… City*, *Dr. …*, *Lost …*.
- **Every list ends with Custom…**: write your own form (*Free city of …*, where … is the name). It is kept for next time, listed under *Yours*, and can be removed with its ×. Kinds have a Custom… too: a place or society kind in your own word (fleet, fort, coven) is written on the note.
- **"The" is its own choice for societies**: tick *The …* to put it in front of the whole name, with any form (*The Kingdom of England*). Typing it is read back the same way.
- More titles are recognised when a person's name is typed (Dr., Professor, General, President…).
- **A prefix and a suffix can be ticked together** (*King …* with *… the Great* gives *King Henry the Great*). Two that want the same side of the name replace each other.
- **The preset forms are broad**: a few general ones per kind, so anything more specific is yours to add under Custom….

### Importance
- **Importance is five named steps** (Footnote, Minor, Normal, Major, Key event) instead of a bare 1–5 slider, in the New note window, the edit form and the library inspector. Each step says on hover what it does, and the default is marked. The names match the quick creator and the timeline filter.

### Community files
- The repository now has a code of conduct, contributing guide, security policy (private reports through GitHub), issue forms for bugs, feature requests and translations, and a pull request template.

## 4.6.0 — 2026-11-18

### The New note window
- **One button per type, with the kinds under it.** Place has Place and Region; Society has Realm, House, People, Language, Faith, Organisation and Other. Object and Creature are there too. The window stays pinned near the top and keeps its height, so nothing jumps when you change type.
- **Each kind asks what fits it.** A language has no ruler, a realm has a liege, a house a head, a faith its head; dates and places use the kind's own words. The Relationships list drops ties that make no sense (a language has none; a people has no vassals).
- **Colour is the first field**, easy to reach.
- **Name forms to tick**: *Kingdom of …*, *House …*, *The … people*, *Church of …*, *… Castle*, *Battle of …* and more for every kind. The plain name is kept as an alias, so a link to `England` still finds *Kingdom of England*.
- **Typed names are read.** Writing *Kingdom of England* on the Realm button, or *House Whitmore* on House, splits it into form and name. A name that reads as another kind offers to switch to it.
- **People's names are shortened from context.** *King Henry I the Bold* offers *Henry I Whitmore the Bold*: the title comes off (and stays an alias), and the surname comes from the house you chose or a parent, placed before the epithet.

### Explanations and links
- **"?" notes and tooltips** across the New note window (about 45 questions), the inspector (tabs, bottom buttons, more sections) and every view's Options panel (about 40 options).
- **Links into the settings** from the places they belong: where new notes go, which relationships appear, calendars, and a *More settings for this view…* entry at the foot of each Options panel.
- All interface text now follows the Obsidian sentence-case rules, so the plugin review lints clean.

### Ready for translations
- **A translation layer** (`src/i18n/`): the interface text gets one key per sentence in `en.ts`, shown through `t("key")` in Obsidian's own language, with English for anything not translated yet. French (`fr.ts`) is started, to be proofread by a French speaker. [TRANSLATING.md](TRANSLATING.md) explains how to add or fix a language. Screens are moved over a part at a time, Settings and the dashboard tabs first; until then they show English.

### Library clicks and hover card
- **Choose what a click opens** in the Library and in the Files panel (Settings): the dashboard note, the markdown note, the inspector, or the note or dashboard together with the inspector.
- **Hover card with the Hand-drawn edge** no longer shows bumps and broken frames down its sides.

### New kinds of note
- **Objects** (a crown, a sword, a relic): `made:`/`destroyed:` dates, who held it (`cultures:` entries with `from:` and `to:`) and where it was kept (`places:` entries with dates). A **Journey** list follows the places it was kept and where each holder lived while holding it. The map's *Trace a journey* draws that path, numbered, up to the date shown. The timeline's *Show > Objects* layer draws the object and one bar for each holder.
- **Creatures**: no dates, so they never appear on the timeline. They list where they are found and who they belong to. A place's map popup lists its **Creatures** (those found in it or in any place inside it) beside its Cultures, Languages and Faiths.
- **Languages** are a kind of group with a row of their own next to Culture and Faith: `language:`, `languages:` or `speaks:` on a person or place, or a group of kind "language" in `cultures:`.
- The **quick creator** has Language, Object and Creature, and the batch list cycles through them.
- The **Library** has a tile for each kind of group (peoples, languages, faiths) that filters the tree. **Connections** has Objects (hexagons) and Creatures (dashed circles) chips.
- Everything above is in the example vault: English, Latin and Welsh, the red dragon, and the Bosworth Crown.

- **"Group" is now "Society"** everywhere you read it (the type, tiles, tabs, columns, the default folder for new vaults). The saved names do not change: `type: culture`, `#Group_...` tags and your folders keep working.
- **Each kind of society has its own words and questions**, because a spoken language is used and joined differently from a family, a culture, a faith, a realm or an organisation. Members are *Subjects*, *Members* of a house, *People*, *Speakers*, *Followers* or *Members*. Places are *Lands*, *Seats*, *Homeland*, *Spoken in*, *Holy places* or *Based at*. Branches are *Divisions*, *Cadet branches*, *Dialects and descendants*, *Denominations* or *Sub-organisations*. Dates read *Founded / Fell*, *Founded / Died out*, *Emerged / Faded*, *First spoken / Last spoken*, *Founded / Ended* or *Founded / Disbanded*.
- **The quick creator asks what fits the kind**: a language has no "Led by" and no liege, a realm has both, a house has a *Head of the house*, a faith a *Head of the faith*.
### Relationships
- **Connections, Family tree and Organisation are one view** with a mode switch; the dashboard tab is *Relationships*.
- **Partners and former partners are one list**, current first, each with the same wording (Spouse, Former spouse, Widowed, Ex-lover), in the Library, the inspector, the hover card and the links tab.
- **Worked-out ties** are dashed, say what they were worked out from, and have a tick to **Keep** them (write them into the note). A header button keeps every worked-out tie in a list at once, and Undo reverses it. This covers heirs, siblings and the like, and partnerships ended by a death.

### Files panel and Library
- **One view in two places.** The files panel in the sidebar is the Library, opened as the tree alone. Turn on the summary or details and it is the whole Library, in the sidebar. Each has a button to open the other.

### Themes, animations and sounds
- **New themes and a theme maker**, each theme with its own buttons, tabs, edges, icons, headings, fonts, roundness, selection colour and frame. Hover a theme card to preview its backdrop and button style. Save your own mix as a theme.
- **How much the theme does**: the whole of Obsidian too, UniverseView only, or colours and fonts only. **Theme colours the maps** is its own switch.
- **Animations** (one switch): titles written or typed out, buttons outlined and coloured in, tabs and rows drawn in, cards dealt, family and connection lines drawing themselves, maps fading in with pins dropping, and dialogs opening the way the theme would. Off when Motion is Off or your system asks for reduced motion.
- **Sounds** (Settings > Theme settings): typewriter, keyboard, retro, synth, bubble and thud sets for typing, written titles and button presses, with a volume and a place to try them. Silent until you pick one.
- **Settings are regrouped**: Views and panels is one page, Notes and families is one page.

### Example vault
- The example vault is the Tudors alone. The invented world is gone.

### Groups
- **A group knows what it is a branch of.** A group's panel shows its chain under the name, the group first and then each group it is a branch of (Cadet house, Main house, Realm), each a link. Under any group chip with nothing else to say, the groups above it are named.
- **Members roll up from branches.** *Members* has a button to show this group alone or with everyone in its branches, each marked "via" the branch they came from. Each branch lists its own member count, and a group's events include those of its branches.
- **A seat is a seat**: a group's `places:` is listed as *Seat*, with each place's address.
- **The quick creator makes every kind of group** with one click: Realm, House, Faith, People, Organisation or Group.
- **"Cultures" no longer names groups.** The full creator, the dashboard, the command list and new vaults' default folder say *Groups*. *Culture* is now only one kind of group (a people), as *House* and *Faith* are. Your notes and settings are untouched: `type: culture` and `cultures:` still read and write as before.

### Map
- **A realm shown whole looks like a realm.** Zooming out used to change the names but leave the look as the smallest division's. A duchy made of counties lost its tier's edge (the band or double line) when its counties merged, while a duchy drawn as one area kept it. A merged realm now gets its tier's edge along its whole outline, and its fill and line follow the tier it shows as, on every zoom.
- **A land ranks below the one it is under.** A realm tagged `#Group_Realm` under a kingdom counted as a kingdom itself (and wore the kingdom look); it is now a duchy, one tier below the title above it. Titles on the regions' own scale are left alone.
- **The picked-land panel says what its buttons do**: *Zoom in* (into the land's divisions), *Zoom out to* the realm above, *Edit borders*, *Inspect* and *Open note*. The old *Split* clashed with the *Split* tool that cuts a land along a line.

### Right-click menus
- **The file explorer's menu is shorter.** Obsidian's own menu is long, so UniverseView now adds only *Inspect*, *Show in*, *Find out* and one *More* (relatives, an event for a place, change icon). A folder gets one *Folder in UniverseView* entry holding its five views instead of five lines.
- **The Files panel and Library menu is fuller, in order**: open it (Inspect, Open note, Open beside, Copy link); do something to it (*Rename…*, *Move to…*, *Change icon…*); look at it elsewhere (*Show in*, *Find out*, relatives or *Add event here…*); *More* (open in a new tab, copy path, make a copy); and *Delete…* last, in red, asking first and going to the trash. Plain notes and folders get the same shape.
- **Click a note's icon to change it**, in the Files panel and in Obsidian's file explorer. The icon darkens when the pointer is on it, and the rest of the row still opens or picks the note.

### Border check
- **Fix all goes round again** while that helps (up to four rounds), because fixing one border can show the next: a closed gap leaves a neighbour's crossing, or a pocket. On a map with 21 findings one click now leaves 3 (the ones that need a decision) instead of 12. The notice says how many rounds it took, and Undo still puts each fix back one at a time.

- **Weld shared borders** (a button in the border check): where two lands' borders run side by side a few pixels apart, which draws as a doubled line, it moves the smaller land's border onto the bigger one's, snapping corners and following the neighbour's corners between them. Bigger lands stay as they are, duplicate corners and one-corner spikes are taken out, a land that would change more than 4% is left alone, and the whole weld is one Undo step. Run it first, then *Fix all*: that leaves only the tiny slivers to delete.

- **The border check finds what it missed**, and *Fix all* fixes it:
  - *A border that touches itself*: one that runs along a stretch twice, or comes back to a corner it passed, hangs a small triangle off its line. It is found as *Crossed*, and untangling cuts the loop away (two real lobes meeting at a point stay).
  - *Thin overlaps*: a stretch of border pushed a few pixels into its neighbour, too narrow for the old check, drawn as two lines. *Trim to one border* cuts the smaller land back to the bigger one's line.
  - *Spikes*: short, sharp points and hooks on a border where it meets a neighbour (coasts keep their detail). *Simplify* takes them off; a tiny hook both lands share goes from both, so they stay on one line.
- **A realm's soft band follows its border.** The band of colour just inside a realm's border was drawn from an outline smoothed by about 13 pixels on a big map, so along a gently curving border (a river bank) it cut straight across and left a strip that looked as if the land stopped short of its border. It now stays within about 2 pixels of the border.
- **Fix all welds as it goes**, then tidies what welding leaves, so one click leaves only what needs a decision.

### Liege and descent
- **"Part of" and "Descends from" were two meanings in one place.** A group's line of descent is now only ever *Descends from* (the Library, the table, the creators, the hover card and the panel), and who it answers to is its **liege**: the quick creator has a Liege field, and the hover card shows *Liege* (a group's older `cultures:` list reads as a liege too). The Library no longer mixes group memberships into the descent row; the notes themselves are untouched.

## 4.5.1 — 2026-11-18

### Long lives and unknown dates
- **Set how long someone can live.** `max-age: 750` on a person (also `max_age`, `life-limit`, `life-expectancy`) replaces the built-in 110 years. An elf with a birth date and no death date, born within that many years of today, is drawn as still alive: an open bar fading out, not a dot. It also counts for widowed partners and other "were they alive then?" checks.
- **Dates with brackets for what you don't know.** `]` before a date means "that or earlier"; `[` after a date means "that or later"; the other side is exact. In `lifespan:` and in any date (born, died, founded, dissolved…): `"]1800 - 1888 ["` (neither known), `"[1800 - 1888 ["` (born 1800, died after 1888), `"]1800 - 1888 ]"` (born before 1800, died 1888). Quote the value in YAML, as it starts with a bracket.
- **A later-than end is an open end.** Someone who lived to at least 1888 is drawn up to that year and on to a lifetime past their birth (or today, if sooner), fading out like someone still alive, not as a dot.

## 4.5.0 — 2026-11-13

### Places have an address
- **A place knows everything it is inside.** Write only `located-in:` on each place; the whole chain is read from that: Oklahoma City, Oklahoma County, Oklahoma, United States. A place's panel shows it under the name, each name a link (a top place with no note yet shows dashed).
- **There is an order of kinds** from galaxy and planet down through continent, empire, country, state or province, county, city or town, village or district, and buildings to rooms. *Check data* flags a bigger kind inside a smaller one (a county inside a city) and a place inside itself.
- **Everything inside counts.** A place's People, Events and Groups include everything in the places inside it, and it lists what is directly *Inside*. Under every place chip (an event's Where, a person's places, an organisation's seat) the two places above it are shown, and the pickers show a place's chain so two places with one name can be told apart.
- **Only in a place**: the timeline and the map can be narrowed to one place and everything inside it, from their Options menus. A chip says which, and clears it. The same filter now matches at every level in code blocks too.
- **A person's *Places been*** is one chip per place with why (born, lived, an event) and when, and buttons roll them up to the county, state or country.

### Events
- **Led by**: an event takes `lead:` (people who led it). Leads count as present, and the panel, the timeline card and the hover card show them first.
- **Members present**: an event at a place lists who was there, and each of them counts as being at that place on those dates.
- **Journeys, marches and voyages** take `start-place:` and `end-place:` (also `departs-from`, `arrives-at`), with places between them in `places:`. The map draws the path, bending it along your roads, rivers and sea lanes where that is quicker than a straight line. While the time slider is inside the journey, a dot shows how far along it is.
- **Part of it**: `participants: [[Anna]] (1066-1068)` puts someone at only part of an event.
- **Kinds of event** (battle, siege, coronation, journey, voyage, migration…) are offered in the creator.

### Where people are
- **Residences**: a person takes `residences:` (with dates if they moved), their default location. *Where were they?* on a person's panel takes a date and says where they were, and why: at an event, at home, or where they were born.
- **People at this date** (map Options): each person on the slider's date, at an event, on the road along a journey, or at home. People in one spot share a numbered bubble. Journeys and people now move smoothly as the date plays, and a speed button (1×, 2×, 4×, ½×) sits beside play.
- **Check data** reports a person at two places at once, a gap between two events too short to ride, and homes that overlap in time.

### Other names
- **Aliases**: Obsidian's `aliases:` property is read everywhere. A link written with one finds the note (`located-in: [[USA]]` is the United States), the creator's name check and Tab completion know them, search finds them, and a note's panel says "Also called …".
- **Alias sweep**: *Check data* spots a link with no note that looks like another note (initials like USA, a whole word of its name, a slip of the keys) and offers to make it that note's alias, with Undo, instead of offering to create a new note.

### The creator
- **More about it**: both creators keep the main fields up front and fold the rest away. It adds also called, died at, lives at, partners, children, caused by, led to, part of, population, terrain, a picture and a colour, as the note's own properties.
- **The quick creator's fields flow into columns** as its pane gets wider, the one-line box can be dragged taller, and the full creator window can be dragged bigger from its corner. The line understands `aka …`, `also called …` and `known as …`.

### Fixes and tidying
- The family tree's relationship tag no longer needs the `:has` selector (it was slow to restyle); a class does the same job.
- One place chain reader replaces three separate walks up the tree (hover cards, the arc view, fog of war).

## 4.4.0 — 2026-11-13

### Size, rank and level
- **Sizes are named for what they size.** The Size box says "Large duchy" or "Small county", and a line under it shows the rank it makes ("Rank 2.8: Large duchy. Lower ranks are bigger."), the same number the realm tree and map order by.
- **Regions have levels too**: Continent, Sub-continent, Region, Land, Locale and Spot. Choose one under *What it is* (or let the landform say) and the size works within that level.
- **The Library's notes table has a Rank column** that sorts lands biggest first, and the tick-boxes bar sets **role, status, tier, level and size** for many places at once (one undo step).

### Realm chart
- **Fold the tiers.** Each card with branches has a button under it that folds them away ("+3" shows how many are hidden); an Options entry unfolds all.
- **Layouts**: Chart, Outline (the tiers as an indented, foldable list) and Over time (who held each tier, full size).
- **Cards say what they are**: "Place" or "Realm", and "6 places within" for lands inside a land.

### Roles and statuses of places
- **Roles and statuses are lists you edit** in Settings → Maps: a name and an icon (any Lucide icon or an emoji) each, and a pin colour for roles. Few generic ones come built in (Capital, Port, Holy, Market; Ruined, Abandoned, Lost, Destroyed).
- **In the inspector they are chips with icons**, the first few shown and the rest behind "more". *Your own* adds one with an icon of your choice; right-click a chip to change its icon or remove it. A place with a role wears its icon and colour on the map.
- **What it is saves as you change it**, with no Apply button to miss.

### Map and groups
- **Several cultures or faiths show as stripes** in the map's Culture and Faith colouring, one band of colour for each.
- The graph's filter says **Groups**, not "Cultures", for group notes.

### Fixes
- Events drawn on an organisation's bar are no longer drawn again loose in their own lane, and hovering one names the event, not the organisation.
- The Options panel is no longer see-through with the tactile panel style, and its actions are flat rows like the rest.
- The calendar's header, month names and year buttons no longer take Obsidian's raised button look, and share one height.
- A relationship chip in a narrow panel keeps its name, and the pencil no longer sits over the Add box.

## 4.3.0 — 2026-11-12

### Realms: a title, a land and a people
- **A ruler's title shows everywhere they do**: on their family tree card as before, and now on their hover card ("Title: Queen of England · Her Majesty") and as a chip in the inspector. One rule for all three.
- **A realm's people as a culture.** Under a person's or place's Culture box, each of their realms that names its people offers it in one click ("+ English"). On the realm itself, *Make a culture* next to *Its people* starts a culture note of that name (kind: nationality), which Culture boxes then suggest.
- The About tab names a realm's own words as the edit form does: *Its people* and *Ruler's title*, not "Demonym" and "Ruler title".
- A realm with no tier and a title of its own no longer gives its ruler the lowest tier's form of address: there is none to go by, so none is shown.
- **A realm's edit form has a section of its own** that says what a realm is: its land (seat and borders), its people, and its crown (its ruler and the ruler's title).
- **Its people** (`demonym:`, or `nationality:`): what its people are called, as England's are English.
- **Ruler's title** (`ruler-title: King, Queen`): what its ruler is called, for a man and a woman. Family tree cards use it ("Doge of England"), so a realm of a kind of its own, with no tier word for its ruler, still gives its ruler a title. Empty uses the tier's title as before.
- **The Realm, Culture and Faith boxes say what they mean**, for people and for places: a person's Realm is the realm they are a subject of (their nationality), a place's is the realm that rules the land, and Culture is a people by language and custom, which can differ from the realm. Each says where the other meanings go (titles on the realm, a region under Located in).

### Inspector
- **The Realm, House, Culture and Faith boxes only suggest groups of that kind.** A group of no particular kind (#Group_Other) was offered in every box, so a band of outlaws could be picked as someone's culture; it is now offered under Organisation only. A realm, house, culture or faith is suggested when its note says so (#Group_Realm, #Group_Culture…) or UniverseView finds it to be one (a realm with lands, a house with members). You can still type any name.

## 4.2.0 — 2026-11-12

### Clicks in the family tree and the timeline
- **One meaning per click, every time.** In the family tree (every layout), a click opens the person's note and a double-click only centres the tree on them. In the timeline and its lineage mode, a click picks an item (its card shows beside it) and a double-click opens its note, once.
- A double-click no longer opens a note *and* centres the tree: the click now waits a little longer for a second one, and the card is marked at once so you can see it was clicked.
- With *Follow the active note* on, clicking a card no longer moves the tree; notes opened elsewhere still do.
- In the timeline, a double-click on an item can no longer start a new event when its card opening moved the item out from under the second click. A double-click on empty timeline still starts one.
- **Alt+click (Option-click on a Mac) opens the inspector** on any card, bar or mark, as it does everywhere in UniverseView; the tooltips now say so, and an Alt+double-click no longer centres the tree or starts an event.

### Relationships
- **A tie only asks what fits its kind.** In the tie window and the Add relatives window, the kind is now two steps: what it is (*Parent*; *Married* or *Not married* for partners), then which kind, as tabs under it (Birth, Adoptive, Step, Foster, Guardian; Spouse, Consort, Widowed, Former spouse; Betrothed, Lover, Concubine).
- A birth parent has no dates and no ending; an adoptive parent asks when they were adopted; step, foster and guardian parents ask when and how it ended. A widowed marriage asks when it began but not how it ended. Details a kind doesn't have are dropped when you save, so switching a step-parent to a birth parent clears the dates.
- A kind of your own (such as "annulled") stays as a tab in the group it belongs to.

## 4.1.0 — 2026-11-12

### Family tree
- **Cards name a partner by the kind of tie.** A lover shows as "Lover", a betrothed as "Fiancée", an ex or an annulled marriage as "Former wife", instead of "Wife" for everyone. Step and in-law words are kept for marriages; other ties say what they are ("lover's father", "former wife of a cousin"). "Wife of a uncle" now reads "wife of an uncle".
- **Short relationship names** (Settings → Views → *Relationship names on family tree cards*): "husband of a great-uncle" becomes "distant in-law", "second cousin once removed" "distant cousin", "3× great-grandfather" "ancestor". Hover a card's tag for the exact name.
- The relationship tag on a card fades when the pointer comes near the plus above it, so the plus is never hidden.

### Add relatives
- **Ghost and Noted tabs.** Ghost adds people by name only (a "Not created yet" card, as before); Noted picks people who have a note and links them.
- The picked kind (Parents, Children, Partners, Siblings) now shows as selected.

### Inspector
- **The pencil on a relationship is easier to see**, as a small button of its own.
- **The tie window matches the rest of UniverseView**: the kind is a row of chips, and the dates, how it ended and your own text are labelled fields. A kind of your own (such as "annulled") is kept and shown, where before the window showed it blank and could drop it on save.

## 4.0.3 — 2026-11-12

### Exports
- **The right picture in a website or world book.** Two pictures with the same name in different folders could swap: the export now finds each picture by its full path.
- Exports with many pictures are faster: a picture is found directly instead of by searching the whole vault.
- The website export writes its files through Obsidian's own file functions, like the other exports.

## 4.0.2 — 2026-11-12

### Inspector
- **Adding a group, relative or relationship in the edit form now saves.** A name picked from the suggestions with the mouse (or added, removed or edited with the pencil) used to leave the form looking changed while nothing was written until you left it, so a card elsewhere kept showing the old data.
- Autosave no longer writes a name you are still typing: a half-typed word is only added once you confirm it or leave the field.

## 4.0.1 — 2026-11-12

### Family tree
- **A realm named in a belonging tag counts.** A group named in a tag such as `#Group_Realm_England` or `#Group_House_Tudor` is now one of the person's or place's groups, shown with the ones written in properties, so two people of the same realm no longer look as if one has none.
- **Choose what shows under the name** (Options → *Under the name*): realm and house together (the new default, realm first), or the realm, house, culture, faith or organisation alone, or nothing. It is saved with the view.

## 4.0.0 — 2026-11-12

What someone belongs to, in five separate questions.

### Realm, house, culture, faith, organisation
- **Five rows instead of one list of groups.** The edit form, the inspector, the hover card and the family tree now keep apart a person's **realm** (who they live under or serve, with dates), **house** (family and lineage), **culture** (the people they are of), **faith** and **organisations** (guilds, orders, armies), with anything else under *other groups*. Places get realm, culture and faith. Each row says in a line what it asks.
- **A group's kind decides.** Set it on the group: `kind: house`, `#Group_Faith`. A realm keeps its tier word (kingdom, county). Family, dynasty and clan are houses. What the note says wins over a guess from its name.
- **Your property names are kept.** An entry stays in the property it was written under (`allegiance:`, `family:`, `faith:`, `cultures:`) in its original order, and a new one goes to the property the note already uses for that question. Before, only one of a note's group properties could be edited in the form; the others were hidden. Links to groups with no note yet are placed by the property they are in.
- Each row suggests only groups of that kind (and groups with no kind yet), and its chips have the pencil for dates, how it ended and your own text.
- *Fix kinds and tags* now also proposes a kind for groups that have none, worked out from their name and tags, for you to review.
- More property names are read as groups: `realm`, `dynasty`, `clan`, `ethnicity`, `faiths`, `organisations`, `guilds`.

## 3.4.1 — 2026-11-12

### Relationships
- **Edit a relationship you already added**: the pencil on a partner, parent or relationship chip opens a small window for its kind (spouse, ex, widowed… or step, foster, guardian…), when it lasted, how it ended and your own text. Partners written as objects (`{ name, from, to }`) can be edited too; one nobody edits is written back exactly as it was. A tie with an end or a reason is drawn as ended.

## 3.4.0 — 2026-11-12

Relationships, custom text, ghost relatives, family tree styles.

### Family tree
- **Card style** (Options): Cards, Compact (names only), Portrait (tall, large avatar) or Chart (formal boxes), and **Lines**: Rounded, Square or Curved. Both are saved with the view.
- A relative with no note keeps the way their name is written (William of Orange, not William Of Orange), also in the right-click menu.
- A child named only in a parent's `children:` list now joins that parent in the tree.
- Women holding land show Queen, Duchess and so on (the card used the wrong gender codes).

### Relationships
- **Custom text on every link**: a pencil on a parent, partner or relationship chip, written as `[[Anna]] ("the clever one")` and shown as written on both sides. Details already written after a link are kept when you edit.
- **Parents** can be step, foster, guardian or adoptive (`[[Anna]] (step)`); **partners** can be spouse, betrothed, lover, ex, widowed, concubine or consort, with dates and how it ended.
- **Add relatives**: Enter adds, *Add and add more*, a *They are* box, and optional detail per name: `Carol (f, 1230 – 1290, "the clever one")` for gender, dates and a note, shown on the card.
- New friendly kinds: confidants, sworn kin, colleagues, acquaintances, godparents and godchildren, guardians and wards.

### Inspector
- Editing a note keeps its tab and scroll position.
- The edit form's *Appearance* and *Other properties* are two groups that stay open or shut as you left them, with an icon preview, typed editors, remove and add.

## 3.3.0 — 2026-11-12

Places get one system, and titles get more words.

### Kinds of place
- **Three layers, one job each.** The *type of place* (Settlement, Territory, Land, Water, Structure, Site, Space) follows from the kind and is never typed. The *kind* says which one exactly (hamlet, city, castle, island, planet). *Traits* in tags say what is special: a role (#Place_Role_Capital, Port, Holy, Market), a size and a status (#Place_Status_Ruined, Abandoned, Lost, Destroyed).
- **Settlements have a ladder**: hamlet, village, town, city, metropolis, each with a usual size (tiny to huge) offered in the Tag standard window.
- **Capital and port are roles, not kinds.** Kingdom, realm, province and country are Territories, set under Tier. Fortress is a fort. Notes that still say the old words look and read the same, and *Move tags to the tag scheme* tidies them.
- **Settings → Kinds of place** is one table per type of place. A list you never changed moves to the new one; a list you edited stays as it is.
- A place with a role wears that role's icon and colour on the map (a crown for a capital) whether it says kind: capital or #Place_Role_Capital.

### Fix kinds and tags
- **One command for broken kinds and tags**: *Fix kinds and tags* (it replaces *Move tags to the tag scheme*; the command id is the same, so hotkeys keep working). It lists, note by note, an older kind word that is really a role or a spelling (`kind: capital`, fortress), a plural (cities) and a typo (villiage), and every older tag that is not in the tag scheme yet. Click a change to leave it out; Undo takes all of it back in one step. A kind your vault uses three times or more is never touched.

### Internal
- The old name Chronicle is gone from the code: classes, types, CSS variables and events are named UniverseView. What is saved keeps its older id so nothing breaks: tab view ids, the embed names in notes (`chronicle-timeline` and the rest, which still work next to `universeview-timeline`) and the `obsidian://chronicle` link. GEDCOM exports now name UniverseView as their source.

### Titles
- A family card shows the title a person holds as *King of England* or *Duchess of Kent* (the highest ruled land, by the world setting's words and their gender), with the way they are addressed (*Her Majesty*) on hover.
- More words for a tier of land: sultanate, emirate, khanate, tsardom, shogunate, electorate, palatinate, margraviate, viscounty, parish, hundred, thanedom, manor, hamlet and more.

## 3.2.2 — 2026-11-11

More fixes from the Obsidian plugin review.

### Fixed
- The Chamfer edge style no longer clips corners (CSS clip-path); panels keep square corners with a diagonal accent line across two corners. Cards and popups keep plain square corners.
- Release builds no longer depend on git history, so the same source always gives the same main.js. Release builds show the version only; local installs still show a build number.

## 3.2.1 — 2026-11-11

Fixes from the Obsidian plugin review.

### Fixed
- Timeline shapes (arrow, diamond, chevron, hexagon, triangle, star) are drawn as SVG instead of CSS clip-path. They look the same; bars shorter than about 20px, approximate-date shaped bars and shaped bars with no end date differ slightly.
- Stylesheet no longer contains the build-time `@@` marker (invalid CSS); the ruled-heading underline uses the default thickness.
- Cross-window safety: `instanceOf` checks and `window.requestAnimationFrame`.
- Removed the deprecated slider tooltip call (the value shows inline).
- Builds are reproducible: the build date is the commit's date, so the same commit always gives the same main.js.

## 3.2.0 — 2026-11-10

Redo, the map's one Options panel, and a batch of small quality-of-life fixes.

### Small things
- **Remove empty properties**: the blank ones a template leaves behind (liases:, 
eign:, llies: []). A command (*Remove empty properties*) for this note, its folder or every UniverseView note, with a count first, and a *Remove N blank* button in the inspector. One undo step.
- **Forget a relative**: right-click a *Not created yet* card to take them out of the family lines and links (asks first; Undo brings them back).
- **Shortcuts**: one window (command *Shortcuts*, or ⋯ → Shortcuts…) listing every key and click.
- **Again**: the map toolbar remembers the last tool you chose from Draw, Travel or From image and offers it as one click.
- **Copy link** is in every note's right-click menu (written the way Obsidian writes a link).
- The inspector opens each kind of note on the tab you last used for it: people on Person, places on Place.
- **Long explanations wait behind a ?** Under a setting's name, the grey explanation now shows when you rest on the ? or on the name itself, instead of filling the page. Short ones, and any with a link, stay. The same in the inspector's fields.
- **Reveal the open note**: a button in the Library and the Files panel opens the folders above it, scrolls it into view and flashes it.
- **Go to a date, or to today**, from the timeline's toolbar.
- **As many dashboards as you like**: the star button and the dashboard hotkey show the one you used last, but from inside a dashboard they open another in a new tab on the same page. Ctrl/Cmd+click always opens another; Ctrl+Alt+click opens it beside this one.
- **The logo at the top of the dashboard's side tabs is a button**: click for Home, Ctrl/Cmd+click for another dashboard, right-click for the dashboard menu (views, theme, new note, check data).
- **Arrow keys in the family tree** move between cards, Enter centres the tree on the one marked, Esc lets go.

### Redo
- **Redo** takes back what you just undid. The notice after every undo is clickable ("Click here to redo it"); there is a Redo button beside Undo in the inspector, the Library and the map, a *Redo the change just undone* command (Ctrl+Alt+Y), and the Undo history lists what was undone, with a Redo for each. Making a new change clears what could be redone. What was undone is kept across a restart.

## 3.1.0 — 2026-11-10

Relatives of relatives, one right-click menu, and Alt+click for the inspector.

### Family tree: relatives of relatives
- A relative with no note can have relatives too, so a whole branch can be sketched by name without a single bare-bones note. Hover a card and use the **+** handles (parent above, child below, partner beside), or right-click → **Add by name**. Their families are kept as lines in a `relatives:` property on a note that mentions them: `Bob + Mary > Carol, Dan` is a couple and their children.
- Clicking a *Not created yet* card no longer starts a new note at once: it opens what you can do (add relatives, or write them up).
- Names keep the capitals they were typed with.

### One right-click menu
- Every note's menu is now the same everywhere: **Inspect**, **Open note** and **Open beside** (three different icons), then two submenus, **Show in** (Timeline, Family tree, Map, Connections, Dashboard…) and **Find out** (related to…, line of succession, why did this happen), then the view's own tools, then anything that removes.
- In a tree, **Add by name** and **New note for** replace the lookalike *Add relatives by name…*, *Add child* and *Add parent*.

### Opening the inspector
- **Alt+click** anything with a hover card (a card, a pin, a bar, a row in the Library or Files panel) opens it in the inspector. Every *Inspect* now opens the tab you chose as the default, instead of some opening one tab and some another.

## 3.0.0 — 2026-11-10

The look of UniverseView is now yours to build, maps are lighter and steadier, and the plugin shows which build is running.

### Version and build number
- The side tabs and Settings → About show the running version and a **build number** that goes up with every commit (a "+" marks a build from changes not yet committed).

### Looks: buttons, tabs, edges, icons, headings, fonts
- Each theme brings its own **buttons, tabs, edges, icons and headings** (listed on its card); a switch under the theme cards turns that off. Pick your own in Settings → Look → Surface & motion from cards that show each style live. They apply with the Tactile surface on or off.
- Seven button styles (Quiet, Outlined, Filled, Pill, Stamp, Glow, Ruled), seven tab styles (Underline, Folder, Segmented, Plain, Block, Glow, Rule), seven edges (Clean, Double rule, Ornate, Stitched, Hand-drawn, Cut corners, Ledger), three icon weights, five heading marks and seven font pairs built from fonts already on the device.
- **Hand-drawn** edges can be random: every frame gets its own wobble (optional).
- Parchment has a paper grain and a flourish under its title. *Copy look* and *Paste look* share a whole look between vaults.
- Controls keep a fixed width, so changing a value no longer resizes the Options panel or the toolbar. Kerning is on and figures are tabular.

### Maps
- **Roughen borders** no longer overlaps neighbours: the wobble is one field over the map, so a shared border is drawn as one line.
- **Simplify** is tried on first (old outline dashed, nothing saved until Apply) and can run on every area at once. *Simplify as I draw* thins what Fill, Brush and Expand make, keeping shared corners.
- **Grow** is a banner tool with a slider and a live preview.
- Reshaping outlines the lands that move with a shared border and names them; the choice is remembered.

### Fixed
- Hover cards sometimes did not open: leaving one item and entering another quickly cancelled the new card. They also open on the Library and Files panel rows reliably, and a scroll no longer cancels a card on its way.

## 2.9.0 — 2026-11-09

### Briefer settings
- **Modules** is one list of switches, three to a row, with what each does on hover, and the three resets in a single line.
- **About** shows the version history right on the page, newest open, instead of a button that opens it.
- **Notes**: the five *Older tag* rows are one row, and the five folder-and-template rows are one small table (Kind, Folder, Template).
- **Kinds of place**: the Colour, Pin and Layer columns are narrower, and *From the kind* is now *Auto*, so the table fits without wide empty selects.
- Fixed: *Actions…* and an arrow in two notices showed garbled characters since 2.4.0.

## 2.8.0 — 2026-11-09

### More than one dashboard
- Open as many dashboards as you like and put them side by side, for example a map in one and a family tree in the other. Use the new **columns** button at the top right of the dashboard (it opens another dashboard to the right, on the page you are on), the actions *Open another dashboard to the right* and *Open another dashboard in a new tab*, or the quick menu.
- Each dashboard remembers its own pages: two can show different maps, timelines or trees, and they come back that way after a restart. Before, every dashboard shared one saved state.
- A dashboard's tab is named after its page (*UniverseView: Map*), so several can be told apart.
- Links from notes and other views open on the dashboard you are in, or else the one you used last, instead of always the first.

## 2.7.0 — 2026-11-09

### Reshaping a border
- **Shared corners now stay shared.** A corner added on a border that two lands share is added to both, a corner removed from a shared border is removed from both, and a corner you drop on a neighbour's corner or border joins it (the neighbour gets the corner too), so the border stays matched when you move it later. Before, only the land you were editing got the new corner and the border split.
- **Clearer corners.** Corners grow when you point at them and have a larger grab area; a corner shared with a neighbour is a diamond; the dots between corners are small **+** marks. The banner is a single short line.
- **Undo, redo and reset while reshaping** (buttons, or Ctrl+Z and Ctrl+Shift+Z), including the neighbours' corners.
- **Double-click the border** to add a corner right there, not only at the middle of a side.
- **Keyboard:** the arrow keys nudge the picked corners (or the one under the pointer; Shift for bigger steps) and Delete removes them.
- The *Move shared corners together* switch is always there, and a corner you join to a neighbour counts too.

## 2.6.0 — 2026-11-09

### An inked chart
- **Calligraphic chart**, a new map look preset (Settings → Maps & realms → Map look): pen-script names, hand-wobbled ink borders, hatched lands, aged paper, a ruled frame and a compass rose.
- Each part is its own setting, so you can mix them with any look: **Lettering → Calligraphic pen script**, **Paper** (Parchment, Vellum or Sea chart: grain, stains and darkened edges over the map), **Ruled frame** (a double rule with flourished corners) and **Compass rose**. Names use your Map labels font if you set one, else a script font your system has.

## 2.5.0 — 2026-11-09

### Toolbars, one pattern
- Every view's toolbar now reads the same way: on the left what you are looking at (mode, search, folder, subject), then one **Options** button, and on the right zoom out, zoom in, fit and New.
- **Options** holds the switches and number boxes that used to crowd the bar: the family tree's generations, siblings, relationships and follow; the timeline's grouping, calendar, importance, row height and *seen by one person*; the connections view's steps, names, link drawing and fading; the org chart's levels and ties; the lineage, calendar and houses views' switches. One-off actions (How are two people related?, Convert a date, World settings) sit at the bottom of the same panel.
- When a view is showing something you would not guess from its look, such as history as one person knew it, a chip shows it and clears it.

## 2.4.0 — 2026-11-09

### One list of actions
- Obsidian's command palette used to list 59 UniverseView commands. It now keeps eight (Dashboard, Actions…, the quick menu, New note, Quick creator, the inspector, Undo, Jump to) plus the commands that edit the open note. **Actions…** opens a searchable list of everything else: every view, export, check and tool, and the dashboard's Tools tab runs the same actions. Hotkeys you set on a command that left the palette no longer fire: put them on Actions… or run it from there.

## 2.3.0 — 2026-11-09

### Fewer settings tabs
- Settings now has five tabs: Look & cards, Notes & families, Time & calendars, Maps & realms and About. The larger ones hold sub-tabs (for example Look & cards: Theme & colours, Surface & motion, Views, Inspector & icons). The dashboard's Settings tab and Obsidian's own settings window use the same layout.

### Tactile reaches the file explorer
- In the Library and the Files panel, Tactile now sinks the search box, sets the tree in a tray, puts the file icons on plates and presses the selected row in, each following its own part switch.

## 2.2.1 — 2026-11-09

### Fixed
- The dashboard's Settings tab showed only part of the old Look & cards page after the 2.2.0 split. It now has a tab for each new page (Theme & colours, Surface & motion, Views, Inspector & icons, Notes, Families, Time & calendars, Maps, Realms & tiers, Map tools, About), and the Tactile style section shows there too while Tactile is on.

## 2.2.0 — 2026-11-09

### Settings, rearranged
- The long **Look & cards** page is now smaller pages: Theme & colours, Surface & motion, Views, Inspector icons & tips, and About. Notes split into Notes and Families & relationships, and Maps and Realms & tiers are separate. Pages show their current choice (the theme, Flat or Tactile).
- **Tactile style** has its own section on Surface & motion, shown only while Tactile is on: a Parts menu (everything, controls only, files only, or custom), a switch for each part, a Strength slider from 20% to 220%, and a folder colour.

## 2.1.1 — 2026-11-09

### Add relatives by name
- The family tree's toolbar, a card's right-click menu and the inspector have **Add relatives by name…**: pick parents, children, partners or siblings and type one name per line. No notes are made. Each name becomes a link on a note you already have, and the tree draws it as a card marked *Not created yet*; click it to write it up when there is something to say. A name that matches someone in the vault links to them, and names already linked aren't added twice.

## 2.1.0 — 2026-11-09

**A tactile style**
- Settings → Look & cards → *Surface style*: *Tactile* gives UniverseView's own tabs, buttons, fields and panels a physical feel: raised keys that press in, folder tabs that join the page, inset fields and sunken sections. They're easy to tell from Obsidian's flat ones. It works with every theme, in light and dark. *Flat* stays the default.

- Tactile is made of parts you switch on and off one by one (*Tactile parts*: raised keys, toolbar, inset fields, folder tabs, sheets and wells, pressed headings, icon plates, folders and notes), with a *Depth* of subtle, normal or deep and a colour for folders.
- In the Library and the Files panel, tactile draws folders as manila folders with a tab and notes as sheets of paper (your file tints still show). Icons come back on small raised plates in headings, tabs and buttons, where the flat style leaves them out.

**Embeds are named UniverseView**
- Embedded views are now written `universeview-timeline`, `universeview-family`, `-graph`, `-lineage`, `-org`, `-map`, `-calendar` and `-houses`, in the insert commands, the docs and the example vault. The older `chronicle-` names still work in every note already written with them.

**A tour**
- On a first install, a short tour opens: what UniverseView does, how notes become views, and a step where you try on the themes and surface styles live and keep the one you like. Close it without carrying on and nothing changes. *Settings → Look & cards → Take the tour* (or the command *Take the tour*) brings it back. Anyone who already has UniverseView settings isn't shown it.

## 2.0.2 — 2026-11-09

**Fixes**
- A note made with the Quick creator keeps only the properties that have something in them. Blank ones from your template and the empty relationship lists (allies, rivals…) are no longer written, so it matches a note you wrote by hand. Notes made another way keep their template as before.

## 2.0.1 — 2026-11-09

**One tag scheme**
- Every tag says one thing, one way: what a note is (`#Place_County`, `#Character_Person`), what it belongs to (`#Group_Nation_United_States`) and facts about it (`#Character_Status_Dead`, `#Place_Size_Small`). The type words are always Character, Group, Place, Event and Map, and every note has one kind tag.
- *Move tags to the tag scheme* rewrites older tags (`#Nation_United_States`, `#Character_Dead`, `#Region_Small`, `#Title`) in the properties and in the text, after a review where you can leave any change out. Undo takes it all back in one step. Older tags keep working until you move them.
- New notes, land tags, kinds, the Quick creator and *Normalise all tags* all write the new tags. Settings → Notes explains them and keeps your older type tags for reading.
- Undo now also puts back changes UniverseView made to a note's text, unless you've written in it since.

**Timeline**
- Rows stay put when you zoom, arrows point where they should, and events are sorted by type.
- A nations lane: each nation's history is drawn as marks on its bar, a shape per category, with real reigns. The timeline and the lineage are now two modes of one view and share the same years and drawing.
- Lanes can be dragged into order.

**Notes and tags**
- Quick creator: Quick add is now a form in the inspector.
- *Normalise all tags* brings every note to the tags your vault already uses, after a review.
- Smart reader finds facts in your notes' text and adds only the ones you approve.
- The file tree moves notes and folders by dragging or with *Move to…*.
- Changing a note's type or kind can no longer drop it out of UniverseView. Land has one Kind box, where a region's landform is its kind.

**World setting**
- Choose medieval, modern or futuristic for the whole vault: the words for houses, ranks, tiers and kinds of place follow, and modern and futuristic vaults get a modern sample.

**Maps and looks**
- Textures take each land's colour; the inspector fits a narrow sidebar; the map, family tree and org chart no longer flash while they redraw, and the time slider redraws only when something changes.

**A quieter design**
- One set of corner sizes (small, medium, large) follows the Radius setting everywhere, and the default is smaller. Pills are gone from buttons, chips and badges.
- Selected buttons and chips are a plain fill, not an accent block, and the check mark on switched-on buttons is gone. The accent colour is kept for the one main action in a view, a current moment and links.
- Library, Overview, Board and the inspector use sections split by hairlines instead of boxed cards. Headings, tabs and buttons say what they are in words, without an icon each. Plain counts are text, not badges.
- Overview lists the views as an index, and Board shows its figures in one row.
- Map tool banners are neutral panels with an accent only on the main button. The legend uses small colour dots, and the border check panel loses its icon square.
- Tabs and buttons show their whole name: the dashboard's tabs, the inspector's tabs and the toolbars wrap onto another row in a narrow pane, instead of scrolling or dropping their labels.
- Timeline lane names are plain labels and bars have one even outline; family tree relation tags and generation labels are quiet; org chart logo tiles are neutral. Colours that mean something (types, houses, groups, your file tints) are unchanged.

**Fixes**
- Undo puts back only what a step changed, follows renamed notes, and survives a restart. Occupation shows everywhere.
- Stale inferred links clear, date ranges split one way everywhere, and saving a note's text alone no longer redraws every view.
- A first run with a sample world.

## 2.0.0 — 2026-11-06
UniverseView is now one dashboard for your whole world. This brings together everything from 1.3 to 1.8, listed in full below.

**The dashboard**
- The star button opens UniverseView in a single tab: big tabs down the side, smaller tabs along the top. Every view and tool lives there, and the left sidebar holds only the star.
- Links, right-click menus and commands open the view's tab in the dashboard. *Open in new tab* still gives a view its own tab.
- Switch any module off under Settings → Modules. Drag the big tabs into order, and drag, resize or hide the cards on Home and Library.
- Every view remembers its filters, layers and arrangement, and can go back to its defaults.
- Tabs answer at once: pages open in the background, and views behind another tab wait until they're shown.

**Files**
- Files panel: the Library's tree in Obsidian's left sidebar, with colours by realm and tier, search, filters and counts. Obsidian's Files gets a button to open it.
- Library has room: the tree and details resize, and its home shows problems, recent notes, saved views and how complete your world is.

**War and maps**
- Occupation: `occupied:` on a war or battle puts the occupier's stripes over a land at those dates, with no change to its borders or realm. The Occupied tool paints part of a land.
- Play on the map runs the time slider through a war.
- Land painter, Push (move a neighbour's border in the same undo) and Stay on land (keep paint off the sea).

**Writing less**
- One-line forms for sides, holders, names, lands changing hands and dated links. A battle with no `sides:` fights as its war, and `alliance:` stands for its members. Everything already written still works.
- The inspector reads every form and saves the shortest. It used to drop one-line entries when you edited them.

**Inspector and design**
- About shows what the editor holds: sides, battles, holders, names, occupations and any other property on the note.
- Flat cards, solid panels, sentence-case labels and quicker hover cards across every view. Themes keep their own shadows.
- The *Frosted glass* setting is gone. The Atelier theme keeps its glass.

## 1.8.0 — 2026-11-06
- **Occupation**: `occupied: "[[Virginia]] by [[United States]] (1861 – 1865)"` on a war or battle. At those dates the land keeps its owner's colour with the occupier's stripes over it, and its borders and realm don't change.
- **Occupied areas**: the map's Occupied tool paints part of a land held for a while, with dates, apart from real borders. Right-click one to delete it.
- **Play a war**: *Play on the map* in the inspector runs the time slider through a war.
- **Push neighbours back**: Brush can take land from a neighbour, moving both borders in one undo.
- **Stay on land**: brushing on an image map keeps paint off the sea.
- **Land painter**: the palette button on the map lists your lands: pick one and paint, pick the next.
- **Cleaner design**: flat cards unless a theme gives them shadows, solid panels instead of frosted glass (the Frosted glass setting is gone), sentence-case labels, no glows or hover wiggles, and everything arrives at once.
- **Inspector**: About now shows sides, battles, holders, names, lands changing hands, occupations, birthplaces and every other property written on the note, in the dashboard's style.

## 1.7.0 — 2026-11-06
Shorter ways to write what used to take a block of properties, and the inspector now reads them all and saves the shortest.
- **Sides**: `sides: "[[A]], [[B]] vs [[C]]"` on one line, or grouped by side (`The Crown (won): ["[[A]]", "[[B]]"]`), or `outcome:` once for everyone.
- **Battles fight as their war**: a battle with no `sides:` shows its war's parties. List them only where it differs.
- **Alliances**: `alliance: ["[[A]]", "[[B]]"]` on a note, then name that note as one party.
- **Holders and names**: `1220 C.E.: "[[William]]"`, each until the next.
- **Lands changing hands**: `"[[Land]]: [[Old realm]] > [[New realm]]"`, several lands to a line.
- **Any dated link** (cultures, memberships): `"[[House]] (king, 1220 – 1258)"`.
- The inspector used to drop one-line entries when you edited them; it keeps them now. Everything already written still works.

## 1.6.0 — 2026-11-06
- **Links stay in the dashboard**: right-click menus, links and commands that open the map, a family tree or any other view now bring you to its tab in UniverseView, opening the dashboard if it's closed. *Open in new tab* still opens its own tab.
- **Views remember**: every view keeps its filters, layers, focus and arrangement for next time, even after the dashboard closes. The arrow at the top right puts a view back to its defaults; *Reset all views* is under Settings → Modules.

## 1.5.2 — 2026-11-06
- Cards move like the big tabs: drag one by its title at any time. Its corner, shown on hover, resizes it, and right-clicking its title hides it, restores its size, or resets the page. The grid button is still there for columns and hidden cards.

## 1.5.1 — 2026-11-06
- Cards and big tabs now really drag: they move as you go, the page scrolls at its edges, and it works with touch. Library's narrow column holds two cards sooner.

## 1.5.0 — 2026-11-06
- **Customise any page**: the grid button on Home and Library lets you hide cards, drag them into order, resize them from the corner and choose how many columns. Each page remembers its own layout, and Reset puts it back.
- **Big tabs move**: drag them up or down, or right-click one to move it, hide it, show hidden tabs, switch to icons only or reset. Settings → Modules can reset tabs and all cards.

## 1.4.2 — 2026-11-06
- Library: the tree and details resize whichever way they sit, with a handle always in view, and stay side by side in much narrower panes.
- Library's home is about your world: problems, recent notes, saved views, how complete it is and statistics. Its basic settings are in Settings, and its tools on the dashboard's Tools tab.

## 1.4.1 — 2026-11-06
- The file trees take your file colours: names and bars by realm and tier, with the same strengths as Obsidian's Files, and each note's icons.
- A folder and its folder note are one row, as in Files. Click it to open the note; the arrow folds it.
- **How the tree looks** (the sliders button): colour names, bars, both or neither; folder notes as folders; kinds; counts; compact rows.
- Obsidian's Files gets a button to open the files panel, and the panel one to go back.

## 1.4.0 — 2026-11-06
- **Files panel**: the Library's tree in Obsidian's left sidebar, beside Files, at full height. Search, filter by type, counts and problems at a glance; click a note to open it, and the panel follows whatever note is open. Switch it off under Settings → Modules.
- **Library has room**: drag the tree wider, and hide the summary or the details from the toolbar. With details hidden, clicking a note opens it. The summary is one slim line, and the theme and motion menus moved out of its toolbar (they're in Settings).
- File trees work from the keyboard: arrows move, right and left open and close folders, Enter opens.

## 1.3.2 — 2026-11-06
- Calmer dashboard: a plain star, neutral selected tabs, flat tool cards with quiet icons, sentence-case headings. Overview in the dashboard drops the tiles that repeated its tabs.
- No more lifting on hover or blur behind dialogs.

## 1.3.1 — 2026-11-06
- Dashboard tabs answer at once: pages open in the background while you work, each view draws once instead of twice, and views behind another tab wait to update until they're shown.
- A very large map picture no longer brings up the "map hasn't appeared" report while it's still preparing, and the report clears once the map shows.
- The left sidebar now holds only the UniverseView star. *Sidebar button for every view* brings the others back.

## 1.3.0 — 2026-11-06
- **One dashboard for everything.** The new star button opens UniverseView in a single tab: big tabs down the side (Home, People, Groups, Places, Time, Library, Tools, Settings), smaller tabs along the top. Every view lives there, and links between views stay inside it. Each view can still open in its own tab.
- **Modules**: Settings → Modules switches any view or set of tools off, everywhere it shows.
- **Tools**: every tool is now a card under Write, Ask, Check, Tidy and Share, so none depend on remembering a command.
- The sidebar can be dragged wider or narrower, down to icons only; pages stay as you left them when you switch tabs.
- The star logo, on the ribbon and in the dashboard.
- Selected filter chips in toolbars are readable again (their text had turned the same colour as their background).

## 1.2.1 — 2026-11-02
- Stylesheet tidy-up for Obsidian's style review: no property declared twice in one rule. Nothing looks different.

## 1.2.0 — 2026-11-02
- **Needs Obsidian 1.13 or later.** Settings use Obsidian's new settings pages: five pages (*Look & cards*, *Notes*, *Time & calendars*, *Maps & realms*, *Map tools*), and every setting is found by Obsidian's own settings search. A section's help is the ? beside its heading. Opening settings from a view's settings button shows that view's settings first.
- The facts infobox in a note (`chronicle-facts`) shows again; it had collapsed to nothing.
- Exporting a picture reads the vault's own images through Obsidian, so they're embedded byte for byte.
- Styles reworked for Obsidian's style review: no `!important`, `:has()`, `all: unset` or multi-column layout. Small differences: the relationship groups on the dashboard line up in a grid, and invalid table cells are underlined straight instead of wavy.

## 1.1.3 — 2026-11-01
- Notices you can click (a file just saved, a saved view's link) respond to a click on their message, without Obsidian's deprecated notice element.
- The red Merge buttons in tidying use the warning style directly instead of a deprecated method.

## 1.1.2 — 2026-11-01
More fixes from Obsidian's community directory review.
- Deleting a note from the inspector, or a calendar in Settings, asks in an Obsidian dialog instead of the browser's.
- Property values that are lists or objects are read as text properly, never as "[object Object]".
- Settings read from disk, frontmatter and other plugins' data are typed throughout, with no `any`.
- Button actions that save or reload handle their work properly; elements are made with Obsidian's helpers; slider values use Obsidian's own display.
- A few placeholders and labels in sentence case.

## 1.1.1 — 2026-11-01
Fixes for Obsidian's community directory review.
- Needs Obsidian 1.7.2 or later (it uses Obsidian's own trash, which respects your deletion setting, and its way of revealing a view).
- Tag colours use a constructed stylesheet instead of a style element; map layers are stacked in the stylesheet; styles are set through Obsidian's helpers.
- No more `any` reaching into Obsidian's internals: the few internal parts used (other plugins, Templater, Dataview, the file explorer) are typed in one place.
- Release files come with signed build provenance (GitHub artifact attestations).
- Smaller tidy-ups: command names without the plugin's name, the settings heading *About*, unused code removed.

## 1.1.0 — 2026-11-01
- **What's new**: after an update, a window shows what changed since the version you had, and the whole version history is one click away (the *What's new* command, or Settings → Look & cards → About). Each version folds open; the newest is open. *Show what's new after an update* turns the window off.
- The changelog lists every version back to 0.7, the earlier ones pieced together from the chat history the plugin was built in.

## 1.0.0 — 2026-11-01

The first stable release. Since 0.26 most of the work has gone into the map: drawing and editing territories on real hand-drawn maps, looks in the style of grand strategy games, and speed.

### Map editing
- **Click a territory and its editing panel opens** along the bottom of the map with every tool for it: Reshape, Simplify, Expand, Brush, Grow, New area, Fill, Dates, New borders, Split, New land, Route, Map notes, Import, Check, Erase and Delete. Each has a one-key shortcut (R, S, E, B, G, F, D, X, T, C), shown on its tip.
- **Expand** circles new land and joins it to the same area; **Brush** paints land on or rubs it out. Corners the area already had stay put, and new ground stops at the neighbours' borders (*Keep off other lands*).
- **Fill land / sea**, a paint bucket by ground: click land and all the land joined to it fills, whatever is drawn on it, up to the coast, rivers and other territories; click water and the water fills. *Cross rivers* carries on past rivers; *Close gaps* stops leaks through a faint river or a hairline gap, and small pockets left beside the fill join it. *Fill same colour* keeps the colour-based fill. Fill started from the toolbar joins the area it overlaps instead of drawing a second one over it.
- **Simplify** takes out corners that barely change a border, so it's quicker to edit, keeping real detail like a jagged coast. Corners shared with a neighbour go from both borders, so they stay matched. The corner count is previewed before saving.
- **Snapping to coasts and rivers**: corners snap onto the water in the picture, read at the detail shown on screen. Between two snapped corners the line follows the neighbour's border or the coastline, all the way round winding coasts and into deep inlets, over a pixel or two where a painted river fades, and never across land.
- **Borders kept sound on every save**: spikes (including thin wedges from a slipped corner), loops and crossed borders are taken out, and small gaps left enclosed against the neighbours join the territory being saved. *Check borders → Fix all* does the same across the whole map, gaps along rivers included.
- **Map notes**: arrows and lines can be finished with *Finish*, *Undo point* takes back a point, and *Done* keeps one in progress instead of throwing it away. The points and arrowhead show as you draw.
- Drawing works with a finger on phones and tablets: one finger draws, two move the map.

### Map looks
- **Look presets**: *Standard*, *Grand strategy* (bold political colour and a strong border glow, like Crusader Kings or Europa Universalis), *Old atlas*, *Hand-drawn fantasy*, *Clean political* and *Terrain first*. Each sets fills, border colour, lettering, the border glow, roughness, rivers and every tier's style. Save your own look as a preset; switch with the *Map look: switch preset* command.
- **Realm border glow**: a soft band of each realm's colour just inside its border, fading inwards, strongest close up where the fill thins out (*Off*, *Soft* or *Strong*).
- **Rivers drawn as water**: river routes become a curved blue ribbon between darker banks, narrow at the source and widening to the mouth. Width and colour are in settings.
- **Roughen borders**: long straight borders drawn with a hand-drawn wobble. Only the look changes; the notes keep their few corners, borders go plain while a tool is open, and neighbours sharing an edge wobble together.
- Territory styles' line (solid, dashed, dotted) and texture now show on realm borders and on lands shown as their realm.
- Realm borders run along the territories' own edges, with no doubled lines and no gaps around small islands.
- **Tier names of your own**: call the tiers what your world calls them (State and County, Province, Sector…), with presets.

### Settings
- **A new Map tools tab**: snapping, following borders and coasts, keeping off other lands, brush size, and the Fill and Simplify defaults. Choices made on a tool's banner are remembered there.
- **Everything the Style Settings plugin offered is built in** under *Look & cards → Views*: timeline row height and label size, family tree card size, gender tints, and a flat style. The Style Settings plugin is no longer needed.
- **Kind of place** is grouped (settlements, defences, buildings and sites, nature, space), every kind in it reads as a place, and titles' tiers (kingdom, province, county…) are left to the Tier setting.

### Views
- **Family tree**: *Everyone related* to a person, cards as proper panels, and a cleaner look.
- **Timeline categories**: battles, treaties, coronations and more, each in its own colour and lane, any of them hidden.
- **Culture lineage** scrolls and zooms like the timeline.

### Faster and steadier
- The map's strategy look is redrawn only when what's shown changes, each realm's drawing is reused, and realm outlines are worked out in idle moments. A typical zoom does about half the work it did, without the long pauses when a realm first splits open.
- The border glow is drawn without a blur filter, and names are sorted out without laying the page out again for each one.
- Tool sliders save settings once they settle rather than on every step, so Sync has far less to carry.
- Hover cards come back after a scroll or click while the pointer stays on the same territory, and stay away while a map tool runs.
- On phones: fixes to Fill, family tree cards, pinch zoom, map panning and the layout. A notice offers to reload when an update arrives (on desktop too).

## 0.38.0 — 2026-11-01
- The map's strategy look is redrawn only when what's shown changes; each realm's drawing is reused; the border glow uses far fewer lines and points; realm outlines are worked out in idle moments.

## 0.37.5 — 2026-11-01
- Kind of place: every kind reads as a place, the list is grouped, and titles' tiers and repeats are left out.

## 0.37.4 — 2026-11-01
- The border glow is drawn without a blur filter; names are sorted out in one pass. Hover cards come back after a scroll or click and stay away while a map tool runs.

## 0.37.3 — 2026-11-01
- Clicking a territory opens its editing panel at once.

## 0.37.2 — 2026-11-01
- Map notes: arrows and lines have *Finish* and *Undo point*, and *Done* keeps one in progress.

## 0.37.1 — 2026-11-01
- Tool sliders save settings once they settle. One-key shortcuts on the territory panel. *Map look: switch preset* command.

## 0.37.0 — 2026-11-01
- Map look presets, built in and your own.

## 0.36.4 — 2026-11-01
- The realm border glow is no longer cut off along straight borders.

## 0.36.3 — 2026-10-31
- Small gaps a territory leaves enclosed against its neighbours join it when it's saved; *Fix all* fills enclosed gaps along rivers too.

## 0.36.2 — 2026-10-31
- Thin spikes are taken out of a border when it's saved.

## 0.36.1 — 2026-10-31
- Fill takes in small leftover pockets of land beside what it filled.

## 0.36.0 — 2026-10-31
- Settings overhaul: the Style Settings options built in (*Views*), a *Map tools* tab, the realm border glow's strength, and river width and colour.

## 0.35.0 — 2026-10-31
- Realm borders keep small islands' thin tips. A soft glow of each realm's colour inside its border, in the style of grand strategy games.

## 0.34.1 — 2026-10-31
- Fill from the toolbar joins the area it overlaps. The territory panel gets the Draw tools.

## 0.34.0 — 2026-10-31
- *Fill land / sea*: a paint bucket by ground rather than colour.

## 0.33.1 — 2026-10-31
- Following coasts and rivers: winding coasts, deep inlets and small breaks in a river, never across land.

## 0.33.0 — 2026-10-31
- Rivers drawn as water, widening towards the mouth.

## 0.32.1 — 2026-10-31
- Territory styles' line and texture show on realms.

## 0.32.0 — 2026-10-31
- *Simplify*: fewer corners, with shared borders kept matched.

## 0.31.0 — 2026-10-31
- *Roughen borders*: a hand-drawn wobble on long straight edges, shown only.

## 0.30.3 — 2026-10-31
- *Fix all* fills only sliver-sized pockets.

## 0.30.2 — 2026-10-31
- Territories are saved sound (no spikes or loops); the border check finds real gaps; *Fix all*.

## 0.30.1 — 2026-10-31
- Sharper water snapping and fill, lines that follow borders between corners, and drawing by finger.

## 0.30.0 — 2026-10-31
- *Expand* and *Brush*: grow the same area by circling or painting land.

## 0.29.0 — 2026-10-31
- Snap borders to coasts and rivers; timeline categories; the culture lineage scrolls and zooms like the timeline.

## 0.28.3 — 2026-10-31
- The update notice works on desktop too.

## 0.28.2 — 2026-10-31
- Realm borders follow the territories' own edges (no doubled lines).

## 0.28.1 — 2026-10-31
- Panning the map by touch works again.

## 0.28.0 — 2026-10-31
- Family tree overhaul: *Everyone related*, cards as panels, a cleaner look. Smaller editing panels on phones.

## 0.27.1 — 2026-10-31
- Phone fixes: Fill, family tree cards, pinch zoom and the layout.

## 0.27.0 — 2026-10-31
- Tier names of your own (with presets); United States examples.

## 0.26.0 — 2026-10-31
- Ready for release: licence, release workflow and a private GitHub repository. A notice offers to reload when an update arrives.

## Before 0.26

The project wasn't in a repository before 0.26, so these entries are pieced together from the chat history it was built in: what was asked for, version by version. Smaller releases in between (the `.1`, `.2`… after each) were quick fixes to what that version added. Versions before 0.7 left no record.

### 0.25.0 – 0.25.5 — 2026-10-31
- 0.25.0: the strategy map look, in the style of Crusader Kings 3 and Europa Universalis: solid realm colours from afar, bold realm borders and names curved across the land.
- 0.25.1: a county missing from the map shows again.
- 0.25.2 – 0.25.5: the plugin enables and the map opens on iPhone, including very large map pictures, shown from a smaller copy on phones.

### 0.24.0 – 0.24.1 — 2026-10-31
- Fixes found by the data checks applied across the vault, and the features from 0.23 finished.

### 0.23.0 – 0.23.8 — 2026-10-31
- A large round of new features and polish across every view, with bug fixes and optimisation.

### 0.22.0 – 0.22.11 — 2026-10-31
- Map notes and the territory editor updated; the map toolbar, the settings page and the timeline overhauled; the dashboard and inspector refreshed.
- Right-click menus tidied (Edit territory apart from Delete; *Inspect* when right-clicking a file).
- Fixes to counties whose areas drew wrongly.

### 0.21.0 – 0.21.7 — 2026-10-31
- The territory tools (shared corners, filling to neighbours, an area's dates…) given one consistent look, then gathered into one *Edit territory* tool with tabs; later the bottom editing panel.
- A delete button for territories and places, also on right-click.
- *Split from area* works.

### 0.20.0 – 0.20.2 — 2026-10-30
- Inspector overhaul: every identifier and fact, a new look, and more ways to customise it, the map and territories.

### 0.19.0 – 0.19.3 — 2026-10-30
- Shared borders done properly (growing to a neighbour adds the matching corner to it, so both move together); borders that change with wars and treaties; more from the feature list.

### 0.18.0 – 0.18.3 — 2026-10-30
- Realms and territories follow the look settings; bigger realms can be picked when zoomed out, and kingdoms appear with less zooming.
- Clean-up and fixes.

### 0.17.0 – 0.17.6 — 2026-10-30
- Geography (continents, sub-continents) told apart from sovereign realms, in the code and the note creator; the land tag standard.
- The lineage of groups restyled to match the other views.
- Settings keep their scroll position when changed; people found in their families.
- Credits to Folder Notes and Iconic in the description.

### 0.16.0 – 0.16.1 — 2026-10-30
- Ten new features from a brainstorm list.

### 0.14.0 – 0.15.1 — 2026-10-30
- Font options; icons and territories with many settings per type; settings made easier to find from every view; realms overhauled.
- The file explorer coloured by realm and tier (a county in a softer shade of its duchy), with more quality-of-life touches.

### 0.13.0 – 0.13.10 — 2026-10-28
- Hover cards: a proper delay that resets between items, a filling ring by the pointer, kept on screen and above every theme.
- Seas made editable and deletable in bulk; the realm view fixed.
- The calendar overhauled and its settings editable; plugin settings in tabs.

### 0.12.0 – 0.12.9 — 2026-10-28
- **Realm tiers** like strategy games: realms whole from afar, split into duchies and counties as you zoom in or click through.
- The inspector overhauled, built from parts, with the place's kind, size and map layer merged in; *held by* and the realm tree; the organisation view with overlords and family ties (cadet branches).
- Faster coast detection (no more freezing) and a more accurate road and river finder.
- Smarter hover cards: movable, opening after a set delay; help behind "?" tips like strategy games; less cluttered spacing.

### 0.11.0 – 0.11.5 — 2026-10-28
- Settings in the interface for the calendar and for everything tags tell the plugin.
- Map fixes: crashes, picture quality, and places missing from search and *Add place*.

### 0.10.0 — 2026-10-27
- The unified inspector; speed and ease of use; views that work together without clutter; the description showing every feature.

### 0.9.0 — 2026-10-27
- Renamed **UniverseView**. The calendar overhauled (in the spirit of Calendarium), the culture lineage restyled, and the *current year* for spans with no end.

### 0.7.0 — 2026-10-27
- The first versions: events and timelines, family trees, people and cultures, places and image maps with territories, a dashboard with places' size, layer and kind, organisation charts with logos, fading small territories, coast detection, *Fill territory*, views opened from shortcuts, menus and the sidebar, themes and customisation, movable and resizable modules, and many features from brainstorm lists.
