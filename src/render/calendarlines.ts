/** Lines a day cell gives each name: two when the day holds at most two things (or in a week, where cells are tall), else one. No DOM here, so it is testable. */
export function chipLines(count: number, mode: string): 1 | 2 {
	return mode === "week" || count <= 2 ? 2 : 1;
}
