# UX phase 1 (reorganise) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every dashboard tab is one kind of thing with a Tools sub-tab and a Tools menu in each view, every view's toolbar uses one slot layout, and the old Tools tab is gone, with nothing unreachable.

**Architecture:** One pure data module lists each type's tools by action id (`src/ui/tools.ts`); the hub draws a Tools page per type and every view's toolbar draws a Tools menu from the same list. A slot helper in `views/base.ts` lays out every toolbar in fixed order; each view fills slots instead of building groups by hand.

**Tech Stack:** TypeScript, Obsidian API, esbuild; node tests in `dev/tests.ts` (`eq(actual, expected, name)`), browser harness (`.claude/launch.json` → `harness`).

**Spec:** `docs/superpowers/specs/2026-12-01-ux-overhaul-design.md` (phase 1 sections, Pitfalls, Old design quirks).

## Two parts, run side by side (Oli_G, 2026-12-01)

- **Part A, tabs and tools** (own worktree and branch): Tasks 1, 2, 3, 10, 11. Also exports `sectionOf(viewType: string): string | undefined` from `src/views/HubView.ts` (moved here from Task 4).
- **Part B, toolbars** (own worktree and branch): Tasks 4–9. Part B does **not** import `src/ui/tools.ts` or `sectionOf`: the Tools button reads its list through a hook in `src/ui/slots.ts`: `export interface ToolItem { id: string; name: string; icon: string; group: string }`, `export function setToolsProvider(fn: (viewType: string) => ToolItem[]): void`, `export function toolsForView(viewType: string): ToolItem[]` (returns `[]` until a provider is set; the button is hidden when the list is empty). Group labels come with the provider's items; Part B shows a group heading by capitalising `group`.
- **Join (Claude, after both)**: merge both branches into `main`; in `main.ts` `onload`, `setToolsProvider((vt) => toolsFor(sectionOf(vt) ?? "", (m) => this.moduleOn(m), vt))`; Task 0 (baseline, done by Claude meanwhile) and Task 12; one install.
- Neither part runs `dev/install.ps1`, starts the browser harness, edits the notes vault or pushes. Both check with node tests, typecheck and lint only.
- Files each part owns: A: `src/ui/tools.ts`, `src/ui/toolspage.ts`, `src/ui/TidyTagsChooser.ts`, `src/views/HubView.ts`, `src/main.ts`, the menu code in `src/render/*.ts` and `src/views/TimelineView.ts` (Task 11 menus only), map panel CSS in `styles-map.css`/`styles-hub.css`, the invented-name files, `dev/tests.ts` (tools tests, names). B: `src/ui/slots.ts`, `src/views/base.ts`, every `src/views/*View.ts` toolbar builder (`rebuildToolbar` fill functions only), toolbar CSS, `dev/tests.ts` (slot tests only, appended at the end). `MapView.ts`: A only adds public `openPalette()`/`startBorderCheck()` methods at the end of the class; B only changes `fillToolbar`. Expect small merge conflicts in `dev/tests.ts` and `CHANGELOG.md`: keep both sides.

## Global Constraints

- Saved ids never change: view types (`chronicle-*`), module ids, action/command ids (`quick-add`, `normalise-tags`…), embed names.
- `settings.hubOrder` / `settings.hubHidden` may still hold `tools`: ignore it, no error, no gap.
- New actions only through `addCommand` in `registerCommands` (main.ts); not added to `PALETTE_COMMANDS`.
- No bare `document`: use the element's `.doc` / `onEachDocument` (`src/ui/windows.ts`).
- CSS: no `!important`; a must-win rule gets `:not(#uv-strong)`.
- Copy in sentence case; call it UniverseView or UV; examples use the Tudors or the United States, never invented names.
- After each task: `node dev/build-tests.mjs; node dev/out/tests.js` (expect `N passed, 0 failed`), `node node_modules/typescript/bin/tsc --noEmit -p .` (no output), `node node_modules/eslint/bin/eslint.js src` (0 errors). Before each commit: `git add -A; node ../check-names.js` and read the list (28 known words today; anything new must be checked). Commit as `Oli_G <87881301+StoutCrow@users.noreply.github.com>` with `git commit -F <file>`, ending `Co-Authored-By: Claude <model that did the work> <noreply@anthropic.com>`. **Never push.**
- Install once at the end (Task 12): `powershell -ExecutionPolicy Bypass -File dev/install.ps1`.

