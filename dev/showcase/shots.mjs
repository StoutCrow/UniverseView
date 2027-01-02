// What each showcase screenshot shows: `js` runs in the harness page after a fresh load
// (helpers: pick(name) gives a note's key, wait(ms) pauses, side() adds a right sidebar for the
// inspector as in Obsidian; `universeview` is the plugin, `app` the stand-in for Obsidian).
const hub = (type, state = {}) => `await universeview.activateView("chronicle-hub"); await wait(400); await universeview.activateView("${type}", ${JSON.stringify(state)}); await wait(600); document.querySelector('#main [aria-label="Fit tree"]')?.click(); await wait(300);`;
const theme = (id) => `universeview.settings.theme = "${id}"; await universeview.saveSettings(); await wait(300);`;
const type = (text) => `{ const t = document.querySelector("#uv-side .universeview-quickadd-input"); t.focus(); t.value = ${JSON.stringify(text)}; t.dispatchEvent(new Event("input", { bubbles: true })); await wait(500); }`;
// 1525 on the timeline, about 180 years across the screen.
const TUDOR_YEARS = { range: { center: -162355, scale: 0.016 } };
const FAMILY = (root, more = {}) => ({ options: { root: `Tudors/People/${root}.md`, up: 2, down: 1, siblings: true, ...more } });
// A settings page in the dashboard, and one of its sub-tabs.
const settings = (section, page) => `${hub("chronicle-overview")} universeview.app.workspace.getLeaf().view.go("settings", "${section}"); await wait(800); ${page ? `document.querySelector('#main .uv-subtab[data-page="${page}"]')?.click(); await wait(800);` : ""}`;
// The view's Options panel, open.
const OPTIONS = `[...document.querySelectorAll("#main .uv-options-btn")].find((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); })?.click(); await wait(700);`;
// Scrolls a settings page to the heading with this text, and opens a folded section with that name.
const scrollTo = (text) => `[...document.querySelectorAll("#main *")].find((e) => e.checkVisibility() && e.childElementCount === 0 && e.textContent.trim() === "${text}")?.scrollIntoView({ block: "start" }); await wait(400);`;
const unfold = (text) => `{ let e = [...document.querySelectorAll("#main *")].find((x) => x.checkVisibility() && x.childElementCount === 0 && x.textContent.trim() === "${text}"); while (e && !e.querySelector("button, .clickable-icon")) e = e.parentElement; e?.querySelector("button, .clickable-icon")?.click(); } await wait(600);`;

