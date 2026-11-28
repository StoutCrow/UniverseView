// The full tour: everything UniverseView does, as it stands. Entries are scene names from scenes.js
// (a still's `file` without its number), "clip:<name>" for a live clip, { chapter } for a part title,
// { use, kicker } to reuse a scene under another heading, or { card, bullets } for a text card.
window.TOUR = {
	id: "full",
	title: "UniverseView 5.0",
	tagline: "Timelines, family trees, maps and more, built from your Obsidian notes",
	version: "5.0",
	// The chapter themes pick the sound set (and, once re-shot, the look) of each section: see THEME_SOUND in src/ui/soundvoices.ts.
	theme: "notebook",
	// Which numbered points each still shows in the video (the pictures show them all).
	videoPoints: {
		"quick-creator": [3, 4], "new-note": [1, 2, 3], "timeline": [2, 3], "lineage": [0, 1], "calendar": [2],
		"family-tree": [1, 3], "inspector": [2, 4], "connections": [0], "map": [0, 1], "library": [0, 3],
		"table": [1], "view-options": [0, 3], "card-styles": [1, 2], "map-options": [0, 3], "modules": [0, 2],
		"themes": [0], "build-a-look": [0, 3], "cosmos": [], "calendars": [1, 3], "kinds-of-place": [2, 3], "embeds": [0, 1],
	},
	// The card that leads into the end card: a few lines to sum up.
	closing: {
		title: "Your world, in one place",
		bullets: [
			"Timelines, family trees, maps and more, drawn from the notes you already write.",
			"Your notes stay plain Markdown, in your own vault.",
			"Use only the parts you need, and give it your world's look.",
		],
	},
	scenes: [
		{ chapter: "Find your way", theme: "notebook" },
		"overview", "clip:tour-tabs", "today", "board",
		{ chapter: "Time", theme: "typewriter" },
		"timeline", "clip:timeline-zoom", "lineage", "calendar", "clip:calendar",
		{ chapter: "People and societies", theme: "woodcut" },
		"family-tree", "inspector", "connections", "clip:connections", "clip:how-related", "houses",
		{ chapter: "Places", theme: "watercolor" },
		"map", "clip:map-play",
		{ chapter: "Writing notes", theme: "desktop" },
		{ use: "new-note", kicker: "Writing notes", title: "New note window", line: "Every + opens it, already filled in with what the button knew: one button per type, the kinds under it, and questions that fit each kind." },
		{ use: "quick-creator", kicker: "Writing notes", title: "Quick creator", line: "One line becomes a whole note. Open it from the inspector's + or with Ctrl+Alt+Q, and type." },
		{ use: "clip:v461-creature", kicker: "Writing notes" },
		"embeds",
		{ chapter: "Library and tools", theme: "neon" },
		"library", "table", "files-panel", "statistics", "tools", "check-data",
		{ chapter: "Make it yours", theme: "glass" },
		"view-options", "card-styles", "clip:family-styles", "map-options", "modules",
		"themes", "clip:themes", "build-a-look", "cosmos", "calendars", "kinds-of-place",
	],
};
