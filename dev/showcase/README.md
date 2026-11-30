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
   - `node dev/showcase/render.mjs video <tour>`: one video per section (the intro, each chapter, the end card) in `dev/showcase/out/<tour>/NN-<section>.mp4`, each with its own subtitles beside it; plus `docs/media/<tour>/subtitles.srt` for the whole tour and the voice-over script `voiceover-<tour>.md`, timed per section. Every frame is drawn from its time alone (`jpeg(t)` in `video.html`, once the clip frames it shows have loaded) and piped to ffmpeg, so a busy PC can slow the render but never make the video stall or jump. It runs at about real time.
   - **Music**: the plugin's own synth chords (`schedulePad`), with the same chords played on recorded strings and piano over them (`sampledPad` in `video.html`; CC0 samples that `node dev/showcase/samples.mjs` fetches into `samples/`, git-ignored). The synth sits 6 dB under the instruments, and the whole pad is as loud as the synth alone was. Without the samples the pad is the synth alone.
   - **Camera**: moves are slow (`MOVE`, 1.6 s) with a sine ease, and the zoom changes by the same ratio each moment, so nothing jerks or changes speed suddenly.
   - Every card stays up as long as it takes to read it aloud (`WPS` in `video.html`, about 140 words a minute), since the narrator reads each one. A live clip holds its first frame under its opening card until its first note is due, and its last frame until its last note has been read; time a clip's notes against the clip the video plays (the themed one).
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

- **Narration**: record each section's voice-over (see the prompter, step 8) and save it as `dev/showcase/out/<tour>/voice/<section>.wav` (or `.mp3`, `.m4a`, `.flac`), named like the section's video. `node dev/showcase/render.mjs voice <tour> [--part n]` mixes it in: the voice is levelled for speech and the effects and pad dip under it. Then `join <tour> --narrated` joins the narrated cuts (a section without narration keeps its plain cut).

## The trailer

`node dev/showcase/render.mjs trailer` makes a 45-second animated trailer, `out/trailer/universeview-5.0-trailer.mp4`. It is not recorded: `trailer.html` draws every frame from its time alone (`frame(t)`), render.mjs steps through all 1350 frames and pipes them to ffmpeg, together with the music the page makes (`renderAudio()`, 120 beats a minute, built from the plugin's own sound voices). Pictures come from the themed stills in `raw/`. `--stills 5 25 37` saves single frames to check. The scenes and their start times are in the `SCENES` list; every cut falls on a beat (half a second). On-screen text only, so it works with the sound off. The end card names the model that made it: keep that true.

- **Instruments**: the music plays recorded instruments, all CC0 (public domain, no credit needed), from the Versilian Community Sample Library and VSCO 2 Community Edition. Run `node dev/showcase/samples.mjs` once to fetch them (about 155 MB, into `samples/`, git-ignored); it lists exactly which files it takes. The effects stay the plugin's own sound voices.
- **Stems**: `render.mjs trailer --mix music` (or `sfx`) saves only that part as `out/trailer/trailer-stem-<mix>.wav`, unnormalised, to compare levels; no video.
- **Beside another render**: set `UV_HTTP_PORT` and `UV_CDP_PORT` (for example 5191 and 9334) to run with a server and headless browser of its own, so it never takes over another run's page.

## Vertical shorts

`node dev/showcase/shorts.mjs [name]` cuts 9:16 shorts (1080 × 1920, 15–22 s) for YouTube Shorts and TikTok from the recorded clips in `raw/clips/`, into `out/shorts/<name>.mp4`. Each has a title band, the clip cropped to what matters, captions in Segoe UI timed to the clip, and a three-second end card (logo, "Free plugin for Obsidian", "Coded by Claude, Anthropic's AI", the repository). The shorts, their crops and captions are the `SHORTS` list at the top of the script; frame times come from each clip's `frames.json`, so a clip plays at its recorded speed. No sound: add music in the app you post from. Needs ffmpeg and the Windows fonts.

## Themes in the video

Each chapter of `tours/full.js` names a `theme`, which sets three things together: the look of its pictures and clips, the sound set (`THEME_SOUND` in `src/ui/soundvoices.ts`), and the key of the pad. `node dev/showcase/themed.mjs <tour> [theme]` shoots and records what a tour needs in each chapter's theme (stills in `raw/<theme>/`, clips in `raw/clips/<theme>--<name>/`); the default pictures in `raw/` are untouched, so `docs/` pictures keep the default look (open `annotate.html` as before; `video.html` adds `?plain` to ignore themes). A scene not yet shot in its theme shows in the default look, and `render.mjs check` lists it. Scenes about the looks themselves (`OWN_LOOK` in `tour.js`) keep the look they set up. A theme moves things about, so check each pin by eye, and nudge any that drift with `themePoints` on the scene in `scenes.js`.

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
