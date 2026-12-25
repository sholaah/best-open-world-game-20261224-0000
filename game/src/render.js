// render.js — painterly pseudo-3D sunset archipelago: sky, extruded islands, ink, hero.
import { ROOFS } from './data.js';
import { islands, landmarks, seededRng } from './world.js';

export const W = 1280, H = 720;
export function project(state, x, y) {
  const z = state.cam.zoom;
  return { x: W / 2 + (x - state.cam.x) * z, y: 432 + (y - state.cam.y) * z * 0.46 };
}
export function unproject(state, sx, sy) {
  const z = state.cam.zoom;
  return { x: state.cam.x + (sx - W / 2) / z, y: state.cam.y + (sy - 432) / (z * 0.46) };
}
const depth = (state, y) => Math.max(0.58, Math.min(1.28, 1 + (y - state.cam.y) / 2300));
const TAU = Math.PI * 2;

function skyAndHorizon(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, 240);
  g.addColorStop(0, '#1c0f42'); g.addColorStop(0.45, '#5b2565');
  g.addColorStop(0.78, '#c94f6d'); g.addColorStop(1, '#ffab5e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 245);
  const r = seededRng(4242);
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 90; i++) { const y = r() * 110; ctx.globalAlpha = 0.25 + r() * 0.7; ctx.fillRect(r() * W, y, 2, 2); }
  ctx.globalAlpha = 1;
  // Low sun, half-sunk behind the horizon landmarks.
  const sun = ctx.createRadialGradient(880, 212, 8, 880, 212, 190);
  sun.addColorStop(0, 'rgba(255,230,160,.95)'); sun.addColorStop(0.35, 'rgba(255,170,90,.55)'); sun.addColorStop(1, 'rgba(255,150,80,0)');
  ctx.fillStyle = sun; ctx.fillRect(640, 0, 480, 260);
  ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(880, 216, 46, 0, TAU); ctx.fill();
  // Clouds as dark ribbons.
  ctx.fillStyle = 'rgba(43,18,74,.55)';
  for (const [x, y, w] of [[120, 70, 300], [520, 44, 380], [980, 96, 340], [300, 128, 260]]) {
    ctx.beginPath(); ctx.ellipse(x, y, w / 2, 15, 0, 0, TAU); ctx.ellipse(x + 60, y - 12, w / 3, 13, 0, 0, TAU); ctx.fill();
  }
  // Giant horizon silhouettes that pull the eye forward: lighthouse, volcano, windmill, clocktower.
  ctx.fillStyle = '#2a1548';
  const sil = (x, base) => { ctx.beginPath(); ctx.moveTo(x - 130, 245); ctx.quadraticCurveTo(x, base, x + 140, 245); ctx.fill(); };
  sil(150, 196); sil(470, 178); sil(760, 205); sil(1130, 190);
  ctx.fillRect(128, 92, 30, 118); ctx.fillRect(118, 78, 50, 16); // lighthouse
  ctx.fillStyle = '#ffd166'; ctx.fillRect(136, 82, 14, 10);
  const beam = ctx.createLinearGradient(150, 86, 430, 130);
  beam.addColorStop(0, 'rgba(255,225,150,.5)'); beam.addColorStop(1, 'rgba(255,225,150,0)');
  ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(150, 84); ctx.lineTo(440, 112); ctx.lineTo(440, 152); ctx.fill();
  ctx.fillStyle = '#2a1548'; // volcano cone + lava
  ctx.beginPath(); ctx.moveTo(392, 228); ctx.lineTo(470, 108); ctx.lineTo(548, 228); ctx.fill();
  ctx.strokeStyle = '#ff7b3f'; ctx.lineWidth = 6; ctx.beginPath();
  ctx.moveTo(470, 112); ctx.quadraticCurveTo(458, 160, 478, 205); ctx.stroke();
  ctx.fillStyle = '#ffb703'; ctx.beginPath(); ctx.ellipse(470, 110, 20, 6, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2a1548'; ctx.fillRect(748, 128, 24, 92); // windmill
  ctx.save(); ctx.translate(760, 122); ctx.rotate(0.6 + state.t * 0.15);
  for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.fillRect(-4, -62, 9, 62); }
  ctx.restore();
  ctx.fillRect(1112, 84, 38, 132); ctx.beginPath(); // clocktower
  ctx.moveTo(1104, 86); ctx.lineTo(1131, 44); ctx.lineTo(1158, 86); ctx.fill();
  ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(1131, 112, 15, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#2a1548'; ctx.lineWidth = 3; ctx.beginPath();
  ctx.moveTo(1131, 112); ctx.lineTo(1131, 101); ctx.moveTo(1131, 112); ctx.lineTo(1140, 116); ctx.stroke();
}
function sea(ctx, state) {
  const g = ctx.createLinearGradient(0, 220, 0, H);
  g.addColorStop(0, '#7a4a72'); g.addColorStop(0.18, '#274b73'); g.addColorStop(0.55, '#123a5e'); g.addColorStop(1, '#0a2547');
  ctx.fillStyle = g; ctx.fillRect(0, 228, W, H - 228);
  // Parchment contour rings + wave strokes, drifting with the camera.
  const r = seededRng(777);
  ctx.lineWidth = 2;
  for (let i = 0; i < 130; i++) {
    const wx = r() * 4400, wy = r() * 2300, p = project(state, wx, wy);
    if (p.y < 238 || p.y > H + 20 || p.x < -60 || p.x > W + 60) continue;
    const s = depth(state, wy) * state.cam.zoom;
    ctx.strokeStyle = i % 5 ? 'rgba(160,220,255,.20)' : 'rgba(255,210,140,.28)';
    ctx.beginPath(); ctx.arc(p.x, p.y, (14 + r() * 30) * s, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
  }
  // Sun glitter path.
  const r2 = seededRng(99);
  ctx.fillStyle = 'rgba(255,200,110,.5)';
  for (let i = 0; i < 70; i++) { const y = 240 + r2() * 430; ctx.fillRect(880 + (r2() - 0.5) * (60 + (y - 240) * 0.5), y, 8 + r2() * 22, 2.5); }
}
function islandBlob(isl, p, s, dy = 0) {
  const r = seededRng(isl.seed);
  const pts = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU, wob = 0.86 + r() * 0.26;
    pts.push([p.x + Math.cos(a) * isl.rx * s * wob, p.y + dy + Math.sin(a) * isl.ry * s * 0.46 * wob]);
  }
  return pts;
}
function pathOf(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}
function drawLandmark(ctx, isl, p, s, t) {
  const type = isl.landmark;
  // Cap foreground landmark size (and shrink windmills, whose blades read as
  // a boat mast at full scale) so near islands never dwarf the hero/boat.
  const x = p.x, y = p.y - isl.ry * s * 0.30;
  const u = Math.min(s, 1.08) * 62 * (type === 'windmill' ? 0.62 : 1);
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(20,10,40,.35)'; ctx.beginPath(); ctx.ellipse(0, 4, u * 0.55, u * 0.14, 0, 0, TAU); ctx.fill();
  if (type === 'lighthouse' || type === 'observatory' || type === 'kite mast') {
    ctx.fillStyle = '#f4f1de'; ctx.fillRect(-u * 0.16, -u * 1.7, u * 0.32, u * 1.7);
    ctx.fillStyle = '#e63946'; ctx.fillRect(-u * 0.16, -u * 1.35, u * 0.32, u * 0.3); ctx.fillRect(-u * 0.16, -u * 0.75, u * 0.32, u * 0.3);
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, -u * 1.82, u * 0.17, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,225,150,.30)'; ctx.beginPath();
    ctx.moveTo(0, -u * 1.82); ctx.lineTo(u * 2.4, -u * 2.15 + Math.sin(t) * 6); ctx.lineTo(u * 2.4, -u * 1.45 + Math.sin(t) * 6); ctx.fill();
  } else if (type === 'windmill') {
    ctx.fillStyle = '#e9d8a6'; ctx.beginPath(); ctx.moveTo(-u * 0.34, 0); ctx.lineTo(-u * 0.16, -u * 1.5); ctx.lineTo(u * 0.16, -u * 1.5); ctx.lineTo(u * 0.34, 0); ctx.fill();
    ctx.fillStyle = '#9d0208'; ctx.beginPath(); ctx.moveTo(-u * 0.24, -u * 1.5); ctx.lineTo(0, -u * 1.85); ctx.lineTo(u * 0.24, -u * 1.5); ctx.fill();
    ctx.save(); ctx.translate(0, -u * 1.42); ctx.rotate(0.5 + t * 0.4); ctx.fillStyle = '#fff8e7';
    for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.fillRect(-u * 0.05, -u * 1.05, u * 0.13, u * 1.05); }
    ctx.restore();
  } else if (type === 'volcano') {
    ctx.fillStyle = '#4a2c4a'; ctx.beginPath(); ctx.moveTo(-u * 1.15, 0); ctx.lineTo(0, -u * 1.9); ctx.lineTo(u * 1.15, 0); ctx.fill();
    ctx.fillStyle = '#ff7b3f'; ctx.beginPath(); ctx.ellipse(0, -u * 1.9, u * 0.26, u * 0.09, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ffb703'; ctx.lineWidth = u * 0.09; ctx.beginPath();
    ctx.moveTo(0, -u * 1.85); ctx.quadraticCurveTo(-u * 0.2, -u, u * 0.12, -u * 0.2); ctx.stroke();
  } else if (type === 'clocktower' || type === 'bell arch' || type === 'stone compass') {
    ctx.fillStyle = '#8d6e63'; ctx.fillRect(-u * 0.26, -u * 1.9, u * 0.52, u * 1.9);
    ctx.fillStyle = '#5e35b1'; ctx.beginPath(); ctx.moveTo(-u * 0.36, -u * 1.9); ctx.lineTo(0, -u * 2.5); ctx.lineTo(u * 0.36, -u * 1.9); ctx.fill();
    ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(0, -u * 1.55, u * 0.19, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3e2723'; ctx.lineWidth = 3; ctx.beginPath();
    ctx.moveTo(0, -u * 1.55); ctx.lineTo(0, -u * 1.7); ctx.moveTo(0, -u * 1.55); ctx.lineTo(u * 0.12, -u * 1.5); ctx.stroke();
  } else {
    ctx.fillStyle = '#6d4c41'; ctx.fillRect(-u * 0.3, -u * 1.25, u * 0.6, u * 1.25);
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, -u * 1.25, u * 0.34, Math.PI, 0); ctx.fill();
    ctx.fillRect(-3, -u * 1.95, 6, u * 0.4);
    ctx.fillStyle = '#ef476f'; ctx.beginPath(); ctx.moveTo(3, -u * 1.95); ctx.lineTo(u * 0.55, -u * 1.8); ctx.lineTo(3, -u * 1.65); ctx.fill();
  }
  ctx.restore();
}
function drawIsland(ctx, state, isl) {
  const p = project(state, isl.x, isl.y);
  if (p.x < -520 || p.x > W + 520 || p.y < 60 || p.y > H + 260) return;
  const s = depth(state, isl.y) * state.cam.zoom;
  const cliff = 34 * s;
  // Extruded cliff wall, then the lit top.
  pathOf(ctx, islandBlob(isl, p, s, cliff)); ctx.fillStyle = isl.hue[1]; ctx.fill();
  ctx.save(); pathOf(ctx, islandBlob(isl, p, s, cliff)); ctx.clip();
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(p.x - isl.rx * s, p.y + isl.ry * s * 0.1, isl.rx * s * 2, cliff + isl.ry * s);
  const r = seededRng(isl.seed + 5); ctx.strokeStyle = 'rgba(255,220,170,.25)'; ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) { const x = p.x + (r() - 0.5) * isl.rx * s * 1.5; ctx.beginPath(); ctx.moveTo(x, p.y + isl.ry * s * 0.28); ctx.lineTo(x + 8, p.y + isl.ry * s * 0.28 + cliff); ctx.stroke(); }
  ctx.restore();
  const top = ctx.createRadialGradient(p.x - 60 * s, p.y - 40 * s, 20, p.x, p.y, isl.rx * s);
  top.addColorStop(0, isl.hue[0]); top.addColorStop(1, isl.hue[1]);
  pathOf(ctx, islandBlob(isl, p, s)); ctx.fillStyle = top; ctx.fill();
  ctx.lineWidth = 7 * s; ctx.strokeStyle = '#f2d492'; ctx.stroke();
  ctx.lineWidth = 2.5 * s; ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.stroke();
  // Meadow patches, paths, houses with lit windows, trees.
  const rr = seededRng(isl.seed + 9);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,240,180,.16)' : 'rgba(0,60,30,.20)';
    ctx.beginPath(); ctx.ellipse(p.x + (rr() - 0.5) * isl.rx * s * 1.3, p.y + (rr() - 0.5) * isl.ry * s * 0.55, (34 + rr() * 46) * s, (13 + rr() * 16) * s, rr(), 0, TAU); ctx.fill();
  }
  const houses = [];
  for (let i = 0; i < 8; i++) {
    const a = rr() * TAU, d = 0.25 + rr() * 0.55;
    houses.push([p.x + Math.cos(a) * isl.rx * s * d, p.y + Math.sin(a) * isl.ry * s * 0.42 * d + 14 * s, (0.75 + rr() * 0.6) * s, ROOFS[(isl.id + i) % ROOFS.length]]);
  }
  houses.sort((a, b) => a[1] - b[1]);
  for (const [hx, hy, hs, roof] of houses) {
    const w = 46 * hs, h = 34 * hs;
    ctx.fillStyle = 'rgba(20,10,40,.3)'; ctx.beginPath(); ctx.ellipse(hx, hy + 3, w * 0.62, 7 * hs, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff3d6'; ctx.fillRect(hx - w / 2, hy - h, w, h);
    ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(hx - w * 0.62, hy - h); ctx.lineTo(hx, hy - h - 24 * hs); ctx.lineTo(hx + w * 0.62, hy - h); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.fillRect(hx - w * 0.32, hy - h * 0.68, 9 * hs, 11 * hs); ctx.fillRect(hx + w * 0.14, hy - h * 0.68, 9 * hs, 11 * hs);
    ctx.fillStyle = '#6d4c41'; ctx.fillRect(hx - 5 * hs, hy - 16 * hs, 10 * hs, 16 * hs);
  }
  for (let i = 0; i < 11; i++) {
    const a = rr() * TAU, d = 0.35 + rr() * 0.58;
    const tx = p.x + Math.cos(a) * isl.rx * s * d, ty = p.y + Math.sin(a) * isl.ry * s * 0.42 * d + 10 * s, ts = (0.7 + rr() * 0.7) * s;
    ctx.fillStyle = '#5d4037'; ctx.fillRect(tx - 3 * ts, ty - 16 * ts, 6 * ts, 16 * ts);
    ctx.fillStyle = i % 3 ? '#1b7a43' : '#e76f51';
    ctx.beginPath(); ctx.arc(tx, ty - 30 * ts, 17 * ts, 0, TAU); ctx.arc(tx - 13 * ts, ty - 20 * ts, 12 * ts, 0, TAU); ctx.arc(tx + 13 * ts, ty - 20 * ts, 12 * ts, 0, TAU); ctx.fill();
  }
  // Ink pots waiting on the shore.
  for (let i = 0; i < isl.inkPots; i++) {
    const a = 0.6 + i * 1.9, px = p.x + Math.cos(a) * isl.rx * s * 0.8, py = p.y + Math.sin(a) * isl.ry * s * 0.38;
    ctx.fillStyle = '#1b1b3a'; ctx.beginPath(); ctx.ellipse(px, py, 11 * s, 8 * s, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.ellipse(px, py - 5 * s, 8 * s, 4 * s, 0, 0, TAU); ctx.fill();
  }
  drawLandmark(ctx, isl, p, s, state.t);
  if (s > 0.72) {
    ctx.font = `800 ${Math.round(17 * s)}px Georgia, serif`; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,8,40,.55)'; ctx.fillText(isl.name, p.x + 2, p.y + isl.ry * s * 0.46 + cliff + 22 * s);
    ctx.fillStyle = '#ffeec2'; ctx.fillText(isl.name, p.x, p.y + isl.ry * s * 0.46 + cliff + 20 * s);
  }
}
function strokePath(ctx, state, stroke) {
  ctx.beginPath();
  stroke.pts.forEach((pt, i) => { const p = project(state, pt.x, pt.y); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
}
function drawStroke(ctx, state, stroke) {
  const z = state.cam.zoom, kind = stroke.kind;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (kind === 'river') {
    strokePath(ctx, state, stroke); ctx.strokeStyle = 'rgba(10,60,110,.55)'; ctx.lineWidth = 76 * z; ctx.stroke();
    strokePath(ctx, state, stroke); ctx.strokeStyle = '#1d7fd1'; ctx.lineWidth = 62 * z; ctx.stroke();
    strokePath(ctx, state, stroke); ctx.strokeStyle = '#39c2ff'; ctx.lineWidth = 44 * z; ctx.stroke();
    ctx.setLineDash([26 * z, 30 * z]); ctx.lineDashOffset = -state.t * 60;
    strokePath(ctx, state, stroke); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 5 * z; ctx.stroke();
    ctx.setLineDash([]);
  } else if (kind === 'bridge') {
    strokePath(ctx, state, stroke); ctx.strokeStyle = 'rgba(60,30,0,.45)'; ctx.lineWidth = 52 * z; ctx.stroke();
    ctx.shadowColor = '#ffc94d'; ctx.shadowBlur = 22;
    strokePath(ctx, state, stroke); ctx.strokeStyle = '#e09f1f'; ctx.lineWidth = 42 * z; ctx.stroke();
    ctx.shadowBlur = 0;
    strokePath(ctx, state, stroke); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 32 * z; ctx.stroke();
    // Planks + posts.
    ctx.strokeStyle = 'rgba(120,66,0,.65)'; ctx.lineWidth = 4 * z;
    stroke.pts.forEach((pt, i) => {
      if (i % 2) return;
      const p = project(state, pt.x, pt.y), q = project(state, stroke.pts[Math.min(i + 1, stroke.pts.length - 1)].x, stroke.pts[Math.min(i + 1, stroke.pts.length - 1)].y);
      const dx = q.x - p.x, dy = q.y - p.y, L = Math.hypot(dx, dy) || 1;
      ctx.beginPath(); ctx.moveTo(p.x - dy / L * 17 * z, p.y + dx / L * 17 * z); ctx.lineTo(p.x + dy / L * 17 * z, p.y - dx / L * 17 * z); ctx.stroke();
    });
  } else if (kind === 'road') {
    strokePath(ctx, state, stroke); ctx.strokeStyle = '#d9b96a'; ctx.lineWidth = 34 * z; ctx.stroke();
    strokePath(ctx, state, stroke); ctx.strokeStyle = '#ffe9b0'; ctx.lineWidth = 24 * z; ctx.stroke();
    ctx.setLineDash([14 * z, 16 * z]); strokePath(ctx, state, stroke);
    ctx.strokeStyle = '#b07d2b'; ctx.lineWidth = 4 * z; ctx.stroke(); ctx.setLineDash([]);
  } else if (kind === 'stairs') {
    strokePath(ctx, state, stroke); ctx.strokeStyle = '#ff9d6c'; ctx.lineWidth = 30 * z; ctx.stroke();
    ctx.strokeStyle = '#7f2d1d'; ctx.lineWidth = 5 * z;
    stroke.pts.forEach((pt) => { const p = project(state, pt.x, pt.y); ctx.beginPath(); ctx.moveTo(p.x - 15 * z, p.y); ctx.lineTo(p.x + 15 * z, p.y); ctx.stroke(); });
  } else if (kind === 'wind') {
    ctx.setLineDash([4, 18 * z]); ctx.lineDashOffset = -state.t * 90;
    strokePath(ctx, state, stroke); ctx.strokeStyle = 'rgba(184,247,212,.9)'; ctx.lineWidth = 9 * z; ctx.stroke();
    ctx.setLineDash([]);
  }
}
export function drawPaperBoat(ctx, x, y, s, t, face = 1) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2.2) * 4 * s); ctx.scale(face * s, s);
  ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 3;
  for (const [ox, oy, w] of [[-70, 26, 60], [-95, 38, 84], [-55, 48, 44]]) {
    ctx.beginPath(); ctx.arc(ox, oy, w / 2, Math.PI * 1.1, Math.PI * 1.8); ctx.stroke();
  }
  ctx.fillStyle = '#fff8e7'; // origami hull
  ctx.beginPath(); ctx.moveTo(-78, 0); ctx.lineTo(82, 0); ctx.lineTo(42, 34); ctx.lineTo(-40, 34); ctx.fill();
  ctx.fillStyle = '#e8dcc0'; ctx.beginPath(); ctx.moveTo(-78, 0); ctx.lineTo(0, 14); ctx.lineTo(82, 0); ctx.lineTo(42, 34); ctx.lineTo(-40, 34); ctx.fill();
  ctx.fillStyle = '#ffffff'; // paper sail with a drawn map on it
  ctx.beginPath(); ctx.moveTo(0, -108); ctx.lineTo(0, -4); ctx.lineTo(66, -4); ctx.fill();
  ctx.fillStyle = '#f1e6c8'; ctx.beginPath(); ctx.moveTo(0, -108); ctx.lineTo(-52, -4); ctx.lineTo(0, -4); ctx.fill();
  ctx.strokeStyle = '#c94f6d'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
  ctx.beginPath(); ctx.moveTo(8, -18); ctx.quadraticCurveTo(30, -52, 14, -88); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(0, -108); ctx.lineTo(34, -98); ctx.lineTo(0, -88); ctx.fill();
  ctx.restore();
}
export function drawFigure(ctx, x, y, h, face, stride, coat = '#0e7c86', scarf = '#e63946') {
  const u = h / 100, sw = Math.sin(stride) * 16 * u;
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  ctx.fillStyle = 'rgba(15,8,35,.38)'; ctx.beginPath(); ctx.ellipse(0, 4 * u, 30 * u, 8 * u, 0, 0, TAU); ctx.fill();
  // Flowing scarf behind.
  ctx.fillStyle = scarf; ctx.beginPath();
  ctx.moveTo(-6 * u, -74 * u); ctx.quadraticCurveTo(-52 * u, -82 * u + sw * 0.4, -78 * u, -58 * u + sw * 0.7);
  ctx.quadraticCurveTo(-46 * u, -58 * u, -8 * u, -62 * u); ctx.fill();
  // Legs mid-stride + boots.
  ctx.strokeStyle = '#2b2d5c'; ctx.lineWidth = 11 * u; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -42 * u); ctx.lineTo(15 * u + sw * 0.7, -20 * u); ctx.lineTo(22 * u + sw * 0.7, -3 * u); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -42 * u); ctx.lineTo(-13 * u - sw * 0.7, -22 * u); ctx.lineTo(-22 * u - sw * 0.7, -5 * u); ctx.stroke();
  ctx.fillStyle = '#5d2e0e';
  ctx.fillRect(16 * u + sw * 0.7, -9 * u, 17 * u, 8 * u); ctx.fillRect(-30 * u - sw * 0.7, -11 * u, 17 * u, 8 * u);
  // Coat, belt, satchel with a rolled map.
  ctx.fillStyle = coat; ctx.beginPath();
  ctx.moveTo(-17 * u, -80 * u); ctx.lineTo(17 * u, -80 * u); ctx.lineTo(23 * u, -36 * u); ctx.lineTo(-21 * u, -36 * u); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(-17 * u, -80 * u, 10 * u, 44 * u);
  ctx.fillStyle = '#6d4c41'; ctx.fillRect(-19 * u, -50 * u, 40 * u, 7 * u);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(-4 * u, -50 * u, 9 * u, 7 * u);
  ctx.fillStyle = '#8a5a2b'; ctx.fillRect(-30 * u, -56 * u, 20 * u, 24 * u);
  ctx.fillStyle = '#fff3d6'; ctx.save(); ctx.translate(-22 * u, -62 * u); ctx.rotate(-0.5); ctx.fillRect(-4 * u, -16 * u, 9 * u, 26 * u); ctx.restore();
  // Arms swinging.
  ctx.strokeStyle = coat; ctx.lineWidth = 10 * u;
  ctx.beginPath(); ctx.moveTo(12 * u, -74 * u); ctx.lineTo(28 * u - sw * 0.7, -48 * u); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-12 * u, -74 * u); ctx.lineTo(-26 * u + sw * 0.7, -50 * u); ctx.stroke();
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath(); ctx.arc(29 * u - sw * 0.7, -46 * u, 6 * u, 0, TAU); ctx.arc(-27 * u + sw * 0.7, -48 * u, 6 * u, 0, TAU); ctx.fill();
  // Head, hair, wide cartographer hat.
  ctx.fillStyle = '#f2c29b'; ctx.beginPath(); ctx.arc(2 * u, -92 * u, 15 * u, 0, TAU); ctx.fill();
  ctx.fillStyle = '#3e2723'; ctx.beginPath(); ctx.arc(-4 * u, -96 * u, 13 * u, Math.PI * 0.7, Math.PI * 1.75); ctx.fill();
  ctx.fillStyle = '#20203a'; ctx.beginPath(); ctx.arc(10 * u, -92 * u, 2.4 * u, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#b5651d'; ctx.lineWidth = 2.4 * u; ctx.beginPath(); ctx.arc(9 * u, -85 * u, 5 * u, 0.2, 1.5); ctx.stroke();
  ctx.fillStyle = '#f4a261'; ctx.beginPath(); ctx.ellipse(0, -103 * u, 27 * u, 7 * u, -0.08, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e76f51'; ctx.beginPath(); ctx.ellipse(0, -106 * u, 15 * u, 10 * u, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, -116 * u, 4.5 * u, 0, TAU); ctx.fill();
  ctx.restore();
}
function drawBrush(ctx, tip, t) {
  ctx.save(); ctx.translate(tip.x, tip.y); ctx.rotate(0.62);
  // Giant handle rising out of the top of the frame.
  const g = ctx.createLinearGradient(-20, 0, 20, 0);
  g.addColorStop(0, '#7a3b12'); g.addColorStop(0.5, '#c97b3f'); g.addColorStop(1, '#6d2f0d');
  ctx.fillStyle = g; ctx.fillRect(-17, -560, 34, 430);
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-11, -560, 7, 430);
  ctx.fillStyle = '#cfd8dc'; ctx.fillRect(-21, -132, 42, 52); // ferrule
  ctx.fillStyle = '#90a4ae'; ctx.fillRect(-21, -112, 42, 7); ctx.fillRect(-21, -96, 42, 7);
  const b = ctx.createLinearGradient(0, -82, 0, 6);
  b.addColorStop(0, '#2b2d5c'); b.addColorStop(0.55, '#8a5a00'); b.addColorStop(1, '#ffd166');
  ctx.fillStyle = b; ctx.beginPath();
  ctx.moveTo(-20, -82); ctx.quadraticCurveTo(-16, -28, 0, 2); ctx.quadraticCurveTo(16, -28, 20, -82); ctx.fill();
  ctx.restore();
  // Gold ink pooling, dripping and sparkling where the brush touches.
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.ellipse(tip.x, tip.y + 4, 30, 10, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.ellipse(tip.x - 6, tip.y + 2, 15, 5, 0, 0, TAU); ctx.fill();
  const r = seededRng(31337);
  ctx.fillStyle = '#ffe9b0';
  for (let i = 0; i < 16; i++) {
    const a = r() * TAU, d = 18 + r() * 58, sx = tip.x + Math.cos(a) * d, sy = tip.y + Math.sin(a) * d * 0.6 - 8;
    const s = 2 + r() * 4 + Math.sin(t * 5 + i) * 1.2;
    ctx.beginPath(); ctx.moveTo(sx, sy - s * 2); ctx.lineTo(sx + s, sy); ctx.lineTo(sx, sy + s * 2); ctx.lineTo(sx - s, sy); ctx.fill();
  }
  ctx.fillStyle = '#ffc94d';
  for (const [dx, dy] of [[-24, 22], [18, 30], [2, 44]]) {
    ctx.beginPath(); ctx.ellipse(tip.x + dx, tip.y + dy, 5, 9, 0, 0, TAU); ctx.fill();
  }
}
function drawBeacon(ctx, state, isl) {
  const p = project(state, isl.x + 90, isl.y - 60), s = depth(state, isl.y) * state.cam.zoom;
  const g = ctx.createLinearGradient(0, p.y - 300 * s, 0, p.y);
  g.addColorStop(0, 'rgba(255,209,102,0)'); g.addColorStop(1, 'rgba(255,209,102,.55)');
  ctx.fillStyle = g; ctx.fillRect(p.x - 16 * s, p.y - 300 * s, 32 * s, 300 * s);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, (34 + Math.sin(state.t * 3) * 7) * s, 12 * s, 0, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(p.x, p.y - 120 * s + Math.sin(state.t * 2.4) * 8, 13 * s, 0, TAU); ctx.fill();
  ctx.fillStyle = '#7a3b12'; ctx.font = `900 ${Math.round(17 * s)}px Georgia,serif`; ctx.textAlign = 'center';
  ctx.fillText('!', p.x, p.y - 114 * s + Math.sin(state.t * 2.4) * 8);
}
function drawRoute(ctx, state) {
  if (state.celebrate > 0) return; // delivered: no route to chase
  const target = islands[state.quest.to];
  const a = project(state, state.player.x, state.player.y);
  const b = project(state, target.x + 90, target.y - 60); // beacon ring on the far island
  // Hug the ground (and on the cover, the gold bridge) instead of arcing into
  // the sky: control points dip south, then rise to the beacon.
  const dipY = Math.max(a.y, b.y) + 40;
  const c1 = { x: a.x + (b.x - a.x) * 0.35, y: dipY };
  const c2 = { x: a.x + (b.x - a.x) * 0.68, y: dipY };
  const path = () => {
    ctx.beginPath(); ctx.moveTo(a.x + 14, a.y - 4);
    ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, b.x, b.y);
  };
  ctx.lineCap = 'round';
  ctx.setLineDash([17, 15]); ctx.lineDashOffset = -state.t * 55;
  // Dark casing first so the gold dashes read on the gold bridge, blue sea
  // and purple island alike; white-hot core on top.
  path(); ctx.strokeStyle = 'rgba(58,28,0,.62)'; ctx.lineWidth = 14; ctx.stroke();
  path(); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 8; ctx.stroke();
  path(); ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.setLineDash([]);
}
export function drawScene(ctx, state) {
  skyAndHorizon(ctx, state);
  sea(ctx, state);
  for (const s of state.strokes) if (s.kind === 'river' || s.kind === 'wind') drawStroke(ctx, state, s);
  const sorted = [...islands].sort((a, b) => a.y - b.y);
  for (const isl of sorted) drawIsland(ctx, state, isl);
  for (const s of state.strokes) if (s.kind !== 'river' && s.kind !== 'wind') drawStroke(ctx, state, s);
  if (state.draft) drawStroke(ctx, state, state.draft);
  drawBeacon(ctx, state, islands[state.quest.to]);
  drawRoute(ctx, state);
  if (state.ambientBoat) {
    const p = project(state, state.ambientBoat.x, state.ambientBoat.y);
    drawPaperBoat(ctx, p.x, p.y, 0.94 * state.cam.zoom, state.t, 1);
  }
  // Villager cartographers greeting you on the celebration shot.
  if (state.celebrate > 0) {
    const home = islands[state.quest.to], coats = ['#9d4edd', '#e76f51', '#2a9d8f', '#e9c46a', '#457b9d'];
    coats.forEach((coat, i) => {
      const p = project(state, home.x - 170 + i * 86, home.y + 120 + (i % 2) * 36);
      drawFigure(ctx, p.x, p.y, 104 * state.cam.zoom, i < 2 ? 1 : -1, state.t * 7 + i * 1.7, coat, '#fff3d6');
    });
    const r = seededRng(2026), cols = ['#ffd166', '#ef476f', '#06d6a0', '#39c2ff', '#f4a261'];
    for (let i = 0; i < 150; i++) {
      ctx.save(); ctx.translate(r() * W, ((r() * H + state.t * 90) % (H - 120)) + 60); ctx.rotate(r() * TAU + state.t);
      ctx.fillStyle = cols[i % cols.length]; ctx.fillRect(-6, -3, 12, 6); ctx.restore();
    }
  }
  const pp = project(state, state.player.x, state.player.y);
  if (state.player.sailing) drawPaperBoat(ctx, pp.x, pp.y + 26, 1.25 * state.cam.zoom, state.t, state.player.face);
  drawFigure(ctx, pp.x, pp.y + (state.player.sailing ? -6 : 0),
    (state.heroH || 150) * state.cam.zoom, state.player.face, state.player.stride);
  if (state.brush) drawBrush(ctx, project(state, state.brush.x, state.brush.y), state.t);
  // Warm vignette so the centre pops.
  const v = ctx.createRadialGradient(W / 2, H / 2, 320, W / 2, H / 2, 820);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(16,6,36,.42)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
export { landmarks };
