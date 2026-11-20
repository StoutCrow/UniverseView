// Template for a minor release (x.y.0): a one-minute "what's new". Copy it to tours/<version>.js, then change
// id, version, title, tagline and the scenes. `render.mjs check <id>` warns when the video is longer than `budget`.
// The intro and end card take about 16 s, so about 44 s is left: one live clip, one still with two points, and a card.
// (The scenes below are stand-ins from the full tour so the template renders as it is.)
window.TOUR = {
	id: "_whatsnew-minor",
	title: "What's new in UniverseView x.y",
	tagline: "One line that says what this release is about",
	version: "x.y",
	budget: 60,
	videoPoints: { timeline: [0] },
	scenes: [
		"clip:calendar",
		"timeline",
		{ card: "Also in x.y", bullets: [
			"A short line for each smaller change.",
			"Three or four lines at most.",
		] },
	],
};
