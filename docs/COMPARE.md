# How UniverseView compares

An honest look at UniverseView beside the tools people use for the same work. Every claim about another product comes from that product's own website, help pages or README, read on **30 November 2026**; each is linked below the table. Where a product's own pages don't mention something, the table says *not stated*: that doesn't mean the product can't do it. A dash (—) means the feature is outside what that product is for (a calendar app has no family trees). Prices and features change, so check before you choose. If something here is wrong or out of date, please [open an issue](https://github.com/StoutCrow/universe-view/issues/new/choose).

UniverseView is a plugin for Obsidian, so it works on notes in your own vault. The web apps below (World Anvil, Campfire, LegendKeeper, Kanka, Fantasy Calendar) keep your world on their servers and are built for sharing and teamwork; that is a different trade, not a worse one.

## The short version

**Choose UniverseView** if you already write in Obsidian (or want plain Markdown files you own), want timelines, family trees, maps and calendars drawn from the same notes, want history to play out over time on the map, and work mostly alone. It is free.

**Choose something else** if you need to share a world with players or readers on the web, edit together in real time, hide secrets from players, write a manuscript in the same tool, or want a mature product with a company and years of support behind it. World Anvil, LegendKeeper, Kanka and Campfire all do these things and UniverseView does not.

## Feature by feature

| | UniverseView | World Anvil | Campfire | LegendKeeper | Kanka | Fantasy Calendar |
|---|---|---|---|---|---|---|
| **Where your world lives** | Markdown notes in your Obsidian vault, on your device | Their servers; export available [^wa-sec] | Their servers; desktop app works offline [^cf-data] | In the browser; works offline, syncs later [^lk-feat] | Their servers (Germany); export any time [^ka-home] | Their web app; calendar export [^fc-home] |
| **Timeline** | Zoomable, millennia to days; lanes, lifespans, eras, causes | Timelines and Chronicles (timeline plus map) [^wa-tl] | Drag-and-drop timeline with zoom-out [^cf-tl] | Chronicle and Gantt views [^lk-feat] | Interactive timelines split into eras [^ka-feat] | Not stated |
| **Family trees** | Built from `parents:`, `partners:`; fan chart, over-time view, *How related?* | Family trees and bloodlines, paid tiers [^wa-ft] [^wa-price] | Family trees through the Relationships module [^cf-price] | "Visualize family trees" on the home page [^lk-home] | Family trees in premium campaigns [^ka-price] | — |
| **Custom image maps** | Yes, with pins, territories and routes | Yes: upload an image, pins, layers, maps inside maps [^wa-map] | Yes, including from Inkarnate [^cf-map] | Yes, up to 14K pixels; nested maps [^lk-feat] | Yes, with layers and pins [^ka-feat] | — |
| **Territories and borders** | Paint, fill, split, snap to coasts; realms split into duchies as you zoom | Polygon markers [^wa-price] | Zones over an area [^cf-map] | Region drawing for territories and borders [^lk-feat] | Polygon markers, premium [^ka-price] | — |
| **Map changing over time** | Time slider moves borders, occupations, battles and journeys | Chronicles link maps to the timeline [^wa-chr] | Not stated | Not stated | Not stated | — |
| **Real-world map** | OpenStreetMap, from coordinates in notes | Not stated | Not stated | Not stated | Not stated | — |
| **Fantasy calendars** | Months, weekdays, leap days, many moons, seasons, eras, converter | Custom calendars, moons, festivals [^wa-tl] | Months, leap days, eras, moons [^cf-cal] | Custom calendar systems, moon phases [^lk-feat] | Months, weeks, seasons, moons [^ka-feat] | Its whole purpose: leap days, moons, eras, weather [^fc-home] |
| **Realms, dynasties, org charts** | Realm tree, dynasties with cadet branches, organisation charts, lineage | Organisation charts, Grandmaster tier [^wa-price] | Flowcharts of any elements [^cf-wb] | Not stated | Organisations as a category [^ka-feat] | — |
| **Share with players or readers** | No; export pictures, a world book or a static website | Yes, with private articles and secret pins [^wa-map] | Yes, with spoiler-hiding panels [^cf-wb] | Yes, publish to web, free guests [^lk-price] | Yes, per-person permissions [^ka-home] | Yes, players and co-GMs, paid [^fc-users] |
| **Edit together** | No (only through shared vault sync) | Co-authors on paid tiers [^wa-price] | Unlimited collaborators [^cf-price] | Real time [^lk-feat] | Players and co-GMs [^ka-home] | Co-owners, paid [^fc-users] |
| **Manuscript writing** | No (Obsidian is your editor) | Yes [^wa-price] | Yes, with PDF and EPUB export [^cf-price] | Not stated | Not stated | — |
| **Phones** | Yes, inside Obsidian's mobile app | Not stated | Yes, a writing app [^cf-price] | Not yet [^lk-feat] | Not stated | Not stated |
| **Price** | Free | Free tier; Master $7/month, Grandmaster $12/month [^wa-price] | Free tier; paid plans, from $12/month on its pricing page ("as low as $0.50/month" in its FAQ) [^cf-price] | Free to view; Pro $9/month [^lk-price] | Free tier; premium from $4.99/month [^ka-price] | Free; subscription $2.49/month [^fc-price] |
| **Source code** | Open, MIT | Not stated | Not stated | Not stated | Source available on GitHub [^ka-home] | Open source [^fc-price] |

### Where the others are ahead

