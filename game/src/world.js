// world.js — deterministic archipelago state: islands, drawn ink, quests, connection.
import { ISLAND_NAMES, LANDMARK_TYPES, QUEST_TYPES, CARTOGRAPHERS, ISLAND_HUES } from './data.js';

export function seededRng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const rng = seededRng(20261224);
export const WORLD_W = 4200, WORLD_H = 2100;

export const islands = ISLAND_NAMES.map((name, i) => {
  const col = i % 6, row = Math.floor(i / 6);
  return {
    id: i, name, col, row,
    x: 380 + col * 680 + (rng() - 0.5) * 140,
    y: 360 + row * 640 + (rng() - 0.5) * 120,
    rx: 265 + rng() * 55, ry: 215 + rng() * 45,
    hue: ISLAND_HUES[i], seed: 1000 + i * 77,
    landmark: LANDMARK_TYPES[i % LANDMARK_TYPES.length],
    keeper: CARTOGRAPHERS[i * 2 % CARTOGRAPHERS.length],
    inkPots: 2 + (i % 3),
  };
});
export const landmarks = islands.flatMap((isl) => LANDMARK_TYPES.map((type, k) => {
  const r = seededRng(isl.seed + k * 131);
  const a = (k / LANDMARK_TYPES.length) * Math.PI * 2 + r() * 0.4;
  return { island: isl.id, type, x: isl.x + Math.cos(a) * isl.rx * 0.72, y: isl.y + Math.sin(a) * isl.ry * 0.72, big: k === isl.id % 12 };
}));
export const quests = islands.flatMap((isl) => QUEST_TYPES.map((type, k) => ({
  island: isl.id, type, to: (isl.id + 1 + k) % islands.length, reward: 14 + k * 3,
})));

export function newState() {
  return {
    t: 0, ink: 84, tool: 'bridge', strokes: [], featsDone: 9,
    player: { x: islands[7].x + 60, y: islands[7].y + 40, vx: 0, vy: 0, face: 1, stride: 0, sailing: false, climbing: false },
    cam: { x: islands[7].x + 300, y: islands[7].y + 60, zoom: 1.12 },
    quest: { from: 7, to: 8, type: QUEST_TYPES[1], reward: 26, stage: 'carry' },
    brush: null, message: '', celebrate: 0, connected: 1, shot: 0,
  };
}
export function onIsland(x, y) {
  return islands.find((i) => ((x - i.x) / i.rx) ** 2 + ((y - i.y) / i.ry) ** 2 <= 1) || null;
}
function distToSeg(px, py, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / L));
  return Math.hypot(px - (a.x + dx * t), py - (a.y + dy * t));
}
export function strokeAt(state, x, y, kinds) {
  for (const s of state.strokes) {
    if (kinds && !kinds.includes(s.kind)) continue;
    for (let i = 1; i < s.pts.length; i++) if (distToSeg(x, y, s.pts[i - 1], s.pts[i]) < 42) return s;
  }
  return null;
}
export function walkable(state, x, y) {
  if (onIsland(x, y)) return 'land';
  const s = strokeAt(state, x, y);
  return s ? s.kind : null;
}
// Flood fill over islands linked by any drawn stroke that touches both shores.
export function recountConnected(state) {
  const adj = islands.map(() => new Set());
  for (const s of state.strokes) {
    const touched = new Set();
    for (const p of s.pts) { const isl = onIsland(p.x, p.y); if (isl) touched.add(isl.id); }
    for (const a of touched) for (const b of touched) if (a !== b) adj[a].add(b);
  }
  const home = onIsland(state.player.x, state.player.y)?.id ?? 7;
  const seen = new Set([home]), queue = [home];
  while (queue.length) for (const n of adj[queue.pop()]) if (!seen.has(n)) { seen.add(n); queue.push(n); }
  state.connected = seen.size;
  return seen;
}
export function addStroke(state, kind, pts, free = false) {
  const len = pts.reduce((a, p, i) => (i ? a + Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) : a), 0);
  state.strokes.push({ kind, pts, len });
  recountConnected(state);
  return len;
}
// The pre-drawn ink every screenshot shares: a gold bridge, a blue river, a pale road.
export function seedInk(state) {
  const A = islands[7], B = islands[8], C = islands[9], D = islands[2];
  const curve = (p, q, lift, n = 26) => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t - Math.sin(t * Math.PI) * lift };
  });
  addStroke(state, 'bridge', curve({ x: A.x + 120, y: A.y + 30 }, { x: B.x - 150, y: B.y - 10 }, 90));
  // Main river weaves south to touch Amberfall (13) and Northink (14) shores,
  // but rises through the open sea gap between them, where the paper boat sails.
  const ctrl = [
    { x: A.x - 430, y: A.y + 360 }, { x: 1050, y: 1470 }, { x: 1463, y: 1340 },
    { x: 1860, y: 1470 }, { x: C.x + 130, y: C.y + 360 },
  ];
  const riverPts = [];
  for (let sIdx = 0; sIdx < ctrl.length - 1; sIdx++) {
    const p0 = ctrl[Math.max(0, sIdx - 1)], p1 = ctrl[sIdx], p2 = ctrl[sIdx + 1];
    const p3 = ctrl[Math.min(ctrl.length - 1, sIdx + 2)];
    for (let i = 0; i < 9; i++) {
      const t = i / 9, t2 = t * t, t3 = t2 * t;
      const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      riverPts.push({ x: cr(p0.x, p1.x, p2.x, p3.x), y: cr(p0.y, p1.y, p2.y, p3.y) });
    }
  }
  riverPts.push(ctrl[ctrl.length - 1]);
  addStroke(state, 'river', riverPts);
  addStroke(state, 'road', curve({ x: B.x + 60, y: B.y + 60 }, { x: C.x - 140, y: C.y + 20 }, 60));
  addStroke(state, 'bridge', curve({ x: B.x - 40, y: B.y - 190 }, { x: D.x + 60, y: D.y + 170 }, 70));
  addStroke(state, 'wind', curve({ x: A.x - 200, y: A.y - 260 }, { x: B.x - 260, y: B.y - 330 }, 40));
  addStroke(state, 'stairs', curve({ x: A.x - 160, y: A.y + 150 }, { x: A.x - 40, y: A.y - 120 }, 10, 10));
  // Six more links so the HUD honestly reads 7/18 connected at the start.
  addStroke(state, 'road', curve({ x: islands[6].x - 150, y: islands[6].y + 90 }, { x: islands[6].x + 160, y: islands[6].y - 70 }, 30));
  addStroke(state, 'stairs', curve({ x: islands[13].x - 120, y: islands[13].y + 110 }, { x: islands[13].x + 60, y: islands[13].y - 110 }, 8, 10));
  addStroke(state, 'river', curve({ x: islands[14].x - 180, y: islands[14].y - 160 }, { x: C.x + 160, y: C.y + 200 }, -60));
  recountConnected(state);
}
