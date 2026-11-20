// Turns a tour (tours/<id>.js) into concrete parts, from the scene library in scenes.js.
// Load order: logo.js, scenes.js, tour.js, then tours/<id>.js (loadTour writes that tag).
window.loadTour = () => {
	const id = new URLSearchParams(location.search).get("tour") ?? "full";
	document.write(`<script src="tours/${encodeURIComponent(id)}.js"><\/script>`);
};

window.resolveTour = (tour) => {
	const stills = new Map(SCENES.map((s) => [s.file.replace(/^\d+-/, ""), s]));
	const clips = new Map(CLIP_SCENES.map((c) => [c.clip, c]));
	let n = 0;
	return tour.scenes.map((e) => {
		if (e.chapter) return { kind: "chapter", title: e.chapter };
		if (e.card) return { kind: "card", title: e.card, bullets: e.bullets };
		if (typeof e === "string" && e.startsWith("clip:")) {
			const c = clips.get(e.slice(5));
			if (!c) throw new Error("No clip scene " + e);
			return { kind: "clip", ...c };
		}
		const name = typeof e === "string" ? e : e.use;
		const s = stills.get(name);
		if (!s) throw new Error("No scene " + name);
		return {
			kind: "shot", ...s, ...(e.kicker ? { kicker: e.kicker } : {}), ...(e.title ? { title: e.title } : {}), ...(e.line ? { line: e.line } : {}), ...(e.points ? { points: e.points } : {}), name,
			file: String(++n).padStart(2, "0") + "-" + name,
			videoPoints: tour.videoPoints?.[name] ?? s.points.map((_, i) => i),
		};
	});
};
