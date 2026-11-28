// Live clips for the showcase: `js` sets the harness up (as in shots.mjs), then `run(a)` drives it
// with real input. `a` has move/moveTo/click(target)/drag/wheel/type/key/choose/wait/js, where a target is
// a CSS selector or the exact visible text of an element. Coordinates are CSS pixels of a 1440 x 900 page.
import { hub, theme, FAMILY, TUDOR_YEARS, settings } from "./shots.mjs";

export const CLIPS = [
	// ---- The whole plugin ----
	{
		name: "tour-tabs",
		js: `${hub("chronicle-family", FAMILY("Henry VIII"))} ${hub("chronicle-overview")}`,
		run: async (a) => {
			for (const tab of ["People", "Societies", "Places", "Time", "Library", "Home"]) {
				await a.click(`#main .uv-hub-section[aria-label="${tab}"]`, 700);
				await a.wait(1500);
			}
		},
	},
	{
		name: "timeline-zoom",
		js: hub("chronicle-timeline", TUDOR_YEARS),
		run: async (a) => {
			await a.move(1000, 560, 800);
			await a.wheel(-120, 8, 110);
			await a.wait(800);
			await a.drag(700, 560, 1200);
			await a.wait(800);
			await a.wheel(120, 8, 110);
			await a.wait(600);
			await a.click("Lineage");
			await a.wait(1800);
		},
	},
	{
		name: "family-styles",
		js: hub("chronicle-family", FAMILY("Henry VIII")),
		settle: 3500, // the tree lays itself out again a few times as the window settles; record after that
		run: async (a) => {
			await a.wait(600);
			// A real press opens the panel and the click after it closes it again, and moving the pointer closes it too,
			// so the pointer goes to the Card style list first, then the panel opens and the style is picked at once.
			const FIT = `[...document.querySelectorAll('#main [aria-label="Fit tree"]')].find((b) => b.checkVisibility())?.click();`;
			const OPEN = `if (![...document.querySelectorAll(".uv-options select")].some((s) => s.checkVisibility())) [...document.querySelectorAll("#main .uv-options-btn")].find((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }).click();`;
			const LIST = `[...document.querySelectorAll(".uv-options select")].find((s) => [...s.options].some((o) => o.value === "portrait"))`;
			// The tree refits itself when cards are hovered, which flickers a recording, so the pointer starts on the toolbar.
			await a.jump(`#main [aria-label="Fit tree"]`);
			await a.click(`#main [aria-label="Fit tree"]`, 500);
			await a.wait(700);
			await a.moveTo("#main .uv-options-btn");
			await a.js(OPEN);
			await a.wait(500);
			const at = await a.js(`const r = ${LIST}.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 };`);
			// Resting the pointer on a checkbox in the panel makes the tree refit itself every frame (a loop found while
			// recording), so the pointer goes in from the labels' side.
			const label = await a.js(`const l = [...document.querySelectorAll(".uv-options .uv-options-label")].find((e) => e.textContent.trim().startsWith("Card style")); const r = l.getBoundingClientRect(); return { x: r.x + 12, y: r.y + r.height / 2 };`);
			// (Reproduced and still unexplained: with the pointer over the panel's lower rows, the view refits every frame. So the
			// pointer stays on the Options button, and the styles are picked by script.)
			for (const style of ["portrait", "chart", "compact", "cards"]) {
				await a.js(`${OPEN} await new Promise((r) => setTimeout(r, 450)); const s = ${LIST}; s.value = "${style}"; s.dispatchEvent(new Event("change", { bubbles: true })); await new Promise((r) => setTimeout(r, 800)); ${FIT}`);
				await a.wait(1700);
			}
		},
	},
	{
		name: "map-play",
		js: hub("chronicle-map"),
		settle: 3500,
		run: async (a) => {
			await a.click(`#main [aria-label^="Play"]`);
			await a.wait(9000);
		},
	},
	{
		name: "connections",
		js: hub("chronicle-network"),
		settle: 300,
		run: async (a) => {
			await a.wait(3000);
			const p = await a.where("Henry VIII");
			await a.move(p.x, p.y - 14, 800);
			await a.drag(p.x + 160, p.y + 60, 1000);
			await a.wait(2500);
		},
	},
	{
		name: "themes",
		js: settings("set-look", "appearance"),
		run: async (a) => {
			await a.js(`[...document.querySelectorAll("#main *")].find((e) => e.childElementCount === 0 && e.textContent.trim() === "Appearance")?.scrollIntoView({ block: "start" });`);
			await a.wait(600);
			for (const t of ["Manuscript", "Journal", "Typewriter", "Scholar", "Obsidian"]) {
				await a.click(t, 800);
				await a.wait(1800);
			}
		},
	},
	{
		name: "hover",
		js: hub("chronicle-family", FAMILY("Henry VIII")),
		run: async (a) => {
			await a.click(`#main [aria-label="Fit tree"]`, 500);
			await a.wait(700);
			await a.moveTo("Anne Boleyn", 900);
			await a.wait(2800);
			await a.moveTo("Edward VI", 900);
			await a.wait(2800);
		},
	},
	{
		name: "how-related",
		js: `${hub("chronicle-family", FAMILY("Henry VIII"))} universeview.runAction("how-related"); await wait(800);`,
		run: async (a) => {
			await a.click(".modal input");
			await a.type("Elizabeth I");
			await a.wait(700);
			await a.click(".suggestion-container .suggestion-item");
			await a.wait(400);
			await a.js(`[...document.querySelectorAll(".modal input")].find((i) => !i.value)?.focus();`);
			await a.move(780, 470, 500);
			await a.type("Arthur Tudor");
			await a.wait(700);
			await a.click(".suggestion-container .suggestion-item");
			await a.wait(2500);
		},
	},
	{
		name: "calendar",
		js: hub("chronicle-calendar"),
		run: async (a) => {
			await a.click(`#main input[placeholder^="Go to"]`);
			await a.type("22 August 1485");
			await a.key("Enter", "Enter", 13);
			await a.wait(1000);
			await a.click("Battle of Bosworth F…").catch(() => {});
			await a.wait(2000);
		},
	},
	// ---- New in 4.6.1 (record these from the 4.6.1 harness) ----
	{
		name: "v461-quick-creator",
		js: `side(); ${hub("chronicle-overview")}`,
		run: async (a) => {
			await a.click("New person");
			await a.wait(900);
			await a.click("#uv-side .universeview-quickadd-input");
			await a.type("Henry Fitzroy, 1519, son of Henry VIII, of House of Tudor", 12);
			await a.wait(1500);
			await a.click(`#uv-side input[placeholder^="The Bold"]`);
			await a.type("Duke of Richmond", 11);
			await a.wait(1800);
		},
	},
	{
		name: "v461-creature",
		js: `side(); ${hub("chronicle-overview")} await universeview.quickCreate(); await wait(600);`,
		run: async (a) => {
			await a.click("#uv-side .universeview-quickadd-input");
			await a.type("creature: Wyvern, found in Wales", 12);
			await a.wait(2200);
		},
	},
	{
		name: "v461-name-forms",
		js: `${hub("chronicle-overview")} universeview.openFullCreator({ type: "culture" }); await wait(800);`,
		run: async (a) => {
			await a.click("Realm");
			await a.wait(700);
			await a.click(`.modal input[placeholder="Note title"]`);
			await a.type("England", 10);
			await a.wait(500);
			await a.click("Kingdom of …");
			await a.wait(1200);
			await a.click("The …");
			await a.wait(1500);
			await a.click("Custom…");
			await a.wait(1800);
		},
	},
];
