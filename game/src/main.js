// DAWNWALKER — game loop and rules.
// You carry the only sunrise across Noctara, a continent stuck in night.
// Walk the gold roads, spend dawn-minutes wisely, wake all 24 towns.
import { WORLD, TOOLS, QUEST_KINDS, KEEPER_LINES, FEATS } from "./data.js";
import {
  newGame, stageShot, dist, clamp, riverDistance, onRoad, onLake,
} from "./world.js";
import { drawScene, toWorld, VIEW } from "./render.js";
import { drawHud, awakeCount } from "./hud.js";
import { unlockAudio, bellSound, chimeSound, knockSound } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const shot = Number(params.get("shot") || 0);

const state = newGame();
if (shot >= 1 && shot <= 4) stageShot(state, shot);

const keys = new Set();
let lastTs = 0;

addEventListener("keydown", (e) => {
  unlockAudio();
  const k = e.key.toLowerCase();
  keys.add(k);
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
  if (k >= "1" && k <= "5") selectTool(Number(k) - 1);
  if (k === "e") tryWakeTown();
  if (k === " ") toggleCart();
  if (k === "m") toggleVista();
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));

canvas.addEventListener("pointerdown", (e) => {
  unlockAudio();
  const rect = canvas.getBoundingClientRect();
  const sx = ((e.clientX - rect.left) / rect.width) * VIEW.w;
  const sy = ((e.clientY - rect.top) / rect.height) * VIEW.h;
  // Clicking the hotbar selects a tool; clicking the world sets a route.
  const slot = 78, gap = 10;
  const totalW = TOOLS.length * slot + (TOOLS.length - 1) * gap;
  const x0 = (VIEW.w - totalW) / 2, y0 = VIEW.h - 34 - slot - 8;
  if (sy >= y0 && sy <= y0 + slot && sx >= x0 && sx <= x0 + totalW) {
    selectTool(clamp(Math.floor((sx - x0) / (slot + gap)), 0, TOOLS.length - 1));
    return;
  }
  const w = toWorld(state, sx, sy);
  state.waypoint = { x: clamp(w.x, 40, WORLD.w - 40), y: clamp(w.y, 40, WORLD.h - 40) };
  knockSound();
});

function selectTool(i) {
  if (state.tool === i) return;
  state.tool = i;
  chimeSound(i);
}

let vista = false;
function toggleVista() {
  vista = !vista;
  state.cam.scale = vista ? 0.21 : 0.5;
  chimeSound(vista ? 4 : 1);
}

function toggleCart() {
  if (state.cart.mounted) {
    state.cart.mounted = false;
    state.cart.x = state.hero.x + 90;
    state.cart.y = state.hero.y + 40;
    knockSound();
  } else if (dist(state.hero.x, state.hero.y, state.cart.x, state.cart.y) < 220) {
    state.cart.mounted = true;
    knockSound();
    awardFeat("Cart Captain");
  }
}

function awardFeat(name) {
  if (!FEATS.includes(name) || state.feats.has(name)) return;
  state.feats.add(name);
  state.score += 50;
  state.banner = { title: `FEAT — ${name}`, sub: `${state.feats.size}/27 feats earned`, until: state.time + 3.4 };
  chimeSound(3);
}

function tryWakeTown() {
  const town = state.towns.find(
    (t) => !t.awake && dist(state.hero.x, state.hero.y, t.x, t.y) < 380,
  );
  if (town) wakeTown(town);
}

