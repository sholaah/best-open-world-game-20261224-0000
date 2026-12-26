// DAWNWALKER — data tables. Every headline count is computed from these
// tables at runtime, never typed into the HUD by hand.

export const WORLD = { w: 4800, h: 3600, name: "Noctara, the night-locked continent" };

// 24 towns. x/y are world units. `trade` flavours the quest text, `roof`
// tints the town so each place reads differently on the horizon.
export const TOWNS = [
  { name: "Emberwick",   x: 1150, y: 1750, biome: "pine",   trade: "charcoal and pine resin", roof: "#b4552d" },
  { name: "Mirelune",    x: 3000, y: 1500, biome: "delta",  trade: "river glass and eels",    roof: "#2d6f8e" },
  { name: "Frosthaven",  x: 560,  y: 620,  biome: "frost",  trade: "salt and dried fish",     roof: "#5b7fa6" },
  { name: "Thornbury",   x: 1500, y: 700,  biome: "pine",   trade: "honey and bow-wood",      roof: "#7a5c2e" },
  { name: "Cinderford",  x: 2450, y: 620,  biome: "ash",    trade: "iron from cold forges",   roof: "#8e3b2d" },
  { name: "Galeport",    x: 3600, y: 560,  biome: "delta",  trade: "sails and storm charts",  roof: "#2e7d6b" },
  { name: "Aurorafell",  x: 4450, y: 720,  biome: "frost",  trade: "aurora silk",             roof: "#6b5b9e" },
  { name: "Bramblewick", x: 700,  y: 1250, biome: "pine",   trade: "berry wine",              roof: "#8e2d5b" },
  { name: "Stonehollow", x: 1950, y: 1150, biome: "mountain", trade: "cut stone and bells",   roof: "#6e6259" },
  { name: "Vesperine",   x: 3950, y: 1250, biome: "delta",  trade: "lantern oil",             roof: "#c9862b" },
  { name: "Duskhaven",   x: 4500, y: 1650, biome: "frost",  trade: "whalebone and amber",     roof: "#3d5a80" },
  { name: "Aldermere",   x: 620,  y: 2350, biome: "pine",   trade: "timber and tar",          roof: "#4a7c3a" },
  { name: "Sablecross",  x: 1600, y: 2450, biome: "ash",    trade: "black-glass beads",       roof: "#44403c" },
  { name: "Lakeshore",   x: 3150, y: 2350, biome: "frost",  trade: "ice-sail canvas",         roof: "#2d8e8e" },
  { name: "Rimegate",    x: 4250, y: 2400, biome: "mountain", trade: "gate tolls and rope",   roof: "#7d8590" },
  { name: "Willowshade", x: 950,  y: 3050, biome: "delta",  trade: "willow baskets",          roof: "#5b8e3a" },
  { name: "Ashenmoor",   x: 2050, y: 3050, biome: "ash",    trade: "ash soap and pumice",     roof: "#9e6b4a" },
  { name: "Starfall",    x: 2950, y: 3150, biome: "mountain", trade: "fallen-star iron",      roof: "#5b4a9e" },
  { name: "Nightmarket", x: 3900, y: 3100, biome: "delta",  trade: "everything, after dark",  roof: "#9e2d4a" },
  { name: "Glimmerdeep", x: 4550, y: 3150, biome: "frost",  trade: "deep-ice crystals",       roof: "#3a9ead" },
  { name: "Hearthside",  x: 1250, y: 2050, biome: "pine",   trade: "bread ovens, always lit", roof: "#c96a2b" },
  { name: "Coldwater",   x: 2300, y: 1950, biome: "delta",  trade: "millstones and trout",    roof: "#2d5b8e" },
  { name: "Emberfall",   x: 3450, y: 1850, biome: "ash",    trade: "ember-glass lamps",       roof: "#b43a2d" },
  { name: "Lastlight",   x: 4600, y: 2050, biome: "mountain", trade: "the last lighthouse oil", roof: "#d9a441" },
];

