# UniverseView for Obsidian

<picture>
<source media="(prefers-color-scheme: dark)" srcset="docs/media/hero-dark.jpg">
<img src="docs/media/hero.jpg" alt="UniverseView: timelines, family trees and maps, drawn from your Obsidian notes">
</picture>

**[▶ Watch the 45-second trailer](https://www.youtube.com/watch?v=ZJAmUIx-e4o)** · **[▶ Watch the full tour (15 min)](https://www.youtube.com/watch?v=I_OdCQ6nje0)** · [Tour in pictures](docs/SHOWCASE.md) · [Guide](docs/guide/README.md) · [What's new in 5.3.1](docs/whats-new/5.3.1.md)

> Full disclosure, **this was completely made with AI**. I 'dictated' it, but know jack about coding. It was coded completely by Claude, Anthropic's AI.
> According to the AI, this plugin has over 1,300 unit tests and was exercised in a browser test harness. However it has not been reviewed line by line by a human developer. Back up your vault, and use Undo freely: UniverseView keeps its last 50 changes to your notes (the history button on any view lists them all).

Timelines, family trees and maps, drawn from your Obsidian notes, with calendars, organisation charts and more. For history, genealogy, worldbuilding, fiction and tabletop campaigns, with your own calendars and hand-drawn maps.

Your notes stay plain Markdown. UniverseView reads their properties, and writes back only when you edit through it.

![Scroll to zoom from centuries to years, drag along the timeline, then switch to Lineage](docs/media/demo-timeline.gif)

## What it draws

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

See each one in the [tour](docs/SHOWCASE.md), or read [how it compares](docs/COMPARE.md) with World Anvil, Campfire, LegendKeeper, Kanka and other tools.

## Install

UniverseView needs Obsidian 1.13 or later, on a computer, phone or tablet.

1. In Obsidian, open Settings → Community plugins → **Browse**, and search for **UniverseView**.
2. Install it and turn it on. The dashboard opens.

You can also install it [with BRAT or by hand](docs/guide/getting-started.md#install).

## Try it in two minutes

1. On Home, pick **Add a sample world**: the Tudors, with a family tree, a map and a timeline to click through.
2. Press **+** on any view to add a note of your own.
3. Later, open the dashboard from the UniverseView mark, a star with an orbit, in the left ribbon.

To use a note you already have, give it a type, a date and a few links:

```yaml
# People/Henry VII.md
type: person
born: 1457-01-28
died: 1509-04-21
parents: ["[[Edmund Tudor]]", "[[Margaret Beaufort]]"]
family: "[[House of Tudor]]"
```

Write each tie once. UniverseView works out children, siblings, the other side of a marriage, a house's members and a place's events. If your notes have no types yet, **Detect types and relationships** suggests them, and writes nothing until you agree.

## The guide

| Page | What's in it |
|---|---|
| [Getting started](docs/guide/getting-started.md) | Installing, your first notes, finding your way, shortcuts |
| [Notes and properties](docs/guide/notes.md) | Types, dates, families, groups, places, events, relationships |
| [Views](docs/guide/views.md) | Each view, the inspector, hover cards, boards, saving pictures, Undo |
| [Maps](docs/guide/maps.md) | Real and image maps, painting lands, borders over time, travel, looks |
| [Calendars](docs/guide/calendars.md) | Calendars of your own, repeating events, eclipses, ages |
| [Blocks in notes](docs/guide/embeds.md) | Views inside a note, story blocks, Bases, Dataview |
| [Look and settings](docs/guide/appearance.md) | Seventeen themes, your own look, where each setting is |
| [Tools](docs/guide/tools.md) | Checks, tidying, writing help, GEDCOM, website and world book |

There is a shorter version, for reading in a browser, at [stoutcrow.github.io/UniverseView](https://stoutcrow.github.io/UniverseView/).

## What's new

**5.3.1** brings events that repeat in more ways, total and partial eclipses, named ages, borders between two dates, and fixes. **5.3** put land in one window, gave making and editing a note the same boxes, and put creatures and objects on the map.

[Every version](docs/whats-new/README.md) has a summary, and the [changelog](CHANGELOG.md) has the full list. Where it is going is on the [roadmap](ROADMAP.md): ideas, not promises, and no dates.

[![Where UniverseView is going: Built, Next, Then, Later](docs/media/roadmap.svg)](ROADMAP.md)

## Works with

- **Notes from other plugins**: Charted Roots, Dataview inline fields, Map View and Obsidian Leaflet locations, and vaults typed by tags. See [Vaults you already have](docs/guide/notes.md#vaults-you-already-have).
- **Obsidian Bases**: a timeline, a map and a family tree as views in any base.
- **Dataview, Templater, Iconize, Page Preview and Hover Editor**: see [Dataview and other plugins](docs/guide/embeds.md#dataview-and-other-plugins).
- **Genealogy programs**, through GEDCOM import and export.

## Privacy

UniverseView reads and writes only your vault. It has no account, no server and no tracking, and it sends your notes nowhere. It goes online only for:

- the real-world map's tiles (OpenStreetMap by default, changeable in settings), when you open that map or save it as a picture;
- pictures your own notes link from the web;
- the welcome video, streamed from this repository's GitHub releases only while it is shown. You can turn it off in Settings → About.

## Help and contributing

- **A problem or an idea**: [open an issue](https://github.com/StoutCrow/UniverseView/issues/new/choose) or start a [discussion](https://github.com/StoutCrow/UniverseView/discussions).
- **A security problem**: report it privately, as [SECURITY.md](SECURITY.md) says.
- **Translations** need no code: see [TRANSLATING.md](TRANSLATING.md).
- **Code**: [CONTRIBUTING.md](CONTRIBUTING.md) covers building, testing and releasing.
- **Writing about UniverseView?** The logo, pictures and ready-made descriptions are in the [brand kit](docs/brand/BRAND.md).

## Credits

Two features are modelled on other community plugins, and they deserve the credit for the ideas:

- **Folder notes** by [Lost Paul](https://github.com/LostPaul) ([obsidian-folder-notes](https://github.com/LostPaul/obsidian-folder-notes)): the folder note itself, opening it by clicking the folder, hiding it in the list, and keeping names in step.
- **Iconic** by [Holo](https://github.com/gfxholo) ([obsidian-iconic](https://github.com/gfxholo/iconic)): icons on notes in the file explorer and search, and an icon picker for any note.

UniverseView's code for these was written separately, but the concepts and the way they work are theirs. If you want only those features, use their plugins: they do them more fully.

The coats of arms are drawn with code based on [Armoria](https://github.com/Azgaar/Armoria) by Azgaar.

## Licence

[MIT](LICENSE), © 2026 Oli_G. The built plugin includes [Leaflet](https://leafletjs.com) (BSD-2-Clause), [d3-force](https://github.com/d3/d3-force) and its d3 helpers (ISC), [Lucide](https://lucide.dev) icons (ISC) and other open-source code. Every part and its licence is in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

UniverseView is a community plugin for Obsidian. It is not made by or affiliated with Obsidian.
