// DAWNWALKER — HUD: dawn meter, quest banner, continent minimap that
// matches the world, tool hotbar, feat banner, keeper speech, footer.
import { WORLD, BIOMES, RIVERS, LAKES, TOOLS, QUEST_KINDS, countsLine } from "./data.js";
import { dist, clamp } from "./world.js";
import { roundRect, VIEW } from "./render.js";

const PANEL = "rgba(14,20,44,0.86)";
const GOLD = "#ffd977";
const PALE = "#e8eefb";

function panel(ctx, x, y, w, h, r = 12) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = "rgba(255,205,110,0.55)";
  ctx.lineWidth = 1.6; ctx.stroke();
}

export function awakeCount(state) {
  return state.towns.filter((t) => t.awake).length;
}

export function questText(state) {
  const town = state.towns[state.questTown];
  const kind = QUEST_KINDS[state.questKind % QUEST_KINDS.length];
  const paces = Math.round(dist(state.hero.x, state.hero.y, town.x, town.y) / 3);
  return {
    town, kind, paces,
    headline: `QUEST · ${kind.verb} ${town.name} — ${paces} paces · reward +${kind.reward} dawn`,
    sub: `${town.name} trades in ${town.trade} · keeper ${town.keeper}`,
  };
}

export function drawHud(ctx, state) {
  drawDawnMeter(ctx, state);
  drawQuestBanner(ctx, state);
  drawMinimap(ctx, state);
  if (state.banner && state.time < state.banner.until) drawFeatBanner(ctx, state);
  if (state.speech && state.time < state.speech.until) drawSpeech(ctx, state);
  drawHotbar(ctx, state);
  drawFooter(ctx, state);
  drawInteractPrompt(ctx, state);
}

function drawDawnMeter(ctx, state) {
  const x = 16, y = 102, w = 218, h = 128;
  panel(ctx, x, y, w, h);
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  ctx.fillStyle = GOLD;
  ctx.font = "700 15px Georgia, serif";
  ctx.fillText("★ DAWN-MINUTES", x + 14, y + 26);
  ctx.fillStyle = "#fff6da";
  ctx.font = "800 58px Georgia, serif";
  ctx.fillText(String(Math.max(0, Math.round(state.dawn))), x + 12, y + 82);
  ctx.fillStyle = PALE;
  ctx.font = "600 15px Georgia, serif";
  ctx.fillText(`/ 120 in the orb`, x + 108, y + 82);
  // Dawn bar.
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  roundRect(ctx, x + 14, y + 92, w - 28, 12, 6); ctx.fill();
  const frac = clamp(state.dawn / 120, 0, 1);
  const g = ctx.createLinearGradient(x + 14, 0, x + w - 14, 0);
  g.addColorStop(0, "#f59e2e"); g.addColorStop(1, "#ffe9a8");
  ctx.fillStyle = g;
  if (frac > 0.01) { roundRect(ctx, x + 14, y + 92, (w - 28) * frac, 12, 6); ctx.fill(); }
  ctx.fillStyle = GOLD;
  ctx.font = "700 15.5px Georgia, serif";
  ctx.fillText(`🏠 ${awakeCount(state)}/24 towns awake`, x + 14, y + 122);
}

function drawQuestBanner(ctx, state) {
  const q = questText(state);
  const w = 648, x = (VIEW.w - w) / 2, y = 102, h = 60;
  panel(ctx, x, y, w, h);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff0cd";
  ctx.font = "800 19px Georgia, serif";
  ctx.fillText(q.headline, VIEW.w / 2, y + 28);
  ctx.fillStyle = "rgba(220,232,251,0.92)";
  ctx.font = "600 14.5px Georgia, serif";
  ctx.fillText(q.sub, VIEW.w / 2, y + 50);
}