export const SHOTS = [
	{ name: "overview", js: hub("chronicle-overview") },
	{ name: "timeline", js: hub("chronicle-timeline", TUDOR_YEARS) },
	{ name: "lineage", js: hub("chronicle-lineage") },
	{ name: "family", js: hub("chronicle-family", FAMILY("Henry VIII")) },
	{ name: "network", js: hub("chronicle-network"), wait: 3000 },
	// Grouped by house, so the chart shows people in their houses rather than places inside places.
	{ name: "orgchart", js: `${hub("chronicle-orgchart")} { const s = [...document.querySelectorAll("#main select")].find((x) => [...x.options].some((o) => /^Houses?$/.test(o.text.trim()))); if (s) { s.value = [...s.options].find((o) => /^Houses?$/.test(o.text.trim())).value; s.dispatchEvent(new Event("change", { bubbles: true })); } await wait(1200); }` },
	// England picked, so the detail side is filled in.
	{ name: "realms", js: `${hub("chronicle-realms")} [...document.querySelectorAll("#main *")].find((e) => !e.children.length && e.textContent.trim() === "England")?.click(); await wait(1000);` },
	{ name: "map", js: hub("chronicle-map", { options: { trace: "Tudors/Objects/Bosworth Crown.md" } }), wait: 4000 },
	{ name: "calendar", js: `${hub("chronicle-calendar")} { const g = document.querySelector("#main input[placeholder^='Go to']"); g.value = "22 August 1485"; g.dispatchEvent(new Event("input", { bubbles: true })); g.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); g.dispatchEvent(new Event("change", { bubbles: true })); await wait(600); }` },
	{ name: "table", js: hub("chronicle-table") },
	{ name: "library", js: hub("chronicle-explorer") },
	{ name: "inspector", js: `side(); ${hub("chronicle-family", FAMILY("Henry VIII"))} await universeview.inspect(pick("Henry VIII"), "about");` },
	{ name: "quick-creator", js: `side(); ${hub("chronicle-overview")} await universeview.quickCreate(); await wait(600); ${type("Henry Fitzroy, 1519, son of Henry VIII, of House of Tudor")}` },
	{ name: "quick-person", js: `side(); ${hub("chronicle-family", FAMILY("Henry VIII"))} universeview.createEntityPrompt({ type: "person", parents: ["Henry VIII"] }); await wait(800);` },
	{ name: "new-note", js: `${hub("chronicle-overview")} universeview.openFullCreator({ type: "culture" }); await wait(800); [...document.querySelectorAll(".modal button")].find((b) => b.textContent.trim() === "Realm")?.click(); await wait(300); { const n = document.querySelector(".modal input[placeholder='Note title']"); n.value = "The Kingdom of England"; n.dispatchEvent(new Event("input", { bubbles: true })); n.dispatchEvent(new Event("blur")); n.dispatchEvent(new Event("change", { bubbles: true })); await wait(500); }` },
	{ name: "theme-manuscript", js: `${theme("manuscript")} ${hub("chronicle-family", FAMILY("Henry VIII"))}` },
	{ name: "theme-cosmos", js: `${theme("cosmos")} ${hub("chronicle-timeline", TUDOR_YEARS)}` },
	{ name: "settings-look", js: `${hub("chronicle-overview")} universeview.app.workspace.getLeaf().view.go?.("set-look"); await wait(800);` },
	// Settings and customisation.
	{ name: "set-theme", js: `${settings("set-look", "appearance")} ${scrollTo("Appearance")}` },
	{ name: "set-surface", js: settings("set-look", "surface") },
	{ name: "set-buttons", js: `${settings("set-look", "surface")} ${unfold("Buttons, tabs and edges")} ${scrollTo("Buttons, tabs and edges")}` },
	{ name: "set-modules", js: settings("set-modules") },
	{ name: "set-time", js: settings("set-time") },
	{ name: "set-notes", js: settings("set-notes") },
	{ name: "set-maps", js: settings("set-maps") },
	{ name: "opt-timeline", js: `${hub("chronicle-timeline", TUDOR_YEARS)} ${OPTIONS}` },
	{ name: "opt-family", js: `${hub("chronicle-family", FAMILY("Henry VIII", { style: "portrait" }))} ${OPTIONS}` },
	{ name: "opt-map", js: `${hub("chronicle-map")} ${OPTIONS}`, wait: 4000 },
	// The rest of the plugin, for the full tour.
	// The world's "today" set to 1 June 1536 (as "Make this today" in the calendar does), so the page has a ruler, news and what's coming.
	{ name: "today", js: `${hub("chronicle-calendar")} { const g = document.querySelector("#main input[placeholder^='Go to']"); g.value = "1 June 1536"; g.dispatchEvent(new Event("input", { bubbles: true })); g.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); g.dispatchEvent(new Event("change", { bubbles: true })); await wait(600); [...document.querySelectorAll("#main button")].find((b) => b.textContent.trim() === "Make this today")?.click(); await wait(800); } ${hub("chronicle-today")}` },
	{ name: "board", js: hub("chronicle-dashboard"), wait: 3000 },
	{ name: "stats", js: `${hub("chronicle-overview")} universeview.app.workspace.getLeaf().view.go("home", "stats"); await wait(1200);` },
	{ name: "houses", js: hub("chronicle-houses") },
	{ name: "orgchart2", js: hub("chronicle-orgchart") },
	{ name: "tools", js: `${hub("chronicle-overview")} universeview.app.workspace.getLeaf().view.go("library", "library-tools"); await wait(1000);` },
	{ name: "check-data", js: `${hub("chronicle-overview")} universeview.runAction("check-data"); await wait(1200);` },
	{ name: "how-related", js: `${hub("chronicle-family", FAMILY("Henry VIII"))} universeview.runAction("how-related"); await wait(1200);` },
	{ name: "website", js: `${hub("chronicle-overview")} universeview.runAction("website"); await wait(1200);` },
	{ name: "files-panel", js: `side(); ${hub("chronicle-timeline", TUDOR_YEARS)} { const l = new (universeview.app.workspace.getLeaf().constructor)(universeview.app, document.getElementById("uv-side")); await l.setViewState({ type: "chronicle-files" }); } await wait(900);` },
	{ name: "hover", js: `${hub("chronicle-family", FAMILY("Henry VIII"))} { const c = [...document.querySelectorAll("#main .universeview-card")].find((x) => /HENRY VIII/i.test(x.textContent)); universeview.hoverCards.hoverOnce(c, pick("Henry VIII"), new MouseEvent("mouseover", { clientX: c.getBoundingClientRect().right, clientY: c.getBoundingClientRect().bottom })); } await wait(1500);` },
	{ name: "dark", dark: true, js: hub("chronicle-timeline", TUDOR_YEARS) },
	{ name: "tactile", js: `universeview.settings.surfaceStyle = "tactile"; universeview.settings.tactileOwn = true; await universeview.saveSettings(); ${hub("chronicle-overview")}` },
	{ name: "embeds", js: `document.querySelectorAll(".nav-btn").forEach((b) => /Embeds/.test(b.textContent) && b.click()); await wait(5000);` },
];

