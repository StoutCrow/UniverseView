# Calendars

[Guide](README.md) · before: [Maps](maps.md) · next: [Blocks in notes](embeds.md)

- [A calendar of your own](#a-calendar-of-your-own)
- [The Calendar view](#the-calendar-view)
- [Events that come round again](#events-that-come-round-again)
- [The sky](#the-sky)
- [Ages](#ages)
- [The current year](#the-current-year)

## A calendar of your own

Settings → Time & calendars → Calendars defines calendars for your worlds. Then write dates like `14 Highsun SE 3` in your notes.

Start from a shape (twelve months of 30 days, twelve months with festival days between the seasons, thirteen months of 28 days, or like Earth's with leap years) and rename everything. A calendar can have:

| Part | Written like |
|---|---|
| **Months** | `Highsun = 36`. Add `, festival` for days that sit outside the weeks. |
| **Weekdays** | Any number of them, and which one year 1 began on |
| **Leap days** | `Midfeast = every 4, except 100, unless 400` |
| **Moons** | `Selûne = 30.4 days, offset 3, #cfd8ff`, as many as you like. Give one an *eclipse cycle* for eclipses. |
| **Seasons** | `Spring = Thaw 1` |
| **Holidays** | `Lantern Night = Highsun 15`, or `every 4` for every few years |
| **Eras** | `FE`, `SE`, before or after the year |
| **An epoch** | Lines it up with real dates and your other calendars |

A note uses its own `calendar:`, then its world's calendar, then its folder's (`Tudors = julian`), then the default. The real-world calendar has proper weekdays, the real Moon, and the solstices and equinoxes.

## The Calendar view

Months, weeks, a whole year, or what's *coming up* (Ctrl+Alt+A). Days show their events, holidays, moons, the start of a season, birthdays with ages, and story chapters.

- Click a day for everything on it. Double-click to add an event, or drag an event to another day to move it.
- An event that lasts several days runs across them as one bar.
- An event dated only to a month or a year is listed above that month as *This month* or *This year*.
- **Today** in your world is kept on the [world note](notes.md#world-notes), or in the settings. Buttons move it on by a day or a week as a story goes on.
- **Convert a date** shows any date in every calendar, with its weekday, season and moons.

## Events that come round again

Give an event `repeat:` and it shows on every date it falls on.

```yaml
type: event
date: 3 May 1502
repeat: every 4 years
lasts: 3 days              # how long each one runs
end: 1530                  # the last time it happened
```

`repeat:` takes:

- `daily`, `weekly`, `fortnightly`, `monthly`, `yearly`
- `every 4 years`, `every other month`, `every 3rd week`
- `every Monday and Thursday`, `weekends`, `second Tuesday of every month`, `last Friday of November`, in your calendar's own day names
- `every full moon`, `every new moon of Selûne`

| Also | Does |
|---|---|
| `times: 6` | Stops after six. `monthly, 6 times` says the same in one line. |
| `skip: [1502-05-03]` | Leaves days out. A bare year leaves out that year. |
| `also: [1502-05-05]` | Adds a day |
| `lasts: 2 weeks` | Runs on, for a fair or a festival |

`repeat: true` and the older `annual: true` mean yearly.

## The sky

**Eclipses** are drawn on their days as *Total* or *Partial*, and a day's panel says when the next one comes. With two or more moons, nights when they are all full or all new are marked.

**Comets and showers.** An event of the kind `comet`, `meteor shower`, `conjunction`, `aurora` and similar is drawn as a sky event. Give a comet `repeat: every 76 years` and it comes back.

## Ages

An age names a stretch of history, such as *The Golden Age of the River Towns*.

```yaml
type: age                    # or era, epoch, period
culture: "[[River Towns]]"   # whose age it is; leave out for the whole world's
date: 1420
end: 1487                    # or present
theme: Manuscript            # the look while the clock is in it (optional)
```

An event with `kind: golden age`, `dark age`, `heroic age`, `regime` or any kind ending in *age* or *era* works too. With a start and no end, an age lasts until that society's next one begins.

Ages show in the calendar's header and day panel, as bands on the timeline, on the society's page, and in the story clock's tooltip. [Era themes](appearance.md#era-themes) can also be set in the settings.

## The current year

Each calendar has a **Current year** in its settings. A world note's `today:` wins for its world, and the real-world calendar uses today's date.

Anything with no end is drawn up to it and fades out: groups still standing, people born within a long lifetime of it, and spans written as still going (`1292 -`, `end: present`). *Draw open spans to the current year* turns this off.
