# Species, inheritance and merged societies (2026-12-11)

Status: creators side built on `uv-creators`; map side belongs to the time session (`audit-fixes`).

## Species above culture
- A species is a society of kind `race` (`type: culture`). Written on people and cultures as `race:`; shown "Species". A culture sits within it: Human (Gondorian).
- Creators and the inspector have separate Species and Culture rows. Picking a culture fills in the species its own note names, unless one is already chosen.
- A species note takes `lifespan:` and `adult-age:` (years); `agesOf` reads them.

## `inherits:` on a successor
- A list on a society with two or more `parent-cultures:`. Applied to every parent. Absent = old behaviour.
- Options (one array, `INHERIT_OPTIONS` in `src/import/quickadd.ts`): `lands` (each parent's territory passes on from the founding date), `vassals` (whoever answered to the parents now answers to it). Add an option only when code reads it.
- Read into `Entity.inherits` (EntityIndex). Written only when there are 2+ parents, by the Quick creator, the full window and the inspector's "Descends from".

## Merge societies
- Command `merge-societies` (`src/ui/MergeSocieties.ts`): pick 2+ societies, a name, a founding date, the inherit options. Writes the successor and, if chosen, `dissolved:` on each predecessor that has no end (one undo step). This is the creators half of the "defunct predecessor" fix; the map half is skipping ended parents in `realms.ts`.

## File split
- Creators session: quickadd.ts, QuickCreator.ts, CreateEntityModal.ts, MergeSocieties.ts, writing.ts group rows and "Descends from", `Entity.inherits`.
- Time session: realms.ts, periods.ts, map renderer, dated names/flags/ranks/rulers (`holders:` exists). Inspector rows for those are added by the creators session once property names are committed.