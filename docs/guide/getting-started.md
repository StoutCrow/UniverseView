# Getting started

[Guide](README.md) · next: [Notes and properties](notes.md)

## Install

UniverseView needs Obsidian 1.13 or later. It works on computers, phones and tablets.

**From Obsidian**

1. Open Settings → Community plugins → **Browse** and search for **UniverseView**.
2. Install it and turn it on. The dashboard opens.

**With BRAT** (for trying versions early): install the *BRAT* plugin, choose *Add beta plugin* and enter `StoutCrow/UniverseView`.

**By hand**: from the [latest release](https://github.com/StoutCrow/UniverseView/releases/latest), download `main.js`, `manifest.json` and `styles.css` into `.obsidian/plugins/universe-view/` inside your vault. Then turn UniverseView on in Settings → Community plugins.

Back up your vault before you let any plugin edit your notes, this one included.

## Try the sample world

1. The dashboard opens by itself after installing. Later, open it from the UniverseView mark (a star with an orbit) in the left ribbon.
2. On Home, pick **Add a sample world**: the Tudors, with a family tree, a map and a timeline to click through.
3. Press **+** on any view to add a note of your own.

In a vault with nothing for it yet, Home also offers to read the notes you have, or to start from scratch.

## Your first notes

The **New note** window has a form for each kind of note. Its box at the top takes a sentence (*Anne Boleyn, born 1501, daughter of Thomas Boleyn*) and fills in the form below as you type.

You can also write the properties yourself. Give a note a `type`, a few dates and a few links:

```yaml
# People/Henry VII.md
type: person
born: 1457-01-28
died: 1509-04-21
parents: ["[[Edmund Tudor]]", "[[Margaret Beaufort]]"]
partners:
  - person: "[[Elizabeth of York]]"
    from: 1486-01-18
family: "[[House of Tudor]]"
```

```yaml
# Events/Battle of Bosworth Field.md
type: event
date: 22 August 1485
participants: ["[[Henry VII]]"]
places: ["[[Bosworth Field]]"]
importance: 5               # 1 to 5
```

[Notes and properties](notes.md) lists everything UniverseView reads, and what it already understands from other plugins.

If your vault is full of notes with no `type`, run **Detect types and relationships**. It suggests types and family ties for you to review, and writes nothing until you agree.

## Finding your way

- **The dashboard** holds every view behind big tabs: Home, People, Societies, Places, Time, Library, Tools and Settings. Drag the tabs into the order you like.
- **Several dashboards at once**: Ctrl/Cmd-click the ribbon button for another in a new tab. *Open another dashboard to the right* puts one beside it, so you can compare a map and a family tree.
- **Right-click** a note, a link, a tab, a folder or anything in a view for *Inspect*, *Open*, *Show in* (the views), *Find out* (how two people are related, who comes next, why an event happened) and the tools of the view you are in.
- **Alt+click** anything with a hover card to open it in the inspector. **Ctrl/Cmd+click** opens the note itself.
- **The command palette**: type "UniverseView". **Actions…** opens one searchable list of every view, check, export and tool.

**Settings** are in the dashboard's own Settings tab, with a search box. Obsidian's settings page for UniverseView has one button that opens it.

## Shortcuts

None are set for you, so they never clash with yours. Turn on **Suggested shortcuts** in UniverseView's Settings tab (Look & cards → Views & panels) to use the ones below, or set your own in Obsidian's Settings → Hotkeys.

| Ctrl+Alt (Cmd+Option on Mac) + | Opens |
|---|---|
| U | Dashboard |
| O | Overview |
| H | Library |
| B | Board |
| T | Timeline |
| F | Family tree |
| G | Relationships |
| L | Lineage |
| K | Realms (or your world's word for them) |
| R | Organisation |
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
| Z, Y | Undo or redo UniverseView's last change |
| Shift+Z | Undo history |

These work inside a view, while you are not typing, and need no setting up:

| Key | Does |
|---|---|
| N | Makes one of what the view shows |
| / | Search, or pick in the toolbar |
| T | This tab's tools |
| O | Options for how it is drawn |
| F | Fits everything in view |

The map has [keys of its own](maps.md#the-tools).

## Turning it off again

Turning UniverseView off, or removing it, leaves your notes as they are. The properties it wrote stay as ordinary properties, and blocks such as `universeview-timeline` show as plain code.
