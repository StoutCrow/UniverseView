/*! Coats of arms in UniverseView are based on Armoria by Azgaar (https://github.com/Azgaar/Armoria), MIT License. */

/** Weighted choices: a key and how often it is picked. */
export type Chances = Record<string, number>;

export interface Template {
	template?: string;
	templateLined?: (line: string) => string;
	positions?: Chances;
	positionsOn?: Chances;
	positionsOff?: Chances;
	line?: Chances;
}

export interface ChargeData {
	colors?: number;
	sinister?: boolean;
	reversed?: boolean;
	layered?: boolean;
	natural?: string;
	positions?: Chances;
}

export type Pattern = (id: string, c1: string, c2: string, size: number, chargeId?: string | false) => string;

export interface ShieldData {
	path: string;
	box?: string;
	size?: number;
	segments?: number[];
	positions?: Record<string, [number, number]>;
}

export type Divided = "field" | "division" | "counter";
export type Outside = "above" | "below" | "around";

/** A coat of arms as Armoria describes it (its "coa"), without inscriptions. */
export interface Coa {
	seed?: number | string;
	t1: string;
	shield?: string;
	division?: { division: string; t: string; line?: string };
	ordinaries?: Ordinary[];
	charges?: Charge[];
	zoom?: number;
}

export interface Charge {
	charge: string;
	t: string;
	t2?: string;
	t3?: string;
	p: string;
	divided?: Divided;
	size?: number;
	stretch?: number;
	x?: number;
	y?: number;
	angle?: number;
	stroke?: string;
	reversed?: boolean | 0 | 1;
	sinister?: boolean | 0 | 1;
	layered?: boolean | 0 | 1;
	outside?: Outside;
}

export interface Ordinary {
	ordinary: string;
	t: string;
	t2?: string;
	line?: string;
	divided?: Divided;
	size?: number;
	stretch?: number;
	x?: number;
	y?: number;
	angle?: number;
	above?: boolean | 0 | 1;
	stroke?: string;
	strokeWidth?: number;
	gyronny?: number;
}
