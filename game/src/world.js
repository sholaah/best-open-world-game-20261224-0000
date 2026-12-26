// Seeded world generation: 36 floating islands in 6 archipelagos over a sea of cloud,
// wind currents that reward route choice, one roaming storm cell, and staged shot states.
import { ARCHIPELAGOS, ISLAND_TABLE, LANDMARK_KINDS, QUEST_KINDS, WORLD } from "./data.js";

export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildWorld() {
  const rand = seededRandom(20261224);
  const islands = ISLAND_TABLE.map(([name, trade, roof], i) => {
    const arch = Math.floor(i / 6), slot = i % 6;
    const cx = 650 + arch * 1020, cy = 700 + (arch % 2) * 950;
    const angle = (slot / 6) * Math.PI * 2 + arch * 0.7;
    const ring = slot === 0 ? 0 : 330 + rand() * 190;
    const x = Math.max(320, Math.min(WORLD.width - 320, cx + Math.cos(angle) * ring + (rand() - 0.5) * 160));
    const y = Math.max(330, Math.min(WORLD.height - 420, cy + Math.sin(angle) * ring * 0.72 + (rand() - 0.5) * 150));
    const radius = 120 + rand() * 85;
    const landmarks = LANDMARK_KINDS.map((kind, k) => ({
      kind,
      offset: (k / LANDMARK_KINDS.length - 0.5) * radius * 1.55 + (rand() - 0.5) * 22,
      scale: 0.75 + rand() * 0.6,
      seed: Math.floor(rand() * 1e9),
    }));
    const quests = QUEST_KINDS.map((q, k) => ({
      ...q, id: `${i}-${k}`, island: name, done: false,
      reward: q.reward + Math.floor(rand() * 25),
    }));
    return {
      index: i, name, trade, roof, archipelago: ARCHIPELAGOS[arch].name,
      x, y, radius, landmarks, quests, seed: Math.floor(rand() * 1e9),
      houses: 5 + Math.floor(rand() * 6), visited: false,
    };
  });

  // Wind currents: long ribbons between archipelagos. Ride with them, fight against them.
  const currents = [];
  for (let a = 0; a < 5; a++) {
    const from = islands[a * 6], to = islands[(a + 1) * 6];
    currents.push({ x1: from.x, y1: from.y - 130, x2: to.x, y2: to.y - 130, strength: 1 });
    currents.push({ x1: to.x, y1: to.y + 210, x2: from.x, y2: from.y + 210, strength: 0.8 });
  }
  currents.push({ x1: 500, y1: 420, x2: 5900, y2: 420, strength: 0.65 });
  currents.push({ x1: 5900, y1: 2150, x2: 500, y2: 2150, strength: 0.65 });

  return {
    islands, currents,
    storm: { x: 4300, y: 620, radius: 330, vx: -14, vy: 6, anger: 1 },
    whale: {
      x: islands[0].x + 520, y: islands[0].y - 60, heading: 0, speed: 0,
      energy: 86, stamina: 100, cargo: 14, passengers: 9, coin: 240, krill: 32,
    },
    waypoint: null, quest: null, dockedAt: null, featsDone: new Set(),
    banner: "", bannerUntil: 0, time: 0, vista: false, lantern: false, sails: false,
  };
}

export function assignQuest(state, islandIndex) {
  const island = state.islands[islandIndex];
  const quest = island.quests.find((q) => !q.done) || island.quests[0];
  state.quest = { ...quest, targetIndex: islandIndex };
  state.waypoint = { x: island.x, y: island.y };
  return state.quest;
}

// Deterministic staged states for screenshots (?shot=1..4). Same world, posed moments.
export function stageShot(state, shot) {
  const w = state.whale;
  if (shot === 1) {           // COVER: town-whale under sail toward Brinemarket
    const target = state.islands[1];
    w.x = target.x - 600; w.y = target.y + 55; w.heading = -0.07; w.speed = 90;
    w.energy = 86; w.cargo = 14; w.passengers = 9; w.coin = 240; w.krill = 32; w.stamina = 82;
    state.sails = true; state.lantern = true;
    assignQuest(state, 1);
    state.storm.x = w.x + 2500; state.storm.y = w.y - 700;
    state.banner = "";
  } else if (shot === 2) {    // DOCKED: moored at Krillhaven's sky dock, quest complete
    const isl = state.islands[12];
    w.x = isl.x - isl.radius - 415; w.y = isl.y + 55; w.heading = 0.02; w.speed = 0;
    w.energy = 74; w.cargo = 22; w.passengers = 12; w.coin = 395; w.krill = 48; w.stamina = 100;
    state.dockedAt = isl.index; isl.visited = true;
    assignQuest(state, 16);
    state.banner = "QUEST COMPLETE  +80 coin — Krillhaven welcomes the town-whale";
    state.bannerUntil = 1e9;
    state.storm.x = w.x + 2800; state.storm.y = w.y - 500;
  } else if (shot === 3) {    // VISTA: whole sky-map, every archipelago, route and storm
    w.x = 1900; w.y = 1150; w.heading = 0.1; w.speed = 70;
    w.energy = 81; w.cargo = 17; w.passengers = 11; w.coin = 512;
    state.vista = true; state.sails = true;
    assignQuest(state, 24);
    state.storm.x = 4400; state.storm.y = 700;
  } else if (shot === 4) {    // STORM CHASE: boosting down a wind current, storm astern
    const isl = state.islands[18];
    w.x = isl.x - 565; w.y = isl.y + 45; w.heading = -0.06; w.speed = 210;
    w.energy = 63; w.cargo = 14; w.passengers = 9; w.coin = 240; w.stamina = 38;
    state.sails = true; state.boosting = true;
    assignQuest(state, 18);
    state.storm.x = w.x - 385; state.storm.y = w.y - 55; state.storm.anger = 1.4;
    state.banner = "STORM CELL ASTERN — ride the wind current!";
    state.bannerUntil = 1e9;
  }
  state.time = 12.5; // fixed golden-hour moment for every staged frame
  return state;
}
