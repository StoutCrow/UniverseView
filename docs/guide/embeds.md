# Blocks in notes

[Guide](README.md) · before: [Calendars](calendars.md) · next: [Look and settings](appearance.md)

- [Views in a note](#views-in-a-note)
- [Story blocks](#story-blocks)
- [Inline helpers](#inline-helpers)
- [Obsidian Bases](#obsidian-bases)
- [Dataview and other plugins](#dataview-and-other-plugins)

## Views in a note

A short code block puts a live view inside a note. The command **Insert embedded view** writes one for you.

````markdown
```universeview-timeline
folder: Tudors
group: culture
lifespans: true
height: 360
```
````

Embedded views scroll with the note. Hold Ctrl/Cmd to zoom with the wheel. Every block takes `height:` in pixels (more than 80).

| Block | Shows | Options |
|---|---|---|
| `universeview-timeline` | A timeline | `group` (category, realm, culture, place, person, tag, type), `focus`, `lifespans`, `births`, `show-cultures`, `eras`, `calendar`, and the filters below |
| `universeview-family` | A family tree | `root`, `up`, `down`, `siblings`, `in-laws`, `layout` (tree, everyone, fan, time), `steps` |
| `universeview-graph` | Relationships | `focus`, `depth`, `types`, `labels` |
| `universeview-lineage` | Societies over time | `folder`, `focus`, `calendar` |
| `universeview-org` | An organisation chart | `root`, `folder`, `at`, `depth`, `members`, `timeline`, `relations`, `ties`, `calendar` |
| `universeview-map` | A map | `map` (a map note, or `world`), `focus`, `trace`, `folder`, `color-by` (culture, category, region, type), `territories`, `labels`, `routes`, `tiers`, `heatmap`, `events-only` |
| `universeview-calendar` | A calendar | `folder`, `calendar`, `mode` (month, week, year, agenda), `date`, `moons`, `birthdays`, `holidays`, `story` |
| `universeview-houses` | Houses over time | `folder`, `all`, `descent` |
| `universeview-facts` | A box of a note's key facts | `note` |
| `universeview-arc` | One life on a strip: roles, partners, children, places, events | `person` |
| `universeview-stats` | People alive over time, balance of groups, lifespans, names | `folder` |

- `root`, `note`, `person` and `focus` take a note's name. Most blocks use the note they are in when you leave it out.
- On or off options take `true` or `false`.
- **Timeline filters**: `folder`, `tags`, `cultures`, `people`, `places`, `from`, `to`, `importance`, `search`.
- Blocks with the older `chronicle-` names still work.

An organisation as it stood on one date:

````markdown
```universeview-org
root: House of Tudor
at: 1500
depth: 3
```
````

A person's journey on a map:

````markdown
```universeview-map
map: Tudor Map
trace: Henry VIII
color-by: category
```
````

## Story blocks

These shape the text of a note. The command **Insert story block…** writes one for you. Each starts with a few `key: value` lines, then ordinary Markdown with links.

| Block | For | Options |
|---|---|---|
| `uv-tabs` | One telling per tab | Each tab starts with `=== Name` |
| `uv-when` | Text shown only between two dates on the story clock | `from`, `to`, `calendar` |
| `uv-know` | Text shown only to some readers, when you *Read notes as…* one | `for` |
| `uv-dated` | One line per date. Lines after the story clock are hidden. | |
| `uv-doc` | A document in a frame | `kind`, `by`, `date`, `canon` |
| `uv-quote` | A quotation, signed underneath | `kind`, `by`, `date`, `canon` |
| `uv-folder` | What's inside the note's folder | `folder`, `depth`, `show`, `title` |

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

Shown only to these groups when you read notes as one of them.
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
````

Add `| draft`, `| rumour`, `| questionable` or `| legend` after a tab's name to dim it. With no date or reader chosen, everything shows.

**These hide text on screen, not in the file.** Anyone who can open the note's source can read it all.

## Inline helpers

In reading view, short inline code works out a fact from your notes:

| You write | You see |
|---|---|
| `` `age: Henry VIII @ 1520` `` | Their age on that date |
| `` `born: Elizabeth I` ``, `` `died: Elizabeth I` `` | The date |
| `` `span: Wars of the Roses` `` | When it started and ended |
| `` `when: Battle of Bosworth Field` `` | Its date |
| `` `since: Battle of Bosworth Field @ 1500` `` | The years between |
| `` `until: Battle of Bosworth Field @ 1470` `` | The years still to go |

## Obsidian Bases

UniverseView adds three views to any base: **UniverseView timeline**, **UniverseView map** and **UniverseView family tree**. Pick one from the base's list of views, then set its lanes, map or first person in the view's options. The other views don't work in Bases yet.

**Make Obsidian bases (.base) for each type**, in Actions…, writes a base for people, places, events and so on into a `Bases` folder.

## Dataview and other plugins

- **Dataview**: UniverseView reads inline fields (`born:: 1210`), and offers what it worked out to your queries:

  ```js
  const uv = app.plugins.plugins["universe-view"].api;
  dv.table(["Child", "Born"], uv.children("Henry VIII").map(p => [p.name, p.props.born]));
  ```

  The API has `entities(type)`, `get(name)`, `children(name)`, `parents(name)`, `partners(name)`, `siblings(name)`, `events(name)`, `members(name)`, `parseDate(value, calendar)` and `formatDate(date)`.
- **Templater and core Templates**: set a template for each note type. Templater commands are run.
- **Iconize**: names such as `LiCastle` work for map pins.
- **Page Preview and Hover Editor**: hover anything with Ctrl/Cmd held.
- **Folder Notes**: UniverseView has [folder notes](views.md#files-panel) of its own, so turn one of the two off.
