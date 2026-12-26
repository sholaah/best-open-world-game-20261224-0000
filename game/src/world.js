// DAWNWALKER — deterministic world generation and game state.
// A seeded RNG builds the same continent on every load: landmark ring
// around every town, road network, tree/rock scatter, bridges.
import { WORLD, TOWNS, LANDMARK_KINDS, KEEPERS, RIVERS, LAKES } from "./data.js";

// Mulberry32: tiny, fast, identical across browsers for a given seed.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

// Roads: each town links to its two nearest neighbours; duplicates removed.
export function buildRoads(towns) {
  const seen = new Set();
  const roads = [];
  towns.forEach((town, i) => {
    const near = towns
      .map((other, j) => ({ j, d: dist(town.x, town.y, other.x, other.y) }))
      .filter((e) => e.j !== i)
      .sort((a, b) => a.d - b.d)
      .slice(0, 2);
    for (const { j } of near) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (seen.has(key)) continue;
      seen.add(key);
      // Gentle bend so roads feel walked, not ruled.
      const a = towns[i], b = towns[j];
      const mx = (a.x + b.x) / 2 + ((i * 37 + j * 91) % 160) - 80;
      const my = (a.y + b.y) / 2 + ((i * 53 + j * 29) % 160) - 80;
      roads.push({ a: i, b: j, pts: [[a.x, a.y], [mx, my], [b.x, b.y]] });
    }
  });
  return roads;
}

// 288 landmarks: one of each of the 12 kinds in every town's hinterland,
// placed on a seeded ring so they pull the eye along the road.
export function buildLandmarks(towns) {
  const rng = makeRng(20261224);
  const out = [];
  towns.forEach((town, ti) => {
    LANDMARK_KINDS.forEach((kind, ki) => {
      const angle = (ki / LANDMARK_KINDS.length) * Math.PI * 2 + rng() * 0.5;
      const radius = 330 + rng() * 380;
      out.push({
        kind: kind.kind, label: kind.label, glyph: kind.glyph,
        town: town.name,
        x: clamp(town.x + Math.cos(angle) * radius, 90, WORLD.w - 90),
        y: clamp(town.y + Math.sin(angle) * radius * 0.82, 90, WORLD.h - 90),
        seed: Math.floor(rng() * 1e9),
        id: ti * LANDMARK_KINDS.length + ki,
      });
    });
  });
  return out;
}

// Scatter: pines, rocks, snow tufts, reeds. Kept off towns and lakes.
export function buildScatter(towns) {
  const rng = makeRng(987654);
  const out = [];
  for (let i = 0; i < 2600; i++) {
    const x = rng() * WORLD.w, y = rng() * WORLD.h;
    if (towns.some((t) => dist(x, y, t.x, t.y) < 210)) continue;
    const onLake = LAKES.some((l) => ((x - l.cx) / l.rx) ** 2 + ((y - l.cy) / l.ry) ** 2 < 1);
    const roll = rng();
    out.push({
      x, y, s: 0.7 + rng() * 0.9, seed: rng(),
      type: onLake ? "ice-crack" : roll < 0.62 ? "pine" : roll < 0.82 ? "rock" : "tuft",
    });
  }
  return out;
}

// Bridges where roads cross rivers (sampled), plus named fords.
export function buildBridges(roads) {
  const bridges = [];
  for (const road of roads) {
    for (let s = 0; s <= 20; s++) {
      const p = quadPoint(road.pts, s / 20);
      if (riverDistance(p.x, p.y) < 46) bridges.push({ x: p.x, y: p.y });
    }
  }
  // Dedupe close samples into single bridge decks.
  const out = [];
  for (const b of bridges) {
    if (!out.some((o) => dist(o.x, o.y, b.x, b.y) < 190)) out.push(b);
  }
  return out;
}

export function quadPoint(pts, t) {
  const [a, m, b] = pts;
  const u = 1 - t;
  return {
    x: u * u * a[0] + 2 * u * t * m[0] + t * t * b[0],
    y: u * u * a[1] + 2 * u * t * m[1] + t * t * b[1],
  };
}

