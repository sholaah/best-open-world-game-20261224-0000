// hud.js — dense readable HUD: giant ink count, task banner, minimap, tool hotbar, counts footer.
import { COUNTS, TOOLS } from './data.js';
import { islands, WORLD_W, WORLD_H } from './world.js';
import { W, H } from './render.js';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = 'rgba(18,12,44,.78)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,209,102,.75)'; ctx.stroke();
}
export function drawHud(ctx, state) {
  ctx.textAlign = 'left';
  // Ink: giant number + meter (top-left).
  panel(ctx, 16, 14, 236, 96);
  ctx.fillStyle = '#ffd166'; ctx.font = '900 62px Georgia, serif';
  ctx.fillText(String(Math.floor(state.ink)), 30, 78);
  ctx.font = '800 17px Georgia, serif'; ctx.fillStyle = '#ffeec2';
  ctx.fillText('INK', 138, 44);
  ctx.font = '700 13px Georgia, serif'; ctx.fillStyle = '#b8c7ff';
  ctx.fillText('draw to travel', 138, 64);
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.roundRect(30, 88, 204, 12, 6); ctx.fill();
  const frac = Math.max(0, Math.min(1, state.ink / 120));
  const mg = ctx.createLinearGradient(30, 0, 234, 0);
  mg.addColorStop(0, '#39c2ff'); mg.addColorStop(1, '#ffd166');
  ctx.fillStyle = mg; ctx.beginPath(); ctx.roundRect(30, 88, 204 * frac, 12, 6); ctx.fill();
  // Task banner (top-centre, clear of the hero).
  panel(ctx, 392, 14, 496, 66);
  const q = state.quest;
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd166'; ctx.font = '900 15px Georgia, serif';
  ctx.fillText(state.celebrate > 0 ? 'QUEST COMPLETE' : `QUEST · ${islands[q.from].name} → ${islands[q.to].name}`, 640, 38);
  ctx.fillStyle = '#ffffff'; ctx.font = '700 19px Georgia, serif';
  ctx.fillText(state.celebrate > 0 ? `Delivered! +${q.reward} ink · ${state.featsDone}/${COUNTS.feats} feats`
    : `${q.type}  ·  reward ${q.reward} ink`, 640, 64);
  // Minimap (top-right) that matches the world: islands, ink, route, you.
  // Panel extends below the map to house the connected counter on clean HUD,
  // clear of the diagonal bridge that used to cross the bare text.
  const mx = W - 262, my = 14, mw = 246, mh = 196, mapH = 158;
  panel(ctx, mx, my, mw, mh);
  ctx.save(); ctx.beginPath(); ctx.roundRect(mx + 6, my + 6, mw - 12, mapH - 12, 10); ctx.clip();
  ctx.fillStyle = '#123a5e'; ctx.fillRect(mx, my, mw, mapH);
  const sx = (x) => mx + 10 + (x / WORLD_W) * (mw - 20), sy = (y) => my + 10 + (y / WORLD_H) * (mapH - 20);
  for (const s of state.strokes) {
    ctx.strokeStyle = s.kind === 'river' ? '#39c2ff' : s.kind === 'bridge' ? '#ffd166' : 'rgba(255,233,176,.8)';
    ctx.lineWidth = 2.4; ctx.beginPath();
    s.pts.forEach((p, i) => (i ? ctx.lineTo(sx(p.x), sy(p.y)) : ctx.moveTo(sx(p.x), sy(p.y)))); ctx.stroke();
  }
  for (const isl of islands) {
    ctx.fillStyle = isl.hue[0]; ctx.beginPath();
    ctx.ellipse(sx(isl.x), sy(isl.y), 13, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f2d492'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  const target = islands[q.to];
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(sx(target.x), sy(target.y), 6 + Math.sin(state.t * 4) * 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(sx(state.player.x), sy(state.player.y), 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e63946'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,209,102,.4)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(mx + 12, my + mapH + 2); ctx.lineTo(mx + mw - 12, my + mapH + 2); ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd166'; ctx.font = '900 24px Georgia, serif';
  ctx.fillText(`${state.connected}/${COUNTS.islands}`, mx + 16, my + mh - 12);
  ctx.font = '700 15px Georgia, serif'; ctx.fillStyle = '#ffeec2';
  ctx.fillText('islands connected', mx + 78, my + mh - 12);
  // Controls: one small line under the ink panel, so the world stays visible.
  panel(ctx, 16, 118, 268, 30);
  ctx.fillStyle = '#ffeec2'; ctx.font = '800 13px Georgia, serif';
  ctx.fillText('WASD walk/sail · drag draw · 1–6 tools', 28, 138);
  // Tool hotbar (bottom-centre).
  const bw = 104, gap = 8, total = TOOLS.length * bw + (TOOLS.length - 1) * gap, hx = (W - total) / 2, hy = H - 108;
  TOOLS.forEach((tool, i) => {
    const x = hx + i * (bw + gap), active = state.tool === tool.id;
    ctx.beginPath(); ctx.roundRect(x, hy, bw, 72, 12);
    ctx.fillStyle = active ? 'rgba(80,52,8,.92)' : 'rgba(18,12,44,.78)'; ctx.fill();
    ctx.lineWidth = active ? 4 : 2; ctx.strokeStyle = active ? '#ffd166' : 'rgba(255,255,255,.35)'; ctx.stroke();
    ctx.strokeStyle = tool.color; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 16, hy + 34); ctx.quadraticCurveTo(x + bw / 2, hy + 14, x + bw - 16, hy + 32); ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = '800 15px Georgia, serif';
    ctx.fillText(tool.name, x + bw / 2, hy + 58);
    ctx.fillStyle = '#ffd166'; ctx.font = '900 14px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(tool.key, x + 8, hy + 20);
    ctx.fillStyle = '#b8c7ff'; ctx.font = '700 12px Georgia, serif'; ctx.textAlign = 'right';
    ctx.fillText(tool.cost ? `${tool.cost} ink` : 'refund', x + bw - 8, hy + 20);
  });
  // Counts footer strip.
  ctx.fillStyle = 'rgba(10,6,30,.88)'; ctx.fillRect(0, H - 30, W, 30);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(0, H - 30, W, 2);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffeec2'; ctx.font = '800 16px Georgia, serif';
  ctx.fillText(`${COUNTS.islands} islands · ${COUNTS.landmarks} landmarks · ${COUNTS.quests} quests · `
    + `${COUNTS.tools} ink tools · ${COUNTS.cartographers} cartographers · ${COUNTS.feats} feats`, W / 2, H - 9);
  if (state.message) {
    ctx.font = '900 24px Georgia, serif'; ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 8;
    ctx.fillText(state.message, W / 2, 128); ctx.shadowBlur = 0;
  }
  ctx.textAlign = 'left';
}
