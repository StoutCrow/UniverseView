# Showcase plan (agreed 2026-11-18, to build next)

The framework every UniverseView video follows, and the work left to reach it. `README.md` in this folder describes the tools as they are today.

## Branding and the set of videos

- **The current full showcase is branded 5.0.** Everything implemented until the video is published goes into it, and the release it accompanies is 5.0.0.
- **Videos to make for 5.0**:
  1. **The 5.0 showcase**: the whole plugin, every feature (the full tour, `tours/full.js`).
  2. **Tutorials**: one per task, showing how to do it step by step (for example: set up a world, add a family, draw a map's territories, build a calendar, make a board, customise the look). Each a tour file of its own (`tours/tutorial-<topic>.js`).
- **Later "what's new" videos**:
  - a **major release** (x.0.0) gets a **2-minute** showcase;
  - a **minor release** (x.y.0) gets a **1-minute** showcase;
  - patch releases (x.y.z) get none of their own; their changes roll into the next one.

## What every video looks like

- **Real-time and animated**: the plugin recorded live with real input (`record.mjs`), not a slideshow of stills. Stills only where nothing moves.
- **The Tudor example vault** for every example; never anyone's own world.
- **Detailed explanations**: one point at a time, the camera on it, the caption beside it, held for as long as it takes to say (about 180 words a minute).
- **Modern graphics**: the paper, ink and violet look of the current videos, with animated titles, callouts and transitions.
- **Sound effects**: soft cues on clicks, typing, card and caption entrances, and chapter changes (UniverseView already synthesises its own sounds, `ui/sounds.ts`; the videos can use the same set). Kept under the narration.
- **Credits**: the intro says it is recorded live from the real plugin; the end card says UniverseView is coded by Claude and names the model that made the video.

## Modular: one piece per section

Each section (chapter) of a tour is recorded and saved as its own video, in real time, so a mistake or an update means re-recording that section only:

- `render.mjs video <tour> --part <n>` records one section into `out/<tour>/parts/<nn>-<name>.mp4`.
- Every section starts and ends on the paper background, so the sections join without a visible seam, in the editor or with `render.mjs join <tour>`.
- Each section keeps its own voice-over script and subtitles, timed from the start of that section, so a re-done section is narrated again alone.
- `render.mjs check <tour>` before recording: a contact sheet of every section, and the flicker test on every live clip (frames that change and change back).
- Keep each take (`out/<tour>/<date>/`), so a re-do never overwrites the one being narrated.

## Order of work

1. Real-time sections (`--part`) and the join; per-section scripts and subtitles.
2. Fix the playback freeze: load a clip's frames before its section starts recording, so nothing waits on the disk during a take.
3. Sound effects track, mixed into the recording.
4. Brand the full tour 5.0; re-record the timeline zoom clip's section (the flicker fix is in).
5. Tutorials: pick the topics, write their tours, record.
6. Templates for the 2-minute (x.0.0) and 1-minute (x.y.0) what's-new videos.
