// The showcase's words and pointers, shared by annotate.html (pictures) and video.html (the video).
// Points are in CSS pixels of the 1440 x 900 screenshots in raw/.
window.SCENES = [
	{
		shot: "quick-creator", chapter: "New in 4.6.1", file: "01-quick-creator", kicker: "New in 4.6.1",
		title: "One creator behind every +",
		line: "Every plus button opens the Quick creator, already filled in with what the button knew.",
		points: [
			{ x: 186, y: 92, label: "Big tabs", text: "The dashboard holds every view behind big tabs: Home, People, Societies, Places, Time, Library, Tools, Settings." },
			{ x: 878, y: 229, label: "New object, New creature", text: "Objects and creatures join the overview's New buttons and the command list." },
			{ x: 1410, y: 152, label: "Pick a kind or let it guess", text: "Auto reads the line; or choose event, person, realm, house, faith, language, object, creature." },
			{ x: 1010, y: 248, label: "Type one line", text: "“Henry Fitzroy, 1519, son of Henry VIII, of House of Tudor” fills the form below." },
			{ x: 1112, y: 568, label: "Number and nicknames", text: "A person can have a regnal number, like the Second, and nicknames, like the Bold. Each nickname also works as an alias." },
			{ x: 1112, y: 625, label: "Linked as you type", text: "Parents and houses become links to the notes you already have." },
		],
		// Desktop's fields start further left: the two pins move into the gap before them.
		themePoints: { desktop: { 4: { x: 1100 }, 5: { x: 1100 } } },
	},
	{
		shot: "new-note", file: "02-new-note", kicker: "New in 4.6, refined in 4.6.1",
		title: "A New note window that fits each kind",
		line: "One button per type, the kinds under it, and questions that suit the kind you picked.",
		points: [
			{ x: 438, y: 143, label: "Types", text: "Event, person, place, society, object, creature and map." },
			{ x: 440, y: 198, label: "Kinds", text: "A realm, house, people, language, faith or organisation each ask their own questions, and Custom takes any word." },
			{ x: 440, y: 343, label: "Name forms", text: "Tick the forms a name takes, like Kingdom, Empire or Republic, or write your own under Custom." },
			{ x: 440, y: 461, label: "“The” is its own tick", text: "Typing “The Kingdom of England” is read back into form and name." },
			{ x: 440, y: 494, label: "Plain name kept", text: "The bare name stays an alias, so a link to England still finds the Kingdom of England." },
			{ x: 560, y: 519, label: "Explained as you go", text: "“?” notes, hints and links into the right settings page across the window." },
		],
	},
	{
		shot: "timeline", chapter: "Your world, many views", file: "03-timeline", kicker: "Time",
		title: "Timeline",
		line: "Every dated event, lifespan and society, from millennia down to days.",
		points: [
			{ x: 305, y: 90, label: "Events and Lineage", text: "Two modes of one view; switching keeps the same years and zoom." },
			{ x: 597, y: 123, label: "One Options panel", text: "Layers, lanes, categories and arrows from cause to consequence." },
			{ x: 972, y: 448, label: "Lifespans", text: "Dashed edges mark dates that are uncertain or open." },
			{ x: 1296, y: 846, label: "Societies as bars", text: "Each bar carries its history as marks: battles, events, heirs, renamings." },
			{ x: 1303, y: 123, label: "Zoom, fit, new", text: "The same toolbar on every view; double-click empty space for an event on that date." },
		],
		// Typewriter's toolbar sits higher, so the three pins on it move up with it (checked by eye).
		themePoints: { typewriter: { 0: { y: 72 }, 1: { y: 72 }, 4: { y: 72 } } },
	},
	{
		shot: "lineage", file: "04-lineage", kicker: "Time",
		title: "Lineage of societies",
		line: "Houses, faiths and realms from founding to fall, with their lines of descent.",
		points: [
			{ x: 590, y: 238, label: "Lines of descent", text: "Branches drawn from the moment a house or realm split off." },
			{ x: 1320, y: 193, label: "Still standing", text: "Groups that still exist run to the current year and fade out." },
			{ x: 1240, y: 150, label: "Not dated yet", text: "Groups without dates are listed, not lost." },
			{ x: 650, y: 877, label: "Filter by kind", text: "Houses, faiths, languages, other societies." },
		],
		// Typewriter's wider filter buttons ran under the pin: it moves past the last one.
		themePoints: { typewriter: { 3: { x: 868 } } },
	},
	{
		shot: "calendar", file: "05-calendar", kicker: "Time",
		title: "Calendar",
		line: "Your world's calendar: months, weeks, years, moons, seasons and festivals.",
		points: [
			{ x: 1262, y: 114, label: "Go to a date", text: "Type any date, in any calendar you defined." },
			{ x: 560, y: 114, label: "Seasons", text: "Seasons, holidays, leap years and any number of moons." },
			{ x: 1130, y: 477, label: "Moon phases", text: "Each moon's phase on every day." },
			{ x: 965, y: 518, label: "Events and anniversaries", text: "Battle of Bosworth Field, 22 August 1485." },
			{ x: 1345, y: 179, label: "The day", text: "What happened, and a new event on that day in one click." },
		],
		// Typewriter's wider type: the Season chip, the moon and the day's date ran under their pins.
		themePoints: { typewriter: { 1: { x: 580 }, 2: { x: 1120 }, 4: { x: 1372 } } },
	},
	{
		shot: "family", plainShot: "theme-manuscript", file: "06-family-tree", kicker: "People",
		title: "Family tree",
		line: "Ancestors above, descendants below, every partner beside, named by the tie between them.",
		points: [
			{ x: 225, y: 69, label: "Relationships, one view", text: "Connections, Family tree and Organisation behind one mode switch." },
			{ x: 495, y: 103, label: "Add relatives by name", text: "Grow the tree by typing names; relatives without notes show as ghost cards." },
			{ x: 325, y: 341, label: "Generations", text: "Bands per generation; also fan chart, everyone related, and over time." },
			{ x: 878, y: 500, label: "Partner kinds", text: "Wife, former wife (annulled), partner: read from the tie in the note." },
			{ x: 690, y: 596, label: "Shown here in Manuscript", text: "One of ten themes; a theme restyles only UniverseView, not the rest of Obsidian." },
		],
	},
	{
		shot: "inspector", file: "07-inspector", kicker: "People",
		title: "Inspector",
		line: "One side panel for the note you are on, in any view: read it, edit it, follow its links.",
		points: [
			{ x: 1190, y: 63, label: "Who and when", text: "Kind, dates and age at death, and where the note lives." },
			{ x: 1395, y: 224, label: "Tabs", text: "About, the person's own page, their timeline, links, and the note itself." },
			{ x: 1392, y: 296, label: "A life at a glance", text: "Their span with their events marked along it." },
			{ x: 1130, y: 344, label: "“?” on every section", text: "Explanations where you need them." },
			{ x: 1290, y: 492, label: "Ties, worked out", text: "Partners in order with how each ended; siblings and children inferred, never typed twice." },
		],
		// Woodcut's serif name is wider: the pin moves off its last letter.
		themePoints: { woodcut: { 0: { x: 1215 } } },
	},
	{
		shot: "network", file: "08-connections", kicker: "People",
		title: "Connections",
		line: "A live graph of people, societies, places and events, with a time slider.",
		points: [
			{ x: 425, y: 122, label: "Time slider", text: "Play history forward and see who was alive and allied when." },
			{ x: 835, y: 88, label: "Focus", text: "One note and a number of steps out." },
			{ x: 1109, y: 88, label: "Types on and off", text: "People, societies, places, events, objects and creatures." },
			{ x: 760, y: 170, label: "Drag to tie", text: "Drag between two notes to link them; notes you drag stay put." },
		],
	},
	{
		shot: "map", file: "09-map", kicker: "Places",
		title: "Map",
		line: "The real world or your own image maps, with territories, journeys, wars and a time slider.",
		points: [
			{ x: 640, y: 403, label: "An object's journey", text: "The Bosworth Crown traced through the hands and places that held it." },
			{ x: 552, y: 222, label: "Battles", text: "Crossed swords in the winner's colour, joined in order as their war's campaign." },
			{ x: 724, y: 88, label: "Play through time", text: "The slider filters pins, borders and occupations by date." },
			{ x: 780, y: 548, label: "Grouped pins", text: "Pins gather with a count and split as you zoom in." },
			{ x: 410, y: 850, label: "Realms legend", text: "Colour lands by realm, title, house, culture or faith." },
		],
	},
	{
		shot: "library", file: "10-library", kicker: "Library",
		title: "Library",
		line: "Every folder and note, with counts, checks and details you edit in place.",
		points: [
			{ x: 1325, y: 114, label: "The world in numbers", text: "Counts for every type and kind, and problems found." },
			{ x: 570, y: 199, label: "File tree", text: "Coloured counts per type; the same tree is the sidebar Files panel." },
			{ x: 840, y: 226, label: "Data checks", text: "Dates, families and links checked, with one-click fixes." },
			{ x: 730, y: 572, label: "How complete", text: "What is still missing, and where." },
		],
		// Neon lays the Library out differently: each pin moves beside its panel (all checked by eye).
		themePoints: { neon: { 0: { x: 1345 }, 1: { x: 330, y: 395 }, 2: { x: 731, y: 215 }, 3: { x: 731, y: 525 } } },
	},
	{
		shot: "table", file: "11-table", kicker: "Library",
		title: "Table",
		line: "Any kind of note as a spreadsheet you edit in place.",
		points: [
			{ x: 610, y: 69, label: "One kind at a time", text: "People, places, events, societies, objects or creatures." },
			{ x: 425, y: 108, label: "Click a cell to change it", text: "The change is written back to the note's properties, and can be undone." },
			{ x: 1080, y: 143, label: "Read from your notes", text: "Societies, parents and partners come from the links already in each note." },
			{ x: 1305, y: 90, label: "Columns", text: "Choose which properties to show." },
		],
		themePoints: { neon: { 1: { x: 445 }, 2: { x: 1058 } } },
	},
	{
		chapter: "Make it yours", shot: "opt-timeline", file: "12-view-options", kicker: "Make it yours",
		title: "Every view has its Options",
		line: "One Options button per view, built for that view, with a “?” on every choice.",
		points: [
			{ x: 592, y: 44, label: "The Options button", text: "How the view is drawn lives here, so the toolbar stays short." },
			{ x: 560, y: 109, label: "Lanes and importance", text: "Group the timeline's lanes by category, society, place or person, and hide the minor events." },
			{ x: 560, y: 187, label: "Only in a place", text: "Narrow the timeline to one place and everything inside it." },
			{ x: 560, y: 289, label: "History as one person knew it", text: "Fog of war: show only what one character could have known." },
			{ x: 560, y: 323, label: "More settings for this view", text: "Every panel ends with a link to the settings page it belongs to." },
		],
	},
	{
		shot: "opt-family", file: "13-card-styles", kicker: "Make it yours",
		title: "Card styles and lines",
		line: "The family tree's own Options: shown here with Portrait cards.",
		points: [
			{ x: 930, y: 218, label: "Card style", text: "Cards, Compact, Portrait or Chart: the layout resizes to fit the style." },
			{ x: 930, y: 293, label: "Lines", text: "Rounded, square or curved lines between parents and children." },
			{ x: 930, y: 329, label: "Relationships on cards", text: "Labels such as Father, Sister or Former wife above each card." },
			{ x: 930, y: 401, label: "How are two people related?", text: "Names the relationship between any two people and shows the path." },
		],
		// Glass's Options panel sits further left, so its labels ran under the pins.
		themePoints: { glass: { 0: { x: 918 }, 1: { x: 918 }, 2: { x: 918 }, 3: { x: 934 } } },
	},
	{
		shot: "opt-map", file: "14-map-options", kicker: "Make it yours",
		title: "Map modes and layers",
		line: "Choose what the map colours and what it shows.",
		points: [
			{ x: 962, y: 166, label: "Map mode", text: "Colour the lands by realm, title, ruling house, culture or faith, or show the bare terrain." },
			{ x: 962, y: 200, label: "Map style", text: "Strategy or Atlas here; whole looks such as Old atlas or Hand-drawn fantasy are in Settings." },
			{ x: 962, y: 264, label: "Colours", text: "Pins by realm, realms in their own colours, tiers by zoom." },
			{ x: 962, y: 367, label: "Show on the map", text: "Places, names, territories, tiers, routes, campaigns, and an event heat map." },
		],
		themePoints: { glass: { 0: { x: 948 }, 1: { x: 948 }, 2: { x: 948 }, 3: { x: 948 } } },
	},
	{
		shot: "set-modules", file: "15-modules", kicker: "Make it yours",
		title: "Only what you use",
		line: "Switch off any part of UniverseView. Your notes aren't touched.",
		points: [
			{ x: 1022, y: 79, label: "Modules", text: "A module you switch off leaves the dashboard, the ribbon and the actions list." },
			{ x: 510, y: 177, label: "One switch each", text: "Every view and every group of tools, under the big tab it belongs to." },
			{ x: 665, y: 112, label: "Back to the defaults", text: "Reset the tab order, every view's options, or every page's cards." },
		],
	},
	{
		shot: "set-theme", file: "16-themes", kicker: "Make it yours",
		title: "Ten themes",
		line: "Ten themes, each shown as a live card, from plain to paper and ink.",
		points: [
			{ x: 968, y: 106, label: "Restyles only UniverseView", text: "Its views, boards, embeds and cards change; the rest of Obsidian keeps your theme." },
			{ x: 500, y: 313, label: "Plain", text: "Obsidian: follows your Obsidian theme and accent, light or dark." },
			{ x: 432, y: 504, label: "Paper and ink", text: "Archive, Scholar, Manuscript, Notebook, Journal, Typewriter and more, each for a kind of world." },
		],
	},
	{
		shot: "set-buttons", file: "17-build-a-look", kicker: "Make it yours",
		title: "Build your own look",
		line: "Mix and match the parts of any theme into a look of your own.",
		points: [
			{ x: 404, y: 100, label: "Buttons", text: "Quiet, outlined, filled, pill, stamp, glow, ruled, bracket, glass, pixel and more." },
			{ x: 1152, y: 155, label: "Live previews", text: "Every choice is drawn as it will look, before you pick it." },
			{ x: 385, y: 557, label: "Tabs", text: "Underline, folder tab, segmented, block, pills, arrow-ended tags…" },
			{ x: 395, y: 893, label: "And more below", text: "Edges, icons, headings, fonts, roundness, surface, motion and sounds; then copy the whole look into another vault." },
		],
	},
	{
		shot: "theme-cosmos", file: "18-cosmos", kicker: "Make it yours",
		title: "Themes, animations and sounds",
		line: "Cosmos shown. Every view follows Obsidian's light or dark mode; animations and sounds are a switch each.",
		points: [
			{ x: 475, y: 23, label: "Its own type and tabs", text: "Each theme brings buttons, tabs, edges, icons and headings." },
			{ x: 792, y: 443, label: "Glow and star field", text: "Light and dark variants; Cosmos is always dark." },
		],
	},
	{
		shot: "set-time", file: "19-calendars", kicker: "Make it yours",
		title: "Your own calendars",
		line: "The Gregorian calendar, or any calendar your world uses.",
		points: [
			{ x: 300, y: 286, label: "Default calendar", text: "A note uses its own calendar: property, then its folder's, then this one." },
			{ x: 300, y: 338, label: "Calendar by folder", text: "Give each world or era its own calendar." },
			{ x: 300, y: 465, label: "Open spans", text: "Groups still standing and people still alive run to the current year." },
			{ x: 300, y: 652, label: "Add a calendar", text: "Start from a shape, then rename the months and days to suit your world." },
		],
	},
	{
		shot: "set-maps", file: "20-kinds-of-place", kicker: "Make it yours",
		title: "Maps and kinds of place",
		line: "Your own map tiles, and a look for every kind of place.",
		points: [
			{ x: 300, y: 199, label: "Tile server", text: "OpenStreetMap by default; fictional worlds use their own image maps." },
			{ x: 300, y: 377, label: "Pin colours", text: "What a pin's colour means by default; each map can switch it." },
			{ x: 300, y: 582, label: "Kinds of place", text: "City, town, village…: a colour, icon, pin size and layer for each kind." },
			{ x: 500, y: 871, label: "Add your own", text: "Add any kind of place your world needs." },
		],
		themePoints: { glass: { 3: { x: 520 } } },
	},
	// ---- More of the plugin (no numbered points: the caption carries them) ----
	{ shot: "overview", file: "overview", kicker: "Home", title: "Your world at a glance", line: "Key events, houses, people and places, recent edits, and a New button for every kind of note.", points: [] },
	{ shot: "board", file: "board", kicker: "Home", title: "Boards", line: "Your own arrangement of timelines, maps, trees and lists. Drag, resize, link them, or start from a template.", points: [] },
	{ shot: "stats", file: "statistics", kicker: "Home", title: "Statistics", line: "People alive over time, the balance of groups, lifespans and the most common names.", points: [] },
	{ shot: "houses", file: "houses", kicker: "Societies", title: "Houses over time", line: "Houses and dynasties as bands across the generations, with who belonged when.", points: [] },
	{ shot: "tools", file: "tools", kicker: "Tools", title: "Tools", line: "Write, ask, check, tidy and share: name and story ideas, lines of succession, data checks, tag clean-up, website, world book and GEDCOM export.", points: [] },
	{ shot: "check-data", file: "check-data", kicker: "Tools", title: "Data checks that fix", line: "Links to notes that don't exist yet, dates that disagree, people in two places at once, each with a one-click fix.", points: [] },
	{ shot: "files-panel", file: "files-panel", kicker: "Library", title: "Files panel", line: "The Library's tree in Obsidian's sidebar, with counts and colours by type, realm and tier.", points: [] },
	{ shot: "today", file: "today", kicker: "Home", title: "Today in your world", line: "Pick a day as your world's today, and see who rules, what just happened and what's coming.", points: [] },
	{
		shot: "embeds", file: "embeds", kicker: "Writing notes", title: "Views inside your notes",
		line: "Put a timeline, family tree, map or lineage inside any note with a short code block.",
		points: [
			{ x: 500, y: 112, label: "One code block", text: "universeview-timeline, -family, -map or -lineage, with the same options as the views." },
			{ x: 500, y: 458, label: "Always up to date", text: "Edit any note and every view inside your notes redraws." },
		],
	},
	{ shot: "dark", file: "dark-mode", kicker: "Make it yours", title: "Light and dark", line: "Every view follows Obsidian's light or dark mode.", points: [] },
];

