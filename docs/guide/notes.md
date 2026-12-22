# Notes and properties

[Guide](README.md) · before: [Getting started](getting-started.md) · next: [Views](views.md)

Everything UniverseView draws comes from ordinary note properties. You rarely need to type them, because the New note window and the inspector write them for you. This page is for when you want to know what they mean.

- [Types and kinds](#types-and-kinds)
- [Dates](#dates)
- [People and families](#people-and-families)
- [What someone belongs to](#what-someone-belongs-to)
- [Places](#places)
- [Events](#events)
- [Objects, creatures and languages](#objects-creatures-and-languages)
- [Relationships](#relationships)
- [What sits under what](#what-sits-under-what)
- [World notes](#world-notes)
- [Vaults you already have](#vaults-you-already-have)

## Types and kinds

A note's `type` says what it is:

| Type | For | Some words that mean the same |
|---|---|---|
| `event` | Anything that happened | battle, war, treaty, era, age |
| `person` | People and creatures | character, npc, ancestor, creature, beast |
| `culture` | Any group (a *society* in the views) | faction, nation, kingdom, house, religion, guild, family |
| `place` | Anywhere | city, village, region, castle, island, river |
| `object` | Things with a story | item, artefact, relic, weapon |
| `map` | A map picture | atlas |
| `world` | [Settings for a folder](#world-notes) | |

Tags such as `#person` work too, and so do rules that give every note in a folder a type.

A **kind** narrows it down: `kind: house`, `kind: town`, `kind: treaty`. Kinds choose icons, colours, map pin sizes and timeline lanes.

Three properties work on any note: `importance:` (1 to 5) decides what shows first when there is little room, `icon:` and `color:` change how it is drawn.

**Your own fields.** *Add a field* in the inspector or the New note window gives every note of a type a field of yours.

**Aliases.** Obsidian's `aliases:` are read everywhere, so `[[USA]]` can find the United States.

## Dates

Dates are read the way you write them:

```yaml
date: 22 August 1485      # or 1485-08-22, August 1485, c. 1485, 350 BCE, 1480..1485
end: 22 August 1485
born: 1457-01-28
died: 1509-04-21
lifespan: 1262 - 1294     # one line for both
```

**What you don't know.** `]` before a date means that date or earlier, and `[` after one means that date or later. Quote the value: `lifespan: "]1800 - 1888 ["` says neither date is certain. A death written `"1888 ["` fades out instead of stopping.

**Long lives.** People with no death date are drawn as living up to 110 years. `max-age: 750` on a person changes that.

**Still going.** Leave the end out, or write `end: present`. See [the current year](calendars.md#the-current-year).

**Dates in your own calendar** (`14 Highsun SE 3`) work once the calendar is [set up](calendars.md).

## People and families

```yaml
# People/Henry VII.md
type: person
born: 1457-01-28
died: 1509-04-21
parents: ["[[Edmund Tudor]]", "[[Margaret Beaufort]]"]
partners:
  - person: "[[Elizabeth of York]]"
    from: 1486-01-18
relations:
  - person: "[[Margaret Beaufort]]"
    kind: mentor
```

Write each tie once. If Henry lists his parents, their notes need not list him.

**Adoption** has its own property, `adoptive-parents:`, and is drawn dashed.

**Relatives without notes.** You can grow a tree by typing names and making no notes. Their families are kept as lines in a `relatives:` property on a note that mentions them: `Bob + Mary > Carol, Dan` is a couple and their children, and `Gwen + Hal` is a couple. The family tree's **+** handles write these for you.

**Where someone lived.** `residences:`, with dates, gives a person's usual home. The inspector lists the places they have been and answers *Where were they?* for any date.

## What someone belongs to

UniverseView keeps these questions apart, because a person can answer each differently:

| Question | Written as | Also read from |
|---|---|---|
| Their **realm**: who they live under or serve | `allegiance` | realm, nation |
| Their **house**: family or lineage | `family` | house, dynasty, clan |
| Their **species** | `race` | species, kin |
| Their **culture**: the people they are of | `culture` | ethnicity |
| The **languages** they speak | `language` | speaks, tongue |
| Their **faith** | `faith` | religion |
| Any **organisations**: guilds, orders, armies | `organisations` | guild, faction |
| Any **other group** | `cultures` | |

```yaml
# People/Henry VII.md
allegiance: "[[England]]"
family: "[[House of Tudor]]"
faith: "[[Church of England]]"
cultures:                      # the general form, with dates and roles
  - culture: "[[House of Tudor]]"
    from: 1485-08-22
    role: Founder
```

The answer comes from the *kind* of the group note you link to, whichever property you used, so set it there (`kind: house`, `kind: kingdom`). A link to a note that doesn't exist yet is placed by its property. *Tidy tags and kinds* proposes a kind for groups that have none, worked out from their name and tags, for you to review.

A person whose role is *king*, *queen* or another ruler's title counts as holding that realm for the dates given.

## Places

```yaml
# Places/London.md
type: place
coordinates: [51.507, -0.128]   # on the real-world map
located-in: "[[England]]"
```

```yaml
# Places/Hampton Court Palace.md
type: place
map: "[[Tudor Map]]"
position: [330, 520]            # pixels from the top left of the picture
```

Write only `located-in:` on each place. UniverseView reads the whole chain, such as Oklahoma City, Oklahoma County, Oklahoma, United States. A place's people, events and groups then include everything in the places inside it. A place can list what is in it with `contains:` instead.

How a place is described:

- **Kind**: hamlet, village, town, city, castle, temple, island, forest, ruin and many more. Its kind decides its icon, pin size and when it appears as you zoom.
- **Traits**, as tags: a role (`#Place_Role_Capital`, Port, Holy, Market), a size (`#Place_Size_Small`) and a status (`#Place_Status_Ruined`, Abandoned, Lost, Destroyed).
- **Tier**, for land that is ruled: kingdom, duchy, county or your world's words. A tier is not a kind of place.

`pin-size:` (tiny, small, medium, large, huge) and `layer:` (1 always shows, 5 only when zoomed right in) override what the kind gives.

## Events

```yaml
type: event
kind: battle
date: 22 August 1485
places: ["[[Bosworth Field]]"]
participants: ["[[Henry VII]]"]
lead: "[[Henry VII]]"
war: "[[Wars of the Roses]]"
sides: "[[House of Tudor]] vs [[House of York]]"
caused-by: "[[An earlier event]]"      # or led-to: on the earlier one
```

- **Taking part**: people listed count as being there on those dates. `[[Anna]] (1066-1068)` is for part of it.
- **Battles and wars**: `sides:` says who fought on which side and who won. A battle with no `sides:` takes its war's. `alliance:` lets one note stand for all its members.
- **Causes**: `caused-by:` and `led-to:` draw arrows on the timeline and feed *Why did this happen?*
- **Journeys**: a journey, march or voyage takes `start-place:` and `end-place:`, and the map draws its path.
- **Repeating events, festivals, comets and ages** are in [Calendars](calendars.md#events-that-come-round-again).

Land that changes hands or is held for a while has short forms, which the inspector also writes:

```yaml
transfers: "[[Texas]] (from [[Mexico]] to [[United States]])"
occupied: "[[Virginia]] by [[United States]] (1861 – 1865)"
```

## Objects, creatures and languages

- **An object** (a crown, a sword) has a journey through the hands and places that held it, traced on the map and drawn on the timeline.
- **A creature** is a person of the kind `creature`, listed where it is found.
- **A language** is a kind of society, with its speakers. The *Languages* module, off to begin with, adds name lists and invented languages.

## Relationships

People and groups are joined by properties that list links. Write one side and the other note shows the inverse. Add dates with `- { name: "[[House of Tudor]]", from: 1485, to: 1603 }`.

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

Any other property that lists links (`sworn-brother: "[[X]]"`) is a relationship of that name.

New people and groups start with some of these properties empty, ready to fill in. Choose which, or turn it off, in Settings → Notes & families → Relationships.

## What sits under what

A land or a group can say what it answers to in several ways, and they can disagree. UniverseView tries them in one fixed order, and the first that has an answer wins:

1. **Written by you**: `under:` on the note (or `liege:` on a group), then a lord's own `vassals:` list. Always final.
2. **A dated transfer**: a `transfers:` row on an event.
3. **Located in a realm**: `located-in:` pointing at a realm.
4. **A belonging tag**, such as `#Group_Realm_…`.
5. **The folder note**: the note of the folder it sits in.
6. **The rest**: `location:`, allegiance and `parent-cultures:`.

Within one source, a region is never a liege, and a liege is never a smaller tier than the land under it.

**Why, in the inspector.** Under *Ruled under* (or *Part of*, for a region) a small line says where the answer came from, such as "from the folder". When UniverseView worked it out, a **Keep** button writes it into the note as `under:`, so it stays even if the folder or tag changes. *Check data* lists lands whose sources disagree.

**Dated transfers.** The realm that holds a land on a day is the latest transfer dated on or before that day. Before its first transfer, the land stays under its own parent when the first transfer's `from` agrees with it (or is empty), and under that `from` otherwise. With no date set, the latest state counts. For example, a land `under: [[Kingdom of England]]` with a transfer to `[[Kingdom of France]]` in 1558 shows England on the day before, France on the day itself, and France when you set no date.

**Houses and realms that carry on.** A society can continue one that ended, split off from it, or be a branch of it. The inspector has a field for this next to *Descends from*, and the realm tree, map, lineage and houses follow it.

## World notes

A note with `type: world` sets things up for everything in its folder. The **World settings** window edits it with menus and a date check, and makes the note when a world has none. The same thing by hand:

```yaml
type: world
calendar: julian
today: 16 Highsun SE 3       # today in the story
map: "[[Tudor Map]]"          # the map that opens first
travel: foot 30, horse 60, wagon 35, boat 60, ship 150   # km a day
succession: male-preference  # absolute, male-preference or agnatic
person-relations: allies, rivals, mentors   # what new people start with
group-relations: allies, enemies, vassals   # what new groups start with
```

## Vaults you already have

UniverseView reads the formats you may already use, so there is no need to rewrite notes:

- **Charted Roots**: `cr_type`, `father`/`mother`, `spouse`, `children`, `parent_place`, `date_end`, `parent_org`, `custom_coordinates_x/y` and `map_id`. Pins you move are written back in Charted Roots' format.
- **Vaults typed by tags**: `#Character`, `#Event`, `#Family`, `#Faith`, `#Realm`, `#City`, `#Region`, `#Fort`, `#Landform` and similar. `_Male` and `_Female` tags set gender.
- **Dataview**: inline fields such as `born:: 1210`.
- **Map View and Obsidian Leaflet**: `location: [lat, lng]` is read as coordinates.
- **Eras after the year** ("1262 C.E."), a default era for bare years, and thousands with commas ("~8,000 A.E.").

**Detect types and relationships** finds notes that look like people, places, groups or events but have no type, and family ties written in the text ("son of [[X]]", "his wife [[Z]]"). You review everything first. It then writes in the vault's own style: a tag, `cr_type` or a `type` property.

**New notes** go in the folder you set for their type, and can start from a template (Settings → Notes & families → New notes). Templater commands in a template are run.