export function riverDistance(x, y) {
  let best = Infinity;
  for (const river of RIVERS) {
    for (let i = 0; i < river.pts.length - 1; i++) {
      best = Math.min(best, segmentDistance(x, y, river.pts[i], river.pts[i + 1]));
    }
  }
  return best;
}

export function segmentDistance(px, py, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy || 1;
  const t = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / len2, 0, 1);
  return dist(px, py, a[0] + t * dx, a[1] + t * dy);
}

export function onRoad(x, y, roads) {
  for (const road of roads) {
    for (let s = 0; s < 12; s++) {
      const p = quadPoint(road.pts, s / 12);
      if (dist(x, y, p.x, p.y) < 64) return true;
    }
  }
  return false;
}

export function onLake(x, y) {
  return LAKES.some((l) => ((x - l.cx) / l.rx) ** 2 + ((y - l.cy) / l.ry) ** 2 < 0.94);
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Fresh game state. The hero starts beside Emberwick, the one town that
// kept its hearth lit; every other town sleeps in the night.
export function newGame() {
  const towns = TOWNS.map((t, i) => ({
    ...t, id: i, awake: t.name === "Emberwick", waking: 0,
    keeper: KEEPERS[i % KEEPERS.length],
  }));
  const roads = buildRoads(towns);
  return {
    towns, roads,
    landmarks: buildLandmarks(towns),
    scatter: buildScatter(towns),
    bridges: buildBridges(roads),
    hero: { x: 1300, y: 1720, vx: 0, vy: 0, face: 1, walkPhase: 0, moving: false },
    cart: { x: 1180, y: 1830, mounted: false, face: 1 },
    cam: { x: 1300, y: 1720, scale: 0.5 },
    dawn: 86,               // dawn-minutes in the orb
    dawnRadius: 680,        // world units of morning around the hero
    stamina: 100,
    tool: 0,
    questTown: towns.findIndex((t) => t.name === "Mirelune"),
    questKind: 0,
    waypoint: null,
    score: 0,
    feats: new Set(["First Light"]),
    banner: null,           // {title, sub, until}
    speech: null,           // {who, line, until}
    visitedLandmarks: new Set(),
    time: 0,
    shot: 0,
  };
}

// Staged, deterministic screenshot states (?shot=1..4). Fixed positions,
// fixed clock, fixed awakened set — the same frame on every capture.
export function stageShot(state, shot) {
  state.shot = shot;
  state.time = 2.4;
  const wake = (names) => state.towns.forEach((t) => { t.awake = names.includes(t.name); t.waking = 0; });
  const WEST_NINE = ["Emberwick", "Frosthaven", "Thornbury", "Bramblewick", "Stonehollow",
    "Aldermere", "Hearthside", "Willowshade", "Sablecross"];

  if (shot === 1) {
    // COVER: one readable diagonal — dawn-lit Emberwick bottom-left,
    // the Dawnwalker large in the foreground carrying the sunrise,
    // night-locked Mirelune + its lighthouse on the dark right.
    // Only the two story towns (and one lighthouse) are staged in
    // frame; every other label and cluster is decluttered away.
    wake(WEST_NINE);
    state.hero = { ...state.hero, x: 1700, y: 1750, face: 1, moving: true, walkPhase: 1.2 };
    state.cart = { x: 1420, y: 1930, mounted: false, face: 1 };
    state.cam = { x: 2129, y: 1400, scale: 0.562 };
    state.focusTowns = ["Emberwick", "Mirelune"];
    state.labelTowns = ["Emberwick", "Mirelune"];
    // Midground silhouettes, no labels: windmill + ruined arch +
    // standing stones in the dawn, frozen falls on the Dawnwater and
    // an observatory dome in the night — discovery depth the eye can
    // read without a single extra word.
    state.focusLandmarks = [
      "Mirelune:lighthouse", "Emberwick:windmill", "Emberwick:ruined-arch",
      "Emberwick:standing-stones", "Mirelune:frozen-falls", "Mirelune:observatory",
    ];
    const place = (town, kind, x, y) => {
      const lm = state.landmarks.find((l) => l.town === town && l.kind === kind);
      if (lm) { lm.x = x; lm.y = y; }
    };
    place("Mirelune", "lighthouse", 3080, 1580);
    place("Emberwick", "windmill", 1435, 1373);
    place("Emberwick", "ruined-arch", 1586, 1204);
    place("Emberwick", "standing-stones", 2040, 1542);
    place("Mirelune", "frozen-falls", 2520, 1267);
    place("Mirelune", "observatory", 2690, 1302);
    state.dawn = 86; state.tool = 0;
    state.questTown = state.towns.findIndex((t) => t.name === "Mirelune");
    state.waypoint = { x: 3000, y: 1500 };
  } else if (shot === 2) {
    // Sail-cart flying across Mirror Lake at the edge of dawn.
    wake([...WEST_NINE, "Coldwater"]);
    state.hero = { ...state.hero, x: 3750, y: 2550, face: 1, moving: true, walkPhase: 0.6 };
    state.cart = { x: 3750, y: 2550, mounted: true, face: 1 };
    state.cam = { x: 3650, y: 2400, scale: 0.54 };
    state.focusTowns = ["Lakeshore"];
    state.labelTowns = [];
    state.focusLandmarks = ["Lakeshore:frozen-falls"];
    state.hideBridges = true;
    state.dawn = 64; state.tool = 4;
    state.questTown = state.towns.findIndex((t) => t.name === "Lakeshore");
    state.waypoint = { x: 3150, y: 2350 };
    const falls = state.landmarks.find(
      (l) => l.town === "Lakeshore" && l.kind === "frozen-falls");
    if (falls) { falls.x = 4450; falls.y = 2700; }
    state.banner = { title: "ICE SAILOR", sub: "the sail-cart flies on frozen water", until: 99 };
  } else if (shot === 3) {
    // Continent vista: dawn front sweeping west to east, half the
    // continent awake, half still starlit.
    wake(state.towns.filter((t) => t.x < 2350).map((t) => t.name));
    state.hero = { ...state.hero, x: 2450, y: 1650, face: 1, moving: true, walkPhase: 2.0 };
    state.cart = { x: 1950, y: 2050, mounted: false, face: 1 };
    state.cam = { x: 2400, y: 1800, scale: 0.21 };
    state.focusTowns = null; // vista: every town, no landmark clutter
    state.labelTowns = ["Mirelune", "Coldwater"];
    state.focusLandmarks = [];
    state.dawn = 92; state.tool = 0;
    state.questTown = state.towns.findIndex((t) => t.name === "Mirelune");
    state.waypoint = { x: 3000, y: 1500 };
  } else if (shot === 4) {
    // The waking moment: Coldwater's bell tower, windows catching fire
    // one by one, keeper at the door.
    wake([...WEST_NINE, "Coldwater"]);
    const town = state.towns.find((t) => t.name === "Coldwater");
    town.waking = 0.65;
    state.hero = { ...state.hero, x: town.x - 380, y: town.y + 200, face: 1, moving: false, walkPhase: 0 };
    state.cart = { x: town.x - 900, y: town.y + 700, mounted: false, face: 1 };
    state.cam = { x: town.x - 80, y: town.y - 100, scale: 0.58 };
    state.focusTowns = ["Coldwater"];
    state.labelTowns = ["Coldwater"];
    state.focusLandmarks = ["Coldwater:lighthouse", "Coldwater:dawn-tree"];
    const lh = state.landmarks.find(
      (l) => l.town === "Coldwater" && l.kind === "lighthouse");
    if (lh) { lh.x = town.x - 620; lh.y = town.y - 60; }
    const dt2 = state.landmarks.find(
      (l) => l.town === "Coldwater" && l.kind === "dawn-tree");
    if (dt2) { dt2.x = town.x + 330; dt2.y = town.y + 260; }
    state.dawn = 78; state.tool = 2;
    state.questTown = state.towns.findIndex((t) => t.name === "Emberfall");
    state.waypoint = { x: 3450, y: 1850 };
    state.banner = { title: "+1 TOWN AWAKE — 10/24", sub: "Coldwater rings its dawn bell", until: 99 };
    state.speech = { who: town.keeper, line: "Is that… morning? I had forgotten the colour of it.", until: 99 };
  }
  return state;
}
