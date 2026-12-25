// data.js — every named thing in the archipelago, and the honest counts.
// Counts are computed from these tables, never typed twice.
export const ISLAND_NAMES = [
  'Velmarra', 'Kettleholm', 'Ondine Reach', 'Brasswick', 'Tumbaga', 'Saffron Cay',
  'Low Lantern', 'Gullspire', 'Mirelune', 'Copperhollow', 'Vespertine', 'Saltmother',
  'Quillhaven', 'Amberfall', 'Northink', 'Paper Shoal', 'Duskferry', 'The Last Margin',
];
export const LANDMARK_TYPES = [
  'lighthouse', 'clocktower', 'windmill', 'volcano', 'observatory', 'harbour crane',
  'bell arch', 'inkwell shrine', 'kite mast', 'tide organ', 'glass greenhouse', 'stone compass',
];
export const QUEST_TYPES = [
  'deliver a sealed map', 'carry a jar of gold ink', 'escort a paper boat',
  'fetch a lighthouse lens', 'deliver festival lanterns', 'carry a tide chart',
  'bring back a lost compass', 'deliver a wedding kite',
];
export const TOOLS = [
  { id: 'bridge', name: 'Bridge', key: '1', cost: 3, color: '#ffc94d', blurb: 'gold ink you can walk on' },
  { id: 'river', name: 'River', key: '2', cost: 3, color: '#39c2ff', blurb: 'blue ink your paper boat sails' },
  { id: 'road', name: 'Road', key: '3', cost: 1, color: '#ffe9b0', blurb: 'cheap pale ink, fast feet' },
  { id: 'stairs', name: 'Stairs', key: '4', cost: 2, color: '#ff9d6c', blurb: 'climb cliffs and rooftops' },
  { id: 'wind', name: 'Wind line', key: '5', cost: 2, color: '#b8f7d4', blurb: 'a gust that pushes you along' },
  { id: 'erase', name: 'Erase', key: '6', cost: 0, color: '#ff7d9c', blurb: 'rub out ink, refund half' },
];
const FIRST = ['Mara', 'Tomas', 'Ines', 'Bram', 'Sef', 'Lio', 'Anya', 'Rook', 'Petra',
  'Hollis', 'Noor', 'Cas', 'Wren', 'Ivo', 'Sable', 'Fen', 'Alba', 'Moss'];
const TITLES = ['the Margin-Walker', 'of the Seventh Tide'];
export const CARTOGRAPHERS = FIRST.flatMap((n) => TITLES.map((t) => `${n} ${t}`));
export const FEATS = [
  'First Stroke', 'Bridgewright', 'River Caller', 'Paper Sailor', 'Road Runner',
  'Stair Climber', 'Wind Rider', 'Clean Eraser', 'Two Shores', 'Seven Isles',
  'Half the Map', 'Whole Archipelago', 'Ink Miser', 'Ink Baron', 'Night Crossing',
  'Dawn Delivery', 'Lantern Bearer', 'Kite Friend', 'Tide Reader', 'Compass Keeper',
  'Margin Walker', 'Horizon Chaser', 'Village Hero', 'Quest Runner', 'Golden Mile',
  'Blue Mile', 'The Last Line',
];
export const COUNTS = {
  islands: ISLAND_NAMES.length,
  landmarks: ISLAND_NAMES.length * LANDMARK_TYPES.length,
  quests: ISLAND_NAMES.length * QUEST_TYPES.length,
  tools: TOOLS.length,
  cartographers: CARTOGRAPHERS.length,
  feats: FEATS.length,
};
export const TITLE = 'INKBOUND ARCHIPELAGO: you draw the only roads, rivers and bridges — then walk and sail them. '
  + `${COUNTS.islands} islands, ${COUNTS.landmarks} landmarks, ${COUNTS.quests} quests, `
  + `${COUNTS.tools} ink tools, ${COUNTS.cartographers} cartographers, ${COUNTS.feats} feats.`;
export const ISLAND_HUES = [
  ['#2e9e6b', '#14532d'], ['#c98a2d', '#6b4210'], ['#3aa6a0', '#155e63'], ['#7fb069', '#386641'],
  ['#d1495b', '#6d213c'], ['#e0a458', '#8a5a19'], ['#4f772d', '#1b4332'], ['#90a955', '#31572c'],
  ['#5e60ce', '#2b2d6e'], ['#bc6c25', '#5f370e'], ['#6a4c93', '#35224f'], ['#2a9d8f', '#124e4a'],
  ['#84a98c', '#354f52'], ['#e76f51', '#7f2d1d'], ['#457b9d', '#1d3557'], ['#e9c46a', '#8a6d1f'],
  ['#606c38', '#283618'], ['#9d4edd', '#3c096c'],
];
export const ROOFS = ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a', '#9d4edd', '#457b9d', '#ef476f', '#06d6a0'];