export { hub, theme, type, settings, OPTIONS, FAMILY, TUDOR_YEARS };

// ---- 5.1 trailer: the Tudor map (Saxton, 1579), heraldry, Home and the new Quick creator ----------------------------
// Optional modules start off in 5.1, so each shot turns on what it shows; fainter realm fills let the old map show through.
const ON51 = `universeview.settings.modulesOff = (universeview.settings.modulesOff ?? []).filter((m) => !["mapmaking", "arms", "flags", "languages"].includes(m)); universeview.settings.territoryFillScale = 0.4; universeview.settings.showIntroVideo = false; await universeview.saveSettings(); universeview.restyleTerritories?.(); await wait(300); document.querySelectorAll(".modal-container").forEach((m) => m.remove());`;
const SAXTON = { options: { map: "Tudors/Maps/England and Wales, 1579.md", showFlags: true } };
// Waits for the old map's picture (2400 px) to load, then fits it, so the shot never catches a blank map.
const FIT = `for (let i = 0; i < 40 && !document.querySelector("#main .leaflet-image-layer")?.complete; i++) await wait(250); document.querySelector('#main [aria-label^="Fit"]')?.click(); await wait(1200); [...document.querySelectorAll("#main *")].filter((e) => e.childElementCount === 0 && e.textContent.startsWith("No places on this map yet")).forEach((e) => e.closest("div")?.remove());`;
const gotoHub = (section, page) => `${hub("chronicle-overview")} universeview.app.workspace.getLeaf().view.go("${section}"${page ? `, "${page}"` : ""}); await wait(1200);`;
const CLEAN = `document.querySelectorAll(".modal-container").forEach((m) => /Welcome to UniverseView/.test(m.textContent) && m.remove()); await wait(300);`;
SHOTS.push(
	{ name: "t51-map", js: `${ON51} ${hub("chronicle-map", SAXTON)} ${FIT} ${CLEAN}`, wait: 3500 },
	{ name: "t51-create", js: `${ON51} ${hub("chronicle-map", SAXTON)} ${FIT} [...document.querySelectorAll("#main button")].find((b) => /^Create/.test(b.getAttribute("aria-label") ?? b.title ?? ""))?.click(); await wait(900); ${CLEAN}`, wait: 3000 },
	{ name: "t51-heraldry", js: `${ON51} ${gotoHub("groups", "heraldry")} ${CLEAN}`, wait: 2500 },
	{ name: "t51-forge", js: `${ON51} ${gotoHub("groups", "heraldry")} [...document.querySelectorAll("#main .uv-arms-card")].find((c) => c.textContent.includes("Kingdom of England"))?.click(); await wait(1500); ${CLEAN}`, wait: 2500 },
	// Zoomed in on England, Wales and Scotland, so the flags read at trailer size.
	{ name: "t51-flagsmap", js: `${ON51} ${hub("chronicle-map", SAXTON)} ${FIT} document.querySelector(".leaflet-control-zoom-in")?.click(); await wait(900); ${CLEAN}`, wait: 3500 },
	{ name: "t51-flags", js: `${ON51} ${gotoHub("groups", "heraldry")} [...document.querySelectorAll("#main .uv-subtab")].find((b) => b.textContent.trim() === "Flags")?.click(); await wait(1200); ${CLEAN}`, wait: 2500 },
	{ name: "t51-forgesel", js: `${ON51} ${gotoHub("groups", "heraldry")} [...document.querySelectorAll("#main .uv-arms-card")].find((c) => c.textContent.includes("Kingdom of Scotland"))?.click(); await wait(1500); [...document.querySelectorAll(".uv-forge-layer")].at(-1)?.click(); await wait(800); ${CLEAN}`, wait: 2000 },
	{ name: "t51-languages", js: `${ON51} ${gotoHub("groups", "languages")} ${CLEAN}`, wait: 2500 },
	{ name: "t51-home", js: `${ON51} ${hub("chronicle-overview")} document.querySelector("#main .universeview-ov-board")?.scrollIntoView({ block: "start" }); await wait(1500); ${CLEAN}`, wait: 3500 },
	{ name: "t51-creator", js: `side(); ${ON51} ${hub("chronicle-overview")} await universeview.quickCreate(); await wait(600); ${type("Henry Fitzroy, 1519, son of Henry VIII, of House of Tudor")} ${CLEAN}`, wait: 2500 },
);