function wakeTown(town) {
  town.awake = true;
  town.waking = 0.01;
  const kind = QUEST_KINDS[state.questKind % QUEST_KINDS.length];
  const reward = town.id === state.questTown ? kind.reward : 16;
  state.dawn = clamp(state.dawn + reward, 0, 120);
  state.dawnRadius += 26; // every awakened town widens the morning
  state.score += 100;
  bellSound();
  const awake = awakeCount(state);
  state.banner = {
    title: `+1 TOWN AWAKE — ${awake}/24`,
    sub: `${town.name} rings its dawn bell · +${reward} dawn-minutes`,
    until: state.time + 4,
  };
  state.speech = {
    who: town.keeper,
    line: KEEPER_LINES[town.id % KEEPER_LINES.length],
    until: state.time + 6,
  };
  if (awake === 2) awardFeat("Town Waker");
  if (awake === 5) awardFeat("Five Hearths");
  if (awake === 12) awardFeat("Half the Continent");
  if (awake === 24) awardFeat("The Whole Dawn");
  // Next quest: nearest sleeping town, next errand kind.
  const sleeping = state.towns.filter((t) => !t.awake);
  if (sleeping.length) {
    sleeping.sort((a, b) =>
      dist(state.hero.x, state.hero.y, a.x, a.y) - dist(state.hero.x, state.hero.y, b.x, b.y));
    state.questTown = sleeping[0].id;
    state.questKind = (state.questKind + 1) % QUEST_KINDS.length;
    state.waypoint = { x: sleeping[0].x, y: sleeping[0].y };
  }
}

