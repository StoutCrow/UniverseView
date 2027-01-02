# UniverseView for Obsidian

<picture>
<source media="(prefers-color-scheme: dark)" srcset="docs/media/hero-dark.jpg">
<img src="docs/media/hero.jpg" alt="UniverseView: timelines, family trees and maps, drawn from your Obsidian notes">
</picture>

**[▶ Watch the 45-second trailer](https://www.youtube.com/watch?v=ZJAmUIx-e4o)** · **[▶ Watch the full tour (15 min)](https://www.youtube.com/watch?v=I_OdCQ6nje0)** · [Take the tour](docs/SHOWCASE.md) · [What's new in 6.0](docs/whats-new/6.0.0.md)


> Full disclosure, **this was completely made with AI**. I 'dictated' it, but know jack about coding. It was coded completely by Claude, using different models: Opus 5.5, and Sonnet 5.5 advised by Opus.
> According to the AI, this plugin has over 1,300 unit tests and was exercised in a browser test harness. However it has not been reviewed line by line by a human developer. Back up your vault, and use Undo freely: every change UniverseView makes to your notes can be undone (the history button on any view lists them all).

Turn ordinary notes into **timelines, family trees, maps, calendars, organisation charts and more**, for history, genealogy, worldbuilding, fiction and tabletop campaigns. It handles fictional calendars and hand-drawn maps.

Your notes stay plain Markdown: UniverseView only reads properties (frontmatter, and Dataview inline fields if you use Dataview), and writes back only when you edit through it.

![Scroll to zoom from centuries to years, drag along the timeline, then switch to Lineage](docs/media/demo-timeline.gif)

### What it draws

<table>
<tr>
<td width="33%"><a href="docs/SHOWCASE.md#time"><img src="docs/media/grid/04-timeline.jpg" alt="Timeline of the Tudors"></a><br><b>Timeline</b><br>Events, lives and realms from millennia down to days.</td>
<td width="33%"><a href="docs/SHOWCASE.md#people-and-societies"><img src="docs/media/grid/07-family-tree.jpg" alt="Family tree of Henry VIII"></a><br><b>Family tree</b><br>Every partner, half-sibling and adoption, and how any two people are related.</td>
<td width="33%"><a href="docs/SHOWCASE.md#places"><img src="docs/media/grid/11-map.jpg" alt="Map of Tudor England with a journey and battles"></a><br><b>Map</b><br>The real world or your own image, with borders, journeys, battles and a time slider.</td>
</tr>
<tr>
<td><a href="docs/SHOWCASE.md#time"><img src="docs/media/grid/05-lineage.jpg" alt="Lineage of houses and realms"></a><br><b>Lineage</b><br>Houses, realms and faiths from founding to fall, with their splits.</td>
<td><a href="docs/SHOWCASE.md#people-and-societies"><img src="docs/media/grid/10-houses.jpg" alt="Houses over time"></a><br><b>Houses</b><br>Dynasties across the generations, with marriages and successions.</td>
<td><a href="docs/SHOWCASE.md#time"><img src="docs/media/grid/06-calendar.jpg" alt="Calendar month view"></a><br><b>Calendar</b><br>Your world's own months, weekdays, moons and holidays.</td>
</tr>
<tr>
<td><a href="docs/SHOWCASE.md#people-and-societies"><img src="docs/media/grid/08-inspector.jpg" alt="Inspector panel for Henry VIII"></a><br><b>Inspector</b><br>One side panel to read and edit the note you are on, in any view.</td>
<td><a href="docs/SHOWCASE.md#writing-notes"><img src="docs/media/grid/12-new-note.jpg" alt="New note window for a realm"></a><br><b>New note</b><br>A form for each kind of note: <i>Kingdom of England</i> is read as a realm.</td>
<td><a href="docs/SHOWCASE.md#library-and-tools"><img src="docs/media/grid/16-table.jpg" alt="Table of people"></a><br><b>Table</b><br>Any kind of note as a spreadsheet you edit in place.</td>
</tr>
<tr>
<td><a href="docs/SHOWCASE.md#find-your-way"><img src="docs/media/grid/01-overview.jpg" alt="Home: the world at a glance"></a><br><b>One dashboard</b><br>Every view behind big tabs, in one Obsidian tab.</td>
<td><a href="docs/SHOWCASE.md#writing-notes"><img src="docs/media/grid/14-embeds.jpg" alt="Views embedded in a note"></a><br><b>Embeds</b><br>Any view inside a note, from a short code block.</td>
<td><a href="docs/SHOWCASE.md#make-it-yours"><img src="docs/media/grid/25-themes.jpg" alt="Theme picker"></a><br><b>Themes</b><br>Seventeen looks that leave the rest of Obsidian alone.</td>
</tr>
</table>

**Every feature, with pictures:** the [showcase](docs/SHOWCASE.md). **How it compares** with World Anvil, Campfire, LegendKeeper, Kanka and others: [an honest table](docs/COMPARE.md).

### Install

1. In Obsidian, open Settings → Community plugins → **Browse**, and search for **UniverseView**.
2. Install it and turn it on. The dashboard opens.

Or with **BRAT** (*Add beta plugin*, then `StoutCrow/UniverseView`), or by hand: see [Installing](#installing).

### Try it in two minutes

1. Install it (above).
2. The dashboard opens by itself (later: the UniverseView mark, a star with an orbit, in the left ribbon).
3. On Home, pick **Add a sample world**: the Tudors, with a family tree, a map and a timeline to click through.
4. Press **+** on any view to add a note of your own. **Undo** takes back anything UniverseView changed.

## Where it is going

[![Where UniverseView is going: Built, Next, Then, Later](docs/media/roadmap.svg)](ROADMAP.md)

Ideas, not promises, and no dates: see the [roadmap](ROADMAP.md), or how it got here on the [timeline of every version](https://stoutcrow.github.io/UniverseView/timeline.html).

## New in 6.0

**Running a table.** *Preview as players* turns the views to show only what your players know, *Reveal to players* lets a secret out, and a player-safe copy says what it leaves out. `## Seen by <name>` sections in a note switch as you read.

**Ties you can see.** Rest the pointer on a person, realm, battle or place and lines show its family, allies, enemies and holders, in the views and down the side of the Files panel.

**Stories and maps.** A plot grid of chapters and plotlines, hex grids with travel counted in them, maps inside maps, dates that follow other dates, and French settings.

**Telling it.** A history reader, one continuity report, imports from Azgaar, Watabou and Wikidata, more succession laws, and time-lapses saved as video or GIF.

**Motion that can be turned off** with one switch. The full list is in the [changelog](CHANGELOG.md) and [what's new in 6.0](docs/whats-new/6.0.0.md).

## New in 5.3

**One window for land.** *New borders* changes a land from a date, *End* stops it existing, and *Delete* removes it, all from the same window, with Undo. Realms can carry on from ones that ended, and houses can be continuations or branches of each other.

**Making and finding things.** The New note window, the inspector and the Library ask the same boxes for each kind of note, coats of arms go on any note, and the forge does what Armoria does. The calendar's month and *Coming up* pages are redrawn.

**5.3.1: events, eclipses and ages.** Events repeat every few years, weeks or full moons and can last several days, eclipses are total or partial, and ages such as a society's golden age show on the calendar and timeline, each with its own look if you like. See *Calendars* below.

A full check of the code, views and words fixed what it found. See the [changelog](CHANGELOG.md) and [what's new in 5.3](docs/whats-new/5.3.0.md).

## New in 5.2

**A calmer map.** The map's controls sit in its corners, like a strategy game: the land you picked top left with its Borders, Holders and History, the story clock top right, problems top centre, the key and ranking folded bottom left and the map modes bottom right. Everything else is map. It all follows your theme.

![England in 1540 on the 1579 map: the land window top left, the story clock with its event heat top right](docs/media/5.2/map-corners.jpg)

**A time bar that moves at your pace.** Step through history by day, week, month, year or decade: Play moves one step at a time, scrolling over the bar steps forward or back, and a heat strip shows where your events cluster. **Era themes** give a period its own look as the clock passes through it, and **painting at a date** keeps borders, cultures and faiths in each land's history.

**Faster.** Big maps zoom and pan smoothly: textures are drawn once instead of on every frame, huge map pictures are prepared in the background without freezing the screen, and slow checks wait until you stop moving. The full list is in the [changelog](CHANGELOG.md) and [what's new in 5.2](docs/whats-new/5.2.0.md).

## New in 5.1

**The map, overhauled.** Paint land cover, letter seas and rivers along a line, and drop markers on any picture of a map; let the map read a picture for you (fill through texture, *Find all like this*). Every tool sits in one **Create** panel, a **mode rail** (Select, Paint, Shape, Draw, Pins, Travel) puts them a key away, realms fly their **flags**, and a **realm ranking** follows the time slider.

![The Tudor realms painted on Christopher Saxton's map of England and Wales, 1579](docs/media/5.1/map-overhaul.jpg)

**Coats of arms and flags in your theme.** Arms for every house and flags for every realm, drawn with [Armoria](https://github.com/Azgaar/Armoria) by Azgaar, offline, in each theme's own colours: muted inks on the paper themes, bright on the dark ones. In the **forge**, drag a charge anywhere, resize it by its corner and turn it by its dot, live, then save SVG or PNG.

![The forge in the Neon theme, the lion selected with its resize and turn handles](docs/media/5.1/forge-neon.jpg)

**One workspace.** Every tab is a kind of thing (People, Societies, Places, Time, Library) with its views and a **Tools** sub-tab, every view has the same toolbar in the same order, and one **New note** window makes everything: type a sentence (*Anne Boleyn, born 1501, daughter of Thomas Boleyn*) and the boxes fill in as you go. Views that show the same things are one tab with a switch, Home and the Board are one page, and UniverseView's views also work inside Obsidian **Bases**. The full list is in the [changelog](CHANGELOG.md); what comes next is in the [roadmap](ROADMAP.md).

## New in 5.0

**Every + opens the New note window**, filled in with what the button knew, and it reads names the way you write them: *Kingdom of England* is a realm, *Henry VII, King of England* offers *Henry VII Tudor*. Its sentence box at the top (Ctrl+Alt+Q opens the window) knows the same forms.

**One Options button on every view**, the Library, Table and Realms included, with a **?** on each choice saying what it does.

**Steadier timelines**: long bars stay put while you pan, and a life known only to have lasted *at least* to a year fades out instead of stopping.

**Cosmos** (once Starfield), framed panels with room inside, optional interface sounds, and a smaller, faster-loading plugin. The full list is in the [changelog](CHANGELOG.md).

## New in 4.6

**A New note window that fits each kind.** One button per type with its kinds under it: a realm, house, people, language, faith or organisation each ask their own questions. Tick name forms (*Kingdom of ...*, *House ...*, *The ... people*, *Dr. ...*), or type a name already dressed and it is read back. *King Henry I the Bold* offers *Henry I Whitmore the Bold* from the house you chose, and a form you write yourself is kept under Custom.

**Objects, creatures and languages.** A crown or a sword has a **journey** through the hands and places that held it, traced on the map and drawn on the timeline; a creature is listed where it is found; a language is a kind of society with its speakers.

**The New note window behind every + button.** Since 5.0, every plus opens the New note window, already filled in with what the button knew. Its sentence box (what the Quick creator was) turns one typed line into a note (`creature: Red Dragon, found in Wales`); Ctrl+Alt+Q opens the window too. People have a number (II, 3rd) and nicknames there and in the inspector's edit form.

**Relationships in one view.** Connections, Family tree and Organisation share one view with a mode switch. Partners and former partners are one list, and worked-out ties (heirs, siblings) are dashed with a tick to keep them in the note.

**Themes, animations and sounds.** New themes and a theme maker; titles written or typed out, buttons outlined and coloured in, cards dealt, lines drawing themselves; synthesised typewriter, keyboard, retro, synth, bubble and thud sounds. All of it is one switch each and off when your system asks for reduced motion.

**Easier to use and to translate.** "?" notes across the New note window, the inspector and every Options panel, with links to the settings they mean; a translation layer ([TRANSLATING.md](TRANSLATING.md)); five named steps of importance.

## New in 3.0

**A look you can build.** Every theme now brings its own buttons, tabs, panel edges, icon weight and heading style (Parchment: outlined buttons, folder tabs, ornate corner brackets and a flourish under its title; Cosmos: glowing buttons and capitals; Scholar: ruled buttons and small-caps headings). Settings → Look → Surface & motion shows each style as a live card, so you can swap any of them, add a font pair, and copy the whole look to another vault.

**Lighter maps.** *Simplify* is tried on first, with the old outline dashed and nothing saved until you press Apply, and it can run on every area at once. *Simplify as I draw* thins what Fill, Brush and Expand make. *Grow* has a live preview. *Roughen borders* now draws a shared border as one line, so it never overlaps a neighbour.

**Steadier everywhere.** Controls keep a fixed width, so the Options panel and toolbar no longer jump when a value changes, and hover cards open reliably. The side tabs and the About page show the running version and a build number that rises with every commit.

## New in 2.0

**One home for your whole world.** The star button opens UniverseView in a single tab, with big tabs down the side (Home, People, Groups, Places, Time, Library, Tools, Settings) and smaller tabs along the top.

- **Everything in one place**: every view lives in the dashboard, and links, right-click menus and commands open the right tab. *Open in new tab* still gives a view its own tab.
- **Made your own**: switch any module off in Settings → Modules, drag the big tabs into order, and drag, resize or hide the cards on Home and Library. Every view remembers its filters, layers and arrangement, and one click puts it back to its defaults.
- **Files panel**: the Library's tree in Obsidian's left sidebar, with colours by realm and tier, search, type filters and counts.
- **War and occupation**: lands can be held for a while without changing their borders. The occupier's stripes show at those dates, and *Play on the map* runs the time slider through a war.
- **Faster map painting**: the Land painter moves from land to land, Push moves a neighbour's border along with yours in one undo, and Stay on land keeps paint off the sea.
- **Short forms**: one line where a block of properties used to go.

  ```yaml
  sides: "[[Union]], [[Kansas]] vs [[Confederacy]]"
  transfers: "[[Texas]] (from [[Mexico]] to [[United States]])"
  occupied: "[[Virginia]] by [[United States]] (1861 – 1865)"
  ```

  A battle with no `sides:` fights as its war, and `alliance:` lets one note stand for all its members. The inspector reads every form and saves the shortest.
- **A fuller inspector**: About shows what the editor holds, from sides and battles to holders, names, occupations and any other property on the note.
- **A calmer look**: flat cards and solid panels, sentence-case labels, and tabs that answer at once. Themes keep their own character.

## Everything it does

**See your world**
- **Timeline**: events sort into lanes by type, and each nation's bar carries its history as marks: its wars and events, renamings, heirs and occupations, each category in its own shape (arrows for wars, diamonds for renamings, chevrons for heirs), with a key on the lane and the same shapes in the lineage. Drag lanes into any order (right-click a lane to reset it), with every row fixed however far you zoom (Alt + scroll makes the rows taller). From millennia down to days, framed on where your history happens (a creation myth ten thousand years back no longer squeezes it into a sliver). It has eras, eras inside eras, realms, groups, places and lifespans as spans, lanes by category (battles, treaties, coronations… each in its own colour, any of them hidden from the Categories menu), realm, group, place or person, arrows from causes to their consequences (leaving a long event at the moment the next one began), story chapters, and spans still going drawn to the *current year*. Drag events to change their dates; click one for its card (people, places, sides, battles) beside the timeline. One *Show* menu picks the layers, reigns and renamings included.
- **Family tree**: three layouts (tree, fan chart, over time), with half-siblings, adoption and pedigree collapse, and *How related?* for any two people.
- **Realms and dynasties**: who holds what, strategy-game style. Every title (kingdom, duchy, county, town) sits under its liege, read from what your notes already say (`location:`, `nation:`, tags like #Nation_United_States, or the folder note above), with its holder, their house and the ruler at the top. See it as a **realm tree**, as **dynasties** with their cadet branches and the titles each house holds, or as organisations; houses over time are one click away.
- **Cards for every realm, house and organisation**, with logos, holders, leaders and members. Alliances, rivalries, vassalage, trade and ties between people are drawn between the cards.
- **Lineage of groups** (the timeline's second mode: switch between Events and Lineage on its toolbar, keeping the same years, zoom and nation in view): realms, houses, faiths and peoples from founding to fall, in lanes by kind, with splits and lines of descent, events and changes of leader on each bar, a legend to filter by kind, undated groups listed, and the picked group read in a side panel.
- **Connections**: a live graph of everything, with a time slider. Drag between notes to tie them.
- **Map**: the real world or your own image maps. It has territories, routes, journeys with travel times, travel rings, borders from seats of power, coasts and roads traced from the image, a different map image per era, compare side by side, map notes, a heat map, grouped pins, and **realm tiers**: realms show whole from afar and split into their duchies and counties as you zoom in (or double-click them); a click picks one, with a trail back out, and pins and the legend coloured by realm, liege or house with who holds each.
- **Calendar**: your world's calendar as months, a week, a year, or what's coming up, with a go-to-date box, keyboard moves and anniversaries. It has weekdays, festival days outside the weeks, leap years, any number of moons, seasons, holidays, repeating events, birthdays and story chapters, and a converter between calendars.
- **Table**: any kind of note as a spreadsheet you edit in place.
- **The UniverseView dashboard**: every view and tool in one tab, with movable big tabs, modules you can switch off and pages you can rearrange.
- **Library, Board and Overview**: browse, check and arrange everything; boards hold any mix of views.

**Work on it**
- **Realms** (Ctrl+Alt+K): every realm as a tree of its titles, every house with its cadet branches, and every other group (faiths, peoples, guilds), with each one's full panel beside the list.
- **Inspector** (Ctrl+Alt+I): one side panel for the note you're on, in any view, built from parts rather than text: its picture and chips, its place in its realm, its span against today with its events, numbers at a glance, every linked person, place, group and title as a clickable chip, relationships coloured by kind; who it's under, who holds it and its vassals (or, for a person or house, everything they hold), with its kind, pin size and map layer; and a layered edit form. Tabs for its timeline, its place on the map, what links to it, and how UniverseView reads it.
- **Hover cards** on everything: pin them, drag them by their handle and stack them to compare. How long before one opens, and how long it stays, are in Settings (hold Alt to open one at once); keys while one is open: P pin, I inspect, E edit, O open.
- **New note from a line** (Ctrl+Alt+Q, the + in the inspector, or any + button in a view): one line in the sentence box at the top of the New note window fills in the form below with what matters for that kind of note; one per line, with `all:` for what they share, makes several. Everything can be set by hand, and tags follow your vault's own standard as you go (`#Event_War` where your events use that pattern). *More about it* folds away the rest (also called, died at, lives at, partners, children, caused by, led to, population, terrain, picture, colour).
- **New notes filed where they belong**: James II goes into House Whitmore's folder (Living or Dead), a fort into its county, an event where it happened.
- **Regions and realms**: geography (continents, sub-continents, islands) is told apart from ruled land (kingdoms, duchies, counties), so a kingdom lying in a sub-continent stays sovereign. A **land tag standard** asks what each note is (title or region, tier, size) and writes `#Title #Province #Region_Small` or `#Region #Region_Enormous`, with a review of every place before anything changes.
- **Territories you shape**: split a land off an area by drawing a line, draw new lands inside one, styled edges (inner band, double line, glow, shadow) and textures (hatching, dots, parchment grain) per tier. Lands split from their realm when zoomed in and merge back into it zoomed out; moving a pin or area into another land moves its note there.
- **File explorer**: folder notes built in (click a folder to open its note, the note itself hidden, names kept in step, live folder overviews), icons for each note's type and kind, colours by realm and tier (a county in a softer shade of its duchy), the path above a note in realm colours, optional tier ordering, and hover cards.
- **Relationships**: allies, rivals, enemies, mentors, liege and vassals, trade partners… set up ready to fill in on new notes, with the other side shown automatically.
- **World notes**: one note per world for its calendar, today's date, main map, travel speeds, succession rule and default relationships.
- **Fog of war**: see the map, timeline or graph as one character knows it.
- **Wars and battles**: a battle's `sides:` (who fought, on which side, who won) and its `war:`. Battles show on the map as crossed swords in the winner's colour, joined in order as their war's campaign, following the time slider; a war lists its battles and each side's wins in the inspector, and the Board has a *Wars* list. A battle with no `sides:` takes its war's. `occupied:` marks lands held for a while, shown as the occupier's stripes without moving any border, and *Play on the map* runs the time slider through the war.
- **Places with an address**: write only `located-in:` on each place and UniverseView reads the whole chain, Oklahoma City, Oklahoma County, Oklahoma, United States, with a set order of kinds (county inside state, city inside county) that *Check data* enforces. A place shows its address and what is inside it, and its People, Events and Groups include everything in the places inside it. Every place chip says where it is, pickers tell same-named places apart, and the timeline and map can be narrowed to *Only in a place* (and everything under it).
- **Events that lead and travel**: `lead:` names who led an event, and an event at a place lists its members, who count as being there on those dates (`participants: [[Anna]] (1066-1068)` for part of it). A journey, march or voyage takes `start-place:` and `end-place:`, and the map draws its path along your roads, rivers and sea lanes with a dot that moves as the time slider plays.
- **Where people are**: `residences:` (with dates) gives a person's default location. A person's panel lists the *Places been* (rolled up to county, state or country on a button) and answers *Where were they?* for any date. The map's *People at this date* shows everyone where they were at the slider's date, and *Check data* reports someone in two places at once, or between events too close for the distance.
- **Aliases**: Obsidian's `aliases:` are read everywhere, so `[[USA]]` finds the United States, search and the creator know every name, and *Check data* offers to turn a link with no note that looks like another note (USA, a slip of the keys) into that note's alias.
- **Undo history** (Ctrl+Alt+Shift+Z, or *Undo history* in any view's Tools menu): every change UniverseView made, newest first, with the notes it touched; undo one or go back to any point.
- **Settings search**: every setting shows up in Obsidian's own settings search.
- **Strategy map look** (the default; Look → Map style switches to Atlas): realms in solid colour from afar that thin out as you zoom in, one bold border round each realm with thinner ones for the lands inside, and realm names in spaced capitals curved across their land, with their arms when they have a logo. **Map modes**: colour the lands by realm, title, ruling house, culture or faith, or show the bare terrain.
- **Border check** (Draw → Check borders): overlaps, thin gaps, lands sticking out of their realm, partly covered lands, crossed borders and slivers, each with *Show* and a fix (close the gap, reshape, delete), or *Fix all* at once.
- **Map editing made for real maps**: click a territory for a panel of every tool; borders snap onto coasts, rivers and neighbours and follow them between corners; *Fill* works like a paint bucket over land or sea; *Expand* and *Brush* grow the same area; *Simplify* takes out needless corners while shared borders stay matched; and every save keeps borders sound (no spikes, loops or slivers between lands).
- **Map looks**: six presets (*Grand strategy* like Crusader Kings, *Old atlas*, *Hand-drawn fantasy*, *Clean political*, *Terrain first*, *Standard*) or your own saved looks; a soft glow of each realm's colour inside its border; rivers drawn as water widening to the mouth; borders roughened to look hand-drawn while staying simple to edit.
- **Map names where there's room**: each name sits in the open middle of its land (clear of its sub-lands when split open), sized to fit, and tilted along long thin lands.
- **Inspector saves as you go**: every field saves itself (a moment after you stop typing, or when you leave it), with Undo; no Save button.
- **Timeline lanes and clusters**: by realm, reigns sit with the title held and battles with each side; dots too close to tell apart become one marker with a count (click to zoom in).
- **Family tree for big houses**: fold any branch, *Find in this tree*, and the titles each person holds on their card.
- **Relatives without notes**: hover a card and use its **+** handles (parent above, child below, partner beside), or right-click → *Add by name*, to grow the tree by typing names, no notes made. Relatives with no note can have relatives too: their families are kept as lines in a `relatives:` property on a note that mentions them (`Bob + Mary > Carol, Dan` is a couple and their children; `Gwen + Hal` is just a couple), and the tree draws the whole branch. Click a *Not created yet* card for what you can do with it, including writing it up as a note.
- **One right-click menu**: Inspect, Open note and Open beside, then **Show in** (the views) and **Find out** (related to…, succession, why did this happen), with the view's own tools below and anything that removes last. **Alt+click** anything with a hover card (a card, a pin, a bar, a row) opens it in the inspector.
- **Realm tree you rearrange**: drag a title onto a new liege (or a house onto its parent house); loops are refused, and links are written so two notes of the same name can't be confused.
- **Calendar bars**: events lasting several days run across them as one bar.
- **Connections**: filter by kind of link, click to pick a note (its neighbours stay lit), and notes you drag stay where you put them.
- **Linked boards**: focus a board on one note, or turn on *Linked* and click anything in a module to focus every module on it.
- **Data checks that fix**: create missing notes, make a link into an alias, place a place on its map, or make a missing map note in one click; Inspect for the rest.
- **Several notes at once**: with several lines in the New note window's sentence box, it says how many notes it will make, one for each line.
- **Writing tools**: story continuity checks, who knows what, lines of succession, name and story ideas, ages and dates inside your text.
- **Smart reader** (Tools → Check, or the command): reads your notes' text for what their properties don't say yet: birth and death dates and places, occupations, when events happened and places were founded, and other people's dates ("[[Alice]] (b. 1200)", which goes on Alice's note). Each fact shows its sentence, you can edit it, and nothing is written until you press Add. Dates are read in the note's own calendar.
- **Normalise all tags** (Tools → Tidy): brings every note to the tags your vault already uses. Each spelling becomes the usual one, and a note gains the tags its folders, realm, kind and dates justify (`#Character_Dead` for someone with a death date, `#Event_War` for a war). You review every change, and one Undo reverses it.
- **Tidying**: duplicates (with merge), loose ends (including notes that share a name), moving notes into the folder notes they belong in, Living/Dead moves on a death date, tags updated when a note is renamed, tag clean-up, how complete a world is, text that contradicts the properties, and data checks.
- **Export**: PNG or SVG pictures, decorated maps, a world book, a whole website, and GEDCOM. GEDCOM import too.
- **Looks**: seventeen themes, and every view embeddable in a note.
- **Long lives and unknown dates**: `max-age: 750` on a person says how long they can live (the default is 110 years), so a long-lived elf with no death date is drawn as still alive, not as a dot. Brackets mark what you don't know: `]` before a date is "that or earlier", `[` after one is "that or later", so `lifespan: "]1800 - 1888 ["` means neither date is known, and a death written `1888 [` is an open end that fades out. Works for every date (born, died, founded, dissolved). Quote the value in YAML.
- **Quick note creation that fits the kind**: the New note window has one button per type with the kinds under it (a realm, house, people, language, faith or organisation each ask their own questions). Tick a name form (*Kingdom of …*, *House …*, *The … people*), or type a name already dressed and it is read back; *King Henry I the Bold* offers *Henry I Whitmore the Bold* from the house you chose.
- **Explained as you go**: "?" marks, tooltips and links into the right settings page in the New note window, the inspector and each view's Options panel.
- **Translations**: the interface follows Obsidian's language where a translation exists (French is being started; everything else shows English). Anyone can add or proofread a language without code: see [TRANSLATING.md](TRANSLATING.md).
- **Fits your vault**: reads Charted Roots, tag-typed vaults, lifespans like `1262 - 1294 C.E.`, and your own property names. Everything it changes can be undone.

What changed in each version is in the [changelog](CHANGELOG.md), and inside UniverseView: after an update a *What's new* window shows what changed since the version you had, and the action *What's new (version history)* (or Settings → Look & cards → About) shows every version.

## Installing

UniverseView isn't in Obsidian's community plugin list yet. Until it is:

- **With BRAT:** install the *BRAT* plugin from the community list, then *Add beta plugin* with this repository's address.
- **By hand:** from the latest release, download `main.js`, `manifest.json` and `styles.css` into a folder `.obsidian/plugins/universe-view/` inside your vault, then turn UniverseView on in Settings → Community plugins.

It works on desktop and on phones and tablets. Very large map pictures (over 4,096 px across) are shown on phones from a smaller copy the desktop app saves in `UniverseView/Map copies/`, so open such a map once on a computer.


## Quick start

The dashboard opens by itself after installing. In a vault with nothing for it yet, Home offers to read your notes, add a small sample world (the Tudors), or start from scratch. To set a note up by hand:

1. Give a note a `type` property: `event`, `person`, `culture`, `place` or `map`
   (synonyms like `character`, `faction`, `nation`, `city` work too, as do tags like `#person` or folder rules).
2. Add a few properties:

```yaml
# Events/Battle of Bosworth Field.md
type: event
date: 22 August 1485      # or 1485-08-22, August 1485, c. 1485, 350 BCE, 1480..1485
end: 22 August 1485
participants: ["[[Henry VII]]"]
places: ["[[Bosworth Field]]"]
cultures: ["[[House of Tudor]]"]
importance: 5               # 1–5
```

```yaml
# People/Henry VII.md
type: person
born: 1457-01-28
died: 1509-04-21
parents: ["[[Edmund Tudor]]", "[[Margaret Beaufort]]"]
partners:
  - person: "[[Elizabeth of York]]"
    from: 1486-01-18
cultures:
  - culture: "[[House of Tudor]]"
    from: 1485-08-22
    role: Founder
relations:
  - person: "[[Margaret Beaufort]]"
    kind: mentor
```

### What someone belongs to

A person (or a place) can belong to groups, and UniverseView keeps five questions apart: their **realm** (which realm they live under or serve, with dates when it changes), their **house** (their family or lineage), their **culture** (the people they are of), their **faith**, and any **organisations** (guilds, orders, armies, companies). Anything else is an *other group*. The edit form has a row for each, and the inspector, the hover card and the family tree show them the same way.

Each answer comes from the *kind* of the group note it links to, which you set on the group (`kind: house`, `#Group_House`; a realm keeps its tier word, such as kingdom or county). Write them in whichever property you like: `allegiance:` and `realm:` are realms, `family:` and `house:` are houses, `faith:` and `religion:` are faiths, and the general `cultures:` holds the rest.

```yaml
# People/Henry VII.md
allegiance: "[[England]]"
family: "[[House of Tudor]]"
faith: "[[Church of England]]"
```

*Fix kinds and tags* proposes a kind for groups that have none, worked out from their name and tags, for you to review.

```yaml
# Places/London.md                     # Places/Hampton Court Palace.md (on an image map)
type: place                            type: place
coordinates: [51.507, -0.128]          map: "[[Tudor Map]]"
located-in: "[[England]]"              position: [330, 520]   # pixels from top-left
```

```yaml
# Tudor Map.md
type: map
image: "[[tudor-map.png]]"
```

Only write each relationship once — UniverseView infers children, siblings, the other side of a partnership, members of a culture and events at a place.

3. Click the **star** in the ribbon to open the dashboard, or use the command palette: "UniverseView: Actions..." finds every view and action by name.

## Opening the views

- **Left sidebar:** the star opens the dashboard, with every view behind its big tabs. Home has a summary of your world, quick “New …” buttons, key events, houses, people, places and recent edits. *Sidebar button for every view* in Settings gives each view its own button too.
- **Shortcuts:** none are set for you, so they never clash with yours. Turn on *Suggested shortcuts* (Settings → UniverseView → Look & cards) for the ones below, or set your own in Settings → Hotkeys (search “UniverseView”). The shortcuts named elsewhere in this README are these suggested ones.

  | Ctrl+Alt (⌘⌥ on Mac) + | Opens |
  |---|---|
  | U | Dashboard (every view behind its tabs) |
  | O | Overview |
  | H | Library (files, relationships, settings) |
  | B | Board (your own arrangement of views, on Home) |
  | T | Timeline |
  | F | Family tree |
  | G | Relationships graph |
  | L | Lineage |
  | K | Realms (or your world's word for them) |
  | R | Organisation chart |
  | S | Houses (or your world's word for them) |
  | M | Map |
  | A | Calendar |
  | W | Today |
  | E | Table |
  | C | Menu of all views and actions |
  | N | New note |
  | Q | New note, or several from lines |
  | I | Inspector |
  | J | Jump to a note in the view that suits it |
  | D | Detect types and relationships |
  | Z | Undo the last change UniverseView made |
  | Y | Redo it |
  | Shift+Z | Undo history |

- **Right-click** a note, a link, a tab or inside the editor: *Inspect*, *Show in* (Timeline, Family tree, Map, Connections, Library…), *Find out* (how two people are related, the line of succession, why an event happened) and *More* (add a relative, *Add event here…*). Right-click a **folder** for its overview, timeline, map or graph.
- **Command palette:** type “UniverseView”. A few commands live in the palette itself (the dashboard, the quick menu, New note, New note or several from lines, the inspector, Undo and Jump to). **Actions...** opens a searchable list of everything else: every view, export, check and tool. The dashboard's Tools tab offers the same actions as cards. Right-clicking a tile on the overview offers *Open in new tab*, *Open to the right* and *Add to board*.

## Views

| View | What it does |
|---|---|
| **Timeline** | Zoomable from millennia to days. **Eras** are shaded behind it: your calendar's eras, plus any event note with `kind: era` (or age, period, reign, dynasty, war) that has a start and end. Group lanes by category, culture, place, person, tag or kind; the Categories menu shows or hides each kind of event (from a note's category:, kind: or tag). Lifespans, births/deaths and culture spans can be layered in. Double-click empty space to create an event on that date. |
| **Family tree** | Ancestors above, descendants below, siblings beside, all partners shown. Handles multiple marriages, half-siblings, adoption (dashed) and pedigree collapse (duplicate cards). Double-click someone to centre the tree on them; “Follow active note” keeps it in sync with the editor. Missing people appear as dashed cards you can click to create. Two more layouts: a **fan chart** of ancestors, and **over time**, descendants as bars along a time axis. **How related?** names the relationship between any two people (half-sister, great-uncle, father-in-law…) and shows the path. |
| **Connections** | Force-directed graph of people, cultures, places and events. Focus on one note and a number of steps, and scrub the **time slider** to see who was alive and allied when. |
| **Culture lineage** | Groups as bars from founding to dissolution, each with its logo (or initial), dates and members, branches drawn from the moment they split. Groups still standing fade out at the current year, marked by a *Today* line. Hover one to bring out its whole line of descent. It moves like the timeline: the wheel zooms through time (or scrolls, when there are more groups than fit), dragging pans, and the dates stay at the top. |
| **Realms and dynasties** | Three trees in one view. **Realms:** every title under its liege, each card with its holder (and the ruler above, when someone else), house and vassals. **Dynasties:** houses with their cadet branches (`branch-of:`), heads and members, and chips for the titles each holds; *Houses over time* opens the generational view. **Organisations:** a faction, guild or company as a tree of cards: sub-organisations (`parent-org:`, `branches:`, or groups listing it under `cultures:`) below it, and in each card its **logo** (click the logo area to pick an image; a monogram stands in until then), leaders (★, from roles like king, head, commander, or `leader:`/`ruler:` on the group's note) and members with their roles. **Relationships are drawn between the cards:** alliances (green), rivalries and wars (red, dashed), liege and vassal (purple arrows), trade (gold, dotted), and ties between the people on the cards (thin dotted lines). Each card also lists all its group ties as chips, including groups not on the chart. Hover a card or a line to bring out its ties; click a kind in the legend to hide it. Underneath, a timeline of when each group existed and who held which role (dashed bars are memberships without their own dates, drawn across the person's life). The time slider, or a click on the timeline's dates, shows the organisation as it stood on that day. Double-click a card to put it at the top. |
| **Library** | Every folder and note in a tree (with counts by type and problem markers). Pick a note to edit its basics in place (type, dates with live checking, kind, size and layer for places, importance, color, icon, summary) and to see every relationship in both directions with a small graph, plus plain links and backlinks and all its properties. Pick a folder for its settings (what its notes are, which calendar, leave it out) and a sortable table of its notes. With nothing picked: basic settings, problems and recent edits. Type and kind are written the way the note already marks them (a property, a tag like `#City`, or `cr_type`). Each relationship group has **+** to link another note (with role and dates for memberships) and an **×** on each row to unlink it, on whichever note the link is written. In a folder's table, tick notes to set their type, kind, map layer, pin size or calendar, or add a tag, all at once. |
| **Map** | Real-world map (OpenStreetMap by default) or your own image maps. Pins show events per place, the time slider filters by date, and **Trace a journey** draws a person’s path through the places of their events. “Place an existing note” and “Move pins” write coordinates back into the note. |
| **Calendar** | Your world's calendar as months, a year or what's coming up, with moons, seasons, holidays, birthdays and repeating events; see *Calendars* below. |
| **Table** | A spreadsheet of one kind of note, edited in place. |
| **Houses over time** | Houses and dynasties across the generations, with marriages and successions (from the Dynasties toolbar, or ```` ```universeview-houses ````). |

Every view opens notes on click (Ctrl/Cmd-click for a new tab), shows Page Preview on Ctrl-hover, and has a right-click menu to jump to the same note in the other views.

**Export:** the ⋯ menu on the timeline, family tree, connections, lineage, org chart and map saves a PNG or SVG into `UniverseView exports/`, copies the picture, or opens it for printing (where you can save a PDF). Charts come out whole, not just the part on screen. A map comes out as it shows (tiers, shading, labels, battles and legend, without the zoom buttons or pop-ups), with the time slider's date under it. *Save a time-lapse* draws the map at a series of dates and saves a captioned picture of each, plus one page with every frame.

**Undo:** every change UniverseView makes to your notes (moving pins, painting, editing in the Dashboard, linking, bulk edits) can be undone with the undo button or Ctrl+Alt+Z (Ctrl+Alt+Y redoes it), up to 50 steps; the undo history goes back to any of them.

On/off buttons show their state: a toggle that's on has a soft fill and a coloured icon, and a map tool's button stays filled with the accent colour while the tool is running (click it again to stop).

## Boards: several views at once

The **Board** (Ctrl+Alt+B, on Home) is a dashboard of modules you arrange yourself: timelines, family trees, connection graphs, lineages, maps, “at a glance” numbers, lists of key events/people/places/groups, recent edits, or any note rendered in place.

- **Move** a module by dragging its header; the others flow out of the way. **Resize** it from its bottom-right corner.
- A module's **options** (slider icon) take the same `key: value` lines as embedded code blocks (`group: culture`, `root: Henry VIII`, `map: Tudor Map`, `trace: Henry VIII`…), plus a picker for its main subject.
- The **expand** icon opens the module as a full view. Right-click a header to duplicate or remove it.
- Keep several boards (one per world or project), or start one from a template: *World overview*, *Genealogy desk*, *Atlas*, *Chronology* or *Story board*. *Lock layout* stops accidental drags.
- On narrow panes modules stack in one column. UniverseView views can still be dragged into Obsidian splits as usual.

## Themes and appearance

Settings → UniverseView → **Appearance**, or the action *Switch theme*. Themes restyle only UniverseView's views, boards, embeds, hover cards and dialogs; the rest of Obsidian keeps your theme. There are seventeen. Most have a light and a dark variant; Cosmos, Journal, Neon, Glass and Synth are dark in both modes.

| Group | Theme | Look |
|---|---|---|
| Plain | **Obsidian** | Follows your Obsidian theme and accent, light or dark |
| Paper & ink | **Archive** | Archival cream, photo-album cards, calm greens: a family record |
| | **Scholar** | Paper white, navy and burgundy, fine rules, book type: for dense timelines |
| | **Manuscript** | Vellum, oxblood, lapis and gold, blackletter titles, ornate corners |
| | **Notebook** | Ruled paper with a red margin, hand-lettered titles, pinned index cards |
| | **Journal** | Tooled leather, brass rules, cream pages stitched in |
| | **Typewriter** | Yellowed paper, monospace type, rubber-stamp headings, tape on cards |
| | **Woodcut** | Black ink on cream, hatching, block lettering |
| | **Watercolor** | Washes of blue, rose and green, script titles |
| Modern interfaces | **Atelier** | Frosted glass, soft gradients, muted pastels |
| | **Glass** | Translucent panels over a glowing colour mesh, pill controls |
| | **Soft** | Neumorphic: everything pressed up from or into the page |
| | **Brutal** | Thick black lines, hard shadows, loud pink and yellow |
| Dark & electric | **Cosmos** | Deep-space navy, neon lines, a star field behind every view |
| | **Neon** | Black glass, magenta and cyan tubes on a perspective grid |
| | **Synth** | Brushed metal, screws, chunky keys and amber LEDs |
| Retro | **Desktop** | A 1-bit 1980s windowed desktop, dithered and pixelated |

Beyond the theme itself, **Settings → Look → Surface & motion** has a card grid for each of these, and a switch ("Themes set buttons, tabs, edges, icons and headings") that decides whether the theme chooses them for you:

- **Buttons**: Quiet, Outlined, Filled, Pill, Stamp, Glow, Ruled.
- **Tabs**: Underline, Folder, Segmented, Plain, Block, Glow, Rule.
- **Edges** (panels, menus, hover cards, the line under each toolbar): Clean, Double rule, Ornate, Stitched, Hand-drawn (optionally a different wobble on every frame), Cut corners, Ledger.
- **Icons**: Light, Regular, Bold. **Headings**: Plain, Ruled, Flourish, Small caps, Capitals.
- **Fonts**: seven heading-and-body pairs from fonts already on your device (nothing is downloaded).
- **Copy look / Paste look** moves your whole look to another vault.

You can also override the **accent and type colors** and choose the **motion** (Off, Snappy, Smooth, Relaxed, Bouncy; your system's reduced-motion setting is respected), **density**, **corner radius** and a **flat style**. Under *Views* are the timeline's row height and label size, the family tree's card size and gender tints — everything the Style Settings plugin used to offer, so it's no longer needed.

Settings are on five pages: *Look & cards*, *Notes*, *Time & calendars*, *Maps & realms* (map look, realm border band, rivers, roughen, territory styles) and *Map tools* (snapping, following coasts, keeping off other lands, brush size, Fill and Simplify defaults). The choices you make on a tool's banner are remembered there too.

## Hover cards

Rest the pointer on anything in a UniverseView view (timeline items, tree cards, graph nodes, map pins and territories, list rows) for a card with the essentials: dates with age or duration, birth and death places, parents, partners, children and siblings, who leads a culture and who belongs to it, the chain of regions a place sits in, what happened there, the events just before and after, the opening lines of the note and its first image. Hold Ctrl/Cmd for Obsidian's own page preview instead. Cards can also appear for links in your notes (while holding Alt, or always), and the delay is adjustable.

## Map features

- **Map tools** sit in three menus on the toolbar: *Draw* (paint, fill, routes, map notes), *Travel* (measure, journeys, rings) and *From the image* (coasts, roads and rivers, borders). A menu's button stays lit while one of its tools runs; click it to stop.
- **Territories:** *Draw → Paint* (or right-click a pin) paints an area for a nation, house, faith or region: click corners, or hold and drag to draw freehand; Enter or double-click finishes. **Click a territory** and its editing panel opens along the bottom of the map with every tool for it (Reshape, Simplify, Expand, Brush, Grow, New area, Fill, Dates, New borders, Split, New land, Route, Map notes, Import, Check, Erase, Delete), each with a one-key shortcut. *Reshape* drags corners (click a midpoint to add one, right-click a corner to remove it). Areas follow the time slider and are saved in the note:
  ```yaml
  territory:
    - map: "[[Tudor Map]]"
      points: "120,330 300,180 520,120 760,150 790,330"
  ```
- **Fill a territory** (*Draw → Fill*, or *Fill* on a territory's panel; image maps only): by default it fills like a paint bucket by ground (see *Fill land / sea* below). Choose *Fill same colour* to spread over similar colours instead, stopping at coasts, rivers, the border lines drawn in your map image, and other territories. Filled land that overlaps one of the note's areas joins that area. Each click adds another area (islands become extra areas of the same note). *Tolerance* sets how different a colour may be and still count; *Close small/wide gaps* seals dotted or broken border lines; icons and labels inside the area are included. The outline is traced, smoothed and snapped onto neighbouring territories so borders line up. Backspace undoes the last click.
- **Expand and Brush** (a territory's tools, under *Shape*): *Expand* — circle new land (click points or drag round it) and it joins the **same** area, its outline grown to take it in. *Brush* — paint over land to add it to the same area, or switch to *Rub out* to take land away; Undo takes back a stroke, *Size* (or `[` `]`) sets the brush, and Space+drag moves the map. Either way the corners the area already had stay exactly where they were, so shared borders stay shared, and with *Keep off other lands* (on by default) new ground stops at the neighbours' borders. *New area* paints a separate area instead (an island, an exclave).
- **Land painter** (the palette button on the toolbar): lists your lands; pick one and paint, then pick the next. On the brush, *Push* takes ground from a neighbour and moves both borders in one undo, and *Stay on land* keeps paint off the sea on image maps.
- **Occupied areas** (*Occupied* on a territory's panel): paint part of a land held for a while, with its dates. It shows as stripes at those dates and leaves real borders alone; right-click one to delete it. For a whole land, use `occupied:` on the war or battle.
- **Fill land / sea** (the Fill tool's first choice, like a paint bucket): click land and all the land joined to it fills, whatever is drawn on it — hills, forests, names, shading — up to the coast, rivers and other territories. Click the sea or a lake and the water fills instead. *Cross rivers* carries on over rivers to the land beyond; *Close small gaps* stops it leaking through a faint stretch of river or a hairline between two lands. *Fill same colour* is the old fill, by the picture's colours.
- **Simplify** (a territory's tools, under *Shape*): fewer corners where they barely change the border, so it's quicker to edit; real detail such as a jagged coast stays. *Strength* sets how far off the line (on screen) a corner may sit and still go, with the corner count previewed before you save. Corners shared with a neighbour go from its border too, so borders stay matched; where a neighbour has corners of its own along the edge, those stay. Pairs well with *Roughen borders*.
- **Territory panel shortcuts:** with a territory's panel open and no tool running, one key starts a tool — R Reshape, S Simplify, E Expand, B Brush, G Grow, F Fill, X Split, T Route, C Check, D Dates (each button's tip shows its key); Esc closes the panel.
- **Map look: switch preset** (Actions…) switches the whole map look without opening settings.
- **Look presets** (Settings → Maps & realms → Map look): a whole look for maps and territories in one go — *Standard*, *Grand strategy* (bold political colour and strong border glow, like Crusader Kings or Europa Universalis), *Old atlas* (ink borders, faint wash, parchment grain), *Hand-drawn fantasy* (wobbly ink, hatching, italic names), *Clean political* (flat strong colour, crisp lines) and *Terrain first* (barely any fill, so a painted map shows). Each sets fills, border colour, lettering, the border band, roughness, rivers and every tier's style. *Save this look* keeps your own settings as a preset to switch back to.
- **Strategy look, grand-strategy style:** from afar realms are solid political colour; close up the fill all but disappears so the drawn map shows, and each realm (and the tier below) keeps a soft band of its colour just inside its border, fading inwards.
- **Rivers** (routes of the river kind) are drawn as water: the course smoothed into curves and widened into a blue ribbon between darker banks, narrow at the source (the first point you drew) and broadening towards the mouth (the last). It widens as you zoom in, like the land; a short stream stays narrow.
- **Roughen borders** (Settings → Map look): long straight borders are drawn with a hand-drawn wobble, so a few clicked corners look like a natural frontier. Only the look changes — the notes keep their few editable corners, borders go back to those corners while any tool is open, and the wobble returns when you finish. Neighbours sharing an edge wobble together, and detailed edges such as traced coasts are left as they are.
- **Snapping:** while painting or editing, corners snap onto the corners and edges of neighbouring territories (a ring or diamond shows where). On image maps they also snap onto the coast, lake shores and rivers in the picture, read as sharp as it's shown on screen (a blue ring shows where; switch it off with *Snap to coasts and rivers* on the drawing banner). Between two corners that snapped to the same neighbour, or both to the coast, the line **follows** that border or coastline instead of cutting straight across (*Follow borders and coasts*) — all the way round a winding coast or into a deep inlet, and over a pixel or two where a painted river fades or a label crosses it, but never across land. Hold Alt to place freely. Drawing works with a finger too: one finger draws, two move the map.
- **Routes:** the route button draws a road, path, river, sea lane, trade route, railway or border line for any note (a realm's road, a company's trade route, a journey). Hover a route for its length and travel time; right-click to edit or delete it. They're saved like territories:
  ```yaml
  routes:
    - map: "[[Tudor Map]]"
      kind: road
      name: The King's Road
      points: "330,520 420,450 520,360"
  ```
- **Travel time:** the ruler and routes show how long a journey takes on foot, by horse, wagon, boat or ship. Image maps need a `scale:` with a real unit (km, miles, leagues); for other units or your own speeds, give the map note `travel: foot 25, horse 50, ship 150` (map units per day).
- **Overlays** (toolbar): turn places, names, territories, routes, the **event heat map** (a glow where events happened, following the time slider), campaign arrows, map notes, grouped pins, photos in pins and zoom layers on and off.
- **Places drawn as areas** show their icon (or sigil) and event count in the area's name instead of a second pin on top. The pin comes back while moving pins.
- **Realm tiers** (an overlay, on by default): from afar each realm is one block of colour (a realm with no area of its own is made of its duchies' land). Zoom in, or click it, and it splits into its duchies, then those into their counties, its border kept as a heavier outline. A trail at the top (*All › North America › United States*) shows where you are and takes you back out; Ctrl/Cmd-click opens a title's note at any tier. How big a realm gets before it splits, and your own tier words, are in *Settings → Realms and tiers*. So are **tier names**: call the tiers what your world calls them (United States › California › Los Angeles County with the *Modern* names, or your own), and a state works exactly like a duchy, in every label, menu and tag. With tiers off, *Fade small areas* fades small regions instead.
- **Names never overlap:** territory and place names are shown biggest and most important first (a realm's name over a town's); the rest wait until zooming in makes room, and towns and forts appear as you zoom in, like territories splitting.
- **Colour by realm, liege or house** (toolbar): pins and the legend show the realm a place belongs to, the title directly above it, or the house that holds it, each row naming the holder ("United States — James II · House Whitmore") with a button to zoom there. Pin cards say *Under California › United States · Held by …*.
- **Find coasts** (*From the image* menu, image maps): reads where the sea meets the land from the map image, smoothing over waves, grid lines, labels and frames, and leaving out rivers drawn in the sea's colour. Click the sea if it picked the wrong colour. Save the outlines as areas of an island, continent or realm, or as lines on the map.
- **Trace roads and rivers** (*From the image* menu): click a road drawn in the image, then click further along it, and the line keeps to the road round bends and across dashes. Or switch on *Find the whole network* for every line of that colour joined to the click at once (best when roads have a colour nothing else uses). Save them as routes, which journeys and travel times then follow.
- **Journeys, rings and borders:** the quickest way between two places along roads, rivers and sea lanes (`terrain: mountains` and the like slow it down); rings of 1, 3, 7 and 14 days' travel around a place; or the land shared out between the groups holding places on an image map (*borders from seats*).
- **Borders kept sound:** whenever a territory is saved, spikes and loops are taken out and small gaps it leaves enclosed against its neighbours (a river bend, a corner that doesn't quite meet) join it, so no bare slivers show between lands. *Check borders → Fix all* untangles crossed borders, closes thin gaps and fills enclosed pockets on the whole map.
- **Map notes:** sticky notes, arrows and lines for planning (click points, then *Finish*; *Undo point* takes one back, and *Done* keeps one in progress), saved in the map note (on the real-world map, with the world you drew them in). **Compare** puts a second map beside the first, on another map or date, moving together.
- **Huge map images** (over 4096 px) are drawn as tiles, so they stay smooth to pan and zoom.
- **Kind, size and layer of a place:** right-click a pin (or the note) → *Kind, size and map layer…* (the inspector's *Realm & map* tab), or use the Dashboard. In the note:
  ```yaml
  kind: town           # hamlet, village, town, city, metropolis · castle, fort, temple · island, forest, lake · ruin, landmark …
  pin-size: large      # tiny, small, medium, large, huge
  layer: 3             # 1 = always shown … 5 = only when zoomed right in
  ```
  A place is described in three layers: its *type* (Settlement, Territory, Land, Water, Structure, Site or Space), which follows from its kind; its *kind* (the picker groups them by type); and *traits* in tags: a role (`#Place_Role_Capital`, Port, Holy, Market; a capital wears a crown on the map), a size (`#Place_Size_Small`; a village is usually small, a city large) and a status (`#Place_Status_Ruined`, Abandoned, Lost, Destroyed). Capital and port are roles, not kinds; an older `kind: capital` still reads, and *Fix kinds and tags* (a command) tidies old kinds, plurals, typos and older tags in one reviewed step. A title's rank (kingdom, duchy, county) isn't a kind of place: set it under *Tier*. Without them, a place takes its kind's size and layer (realms and regions big and always shown, villages and buildings appearing as you zoom in). You can set these per kind in *Settings → Maps → Kinds of place* (`village = #8e6b3a, home, tiny, layer 4`). Layers written in a note or in the settings always apply; the built-in ones only on maps with more than 25 places. The *Zoom layers* button turns layering off.
- **Colors by category:** color pins by the culture holding them, their **kind** (`kind: city`, or a tag like `#Fort`), their top-level region, or one color. Kinds get colors and icons in *Settings → Maps → Kinds of place*. The **legend** lists every group; click one to hide it, Alt-click to show only it.
- **Icons and logos:** `icon: castle` (any Lucide icon, an emoji, or Iconize's `LiCastle`) puts a symbol in the pin; `logo:`, `sigil:`, `crest:` or `flag:` with an image shows that instead. A culture's logo is used for its places.
- **Find a place**, **measure distances** (ruler button; image maps use the map note's `scale: 100 px = 5 km`), and **right-click the map** to create a place or event there, put an existing place there, measure from there or copy the position.
- Overlapping labels give way to more important places, each map remembers where you left it, and fly-to animations follow the motion setting.

## Embedding views in notes

Each embed is named `universeview-` and the view (`universeview-timeline`, `-family`, `-graph`, `-lineage`, `-org`, `-map`, `-calendar`, `-houses`, `-facts`, `-arc`, `-stats`). The older `chronicle-` names still work in notes already written with them.

````markdown
```universeview-timeline
folder: Tudors        # optional filters: tags, cultures, people, places, from, to, importance, search
group: culture
lifespans: true
height: 360
```

```universeview-family
root: Henry VIII      # defaults to the current note
up: 2
down: 2
```

```universeview-graph
focus: Henry VIII
depth: 2
types: people, cultures
```

```universeview-lineage
folder: Tudors
```

```universeview-org
root: House of Tudor   # defaults to the current note (or every top-level group in `folder:`)
at: 1500                 # the organisation on that date
timeline: true
relations: true          # alliances, rivalries, vassals… between the groups
ties: true               # relationships between the people on the cards
depth: 3
```

```universeview-facts
note: Henry VIII         # an infobox of the note's key facts
```

```universeview-arc
person: Henry VIII       # a life on one strip: roles, partners, children, places, events
```

```universeview-stats
folder: Tudors             # people alive over time, balance of groups, lifespans, names
```

```universeview-map
map: Tudor Map         # or "world"
trace: Henry VIII
color-by: category    # culture | category | region | type
territories: true
```
````

Embedded views scroll with the note; hold Ctrl/Cmd to zoom with the wheel. Use the command **Insert embedded view** to add one.

### Blocks inside a note

A few more code blocks shape the text of a note itself. The command **Insert story block…** writes one for you. Each starts with a few `key: value` lines, then ordinary Markdown, links and all.

````markdown
```uv-tabs
=== Neutral
What the records say.
=== The Welsh | rumour
How the Welsh tell it.
```

```uv-when
from: 1509
to: 1547

Shown only while the story clock is between these dates.
```

```uv-know
for: House of Tudor, House of York

Shown only to these groups when you read notes as one (**Read notes as…**).
```

```uv-dated
1485: Henry wins at Bosworth.
1509: Henry VIII is crowned.
```

```uv-quote
by: Thomas More
date: 1516

A quotation, signed underneath.
```

```uv-folder
depth: 3
```
````

- **`uv-tabs`**: one telling per tab. `| draft`, `| rumour`, `| questionable` or `| legend` after a tab's name dims it like any unsure note; text before the first `===` is a tab called Neutral.
- **`uv-when`** and **`uv-know`**: text hidden at other dates on the story clock, or from other readers. With no date or reader chosen, everything shows.
- **`uv-dated`**: one line per date; lines dated after the story clock are hidden.
- **`uv-doc`** and **`uv-quote`**: a document or a quotation in a frame, headed or signed with `kind:`, `by:`, `date:` and `canon:`.
- **`uv-folder`**: what's inside the note's folder, sorted the way a world reads (`folder:`, `depth:`, `show:` and `title:` change it). Folder notes made by UniverseView start with one; **Insert folder overview** adds one anywhere.

## Relationships

People and groups are joined by properties that list links. Write one side and the other note shows the inverse (vassals ↔ liege, mentors ↔ students); add dates with `- { name: "[[House of Tudor]]", from: 1485, to: 1603 }`.

| Property | For | Meaning | Also accepted |
|---|---|---|---|
| `allies` | people, groups | On the same side | ally, alliance |
| `friends` | people | Close personal ties | friend, companions |
| `rivals` | people, groups | Competing, not (yet) at war | rival, competitors |
| `enemies` | people, groups | Open hostility or war | enemy, foes, at-war-with |
| `mentors` / `students` | people | Who taught whom | mentor, teacher / apprentice, pupil |
| `liege` / `vassals` | people, groups | Who answers to whom | lord, overlord / vassal, subjects |
| `employer` / `employees` | people | Who works for whom | patron, serves / servants, agents |
| `leader` | groups | Who leads it | ruler, head, monarch |
| `trade-partners` | groups | Trade and commerce | trades-with |
| `founder` | groups | Who founded it | founded-by |

Any other property listing links (`sworn-brother: "[[X]]"`) is a relationship of that name. **New people and groups start with these properties empty**, ready to fill in, and the new-note form has a *Relationships* section. Choose which ones, or turn this off, in *Settings → Relationships*, which also has the full table.

## How UV reads what sits under what

A land or group can say what it answers to in several ways, and they can disagree. UniverseView does not score them: it tries them in one fixed order and the first that has an answer wins.

1. **Written by you**: `under:` on the note (or `liege:` on a group). Always final.
2. **A dated transfer**: a `transfers:` row on an event (see below).
3. **Located in a realm**: `located-in:` pointing at a realm.
4. **A belonging tag**: such as `#Group_Realm_…`.
5. **The folder note**: the note of the folder it sits in.
6. **The rest**: `location:`, allegiance and `parent-cultures:`.

Within one source, a region is never a liege and a liege is never a smaller tier than the land under it.

**Why, in the inspector.** Under *Ruled under* (or *Part of*, for a region) a small line says where the answer came from: "written as under:", "from a dated change of hands", "from the folder" and so on. When UniverseView worked the answer out rather than reading it from `under:`, a **Keep** button writes it into the note as `under:` (one undo step), so it stays even if the folder or tag changes later. *Check data → Where things sit* lists lands whose sources disagree.

**Dated transfers.** For a land with `transfers:` rows, the realm that holds it on a day is the latest transfer dated on or before that day. Before its first transfer, the land stays under its own parent when the first transfer's `from` agrees with it (or is empty), and under that `from` otherwise. With no date set, the latest state counts: **no date means now**. For example, a land `under: [[Kingdom of England]]` with a transfer to `[[Kingdom of France]]` in 1558 shows England on the day before and France on the day of it, and France when you set no date.

## Writing and story tools

- **New note from a line** (Ctrl+Alt+Q, or the sentence box at the top of any New note window): one line like “Battle of Bosworth Field, 1485, at Bosworth Field, Henry VII vs Richard III” becomes a note.
- **Story continuity:** chapters with `story-date:` and `characters:` are checked for people moving impossibly fast, the dead appearing and ages that don't add up. They also show on the timeline (*Story* chip).
- **Who knows what** (`knows:` / `known-by:` with dates), **lines of succession** (eldest child first, sons before daughters, or sons only; *Remember for this group* saves the rule as `succession:`), **name ideas** learned from one world's names (near copies like “Argaret” are left out), and **story ideas** drawn from your world's own rivalries, successions and gaps.
- **Inline helpers** in reading view: `` `age: Henry VIII @ 1520` ``, `` `born: Elizabeth I` ``, `` `span: Battle of Bosworth Field` ``.
- **Tidying:** possible duplicates (with merge), loose ends, kinds and tags clean-up, how complete a world is, and text that contradicts the properties.
- **World book:** exports a world's maps, timeline and entries as one HTML page.

## Calendars

Settings → UniverseView → Calendars lets you define calendars for your worlds, then write dates like `14 Highsun SE 3`. Start from a shape (twelve months of 30 days; twelve months with festival days between the seasons; thirteen months of 28 days; Earth-like with leap years) and rename everything. A calendar can have:

- **Months**, written one per line, `Highsun = 36`. Add `, festival` for days that sit outside the weeks (holidays between months); they don't move the weekday.
- **Weekdays**, any number of them, and which one year 1 began on.
- **Leap days**: `Midfeast = every 4, except 100, unless 400`.
- **Moons**, as many as you like: `Selûne = 30.4 days, offset 3, #cfd8ff`. Give a moon an *eclipse cycle* and the calendar works out its solar and lunar eclipses, total or partial.
- **Seasons** (`Spring = Thaw 1`) and yearly **holidays** (`Lantern Night = Highsun 15`, or `every 4` for every few years).
- **Eras** (`FE`, `SE`), written before or after the year, and an **epoch** that lines it up with real dates and your other calendars.

A note uses its `calendar:`, then its world's calendar, then the per-folder mapping (`Tudors = julian`), then the default. The real-world calendar has proper weekdays, the real moon and the solstices and equinoxes.

**The Calendar view** (Ctrl+Alt+A) shows a month as weeks (festival days on their own), a whole year at a glance, or what's *coming up*. Every day shows its moons' phases. Days also show events, events that repeat, holidays, the start of each season, birthdays (with ages) and story chapters. Click a day for everything on it, double-click to add an event there, and drag an event to another day to move it. **Today** in the world is kept on the world note (or in the settings); the ⏭ and ⏩ buttons move it on by a day or a week, as a campaign goes on. The **converter** shows any date in every calendar, with weekday, season and moons. Embed a calendar with ```` ```universeview-calendar ```` (`folder:`, `mode: month | year | agenda`, `date:`).

**Events that come round again.** Give an event `repeat:` and it shows on every date it falls on: `yearly`, `monthly`, `weekly`, `daily`, `fortnightly`, `every 4 years`, `every other month`, `every 3rd week`, `every full moon` or `every new moon of Selûne`; weekdays such as `every Monday and Thursday`, `weekends`, `second Tuesday of every month` or `last Friday of November`, using your calendar's own day names. `times: 6` (or `monthly, 6 times`) stops it there, `skip:` leaves days out and `also:` adds days. Older notes with `repeat: yearly` (or `annual: true`) work as before. Add `lasts: 3 days` (or `2 weeks`) for a fair or a festival that runs on, and an `end:` for the last time it happened. An event dated only to a month or a year is listed above that month as *This month* or *This year*, not lost.

**Sky events.** Eclipses are drawn on their days as *Total* or *Partial*, and the panel for a day says when the next one comes, with a button to go there. With two or more moons, nights when they are all full or all new are marked. A note of kind `comet`, `meteor shower`, `conjunction`, `aurora` and the like is drawn as a sky event; give it `repeat: every 76 years` for a comet that comes back.

**Ages.** A note with `type: age` (or `era`, `epoch`, `period`), or an event with `kind: golden age`, `dark age`, `heroic age`, `regime` or any kind ending in *age* or *era*, names a stretch of history, like *The Golden Age of the River Towns*. Link it to a society (`culture: "[[River Towns]]"`, or `faction:` or `nation:`) and it is that society's age; with no society it is the whole world's. Give it a start and an end, `end: present` for one still going, or a start only and it lasts until that society's next age begins. Ages show in the calendar's header and day panel, as bands on the timeline, on the society's page and in the clock's tooltip. Give an age note `theme: Manuscript` and the look changes to that theme while the clock is in it. Era themes in Settings → Look & cards work the same way, and a row there can now have an end date.

## World notes

A note with `type: world` sets up everything in its folder in one place. The *World settings* window (command, Dashboard, Calendar view or Settings) edits it with menus, a date check, travel-speed boxes and relationship tick boxes, and makes the note when a world has none. You can also edit the properties directly:

```yaml
type: world
calendar: julian
today: 16 Highsun SE 3       # today in the story: the calendar's Today
map: "[[Tudor Map]]"          # the map that opens first
travel: foot 30, horse 60, wagon 35, boat 60, ship 150   # km a day, for journeys and travel rings
succession: male-preference  # absolute, male-preference or agnatic
person-relations: allies, rivals, mentors   # what new people start with
group-relations: allies, enemies, vassals   # what new groups start with
```

## Current year

Each calendar has a **Current year** (Settings → Calendars; a world note's `today:` wins for its world, and the real-world calendar uses today's date). Anything with no end is drawn up to it, fading out with a dashed end: groups still standing, people born within a long lifetime of it, and spans written as still going (`1292 C.E. -`, `end: present`). This applies on the timeline, culture lineage, org chart and houses. Turn it off with *Draw open spans to the current year*.

## Editing

- **Quick edit** (right-click anything, or a hover card's pencil) works in layers. At the top are the essentials: dates (checked as you type), kind and summary. Below them are the note's links as chips with autocomplete: family, groups, places, causes, and the relationships it already has. *Add a relationship* adds any other kind, and there's a row for tags. *More* holds the finer settings (importance, colour, icon, map pin size and layer, calendar) and every other property as plain text. Only what you change is saved, under the property names the note already uses, and entries with dates or roles are kept as written.
- **Hover cards** open after a short pause with a soft fade. Pin one (📌), or just drag it, and it stays open where you put it. Hover a link inside a pinned card and that card opens on top, so you can stack several and compare. Esc closes the top one.

## More views and tools

- **Table** (Ctrl+Alt+E): people, places, events, groups or maps as a spreadsheet. Click a cell to change it: dates are checked as you type, lists of links are written as comma-separated names, and every value goes into the property the note already uses. Sort by any column, filter, and add a column for any other property.
- **Houses over time** (from the Dynasties toolbar): each house, family, dynasty or clan as a band across time, with its logo. Members' lives sit inside the band; people without a house of their own follow their parents'. Heads of the house are crowned and joined in order of succession. Marriages link the houses with a heart, and cadet branches drop from the house they came from. Embed with ```` ```universeview-houses ````.
- **Maps through time:** give a map note a list of images with the dates they apply, and the time slider shows each era's map:
  ```yaml
  images:
    - image: "[[tudor-old.png]]"
      name: The First Era
      to: FE 811
    - image: "[[tudor.png]]"
      from: SE 1
  ```
  Each image is stretched over the same area, so pins and borders stay where they are.
- **Fog of war:** *Seen by* on the map, timeline and connections shows only what one person knows by the slider's date. That covers what they're told (`knows:`), what they took part in and who was there, their family and relationships, their groups with those groups' leaders and lands, the places in their life and the regions those lie in, the chapters they appear in, and famous events (importance 5).
- **Cause and effect:** `caused-by: [[Earlier event]]` or `led-to: [[Later event]]` on either note draws arrows between events on the timeline (*Causes* turns them off). *Why did this happen?* (right-click an event, or the command) shows the chain of causes and of consequences, a few steps each way, and adds more.
- **Editing on the timeline:** drag an event to move it, or the end of its bar to change how long it lasts. Dates keep their precision (a year stays a year) and “c.” stays on approximate dates. Eras inside eras (a reign inside an age) get their own row of labels.
- **Drawing relationships:** in the connections graph, switch on *Draw links* (or hold Alt) and drag from one note to another. Pick how they're tied (parent, partner, allies, rivals, mentor, member of, leads, branch of, took part, happened at, led to…) and it's written where it belongs.
- **Website:** *Export a world as a website* writes a folder of plain web pages: a home page with search, a timeline, the maps with clickable places, and a page per note with its facts, its text, all its connections and the notes that mention it. Open it from disk or upload the folder to any static host.

## Works with

- **Dataview** — reads inline fields (`born:: 1210`), and exposes an API for queries:
  ```js
  const c = app.plugins.plugins["universe-view"].api;
  dv.table(["Child", "Born"], c.children("Henry VIII").map(p => [p.name, p.props.born]));
  ```
- **Iconize** — `icon: LiCastle`-style names work for map pins.
- **Templater / core Templates** — set a template per note type; Templater commands are run.
- **Page Preview / Hover Editor** — hover any item with Ctrl held.
- **Map View / Obsidian Leaflet notes** — `location: [lat, lng]` is read as coordinates.
- **Any theme** — all colors come from theme variables, in light and dark mode.

## Credits

Two features are modelled on other community plugins, and they deserve the credit for the ideas:

- **Folder notes** by [Lost Paul](https://github.com/LostPaul) ([obsidian-folder-notes](https://github.com/LostPaul/obsidian-folder-notes)): the folder note itself (`Folder/Folder.md`), opening it by clicking the folder, hiding it in the list, and keeping names in step. UniverseView's version follows its conventions so the two read the same vaults; turn one of them off so they don't both handle clicks.
- **Iconic** by [Holo](https://github.com/gfxholo) ([obsidian-iconic](https://github.com/gfxholo/iconic)): icons on notes in the file explorer and search, and an icon picker for any note.

UniverseView's code for these was written separately rather than copied, but the concepts and the way they work are theirs. If you want only those features, use their plugins: they do them more fully.

Writing about UniverseView? The logo, colours, pictures and ready-made descriptions are in the [brand kit](docs/brand/BRAND.md).

## Existing vaults: no rewriting needed

UniverseView reads the formats you may already use:

- **Charted Roots** — `cr_type`, `father`/`mother`, `spouse`, `children`, `parent_place`, `date_end`, `parent_org`, `custom_coordinates_x/y` (its bottom-origin pixel maps) and `map_id`. Pins you move are written back in Charted Roots' format.
- **Tag-typed vaults** — `#Character`, `#Event`, `#Family`, `#Faith`, `#Realm`, `#City`, `#Region`, `#Fort`, `#Landform`… (exact tags only, so `#Character_Male` or `#Nation_X` don't count as types; `_Male`/`_Female` tags set gender).
- **Spans and lists** — `lifespan: 1262 - 1294 C.E.`, `394 C.E. -`, `~1200 - ???`; `location:` lists (most specific first); `family`/`house`/`nation`/`allegience` as memberships; `branch of`/`branches` as culture lineage; `ruler`/`liege`/`lord`/`founder` as relations.
- **Calendars with eras after the year** (“1262 C.E.”), a default era for bare years, and grouped thousands (“~8,000 A.E.”).

**Detect note types and relationships** (command or ribbon menu) finds notes that look like people, places, groups or events but have no type, and family relationships written in the text (“son of [[X]]”, “born to [[X]] and Queen [[Y]]”, “his wife [[Z]]”). You review everything first; it then writes in the vault's own style — a tag, `cr_type`, or a `type` property.

## Other commands

- **Check data for problems** — impossible dates (born before a parent, died before born), parent loops, missing links, unplaced places, two people holding a one-person role (king, grand master, captain…) at once, and roles that start after someone's death or before their birth.
- **Export family tree (GEDCOM)** — writes a `.ged` file to `UniverseView exports/` for Ancestry, FamilySearch, Gramps or MyHeritage. Dates in fictional calendars are kept as text.
- **Jump to a note** (Ctrl+Alt+J) — people open in the family tree, groups in the org chart, places on the map, events on the timeline.
- **Import GEDCOM family tree** — from Ancestry, FamilySearch, Gramps, MyHeritage…; optionally creates birth, marriage and death events with places.
- **New event / person / culture / place / map** — a form with link autocomplete and live date checking.

## Development

```bash
npm install
npm run build          # type-check + bundle main.js and styles.css
npm test               # unit tests: dates, calendars, GEDCOM, kinship, journeys, coasts and roads…
npm run harness        # browser harness with the example vault at http://localhost:5178
npm run install-example  # copy the build into example-vault/ to try it in Obsidian
```

The `example-vault/` folder contains one world, the Tudors (Gregorian dates, real map), with people, places, events, groups, three languages, a creature (the red dragon) and an object (a crown whose holders and places make its journey).

`dev/install.ps1` (Windows) type-checks, tests, builds and copies the plugin into the vaults listed one per line in `dev/vaults.local.txt`, a file of your own that git ignores.

### Releasing

```bash
npm version patch      # or minor / major: updates package.json, manifest.json and versions.json
git push --follow-tags # the tag starts the Release workflow, which builds and drafts a GitHub release
```

The tag is the bare version (`0.26.1`, no `v`), as Obsidian expects. The workflow attaches `main.js`, `manifest.json` and `styles.css` to a *draft* release; publish the draft when it's ready.

## Licence

[MIT](LICENSE), © 2026 Oli_G. The built plugin includes [Leaflet](https://leafletjs.com) (BSD-2-Clause), [d3-force](https://github.com/d3/d3-force) and its d3 helpers (ISC) and [Lucide](https://lucide.dev) icons (ISC); their licences are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Privacy

UniverseView reads and writes only your vault. The only things it loads from the internet are the real-world map's tiles (OpenStreetMap by default, changeable in settings), only when you open that map, any picture your notes themselves link from the web, and the welcome video, streamed from this repository's GitHub releases only while it is shown (once, or when you ask for it; it can be turned off in Settings → About). Exporting a real-world map as a picture fetches its tiles again, through Obsidian, to draw them into the file. It sends nothing anywhere: no accounts, no tracking.
