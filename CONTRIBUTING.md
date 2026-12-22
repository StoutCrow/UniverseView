# Contributing to UniverseView

Thank you for wanting to help. You do not need to be a programmer: bug reports, ideas, wording fixes and translations all matter.

UniverseView is written with AI (see the note at the top of the [README](README.md)). A person reads and tests what is merged, but it has not been reviewed line by line by an experienced developer, so careful bug reports and small, clear pull requests are especially useful.

## Ways to help

- **Report a bug or ask for a feature**: [open an issue](https://github.com/StoutCrow/UniverseView/issues/new/choose) and pick the form that fits. A short example note (or a few lines of properties) that shows the problem is the most useful thing you can add.
- **Translate the interface**: no code needed. See [TRANSLATING.md](TRANSLATING.md). Native speakers who check a translation are as welcome as those who write one.
- **Improve the writing**: unclear wording in the settings, tooltips or [guide](docs/guide/README.md) is a good first issue.
- **Fix something**: pull requests are welcome. For anything big, open an issue first so we can agree on the approach.

## Before you open an issue

- Check the [changelog](CHANGELOG.md) and the open issues; it may already be fixed or planned.
- Say which UniverseView version and Obsidian version you use (Settings, then UniverseView, then About).
- Back up your vault before trying fixes. The history button on any view undoes UniverseView's last 50 changes ([what Undo covers](docs/guide/views.md#undo)).
- Never include private notes or personal information in an issue. Trim your example down to what shows the problem.

## Making a code change

You need [Node.js](https://nodejs.org) (the checks on GitHub use version 24) and git.

```bash
npm install
npm test                 # the unit tests (no Obsidian needed)
npm run lint             # Obsidian's own review rules, and the CSS checks
npm run build            # type-check, then bundle main.js and styles.css
npm run dev              # bundle again each time a file changes
npm run harness          # the views in a browser, on the example vault, at http://localhost:5178
npm run install-example  # copy the build into example-vault/ to try it in Obsidian
```

`example-vault/` holds the Tudors: people, places, events, groups, three languages, a creature and an object. To try a build elsewhere, copy `main.js`, `manifest.json` and `styles.css` into a test vault's `.obsidian/plugins/universe-view/` folder and reload Obsidian. Use a test vault, not your real one.

On Windows, `dev/install.ps1` type-checks, tests, builds and copies the plugin into the vaults listed one per line in `dev/vaults.local.txt`, a file of your own that git ignores.

### Where things are

| Folder | Holds |
|---|---|
| `src/index/` | The logic: reading notes, dates, calendars, realms, borders. No Obsidian screens, so it can be tested. |
| `src/views/` | One file for each view |
| `src/render/` | How the views are drawn. `render/map/` is the map. |
| `src/ui/` | Windows, settings, tools and the inspector's parts |
| `src/plugin/` | Commands, opening views, Undo, writing notes |
| `src/i18n/` | The words on screen, in each language |
| `src/codeblocks.ts`, `src/basesviews.ts` | Views inside notes and in Bases |
| `dev/` | Tests, the browser harness, build helpers, the showcase pictures |
| `docs/` | The guide, the website, the tour and the brand kit |

### Changing the docs

- **The guide** is `docs/guide/`. If a feature changes, change its page there, and the short web version (`docs/*.html`) if it mentions it.
- **The changelog** is built into the plugin and read by the tests, so keep its headings as they are.
- **The roadmap's** Next, Then and Later sections are written from `docs/data/roadmap.json`. Change that file and run `npm run roadmap`.
- Pages describe the released version. Leave out anything that isn't out yet.

### House rules

- **Logic goes in `src/index/`** where it can be tested without Obsidian, and gets a test in `dev/tests.ts`.
- **Show text through the translation layer** as screens move over to it (`src/i18n/`); do not copy text between files.
- **Follow the Obsidian plugin guidelines**: sentence case in the interface, no `!important` in CSS, no hard-coded colours where an Obsidian variable exists, no `innerHTML` with user text.
- **Keep it quiet and consistent**: small radii, flat surfaces, the existing icons and spacing. See the [brand kit](docs/brand/BRAND.md) for the voice.
- **Examples use public material** (the Tudors, the United States, the bundled example vault), never someone's private world.
- Keep pull requests small and about one thing. `npm test`, `npm run lint` and `npm run build` should all pass.

## Pull requests

Describe what changed and why, and how you checked it. A screenshot helps for anything you can see. By contributing you agree your work is shared under the project's [licence](LICENSE).

## Releasing (maintainer)

```bash
npm version patch      # or minor / major: updates package.json, manifest.json and versions.json
git push --follow-tags # the tag starts the Release workflow
```

The tag is the bare version (`5.3.1`, no `v`), as Obsidian expects. The workflow runs the tests, builds, checks that the tag matches `manifest.json`, signs the files, and attaches `main.js`, `manifest.json` and `styles.css` to a *draft* release. Nothing is public until you publish the draft.

## Conduct

Be kind. See the [code of conduct](CODE_OF_CONDUCT.md).
