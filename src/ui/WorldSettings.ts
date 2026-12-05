import { Modal, Notice, Setting } from "obsidian";
import type UniverseViewPlugin from "../main";
import { formatDay } from "../dates/parser";
import { REL_KINDS, presetKinds } from "../index/relkinds";
import { SPEED_KM } from "../render/travel";
import { el } from "../render/common";
import { DEFAULT_TIER_NAMES, TIER_NAME_PRESETS, pluralOf, tierPresetOf, type TierName } from "../index/realms";
import { builtInWords, WORD_OVERRIDES } from "../index/worldsetting";
import { writePrefs } from "../index/worldprefs";
import { settingGallery } from "./worldsettingui";

const MODES: [string, string][] = [["foot", "On foot"], ["horse", "By horse"], ["wagon", "By wagon"], ["boat", "By river boat"], ["ship", "By ship"]];

/**
 * A world's settings with proper controls: its calendar, today's date, main map, travel speeds,
 * how its houses inherit and which relationships new notes start with. Saved in the world note
 * (made when the world doesn't have one), where they can also be edited as properties.
 */
export class WorldSettingsModal extends Modal {
	constructor(private plugin: UniverseViewPlugin, private folder: string) {
		super(plugin.app);
	}

	onOpen() {
		const p = this.plugin;
		const idx = p.index;
		const folder = this.folder;
		const world = idx.worlds.get(folder);
		this.containerEl.addClass("universeview-scope-host");
		this.modalEl.addClass("universeview-scope", "universeview-tool-modal");
		this.titleEl.setText(`World settings: ${folder || this.app.vault.getName()}`);
		const box = this.contentEl;
		el("div", { cls: "setting-item-description", text: world ? `Saved in ${world.path}.` : "Saving makes a world note for this folder; these settings then apply to every note in it." }, box);
		const v = {
			calendar: world?.calendar ?? idx.calendarFor(folder),
			today: world?.today ?? "",
			map: world?.map ?? "",
			travel: { ...Object.fromEntries(MODES.map(([k]) => [k, SPEED_KM[k]])), ...(world?.travel ?? {}) } as Record<string, number>,
			succession: world?.succession ?? p.settings.successionRule,
			person: new Set(presetKinds("person", world?.presets.person || p.settings.relationPresets.person)),
			culture: new Set(presetKinds("culture", world?.presets.culture || p.settings.relationPresets.culture)),
		};
		if (!world?.today) {
			const t = p.todayFor(folder, v.calendar);
			if (t !== undefined) v.today = formatDay(t, p.calendars.get(v.calendar));
		}

		new Setting(box).setName("Calendar").addDropdown((d) => {
			for (const c of p.calendars.all()) d.addOption(c.id, c.name);
			d.setValue(v.calendar).onChange((x) => {
				v.calendar = x;
				check();
			});
		});
		const todaySetting = new Setting(box).setName("Today in the world").setDesc("The calendar's today, and where open spans end.");
		let check = () => {};
		todaySetting.addText((t) => {
			t.setPlaceholder("E.g. 16 Highsun se 3").setValue(v.today);
			check = () => {
				const d = v.today.trim() ? p.parseDate(v.today, v.calendar) : null;
				todaySetting.setDesc(!v.today.trim() ? "The calendar's today, and where open spans end." : d ? `= ${formatDay(d.start, p.calendars.get(v.calendar))}` : "This calendar can't read that date");
				todaySetting.descEl.toggleClass("mod-warning", !!v.today.trim() && !d);
			};
			t.onChange((x) => {
				v.today = x;
				check();
			});
			check();
		});
		const maps = idx.all("map").filter((m) => !folder || m.path.startsWith(folder + "/"));
		new Setting(box).setName("Main map").setDesc("Opens first in the map view for this world").addDropdown((d) => {
			d.addOption("", "(None)");
			for (const m of maps) d.addOption(m.name, m.name);
			d.setValue(v.map).onChange((x) => (v.map = x));
		});

		// What a world can decide for itself. Left on "Use the vault's", the world note says nothing and the vault's value applies.
		const vault = p.settings;
		const own = { setting: world?.prefs.setting !== undefined, tiers: world?.prefs.tierNames !== undefined, words: world?.prefs.wordOverrides !== undefined };
		const pr = {
			setting: world?.prefs.setting ?? vault.worldSetting ?? "medieval",
			tiers: structuredClone<Record<string, TierName>>(world?.prefs.tierNames ?? vault.tierNames ?? {}),
			words: { ...(world?.prefs.wordOverrides ?? vault.wordOverrides ?? {}) } as Record<string, string>,
		};
		const choice = (title: string, desc: string, key: keyof typeof own, draw: (body: HTMLElement) => void) => {
			el("h4", { text: title }, box);
			const body = el("div", {}, box);
			const paint = () => {
				body.empty();
				new Setting(body).setName("Use the vault's").setDesc(desc).addToggle((t) => t.setValue(!own[key]).onChange((v) => {
					own[key] = !v;
					paint();
				}));
				if (own[key]) draw(el("div", {}, body));
			};
			paint();
		};
		choice("Story setting", "Words, defaults and kinds of place for notes in this world.", "setting", (b) => {
			const draw = () => {
				b.empty();
				settingGallery(b, pr.setting, (id) => {
					pr.setting = id;
					draw();
				});
			};
			draw();
		});
		choice("Size names", "What this world calls each size of land.", "tiers", (b) => {
			const draw = () => {
				b.empty();
				new Setting(b).setName("Start from").addDropdown((d) => {
					for (const [id, label] of TIER_NAME_PRESETS) d.addOption(id, label);
					d.addOption("own", "Your own names");
					d.setValue(tierPresetOf(pr.tiers) ?? "own").onChange((v) => {
						const preset = TIER_NAME_PRESETS.find(([id]) => id === v)?.[2];
						if (preset) pr.tiers = structuredClone(preset);
						draw();
					});
				});
				const rows = el("div", { cls: "uv-tier-names" }, b);
				for (const t of [1, 2, 3, 4, 5, 6]) {
					const [one, many] = DEFAULT_TIER_NAMES[t];
					const row = pr.tiers[t];
					new Setting(rows).setName(`Level ${t}`).setClass("uv-tier-name-row")
						.addText((x) => {
							x.setPlaceholder(one).setValue(row?.one ?? "");
							x.inputEl.setAttr("aria-label", `Level ${t}, one`);
							x.onChange((v) => {
								const next = { ...(pr.tiers[t] ?? { one: "" }), one: v.trim() };
								if (next.one) pr.tiers[t] = next;
								else delete pr.tiers[t];
							});
						})
						.addText((x) => {
							x.setPlaceholder(row?.one ? pluralOf(row.one) : many).setValue(row?.many ?? "");
							x.inputEl.setAttr("aria-label", `Level ${t}, many`);
							x.onChange((v) => {
								if (pr.tiers[t]) pr.tiers[t] = { ...pr.tiers[t], many: v.trim() };
							});
						});
				}
			};
			draw();
		});
		choice("Words of your own", "Rename a word of the setting for this world only. Leave a box empty to keep the setting's word.", "words", (b) => {
			const base = builtInWords(pr.setting);
			const rows = el("div", { cls: "uv-tier-names" }, b);
			for (const [key, label] of WORD_OVERRIDES) {
				new Setting(rows).setName(label).setClass("uv-tier-name-row").addText((x) => {
					x.setPlaceholder(base[key]).setValue(pr.words[key] ?? "");
					x.inputEl.setAttr("aria-label", `Word for ${label}`);
					x.onChange((v) => {
						if (v.trim()) pr.words[key] = v.trim();
						else delete pr.words[key];
					});
				});
			}
		});

		el("h4", { text: "Travel speeds (km a day)" }, box);
		el("div", { cls: "setting-item-description", text: "Used for journeys, travel times and the rings of how far you get in a day." }, box);
		const speeds = el("div", { cls: "universeview-world-speeds" }, box);
		for (const [k, label] of MODES) {
			const cell = el("label", { cls: "universeview-world-speed" }, speeds);
			el("span", { text: label }, cell);
			const input = el("input", { attr: { type: "number", min: "1", step: "1" } }, cell);
			input.value = String(v.travel[k] ?? "");
			input.addEventListener("change", () => (v.travel[k] = Number(input.value) || SPEED_KM[k]));
		}

		new Setting(box).setName("Succession").setDesc("How houses here inherit, unless a group sets its own").addDropdown((d) => d.addOptions({ absolute: "Eldest child first", "male-preference": "Sons before daughters", agnatic: "Sons only, through sons" }).setValue(v.succession).onChange((x) => (v.succession = x as typeof v.succession)));

		for (const [type, label] of [["person", "New people start with"], ["culture", "New groups start with"]] as const) {
			el("h4", { text: label }, box);
			const grid = el("div", { cls: "universeview-world-kinds" }, box);
			for (const k of REL_KINDS.filter((x) => x.on.includes(type))) {
				const l = el("label", { cls: "universeview-world-kind", attr: { title: k.desc } }, grid);
				const cb = el("input", { attr: { type: "checkbox" } }, l);
				cb.checked = v[type].has(k.key);
				cb.addEventListener("change", () => (cb.checked ? v[type].add(k.key) : v[type].delete(k.key)));
				el("span", { text: k.label }, l);
			}
		}

		new Setting(box)
			.addButton((b) => b.setButtonText("Open the world note").onClick(() => {
				this.close();
				void p.openWorldNote(folder);
			}))
			.addButton((b) => b.setButtonText("Save").setCta().onClick(async () => {
				const file = await p.ensureWorldNote(folder);
				await p.editFrontmatter(file, (f) => {
					f.type = f.type ?? "world";
					f.calendar = v.calendar;
					if (v.today.trim()) f.today = v.today.trim();
					else delete f.today;
					if (v.map) f.map = `[[${v.map}]]`;
					else delete f.map;
					f.travel = MODES.map(([k]) => `${k} ${Math.round(v.travel[k] ?? SPEED_KM[k])}`).join(", ");
					f.succession = v.succession;
					f["person-relations"] = REL_KINDS.filter((k) => v.person.has(k.key)).map((k) => k.key).join(", ");
					f["group-relations"] = REL_KINDS.filter((k) => v.culture.has(k.key)).map((k) => k.key).join(", ");
					// What stays on "Use the vault's" is left off the note; tabs and map look are kept as the note has them.
					writePrefs(f, { setting: own.setting ? pr.setting : undefined, tierNames: own.tiers ? pr.tiers : undefined, wordOverrides: own.words ? pr.words : undefined, tabsOff: world?.prefs.tabsOff, mapLook: world?.prefs.mapLook });
				}, `World settings for ${folder || "the vault"}`);
				new Notice("Saved the world settings.");
				this.close();
			}));
	}

	onClose() {
		this.contentEl.empty();
	}
}
