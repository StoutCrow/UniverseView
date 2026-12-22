# Maps

[Guide](README.md) · before: [Views](views.md) · next: [Calendars](calendars.md)

A map is the real world or a picture of your own, with your places pinned on it, lands painted over it, and a clock that plays history across it.

- [Make a map](#make-a-map)
- [Pins and places](#pins-and-places)
- [What's on the screen](#whats-on-the-screen)
- [The tools](#the-tools)
- [Lands and borders](#lands-and-borders)
- [Time](#time)
- [Realms and tiers](#realms-and-tiers)
- [Reading a picture](#reading-a-picture)
- [Routes and travel](#routes-and-travel)
- [Looks](#looks)

## Make a map

**The real world.** Give a place `coordinates: [51.507, -0.128]` and it appears on the world map. The map is OpenStreetMap unless you change the tile server in Settings → Maps & realms → Maps.

**A picture of your own.** Make a map note that points at an image in your vault:

```yaml
# Tudor Map.md
type: map
image: "[[tudor-map.png]]"
scale: 100 px = 5 km         # for the ruler and travel times
```

**A different picture for each era.** Give the map note a list, and the clock changes the picture:

```yaml
images:
  - image: "[[tudor-old.png]]"
    name: The First Era
    to: FE 811
  - image: "[[tudor.png]]"
    from: SE 1
```

Each picture is stretched over the same area, so pins and borders stay where they are.

**Very large pictures** (over 4,096 px across) are drawn as tiles. Phones show them from a smaller copy that the desktop app saves in `UniverseView/Map copies/`, so open such a map on a computer first.

## Pins and places

Right-click the map to create a place or event there, or put an existing place there. The **Pins** tools place, make and move pins, and write the position into the note.

Colour pins by society, kind, region, liege or house, or give them all one colour. The legend lists each group: click one to hide it, Alt+click to show only it.

A place's kind decides its icon, size and when it appears as you zoom. To change one place, inspect it and use its Edit tab. To change every place of a kind, use Settings → Maps & realms → Maps, where a line reads `village = #8e6b3a, home, tiny, layer 4`.

`icon: castle` puts a symbol in the pin: a Lucide icon name, an emoji, or an Iconize name such as `LiCastle`. A picture in `logo:`, `sigil:`, `crest:` or `flag:` shows instead.

Where names would overlap, the more important one shows first and the rest wait until you zoom in.

## What's on the screen

The controls sit in the corners and everything else is map:

| Corner | Holds |
|---|---|
| Top left | The land you picked, with its Borders, Holders and History |
| Top centre | How many border problems there are |
| Top right | The story clock |
| Bottom left | The key, and the realm ranking if you turn it on |
| Bottom right | Map modes: what the lands are coloured by |

**Map modes** colour lands by realm, title, ruling house, culture, faith, diplomacy or war, or show bare terrain.

**Options** switches each layer on or off: places, names, territories, routes, an event heat map, campaigns, battles, *People and things at this date*, map notes, flags, the ranking, grouped pins. *Only in a place…* narrows the map to one land. *Compare with a second map* puts another map, or another date, beside this one.

## The tools

Six modes, each with a key:

| Mode | Key | For |
|---|---|---|
| **Select** | V | Pick a land and see its card |
| **Paint** | P | Brush, fill or lasso lands, cultures and faiths |
| **Shape** | R | Change the outline of the land you picked |
| **Draw** | D | Routes, map notes, land cover, names, markers, and reading the picture |
| **Pins** | N | Place, make and move pins |
| **Travel** | T | Measure, plan a journey, rings of travel time |

`,` and `.` go to the previous and next change in history, and holding O shows earlier outlines. **Map shortcut keys…** changes any of these.

While you draw, Enter or a double-click finishes, Esc cancels, and Ctrl/Cmd+Z and Ctrl/Cmd+Y undo and redo a step. Space+drag moves the map. With a finger, one draws and two move the map.

Land cover, names and markers belong to the **Map making** module, which is off to begin with. Turn it on in Settings → Modules. They work on image maps only.

## Lands and borders

Pick a land with Select, then open Shape:

| Tool | Key | Does |
|---|---|---|
| Reshape | R | Drags its corners. Shared corners move both borders. |
| Simplify | S | Takes out corners that make little difference |
| Split | X | Cuts a land off along a line |
| Cut into lands | K | Several lines, then a name for each piece |
| Grow | G | Out to its neighbours, filling the gaps between |
| Expand | L | Circle new ground and it joins |
| Brush | B | Adds ground, pushes a neighbour back, or rubs it out |
| Erase | E | Takes land out |
| New area | A | A separate area for the same land: an island or exclave |
| Fill | F | Fills up to the picture's coasts, rivers and borders |
| Occupied | | Paints ground held for a while, with dates |
| New land | | A land inside this one |
| Take in a neighbour | | Click an area touching this one and it joins |
| Move area | M | Drags the whole outline |
| Smooth | | Rounds the corners no neighbour shares |
| New borders | | Different borders from a date, or between two dates |
| End | | From a date on, this land stops existing |
| Dates | | When this area applies |
| Delete | | Off the map for good, with its history. Undo puts it back. |
| Erase in a box | | Lines, notes and areas inside a box |
| Check borders | C | Finds overlaps, gaps and stray pieces, with a fix for each |

Good to know:

- **Snapping.** Corners snap to neighbours' borders and, on a picture, to its coasts and rivers. Between two corners snapped to the same border, the line follows it instead of cutting across. Hold Alt to place freely.
- **Fill** goes by land or sea, like a paint bucket: up to the coast, rivers and other lands, whatever is drawn on top. *Same colour* spreads over similar colours instead. *Close gaps* stops it leaking.
- **Borders stay sound.** Each save takes out spikes and loops, and closes small gaps against neighbours.
- **Roughen borders** draws long straight borders with a hand-drawn wobble. The note keeps only the corners you placed.

Areas are saved in the note, in plain text:

```yaml
territory:
  - map: "[[Tudor Map]]"
    points: "120,330 300,180 520,120 760,150 790,330"
```

## Time

The story clock filters pins, borders, holders, occupations and battles by date. Step by day, week, month, year or decade, press Play, or scroll over the bar. The strip behind it shows where your events cluster.

- **Change a border without losing the old one**: use *New borders* or *End*, not Delete. Give *New borders* a **To** date and the old borders come back after it.
- **Paint at a date** keeps the change in the land's history and writes it into the event on that day. Cultures and faiths paint the same way.
- **Battles** show as crossed swords in the winner's colour, joined in order as their war's campaign. *Play on the map* runs the clock through a war.
- **Occupied land** (`occupied:` on a war or battle, or the Occupied tool) shows as the occupier's stripes and leaves the borders alone.
- **A time-lapse** (the ⋯ menu) saves a video and a picture of each date.

## Realms and tiers

From afar, each realm is one block of colour. Zoom in, or click it, and it splits into its duchies, then those into their counties. A trail at the top shows where you are and takes you back out.

The tiers can use your world's words, such as country, state and county. Names, and how big a realm gets before it splits, are in Settings → Maps & realms → Realms & tiers. A place's realm is worked out as [What sits under what](notes.md#what-sits-under-what) says.

**Coats of arms and flags** are two modules, off to begin with. Turn them on in Settings → Modules, or run *Coats of arms and flags* from Actions…. They add a Heraldry page, where you design arms in the forge, and flags on the map.

## Reading a picture

On an image map, **Draw** can read what is already in the picture:

| Tool | Reads |
|---|---|
| Lands from colours | A political map, one land per colour |
| Lands from seats | Shares the land out between the groups holding places |
| Coasts | Where sea meets land, as areas or lines |
| Roads and rivers | Lines you click along, round bends and across dashes, saved as routes |
| Cover from colours, Find all like this | Land cover, and every copy of one symbol (Map making module) |

**Read the picture…** has all of them in one window.

## Routes and travel

Draw a road, path, river, sea lane, trade route, railway or border line for any note:

```yaml
routes:
  - map: "[[Tudor Map]]"
    kind: road
    name: The King's Road
    points: "330,520 420,450 520,360"
```

- **Measure** gives distance and travel time on foot, by horse, wagon, boat or ship. A picture needs a `scale:` with a real unit (km, miles, leagues). For your own speeds, give the map note `travel: foot 25, horse 50, ship 150`, in map units a day.
- **Journey** finds the quickest way between two places along roads, rivers and sea lanes. `terrain: mountains` slows it down.
- **Rings** show how far you get in 1, 3, 7 and 14 days.
- **Trace a journey** draws a person's or an object's path through the places of their life.

## Looks

Eight presets set fills, borders, lettering, rivers and each tier's style in one go:

| Preset | Looks like |
|---|---|
| Standard | Soft fills and engraved names |
| Grand strategy | Bold political colour and a strong glow inside each border |
| Old atlas | Ink borders, a faint wash, parchment grain |
| Hand-drawn fantasy | Wobbly ink, hatching, italic names |
| Calligraphic chart | Pen script on aged paper, with a frame and a compass rose |
| Clean political | Flat, strong colours and crisp lines |
| Terrain first | Barely any fill, so a painted map shows |
| Star chart | Faint fills and thin even lines, for space |

*Save this look* keeps your own. Settings → Maps & realms → Maps has every part of a look, and **Map look: switch preset** in Actions… changes it without opening settings. *Map style* in Options switches between Strategy (solid realms, names across the land) and Atlas (light colours, every area outlined and named).
