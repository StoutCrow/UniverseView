/** Whether a scroller still has something beyond its right edge: the fade says "more this way". Pure, so it can be tested. */
export function moreToRight(scrollLeft: number, clientWidth: number, scrollWidth: number): boolean {
	return scrollWidth - clientWidth - scrollLeft > 1;
}

/**
 * Marks a sideways scroller with `is-clipped` while part of it is out of sight on the right (the CSS draws the fade).
 * Call the returned `sync` after its content changes; `stop` when the view closes.
 */
export function fadeWhenClipped(box: HTMLElement): { sync: () => void; stop: () => void } {
	const sync = () => box.toggleClass("is-clipped", moreToRight(box.scrollLeft, box.clientWidth, box.scrollWidth));
	box.addEventListener("scroll", sync, { passive: true });
	const watch = new ResizeObserver(sync);
	watch.observe(box);
	sync();
	return {
		sync,
		stop: () => {
			box.removeEventListener("scroll", sync);
			watch.disconnect();
		},
	};
}