## Review Focus

1. **Typing in a box while a view is open**: `n`, `t`, `o`, `f`, `/` must type letters, never trigger a key action (inputs, textareas, contenteditable, CodeMirror, any open modal). Test in Task 4 (`slotKey`).
2. **A view embedded in a note or on Home's board** (`toolbarExtras = false`): no Tools/history/more slots, nothing crashes when a slot stays empty. Test in Task 4 (harness check of an embed).
3. **Every module off for a type** (e.g. Arms, Flags, Languages off): its Tools page lists only tools whose module is on, and a tab with no views and no tools disappears. Test in Task 1 (`toolsFor` with `isOn` false).
4. **A phone-width pane (375 px)**: the toolbar must not overflow; the Tools button folds into ⋯ as a "Tools" submenu. Check in Task 4 at 375 px.
5. **Old saved settings** with `hubOrder: ["home","tools","people"]` and `hubHidden: ["tools"]`: the hub opens, order of the rest kept. Test in Task 2.

---

### Task 0: Step baseline (before any change)

**Files:** Modify: the notes vault's `UniverseView Hotfixes` note (item 7; its path is in the project's CLAUDE.md, outside this repository).

- [ ] **Step 1:** In the harness (example vault; and real Obsidian if a CDP test vault is available), count clicks and separate typing stops for: (1) new person with two parents, (2) new event in a war at a place, (3) paint a new land on the 1579 map, (4) new house with arms, (5) rename a realm from the map, (6) add a card to Home.
- [ ] **Step 2:** Write a table `task | clicks | typing stops | where it starts` under item 7, dated, "before phase 1".

### Task 1: The tools list per type

**Files:**
- Create: `src/ui/tools.ts` (pure: no `obsidian` import)
- Test: `dev/tests.ts`

