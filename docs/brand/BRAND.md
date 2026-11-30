# UniverseView brand kit

Everything needed to show UniverseView the same way everywhere: the logo, colours, type, words, and every picture size. All of it is drawn by code (`dev/showcase/cards.html`); run `node dev/showcase/cards.mjs` to redraw it after the plugin's look changes.

![UniverseView](lockup.png)

## The name

- **UniverseView**: one word, capital U and capital V. Not "Universe View", "Universeview" or "Universe-View".
- **UV** is fine in running text once the full name has appeared.
- With Obsidian: "UniverseView **for** Obsidian", or "a plugin for Obsidian". UniverseView is a community plugin and is not made by or affiliated with Obsidian, so never use Obsidian's logo or suggest it is official.

## Logo

| File | Use |
|---|---|
| [logo.svg](logo.svg) / [logo.png](logo.png) (1024 px) | The mark in the brand purple, on light or dark |
| [logo-ink.svg](logo-ink.svg) / [logo-ink.png](logo-ink.png) | One colour, on light grounds (print, stamps) |
| [logo-paper.svg](logo-paper.svg) / [logo-paper.png](logo-paper.png) | One colour, on dark grounds or photographs |
| [lockup.png](lockup.png) / [lockup-dark.png](lockup-dark.png) | Mark and name together, for light / dark grounds |
| [avatar.png](avatar.png) (800 px) | Profile pictures; survives a circle crop |
| [logo-animated.gif](logo-animated.gif) / [.mp4](logo-animated.mp4), [logo-animated-dark.gif](logo-animated-dark.gif) / [.mp4](logo-animated-dark.mp4) | The moon goes once round its orbit in a 3-second loop and the star swells as it passes; for intros, loading screens and posts. The first frame is the still logo. |

The mark is the star the plugin's ribbon button shows, with an orbit: one path, the same one the plugin draws (`LOGO_SVG`).

- **Clear space**: keep empty space around the mark at least a tenth of its width (the PNGs have it built in).
- **Smallest size**: 16 px for the mark alone, 120 px wide for the lockup.
- **Don't**: stretch or rotate it, change its colours beyond the three above, add shadows, glows or outlines, or put it over a busy picture.

## Colour

| Token | Hex | Role |
|---|---|---|
| Ink | `#14120f` | Text, dark grounds |
| Paper | `#f1eee6` | Light grounds |
| Accent | `#7c5cff` | The mark, large headings, highlights |
| Accent text | `#5b3fe0` | Accent words in small text |
| Muted | `#6b665c` | Secondary text |

Contrast (WCAG 2.2; text needs 4.5:1, large text of 24 px and up 3:1):

| Pair | Ratio | Use for |
|---|---|---|
| Ink on paper | 16.13 | Any text |
| Muted on paper | 4.92 | Any text |
| Accent text on paper | 5.60 | Any text |
| Accent on paper | 3.75 | Large text, the mark, graphics only |
| Accent on ink | 4.30 | Large text, the mark, graphics only |
| White on accent | 4.35 | Large text on an accent button only |

## Type

**Segoe UI**: headlines in its heaviest weight (800) with slightly tight spacing, everything else regular. Pictures are made on Windows, so they always use it; where it isn't installed, `system-ui` takes its place. The plugin itself uses Obsidian's fonts, or the theme's.

## Voice

- Plain and short. Say what it does, in the order you would use it: "Timelines, family trees and maps, drawn from your Obsidian notes."
- Concrete examples over adjectives: *Henry VII, King of England* reads as *Henry VII Tudor*, not "smart name parsing".
- No hype words (powerful, seamless, revolutionary, supercharge) and no exclamation marks.
- British spelling, as in the plugin: colour, organisation, centre.
- Always honest about how it was made: UniverseView is coded entirely by Claude, Anthropic's AI.
- Examples use the Tudors or the United States, never anyone's own world.

## Descriptions, ready to paste

**Tagline**: Your notes, drawn as a world.

**One line** (under 100 characters): Timelines, family trees and maps, drawn from your Obsidian notes.

**Short** (about 30 words): UniverseView is a free Obsidian plugin that turns the notes you already write into timelines, family trees, maps and calendars, for worldbuilding, history and genealogy. Your notes stay plain Markdown.

**Medium** (about 60 words): UniverseView is a free plugin for Obsidian that draws your notes as a world. People become family trees, events and lives become timelines, places become maps with borders, journeys and battles you can play through time, and your world gets its own calendar. It reads ordinary note properties, so your notes stay plain Markdown, and every change it makes can be undone.

**Long** (about 120 words): UniverseView is a free plugin for Obsidian, for worldbuilding, history, genealogy, fiction and tabletop campaigns. It reads the notes you already write and draws them: a timeline of every event, lifespan and society from millennia down to days; family trees with every partner and tie named; maps of the real world or your own, with territories, journeys, wars and a time slider; lineages of houses and realms; calendars for any world. One dashboard holds it all, each view has one Options button, and seventeen themes restyle it without touching the rest of Obsidian. Your notes stay plain Markdown, and every change UniverseView makes can be undone. It is coded entirely by Claude, Anthropic's AI.

## Pictures

- Every picture is the real plugin, with the example world (the Tudors). Never mock-ups, never anyone's own vault.
- Cards share one layout: words on the left on paper, real views cropped to what they show on the right, with rounded corners and a soft shadow.

| File | Size | For |
|---|---|---|
| [../media/hero.jpg](../media/hero.jpg) | 1280 × 640 | README top, GitHub social preview (under 1 MB) |
| [../media/hero-dark.jpg](../media/hero-dark.jpg) | 1280 × 640 | README top in dark mode (a `<picture>` switches them) |
| [../media/5.0/release.jpg](../media/5.0/release.jpg) | 1280 × 640 | Top of the 5.0 release notes |
| [../media/5.0/thumb-trailer.jpg](../media/5.0/thumb-trailer.jpg), [thumb-tour.jpg](../media/5.0/thumb-tour.jpg) | 1280 × 720 | YouTube thumbnails (under 2 MB) |
| [youtube-banner.jpg](youtube-banner.jpg) | 2560 × 1440 | YouTube channel art; words inside the 1546 × 423 middle every device shows |
| [x-header.jpg](x-header.jpg) | 1500 × 500 | X / Twitter header; the lower left stays clear for the profile picture |
| [../media/5.0/square.jpg](../media/5.0/square.jpg) | 1080 × 1080 | Posts (Reddit, Discord, Mastodon, Instagram) |
| [../media/demo-timeline.gif](../media/demo-timeline.gif) | 800 wide | README: the timeline zooming, panning and switching to Lineage |

Cards and JPEGs are drawn at twice their size, so they stay sharp on high-density screens.
