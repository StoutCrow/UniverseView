# Showcase: pictures and videos of UniverseView

Everything here drives the real plugin in the browser test harness (`dev/harness.html`), so every picture and video frame is UniverseView itself, never a mock-up. Nothing needs installing: the scripts use Node and the Edge (or Chrome) already on the PC, headless, through the DevTools protocol (`cdp.mjs`).

There are two tours, and both are kept up to date:

- **The full tour** (`tours/full.js`): everything the plugin does, as it stands. Page: `docs/SHOWCASE.md`.
- **One tour per release** (`tours/<version>.js`): only what that version added. Page: `docs/whats-new/<version>.md`.

## Making the showcase for a new release

1. **Start the harness**: preview `harness` in `.claude/launch.json` (port 5178, the current code). For a release's own clips, build a harness from that release's tag in a scratch git worktree, and point `UV_HARNESS` at it.
2. **Stills**: add shots to `shots.mjs` (a name and the script that sets the view up), then `node dev/showcase/shoot.mjs <name-filter>`. Pictures land in `raw/` (git-ignored) at 2880 x 1800.
3. **Live clips**: add clips to `clips.mjs` (a setup script and a `run` that clicks, types, drags and scrolls with real input), then `node dev/showcase/record.mjs <name-filter>`. Frames land in `raw/clips/<name>/`. A drawn pointer follows the mouse. Name a release's clips `v<version>-…` (for example `v461-name-forms`).
4. **Words**: in `scenes.js`, add a scene per still (`title`, `line`, numbered `points` at CSS pixels of the 1440 x 900 shot) and a clip scene per clip (`notes` timed in seconds). Check pin positions by eye: a pin sits beside what it points at, never on its text.
5. **Tours**: copy `tours/4.6.1.js` to `tours/<version>.js` and list the new scenes; add the new features to `tours/full.js` where they belong.
6. **Render**:
   - `node dev/showcase/render.mjs pictures <tour>`: annotated pictures in `docs/media/<tour>/`.
   - `node dev/showcase/render.mjs video <tour>`: one video per section (the intro, each chapter, the end card) in `dev/showcase/out/<tour>/NN-<section>.mp4`, recorded in real time, each with its own subtitles beside it; plus `docs/media/<tour>/subtitles.srt` for the whole tour and the voice-over script `voiceover-<tour>.md`, timed per section. Recording pauses while a clip frame loads, so a take never freezes or jumps.
   - `node dev/showcase/render.mjs video <tour> --part <n or name>`: re-records one section only (for example `--part 2` or `--part time`), after fixing its scene or re-recording its clip. A number picks the section by position; a word matches its name.
   - **Takes**: every recording goes in `out/<tour>/<date>/` (or `--take <name>`), so a re-do never overwrites the cut being narrated. The newest take of each section is the one `check` and `join` use.
   - **Sound effects** are made in the page (`video.html`, `cues()` and `renderSound`) and levelled so each section's loudest cue peaks at about -9 dB, and mixed in after each section is recorded: the track is also saved as `NN-<section>.sfx.wav` beside it, so the narrator can lower or mute it. `node dev/showcase/render.mjs sound <tour> [--part n]` re-mixes without re-recording (the source video is untouched; the result goes in this take's folder); `video ... --no-sound` skips it. Clips logged since 2026-11-20 also carry their clicks and key presses (`events` in `frames.json`), which get a sound each.
   - `node dev/showcase/render.mjs check <tour>`: the flicker test on every live clip, each recorded section's length against the timeline's (a gap means held or dropped frames), and the tour against its `budget`.
   - `node dev/showcase/render.mjs join <tour>`: joins the newest recording of every section into `out/<tour>/<take>/universeview-<tour>.mp4` (re-encoded, so the joins are clean).
   - Joining and sound need ffmpeg: put it on the PATH or set `FFMPEG` to its full path.
   - `node dev/showcase/render.mjs stills <tour> 5 30 60`: single frames of the video, to check it; `STILLS` sets where they go.
   - `node dev/showcase/render.mjs contact a,b,clips/x/0100.jpg <out.png>`: a contact sheet of raw shots or clip frames.
7. **Page**: copy `docs/whats-new/4.6.1.md` for the new version, and update `docs/SHOWCASE.md`.
8. **Prompter**: open `dev/showcase/prompter.html` in a browser (`?tour=full`, the default). Pick a section, press Space, and read each line as it comes up: the line to say now, large, with a bar for its time left, and the next one below. The lines come from `out/<tour>/script.js`, which `render.mjs script` and `render.mjs video` write.
9. **Voice-over and upload**: record the narration over the master in a video editor, following the voice-over script, and export it under GitHub's upload limit (10 MB on a free plan). Drag the file into a GitHub issue or the README editor to get its link, and put that link where the pages say `VIDEO_URL`.

## Which videos exist

- **The 5.0 showcase** (`tours/full.js`): everything the plugin does.
- **Tutorials** (`tours/tutorial-<topic>.js`): one task each, step by step.
- **What's new**, from the templates: `tours/_whatsnew-major.js` (x.0.0, 2 minutes) and `tours/_whatsnew-minor.js` (x.y.0, 1 minute). Copy one to `tours/<version>.js`. Patch releases get no video; their changes roll into the next one.

## Pacing rules

- One point at a time; the camera moves to it and its caption sits beside it, so the eye never has to cross the screen.
- A caption stays as long as it takes to say aloud (about 180 words a minute), and at least 3 seconds.
- A still shows two or three points in the video (`videoPoints` in the tour); the pictures show them all.
- Live clips play at their real speed, marked LIVE; their notes sit in the bottom-right corner.

## Credits shown in every video

The intro says it is recorded live from the real plugin; the end card says UniverseView is coded by Claude, which model made the video, and that every frame is the plugin running in its test harness. Keep the model names true to whoever did the work.

## Files

| File | What it does |
|---|---|
| `cdp.mjs` | Starts headless Edge and talks to it |
| `shots.mjs`, `shoot.mjs` | Still screenshots of the harness |
| `clips.mjs`, `record.mjs` | Live clips with real mouse and keyboard input |
| `scenes.js` | Titles, captions and numbered points for every still and clip |
| `tour.js`, `tours/*.js` | Which scenes each tour shows, in order |
| `annotate.html` | Draws one annotated picture |
| `video.html` | Draws a tour as a video on a canvas (open it in a browser to watch) |
| `render.mjs` | Renders pictures, videos, subtitles, the voice-over script and checks |
| `unfragment.mjs` | Turns the browser's fragmented MP4 into a normal one that seeks |
| `contact.html`, `snap.mjs` | Checking tools |