// 12 landmark kinds; each town anchors one of each kind in its hinterland,
// so the continent holds 24 x 12 = 288 named places to find.
export const LANDMARK_KINDS = [
  { kind: "lighthouse",    label: "Lighthouse",     glyph: "tower-light" },
  { kind: "clocktower",    label: "Clocktower",     glyph: "tower-clock" },
  { kind: "windmill",      label: "Windmill",       glyph: "mill" },
  { kind: "observatory",   label: "Observatory",    glyph: "dome" },
  { kind: "frozen-falls",  label: "Frozen Falls",   glyph: "falls" },
  { kind: "standing-stones", label: "Standing Stones", glyph: "stones" },
  { kind: "bell-shrine",   label: "Bell Shrine",    glyph: "shrine" },
  { kind: "sun-dial",      label: "Giant Sundial",  glyph: "dial" },
  { kind: "watchtower",    label: "Watchtower",     glyph: "watch" },
  { kind: "hot-spring",    label: "Hot Spring",     glyph: "spring" },
  { kind: "ruined-arch",   label: "Ruined Arch",    glyph: "arch" },
  { kind: "dawn-tree",     label: "Dawn Tree",      glyph: "tree" },
];

// 6 errand kinds; every town offers all six over a full playthrough,
// so 24 x 6 = 144 quests.
export const QUEST_KINDS = [
  { kind: "carry-dawn",  verb: "Carry dawn to",      reward: 30 },
  { kind: "ring-bell",   verb: "Ring the dawn bell of", reward: 18 },
  { kind: "light-lamps", verb: "Light the street lamps of", reward: 14 },
  { kind: "deliver-seed", verb: "Deliver sun-seed to", reward: 22 },
  { kind: "melt-gate",   verb: "Melt the frost gate of", reward: 26 },
  { kind: "wake-keeper", verb: "Wake the keeper of", reward: 20 },
];

// 36 named dawn-keepers who speak when their town wakes.
export const KEEPERS = [
  "Maera the Bellkeeper", "Old Tam Wick", "Sister Lumen", "Bram Ashdown",
  "Ysolde Fen", "Petyr Coldhands", "Mother Vesper", "Juno Skerry",
  "Halvar Rime", "Odette Lantern", "Casimir Vale", "Runa Embers",
  "Tobias Mire", "Auntie Solace", "Fenwick Dusk", "Isolde Marrow",
  "Garran Thistledown", "Priya Dawnwatch", "Elowen Hart", "Silas Quill",
  "Maren Tidecaller", "Bodo Frostbeard", "Livia Sunward", "Amos Hearth",
  "Nyx Underhill", "Rowan Cinder", "Sable Meridian", "Tilda Grouse",
  "Orin Starfall", "Vera Nightingale", "Hollis Brandt", "Ines Auriga",
  "Corin Ashvale", "Mira Solstice", "Edmund Wakefield", "Sanna Lightfoot",
];

export const KEEPER_LINES = [
  "Is that… morning? I had forgotten the colour of it.",
  "The bell! Ring it twice — once for the night, once for you.",
  "Warm bread, warm windows. You carried all that in one orb?",
  "We kept the hearth lit for a hundred years. Worth it.",
  "Tell the next town: dawn is coming, and it walks.",
  "My grandfather swore the sun would return on foot.",
];

// 5 dawn tools on the hotbar (keys 1-5).
export const TOOLS = [
  { id: "staff",  name: "Sun Staff",   key: "1", note: "wide dawn, thirsty",   radiusMul: 1.45, drainMul: 1.6 },
  { id: "lantern", name: "Lantern",    key: "2", note: "small dawn, cheap",    radiusMul: 0.62, drainMul: 0.35 },
  { id: "bell",   name: "Dawn Bell",   key: "3", note: "wakes towns faster",   radiusMul: 1.0,  drainMul: 1.0 },
  { id: "bridge", name: "Bridge Kit",  key: "4", note: "cross any river",      radiusMul: 0.9,  drainMul: 0.9 },
  { id: "cloak",  name: "Frost Cloak", key: "5", note: "slow drain in deep night", radiusMul: 0.95, drainMul: 0.55 },
];

