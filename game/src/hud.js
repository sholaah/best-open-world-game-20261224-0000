// HUD: big readable numbers, quest banner, world-true minimap, sky-tool hotbar, footer counts.
import { COUNTS, SKY_TOOLS } from "./data.js";

function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = "rgba(26,22,44,0.88)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = "rgba(255,217,163,0.65)"; ctx.lineWidth = 1.8; ctx.stroke();
}
function bar(ctx, x, y, w, h, frac, colour) {
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(h, w * Math.min(1, Math.max(0, frac))), h, h / 2); ctx.fill();
}

export function drawHud(ctx, state, view) {
  const w = state.whale;
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";

  // ---- top-left: title + big numbers ----
  panel(ctx, 16, 14, 276, 166);
  ctx.fillStyle = "#ffe9b8"; ctx.font = "900 27px system-ui, sans-serif";
  ctx.fillText("🐋 WHALEBORNE", 32, 48);
  ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.font = "600 12px system-ui, sans-serif";
  ctx.fillText("your whole town rides a living sky-whale", 32, 67);
  ctx.fillStyle = "#ffffff"; ctx.font = "900 44px system-ui, sans-serif";
  ctx.fillText(String(Math.round(w.energy)), 32, 118);
  ctx.font = "700 12px system-ui, sans-serif"; ctx.fillStyle = "#9ae8ff";
  ctx.fillText("WHALE-ENERGY", 110, 96);
  bar(ctx, 110, 102, 146, 11, w.energy / 100, "#4fd0e8");
  ctx.font = "700 10.5px system-ui, sans-serif"; ctx.fillStyle = "#ffd24d";
  ctx.fillText("TAILWIND", 110, 130);
  bar(ctx, 168, 121, 88, 9, w.stamina / 100, "#ffd24d");
  ctx.font = "800 16px system-ui, sans-serif"; ctx.fillStyle = "#ffe9b8";
  ctx.fillText(`📦 ${w.cargo} cargo    🧑‍🤝‍🧑 ${w.passengers} aboard`, 32, 152);
  ctx.fillText(`🪙 ${w.coin} coin    🦐 ${w.krill} krill`, 32, 173);

  // ---- top-centre: quest banner ----
  if (state.quest) {
    const q = state.quest;
    const target = state.islands[q.targetIndex];
    const dist = Math.round(Math.hypot(target.x - w.x, target.y - w.y));
    const bw = 520, bx = (view.w - bw) / 2;
    panel(ctx, bx, 14, bw, 62, 31);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd24d"; ctx.font = "900 14px system-ui, sans-serif";
    ctx.fillText(`★ QUEST — ${q.kind.toUpperCase()}  ·  reward ${q.reward} coin`, view.w / 2, 38);
    ctx.fillStyle = "#ffffff"; ctx.font = "800 19px system-ui, sans-serif";
    ctx.fillText(`${q.verb} ${target.name}  ·  ${dist}m  →`, view.w / 2, 63);
    ctx.textAlign = "left";
  }

  // ---- top-right: minimap that matches the world ----
  const mw = 270, mh = 172, mx = view.w - mw - 16, my = 14;
  panel(ctx, mx, my, mw, mh);
  ctx.fillStyle = "#ffe9b8"; ctx.font = "900 14.5px system-ui, sans-serif";
  ctx.fillText("🗺 SKY-MAP · 36 ISLANDS", mx + 14, my + 25);
  const px = (wx) => mx + 16 + (wx / 6400) * (mw - 32);
  const py = (wy) => my + 38 + (wy / 2600) * (mh - 62);
  // route first (dark underlay + thick gold dashes) so it reads over the island dots
  if (state.waypoint) {
    ctx.lineCap = "round"; ctx.setLineDash([7, 5]);
    ctx.strokeStyle = "rgba(58,38,20,0.9)"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(px(w.x), py(w.y)); ctx.lineTo(px(state.waypoint.x), py(state.waypoint.y)); ctx.stroke();
    ctx.strokeStyle = "#ffd24d"; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(px(w.x), py(w.y)); ctx.lineTo(px(state.waypoint.x), py(state.waypoint.y)); ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const isl of state.islands) {
    ctx.fillStyle = isl.visited ? "#8fd07a" : "#f2c98a";
    ctx.beginPath(); ctx.arc(px(isl.x), py(isl.y), 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(26,22,44,0.7)"; ctx.lineWidth = 1; ctx.stroke();
  }
  // storm cell: violet blob + glyph
  const stx = Math.max(mx + 18, Math.min(mx + mw - 18, px(state.storm.x)));
  const sty = Math.max(my + 48, Math.min(my + mh - 30, py(state.storm.y)));
  ctx.fillStyle = "rgba(96,84,150,0.95)";
  ctx.beginPath(); ctx.arc(stx, sty, 14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(200,190,255,0.8)"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.font = "15px system-ui, sans-serif"; ctx.fillText("⛈", stx - 8, sty + 6);
  // quest target: pulsing gold ring + star
  if (state.waypoint) {
    const tx = px(state.waypoint.x), ty = py(state.waypoint.y);
    const pulse = 10 + Math.sin(state.time * 4) * 3;
    ctx.strokeStyle = "#ffd24d"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(tx, ty, pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffd24d"; ctx.font = "900 15px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("★", tx, ty + 5); ctx.textAlign = "left";
  }
  // the whale: white halo disc + glyph, unmissable at thumbnail size
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.beginPath(); ctx.arc(px(w.x), py(w.y), 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#2e8fb0"; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.font = "17px system-ui, sans-serif"; ctx.fillText("🐋", px(w.x) - 10, py(w.y) + 6);
  ctx.fillStyle = "rgba(255,255,255,0.78)"; ctx.font = "700 10.5px system-ui, sans-serif";
  ctx.fillText("🐋 you    ★ target    ⛈ storm", mx + 14, my + mh - 9);

  // ---- event banner (quest complete / storm warning) ----
  if (state.banner && state.time < state.bannerUntil) {
    ctx.font = "900 21px system-ui, sans-serif"; ctx.textAlign = "center";
    const tw = ctx.measureText(state.banner).width + 44;
    panel(ctx, (view.w - tw) / 2, view.h - 178, tw, 44, 22);
    ctx.fillStyle = "#ffe9b8"; ctx.fillText(state.banner, view.w / 2, view.h - 149);
    ctx.textAlign = "left";
  }
  if (state.dockedAt !== null && state.dockedAt !== undefined) {
    const isl = state.islands[state.dockedAt];
    ctx.font = "800 16px system-ui, sans-serif"; ctx.textAlign = "center";
    const label = `⚓ DOCKED at ${isl.name} — trades ${isl.trade} · press E to cast off`;
    const tw = ctx.measureText(label).width + 40;
    panel(ctx, (view.w - tw) / 2, view.h - 128, tw, 38, 19);
    ctx.fillStyle = "#b8f0c8"; ctx.fillText(label, view.w / 2, view.h - 103);
    ctx.textAlign = "left";
  }

  // ---- bottom: 6 sky tools hotbar (full names, no truncation, key badge clear of text) ----
  const slot = 156, gap = 8, total = SKY_TOOLS.length * slot + (SKY_TOOLS.length - 1) * gap;
  let hx = (view.w - total) / 2; const hy = view.h - 90;
  const icons = ["⛵", "🥁", "☁️", "🏮", "🧺", "🪝"];
  const shortDesc = ["raise town sails", "drum it away", "brake & dock",
    "reveal the route", "restore energy", "winch to dock"];
  SKY_TOOLS.forEach((tool, i) => {
    const active = (i === 0 && state.sails) || (i === 3 && state.lantern);
    panel(ctx, hx, hy, slot, 60, 13);
    if (active) { ctx.strokeStyle = "#ffd24d"; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(hx, hy, slot, 60, 13); ctx.stroke(); }
    ctx.font = "26px system-ui, sans-serif"; ctx.fillText(icons[i], hx + 10, hy + 40);
    ctx.fillStyle = "#ffffff"; ctx.font = "800 14px system-ui, sans-serif";
    ctx.fillText(tool.name, hx + 46, hy + 26);
    ctx.fillStyle = "rgba(255,255,255,0.78)"; ctx.font = "600 11px system-ui, sans-serif";
    ctx.fillText(shortDesc[i], hx + 46, hy + 45);
    // key badge bottom-right, clear of both text lines
    ctx.fillStyle = "#ffd24d"; ctx.beginPath(); ctx.arc(hx + slot - 15, hy + 45, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(58,38,20,0.85)"; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = "#3a2c1a"; ctx.font = "900 12.5px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(tool.key, hx + slot - 15, hy + 49.5); ctx.textAlign = "left";
    hx += slot + gap;
  });

  // ---- footer strip: honest counts + controls ----
  ctx.fillStyle = "rgba(24,20,40,0.88)"; ctx.fillRect(0, view.h - 26, view.w, 26);
  ctx.fillStyle = "#ffe9b8"; ctx.font = "800 14.5px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(
    `${COUNTS.islands} islands · ${COUNTS.landmarks} landmarks · ${COUNTS.quests} quests · ${COUNTS.tools} sky tools · ${COUNTS.crew} crew · ${COUNTS.feats} feats` +
    `   |   WASD steer the whale · SHIFT tailwind · CLICK waypoint · E dock · 1–6 tools · M vista map`,
    view.w / 2, view.h - 8);
  ctx.textAlign = "left";
}
