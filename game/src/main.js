// main.js — input, movement on your own ink, drawing, quests, deterministic screenshot states.
import { TOOLS, QUEST_TYPES } from './data.js';
import { islands, newState, seedInk, walkable, onIsland, addStroke, recountConnected, strokeAt } from './world.js';
import { drawScene, unproject, W, H } from './render.js';
import { drawHud } from './hud.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const state = newState();
seedInk(state);
state.potsTaken = new Set([7]);
const keys = new Set();
let drawing = null;

function bridgeMid() {
  const s = state.strokes.find((k) => k.kind === 'bridge');
  return s.pts[Math.floor(s.pts.length / 2)];
}
function setupShot(n) {
  state.shot = n; state.t = 2.4; state.player.stride = 1.15;
  const A = islands[7], B = islands[8], mid = bridgeMid();
  if (n === 1) { // COVER: hero mid-stride on the gold bridge the giant brush is still painting.
    Object.assign(state.player, { x: mid.x - 60, y: mid.y + 6, face: 1, sailing: false });
    state.cam = { x: mid.x + 30, y: mid.y + 168, zoom: 1.08 };
    state.heroH = 196;
    state.brush = { x: B.x - 205, y: B.y - 46 };
    const river = state.strokes.find((k) => k.kind === 'river');
    // Middle river point = the open sea gap between the foreground islands:
    // hull, sail and wake sit whole above the hotbar.
    state.ambientBoat = river.pts[Math.floor(river.pts.length * 0.5)];
    state.tool = 'bridge';
  } else if (n === 2) { // Sailing the river you drew, bridge overhead.
    const river = state.strokes.find((k) => k.kind === 'river');
    const p = river.pts[Math.floor(river.pts.length * 0.45)];
    Object.assign(state.player, { x: p.x, y: p.y, face: 1, sailing: true });
    state.cam = { x: p.x + 60, y: p.y - 90, zoom: 1.0 };
    state.heroH = 128; state.tool = 'river';
    state.message = 'Your river. Your boat. Your route.';
  } else if (n === 3) { // The whole archipelago: route choices across 18 islands.
    Object.assign(state.player, { x: mid.x, y: mid.y, face: 1, sailing: false });
    state.cam = { x: 2100, y: 1080, zoom: 0.335 };
    state.heroH = 170; state.tool = 'road';
    state.message = '18 islands — connect them all with ink';
  } else if (n === 4) { // Quest delivered: village celebration.
    Object.assign(state.player, { x: B.x + 30, y: B.y + 95, face: 1, sailing: false });
    state.cam = { x: B.x + 20, y: B.y + 130, zoom: 1.02 };
    state.heroH = 168; state.celebrate = 1; state.featsDone = 10;
    state.brush = { x: B.x + 300, y: B.y - 150 };
  }
  recountConnected(state);
}
const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) setupShot(Math.max(1, Math.min(4, parseInt(shotParam, 10) || 1)));

addEventListener('keydown', (e) => {
  keys.add(e.key.toLowerCase());
  const tool = TOOLS.find((t) => t.key === e.key);
  if (tool) { state.tool = tool.id; sfx.draw(); }
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}
canvas.addEventListener('pointerdown', (e) => {
  const p = canvasPos(e), w = unproject(state, p.x, p.y);
  if (state.tool === 'erase') {
    const s = strokeAt(state, w.x, w.y);
    if (s) {
      state.strokes = state.strokes.filter((k) => k !== s);
      const refund = Math.round((s.len / 100) * (TOOLS.find((t) => t.id === s.kind)?.cost || 1) / 2);
      state.ink += refund; state.message = `Erased — +${refund} ink back`;
      recountConnected(state); sfx.erase();
    }
    return;
  }
  drawing = { kind: state.tool, pts: [w] };
  state.draft = drawing; state.brush = w; sfx.draw();
});
canvas.addEventListener('pointermove', (e) => {
  const p = canvasPos(e), w = unproject(state, p.x, p.y);
  if (!drawing) return;
  state.brush = w;
  const last = drawing.pts[drawing.pts.length - 1];
  if (Math.hypot(w.x - last.x, w.y - last.y) > 38) drawing.pts.push(w);
});
addEventListener('pointerup', () => {
  if (!drawing) return;
  const tool = TOOLS.find((t) => t.id === drawing.kind);
  const len = drawing.pts.reduce((a, p, i) => (i ? a + Math.hypot(p.x - drawing.pts[i - 1].x, p.y - drawing.pts[i - 1].y) : a), 0);
  const cost = Math.ceil((len / 100) * tool.cost);
  if (len < 70) state.message = 'Draw a longer stroke';
  else if (cost > state.ink) { state.message = `Not enough ink — needs ${cost}`; sfx.denied(); }
  else {
    state.ink -= cost;
    addStroke(state, drawing.kind, drawing.pts);
    state.message = `${tool.name} drawn · −${cost} ink · ${state.connected}/18 connected`;
    if (drawing.kind === 'river') sfx.splash(); else sfx.draw();
  }
  drawing = null; state.draft = null; state.brush = null;
});

let last = performance.now(), stepSound = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!state.shot) {
    state.t += dt;
    const p = state.player;
    let dx = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    let dy = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    const ground = walkable(state, p.x, p.y);
    p.sailing = ground === 'river';
    const speed = ground === 'river' ? 440 : ground === 'road' ? 350 : ground === 'wind' ? 420 : 285;
    if (dx || dy) {
      const L = Math.hypot(dx, dy); dx /= L; dy /= L;
      if (dx) p.face = dx > 0 ? 1 : -1;
      const nx = p.x + dx * speed * dt, ny = p.y + dy * speed * dt * 1.5;
      if (walkable(state, nx, p.y)) p.x = nx;
      if (walkable(state, p.x, ny)) p.y = ny;
      p.stride += dt * (p.sailing ? 3 : 10);
      stepSound += dt;
      if (stepSound > 0.32) { stepSound = 0; if (!p.sailing) sfx.step(); }
      if (!walkable(state, p.x, p.y) && !onIsland(p.x, p.y)) state.message = 'No ink, no crossing — draw your way';
    }
    const isl = onIsland(p.x, p.y);
    if (isl && !state.potsTaken.has(isl.id)) {
      state.potsTaken.add(isl.id); state.ink += 10;
      state.message = `${isl.name} — ink pots +10 · keeper ${isl.keeper}`;
    }
    if (isl && isl.id === state.quest.to && state.quest.stage === 'carry') {
      state.ink += state.quest.reward; state.featsDone = Math.min(27, state.featsDone + 1);
      state.celebrate = 3.2; sfx.quest();
      const from = isl.id, to = (from + 1 + (state.featsDone % 5)) % islands.length;
      state.quest = { from, to, type: QUEST_TYPES[state.featsDone % QUEST_TYPES.length], reward: 18 + state.featsDone, stage: 'carry' };
      state.message = `Delivered to ${isl.name}! Next: ${islands[to].name}`;
    }
    if (state.celebrate > 0) state.celebrate -= dt;
    state.cam.x += (p.x + 90 * p.face - state.cam.x) * Math.min(1, dt * 3.2);
    state.cam.y += (p.y + 40 - state.cam.y) * Math.min(1, dt * 3.2);
    recountConnected(state);
  }
  drawScene(ctx, state);
  drawHud(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
