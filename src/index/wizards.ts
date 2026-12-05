/**
 * The guided "wizards" for new notes (person, event, place, group): which steps each has in a setting, what an
 * answer must look like, and the properties the answers write. Pure, so it is testable; `ui/Wizard.ts` shows it
 * and `ui/wizardflows.ts` hands the result to the plugin's one note writer (`createEntityNote`).
 */
import type { FieldName } from "../settings";
import type { EntityType } from "../types";
import { ROW_FORMATS } from "./periods";

export type WizardId = "person" | "event" | "place" | "group";
/** "note" asks nothing: it only shows the question and the live preview (the New world summary). */
export type StepType = "text" | "date" | "choice" | "links" | "yesno" | "note";

/** A choice shown as a card (label, a line about it, an optional line of words and an icon). */
export interface StepCard {
	value: string;
	label: string;
	text: string;
	sub?: string;
	icon: string;
}

export interface Step {
	id: string;
	/** Short heading for the progress list and the step. */
	title: string;
	/** The question. */
	ask: string;
	type: StepType;
	/** A step that may stay empty. */
	optional: boolean;
	options?: [string, string][];
	/** A choice drawn as cards instead of buttons. */
	cards?: StepCard[];
	/** For links: the note types to suggest, and whether only one may be picked. */
	link?: EntityType[];
	single?: boolean;
}

export type Answers = Record<string, string | string[] | undefined>;

export interface WizardEnv {
	setting: string | undefined;
	field: (f: FieldName) => string;
	isDate: (s: string) => boolean;
	/** The story clock's date as text, when it is set. */
	clock?: string;
	/** The type of the note with this name; undefined when there is none yet. */
	typeOf: (name: string) => EntityType | undefined;
	/** Folder per type, already inside the world's folder when there is one. */
	folderOf: (t: EntityType) => string;
	eventKinds: [string, string][];
	/** The setting's word for a capital (named in the capital step's help). */
	capitalWord?: string;
	placeKinds: [string, string][];
	/** [kind written, label] for each group kind this setting offers. */
	groupKinds: [string, string][];
}

export interface Built {
	name: string;
	type: EntityType;
	folder: string;
	fm: Record<string, unknown>;
	/** Names the answers mention that have no note yet and that the wizard also creates (parents, partners). */
	make: { name: string; type: EntityType }[];
	/** Put the new place on the map next. */
	pin: boolean;
}

/** Plain story has no ruled countries: no realm kind, no superior, no lands changing hands. */
export const hasRealms = (setting: string | undefined) => setting !== "plain";

const WHEN = "Leave it empty if you don't know.";
const str = (a: Answers, k: string) => {
	const v = a[k];
	return typeof v === "string" ? v.trim() : "";
};
const list = (a: Answers, k: string) => {
	const v = a[k];
	return Array.isArray(v) ? v.map((s) => s.trim()).filter(Boolean) : [];
};

