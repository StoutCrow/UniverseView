# UniverseView: time, part 2: groups and places that form, merge, split, move and end (design)

Written 2026-12-04 by Sonnet 5.5 for Oli_G. **Design only: nothing here is built, and no code is written until Oli_G says yes** (section 8). Branch `uv-polity`, cut from `uv-time`.

Builds on, and does not restate:
- the **time design** (`2026-12-04-5.2-time-design.md`): one story clock (§2.2), yes/no/maybe dates (`spanAt`, §2.4), `aliveAt` (§2.5), dated names (§3), Legends (§4);
- the **map spec** (`2026-12-04-5.2-map-painter-design.md`): one ownership rule (§5.1), what painting writes (§5.2), *answers to* and *lies in* (§12);
- the **ideas doc** B1 to B9, C1 to C6, D1 to D6.

This note covers four things only: **(1)** groups forming and ending, **(2)** merges, splits and successor states, **(3)** places that move and end, **(4)** how each view shows 1 to 3. Words below ("group", "land", "holder") stand for the active setting pack's words; no hard-coded medieval word goes into the UI.

---

## 1. What the code does today (audit)

1. **A group has a life, but nothing connects lives.** `Entity.start`/`end` give each group a "Founded / Fell", "Emerged / Faded" pair (`index/societies.ts:36-59`). Two groups never know they are one story: Aragon and Castile ending in 1479 and Spain starting in 1479 are three unrelated notes.
2. **Land changes are already events.** `transfers:` on an event moves a land's liege on that day (`types.ts:42`, `index/realms.ts:421-427`; rule in map spec §5.1). That is the strongest signal we have and nothing reads it for *what happened to the groups involved*. The inspector only lists "Lands changing hands" on the event (`ui/EntityPanel.ts:399`).
3. **Names over time exist** (`names:`, `NameSpan`, `types.ts:67`), so a rename is already a continuity of one note.
4. **Succession links exist for people and groups' kind** `culture` (`relkinds.ts:55-56`, `on: ["person","culture"]`), described as "worked out from `holders:`". The deducer only produces them person to person (`index/deduce.ts:86`), so using them group to group does not clash in code; it does clash in meaning (next ruler vs next state), handled in 3.4.
5. **Deduced ties are an established pattern**: `via: "deduced"`, a `why`, a `maybe` flag, a written tie always wins, and an inspector Keep button (`deduce.ts:1-8`, `whyNote`). We reuse it.
6. **A place has one position.** `Entity.position` / `locatedIn` have no dates (`types.ts:236-241`). A capital that moves, a city rebuilt elsewhere or a migrating people cannot be read from notes. This is the one real gap (section 5).
7. **A place that ends has no life either**: `start`/`end` exist on any note, but nothing draws "ruins", "abandoned" or "founded" on the map or the Library.
8. **Occupation** (`occupied:`, `Occupation`, `types.ts:49`) is a separate dated idea: held for a while, owner unchanged. It must stay separate from "ended".

---

## 2. Principles

1. **Infer first; write only when the writer chooses.** Every change below is worked out from notes the writer already has (events, `transfers:`, `holders:`, `names:`, start and end dates, `sides:`, `caused-by:`). One new optional form only, for places (section 5): dated rows on `position:`/`located-in:` (and on the existing `seat:`).
2. **Inferred means labelled.** Each inferred change says what it was worked out from ("all 14 lands moved to Spain in the Union of the Crowns") and when it is a guess ("probably"). A **Keep** button writes it as a real note edit, as for worked-out ties.
3. **Inferring never changes what exists.** A worked-out end date shows as "maybe ended", never "ended", until kept. So `existsAt`/`spanAt` results on old vaults do not change (time spec §2.4 promise).
4. **Rename is not a new thing.** Same note with `names:` = the same group continuing. Two notes joined by a successor tie = a new state. One action converts between them (3.5).
5. **No redrawn shapes for a merge or split.** When lands are provinces (map spec §6.2), a merge or split is rows of `transfers:` on one event. Dated shapes stay for outline changes only (B1).
6. **Pack words and no game mechanics.** Nothing here scores, ranks or balances anything.