// Live clips: recorded from the running plugin by record.mjs (frames in raw/clips/<clip>/).
// `notes` appear at `at` seconds into the clip and stay until the next one. Time them against the clip the video
// plays (the themed one, raw/clips/<theme>--<clip>/, whose clicks come 0.3 to 2 s later than the default's): the
// video holds a clip's first frame under its opening card until the first note is due, so set that one to the
// moment its action starts.
window.CLIP_SCENES = [
	{ clip: "tour-tabs", pad: 3.347, kicker: "Find your way", title: "One dashboard", line: "Every view lives behind big tabs down the side, in one Obsidian tab.", notes: [
		{ at: 3.1, label: "Big tabs", text: "Home, People, Societies, Places, Time, Library, Tools and Settings." },
		{ at: 13, label: "Small tabs", text: "Each big tab holds its views along the top; any view can also open in its own tab." },
	] },
	{ clip: "timeline-zoom", kicker: "Time", title: "Zoom through time", line: "From centuries down to days and back, live.", notes: [
		{ at: 0.5, label: "Scroll to zoom", text: "Rows stay where they are however far you zoom." },
		{ at: 5.5, label: "Drag to pan", text: "Move along the years." },
		{ at: 11, label: "Into Lineage", text: "The same years, now as lines of descent." },
	] },
	{ clip: "calendar", kicker: "Time", title: "Go to a date", line: "Type any date in any calendar, and the calendar jumps there.", notes: [
		{ at: 4, label: "22 August 1485", text: "The Battle of Bosworth Field, with that day's moon." },
	] },
	// The clip's pointer steers clear of some Options rows. The refit-every-frame it avoided came from the harness
	// (an `[aria-label]:hover { position: relative }` rule in dev/harness.html, removed for 5.0), not the plugin.
	{ clip: "family-styles", pad: 0.462, kicker: "People", title: "Card styles, live", line: "Pick a style and watch the tree redraw.", notes: [
		{ at: 8, label: "One click, a new layout", text: "The tree resizes to fit each card style." },
	] },
	{ clip: "connections", pad: 0.312, kicker: "People", title: "A living graph", line: "Notes settle into place, and stay where you put them.", notes: [
		// The themed take starts already settled, so there is no "Settling" note: the first one meets the hover.
		{ at: 6.5, label: "Drag and hover", text: "Drag a note to move it; its hover card shows family, dates and places." },
	] },
	{ clip: "how-related", pad: -0.018, kicker: "People", title: "How are they related?", line: "Pick any two people and UniverseView names the relationship and shows the path.", notes: [
		{ at: 12.8, label: "Arthur Tudor is Elizabeth I's uncle", text: "Through Henry VII and Henry VIII." },
	] },
	{ clip: "map-play", kicker: "Places", title: "Play history on the map", line: "The time slider runs through the years: pins, borders, battles and journeys appear as they happened.", notes: [
		{ at: 3, label: "Play", text: "Watch the dates move, or drag the slider yourself." },
	] },
	{ clip: "themes", kicker: "Make it yours", title: "Switch themes, live", line: "Each brings its own type, buttons, tabs and edges.", notes: [
		{ at: 3.5, label: "Manuscript, Journal, Typewriter, Scholar", text: "Four of the ten, one click each." },
	] },
	{ clip: "v461-quick-creator", kicker: "New in 4.6.1", title: "One line, a whole note", line: "Click New person, type one line, and the Quick creator fills in the form.", notes: [
		{ at: 2.5, label: "Every + opens the Quick creator", text: "Already filled in with what the button knew." },
		{ at: 6, label: "Type naturally", text: "Name, year, parents and house, read as you type." },
		{ at: 14, label: "Nicknames", text: "New in 4.6.1, with Number; a nickname is also an alias." },
	] },
	{ clip: "v461-creature", pad: 0.161, kicker: "New in 4.6.1", title: "Objects and creatures", line: "Start a line with the word creature or object, and the Quick creator switches to that type.", notes: [
		{ at: 2.5, label: "creature: Wyvern, found in Wales", text: "Names with a sword, crown or dragon in them are recognised too." },
	] },
	{ clip: "v461-name-forms", kicker: "New in 4.6.1", title: "Name forms you can tick", line: "Pick Realm, type the name, then tick a form; “The” is its own tick, and Custom… takes your own.", notes: [
		{ at: 2.5, label: "Type the plain name", text: "England." },
		{ at: 7, label: "Kingdom of …", text: "Forms are grouped by what they do." },
		{ at: 10, label: "The …", text: "The Kingdom of England; the plain name stays an alias." },
		{ at: 13, label: "Custom…", text: "Write your own form, kept for next time." },
	] },
];