export const cleanName = (s: string) => s.replace(/[\\/:*?"<>|#^[\]]/g, "-").trim();

export function stepsFor(id: WizardId, env: WizardEnv, a: Answers = {}): Step[] {
	const realms = hasRealms(env.setting);
	const text = (sid: string, title: string, ask: string, optional = false): Step => ({ id: sid, title, ask, type: "text", optional });
	const date = (sid: string, title: string, ask: string): Step => ({ id: sid, title, ask: `${ask} ${WHEN}`, type: "date", optional: true });
	const links = (sid: string, title: string, ask: string, link: EntityType[], single = false): Step => ({ id: sid, title, ask, type: "links", optional: true, link, single });
	switch (id) {
		case "person":
			return [
				text("name", "Name", "What is their name?"),
				date("born", "Born", "When were they born?"),
				links("parents", "Parents", "Who are their parents? Pick a note or type a new name.", ["person"]),
				links("partners", "Partner", "Who is their partner? Pick a note or type a new name.", ["person"]),
				links("home", "Home", "Where do they live?", ["place"], true),
				links("group", "Group", "Which group do they belong to?", ["culture"], true),
			];
		case "event": {
			const steps: Step[] = [
				{ id: "kind", title: "Kind", ask: "What kind of event is it?", type: "choice", optional: false, options: env.eventKinds },
				text("name", "Name", "What is it called?"),
				date("date", "Date", "When did it happen? The story clock's date is filled in."),
				links("people", "Who", "Who took part?", ["person", "culture"]),
				links("place", "Where", "Where did it happen?", ["place"]),
			];
			if (realms) {
				steps.push(links("capital", "Capital", `Did a capital move? Pick the new one. It is saved as moves-capital. Without it, an event with "capital", "seat" or "relocate" in its name or kind still counts, and so does the ${env.capitalWord ?? "capital"} word of your setting.`, ["place"], true));
				steps.push(links("land", "Land", "Did a land change hands? Pick it.", ["place", "culture"], true));
				if (str(a, "land")) {
					steps.push(links("from", "Held before", "Who held it before?", ["culture", "person"], true));
					steps.push(links("to", "Holds now", "Who holds it afterwards? Leave empty if nobody.", ["culture", "person"], true));
				}
			}
			return steps;
		}
		case "place":
			return [
				{ id: "kind", title: "Kind", ask: "What kind of place is it?", type: "choice", optional: false, options: env.placeKinds },
				text("name", "Name", "What is it called?"),
				links("in", "Lies in", "What does it lie in?", ["place"], true),
				date("founded", "Founded", "When was it founded?"),
				{ id: "pin", title: "Map", ask: "Pin it on the map once it exists?", type: "yesno", optional: true },
			];
		case "group": {
			const steps: Step[] = [
				{ id: "kind", title: "Kind", ask: "What kind of group is it?", type: "choice", optional: false, options: env.groupKinds },
				text("name", "Name", "What is it called?"),
			];
			if (realms && str(a, "kind") === "realm") steps.push(links("superior", "Superior", "Who or what does it answer to?", ["culture", "person"], true));
			steps.push(date("founded", "Founded", "When was it founded?"));
			steps.push(links("leader", "Leader", "Who leads it?", ["person"], true));
			steps.push(links("seat", "Seat", "Where is it based?", ["place"], true));
			return steps;
		}
	}
}

/** What is wrong with the answer to a step, in a short sentence; undefined when it is fine. */
export function problem(step: Step, a: Answers, env: WizardEnv): string | undefined {
	if (step.type === "choice") return str(a, step.id) ? undefined : "Pick one.";
	if (step.id === "name") return cleanName(str(a, "name")) ? undefined : "Give it a name first.";
	if (step.type === "date") {
		const v = str(a, step.id);
		return v && !env.isDate(v) ? "Couldn't read that date." : undefined;
	}
	return undefined;
}

/** The first answers: the story clock's date for an event. */
export function startAnswers(id: WizardId, env: WizardEnv, prefill: Answers = {}): Answers {
	const a: Answers = { ...prefill };
	if (id === "event" && env.clock && a.date === undefined) a.date = env.clock;
	return a;
}

const wiki = (n: string) => `[[${n}]]`;

/** The note the answers describe: its name, folder and properties, written with the same keys as the New note window. */
export function build(id: WizardId, a: Answers, env: WizardEnv): Built {
	const f = env.field;
	const fm: Record<string, unknown> = {};
	const put = (key: string, v: unknown) => {
		if (v === undefined || v === "" || (Array.isArray(v) && !v.length)) return;
		fm[key] = v;
	};
	const links = (k: string) => list(a, k).map(wiki);
	const kind = str(a, "kind");
	if (kind && kind !== "other") fm.__kind = kind;
	const make: Built["make"] = [];
	let type: EntityType;
	switch (id) {
		case "person":
			type = "person";
			put(f("born"), str(a, "born"));
			put(f("parents"), links("parents"));
			put(f("partners"), links("partners"));
			put(f("residences"), links("home"));
			put(f("cultures"), links("group"));
			for (const n of [...list(a, "parents"), ...list(a, "partners")]) if (!env.typeOf(n) && !make.some((m) => m.name === n)) make.push({ name: n, type: "person" });
			break;
		case "event": {
			type = "event";
			put(f("date"), str(a, "date"));
			put(f("participants"), links("people"));
			put(f("places"), links("place"));
			if (hasRealms(env.setting)) put("moves-capital", links("capital")[0]);
			const land = str(a, "land");
			if (land && hasRealms(env.setting) && (str(a, "from") || str(a, "to"))) {
				put("transfers", ROW_FORMATS.transfers.write([{ land, from: str(a, "from"), to: str(a, "to") }]));
			}
			break;
		}
		case "place":
			type = "place";
			put(f("locatedIn"), links("in")[0]);
			put(f("founded"), str(a, "founded"));
			break;
		case "group":
			type = "culture";
			put(f("founded"), str(a, "founded"));
			put("leader", links("leader"));
			put("places", links("seat"));
			{
				// The same rule as the New note window: a realm or place it answers to is `under:`, a person is a `liege:`.
				const sup = kind === "realm" && hasRealms(env.setting) ? list(a, "superior")[0] : undefined;
				const t = sup ? env.typeOf(sup) : undefined;
				put(t === "culture" || t === "place" ? "under" : "liege", sup ? wiki(sup) : undefined);
			}
			break;
	}
	return { name: cleanName(str(a, "name")), type, folder: env.folderOf(type), fm, make, pin: id === "place" && str(a, "pin") === "yes" };
}

/** What the note will say, as lines of "key: value", for the live preview. */
export function preview(id: WizardId, a: Answers, env: WizardEnv): { file: string; lines: string[] } {
	const b = build(id, a, env);
	const lines: string[] = [];
	for (const [k, v] of Object.entries(b.fm)) {
		const key = k === "__kind" ? "kind" : k;
		if (Array.isArray(v)) lines.push(v.length === 1 ? `${key}: ${String(v[0])}` : `${key}:`, ...(v.length === 1 ? [] : v.map((x) => `  - ${String(x)}`)));
		else lines.push(`${key}: ${String(v)}`);
	}
	for (const m of b.make) lines.push(`+ new note: ${m.name}`);
	if (b.pin) lines.push("+ then pin it on the map");
	const dir = b.folder && b.folder !== "/" ? `${b.folder.replace(/\/$/, "")}/` : "";
	return { file: b.name ? `${dir}${b.name}.md` : "", lines };
}
