// Turns a tour (tours/<id>.js) into concrete parts, from the scene library in scenes.js.
// Load order: logo.js, scenes.js, tour.js, then tours/<id>.js (loadTour writes that tag).
window.loadTour = () => {
	const id = new URLSearchParams(location.search).get("tour") ?? "full";
	document.write(`<script src="tours/${encodeURIComponent(id)}.js"><\/script>`);
};

window.resolveTour = (tour) => {
	const stills = new Map(SCENES.map((s) => [s.file.replace(/^\d+-/, ""), s]));
	const clips = new Map(CLIP_SCENES.map((c) => [c.clip, c]));
	let n = 0, theme = tour.theme;
	// With window.THEMED (the video), a chapter's scenes are shown in its theme, from raw/<theme>/ and raw/clips/<theme>--<name>/.
	// Scenes that are about the looks themselves keep the look they set up.
	const OWN_LOOK = ["themes", "build-a-look", "cosmos", "dark-mode"];
	const look = (name) => (window.THEMED && theme && !OWN_LOOK.includes(name) ? theme : null);
	return tour.scenes.map((e) => {
		if (e.chapter) { theme = e.theme ?? tour.theme; return { kind: "chapter", title: e.chapter, theme: e.theme }; }
		if (e.card) return { kind: "card", title: e.card, bullets: e.bullets };
		// A clip: "clip:<name>", or { use: "clip:<name>", kicker, title, line } to show it under other words.
		const clipName = typeof e === "string" ? e : e.use;
		if (clipName?.startsWith("clip:")) {
			const c = clips.get(clipName.slice(5));
			if (!c) throw new Error("No clip scene " + clipName);
			const words = typeof e === "string" ? {} : Object.fromEntries(["kicker", "title", "line"].filter((k) => e[k]).map((k) => [k, e[k]]));
			return { kind: "clip", ...c, ...words, ...(look(c.clip) ? { clip: `${look(c.clip)}--${c.clip}`, look: look(c.clip) } : {}) };
		}
		const name = typeof e === "string" ? e : e.use;
		const s = stills.get(name);
		if (!s) throw new Error("No scene " + name);
		const lk = look(name);
		const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
		// A theme moves things about, so a scene can nudge points for one theme (themePoints: { typewriter: { 2: { x: 880, y: 300 } } }),
		// and any point that names the theme in the original shot ("Manuscript") names the chapter's theme instead.
		const points = (e.points ?? s.points).map((p, i) => lk ? { ...p, label: p.label.replace(/Manuscript/g, cap(lk)), ...s.themePoints?.[lk]?.[i] } : p);
		return {
			kind: "shot", ...s, ...(e.kicker ? { kicker: e.kicker } : {}), ...(e.title ? { title: e.title } : {}), ...(e.line ? { line: e.line } : {}), points, name,
			// plainShot: what to show when the video is not themed (the scene's own shot is the themed default look).
			shot: lk ? `${lk}/${s.shot}` : s.plainShot ?? s.shot, ...(lk ? { look: lk } : {}),
			file: String(++n).padStart(2, "0") + "-" + name,
			videoPoints: tour.videoPoints?.[name] ?? s.points.map((_, i) => i),
		};
	});
};