---

## 3. The model: a derived change list

One pure function, no Obsidian, tested like `deduce.ts`:

```ts
changesOf(index, e: Entity, opts?): Change[]            // newest or oldest first, as asked
type Change = {
  day: number | undefined,        // universal day; undefined = undated (listed apart)
  kind: "founded" | "ended" | "renamed" | "formed-from" | "merged-into" | "split-from" | "absorbed" | "broke-away" | "moved" | "abandoned" | "rebuilt",
  others: Ref[],                  // the other groups or places in it
  event?: Ref,                    // the note it came from
  certainty: "written" | "sure" | "probably",
  why: string,                    // "worked out from …"
}
```

The change list is the source for every view in section 6. The map's holder-change list (B3) and the Legends sentences read it too, so there is one account of a group's story.

### 3.1 Evidence: what each change is read from

| Signal already in the vault | Used for |
|---|---|
| `start`, `end` on a group or place | founded, ended |
| `transfers:` rows on an event, grouped by event | merge, split, absorbed, broke away (**sure**) |
| an event's `sides:` and `outcome` (who won, who lost) dated within 30 days of a group's end | **conquered by** the winning side (**probably**; the only source when lands are freeform shapes with no `transfers:`) |
| the event's `sides:`, `caused-by:`, `participants`, type | the cause line; "by conquest" vs "by treaty" vs "by marriage" |
| `names:` rows | renamed |
| `holders:` of the group's title | the same ruler on both sides of a merge (a personal union) |
| memberships and `under:` (map spec §5) | what is left under a group after a day |
| a person's `born`/`died`, `located-in:` of events they are in | where a seat was (5.2) |

### 3.2 Rules (each is a node test; "lands" are the group's lands by rule 5.1)

Let an **event move** be all `transfers:` rows of one event. For a group *G* and an event *E* on day *d*:

1. **Merged into** (several into one). *G* held lands the day before *d*; the rows of *E* move **all** of them to one other group *X*; and *G* holds nothing on or after *d*. Then *G* was merged into *X* ("absorbed" when *X* already existed and kept its note and name; "merged into *X*" when *X* starts on *d*, which is the *formed from* line on *X*: "formed from *G* and *H*").
2. **Split from** (one into several). *G* is a group that starts on or shortly after *d* (default 30 days) and whose first lands all arrive from one group *Y* in *E*, while *Y* keeps lands. Then *G* **broke away from** *Y*. If *Y* holds nothing afterwards: *Y* **split into** *G*, *H*…
3. **Formed from** (founded). A group starts on *d* and no event moves lands to it from another group: "founded", no source.
4. **Ended.** A group's `end` date, else (a guess, "probably") the day its last land left it and nothing replaced it. A ruler's death or a missing `holders:` row never ends a group.
4b. **Conquered by** (no `transfers:` needed). A group's end date falls within 30 days of an event where it is on the losing side (`sides:` + `outcome`): "probably conquered by" the winning side, with a Keep button that writes the successor tie.
5. **Succeeds.** Merged, split or ended with a clear heir (one group got most of the lands, or the new group formed on that day) gives a **successor state** tie: *G* successor *X*. The tie is shown as "became", not as a ruler's succession (3.4).
6. **Not a merge.** If the lands of *G* and the lands of the group starting on *d* are the same set (80% or more) and the names differ, it is a rename or a new regime, not a merge: say "continues as" and offer "Rename from this date" (3.5).
7. **Personal union.** Two groups with the same holder from the same day and neither's lands moved: "united under *Person*" (crowns joined, not merged). Both keep existing.

**What a vault with no land notes gets:** founded, ended, renamed, and rule 4b. A check of the author's two vaults (counts only, 2026-12-04) found **1 and 0 notes with `transfers:`**, so rules 1 and 2 will mostly read nothing there until writers record land moves (the map painter's dated painting, map spec §5.2, writes them). Rule 4b and the other inferences are what such vaults see first.

Thresholds (30 days, 80%) are vault settings under "How loose is 'about'?" in the same panel (time spec §2.4), default as written.