// 27 feats.
export const FEATS = [
  "First Light", "Town Waker", "Five Hearths", "Half the Continent",
  "The Whole Dawn", "Bell Ringer", "Lamp Lighter", "Sun-Seed Courier",
  "Gate Melter", "Keeper's Friend", "Ice Sailor", "Road Runner",
  "Bridge Builder", "Night Walker", "Star Counter", "Frost Survivor",
  "Cart Captain", "River Crosser", "Mountain Passer", "Ash Walker",
  "Pine Wanderer", "Delta Drifter", "Lighthouse Friend", "Sundial Reader",
  "Hot Spring Bather", "Stone Circle Pilgrim", "Dawnwalker",
];

// Biome regions: big soft blobs that paint the continent and must match
// the minimap. cx/cy/r in world units.
export const BIOMES = [
  { id: "pine",     label: "Pine Forest",   cx: 1100, cy: 1500, r: 1500, ground: "#2e5d3a", ground2: "#3a7348" },
  { id: "frost",    label: "Frozen North",  cx: 2400, cy: 350,  r: 1900, ground: "#9fb8c8", ground2: "#c3d6e2" },
  { id: "ash",      label: "Ash Desert",    cx: 2650, cy: 2350, r: 1350, ground: "#8a7a63", ground2: "#a08a6b" },
  { id: "delta",    label: "River Delta",   cx: 3850, cy: 1900, r: 1550, ground: "#3f7d5c", ground2: "#4f9671" },
  { id: "mountain", label: "High Passes",   cx: 4300, cy: 2900, r: 1200, ground: "#6e6a72", ground2: "#857f8a" },
  { id: "lake",     label: "Mirror Lake",   cx: 3600, cy: 2500, r: 620,  ground: "#b9d9e8", ground2: "#d8edf7" },
];

// Rivers: polylines that block walking except at bridges / with a bridge kit.
export const RIVERS = [
  { name: "River Vesper", pts: [[3300, 0], [3200, 700], [3350, 1400], [3150, 2100], [3300, 2800], [3200, 3600]] },
  { name: "River Cold",   pts: [[0, 2650], [900, 2550], [1750, 2700], [2500, 2600], [3300, 2800]] },
  // The Dawnwater: the river the gold road must bridge on the way from
  // Emberwick's dawn into Mirelune's night.
  { name: "River Dawnwater", pts: [[2620, 0], [2540, 700], [2580, 1400], [2520, 2100], [2600, 2800], [2550, 3600]] },
];

// Lakes (frozen: the sail-cart flies across them).
export const LAKES = [
  { name: "Mirror Lake", cx: 3600, cy: 2500, rx: 620, ry: 430 },
  { name: "Lake Aurorafell", cx: 4300, cy: 1050, rx: 380, ry: 270 },
  { name: "Lake Aldermere", cx: 800, cy: 2700, rx: 420, ry: 300 },
];

// Honest, computed headline counts.
export const COUNTS = {
  towns: TOWNS.length,
  landmarks: TOWNS.length * LANDMARK_KINDS.length,
  quests: TOWNS.length * QUEST_KINDS.length,
  tools: TOOLS.length,
  keepers: KEEPERS.length,
  feats: FEATS.length,
};

export function countsLine() {
  return `${COUNTS.towns} towns · ${COUNTS.landmarks} landmarks · ${COUNTS.quests} quests · ` +
    `${COUNTS.tools} dawn tools · ${COUNTS.keepers} keepers · ${COUNTS.feats} feats`;
}
