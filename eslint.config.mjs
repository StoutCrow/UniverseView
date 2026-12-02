// Obsidian's own review rules (the ones the community directory checks with), run with `npm run lint`.
import { defineConfig } from "eslint/config";
import obsidianmd from "eslint-plugin-obsidianmd";
import { DEFAULT_BRANDS } from "./node_modules/eslint-plugin-obsidianmd/dist/lib/rules/ui/brands.js";

export default defineConfig([
	{ ignores: ["main.js", "node_modules/**", "dev/**", "example-vault/**", "scripts/**", "*.mjs"] },
	...obsidianmd.configs.recommended,
	// The plugin's own name keeps its capitals in sentence-case text.
	{
		rules: {
			"obsidianmd/ui/sentence-case": ["warn", { enforceCamelCaseLower: true, brands: [...DEFAULT_BRANDS, "UniverseView"], ignoreRegex: ["the Bold|Bold, Red"] }],
			// The English translation file (src/i18n/en.ts) too, where the tag scheme's tags (#Place_County) keep their capitals.
			"obsidianmd/ui/sentence-case-locale-module": ["warn", { brands: [...DEFAULT_BRANDS, "UniverseView", "Templater", "Dataview"], ignoreRegex: ["#[A-Z]\\w*", "James II", "House Whitmore", "Whitmore", "People/", "Los Angeles County", "California"] }],
		},
	},
	// The directory review reports these; the recommended set here does not.
	{ rules: { "@typescript-eslint/no-unnecessary-type-assertion": "warn" } },
	{
		languageOptions: {
			parserOptions: {
				projectService: {
					allowDefaultProject: ["eslint.config.*"],
				},
			},
		},
	},
]);