- **Sharing and teams.** World Anvil, LegendKeeper and Kanka are built for a game master and players, or an author and readers: public pages, permissions, secrets hidden until you reveal them. UniverseView has none of that; it is a private tool for your own vault.
- **Maturity.** Kanka has run since 2017 and reports over 425,000 users [^ka-home]; World Anvil reports over 3.5 million worldbuilders [^wa-ft]; LegendKeeper has an ENnie award [^lk-home]. UniverseView is a one-person hobby project, coded entirely by Claude (Anthropic's AI) and not reviewed line by line by a human developer.
- **Writing.** World Anvil and Campfire include a manuscript editor and book export.
- **Game tools.** World Anvil has character sheets and statblocks [^wa-price]; Fantasy Calendar has weather and Discord integration [^fc-home].
- **Not in the Obsidian directory yet.** UniverseView is installed through BRAT or by hand for now.

## Other Obsidian plugins

If you live in Obsidian, these are the plugins people use for the same jobs. They are free and open source, and each does one thing; UniverseView tries to do them together, from the same notes.

| | UniverseView | Chronos Timeline | Timelines (Revamped) | Calendarium | Map View | Obsidian Leaflet |
|---|---|---|---|---|---|---|
| **Does** | Timelines, trees, maps, calendars, charts | Timelines from a code block [^ch] | Timelines from tagged notes [^tr] | Fantasy calendars [^cal] | Real-world maps of your notes [^mv] | Maps in code blocks, real or image [^lf] |
| **Reads** | Note properties | `chronos` code blocks, or a folder of notes [^ch] | Tags and attributes in notes [^tr] | Events in notes [^cal] | Locations in frontmatter or inline [^mv] | Code blocks, frontmatter `location` [^lf] |
| **Image maps** | Yes | — | — | — | "Possible but less natural" [^mv-lf] | Yes, layered [^lf] |
| **Territories** | Yes, with tiers and a time slider | — | — | — | Draw shapes; GeoJSON, GPX, KML [^mv] | GeoJSON [^lf] |
| **Fantasy calendars** | Yes | Not stated; BCE years yes [^ch] | Not stated | Yes: seasons, moons, eras, weather [^cal] | — | — |
| **Status (Nov 2026)** | Active; not yet in the directory | Not archived, MIT [^ch] | Not archived, MIT [^tr] | Last release Sept 2025, MIT [^cal] | Not archived [^mv] | Maintenance mode, last release Mar 2024 [^lf] |

Calendarium and Map View are good, focused tools: if you need only a calendar or only a real-world map of your notes, start there. Obsidian Leaflet's own README says it is in maintenance mode and won't take feature requests.

## Sources

Read on 30 November 2026.

[^wa-tl]: World Anvil, [Timelines](https://www.worldanvil.com/features/timelines).
[^wa-chr]: World Anvil, [Chronicles](https://www.worldanvil.com/features/chronicles).
[^wa-map]: World Anvil, [Interactive maps](https://www.worldanvil.com/features/maps).
[^wa-ft]: World Anvil, [Family trees](https://www.worldanvil.com/features/family-trees).
[^wa-sec]: World Anvil, [Family trees](https://www.worldanvil.com/features/family-trees) ("Secure": backups and export).
[^wa-price]: World Anvil, [Pricing](https://www.worldanvil.com/pricing).
[^cf-tl]: Campfire, [Timeline maker](https://campfirewriting.com/timeline-maker).
[^cf-map]: Campfire, [Interactive maps](https://campfirewriting.com/interactive-maps).
[^cf-cal]: Campfire, [Calendar creator](https://campfirewriting.com/calendar-creator).
[^cf-wb]: Campfire, [Worldbuilding tools](https://campfirewriting.com/worldbuilding-tools).
[^cf-data]: Campfire, [Worldbuilding tools](https://campfirewriting.com/worldbuilding-tools) and [Timeline maker](https://campfirewriting.com/timeline-maker).
[^cf-price]: Campfire, [Pricing](https://campfirewriting.com/pricing).
[^lk-home]: LegendKeeper, [home page](https://www.legendkeeper.com/).
[^lk-feat]: LegendKeeper, [Features](https://www.legendkeeper.com/features/).
[^lk-price]: LegendKeeper, [Pricing](https://www.legendkeeper.com/pricing/).
[^ka-home]: Kanka, [home page](https://kanka.io/).
[^ka-feat]: Kanka, [Features](https://kanka.io/features).
[^ka-price]: Kanka, [Pricing](https://kanka.io/pricing).
[^fc-home]: Fantasy Calendar, [home page](https://fantasy-calendar.com/).
[^fc-price]: Fantasy Calendar, [Pricing](https://app.fantasy-calendar.com/pricing).
[^fc-users]: Fantasy Calendar, [User management](https://helpdocs.fantasy-calendar.com/topic/user_management).
[^ch]: Chronos Timeline, [README](https://github.com/clairefro/obsidian-plugin-chronos).
[^tr]: Timelines (Revamped), [README](https://github.com/seanlowe/obsidian-timelines).
[^cal]: Calendarium, [repository](https://github.com/javalent/calendarium), [changelog](https://github.com/javalent/calendarium/blob/main/CHANGELOG.md) and [releases](https://github.com/javalent/calendarium/releases).
[^mv]: Map View, [README](https://github.com/esm7/obsidian-map-view) and [docs](https://esm7.github.io/obsidian-map-view/).
[^mv-lf]: Map View, [Map View and Leaflet](https://esm7.github.io/obsidian-map-view/vs-leaflet.html).
[^lf]: Obsidian Leaflet, [README](https://github.com/javalent/obsidian-leaflet) and [releases](https://github.com/javalent/obsidian-leaflet/releases).