// ---- 6.0: ties on hover, previewing as players, the continuity report, rails in the Files panel -----------------------
const CALM = `universeview.settings.showIntroVideo = false; await universeview.saveSettings(); document.querySelectorAll(".modal-container").forEach((m) => m.remove());`;
const HOVER = (sel, text) => `{ const c = [...document.querySelectorAll('${sel}')].find((x) => x.checkVisibility() && new RegExp("${text}", "i").test(x.textContent)); const r = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse", clientX: r.x + 20, clientY: r.y + 10 })); await wait(1600); }`;
SHOTS.push(
	{ name: "v600-plot", js: `${CALM} for (const [n, fm] of [["Chapter 1", "story-date: 1485-08-22\\nplotline: The crown\\ncast: \\"[[Henry VII]]\\""], ["Chapter 2", "story-date: 1501-11-14\\nplotline: The match\\ncast: \\"[[Arthur Tudor]]\\""], ["Chapter 3", "story-date: 1509-06-11\\nplotline: The crown\\ncast: \\"[[Henry VIII]]\\""], ["The wedding night", "story-date: 1509-06-11\\nchapter: 3\\nplotline: The match"]]) { const p = "Tudors/Story/" + n + ".md"; if (!universeview.app.vault.getAbstractFileByPath(p)) await universeview.app.vault.create(p, "---\\n" + fm + "\\n---\\n"); } await wait(1500); ${hub("chronicle-timeline", TUDOR_YEARS)} uvLeaf.view.activePane?.().view; { const v = uvLeaf.view.activePane ? uvLeaf.view.activePane().view : uvLeaf.view; v.options.storyOrder = true; v.update(false); } await wait(1200); document.querySelector(".uv-tl-plot-button").click(); await wait(800);`, wait: 900 },
	{ name: "v600-hex", js: `${CALM} ${hub("chronicle-map", SAXTON)} { const m = universeview.index.all("map")[0]; await universeview.editFrontmatter(universeview.app.vault.getAbstractFileByPath(m.path), (f) => { f.hex = 40; f.scale = "100px = 20 miles"; }); } await wait(2500); ${FIT} { const pane = uvLeaf.view.activePane ? uvLeaf.view.activePane().view : uvLeaf.view; const r = pane.renderer; r.startMeasure(); await wait(300); r.map.fire("click", { latlng: r.pointToLatLng([r.imageWidth * 0.3, r.imageHeight * 0.35]) }); r.map.fire("click", { latlng: r.pointToLatLng([r.imageWidth * 0.62, r.imageHeight * 0.6]) }); } await wait(500);`, wait: 1500 },
	{ name: "v600-ties", js: `${CALM} ${hub("chronicle-family", FAMILY("Henry VIII"))} ${HOVER("#main .universeview-card", "HENRY VIII")}`, wait: 600 },
	{ name: "v600-preview", js: `${CALM} ${hub("chronicle-family", FAMILY("Henry VIII"))} universeview.setPreview(true); await wait(900); document.querySelectorAll(".notice").forEach((n) => n.remove());`, wait: 600 },
	{ name: "v600-files", js: `${CALM} side(); ${hub("chronicle-timeline", TUDOR_YEARS)} { const l = new (universeview.app.workspace.getLeaf().constructor)(universeview.app, document.getElementById("uv-side")); await l.setViewState({ type: "chronicle-files" }); } await wait(1200); { const r = [...document.querySelectorAll("#uv-side .universeview-dash-row, #uv-side .tree-item-self")].find((x) => x.textContent.trim().startsWith("People")); r?.click(); await wait(900); [...document.querySelectorAll("#uv-side .universeview-dash-row")].find((x) => x.textContent.includes("Henry VIII"))?.scrollIntoView({ block: "center" }); await wait(500); } ${HOVER("#uv-side .universeview-dash-row", "Henry VIII")}`, wait: 600 },
);
