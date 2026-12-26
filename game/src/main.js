// WHALEBORNE main loop: steer the town-whale between 36 floating islands, ride wind
// currents, dock to trade and finish quests, drum the storm away. Deterministic ?shot=1..4.
import { COUNTS, FEATS } from "./data.js";
import { buildWorld, assignQuest, stageShot } from "./world.js";
import { renderWorld, makeCamera } from "./render.js";
import { drawHud } from "./hud.js";
import { playWhaleBell, playDockChime, playStormDrum, playBoostWhoosh, playQuestFanfare } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const view = { w: 1280, h: 720 };
const state = buildWorld();
assignQuest(state, 1);
state.banner = "Steer with WASD — dock at Brinemarket with E";
state.bannerUntil = 6;

const shotParam = new URLSearchParams(location.search).get("shot");
const shot = shotParam ? Number(shotParam) : 0;
if (shot >= 1 && shot <= 4) stageShot(state, shot);

const keys = new Set();
addEventListener("keydown", (e) => {
  keys.add(e.key.toLowerCase());
  if (e.key >= "1" && e.key <= "6") useSkyTool(Number(e.key));
  if (e.key.toLowerCase() === "e") toggleDock();
  if (e.key.toLowerCase() === "m") state.vista = !state.vista;
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener("click", (e) => {
  const rect = canvas.getBoundingClientRect();
  const px = (e.clientX - rect.left) * (view.w / rect.width);
  const py = (e.clientY - rect.top) * (view.h / rect.height);
  const cam = makeCamera(state, view);
  state.waypoint = { x: (px - view.w / 2) / cam.zoom + cam.x, y: (py - view.h / 2) / cam.zoom + cam.y };
  const near = nearestIsland(state.waypoint.x, state.waypoint.y);
  if (near && Math.hypot(near.x - state.waypoint.x, near.y - state.waypoint.y) < near.radius * 1.6) {
    assignQuest(state, near.index);
  }
});

function nearestIsland(x, y) {
  let best = null, bd = Infinity;
  for (const isl of state.islands) {
    const d = Math.hypot(isl.x - x, isl.y - y) - isl.radius;
    if (d < bd) { bd = d; best = isl; }
  }
  return best;
}
function earnFeat(name) {
  if (FEATS.includes(name) && !state.featsDone.has(name)) {
    state.featsDone.add(name);
    state.banner = `🏅 FEAT — ${name}  (${state.featsDone.size}/${COUNTS.feats})`;
    state.bannerUntil = state.time + 4;
  }
}
function announce(text, seconds = 4) { state.banner = text; state.bannerUntil = state.time + seconds; }

function toggleDock() {
  const w = state.whale;
  if (state.dockedAt !== null && state.dockedAt !== undefined) {
    state.dockedAt = null; playWhaleBell(); announce("Cast off — the town-whale sings and swims the sky"); return;
  }
  const isl = nearestIsland(w.x, w.y);
  const dist = Math.hypot(isl.x - w.x, isl.y - w.y);
  if (dist > isl.radius + 460) { announce(`Too far to dock — nearest sky dock is ${isl.name} (${Math.round(dist)}m)`); return; }
  state.dockedAt = isl.index; w.speed = 0; isl.visited = true;
  playDockChime(); earnFeat("First Docking");
  // trade: sell cargo, take on passengers and krill
  const sold = Math.min(w.cargo, 8 + (isl.index % 5));
  w.cargo -= sold; w.coin += sold * 9;
  w.passengers = Math.min(24, w.passengers + 2 + (isl.index % 4));
  w.krill += 10; w.energy = Math.min(100, w.energy + 6);
  if (state.quest && state.quest.targetIndex === isl.index) {
    const q = state.quest;
    isl.quests.forEach((qq) => { if (qq.id === q.id) qq.done = true; });
    w.coin += q.reward; playQuestFanfare();
    announce(`QUEST COMPLETE +${q.reward} coin — ${isl.name} trades ${isl.trade}`, 6);
    const next = (isl.index + 5 + (isl.index % 7)) % state.islands.length;
    assignQuest(state, next === isl.index ? (isl.index + 1) % 36 : next);
  } else {
    announce(`Docked at ${isl.name} — sold ${sold} cargo, took on passengers & krill`);
  }
  if (state.islands.filter((i) => i.visited).length >= 10) earnFeat("Ten Islands Visited");
  if (w.coin >= 1000) earnFeat("Rich Town (1000 coin)");
}

function useSkyTool(n) {
  const w = state.whale;
  if (n === 1) { state.sails = !state.sails; announce(state.sails ? "⛵ Sail Rig raised — town sails catch the wind" : "⛵ Sails furled"); }
  if (n === 2) {
    playStormDrum();
    const d = Math.hypot(state.storm.x - w.x, state.storm.y - w.y);
    if (d < 1500) {
      state.storm.x += (state.storm.x - w.x) * 1.6; state.storm.y -= 500; state.storm.anger = 0.6;
      earnFeat("Storm Drummed Away"); announce("🥁 Storm Drum! The cell breaks and drifts away");
    } else announce("🥁 The drum echoes — no storm in earshot");
  }
  if (n === 3) { w.speed *= 0.15; announce("☁️ Anchor Cloud dropped — she brakes to a gentle hover"); }
  if (n === 4) { state.lantern = !state.lantern; announce(state.lantern ? "🏮 Lantern Mast lit — route revealed far ahead" : "🏮 Lanterns dimmed"); earnFeat("Lantern Route"); }
  if (n === 5) {
    if (w.krill >= 8) { w.krill -= 8; w.energy = Math.min(100, w.energy + 22); earnFeat("Krill Feast"); announce("🧺 Feed Basket — she gulps krill, energy restored"); }
    else announce("🧺 No krill left — dock at Krillhaven to restock");
  }
  if (n === 6) {
    const isl = nearestIsland(w.x, w.y);
    w.x += (isl.x - isl.radius - 300 - w.x) * 0.85; w.y += (isl.y + 40 - w.y) * 0.85;
    earnFeat("Grapple Landing"); announce(`🪝 Grapple Dock winches the town to ${isl.name}`);
  }
}

function windPushAt(x, y) {
  // Route choice: currents push along their ribbon; riding with one is free speed.
  let pushX = 0, pushY = 0;
  for (const c of state.currents) {
    const dx = c.x2 - c.x1, dy = c.y2 - c.y1, len2 = dx * dx + dy * dy;
    const t = Math.max(0, Math.min(1, ((x - c.x1) * dx + (y - c.y1) * dy) / len2));
    const px = c.x1 + dx * t, py = c.y1 + dy * t;
    const dist = Math.hypot(x - px, y - py);
    if (dist < 190) {
      const len = Math.sqrt(len2), fall = (1 - dist / 190) * 46 * c.strength;
      pushX += (dx / len) * fall; pushY += (dy / len) * fall;
    }
  }
  return { pushX, pushY };
}

function update(dt) {
  const w = state.whale;
  state.time += dt;
  if (state.dockedAt === null || state.dockedAt === undefined) {
    const turn = 1.15 * dt;
    if (keys.has("a") || keys.has("arrowleft")) w.heading -= turn;
    if (keys.has("d") || keys.has("arrowright")) w.heading += turn;
    const thrust = (keys.has("w") || keys.has("arrowup")) ? 62 : (keys.has("s") || keys.has("arrowdown")) ? -34 : 0;
    const maxSpeed = (state.sails ? 168 : 128) * (0.55 + w.energy / 160);
    state.boosting = (keys.has("shift")) && w.stamina > 1 && thrust > 0;
    if (state.boosting) { w.stamina = Math.max(0, w.stamina - dt * 26); if (Math.random() < dt * 2) playBoostWhoosh(); earnFeat("Tailwind Rider"); }
    else w.stamina = Math.min(100, w.stamina + dt * 9);
    // heavy momentum: a town does not stop on a coin
    w.speed += thrust * dt * (state.boosting ? 2.1 : 1);
    w.speed -= w.speed * dt * 0.32;
    w.speed = Math.max(-46, Math.min(maxSpeed * (state.boosting ? 1.65 : 1), w.speed));
    const wind = windPushAt(w.x, w.y);
    w.x += (Math.cos(w.heading) * w.speed + wind.pushX) * dt;
    w.y += (Math.sin(w.heading) * w.speed * 0.82 + wind.pushY) * dt;
    w.x = Math.max(240, Math.min(6160, w.x));
    w.y = Math.max(240, Math.min(2360, w.y));
    w.energy = Math.max(8, w.energy - dt * (0.22 + Math.abs(w.speed) / 900));
  } else {
    w.energy = Math.min(100, w.energy + dt * 1.6);
  }
  // storm drifts toward the town, slowly — outrun it or drum it
  const s = state.storm;
  const sd = Math.hypot(w.x - s.x, w.y - s.y);
  s.x += ((w.x - s.x) / (sd || 1)) * 21 * s.anger * dt + Math.sin(state.time * 0.4) * 8 * dt;
  s.y += ((w.y - s.y) / (sd || 1)) * 13 * s.anger * dt;
  s.anger = Math.min(1.5, s.anger + dt * 0.004);
  if (sd < s.radius * 0.85 && state.time > (state.stormHitAt || 0) + 5) {
    state.stormHitAt = state.time;
    w.cargo = Math.max(0, w.cargo - 2); w.energy = Math.max(8, w.energy - 7);
    announce("⛈ The storm batters the town — cargo lost! Drum it away (2) or boost out (SHIFT)", 5);
  }
  if (sd > 1900 && state.stormWasClose) { earnFeat("Storm Outrun"); state.stormWasClose = false; }
  if (sd < 800) state.stormWasClose = true;
}

function frame(now) {
  if (!shot) {
    const dt = Math.min(0.05, (now - (frame.last || now)) / 1000);
    frame.last = now;
    update(dt);
  }
  renderWorld(ctx, state, view);
  drawHud(ctx, state, view);
  if (!shot) requestAnimationFrame(frame);
}
if (shot) { frame(0); document.title = `WHALEBORNE shot ${shot}`; }
else requestAnimationFrame(frame);

// exposed for verification: counts computed from data tables
window.WHALEBORNE = { state, COUNTS };
