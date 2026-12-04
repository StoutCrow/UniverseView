/**
 * One run per batch: the first call schedules `run`, and every call made before it fires folds
 * into that one run. Used for the map, whose index reports each note of a multi-note write on
 * its own (spec 5.2 §4.3, "one refresh per batch").
 */
export function coalesce(run: () => void, schedule: (fire: () => void) => void): () => void {
	let pending = false;
	return () => {
		if (pending) return;
		pending = true;
		schedule(() => {
			pending = false;
			run();
		});
	};
}
