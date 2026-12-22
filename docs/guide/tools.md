# Tools

[Guide](README.md) · before: [Look and settings](appearance.md)

Every tool is on the dashboard's **Tools** tab, with a search box, and in the command palette under **Actions…**. Each view's toolbar also has the ones that suit it.

- [Check](#check)
- [Tidy](#tidy)
- [Write](#write)
- [Ask](#ask)
- [Import and export](#import-and-export)

## Check

| Tool | Finds |
|---|---|
| **Check data** | Impossible dates, someone who is their own ancestor, links to notes that don't exist, places not on a map, two people holding a one-person role at once, someone in two places at once, lands whose sources disagree. Many have a one-click fix: make the note, make the link an alias, put the place on its map. |
| **Check borders** | Overlaps, gaps, stray pieces and crossed borders on a map, with *Fix all* |
| **Story continuity** | Chapters with `story-date:` and `characters:` where someone travels impossibly fast, appears after they died, or has the wrong age |
| **Text that disagrees** | Notes whose text says something their properties don't |
| **Smart reader** | Facts in your text that the properties lack: births, deaths, jobs, when things happened. Each shows its sentence, and nothing is written until you press Add. |
| **Find duplicates** | Notes that look like the same thing, with a merge |
| **Loose ends** | Unlinked notes, places off the map, notes that share a name |
| **Skipped notes** | Notes UniverseView couldn't place, and why |
| **How complete is the world?** | What each kind of note still lacks |

## Tidy

- **Detect types and relationships** suggests types and family ties for notes that have none.
- **Tidy tags and kinds** brings notes to the tags your vault already uses, fixes old kinds and typos, and asks what each land is. You see every change first.
- **Rename or merge kinds and tags** changes one everywhere.
- **Move into folder notes** files notes under the folder notes they belong to.
- **Rebuild index** reads every note again, if a view looks out of date.

Each time one of these changes your notes, it is one step in [Undo](views.md#undo).

## Write

- **New note, or several from lines** (Ctrl+Alt+Q): one line such as *Battle of Bosworth Field, 1485, at Bosworth Field, Henry VII vs Richard III* becomes a note. Several lines make several notes, and a line starting `all:` says what they share.
- **Name ideas** learns from your world's own names.
- **Story ideas** come from your world's rivalries, successions and gaps.
- **Suggest relationships** offers ties your notes hint at.

Names, ideas and everything else are worked out on your device. UniverseView sends nothing to an AI service.

## Ask

- **How are two people related?** names the tie and shows the path.
- **Line of succession** follows your group's rule: eldest first, sons before daughters, or sons only. *Remember for this group* saves it as `succession:`.
- **Who knows what** follows `knows:` and `known-by:`, with dates.
- **Why did this happen?** shows the chain of causes and consequences around an event.
- **What changed between two dates…** lists what is different.
- **Convert a date** shows it in each of your calendars.

## Import and export

| Tool | Does |
|---|---|
| **Import GEDCOM** | Makes a note per person from Ancestry, FamilySearch, Gramps, MyHeritage and others, with events and places if you want them. Notes with the same name are left as they are. |
| **Export GEDCOM** | Writes a `.ged` file for those same programs. Dates in calendars of your own are kept as text. |
| **Export a world book** | One HTML page with a world's maps, timeline and entries, which you can print to PDF |
| **Export a website** | A folder of plain web pages: a home page with search, a timeline, maps with places to click, and a page per note |

Exports are written into `UniverseView exports/` in your vault. The website is only files on your computer until you upload them somewhere. It holds the full text of every note in that world, so read it through before you share it.

To save a picture of one view, use [its ⋯ menu](views.md#save-print-and-export).