### 3.3 Certainty and Keep
- **written**: the writer put it there (`end:`, a written `successors:`).
- **sure**: derived from event rows alone (rule 1 or 2 with every land accounted for).
- **probably**: a guess (rule 4's last land leaving, rule 6's 80% match, any thresholded match).
- A change that is only **sure/probably** is drawn as "maybe" in every view and does not change `existsAt`; once **kept** (inspector button writes `end:`/the tie as a real edit through the usual undoable note edit) it is **written** and affects existence normally.
- A written tie always beats a deduced one on the same pair (as in `deduce.ts`).

### 3.4 One succession key, two meanings, kept apart
`successors`/`predecessors` already list `culture` (the group type) in `on:`; only `place` is added and a distinct `role`/`why`: a title's heir stays "Next holder"; a state's heir is "Became". The inspector's Succession card (map spec 12 / time spec G1) shows them in two sub-lists keyed by endpoint types, so "next king" and "next state" never mix. The same key is used for **places** that succeed each other (a settlement rebuilt elsewhere).

### 3.5 Rename or new state: one action
Inspector action on a group or place: **"Make this a new state from…"** and its reverse **"Continue under a new name"**.
- Rename → new state: splits the note: the old note keeps the old name and ends on the date, a new note starts, a successor tie joins them; lands move through one `transfers:` event the writer picks or creates.
- New state → rename: adds a `names:` row on the earlier note, adds the new name to `aliases:` (time spec decision 3), removes the successor tie, and offers to merge the two notes' text.
Both show a preview of every edit before writing. Undo as usual.

---

## 4. Groups: founded, ended, merged, split

What the writer **sees**, with no extra input beyond events they already write (a treaty note with three `transfers:` rows is enough):

- Inspector of a group: a short **Story** card above the facts, in order: "Founded 1157 · Split from Kingdom A (Partition of 1157) · Renamed Duchy B 1204 · Merged into Kingdom C 1479 (Treaty of X)". Each line links to its event. Inferred lines carry "probably" and a **Keep** button.
- Inspector of the event: a "What changed" card: "Kingdom A and Duchy B merged into Kingdom C" or "Duchy D broke away from Kingdom A", from the same rules. Today it only lists lands.
- Hovering a group's name on the map, Library or any list shows its name at the clock's date (time spec §3) and a faint "→ became Kingdom C" after a merge date.
- A **sentence** per change is the one shared string used by Legends (time spec §4), hover, the Story card and Copy as Markdown.
- Fully written alternatives always win: a note that says `end:` or `successors:` itself is shown as written.

---

## 5. Places: moving and ending

### 5.1 Ending and founding
A place with `start`/`end` shows in the Library and the map by the clock: before it starts, ghosted ("not founded yet"); after `end`, a ruin glyph with its last name ("Pompeii, buried 79"). No new property; it reads `spanAt`. A place that is an **inferred** end (its last holder or dependants all gone) stays "maybe".

### 5.2 Where a place was (the one real gap)
A pin's `position` has no date, so these cannot be read from notes today: a capital moved, a city rebuilt elsewhere, a migrating people, a ship or a court. **Two inferences cover most of it without a new property:**
1. **Seat of a group at a date** = the place where the holder's own events took place (coronations, courts, councils) in the 5 years around the date, most frequent wins: "Seat probably Winchester (6 of 8 events)". It is a **probably** line; Keep writes the existing `seat:` key (read today at `index/realms.ts:359`), as dated rows in the same form as `holders:`.
2. **A place rebuilt or moved** = place *P* ends on *d* and place *Q* starts on *d* (within the 30 days), and they share a name word, or `located-in` parent, or *P*'s people are members of *Q*. Offered as a **successor tie suggestion** ("*Q* probably succeeds *P*") with Keep. (Same shape as 3.2 rule 5, for places.)

