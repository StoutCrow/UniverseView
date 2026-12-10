/** Calendars to start a world from. No Obsidian here, so it is testable. */
import type { CalendarDef } from "../types";

/** Starting points for a new calendar (generic shapes, not anyone's published setting). */
export const CALENDAR_PRESETS: { id: string; name: string; make: () => Omit<CalendarDef, "id" | "name"> }[] = [
	{
		id: "twelve-thirty",
		name: "Twelve months of 30 days, 7-day weeks",
		make: () => ({
			months: Array.from({ length: 12 }, (_, i) => ({ name: `Month ${i + 1}`, days: 30 })),
			weekdays: ["Firstday", "Seconday", "Thirdday", "Fourthday", "Fifthday", "Sixthday", "Restday"],
			eras: [], epoch: 0, moons: [{ name: "Moon", cycle: 30, offset: 0 }],
			seasons: [{ name: "Spring", month: 3, day: 1 }, { name: "Summer", month: 6, day: 1 }, { name: "Autumn", month: 9, day: 1 }, { name: "Winter", month: 12, day: 1 }],
		}),
	},
	{
		id: "festival-year",
		name: "Twelve months of 30 days with five festival days between seasons",
		make: () => ({
			months: [
				{ name: "Deepwinter", days: 30 }, { name: "Thaw", days: 30 }, { name: "Seedtime", days: 30 }, { name: "Springfeast", days: 1, intercalary: true },
				{ name: "Greening", days: 30 }, { name: "Highsun", days: 30 }, { name: "Longday", days: 30 }, { name: "Midsummer", days: 1, intercalary: true },
				{ name: "Harvest", days: 30 }, { name: "Leaffall", days: 30 }, { name: "Mists", days: 30 }, { name: "Gathering", days: 1, intercalary: true },
				{ name: "Frost", days: 30 }, { name: "Longnight", days: 30 }, { name: "Yearsend", days: 30 }, { name: "Turning", days: 2, intercalary: true },
			],
			leaps: [{ month: 16, every: 4 }],
			weekdays: ["Moonday", "Tideday", "Wakeday", "Thornday", "Fireday", "Starday", "Sunday"],
			eras: [], epoch: 0,
			moons: [{ name: "Moon", cycle: 29.5, offset: 0 }],
			seasons: [{ name: "Winter", month: 1, day: 1 }, { name: "Spring", month: 3, day: 1 }, { name: "Summer", month: 6, day: 1 }, { name: "Autumn", month: 10, day: 1 }],
			holidays: [{ name: "Midsummer feast", month: 8, day: 1 }],
		}),
	},
	{
		id: "thirteen",
		name: "Thirteen months of 28 days and a year day",
		make: () => ({
			months: [...Array.from({ length: 13 }, (_, i) => ({ name: `Month ${i + 1}`, days: 28 })), { name: "Year Day", days: 1, intercalary: true }],
			leaps: [{ month: 14, every: 4, except: 100, unless: 400 }],
			weekdays: ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7"],
			eras: [], epoch: 0, moons: [{ name: "Moon", cycle: 28, offset: 0 }],
		}),
	},
	{
		id: "gregorian-like",
		name: "Earth-like: twelve months with leap years",
		make: () => ({
			months: [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31].map((days, i) => ({ name: `Month ${i + 1}`, days })),
			leaps: [{ month: 2, every: 4, except: 100, unless: 400 }],
			weekdays: ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7"],
			eras: [], epoch: 0, moons: [{ name: "Moon", cycle: 29.530588853, offset: 0 }],
		}),
	},
	{
		id: "star-calendar",
		name: "Star calendar: ten months of 36 days, years counted as SE",
		make: () => ({
			months: Array.from({ length: 10 }, (_, i) => ({ name: `Cycle ${i + 1}`, days: 36 })).concat([{ name: "Year Days", days: 5 }]),
			weekdays: ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5", "Day 6"],
			eras: [{ abbr: "SE", name: "Standard Era", startYear: 1 }], defaultEra: "SE", epoch: 0,
		}),
	},
	{
		id: "after-founding",
		name: "Earth-like months, years counted from a founding (AF)",
		make: () => ({
			months: [["January", 31], ["February", 28], ["March", 31], ["April", 30], ["May", 31], ["June", 30], ["July", 31], ["August", 31], ["September", 30], ["October", 31], ["November", 30], ["December", 31]].map(([name, days]) => ({ name: name as string, days: days as number })),
			leaps: [{ month: 2, every: 4, except: 100, unless: 400 }],
			weekdays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
			eras: [{ abbr: "AF", name: "After the Founding", startYear: 1 }], defaultEra: "AF", epoch: 0,
		}),
	},
];