// ---- 6.0 -------------------------------------------------------------------------------------------------------
window.SCENES.push(
	{
		shot: "v600-ties", file: "01-v600-ties", kicker: "New in 6.0", title: "Ties you can see",
		line: "Rest the pointer on a person, realm, battle or place and see what it is tied to.",
		points: [
			{ x: 751, y: 530, label: "Rest on anyone", text: "Family, allies, enemies, nation and house light up, each kind in its own colour." },
			{ x: 615, y: 862, label: "A key, and what is off screen", text: "The key counts each kind and names what this view does not show." },
		],
	},
	{
		shot: "v600-preview", file: "02-v600-preview", kicker: "New in 6.0", title: "Preview as players",
		line: "One switch shows only what your players know.",
		points: [
			{ x: 390, y: 130, label: "Always marked", text: "A strip and a candle-lit edge say you are previewing." },
			{ x: 1365, y: 130, label: "Stop", text: "One click brings everything back." },
		],
	},
	{
		shot: "v600-files", file: "03-v600-files", kicker: "New in 6.0", title: "Ties down the side",
		line: "In the Files panel each kind of tie gets its own rail beside the names.",
		points: [
			{ x: 1180, y: 554, label: "From the name you rest on", text: "Rails run to every note it is tied to, with a tag on each row." },
			{ x: 1101, y: 215, label: "Closed folders count", text: "A folder that is shut says how many are inside." },
		],
	},
	{
		shot: "v600-plot", file: "04-v600-plot", kicker: "New in 6.0", title: "A plot grid",
		line: "Chapters down the side, plotlines across. Drag a scene and its note is updated.",
		points: [],
	},
	{
		shot: "v600-hex", file: "05-v600-hex", kicker: "New in 6.0", title: "Hexes on your own maps",
		line: "Set a grid and a scale, measure a line, and read hexes and travel days.",
		points: [],
	},
);
