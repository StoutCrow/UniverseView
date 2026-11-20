// Template for a major release (x.0.0): a two-minute "what's new". Copy it to tours/<version>.js, then change
// id, version, title, tagline and the scenes. `render.mjs check <id>` warns when the video is longer than `budget`.
// The intro and end card take about 16 s, so about 104 s is left: two or three live clips, two or three stills with
// two points each, and a card. Use { chapter } titles only if the video really has parts (each adds 3 s).
// (The scenes below are stand-ins from the full tour so the template renders as it is.)
window.TOUR = {
	id: "_whatsnew-major",
	title: "What's new in UniverseView x.0",
	tagline: "One line that says what this release is about",
	version: "x.0",
	budget: 120,
	videoPoints: { timeline: [0, 3], "family-tree": [1, 3], map: [0] },
	scenes: [
		"clip:timeline-zoom",
		"timeline",
		"clip:connections",
		"family-tree",
		"map",
		{ card: "Also in x.0", bullets: [
			"A short line for each smaller change.",
			"Four or five lines at most.",
		] },
	],
};
