// WHALEBORNE — data tables. Every headline count is computed from these tables.
export const ARCHIPELAGOS = [
  { name: "Amber Reach", hue: "#e8a34c" },
  { name: "Vesper Isles", hue: "#7fb2d9" },
  { name: "Krill Shoals", hue: "#e87a8a" },
  { name: "Bellweather Chain", hue: "#8fd0a8" },
  { name: "Cinder Drift", hue: "#d97b4f" },
  { name: "Pale Meridian", hue: "#c9b8e8" },
];

// 36 islands: [name, trade good, roof colour]. Six per archipelago, in order.
export const ISLAND_TABLE = [
  ["Tallowmere", "lantern oil", "#c94f38"], ["Brinemarket", "salt & sailcloth", "#2e7f8f"],
  ["Gullspire", "message gulls", "#e0a83c"], ["Hollowbell", "bronze bells", "#7a5fb0"],
  ["Mistral Port", "wind charts", "#3f8f5f"], ["Emberfall", "forge coal", "#b03a2e"],
  ["Vesper Hollow", "night silk", "#5b6fb8"], ["Starling Roost", "star maps", "#d97b4f"],
  ["Low Lantern", "glass lenses", "#c94f8a"], ["Thistledown", "cloud wool", "#6fa84f"],
  ["Rookery Nine", "courier rooks", "#4f6f8f"], ["Pale Anchorage", "fresh water", "#8fbfc9"],
  ["Krillhaven", "whale krill", "#e87a5a"], ["Baleen Yard", "sail rigging", "#a86f3c"],
  ["Songdrift", "whale-song flutes", "#7fb069"], ["Plankton Fields", "glow plankton", "#3ca8a0"],
  ["Mother's Rest", "herb gardens", "#c95f7a"], ["Calfwater", "milk & honey", "#e8c95a"],
  ["Bellweather", "storm warnings", "#4f8fc9"], ["Anvil Skerry", "sky iron", "#8a8f98"],
  ["Chimewater", "rain chimes", "#5fb0a8"], ["Gale Observatory", "weather glass", "#b85fb0"],
  ["Ropewalk", "hemp & grapples", "#a87f4f"], ["Squallmarket", "storm salvage", "#5f7fb8"],
  ["Cinderholm", "obsidian tools", "#6f4f4f"], ["Ashen Dock", "charcoal", "#7a7a72"],
  ["Fumarole", "hot-spring salts", "#d95f3c"], ["Glassblow", "blown glass", "#7fc9c0"],
  ["Ember Orchard", "fire plums", "#c97a3c"], ["Slagwater", "copper ingots", "#b87333"],
  ["Pale Meridian", "compasses", "#9fb8d8"], ["Northlight", "aurora silk", "#6fd0b8"],
  ["Stillwater", "mirror ice", "#a8c8e8"], ["Last Bell", "funeral bells", "#8a7fb8"],
  ["Dawn Anchorage", "first-light tea", "#e8a34c"], ["Homeward", "passage home", "#c94f38"],
];

export const LANDMARK_KINDS = [
  "lighthouse", "windmill", "observatory", "waterfall shrine", "standing stones",
  "bell tower", "sky dock", "crystal arch", "hot spring", "ruined gate",
  "cloud tree", "sundial",
];

export const QUEST_KINDS = [
  { kind: "Deliver", verb: "Deliver cargo to", reward: 40 },
  { kind: "Ferry", verb: "Ferry passengers to", reward: 55 },
  { kind: "Rescue", verb: "Rescue a stranded crew at", reward: 80 },
  { kind: "Chart", verb: "Chart the winds over", reward: 35 },
  { kind: "Feed", verb: "Feed the old whale at", reward: 30 },
  { kind: "Warn", verb: "Warn of the storm at", reward: 65 },
];

export const SKY_TOOLS = [
  { key: "1", name: "Sail Rig", desc: "raise town sails: +speed" },
  { key: "2", name: "Storm Drum", desc: "drum the storm away" },
  { key: "3", name: "Anchor Cloud", desc: "brake & dock precisely" },
  { key: "4", name: "Lantern Mast", desc: "see farther, reveal route" },
  { key: "5", name: "Feed Basket", desc: "restore whale-energy" },
  { key: "6", name: "Grapple Dock", desc: "winch to nearest dock" },
];

// The 48 townsfolk who live on the whale's back: captain, crew and families.
export const CREW = [
  "Capt. Wren Halloway", "Mate Tobin Ashe", "Lookout Pip Marlow", "Cook Bess Tallow",
  "Smith Ada Anvil", "Sailmaker Juno Reed", "Doctor Silas Fen", "Bellkeeper Mara Voss",
  "Navigator Ilya North", "Harpooner-no-more Cole Brine", "Gardener Fern Holloway", "Teacher Noor Vesper",
  "Baker Otis Crumb", "Cooper Hale Barrel", "Fisher Ana Krill", "Lanterneer Ezra Glow",
  "Rigger Sam Ropewalk", "Cartographer Lia Meridian", "Whale-singer Uma Song", "Midwife Rosa Calf",
  "Carpenter Bram Timber", "Glassblower Ines Pale", "Herbalist Theo Moss", "Post-rider Kiki Gull",
  "Engineer Vera Gale", "Tinker Milo Cog", "Weaver Sanna Wool", "Chandler Rupert Wax",
  "Diver Fenna Deep", "Astronomer Cass Starling", "Brewer Hugo Amber", "Mason Petra Stone",
  "Fiddler Ari Lark", "Storyteller Old Nan Brine", "Apprentice Tam Ashe", "Apprentice Willa Reed",
  "Child Bibi Halloway", "Child Cosmo Voss", "Child Dara Fen", "Child Elif North",
  "Elder Mother Sable", "Elder Father Corin", "Goatherd Nils Thistle", "Beekeeper Hana Honey",
  "Scribe Ansel Quill", "Guard Captain Rhea Squall", "Ferryman Old Joss", "Whale-friend Little Odo",
];

export const FEATS = [
  "First Docking", "Ten Islands Visited", "All Six Archipelagos", "Storm Outrun",
  "Storm Drummed Away", "100 Cargo Delivered", "50 Passengers Ferried", "Full Town Fed",
  "Tailwind Rider", "Against the Wind", "Night Crossing", "Dawn Arrival",
  "Precision Dock", "Grapple Landing", "Lantern Route", "Krill Feast",
  "Bellweather Warning", "Rescue at Sea-of-Cloud", "Chartmaker", "Whale Whisperer",
  "No Cargo Lost", "Rich Town (1000 coin)", "Every Lighthouse Lit", "Waterfall Bath",
  "Standing Stones Sung", "Homeward Bound", "Legend of the Sky-Whale",
];

export const WORLD = { width: 6400, height: 2600 };
export const COUNTS = {
  islands: ISLAND_TABLE.length,
  landmarks: ISLAND_TABLE.length * LANDMARK_KINDS.length,
  quests: ISLAND_TABLE.length * QUEST_KINDS.length,
  tools: SKY_TOOLS.length,
  crew: CREW.length,
  feats: FEATS.length,
};
