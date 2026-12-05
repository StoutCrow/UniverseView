/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Map bench for the browser harness (built with UV_TIMING on). In the harness page:
 *   await uvBench()                    // all scenarios, console.table()s the result
 *   await uvBench({ scrub: 30 })       // options: scrub (steps, default 20), pan (steps, default 10), batch (notes, default 12)
 * Open the Map first, and keep the preview pane in front while it runs: a hidden pane stalls requestAnimationFrame.
 * A large test vault: `node dev/gen-vault.mjs`, then `$env:VAULT="dev/out/gen-vault"; node dev/build-harness.mjs`.
 * Painting is not benched (it needs real pointer events): measure it by hand.
 */
import { timingReport, timingReset } from "../src/timing";

const frame = () => new Promise<void>((r) => window.requestAnimationFrame(() => r()));
const frames = async (n: number) => {
	for (let i = 0; i < n; i++) await frame();
};
const now = () => performance.now();
const median = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] ?? 0;
const round = (n: number) => Math.round(n * 100) / 100;
const count = (name: string) => timingReport()[name]?.count ?? 0;

export function installBench(plugin: any, app: any, leaf: any) {
	async function mapView(): Promise<any> {
		// Switching views from here can hang in the harness (seen 2026-12-04): ask for the map to be open instead.
		if (leaf.view?.getViewType() !== "chronicle-map") throw new Error("uvBench: open the Map first (load the page at #chronicle-map), then run it again");
		for (let i = 0; i < 600 && !(leaf.view?.renderer?.map && count("map.draw") > 0); i++) await frame();
		const view = leaf.view;
		if (!view?.renderer?.map) throw new Error("uvBench: the map view did not open");
		await frames(3);
		return view;
	}

	/** Waits until `n` more map draws have happened (or about 3 seconds pass), then two frames. Returns whether they did. */
	async function drawn(before: number, n = 1): Promise<boolean> {
		for (let i = 0; i < 180 && count("map.draw") < before + n; i++) await frame();
		const ok = count("map.draw") >= before + n;
		await frames(2);
		return ok;
	}

	return async function uvBench(opts: { scrub?: number; pan?: number; batch?: number } = {}) {
		const view = await mapView();
		const r = view.renderer;
		const result: Record<string, any> = {};
		const spans: Record<string, any> = {};
		const finish = (name: string, extra: Record<string, unknown>) => {
			result[name] = extra;
			spans[name] = timingReport();
		};

		// a. open: forget the base so refresh() builds the map again, as on a first open.
		timingReset();
		let t = now();
		r.currentBase = "";
		await r.refresh();
		await frames(2);
		finish("open", { ms: round(now() - t) });

		// b. scrub: steps across the slider's span; the slider skips the redraw when two days are the same time step,
		// so those steps are counted and left out.
		const steps = opts.scrub ?? 20;
		const [from, to] = view.slider?.span ?? [0, 365];
		const idx = plugin.index;
		timingReset();
		const times: number[] = [];
		let skipped = 0;
		let last = idx.timeStep(view.options.at);
		for (let i = 0; i < steps; i++) {
			const day = Math.round(from + ((to - from) * i) / Math.max(1, steps - 1));
			const step = idx.timeStep(day);
			if (step === last && i > 0) {
				skipped++;
				continue;
			}
			last = step;
			view.options.at = day;
			r.options = view.options;
			const s = now();
			await r.refresh();
			await frames(2);
			times.push(now() - s);
		}
		finish("scrub", { steps: times.length, skippedSameStep: skipped, medianMs: round(median(times)), maxMs: round(Math.max(0, ...times)) });
		view.options.at = undefined;
		r.options = view.options;
		await r.refresh();
		await frames(2);

		// c. pan/zoom: non-animated steps; each waits for moveend (or three frames) and then two more frames.
		const map = r.map;
		const pans = opts.pan ?? 10;
		timingReset();
		const c0 = map.getCenter();
		const z0 = map.getZoom();
		const dx = map.getSize().x / 5;
		const panTimes: number[] = [];
		for (let i = 0; i < pans; i++) {
			const s = now();
			await new Promise<void>((done) => {
				map.once("moveend", () => done());
				window.requestAnimationFrame(() => window.requestAnimationFrame(() => window.requestAnimationFrame(() => done())));
				if (i % 2) map.setZoom(z0 + (i % 4 === 1 ? 1 : 0), { animate: false });
				else map.panBy([i % 4 === 0 ? dx : -dx, 0], { animate: false });
			});
			await frames(2);
			panTimes.push(now() - s);
		}
		map.setView(c0, z0, { animate: false });
		await frames(2);
		finish("panZoom", { steps: pans, medianMs: round(median(panTimes)), maxMs: round(Math.max(0, ...panTimes)) });

		// d. save: one note changed through the mocked vault, then twelve back to back.
		const notes = idx.all().filter((e: any) => e.path && (e.type === "culture" || e.type === "place" || e.type === "person")).slice(0, Math.max(opts.batch ?? 12, 1));
		const touch = async (e: any, v: number | undefined) => {
			const f = app.vault.getAbstractFileByPath(e.path);
			await app.fileManager.processFrontMatter(f, (fm: any) => {
				if (v === undefined) delete fm.uvBench;
				else fm.uvBench = v;
			});
		};
		if (notes.length) {
			timingReset();
			t = now();
			let before = count("map.draw");
			await touch(notes[0], 1);
			const ok = await drawn(before);
			finish("saveOne", { ms: round(now() - t), redrew: ok, indexChanges: count("map.indexChanged"), refreshes: count("map.refresh"), draws: count("map.draw") });

			timingReset();
			t = now();
			before = count("map.draw");
			for (const e of notes) await touch(e, 2);
			const first = await drawn(before);
			const firstMs = now() - t;
			// Let any later refreshes finish: no new draw for 30 frames.
			for (let quiet = 0, seen = count("map.draw"); quiet < 30; ) {
				await frame();
				const c = count("map.draw");
				quiet = c === seen ? quiet + 1 : 0;
				seen = c;
			}
			finish("saveBatch", { notes: notes.length, firstDrawMs: round(firstMs), settledMs: round(now() - t), redrew: first, indexChanges: count("map.indexChanged"), refreshes: count("map.refresh"), draws: count("map.draw") });
			for (const e of notes) await touch(e, undefined);
			await frames(10);
		}

		// e. reshape: one corner of one land moved and saved (the end of a Reshape drag), then put back.
		const land = idx.all().find((e: any) => e.territories?.some((t: any) => t.map === "world" && t.points.length >= 4));
		if (land) {
			const n = land.territories.filter((t: any) => t.map === "world" || t.map === "*").findIndex((t: any) => t.map === "world" && t.points.length >= 4);
			const old = land.territories.filter((t: any) => t.map === "world" || t.map === "*")[n].points.map((p: number[]) => [...p]);
			const moved = old.map((p: number[]) => [...p]);
			moved[1] = [moved[1][0] + 0.05, moved[1][1] + 0.05];
			timingReset();
			t = now();
			const before = count("map.draw");
			await plugin.saveTerritory(land.key, "world", n, moved, [], true);
			const ok = await drawn(before);
			finish("reshape", { ms: round(now() - t), redrew: ok, draws: count("map.draw") });
			await plugin.saveTerritory(land.key, "world", n, old, [], true);
			await drawn(count("map.draw"));
		}

		// f. paint: needs real pointer events, so it is not run here.
		result.paint = { skipped: "needs real pointer events: measure by hand" };

		console.table(result);
		for (const [name, rep] of Object.entries(spans)) {
			console.log(`spans: ${name}`);
			console.table(Object.fromEntries(Object.entries(rep as Record<string, any>).map(([k, v]: [string, any]) => [k, { count: v.count, totalMs: round(v.total), maxMs: round(v.max), lastMs: round(v.last) }])));
		}
		return { result, spans };
	};
}