**Interfaces:**
- Produces:
  - `export type ToolGroup = "make" | "ask" | "check" | "tidy" | "share"`
  - `export interface ToolEntry { id: string; name: string; icon: string; group: ToolGroup; module?: string; views?: string[] }` (`views`: view types where it is listed first in the Tools menu)
  - `export const TYPE_TOOLS: Record<"home" | "people" | "groups" | "places" | "time" | "library", ToolEntry[]>`
  - `export const OLD_TOOL_IDS: string[]` (every id in today's five Tools lists in `HubView.ts:150-202`)
  - `export const SETTINGS_FOR: Record<keyof typeof TYPE_TOOLS, string>` (settings tab id: home→"appearance", people→"notes", groups→"maps", places→"maps", time→"time", library→"notes")
  - `export function toolsFor(section: string, isOn: (module: string) => boolean, viewType?: string): ToolEntry[]` (drops entries whose `module` is off; entries listing `viewType` first, then the rest in list order)
  - `export const GROUP_LABELS: Record<ToolGroup, string>` = `{ make: "Make", ask: "Ask", check: "Check", tidy: "Tidy", share: "Share" }`

- [ ] **Step 1: Write the failing tests**

```ts
import { OLD_TOOL_IDS, TYPE_TOOLS, toolsFor } from "../src/ui/tools";
const placed = Object.values(TYPE_TOOLS).flat().map((t) => t.id);
eq(OLD_TOOL_IDS.filter((id) => !["normalise-tags", "tag-scheme", "standardise-land-tags", "tidy-kinds-tags"].includes(id)).every((id) => placed.filter((p) => p === id).length === 1), true, "tools: every old tool sits in exactly one type");
eq(["tidy-tags", "land-palette", "check-borders", "new-person", "new-culture", "new-place", "new-event"].every((id) => placed.includes(id)), true, "tools: the new and per-type entries are listed");
eq(toolsFor("groups", () => false).some((t) => t.module), false, "tools: a module that is off hides its tools");
eq(toolsFor("people", () => true, "chronicle-family")[0].id, "add-relatives", "tools: the view's own tools come first");
```

- [ ] **Step 2:** Run tests; expect FAIL (module missing).
- [ ] **Step 3:** Implement `src/ui/tools.ts` with the homes from the spec's table (Home: new-note, quick-add, world-settings, completeness · People: new-person, add-relatives [views: chronicle-family], suggest-relationships, name-ideas, how-related, who-knows, find-duplicates · Societies: new-culture, heraldry page entry `open-heraldry` [module: ARMS or FLAGS → use `module: "heraldry"` and treat it as on when either is], succession · Places: new-place, new-map, land-palette [views: chronicle-map], check-borders [views: chronicle-map] · Time: new-event, story-ideas, why-happened, convert-date, check-continuity · Library: check-data, loose-ends, report-skipped-notes, contradictions, smart-reader, tidy-tags, detect-types, tidy-into-folder-notes, undo-history, rebuild-index, website, world-book, export-gedcom, import-gedcom). Check `main.ts` for the real ids of add-relatives, new-person etc.; where an id differs, use the real one and fix the test.
- [ ] **Step 4:** Run tests; expect PASS.
- [ ] **Step 5:** Commit "Tools listed per type (ui/tools.ts)".

### Task 2: Type tabs get a Tools page; the Tools tab goes

**Files:**
- Create: `src/ui/toolspage.ts`
- Modify: `src/views/HubView.ts:35-39,70-79,102-212` (remove `Action`, `actions`, the `tools` section; add a `tools` module to each type section)
- Test: `dev/tests.ts:251` and a new hub-order test

**Interfaces:**
- Consumes: `toolsFor`, `GROUP_LABELS`, `SETTINGS_FOR` (Task 1); `panelSection`, `panelTile` (`src/ui/toolpanel.ts`).
- Produces: `export function drawToolsPage(host: HTMLElement, plugin: UniverseViewPlugin, section: string, run: (id: string) => void): void`; module ids `"<section>-tools"` (e.g. `people-tools`), name "Tools", icon "wrench", `fixed: true`, last in each section's `modules`; `export function orderSections(order: string[] | undefined, ids: string[]): string[]` (pure, in `src/ui/tools.ts`): known ids in saved order, unknown saved ids dropped, missing ids appended.

- [ ] **Step 1: Write the failing tests**

```ts
import { orderSections } from "../src/ui/tools";
eq(orderSections(["home", "tools", "people"], ["home", "people", "groups"]), ["home", "people", "groups"], "hub: an old saved Tools tab is ignored");
eq(hubText("chronicle-map", "x"), "Map", "dashboard names: by id"); // replaces the tools-ask check at line 251
```

- [ ] **Step 2:** Run; expect FAIL.
- [ ] **Step 3:** Implement `orderSections`; use it in `HubView.ordered()` (around line 519). Implement `drawToolsPage`: one `panelSection` per group present (label from `GROUP_LABELS`, "rows" layout), one `panelTile` per entry (`run: () => run(t.id)`), then a last row tile "Settings for <tab name>" (icon `settings`) calling `plugin.openSettings(SETTINGS_FOR[section])`. Wrap in `toolPanel(host, {})` (flat, not floating). A Tools module is shown only when `toolsFor(section, plugin.moduleOn)` is not empty, so a type with every view off and no tools left has no tab (Review Focus 3).
- [ ] **Step 4:** Run; expect PASS. In the harness: each type tab ends with Tools; the Tools big tab is gone; with `hubHidden: ["tools"]` set by hand in the harness settings the hub opens.
- [ ] **Step 5:** Commit "Every tab is a type with its Tools; the Tools tab goes".

### Task 3: New entries: land palette, check borders, one tag chooser

**Files:**
- Modify: `src/main.ts` (`registerCommands`), `src/views/MapView.ts` (public `openPalette()`, `startBorderCheck()` if not already public)
- Create: `src/ui/TidyTagsChooser.ts`

**Interfaces:**
- Produces: actions `land-palette` ("Land palette": activate `chronicle-map` on the last map, then open the palette), `check-borders` ("Check borders": same, then start the border check), `tidy-tags` ("Tidy tags and kinds": opens `TidyTagsChooser`), `open-heraldry` ("Coats of arms and flags": `activateView` to the Heraldry page). `class TidyTagsChooser extends Modal` with four `panelTile`s (rows layout), each running the existing action id (`normalise-tags`, `tag-scheme`, `standardise-land-tags`, `tidy-kinds-tags`) with a one-line hint, modal classes `universeview-scope uv-tp`.

- [ ] **Step 1:** Add the four actions; harness: run each from the Actions picker, see the map palette, the border check, the chooser, the Heraldry page.
- [ ] **Step 2:** Typecheck, tests, lint; commit "Land palette, Check borders and one Tidy tags entry as actions".

### Task 4: One toolbar layout (slot helper, Tools button, keys)

**Files:**
- Modify: `src/views/base.ts:97-121` (`rebuildToolbar`), `src/styles-*.css` (toolbar slots; pick the file holding `.universeview-toolbar`)
- Create: `src/ui/slots.ts` (pure)
- Test: `dev/tests.ts`

**Interfaces:**
- Produces:
  - `export type Slot = "mode" | "subject" | "time" | "tools" | "options" | "history" | "zoom" | "create" | "more"`; `export const SLOT_ORDER: Slot[]` in that order (spacer between `time` and `tools`).
  - `export function slotKey(key: string, mods: { ctrl: boolean; shift: boolean; alt: boolean; meta: boolean }, typing: boolean, modalOpen: boolean): "create" | "search" | "tools" | "options" | "fit" | undefined` (`n`→create, `/`→search, `t`→tools, `o`→options, `f`→fit; undefined when typing, a modal is open, or any modifier is held).
  - In `UniverseViewBase`: `protected rebuildToolbar(fill: (s: Record<Slot, HTMLElement>) => void)`: creates one group per slot in `SLOT_ORDER` (class `uv-slot-<name>`), calls `fill`, hides empty groups (`is-empty`), and when `toolbarExtras` adds the Tools button (`uv-tools-btn`, opens a `Menu` from `toolsFor(sectionOf(viewType), plugin.moduleOn, viewType)` grouped by `GROUP_LABELS`), the Undo history button (history slot) and ⋯ (more slot, which also gains a "Tools" submenu shown only under 600 px pane width, when `.uv-tools-btn` is hidden by CSS).
  - `sectionOf(viewType: string): string | undefined` exported from `HubView.ts` (section whose modules include the type directly or via `modeOf`).
  - Keys: one `keydown` listener per view on `this.contentEl` (registerDomEvent) using `slotKey`; `create` clicks the `uv-slot-create` button, `search` focuses the first input in `uv-slot-subject`, `tools`/`options`/`fit` click the slot's first button.
- During migration, views not yet moved keep working: `rebuildToolbar` also accepts the old `() => void` fill (detect `fill.length === 0`) and then behaves as today. Remove that branch in Task 9.

- [ ] **Step 1: Write the failing tests**

```ts
import { SLOT_ORDER, slotKey } from "../src/ui/slots";
const none = { ctrl: false, shift: false, alt: false, meta: false };
eq(SLOT_ORDER, ["mode", "subject", "time", "tools", "options", "history", "zoom", "create", "more"], "slots: one order everywhere");
eq([slotKey("n", none, false, false), slotKey("/", none, false, false), slotKey("f", none, false, false)], ["create", "search", "fit"], "slots: keys");
eq([slotKey("n", none, true, false), slotKey("n", none, false, true), slotKey("n", { ...none, ctrl: true }, false, false)], [undefined, undefined, undefined], "slots: no key action while typing, in a modal or with a modifier");
```

- [ ] **Step 2:** Run; FAIL. **Step 3:** Implement `slots.ts`, the new `rebuildToolbar`, CSS (`.uv-slot-*.is-empty { display: none }`, spacer before `uv-slot-tools`; under `@container`/width 600 px hide `.uv-tools-btn`). Add the keys to the Shortcuts window list.
- [ ] **Step 4:** Run; PASS. Harness: an old-style view still renders; an embed on the Tudors overview note renders without Tools/⋯.
- [ ] **Step 5:** Commit "One toolbar layout: slots, a Tools menu and keys".

### Tasks 5–8: Move views onto the slots (one commit per task)

Each view's `rebuildToolbar(() => …)` becomes `rebuildToolbar((s) => …)`, putting each existing control in its slot: `modeSwitch` → `s.mode`; folder/subject/search/"Seen by" chips → `s.subject`; time slider/go-to-date → `s.time`; `optionsButton` → `s.options`; zoom out/in/fit → `s.zoom`; the New/+ button → `s.create`. No control is added or removed; classes stay (the trailer clicks by class and label). Check each in the harness: same controls, slot order as `SLOT_ORDER`, at 1200 and 375 px.

- **Task 5:** `TimelineView`, `LineageView`, `HousesView`. Commit "Time views on the toolbar slots".
- **Task 6:** `FamilyTreeView`, `NetworkView`. Commit "People views on the toolbar slots".
- **Task 7:** `RealmsView`, `OrgChartView`, `CalendarView`, `TodayView`. Commit "Societies and calendar views on the toolbar slots".
- **Task 8:** `ExplorerView`, `TableView`, `OverviewView`, `DashboardView` (and `FilesPanelView` via Explorer). Commit "Library and Home views on the toolbar slots".

### Task 9: The map toolbar (brief 7) on the slots

**Files:** Modify `src/views/MapView.ts` (`fillToolbar`), `src/views/base.ts` (remove the old-fill branch).

- [ ] **Step 1:** Map controls into slots: map picker + find → `subject`; time slider with play and speed inside one control → `time`; Options → `options`; undo/redo → `history` (beside Undo history); zoom/fit → `zoom`; one **Create** button → `create` (opens the Create panel); draw, route, move, refresh → into the Create panel or ⋯ (the builder picks per control and says where). Target: no more than 9 controls visible at 1200 px.
- [ ] **Step 2:** Harness: every old map action still reachable (list them before and after in the commit body); 375 px fits.
- [ ] **Step 3:** Commit "Map toolbar on the slots: grouped, one Create button".

### Task 10: Map panels in fixed corners

**Files:** Modify `src/styles-map.css`, `src/styles-hub.css` (positions of `.uv-map-picked`, the ranking panel, `.uv-painter`).

- [ ] **Step 1:** Ranking panel top left; picked-realm card top left under it when both show (or top right when the palette is closed); palette top right; tool dock bottom. Harness: pick a realm with ranking and palette open, no overlap at 1200 and 768 px.
- [ ] **Step 2:** Commit "Map panels keep to their own corners".

### Task 11: Right-click menus in one order; invented names out

**Files:** Modify the custom entity menus found by `new Menu()` in `src/render/map.ts`, `timeline.ts`, `family.ts`, `network.ts`, `calendar.ts`, `src/views/TimelineView.ts`, `MapView.ts`: any right-click on a note goes through `showEntityMenu` (`src/render/common.ts:445`) with view actions in `opts.top`/`opts.extra`/`opts.danger`. Menus that are not about a note (empty map, toolbar) stay. Rename invented names to Tudors/United States in `src/import/quickadd.ts:7-9,164`, `src/detect/reader.ts:130`, `src/index/tidy.ts:62,251`, `src/main.ts:230`, `src/ui/writing.ts:605`, and the 23 in `dev/tests.ts` (keep each test's meaning: same shapes of names, dates and eras).

- [ ] **Step 1:** Menus; harness: right-click a person on tree, timeline, map, connections: same order each time.
- [ ] **Step 2:** Names; `rg -n "Aldric|Thornwood|Mira Thorne|Tamsin|Order of the Ash" src dev` returns nothing; tests pass.
- [ ] **Step 3:** Two commits: "Right-click menus in one order everywhere", "Example names: the Tudors, not invented ones".

### Task 12: Measure again, document, install

**Files:** `CHANGELOG.md` (5.1.0 section, new "### Find everything by type" part), notes vault (`UniverseView Hotfixes` item 7 "after phase 1" counts; `UniverseView Roadmap` 5.1 plan tick; refresh `UniverseView Changelog` copy), `dev/showcase/trailer-5.1.html` if any selector broke.

- [ ] **Step 1:** Recount Task 0's six tasks; add the "after" column.
- [ ] **Step 2:** `rg -n "uv-|universeview-" dev/showcase/trailer-5.1.html` selectors all still exist in the built DOM (harness spot-check of each).
- [ ] **Step 3:** CHANGELOG, vault notes; `dev/install.ps1`; Obsidian running (`Get-Process Obsidian`); real-Obsidian check under 3–4 themes and 375 px if a CDP vault is available, else say so.
- [ ] **Step 4:** Commit "UX phase 1: changelog and notes"; fast-forward `feature-5.1`.
