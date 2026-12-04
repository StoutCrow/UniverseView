/**
 * One table of the words that say how big a land is, read by the realm tree (`realms.ts`) and the place chain
 * (`placepath.ts`). Lower is bigger in every column.
 * - `tier`: a realm's tier, 1 empire … 6 settlement (who answers to whom).
 * - `region`: a region's level, 1 continent … 6 spot (geography: nobody rules it).
 * - `place`: where the kind sits in the `located-in:` chain (0 galaxy … 11 room); kinds level with each other share a number.
 * A word with no number in a column has no fixed place there.
 */
export interface LandRank {
	tier?: number;
	region?: number;
	place?: number;
}

export const LAND_RANKS: Record<string, LandRank> = {
	// Realms, by tier.
	empire: { tier: 1, place: 4 }, hegemony: { tier: 1 }, imperium: { tier: 1 }, federation: { tier: 1 }, confederation: { tier: 1 }, caliphate: { tier: 1 },
	kingdom: { tier: 2, place: 5 }, realm: { tier: 2, place: 5 }, nation: { tier: 2, place: 5 }, country: { tier: 2, place: 5 }, state: { tier: 2, place: 6 }, republic: { tier: 2, place: 5 },
	principality: { tier: 2, place: 6 }, commonwealth: { tier: 2 }, dominion: { tier: 2 }, sultanate: { tier: 2 }, emirate: { tier: 2 }, khanate: { tier: 2 }, tsardom: { tier: 2 }, shogunate: { tier: 2 }, electorate: { tier: 2 },
	duchy: { tier: 3, place: 6 }, province: { tier: 3, place: 6 }, archduchy: { tier: 3 }, grandduchy: { tier: 3 }, prefecture: { tier: 3 }, palatinate: { tier: 3 }, margraviate: { tier: 3 }, landgraviate: { tier: 3 },
	county: { tier: 4, place: 7 }, earldom: { tier: 4 }, march: { tier: 4, place: 6 }, canton: { tier: 4 }, viscounty: { tier: 4 },
	barony: { tier: 5, place: 7 }, shire: { tier: 5 }, borough: { tier: 5 }, territory: { tier: 5 }, lordship: { tier: 5 }, fief: { tier: 5 }, parish: { tier: 5 }, hundred: { tier: 5 }, thanedom: { tier: 5 }, seigneury: { tier: 5 },
	city: { tier: 6, place: 8 }, town: { tier: 6, place: 8 }, village: { tier: 6, place: 9 }, hamlet: { tier: 6, place: 9 }, manor: { tier: 6 }, settlement: { tier: 6, place: 9 }, district: { tier: 6, place: 9 }, castle: { tier: 6, place: 10 }, fort: { tier: 6, place: 10 },
	fortress: { tier: 6 }, municipality: { tier: 6 }, metropolis: { tier: 6, place: 8 }, megacity: { tier: 6 },
	// Regions, by level.
	supercontinent: { region: 1 }, continent: { region: 1, place: 3 }, ocean: { region: 1 }, world: { region: 1 }, galaxy: { region: 1, place: 0 },
	subcontinent: { region: 2 }, landmass: { region: 2 }, sea: { region: 2 }, nebula: { region: 2, place: 0 },
	region: { region: 3 }, archipelago: { region: 3, place: 3 }, expanse: { region: 3 }, wilds: { region: 3 },
	area: { region: 4 }, peninsula: { region: 4 }, island: { region: 4 }, isle: { region: 4 }, mountains: { region: 4 }, range: { region: 4 }, desert: { region: 4 }, highlands: { region: 4 }, lowlands: { region: 4 }, steppe: { region: 4 }, tundra: { region: 4 },
	forest: { region: 5 }, wood: { region: 5 }, woods: { region: 5 }, valley: { region: 5 }, plain: { region: 5 }, plains: { region: 5 }, coast: { region: 5 }, marsh: { region: 5 }, swamp: { region: 5 }, moor: { region: 5 }, hills: { region: 5 },
	bay: { region: 5 }, gulf: { region: 5 }, strait: { region: 5 }, locale: { region: 5 },
	lake: { region: 6 }, glade: { region: 6 }, pass: { region: 6 }, spot: { region: 6 },
	// Kinds only the place chain ranks: space, outposts, buildings and rooms.
	system: { place: 0 }, star: { place: 1 }, planet: { place: 1 }, moon: { place: 2 }, station: { place: 2 }, asteroid: { place: 2 },
	colony: { place: 8 }, outpost: { place: 9 },
	temple: { place: 10 }, campus: { place: 10 }, stadium: { place: 10 }, airport: { place: 10 }, spaceport: { place: 10 }, base: { place: 10 }, factory: { place: 10 }, office: { place: 10 }, building: { place: 10 }, landmark: { place: 10 }, monument: { place: 10 }, ruin: { place: 10 },
	tower: { place: 11 }, room: { place: 11 },
};

/** One column of the table as word → number. */
export function rankColumn(column: keyof LandRank): Record<string, number> {
	const out: Record<string, number> = {};
	for (const [word, r] of Object.entries(LAND_RANKS)) if (r[column] !== undefined) out[word] = r[column]!;
	return out;
}

/** The place column as levels, largest first, words level with each other together. */
export function placeLevels(): string[][] {
	const out: string[][] = [];
	for (const [word, n] of Object.entries(rankColumn("place"))) (out[n] ??= []).push(word);
	return out.map((l) => l ?? []);
}