function update(dt) {
  state.time += dt;
  const { hero } = state;
  // --- movement input (keyboard, or follow the clicked route) ---
  let mx = 0, my = 0;
  if (keys.has("a") || keys.has("arrowleft")) mx -= 1;
  if (keys.has("d") || keys.has("arrowright")) mx += 1;
  if (keys.has("w") || keys.has("arrowup")) my -= 1;
  if (keys.has("s") || keys.has("arrowdown")) my += 1;
  const sprinting = (keys.has("shift")) && state.stamina > 1 && !state.cart.mounted;
  if (mx === 0 && my === 0 && state.waypoint && keys.has("f")) {
    const dx = state.waypoint.x - hero.x, dy = state.waypoint.y - hero.y;
    const d = Math.hypot(dx, dy);
    if (d > 30) { mx = dx / d; my = dy / d; }
  }
  const len = Math.hypot(mx, my);
  hero.moving = len > 0;
  if (hero.moving) {
    mx /= len; my /= len;
    if (mx !== 0) hero.face = mx > 0 ? 1 : -1;
    // --- speed: cart flies on roads and ice, feet are steady anywhere ---
    let speed = 300;
    if (sprinting) { speed = 470; state.stamina = clamp(state.stamina - dt * 26, 0, 100); }
    if (state.cart.mounted) {
      speed = onRoad(hero.x, hero.y, state.roads) || onLake(hero.x, hero.y) ? 660 : 380;
      if (onLake(hero.x, hero.y)) awardFeat("Ice Sailor");
      if (onRoad(hero.x, hero.y, state.roads)) awardFeat("Road Runner");
    }
    const nx = clamp(hero.x + mx * speed * dt, 50, WORLD.w - 50);
    const ny = clamp(hero.y + my * speed * dt, 50, WORLD.h - 50);
    // Rivers block feet and wheels alike — unless a bridge is near or
    // the bridge kit (tool 4) is in hand.
    const crossing = riverDistance(nx, ny) < 40;
    const nearBridge = state.bridges.some((b) => dist(nx, ny, b.x, b.y) < 150);
    if (!crossing || nearBridge || TOOLS[state.tool].id === "bridge") {
      if (crossing && TOOLS[state.tool].id === "bridge") awardFeat("Bridge Builder");
      if (crossing) awardFeat("River Crosser");
      hero.x = nx; hero.y = ny;
    } else {
      // Slide along the bank instead of sticking.
      if (riverDistance(nx, hero.y) >= 40) hero.x = nx;
      else if (riverDistance(hero.x, ny) >= 40) hero.y = ny;
    }
    hero.walkPhase += dt * (state.cart.mounted ? 4 : sprinting ? 13 : 9);
  }
  if (!sprinting) state.stamina = clamp(state.stamina + dt * 14, 0, 100);
  if (state.cart.mounted) { state.cart.x = hero.x; state.cart.y = hero.y; state.cart.face = hero.face; }

  // --- dawn economy: night drinks the orb, hearths refill it ---
  const tool = TOOLS[state.tool];
  const nearAwake = state.towns.some((t) => t.awake && dist(hero.x, hero.y, t.x, t.y) < 380);
  if (nearAwake) {
    state.dawn = clamp(state.dawn + dt * 7, 0, 120);
  } else {
    const deepNight = state.towns.every((t) => dist(hero.x, hero.y, t.x, t.y) > 700);
    let drain = 0.85 * tool.drainMul;
    if (deepNight && tool.id !== "cloak") drain *= 1.7;
    if (deepNight) awardFeat("Night Walker");
    state.dawn = clamp(state.dawn - dt * drain, 0, 120);
    if (state.dawn <= 0) {
      // The orb gutters: fall back to the nearest awakened hearth.
      const hearths = state.towns.filter((t) => t.awake);
      hearths.sort((a, b) => dist(hero.x, hero.y, a.x, a.y) - dist(hero.x, hero.y, b.x, b.y));
      if (hearths.length) { hero.x = hearths[0].x + 160; hero.y = hearths[0].y + 120; }
      state.dawn = 42;
      state.banner = {
        title: "THE ORB GUTTERED",
        sub: "you wake by the nearest hearth — dawn refills there",
        until: state.time + 4,
      };
    }
  }

  // --- towns wake as dawn washes over them (bell tool wakes faster) ---
  const reach = state.dawnRadius * tool.radiusMul * (tool.id === "bell" ? 1.18 : 1);
  for (const town of state.towns) {
    if (town.awake) {
      if (town.waking > 0 && town.waking < 1) town.waking = clamp(town.waking + dt * 0.4, 0, 1);
      continue;
    }
    if (dist(hero.x, hero.y, town.x, town.y) < reach * 0.62) wakeTown(town);
  }

  // --- landmark discovery ---
  for (const lm of state.landmarks) {
    if (state.visitedLandmarks.has(lm.id)) continue;
    if (dist(hero.x, hero.y, lm.x, lm.y) < 150) {
      state.visitedLandmarks.add(lm.id);
      state.score += 10;
      state.dawn = clamp(state.dawn + 2, 0, 120);
      state.banner = {
        title: `${lm.label} of ${lm.town}`,
        sub: `landmark ${state.visitedLandmarks.size}/288 discovered · +2 dawn`,
        until: state.time + 3,
      };
      chimeSound(state.visitedLandmarks.size);
      if (lm.kind === "lighthouse") awardFeat("Lighthouse Friend");
      if (lm.kind === "sun-dial") awardFeat("Sundial Reader");
      if (lm.kind === "hot-spring") awardFeat("Hot Spring Bather");
      if (lm.kind === "standing-stones") awardFeat("Stone Circle Pilgrim");
    }
  }

  // --- camera follows with lookahead toward the facing / route ---
  const lookX = hero.face * 130;
  const tx = hero.x + lookX, ty = hero.y - 30;
  const ease = 1 - Math.pow(0.0015, dt);
  state.cam.x += (tx - state.cam.x) * ease;
  state.cam.y += (ty - state.cam.y) * ease;
  const halfW = VIEW.w / 2 / state.cam.scale, halfH = VIEW.h / 2 / state.cam.scale;
  state.cam.x = clamp(state.cam.x, Math.min(halfW, WORLD.w / 2), Math.max(WORLD.w - halfW, WORLD.w / 2));
  state.cam.y = clamp(state.cam.y, Math.min(halfH, WORLD.h / 2), Math.max(WORLD.h - halfH, WORLD.h / 2));
}

function frame(ts) {
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  if (!shot) update(dt);
  drawScene(ctx, state);
  drawHud(ctx, state);
  requestAnimationFrame(frame);
}

drawScene(ctx, state);
drawHud(ctx, state);
window.__dawnwalkerReady = true;
requestAnimationFrame(frame);