**Where no inference reaches, one new optional form** (the only new one in this design): dated rows on `position:` and `located-in:`, read exactly the way `holders:` is read (`index/periods.ts`, `readHolders`: map form `1066: [[London]]`, one line each, or rows of value, from, to), plus "after event X" as an alternative to a date (so the writer can say `after: [[Fall of Rome]]` and it follows that event's date). A place with no rows behaves exactly as today. **Why it must exist:** a moved position cannot be guessed from text. A pin is a drawing of a fact the notes can't state.

### 5.3 Land-shaped places
A **region** that changes shape stays a dated shape (map spec B1). A **settlement** that moves is dated position rows (5.2). An **occupied** place keeps its owner (`occupied:`) and is never "ended".

---

## 6. How each view shows it

All views follow the story clock (time spec §2.3). Only what changes is listed.

| View | Shows |
|---|---|
| **Map** | At the clock's date: lands in their holder's colour (map spec §5.1). A land that changed hands within 1 year before the clock pulses once (setting). Optional **ghost borders** (B5): last holder's outline faint behind. Merged or split groups: the new group's colour, with a one-time "x formed" toast while scrubbing past the day. Ruins and founding as in 5.1. A moved seat's marker moves. |
| **Timeline** | One lane per group; a bar ends with a **join or fork mark** where it merged or split, with a line to its successor's lane. A rename is a small tick, not a new lane. |
| **Lineage / org chart / societies** | The chart at the date; a group before its start is hidden, after its end ghosted with "→ became X". A "States over time" row shows the whole chain of one group from founding to now. |
| **Network** | Ties by date as now; a successor tie is a dashed arrow, "became". |
| **Library** (time spec §2.3) | At a date: only what exists, dimmed "maybe" with a small `~`; a group that merged shows "→ X" in its row. A switch "All time" keeps old behaviour. |
| **Inspector** | The Story card (section 4), "At the set date" line (I1) with "Merged into X, 3 years before". |
| **Legends** | Sentences from the one string builder; later events folded below the clock (time spec decision 1). |
| **Search, pickers** | Every name a group ever had, "then called…" (time spec §3.4). |
| **Timelapse (B6)** | Plays a span; "x formed", "y split from z" captions from the same change list. |

---

## 7. Risks and what is not checked

1. **Wrong inference reads as fact.** Mitigation: "probably", the *why* line, Keep, never changing `existsAt` until kept. Tests include a vault with *no* transfers (nothing inferred) and one with contradicting transfers (nothing inferred).
2. **Thresholds** (30 days, 80%) are guesses; they are settings, and the example vault's merges and splits are the test set. Not yet run against a real writer's vault.
3. **Rule 5.1 not yet shipped everywhere** (map brief 4 merged; the new rule 5.1 order is the base). Change inference reads lands by that rule, so it inherits its migration check.
4. **Large vaults**: the change list is computed per group from `transfers:` grouped once per index pass (one pass over events, not per group); to measure with `dev/gen-vault.mjs` (500 lands).
5. **Dated position rows** (5.2) touch the parser and the map's pins layer (the slowest layer, ~50 ms a draw at 500 lands, map spec appendix). To measure before building.
6. **A merge written as a rename** (and the reverse) cannot be told apart by notes alone; the 80% rule is a guess. The conversion action (3.5) is the fix.
7. **Not checked in code:** that `transfers:` rows are always on the same event for one merge (writers may spread them). Rule 1 allows several events within 30 days as one move; to confirm on the example vault.
8. **Sync and clock:** the clock stays per device (time spec 2.2); Keep writes notes, so Sync carries the result, not the browsing.

---

## 8. Briefs (S+A = Sonnet with Opus advisor; O = Opus). Waves; no two touch the same file at once.

**Wave 1 (parallel, no UI)**
- **P1 (O).** `src/index/changes.ts`: `changesOf` and rules 3.2, pure, node tests on the example vault plus built-for-test fixtures (merge, split, break-away, personal union, rename-not-merge, contradicting rows). No change to existing results; a test compares `existsAt` before and after.
- **P2 (S+A).** Settings for the two thresholds; extend `relkinds.ts` `on:` and the Succession split by endpoint type (3.4).

**Wave 2 (after P1)**
- **P3 (S+A).** Inspector Story card and event "What changed" card, Keep buttons, preview of edits. Files: `EntityPanel.ts`, `InspectorView.ts`.
- **P4 (S+A).** Library at the clock (D1 with the merge rows), Legends sentences, hover.
- **P5 (O).** "Make this a new state / Continue under a new name" action (3.5): the multi-note edit with preview and undo.

**Wave 3**
- **P6 (S+A).** Map: ghost borders, change pulse, ruins and founding, moved seat. Files under `src/render/map/`.
- **P7 (S+A).** Timeline join/fork marks and "States over time" row.
- **P8 (O).** Dated position rows (5.2), parser, pins, tests. **Only after a measurement** of the pins layer (risk 5).

**Wave 4 (check, S+A):** timelapse captions; the word sweep for the new strings; `docs`/README "how UV reads your notes" section.

Every brief: advisor before changing code and before saying done, one test run per piece, commit titled `UV 5.2.0` (or `UV 6.0.0`, decision 1), nothing pushed.

---

## 9. Decisions for Oli_G (ANSWERED 2026-12-04: all eight as recommended, and everything goes into 5.2; P1 built, see below)

1. **Which release?** *Rec:* P1 to P5 and P7 (change list, Story card, Library, actions, timeline) in **5.2**; P6 and P8 (map ghost borders, moving places, dated positions) become **6.0** if the map painter work is still running at 5.2 freeze, since they touch the pins layer and the parser. If 5.2 has room, ship all in 5.2.
2. **Inferred ends stay "maybe" until kept?** *Rec:* yes (principle 3). The alternative (treat as ended at once) changes `existsAt` on old vaults and needs the migration check.
3. **Thresholds**: 30 days to match a new group to a merge or split, 80% of lands to call it a rename. *Rec:* these, as settings.
4. **Personal union** (same holder, nothing moved) counts as its own line "united under *Person*", not a merge. *Rec:* yes.
5. **Seat of a group** inferred from the holder's events (5.2 inference 1). *Rec:* yes, shown as "probably" with Keep.
6. **One new property**: dated `position:`/`located-in:` rows and "after event X". *Rec:* yes, but last (P8), after the pins layer is measured. Without it, places that move are covered only by the two inferences.
7. **Successor key shared** between titles and states (3.4), split in the display. *Rec:* yes; the alternative is a new `became:` key, which adds a word the writer must learn.
8. **Map pulse and toasts while scrubbing** on by default? *Rec:* pulse on, toasts only in timelapse.

Open questions marked: thresholds (3), the 5 years for "seat" (5.2), how many events a merge may be spread over (risk 7), 6.0 split (1).

## 10. Build status
- **P1 done** (`src/index/changes.ts`, 13 tests in `dev/tests.ts`, 911 pass, typecheck clean): `changesOf`, `successorTies`, `changeSentence`. Pure; inputs are plain group and event records, so an adapter from the index is part of P3. Rules 1 to 7 and 4b are in; "continues as" and "split into" are extra kinds. Events spread over several days are read by looking `window` days after the first.
- Decision 1 became: all of P1 to P8 in 5.2.
- **P1 fix + P3 first part done:** lands that never move count (a caller-supplied `initial` map from the realm tree before any transfer, rule 5.1); `src/index/polities.ts` computes the changes once per index pass and adds heirs as deduced `successors` ties (role "Became", "probably" = maybe), so the existing Keep button works; the inspector shows a **Story** card on groups and a **What changed** card on events. Winners are already folded into `sides[].outcome` from `victor:`/`defeated:` (`periods.ts:185`). Not yet: P2 settings for the thresholds, P4 Library/Legends/hover, P5 rename action, P6 map, P7 timeline, P8 dated positions. **Not checked in a running Obsidian** (the example vault has no `transfers:` rows to show it).
- **Time foundations T1 (pure part) done:** `src/dates/at.ts` has `spanAt` (yes/no/maybe), `aliveAt` (80 / 110 rule, `max-age:`, open ends) and `ageAt`; 8 tests, 921 pass. Nothing calls them yet: replacing the six "alive at" copies and `existsAt` for people is the next step, with the old-vs-new test the time spec asks for.