function drawMinimap(ctx, state) {
  const w = 240, h = 158, x = VIEW.w - w - 16, y = 102;
  panel(ctx, x, y, w, h);
  const mx = x + 11, my = y + 28, mw = w - 22, mh = h - 42;
  const px = (wx) => mx + (wx / WORLD.w) * mw;
  const py = (wy) => my + (wy / WORLD.h) * mh;
  // Night continent base.
  ctx.save();
  roundRect(ctx, mx, my, mw, mh, 8); ctx.clip();
  ctx.fillStyle = "#16244c";
  ctx.fillRect(mx, my, mw, mh);
  for (const b of BIOMES) {
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = b.ground;
    ctx.beginPath();
    ctx.ellipse(px(b.cx), py(b.cy), (b.r / WORLD.w) * mw, (b.r / WORLD.h) * mh, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const lake of LAKES) {
    ctx.fillStyle = "#b9d9e8";
    ctx.beginPath();
    ctx.ellipse(px(lake.cx), py(lake.cy), (lake.rx / WORLD.w) * mw, (lake.ry / WORLD.h) * mh, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#3d7ea6"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
  for (const river of RIVERS) {
    ctx.beginPath();
    river.pts.forEach(([rx, ry], i) => (i === 0 ? ctx.moveTo(px(rx), py(ry)) : ctx.lineTo(px(rx), py(ry))));
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(255,214,140,0.55)"; ctx.lineWidth = 1.3;
  for (const road of state.roads) {
    ctx.beginPath();
    ctx.moveTo(px(road.pts[0][0]), py(road.pts[0][1]));
    ctx.quadraticCurveTo(px(road.pts[1][0]), py(road.pts[1][1]), px(road.pts[2][0]), py(road.pts[2][1]));
    ctx.stroke();
  }
  // Dawn circle around the hero.
  const dawnR = (state.dawnRadius * TOOLS[state.tool].radiusMul / WORLD.w) * mw;
  const dawnGlow = ctx.createRadialGradient(px(state.hero.x), py(state.hero.y), 2, px(state.hero.x), py(state.hero.y), dawnR);
  dawnGlow.addColorStop(0, "rgba(255,220,140,0.75)");
  dawnGlow.addColorStop(1, "rgba(255,180,80,0.05)");
  ctx.fillStyle = dawnGlow;
  ctx.beginPath(); ctx.arc(px(state.hero.x), py(state.hero.y), dawnR, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,214,110,0.95)"; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(px(state.hero.x), py(state.hero.y), dawnR, 0, Math.PI * 2); ctx.stroke();
  // Dashed route to the quest town.
  const qt = state.towns[state.questTown];
  ctx.strokeStyle = "#ffcd5c"; ctx.lineWidth = 2.2; ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(px(state.hero.x), py(state.hero.y));
  ctx.lineTo(px(qt.x), py(qt.y));
  ctx.stroke();
  ctx.setLineDash([]);
  // Towns: gold sun = awake, dark blue moon = asleep.
  for (const town of state.towns) {
    ctx.fillStyle = town.awake ? "#ffd977" : "#2c4470";
    ctx.strokeStyle = town.awake ? "#fff3c4" : "#8fb0dd";
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(px(town.x), py(town.y), town.awake ? 5 : 4.4, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  // Quest flag + hero dot.
  ctx.fillStyle = "#f2a541";
  ctx.beginPath();
  ctx.moveTo(px(qt.x), py(qt.y) - 13); ctx.lineTo(px(qt.x) + 11, py(qt.y) - 9); ctx.lineTo(px(qt.x), py(qt.y) - 5);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#f59e2e"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(px(state.hero.x), py(state.hero.y), 5.5, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.textAlign = "left";
  ctx.fillStyle = GOLD;
  ctx.font = "800 15px Georgia, serif";
  ctx.fillText(`★ NOCTARA — ${awakeCount(state)}/24 awake`, x + 12, y + 21);
  ctx.fillStyle = PALE;
  ctx.font = "600 12.5px Georgia, serif";
  ctx.textAlign = "right";
  ctx.fillText("dawn front →", x + w - 12, y + h - 5);
}

function drawFeatBanner(ctx, state) {
  const { title, sub } = state.banner;
  ctx.font = "800 27px Georgia, serif";
  const w = Math.max(ctx.measureText(title).width, 380) + 64;
  const x = (VIEW.w - w) / 2, y = 174, h = 66;
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, "rgba(122,72,14,0.94)");
  g.addColorStop(0.5, "rgba(168,102,20,0.94)");
  g.addColorStop(1, "rgba(122,72,14,0.94)");
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff6da";
  ctx.fillText(`★ ${title} ★`, VIEW.w / 2, y + 34);
  ctx.font = "600 15.5px Georgia, serif";
  ctx.fillStyle = "#ffe9b0";
  ctx.fillText(sub, VIEW.w / 2, y + 56);
}

function drawSpeech(ctx, state) {
  const x = 16, y = 478, w = 392, h = 104;
  panel(ctx, x, y, w, h, 14);
  ctx.fillStyle = PANEL; // speech tail
  ctx.beginPath();
  ctx.moveTo(x + w - 70, y); ctx.lineTo(x + w - 34, y); ctx.lineTo(x + w - 16, y - 26);
  ctx.closePath(); ctx.fill();
  ctx.textAlign = "left";
  ctx.fillStyle = GOLD;
  ctx.font = "800 17px Georgia, serif";
  ctx.fillText(`💬 ${state.speech.who}`, x + 16, y + 30);
  ctx.fillStyle = "#fff6da";
  ctx.font = "italic 600 18.5px Georgia, serif";
  wrapText(ctx, `“${state.speech.line}”`, x + 16, y + 58, w - 32, 24);
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(" ");
  let line = "", yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = word; yy += lineH;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}

const TOOL_ICONS = ["🌞", "🏮", "🔔", "🌉", "🧥"];

function drawHotbar(ctx, state) {
  const slot = 78, gap = 10;
  const totalW = TOOLS.length * slot + (TOOLS.length - 1) * gap;
  const x0 = (VIEW.w - totalW) / 2, y = VIEW.h - 34 - slot - 8;
  // Selected tool note pill above the bar.
  const tool = TOOLS[state.tool];
  ctx.font = "700 15.5px Georgia, serif";
  const note = `${tool.name} — ${tool.note}`;
  const nw = ctx.measureText(note).width + 30;
  panel(ctx, (VIEW.w - nw) / 2, y - 36, nw, 28, 14);
  ctx.fillStyle = "#ffe9b0";
  ctx.textAlign = "center";
  ctx.fillText(note, VIEW.w / 2, y - 17);
  TOOLS.forEach((t, i) => {
    const x = x0 + i * (slot + gap);
    const selected = i === state.tool;
    ctx.fillStyle = selected ? "rgba(122,72,14,0.92)" : PANEL;
    roundRect(ctx, x, y, slot, slot, 12); ctx.fill();
    ctx.strokeStyle = selected ? GOLD : "rgba(190,214,244,0.4)";
    ctx.lineWidth = selected ? 3 : 1.6; ctx.stroke();
    if (selected) {
      ctx.strokeStyle = "rgba(255,217,119,0.35)"; ctx.lineWidth = 7;
      roundRect(ctx, x - 3, y - 3, slot + 6, slot + 6, 15); ctx.stroke();
    }
    ctx.font = "34px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(TOOL_ICONS[i], x + slot / 2, y + 42);
    ctx.fillStyle = selected ? "#fff6da" : PALE;
    ctx.font = "700 12.5px Georgia, serif";
    ctx.fillText(t.name, x + slot / 2, y + 62);
    // Key badge.
    ctx.fillStyle = selected ? GOLD : "rgba(255,255,255,0.85)";
    roundRect(ctx, x + 5, y + 5, 19, 19, 5); ctx.fill();
    ctx.fillStyle = "#3a2a10";
    ctx.font = "800 13px Georgia, serif";
    ctx.fillText(t.key, x + 14.5, y + 19.5);
  });
  // Stamina pips left of the bar, score right of it.
  ctx.textAlign = "right";
  ctx.fillStyle = PALE;
  ctx.font = "700 14.5px Georgia, serif";
  ctx.fillText("stamina", x0 - 16, y + 26);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  roundRect(ctx, x0 - 116, y + 34, 100, 10, 5); ctx.fill();
  ctx.fillStyle = "#8fd07a";
  const sf = clamp(state.stamina / 100, 0, 1);
  if (sf > 0.01) { roundRect(ctx, x0 - 116, y + 34, 100 * sf, 10, 5); ctx.fill(); }
  ctx.textAlign = "left";
  ctx.fillStyle = GOLD;
  ctx.font = "800 17px Georgia, serif";
  ctx.fillText(`★ ${state.score}`, x0 + totalW + 16, y + 30);
  ctx.fillStyle = PALE;
  ctx.font = "600 13px Georgia, serif";
  ctx.fillText(`${state.feats.size}/27 feats`, x0 + totalW + 16, y + 52);
}

function drawFooter(ctx, state) {
  const h = 34, y = VIEW.h - h;
  ctx.fillStyle = "rgba(9,13,32,0.92)";
  ctx.fillRect(0, y, VIEW.w, h);
  ctx.fillStyle = "rgba(255,205,110,0.7)";
  ctx.fillRect(0, y, VIEW.w, 2);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = GOLD;
  ctx.font = "800 17px Georgia, serif";
  ctx.fillText("★ DAWNWALKER", 16, y + h / 2 + 1);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff0cd";
  ctx.font = "700 16.5px Georgia, serif";
  ctx.fillText(countsLine(), VIEW.w / 2, y + h / 2 + 1);
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(220,232,251,0.92)";
  ctx.font = "600 13.5px Georgia, serif";
  ctx.fillText("WASD walk · Shift sprint · E wake · Space cart · click = route", VIEW.w - 16, y + h / 2 + 1);
  ctx.textBaseline = "alphabetic";
  void state;
}

function drawInteractPrompt(ctx, state) {
  if (state.shot) return;
  const near = state.towns.find((t) => !t.awake && dist(state.hero.x, state.hero.y, t.x, t.y) < 330);
  const nearCart = !state.cart.mounted && dist(state.hero.x, state.hero.y, state.cart.x, state.cart.y) < 190;
  let text = null;
  if (near) text = `Press E — bring dawn to ${near.name}`;
  else if (state.cart.mounted) text = "Space — step off the dawn-cart";
  else if (nearCart) text = "Space — ride the dawn-cart (fast on roads & ice)";
  if (!text) return;
  ctx.font = "800 18px Georgia, serif";
  const w = ctx.measureText(text).width + 44;
  panel(ctx, (VIEW.w - w) / 2, 500, w, 40, 20);
  ctx.fillStyle = "#fff6da";
  ctx.textAlign = "center";
  ctx.fillText(text, VIEW.w / 2, 527);
}
