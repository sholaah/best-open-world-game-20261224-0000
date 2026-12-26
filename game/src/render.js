// DAWNWALKER — painterly oblique rendering.
// The whole look serves one readable image: golden dawn around the hero
// who carries the only sunrise, deep blue starry night ahead, lit towns
// behind, frozen dark towns ahead, a gold road crossing the terminator.
import { WORLD, BIOMES, RIVERS, LAKES, TOOLS } from "./data.js";
import { dist, clamp, makeRng, quadPoint } from "./world.js";

export const VIEW = { w: 1280, h: 720 };

export function toScreen(state, x, y) {
  const { cam } = state;
  return { x: (x - cam.x) * cam.scale + VIEW.w / 2, y: (y - cam.y) * cam.scale + VIEW.h / 2 };
}
export function toWorld(state, sx, sy) {
  const { cam } = state;
  return { x: (sx - VIEW.w / 2) / cam.scale + cam.x, y: (sy - VIEW.h / 2) / cam.scale + cam.y };
}
// Sprite scale: readable at gameplay zoom, still legible zoomed out.
// Towns/landmarks stay modest; the hero gets a separate, larger scale
// so the Dawnwalker is always the first thing the eye lands on.
const spriteK = (state) => clamp(state.cam.scale / 0.42, 0.42, 1.05);
const heroK = (state) => spriteK(state) * (state.cam.scale < 0.3 ? 1.15 : 1.55);
export const dawnScreenRadius = (state) =>
  state.dawnRadius * TOOLS[state.tool].radiusMul * state.cam.scale;

function hash2(x, y) {
  let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}

export function drawScene(ctx, state) {
  const { cam } = state;
  drawTerrain(ctx, state);
  drawLakesAndRivers(ctx, state);
  drawRoads(ctx, state);
  drawScatter(ctx, state);
  drawRoute(ctx, state);
  // Landmarks and towns sorted by depth so nearer places overlap farther.
  // Staged shots may focus on the story towns/landmarks only, so the
  // frame reads as one scene instead of a labelled map.
  const towns = state.focusTowns
    ? state.towns.filter((t) => state.focusTowns.includes(t.name))
    : state.towns;
  const landmarks = state.focusLandmarks
    ? state.landmarks.filter((l) => state.focusLandmarks.includes(`${l.town}:${l.kind}`))
    : state.landmarks;
  const places = [
    ...landmarks.map((l) => ({ y: l.y, draw: () => drawLandmark(ctx, state, l) })),
    ...towns.map((t) => ({ y: t.y, draw: () => drawTown(ctx, state, t) })),
  ].sort((a, b) => a.y - b.y);
  for (const p of places) p.draw();
  drawBridges(ctx, state);
  // Horizon strip last over the far world: a clean skyline, then the
  // hero and cart in front of it.
  drawSkyBand(ctx, state);
  if (!state.cart.mounted) drawCart(ctx, state, state.cart.x, state.cart.y, false);
  else drawCart(ctx, state, state.hero.x, state.hero.y, true);
  if (!state.cart.mounted) drawHero(ctx, state);
  drawNightOverlay(ctx, state);
  drawOrbGlow(ctx, state);
  drawVignette(ctx);
}

function inView(state, x, y, pad = 260) {
  const p = toScreen(state, x, y);
  return p.x > -pad && p.x < VIEW.w + pad && p.y > -pad && p.y < VIEW.h + pad;
}

function drawTerrain(ctx, state) {
  const base = ctx.createLinearGradient(0, 0, VIEW.w, VIEW.h);
  base.addColorStop(0, "#2f7d33");
  base.addColorStop(0.5, "#245c46");
  base.addColorStop(1, "#12244c");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Biome blobs, soft-edged, matching the minimap exactly.
  for (const b of BIOMES) {
    const p = toScreen(state, b.cx, b.cy);
    const r = b.r * state.cam.scale;
    if (p.x + r < 0 || p.x - r > VIEW.w || p.y + r < 0 || p.y - r > VIEW.h) continue;
    const g = ctx.createRadialGradient(p.x, p.y, r * 0.15, p.x, p.y, r);
    g.addColorStop(0, b.ground2);
    g.addColorStop(0.75, b.ground);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Layered meadow: broad hill-shading bands, then three tones of
  // meadow patch, then flower speckle where dawn has reached and frost
  // speckle where it has not. All deterministic, all world-anchored,
  // so the ground itself tells the dawn/night story.
  const vista = state.cam.scale < 0.3;
  const hillStep = 640;
  const hOrigin = toWorld(state, -200, -200);
  const hx0 = Math.floor(hOrigin.x / hillStep), hy0 = Math.floor(hOrigin.y / hillStep);
  for (let gx = hx0; gx < hx0 + 6; gx++) {
    for (let gy = hy0; gy < hy0 + 5; gy++) {
      const h = hash2(gx * 3, gy * 7);
      const p = toScreen(state, (gx + h) * hillStep, (gy + hash2(gy, gx)) * hillStep);
      ctx.fillStyle = h > 0.5 ? "rgba(255,230,170,0.07)" : "rgba(8,30,26,0.10)";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, (300 + h * 220) * state.cam.scale + 60,
        (90 + h * 70) * state.cam.scale + 22, -0.35 + h * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const step = 40;
  const origin = toWorld(state, 0, 0);
  const gx0 = Math.floor(origin.x / (step / state.cam.scale));
  const gy0 = Math.floor(origin.y / (step / state.cam.scale));
  const patchTones = ["rgba(18,64,36,0.20)", "rgba(120,184,92,0.16)", "rgba(232,202,120,0.12)"];
  for (let gx = gx0; gx < gx0 + 38; gx++) {
    for (let gy = gy0; gy < gy0 + 22; gy++) {
      const h = hash2(gx, gy);
      const wx = (gx + h) * (step / state.cam.scale);
      const wy = (gy + hash2(gy, gx)) * (step / state.cam.scale);
      const p = toScreen(state, wx, wy);
      ctx.fillStyle = patchTones[Math.floor(h * 3) % 3];
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 16 + h * 26, 6 + h * 10, h * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Flower / frost speckle in small clusters.
  const dotStep = 30;
  const dx0 = Math.floor(origin.x / (dotStep / state.cam.scale));
  const dy0 = Math.floor(origin.y / (dotStep / state.cam.scale));
  const flowerTones = ["#ffd977", "#ff9eb0", "#fff3c4", "#f2a541"];
  for (let gx = dx0; gx < dx0 + 48; gx++) {
    for (let gy = dy0; gy < dy0 + 28; gy++) {
      const h = hash2(gx * 13, gy * 17);
      if (h < 0.45) continue;
      const wx = (gx + h) * (dotStep / state.cam.scale);
      const wy = (gy + hash2(gy * 3, gx * 5)) * (dotStep / state.cam.scale);
      const p = toScreen(state, wx, wy);
      if (p.y < 96) continue;
      const lit = isLit(state, wx, wy);
      ctx.globalAlpha = vista ? 0.35 : 0.85;
      for (let d = 0; d < 3; d++) {
        const ox = (hash2(gx + d, gy) - 0.5) * 16, oy = (hash2(gx, gy + d) - 0.5) * 9;
        ctx.fillStyle = lit
          ? flowerTones[Math.floor(hash2(gx * d + 1, gy) * 4) % 4]
          : "rgba(214,238,255,0.9)";
        ctx.beginPath();
        ctx.arc(p.x + ox, p.y + oy, lit ? 2.1 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  // Continent edge: the world ends in dark sea-ice.
  const tl = toScreen(state, 0, 0), br = toScreen(state, WORLD.w, WORLD.h);
  ctx.strokeStyle = "rgba(190,220,240,0.35)";
  ctx.lineWidth = 3;
  ctx.strokeRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);
}

function drawLakesAndRivers(ctx, state) {
  for (const lake of LAKES) {
    const p = toScreen(state, lake.cx, lake.cy);
    const rx = lake.rx * state.cam.scale, ry = lake.ry * state.cam.scale;
    if (p.x + rx < 0 || p.x - rx > VIEW.w || p.y + ry < 0 || p.y - ry > VIEW.h) continue;
    const g = ctx.createRadialGradient(p.x - rx * 0.3, p.y - ry * 0.4, 10, p.x, p.y, rx);
    g.addColorStop(0, "#d7ecf6"); g.addColorStop(0.7, "#9fc6da"); g.addColorStop(1, "#6f9cba");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 3; ctx.stroke();
    // Ice cracks.
    ctx.strokeStyle = "rgba(90,140,175,0.45)"; ctx.lineWidth = 1.6;
    const rng = makeRng(lake.cx);
    for (let i = 0; i < 9; i++) {
      let x = p.x + (rng() - 0.5) * rx * 1.5, y = p.y + (rng() - 0.5) * ry * 1.5;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let s = 0; s < 4; s++) { x += (rng() - 0.5) * 90; y += (rng() - 0.5) * 46; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    if (!state.shot) label(ctx, lake.name, p.x, p.y + ry * 0.55, "rgba(30,70,100,0.75)", 15);
  }
  for (const river of RIVERS) {
    const pts = river.pts.map(([x, y]) => toScreen(state, x, y));
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    };
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    // Sandy/frosty banks, then deep water, then a bright current line.
    ctx.strokeStyle = "#c9b98a"; ctx.lineWidth = Math.max(13, 82 * state.cam.scale); trace(); ctx.stroke();
    ctx.strokeStyle = "#dceef7"; ctx.lineWidth = Math.max(11, 66 * state.cam.scale); trace(); ctx.stroke();
    ctx.strokeStyle = "#2f6f9e"; ctx.lineWidth = Math.max(8, 50 * state.cam.scale); trace(); ctx.stroke();
    ctx.strokeStyle = "rgba(150,215,245,0.55)"; ctx.lineWidth = Math.max(4, 26 * state.cam.scale); trace(); ctx.stroke();
    ctx.strokeStyle = "rgba(220,245,255,0.9)"; ctx.lineWidth = 2.4;
    ctx.setLineDash([16, 22]); ctx.lineDashOffset = -state.time * 26; trace(); ctx.stroke();
    ctx.setLineDash([]);
    // Reed tufts and bank stones dotted along both shores.
    if (state.cam.scale >= 0.3) {
      for (let i = 0; i < river.pts.length - 1; i++) {
        for (let s = 0; s < 14; s++) {
          const t = s / 14, h = hash2(i * 31 + s, river.pts[0][0]);
          const wx = river.pts[i][0] + (river.pts[i + 1][0] - river.pts[i][0]) * t;
          const wy = river.pts[i][1] + (river.pts[i + 1][1] - river.pts[i][1]) * t;
          const side = h > 0.5 ? 1 : -1;
          const p = toScreen(state, wx + side * (44 + h * 22), wy + (h - 0.5) * 60);
          if (p.x < -20 || p.x > VIEW.w + 20 || p.y < 96 || p.y > VIEW.h + 20) continue;
          if (h > 0.35) drawTuft(ctx, p.x, p.y, 0.55 + h * 0.4, h);
          else drawRock(ctx, p.x, p.y, 0.4 + h * 0.35, h);
        }
      }
    }
  }
}

function drawRoads(ctx, state) {
  ctx.lineCap = "round";
  for (const road of state.roads) {
    // In a focused shot, only roads touching a story town draw —
    // stray road chevrons to off-stage towns are clutter.
    if (state.focusTowns
      && !state.focusTowns.includes(state.towns[road.a].name)
      && !state.focusTowns.includes(state.towns[road.b].name)) continue;
    const a = toScreen(state, road.pts[0][0], road.pts[0][1]);
    const m = toScreen(state, road.pts[1][0], road.pts[1][1]);
    const b = toScreen(state, road.pts[2][0], road.pts[2][1]);
    if (Math.max(a.x, m.x, b.x) < -80 || Math.min(a.x, m.x, b.x) > VIEW.w + 80) continue;
    const trace = () => { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(m.x, m.y, b.x, b.y); };
    // Stone-paved road: dark bed, wide gold-tan paving, cobble dots,
    // bright dashed centre line the route can ride on.
    ctx.strokeStyle = "rgba(62,46,26,0.65)";
    ctx.lineWidth = Math.max(7, 34 * state.cam.scale); trace(); ctx.stroke();
    ctx.strokeStyle = "rgba(206,164,96,0.97)";
    ctx.lineWidth = Math.max(5, 25 * state.cam.scale); trace(); ctx.stroke();
    ctx.strokeStyle = "rgba(236,200,132,0.95)";
    ctx.lineWidth = Math.max(3.5, 16 * state.cam.scale); trace(); ctx.stroke();
    if (state.cam.scale >= 0.3) {
      // Cobblestones: two staggered rows of pale dots along the paving.
      for (let s = 0; s <= 26; s++) {
        const wp = quadPoint(road.pts, s / 26);
        const p = toScreen(state, wp.x, wp.y);
        if (p.x < -20 || p.x > VIEW.w + 20 || p.y < 92 || p.y > VIEW.h + 20) continue;
        const off = (s % 2 === 0 ? -1 : 1) * 7 * state.cam.scale * 1.6;
        ctx.fillStyle = "rgba(250,232,190,0.75)";
        ctx.beginPath(); ctx.ellipse(p.x + off, p.y + off * 0.4, 4.6, 3, 0.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(140,104,58,0.55)";
        ctx.beginPath(); ctx.ellipse(p.x - off, p.y - off * 0.4, 4.2, 2.7, -0.4, 0, Math.PI * 2); ctx.fill();
      }
      // Lantern posts along the road: lit gold inside the dawn, dark
      // frost-blue beyond it — the terminator told in streetlights.
      for (const t of [0.14, 0.34, 0.54, 0.74, 0.9]) {
        const wp = quadPoint(road.pts, t);
        const p = toScreen(state, wp.x, wp.y);
        if (p.x < 10 || p.x > VIEW.w - 10 || p.y < 130 || p.y > VIEW.h - 60) continue;
        drawLanternPost(ctx, p.x + 20, p.y + 14, spriteK(state) * 0.62, isLit(state, wp.x, wp.y));
      }
    }
    ctx.strokeStyle = "rgba(255,226,160,0.9)";
    ctx.lineWidth = 2.2; ctx.setLineDash([12, 14]); trace(); ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawLanternPost(ctx, x, y, s, lit) {
  ctx.fillStyle = "rgba(8,16,24,0.3)";
  ctx.beginPath(); ctx.ellipse(x, y + 2, 10 * s, 3.4 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = lit ? "#5a4230" : "#3d4c6e";
  ctx.lineWidth = 4.4 * s; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 46 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - 46 * s); ctx.lineTo(x - 13 * s, y - 46 * s); ctx.stroke();
  const lx = x - 15 * s, ly = y - 36 * s;
  if (lit) {
    const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 30 * s);
    glow.addColorStop(0, "rgba(255,220,140,0.9)");
    glow.addColorStop(1, "rgba(255,196,90,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, ly, 30 * s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = lit ? "#ffd977" : "#8fa8c8";
  ctx.fillRect(lx - 6 * s, ly - 8 * s, 12 * s, 15 * s);
  ctx.strokeStyle = lit ? "#6e4a2f" : "#42557a"; ctx.lineWidth = 1.8 * s;
  ctx.strokeRect(lx - 6 * s, ly - 8 * s, 12 * s, 15 * s);
  ctx.fillStyle = lit ? "#8e3b2d" : "#54688f";
  ctx.beginPath();
  ctx.moveTo(lx - 9 * s, ly - 8 * s); ctx.lineTo(lx, ly - 17 * s); ctx.lineTo(lx + 9 * s, ly - 8 * s);
  ctx.closePath(); ctx.fill();
  if (!lit) { // icicle under a sleeping lantern
    ctx.fillStyle = "rgba(230,244,255,0.9)";
    ctx.beginPath();
    ctx.moveTo(lx - 3 * s, ly + 7 * s); ctx.lineTo(lx + 3 * s, ly + 7 * s); ctx.lineTo(lx, ly + 17 * s);
    ctx.closePath(); ctx.fill();
  }
}

// Horizon strip: sunrise on the dawn side, starry night ahead, mountain
// and lighthouse silhouettes pulling the eye forward.
function drawSkyBand(ctx, state) {
  const H = 92;
  const g = ctx.createLinearGradient(0, 0, VIEW.w, 0);
  g.addColorStop(0, "#f7b955");
  g.addColorStop(0.34, "#e88a5a");
  g.addColorStop(0.58, "#5a5a8e");
  g.addColorStop(1, "#101c42");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, H);
  // Rising sun glow, left.
  const sun = ctx.createRadialGradient(150, H, 4, 150, H, 330);
  sun.addColorStop(0, "rgba(255,246,200,0.95)");
  sun.addColorStop(0.25, "rgba(255,190,90,0.55)");
  sun.addColorStop(1, "rgba(255,160,60,0)");
  ctx.fillStyle = sun; ctx.fillRect(0, 0, 560, H);
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath(); ctx.arc(150, H - 6, 26, Math.PI, 0); ctx.fill();
  // Stars thickening toward the night side.
  for (let i = 0; i < 130; i++) {
    const x = hash2(i, 7) * VIEW.w, y = hash2(3, i) * (H - 26);
    const nightiness = clamp((x / VIEW.w - 0.38) / 0.5, 0, 1);
    if (nightiness <= 0) continue;
    ctx.fillStyle = `rgba(255,255,255,${0.25 + nightiness * 0.7})`;
    const r = hash2(i, 11) > 0.85 ? 2.1 : 1.2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  // Moon over the night side.
  ctx.fillStyle = "#f4ecd8";
  ctx.beginPath(); ctx.arc(1130, 30, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#16224c";
  ctx.beginPath(); ctx.arc(1140, 25, 13, 0, Math.PI * 2); ctx.fill();
  // Mountain + pine + lighthouse silhouettes.
  ctx.fillStyle = "#2c3558";
  ctx.beginPath(); ctx.moveTo(0, H);
  const peaks = [0, 40, 120, 58, 230, 34, 350, 62, 470, 40, 600, 66, 720, 36, 850, 60, 980, 42, 1100, 64, 1280, 46];
  for (let i = 0; i < peaks.length; i += 2) ctx.lineTo(peaks[i], H - peaks[i + 1] * 0.62);
  ctx.lineTo(VIEW.w, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  for (const [px, py] of [[230, 34], [720, 36], [980, 42]]) {
    ctx.beginPath();
    ctx.moveTo(px - 13, H - py * 0.62 + 9); ctx.lineTo(px, H - py * 0.62); ctx.lineTo(px + 13, H - py * 0.62 + 9);
    ctx.lineTo(px + 4, H - py * 0.62 + 6); ctx.lineTo(px - 4, H - py * 0.62 + 8);
    ctx.closePath(); ctx.fill();
  }
  // Distant lighthouse city silhouette, right — the destination pull.
  ctx.fillStyle = "#1a2347";
  for (let i = 0; i < 9; i++) {
    const bx = 1006 + i * 30, bh = 22 + hash2(i, 21) * 30;
    ctx.fillRect(bx, H - bh, 22, bh);
  }
  ctx.fillRect(1052, H - 74, 15, 74);
  ctx.fillStyle = "#ffd977";
  ctx.beginPath(); ctx.arc(1059, H - 78, 6, 0, Math.PI * 2); ctx.fill();
  const beam = ctx.createLinearGradient(1059, H - 78, 880, H - 96);
  beam.addColorStop(0, "rgba(255,220,140,0.5)"); beam.addColorStop(1, "rgba(255,220,140,0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(1059, H - 78); ctx.lineTo(880, H - 100); ctx.lineTo(880, H - 58);
  ctx.closePath(); ctx.fill();
  // Birds riding the dawn updraft, left; a shooting star, right.
  ctx.strokeStyle = "rgba(60,36,30,0.85)"; ctx.lineWidth = 2.2; ctx.lineCap = "round";
  for (const [bx, by, bs] of [[252, 34, 1], [306, 22, 0.8], [356, 44, 0.9], [428, 28, 0.7], [486, 50, 0.62]]) {
    ctx.beginPath();
    ctx.moveTo(bx - 11 * bs, by);
    ctx.quadraticCurveTo(bx - 4 * bs, by - 7 * bs, bx, by);
    ctx.quadraticCurveTo(bx + 4 * bs, by - 7 * bs, bx + 11 * bs, by);
    ctx.stroke();
  }
  const starTrail = ctx.createLinearGradient(812, 16, 726, 52);
  starTrail.addColorStop(0, "rgba(255,255,255,0.95)");
  starTrail.addColorStop(1, "rgba(190,220,255,0)");
  ctx.strokeStyle = starTrail; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(812, 16); ctx.lineTo(726, 52); ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(812, 16, 3, 0, Math.PI * 2); ctx.fill();
  // Nearer ridge: a second, darker mountain/town/pine silhouette row
  // along the sky band's bottom edge, lit windows thinning eastward.
  ctx.fillStyle = "#1d2748";
  ctx.beginPath(); ctx.moveTo(0, H);
  const ridge = [0, 16, 90, 26, 190, 14, 300, 28, 420, 16, 540, 27, 660, 15, 780, 26, 900, 15, 1020, 25, 1140, 16, 1280, 24];
  for (let i = 0; i < ridge.length; i += 2) ctx.lineTo(ridge[i], H - ridge[i + 1]);
  ctx.lineTo(VIEW.w, H); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 26; i++) {
    const bx = 18 + i * 49 + hash2(i, 43) * 18;
    const bh = 13 + hash2(i, 47) * 15;
    ctx.fillStyle = "#141d3c";
    ctx.fillRect(bx, H - bh, 17, bh);
    ctx.beginPath();
    ctx.moveTo(bx - 2, H - bh); ctx.lineTo(bx + 8.5, H - bh - 8); ctx.lineTo(bx + 19, H - bh);
    ctx.closePath(); ctx.fill();
    // Windows: gold in the dawn half, a rare pale one in the night.
    const litWin = bx < 620 ? hash2(i, 53) > 0.25 : hash2(i, 53) > 0.88;
    if (litWin) {
      ctx.fillStyle = bx < 620 ? "#ffd977" : "#b9d4f2";
      ctx.fillRect(bx + 4, H - bh + 5, 3.4, 4.4);
      if (hash2(i, 59) > 0.5) ctx.fillRect(bx + 10, H - bh + 9, 3.4, 4.4);
    }
    // Pine silhouette between the houses.
    const px = bx + 30, ph = 15 + hash2(i, 61) * 12;
    ctx.fillStyle = "#101a34";
    ctx.beginPath();
    ctx.moveTo(px - 7, H); ctx.lineTo(px, H - ph); ctx.lineTo(px + 7, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "rgba(20,32,28,0.9)";
  ctx.fillRect(0, H - 3, VIEW.w, 3);
}

function drawScatter(ctx, state) {
  const vista = state.cam.scale < 0.3;
  const k = spriteK(state) * (vista ? 0.56 : 0.5);
  // A full forest at gameplay zoom — clusters, autumn round trees in
  // the dawn, bare frost trees in the night, bushes and mushrooms —
  // thinned only at vista zoom so the continent stays readable.
  const items = state.scatter.filter(
    (s) => inView(state, s.x, s.y, 90) && hash2(s.x, s.y) > (vista ? 0.55 : 0.14));
  items.sort((a, b) => a.y - b.y);
  for (const s of items) {
    const p = toScreen(state, s.x, s.y);
    if (p.y < 96) continue;
    const lit = isLit(state, s.x, s.y);
    if (s.type === "pine") {
      if (s.seed < 0.2) {
        // One in five "pines" is a different tree entirely.
        if (lit) drawRoundTree(ctx, p.x, p.y, s.s * k, s.seed);
        else drawBareTree(ctx, p.x, p.y, s.s * k, s.seed);
      } else {
        drawPine(ctx, p.x, p.y, s.s * k, s.seed);
        if (!vista && s.seed > 0.55) {
          // Cluster companions: a smaller pine shoulder-to-shoulder.
          drawPine(ctx, p.x + (s.seed > 0.78 ? 26 : -24) * k * 1.6, p.y + 7,
            s.s * k * 0.62, s.seed * 0.7);
          if (s.seed > 0.86) {
            drawPine(ctx, p.x - 30 * k * 1.6, p.y + 12, s.s * k * 0.48, s.seed * 0.4);
          }
        }
      }
    } else if (s.type === "rock") drawRock(ctx, p.x, p.y, s.s * k, s.seed);
    else if (s.type === "tuft") {
      if (s.seed > 0.62) drawBush(ctx, p.x, p.y, s.s * k, s.seed, lit);
      else if (lit && s.seed > 0.4) drawMushrooms(ctx, p.x, p.y, s.s * k, s.seed);
      else drawTuft(ctx, p.x, p.y, s.s * k, s.seed);
    } else {
      ctx.strokeStyle = "rgba(90,140,175,0.4)"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(p.x - 16 * k, p.y); ctx.lineTo(p.x + 14 * k, p.y - 7 * k); ctx.stroke();
    }
  }
}

// Round autumn tree: orange/red canopy blobs, dawn side only.
function drawRoundTree(ctx, x, y, s, seed) {
  ctx.fillStyle = "rgba(8,20,16,0.35)";
  ctx.beginPath(); ctx.ellipse(x + 8 * s, y + 2, 22 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#5a4230"; ctx.lineWidth = 6 * s; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 2 * s, y - 22 * s, x, y - 36 * s); ctx.stroke();
  const tones = seed > 0.1 ? ["#d96c2c", "#e8973e", "#f2b04d"] : ["#b43a2d", "#d96c2c", "#e8973e"];
  for (const [cx, cy, r, ci] of [[-17, -44, 17, 0], [17, -47, 18, 1], [0, -62, 22, 2], [-4, -38, 14, 1]]) {
    ctx.fillStyle = tones[ci];
    ctx.beginPath(); ctx.arc(x + cx * s, y + cy * s, r * s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "rgba(255,240,200,0.8)";
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(x + (hash2(i, seed * 99) - 0.5) * 52 * s, y - (36 + hash2(seed * 99, i) * 44) * s, 2.2 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fallen leaves at the base.
  ctx.fillStyle = "rgba(217,108,44,0.55)";
  ctx.beginPath(); ctx.ellipse(x, y + 2, 20 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
}

// Bare frost tree: pale branching silhouette, night side only.
function drawBareTree(ctx, x, y, s, seed) {
  ctx.fillStyle = "rgba(8,16,30,0.4)";
  ctx.beginPath(); ctx.ellipse(x + 7 * s, y + 2, 18 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#aebfd9"; ctx.lineCap = "round";
  const branch = (bx, by, angle, len, w, depth) => {
    const ex = bx + Math.cos(angle) * len, ey = by + Math.sin(angle) * len;
    ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
    if (depth <= 0) return;
    branch(ex, ey, angle - 0.42 - seed * 0.2, len * 0.68, w * 0.66, depth - 1);
    branch(ex, ey, angle + 0.38 + seed * 0.24, len * 0.64, w * 0.66, depth - 1);
  };
  ctx.strokeStyle = "#7d92b8";
  branch(x, y, -Math.PI / 2, 34 * s, 7 * s, 3);
  ctx.fillStyle = "rgba(240,248,255,0.9)";
  ctx.beginPath(); ctx.ellipse(x, y + 1, 15 * s, 4 * s, 0, 0, Math.PI * 2); ctx.fill();
}

function drawBush(ctx, x, y, s, seed, lit) {
  ctx.fillStyle = "rgba(8,20,16,0.3)";
  ctx.beginPath(); ctx.ellipse(x + 5 * s, y + 2, 17 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
  const tones = lit ? ["#2e6b3e", "#3a854e", "#4da35e"] : ["#33506e", "#40648a", "#527ca6"];
  for (const [cx, cy, r, ci] of [[-11, -9, 11, 0], [11, -10, 12, 1], [0, -17, 14, 2]]) {
    ctx.fillStyle = tones[ci];
    ctx.beginPath(); ctx.arc(x + cx * s, y + cy * s, r * s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = lit ? "#e8546e" : "rgba(240,248,255,0.9)";
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(x + (hash2(i, seed * 77) - 0.5) * 34 * s, y - (6 + hash2(seed * 77, i) * 20) * s,
      (lit ? 2.4 : 2) * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMushrooms(ctx, x, y, s, seed) {
  for (const [ox, ms] of [[-10, 0.8], [2, 1.15], [13, 0.65]]) {
    const mx = x + ox * s, my = y;
    ctx.fillStyle = "#f2e3c2";
    ctx.fillRect(mx - 2.6 * s * ms, my - 11 * s * ms, 5.2 * s * ms, 11 * s * ms);
    ctx.fillStyle = seed > 0.5 ? "#c0392b" : "#e8973e";
    ctx.beginPath();
    ctx.arc(mx, my - 11 * s * ms, 9 * s * ms, Math.PI, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,246,230,0.95)";
    ctx.beginPath(); ctx.arc(mx - 3 * s * ms, my - 15 * s * ms, 1.8 * s * ms, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 3.4 * s * ms, my - 13 * s * ms, 1.4 * s * ms, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPine(ctx, x, y, s, seed) {
  ctx.fillStyle = "rgba(8,20,16,0.35)";
  ctx.beginPath(); ctx.ellipse(x + 8 * s, y + 2, 20 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#5a4230";
  ctx.fillRect(x - 3 * s, y - 14 * s, 6 * s, 15 * s);
  const greens = ["#1e4d33", "#27663f", "#328050"];
  for (let i = 0; i < 3; i++) {
    const w = (34 - i * 8) * s, top = y - (30 + i * 22) * s, bot = y - (8 + i * 20) * s;
    ctx.fillStyle = greens[i];
    ctx.beginPath();
    ctx.moveTo(x - w / 2, bot); ctx.lineTo(x, top); ctx.lineTo(x + w / 2, bot);
    ctx.quadraticCurveTo(x, bot - 7 * s, x - w / 2, bot);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(240,248,255,0.85)";
  ctx.beginPath();
  ctx.moveTo(x - 6 * s, y - 66 * s); ctx.lineTo(x, y - 76 * s); ctx.lineTo(x + 6 * s, y - 66 * s);
  ctx.closePath(); ctx.fill();
  if (seed > 0.86) { // a few pines carry dawn-gold tips
    ctx.fillStyle = "#ffd977";
    ctx.beginPath(); ctx.arc(x, y - 78 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
  }
}

function drawRock(ctx, x, y, s, seed) {
  ctx.fillStyle = "rgba(8,16,24,0.3)";
  ctx.beginPath(); ctx.ellipse(x + 6 * s, y + 2, 18 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = seed > 0.5 ? "#7d8590" : "#6b7280";
  ctx.beginPath();
  ctx.moveTo(x - 18 * s, y); ctx.lineTo(x - 10 * s, y - 20 * s); ctx.lineTo(x + 4 * s, y - 27 * s);
  ctx.lineTo(x + 18 * s, y - 10 * s); ctx.lineTo(x + 16 * s, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(245,250,255,0.9)";
  ctx.beginPath();
  ctx.moveTo(x - 10 * s, y - 20 * s); ctx.lineTo(x + 4 * s, y - 27 * s); ctx.lineTo(x + 10 * s, y - 18 * s);
  ctx.lineTo(x, y - 16 * s); ctx.closePath(); ctx.fill();
}

function drawTuft(ctx, x, y, s, seed) {
  ctx.strokeStyle = seed > 0.5 ? "#7fae5a" : "#c9b458";
  ctx.lineWidth = 2 * s; ctx.lineCap = "round";
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 4 * s, y);
    ctx.quadraticCurveTo(x + i * 6 * s, y - 10 * s, x + i * 9 * s, y - 16 * s);
    ctx.stroke();
  }
}

function isLit(state, x, y) {
  const r = state.dawnRadius * TOOLS[state.tool].radiusMul;
  if (dist(x, y, state.hero.x, state.hero.y) < r) return true;
  return state.towns.some((t) => t.awake && dist(x, y, t.x, t.y) < 360);
}

function drawLandmark(ctx, state, lm) {
  if (!inView(state, lm.x, lm.y, 130)) return;
  // Never draw a landmark on top of a town centre.
  if (state.towns.some((t) => dist(lm.x, lm.y, t.x, t.y) < 255)) return;
  const p = toScreen(state, lm.x, lm.y);
  if (p.y < 100) return;
  const k = spriteK(state) * 0.88 * (state.cam.scale < 0.3 ? 0.8 : 1)
    * (lm.glyph === "tower-light" ? 1.28 : 1);
  const lit = isLit(state, lm.x, lm.y);
  const body = lit ? "#e8dcc4" : "#8fa3c4";
  const dark = lit ? "#7a5c3e" : "#42557a";
  const accent = lit ? "#ffb84d" : "#b9d4f2";
  ctx.fillStyle = "rgba(8,16,24,0.32)";
  ctx.beginPath(); ctx.ellipse(p.x + 10 * k, p.y + 3, 34 * k, 9 * k, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(k, k);
  switch (lm.glyph) {
    case "tower-light": // lighthouse with stripes + beam
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(-9, -88); ctx.lineTo(9, -88); ctx.lineTo(13, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = lit ? "#c0392b" : "#5b6f96";
      ctx.fillRect(-11.4, -64, 22.8, 15); ctx.fillRect(-12.6, -34, 25.2, 15);
      ctx.fillStyle = dark; ctx.fillRect(-12, -100, 24, 13);
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(0, -93, 7, 0, Math.PI * 2); ctx.fill();
      // A lighthouse keeps its beam even in a sleeping town — it is the
      // one light still answering the night, aimed toward the hero.
      {
        const dir = state.hero.x < lm.x ? -1 : 1;
        const beam = ctx.createLinearGradient(0, -93, dir * 210, -112);
        beam.addColorStop(0, lit ? "rgba(255,220,140,0.62)" : "rgba(255,226,160,0.55)");
        beam.addColorStop(1, "rgba(255,220,140,0)");
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(0, -93); ctx.lineTo(dir * 215, -124); ctx.lineTo(dir * 215, -66);
        ctx.closePath(); ctx.fill();
      }
      break;
    case "tower-clock":
      ctx.fillStyle = body; ctx.fillRect(-14, -92, 28, 92);
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.moveTo(-19, -92); ctx.lineTo(0, -122); ctx.lineTo(19, -92); ctx.closePath(); ctx.fill();
      ctx.fillStyle = lit ? "#fff6da" : "#c9d8ee";
      ctx.beginPath(); ctx.arc(0, -72, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#33415c"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(0, -72); ctx.lineTo(0, -81); ctx.moveTo(0, -72); ctx.lineTo(7, -68); ctx.stroke();
      ctx.fillStyle = accent; ctx.fillRect(-6, -40, 12, 18);
      break;
    case "mill":
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-11, -66); ctx.lineTo(11, -66); ctx.lineTo(18, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.moveTo(-15, -66); ctx.lineTo(0, -84); ctx.lineTo(15, -66); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.translate(0, -70); ctx.rotate(state.shot ? 0.7 : state.time * 0.5);
      ctx.fillStyle = lit ? "#f2e3c2" : "#aebfd9";
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(7, -46); ctx.lineTo(-3, -46); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = accent; ctx.fillRect(-6, -26, 12, 16);
      break;
    case "dome":
      ctx.fillStyle = body; ctx.fillRect(-24, -40, 48, 40);
      ctx.fillStyle = lit ? "#3d6e8e" : "#4a5f86";
      ctx.beginPath(); ctx.arc(0, -40, 25, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(4, -56); ctx.lineTo(34, -84); ctx.stroke();
      ctx.fillStyle = accent; ctx.fillRect(-16, -26, 10, 14); ctx.fillRect(7, -26, 10, 14);
      break;
    case "falls":
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.moveTo(-42, 0); ctx.lineTo(-30, -86); ctx.lineTo(30, -86); ctx.lineTo(42, 0); ctx.closePath(); ctx.fill();
      const ice = ctx.createLinearGradient(0, -86, 0, 0);
      ice.addColorStop(0, "#eaf7ff"); ice.addColorStop(1, "#9fd0ea");
      ctx.fillStyle = ice;
      ctx.beginPath(); ctx.moveTo(-15, -84); ctx.lineTo(15, -84); ctx.lineTo(21, 0); ctx.lineTo(-21, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(i * 7, -82); ctx.lineTo(i * 10, -4); ctx.stroke();
      }
      ctx.fillStyle = "rgba(240,250,255,0.95)";
      ctx.beginPath(); ctx.ellipse(0, 0, 34, 8, 0, 0, Math.PI * 2); ctx.fill();
      break;
    case "stones":
      ctx.fillStyle = lit ? "#9a958c" : "#6f7f9e";
      for (const [sx, sh, tilt] of [[-30, 52, -0.1], [-8, 74, 0.04], [16, 62, 0.1], [36, 40, 0.16]]) {
        ctx.save(); ctx.translate(sx, 0); ctx.rotate(tilt);
        ctx.fillRect(-9, -sh, 18, sh);
        ctx.fillStyle = "rgba(245,250,255,0.85)"; ctx.fillRect(-9, -sh, 18, 7);
        ctx.fillStyle = lit ? "#9a958c" : "#6f7f9e";
        ctx.restore();
      }
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.arc(4, -84, 5, 0, Math.PI * 2); ctx.fill();
      break;
    case "shrine":
      ctx.fillStyle = dark; ctx.fillRect(-20, -58, 7, 58); ctx.fillRect(13, -58, 7, 58);
      ctx.fillStyle = lit ? "#b4552d" : "#54688f";
      ctx.beginPath(); ctx.moveTo(-30, -56); ctx.lineTo(0, -84); ctx.lineTo(30, -56); ctx.closePath(); ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.moveTo(-11, -34); ctx.quadraticCurveTo(0, -58, 11, -34);
      ctx.lineTo(14, -26); ctx.lineTo(-14, -26); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -21, 4, 0, Math.PI * 2); ctx.fill();
      break;
    case "dial":
      ctx.fillStyle = lit ? "#d8c9a3" : "#93a7c6";
      ctx.beginPath(); ctx.ellipse(0, 0, 44, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = 2;
      for (let i = 0; i < 7; i++) {
        const a = (i / 6) * Math.PI;
        ctx.beginPath(); ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 40, -Math.sin(a) * 13); ctx.stroke();
      }
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(10, 0); ctx.lineTo(2, -58); ctx.closePath(); ctx.fill();
      break;
    case "watch":
      ctx.strokeStyle = dark; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-18, 0); ctx.lineTo(-12, -64); ctx.moveTo(18, 0); ctx.lineTo(12, -64);
      ctx.moveTo(-16, -28); ctx.lineTo(16, -46); ctx.moveTo(16, -28); ctx.lineTo(-16, -46);
      ctx.stroke();
      ctx.fillStyle = body; ctx.fillRect(-22, -88, 44, 26);
      ctx.fillStyle = lit ? "#8e3b2d" : "#4a5f86";
      ctx.beginPath(); ctx.moveTo(-27, -88); ctx.lineTo(0, -108); ctx.lineTo(27, -88); ctx.closePath(); ctx.fill();
      ctx.fillStyle = accent; ctx.fillRect(-5, -80, 10, 12);
      break;
    case "spring":
      ctx.fillStyle = "#5f8ea6";
      ctx.beginPath(); ctx.ellipse(0, 0, 46, 17, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#a8d8ea";
      ctx.beginPath(); ctx.ellipse(0, -2, 36, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 3; ctx.lineCap = "round";
      for (const sx of [-18, 0, 18]) {
        const ph = state.shot ? 0.4 : (state.time * 0.7 + sx) % 1;
        ctx.beginPath();
        ctx.moveTo(sx, -8);
        ctx.quadraticCurveTo(sx + 8, -26 - ph * 14, sx - 4, -42 - ph * 18);
        ctx.stroke();
      }
      drawRock(ctx, -48, 2, 0.8, 0.7); drawRock(ctx, 50, 3, 0.65, 0.3);
      break;
    case "arch":
      ctx.fillStyle = lit ? "#b8a888" : "#7e90b2";
      ctx.fillRect(-36, -72, 15, 72); ctx.fillRect(21, -72, 15, 72);
      ctx.beginPath(); ctx.arc(0, -70, 36, Math.PI, 0); ctx.lineTo(36, -56);
      ctx.arc(0, -56, 21, 0, Math.PI, true); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(245,250,255,0.9)"; ctx.fillRect(-36, -76, 72, 6);
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(0, -92, 5, 0, Math.PI * 2); ctx.fill();
      break;
    default: // dawn-tree
      ctx.strokeStyle = "#5a4230"; ctx.lineWidth = 9; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-4, -34, 0, -58);
      ctx.moveTo(0, -40); ctx.quadraticCurveTo(-24, -56, -34, -78);
      ctx.moveTo(0, -46); ctx.quadraticCurveTo(24, -62, 34, -84); ctx.stroke();
      const canopy = lit ? ["#e8973e", "#f2b04d", "#ffd977"] : ["#3d5a80", "#4a6a94", "#5b7fa6"];
      for (const [cx, cy, r, ci] of [[-28, -82, 17, 0], [28, -88, 18, 1], [0, -100, 23, 2], [-6, -74, 15, 1]]) {
        ctx.fillStyle = canopy[ci];
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      }
      if (lit) {
        ctx.fillStyle = "#fff3c4";
        for (let i = 0; i < 7; i++) {
          ctx.beginPath();
          ctx.arc(-30 + hash2(i, lm.id) * 62, -120 + hash2(lm.id, i) * 44, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
  }
  ctx.restore();
  // Label only what is near the hero, and never in staged shots — a
  // label on every landmark is visual noise.
  const dHero = dist(lm.x, lm.y, state.hero.x, state.hero.y);
  if (!state.shot && state.cam.scale > 0.34 && dHero < 340) {
    label(ctx, lm.label, p.x, p.y + 18 * k, lit ? "rgba(255,240,205,0.92)" : "rgba(190,214,244,0.85)", 13.5);
  }
}

function label(ctx, text, x, y, color, size, weight = 600) {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(10,16,34,0.55)";
  const w = ctx.measureText(text).width;
  roundRect(ctx, x - w / 2 - 7, y - size * 0.72, w + 14, size * 1.44, 7);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + 1);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTown(ctx, state, town) {
  if (!inView(state, town.x, town.y, 340)) return;
  const p = toScreen(state, town.x, town.y);
  if (p.y < 70) return;
  const k = spriteK(state);
  const awake = town.awake;
  const litFrac = awake ? Math.max(town.waking, 1) : 0;
  // Plaza pool of morning around an awakened town — warm and subtle.
  // Sleeping towns get no pool at all: no dark translucent discs.
  if (awake) {
    const plazaR = 190 * state.cam.scale + 60 * k;
    const g = ctx.createRadialGradient(p.x, p.y, 8, p.x, p.y, plazaR);
    g.addColorStop(0, "rgba(255,196,96,0.30)");
    g.addColorStop(1, "rgba(255,170,70,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, plazaR, plazaR * 0.62, 0, 0, Math.PI * 2); ctx.fill();
  }

  const rng = makeRng(town.id * 7919 + 13);
  const houses = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rng() * 0.34;
    const r = 68 + rng() * 118;
    houses.push({ dx: Math.cos(a) * r, dy: Math.sin(a) * r * 0.62, s: 0.74 + rng() * 0.48, seed: rng() });
  }
  houses.sort((a, b) => a.dy - b.dy);
  for (const h of houses) {
    const hx = p.x + h.dx * state.cam.scale, hy = p.y + h.dy * state.cam.scale;
    drawHouse(ctx, hx, hy, h.s * k, town.roof, awake, h.seed, state);
  }
  // Plaza life in front of the houses: market stalls and bunting in an
  // awakened town, a frozen fountain and statue in a sleeping one.
  if (state.cam.scale >= 0.3) {
    if (awake) {
      drawMarketStall(ctx, p.x - 104 * k, p.y + 74 * k, k * 0.92, town.roof);
      drawMarketStall(ctx, p.x - 18 * k, p.y + 92 * k, k, "#2a9d8f");
      drawMarketStall(ctx, p.x + 72 * k, p.y + 76 * k, k * 0.88, "#c9862b");
      // Festoon lights strung from the bell tower to the plaza edges.
      for (const dir of [-1, 1]) {
        ctx.strokeStyle = "rgba(90,66,48,0.8)"; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - 118 * k);
        ctx.quadraticCurveTo(p.x + dir * 78 * k, p.y - 66 * k, p.x + dir * 138 * k, p.y - 88 * k);
        ctx.stroke();
        const bulbTones = ["#ffd977", "#ff9eb0", "#7fe0c8", "#ffb84d"];
        for (let i = 1; i < 8; i++) {
          const t = i / 8, u = 1 - t;
          const bx = u * u * p.x + 2 * u * t * (p.x + dir * 78 * k) + t * t * (p.x + dir * 138 * k);
          const by = u * u * (p.y - 118 * k) + 2 * u * t * (p.y - 66 * k) + t * t * (p.y - 88 * k);
          ctx.fillStyle = bulbTones[i % 4];
          ctx.beginPath(); ctx.arc(bx, by + 4, 3.1, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else {
      drawFrozenFountain(ctx, p.x - 6 * k, p.y + 84 * k, k);
    }
  }
  drawBellTower(ctx, p.x, p.y, k, town, state);
  if (awake && state.cam.scale >= 0.3) drawKeeper(ctx, p.x + 112 * k, p.y - 4 * k, k, state);
  if (state.labelTowns && !state.labelTowns.includes(town.name)) return;
  if (state.cam.scale < 0.3) {
    // Vista zoom: a few map-style names only, never a label per town.
    label(ctx, town.name, p.x, p.y + 36, awake ? "#ffe9b0" : "#b9d4f2", 13, 700);
    return;
  }
  // Name banner: gold sun for awake, pale moon for asleep.
  const nameY = p.y - 128 * k;
  ctx.font = `700 ${Math.max(14, 19 * k)}px Georgia, serif`;
  const w = ctx.measureText(town.name).width + 44;
  ctx.fillStyle = awake ? "rgba(84,48,10,0.88)" : "rgba(16,26,56,0.88)";
  roundRect(ctx, p.x - w / 2, nameY - 15, w, 30, 9); ctx.fill();
  ctx.strokeStyle = awake ? "#ffb84d" : "#7d9cc9"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = awake ? "#ffd977" : "#c9dcf5";
  ctx.beginPath(); ctx.arc(p.x - w / 2 + 17, nameY, 7, 0, Math.PI * 2); ctx.fill();
  if (!awake) {
    ctx.fillStyle = "rgba(16,26,56,0.95)";
    ctx.beginPath(); ctx.arc(p.x - w / 2 + 21, nameY - 3, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = awake ? "#fff0cd" : "#dcebfb";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(town.name, p.x + 9, nameY + 1);
  void litFrac;
}

function drawMarketStall(ctx, x, y, s, awning) {
  ctx.fillStyle = "rgba(8,16,24,0.32)";
  ctx.beginPath(); ctx.ellipse(x, y + 3, 34 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
  // Counter with crates of dawn-market goods.
  ctx.fillStyle = "#8a5a34";
  ctx.fillRect(x - 27 * s, y - 24 * s, 54 * s, 24 * s);
  ctx.fillStyle = "#a06a3c";
  ctx.fillRect(x - 27 * s, y - 24 * s, 54 * s, 6 * s);
  const goods = ["#e8546e", "#f2b04d", "#7fae5a", "#ffd977", "#e8973e"];
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = goods[i];
    ctx.beginPath();
    ctx.arc(x - 19 * s + i * 9.5 * s, y - 29 * s - (i % 2) * 4 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Posts + striped awning.
  ctx.strokeStyle = "#5a4230"; ctx.lineWidth = 3.4 * s; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 28 * s, y); ctx.lineTo(x - 28 * s, y - 52 * s);
  ctx.moveTo(x + 28 * s, y); ctx.lineTo(x + 28 * s, y - 52 * s);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? awning : "#f4e3c0";
    ctx.beginPath();
    const x0 = x - 34 * s + i * 11.4 * s;
    ctx.moveTo(x0, y - 50 * s);
    ctx.lineTo(x0 + 5.7 * s, y - 66 * s);
    ctx.lineTo(x0 + 17.1 * s, y - 66 * s);
    ctx.lineTo(x0 + 11.4 * s, y - 50 * s);
    ctx.closePath(); ctx.fill();
  }
  // Hanging lantern under the awning.
  const glow = ctx.createRadialGradient(x, y - 42 * s, 1, x, y - 42 * s, 20 * s);
  glow.addColorStop(0, "rgba(255,220,140,0.85)");
  glow.addColorStop(1, "rgba(255,196,90,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y - 42 * s, 20 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffd977";
  ctx.fillRect(x - 4 * s, y - 47 * s, 8 * s, 10 * s);
}

function drawFrozenFountain(ctx, x, y, s) {
  ctx.fillStyle = "rgba(8,16,30,0.4)";
  ctx.beginPath(); ctx.ellipse(x, y + 4, 52 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
  // Ice basin.
  ctx.fillStyle = "#5b7fa6";
  ctx.beginPath(); ctx.ellipse(x, y, 48 * s, 15 * s, 0, 0, Math.PI * 2); ctx.fill();
  const ice = ctx.createRadialGradient(x - 12 * s, y - 4 * s, 4, x, y, 46 * s);
  ice.addColorStop(0, "#eaf7ff"); ice.addColorStop(1, "#9fc6da");
  ctx.fillStyle = ice;
  ctx.beginPath(); ctx.ellipse(x, y - 3 * s, 42 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(90,140,175,0.5)"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x - 30 * s, y - 4 * s); ctx.lineTo(x - 8 * s, y - 1 * s);
  ctx.lineTo(x + 14 * s, y - 6 * s); ctx.stroke();
  // Central pillar with a frozen spray arc and a small statue figure.
  ctx.fillStyle = "#7d92b8";
  ctx.fillRect(x - 6 * s, y - 52 * s, 12 * s, 50 * s);
  ctx.beginPath(); ctx.ellipse(x, y - 52 * s, 17 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(220,244,255,0.95)"; ctx.lineWidth = 3.4 * s; ctx.lineCap = "round";
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x, y - 56 * s);
    ctx.quadraticCurveTo(x + dir * 26 * s, y - 74 * s, x + dir * 36 * s, y - 18 * s);
    ctx.stroke();
    // Icicles hanging from the frozen arc.
    ctx.fillStyle = "rgba(240,248,255,0.95)";
    for (const t of [0.35, 0.6, 0.85]) {
      const ix = x + dir * (10 + t * 24) * s, iy = y - (66 - t * 34) * s;
      ctx.beginPath();
      ctx.moveTo(ix - 3 * s, iy); ctx.lineTo(ix + 3 * s, iy); ctx.lineTo(ix, iy + 13 * s);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.fillStyle = "#aebfd9"; // statue: a keeper holding a dark lantern
  ctx.beginPath();
  ctx.moveTo(x - 8 * s, y - 52 * s);
  ctx.quadraticCurveTo(x - 7 * s, y - 78 * s, x, y - 82 * s);
  ctx.quadraticCurveTo(x + 7 * s, y - 78 * s, x + 8 * s, y - 52 * s);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - 88 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(240,248,255,0.95)";
  ctx.beginPath(); ctx.arc(x, y - 92 * s, 7 * s, Math.PI, 0); ctx.fill();
}

function drawHouse(ctx, x, y, s, roof, awake, seed, state) {
  const w = 54 * s, h = 40 * s;
  ctx.fillStyle = "rgba(8,16,24,0.32)";
  ctx.beginPath(); ctx.ellipse(x + 8 * s, y + 3, w * 0.62, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
  // Walls with a warm/cold face.
  ctx.fillStyle = awake ? "#f4e3c0" : "#7d92b8";
  ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = awake ? "#dec096" : "#647ca6";
  ctx.fillRect(x + w / 2 - 9 * s, y - h, 9 * s, h);
  // Roof: extruded gable.
  ctx.fillStyle = awake ? roof : "#3d5585";
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 7 * s, y - h);
  ctx.lineTo(x, y - h - 27 * s);
  ctx.lineTo(x + w / 2 + 7 * s, y - h);
  ctx.closePath(); ctx.fill();
  if (!awake) { // frost on sleeping roofs
    ctx.fillStyle = "rgba(240,248,255,0.9)";
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 7 * s, y - h);
    ctx.lineTo(x, y - h - 27 * s);
    ctx.lineTo(x + 6 * s, y - h);
    ctx.closePath(); ctx.fill();
  }
  // Chimney + smoke when awake.
  ctx.fillStyle = awake ? "#8a6a52" : "#5b6f96";
  ctx.fillRect(x + w * 0.24, y - h - 24 * s, 9 * s, 18 * s);
  if (awake) {
    for (let i = 0; i < 4; i++) {
      const ph = state.shot ? 0.18 + i * 0.24 : (state.time * 0.24 + i * 0.25 + seed) % 1;
      ctx.fillStyle = `rgba(250,244,230,${0.55 - ph * 0.4})`;
      ctx.beginPath();
      ctx.arc(x + w * 0.24 + 4 * s + ph * 22 * s + Math.sin(ph * 9 + seed * 8) * 4 * s,
        y - h - 30 * s - ph * 44 * s, (5 + ph * 11) * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Icicles along the sleeping eaves.
    ctx.fillStyle = "rgba(240,248,255,0.95)";
    for (let i = 0; i < 5; i++) {
      const ix = x - w / 2 + (i + 0.5) * (w / 5);
      const il = (7 + hash2(i, seed * 91) * 9) * s;
      ctx.beginPath();
      ctx.moveTo(ix - 3 * s, y - h + 1); ctx.lineTo(ix + 3 * s, y - h + 1);
      ctx.lineTo(ix, y - h + il);
      ctx.closePath(); ctx.fill();
    }
  }
  // Awning over the door + flower box when awake.
  if (awake && seed > 0.35) {
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(x - 13 * s, y - 23 * s); ctx.lineTo(x, y - 31 * s); ctx.lineTo(x + 13 * s, y - 23 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#e8546e";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x - 8 * s + i * 8 * s, y - 21 * s, 2.6 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Door and windows: gold when awake, dark frost-blue when asleep.
  ctx.fillStyle = awake ? "#6e4a2f" : "#33415c";
  ctx.fillRect(x - 6 * s, y - 20 * s, 12 * s, 20 * s);
  for (const wx of [-w * 0.32, w * 0.2]) {
    if (awake) {
      const glow = ctx.createRadialGradient(x + wx + 5 * s, y - 24 * s, 1, x + wx + 5 * s, y - 24 * s, 17 * s);
      glow.addColorStop(0, "rgba(255,210,110,0.85)");
      glow.addColorStop(1, "rgba(255,190,80,0)");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(x + wx + 5 * s, y - 24 * s, 17 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffd977";
    } else ctx.fillStyle = "#22365e";
    ctx.fillRect(x + wx, y - 30 * s, 11 * s, 13 * s);
    ctx.strokeStyle = "rgba(60,40,20,0.6)"; ctx.lineWidth = 1.2;
    ctx.strokeRect(x + wx, y - 30 * s, 11 * s, 13 * s);
  }
}

function drawBellTower(ctx, x, y, k, town, state) {
  const s = k * 1.02, awake = town.awake;
  ctx.fillStyle = "rgba(8,16,24,0.35)";
  ctx.beginPath(); ctx.ellipse(x + 12 * s, y + 4, 40 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = awake ? "#e6d3ae" : "#8fa3c4";
  ctx.fillRect(x - 17 * s, y - 118 * s, 34 * s, 118 * s);
  ctx.fillStyle = awake ? "#cbb287" : "#7488ad";
  ctx.fillRect(x + 7 * s, y - 118 * s, 10 * s, 118 * s);
  ctx.fillStyle = awake ? town.roof : "#42557a";
  ctx.beginPath();
  ctx.moveTo(x - 24 * s, y - 118 * s); ctx.lineTo(x, y - 162 * s); ctx.lineTo(x + 24 * s, y - 118 * s);
  ctx.closePath(); ctx.fill();
  if (!awake) {
    ctx.fillStyle = "rgba(240,248,255,0.9)";
    ctx.beginPath();
    ctx.moveTo(x - 24 * s, y - 118 * s); ctx.lineTo(x, y - 162 * s); ctx.lineTo(x + 5 * s, y - 118 * s);
    ctx.closePath(); ctx.fill();
  }
  // Belfry arch + bell.
  ctx.fillStyle = awake ? "#4a3421" : "#22365e";
  ctx.beginPath();
  ctx.moveTo(x - 11 * s, y - 82 * s); ctx.lineTo(x - 11 * s, y - 104 * s);
  ctx.quadraticCurveTo(x, y - 116 * s, x + 11 * s, y - 104 * s);
  ctx.lineTo(x + 11 * s, y - 82 * s); ctx.closePath(); ctx.fill();
  const swing = awake ? Math.sin((state.shot ? 2.4 : state.time) * 3.2) * 0.16 : 0;
  ctx.save(); ctx.translate(x, y - 108 * s); ctx.rotate(swing);
  ctx.fillStyle = awake ? "#f2c14d" : "#7d92b8";
  ctx.beginPath();
  ctx.moveTo(-9 * s, 16 * s); ctx.quadraticCurveTo(-8 * s, 0, 0, -2 * s);
  ctx.quadraticCurveTo(8 * s, 0, 9 * s, 16 * s); ctx.lineTo(12 * s, 21 * s); ctx.lineTo(-12 * s, 21 * s);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // Clock face below the belfry — hands near dawn when awake, frozen
  // at midnight when asleep.
  ctx.fillStyle = awake ? "#fff6da" : "#c9d8ee";
  ctx.beginPath(); ctx.arc(x, y - 62 * s, 12 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = awake ? "#8a6a52" : "#42557a"; ctx.lineWidth = 2.4 * s;
  ctx.beginPath(); ctx.arc(x, y - 62 * s, 12 * s, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#33415c"; ctx.lineWidth = 2.2 * s; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y - 62 * s); ctx.lineTo(x, y - 71 * s);
  ctx.moveTo(x, y - 62 * s);
  ctx.lineTo(x + (awake ? 7 : 1) * s, y - (awake ? 58 : 53) * s);
  ctx.stroke();
  if (!awake) { // icicles under the belfry arch
    ctx.fillStyle = "rgba(240,248,255,0.95)";
    for (const ix of [-14, -5, 5, 14]) {
      ctx.beginPath();
      ctx.moveTo(x + (ix - 3) * s, y - 82 * s); ctx.lineTo(x + (ix + 3) * s, y - 82 * s);
      ctx.lineTo(x + ix * s, y - 68 * s);
      ctx.closePath(); ctx.fill();
    }
  }
  // Lit slit window + door.
  ctx.fillStyle = awake ? "#ffd977" : "#22365e";
  ctx.fillRect(x - 5 * s, y - 42 * s, 10 * s, 15 * s);
  ctx.fillStyle = awake ? "#6e4a2f" : "#33415c";
  ctx.fillRect(x - 8 * s, y - 24 * s, 16 * s, 24 * s);
  if (awake) { // dawn banner flying from the spire
    ctx.strokeStyle = "#5a4230"; ctx.lineWidth = 2.4 * s;
    ctx.beginPath(); ctx.moveTo(x, y - 162 * s); ctx.lineTo(x, y - 182 * s); ctx.stroke();
    ctx.fillStyle = "#f2a541";
    ctx.beginPath();
    ctx.moveTo(x, y - 182 * s); ctx.lineTo(x + 30 * s, y - 174 * s); ctx.lineTo(x, y - 166 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff3c4";
    ctx.beginPath(); ctx.arc(x + 10 * s, y - 174 * s, 4.4 * s, 0, Math.PI * 2); ctx.fill();
  }
}

function drawKeeper(ctx, x, y, k, state) {
  const s = k;
  ctx.fillStyle = "rgba(8,16,24,0.3)";
  ctx.beginPath(); ctx.ellipse(x, y + 2, 15 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#7a4a8e"; // keeper robe
  ctx.beginPath();
  ctx.moveTo(x - 13 * s, y); ctx.quadraticCurveTo(x - 11 * s, y - 34 * s, x, y - 40 * s);
  ctx.quadraticCurveTo(x + 11 * s, y - 34 * s, x + 13 * s, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f2c14d"; ctx.fillRect(x - 12 * s, y - 8 * s, 24 * s, 4 * s);
  ctx.fillStyle = "#f0c8a0";
  ctx.beginPath(); ctx.arc(x, y - 48 * s, 10 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e8e2d4"; // white keeper hair
  ctx.beginPath(); ctx.arc(x, y - 52 * s, 10.5 * s, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  // Raised lantern.
  const lx = x + 20 * s, ly = y - 44 * s + Math.sin((state.shot ? 2.4 : state.time) * 2) * 2;
  ctx.strokeStyle = "#5a4230"; ctx.lineWidth = 3 * s; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x + 8 * s, y - 32 * s); ctx.lineTo(lx, ly - 8 * s); ctx.stroke();
  const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 26 * s);
  glow.addColorStop(0, "rgba(255,220,140,0.9)"); glow.addColorStop(1, "rgba(255,200,90,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(lx, ly, 26 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffd977"; ctx.fillRect(lx - 5 * s, ly - 7 * s, 10 * s, 13 * s);
  ctx.strokeStyle = "#6e4a2f"; ctx.lineWidth = 1.6; ctx.strokeRect(lx - 5 * s, ly - 7 * s, 10 * s, 13 * s);
}

function drawBridges(ctx, state) {
  if (state.hideBridges) return;
  const k = spriteK(state);
  for (const b of state.bridges) {
    if (!inView(state, b.x, b.y, 120)) continue;
    if (state.focusTowns && !state.towns.some(
      (t) => state.focusTowns.includes(t.name) && dist(b.x, b.y, t.x, t.y) < 650)) continue;
    const p = toScreen(state, b.x, b.y);
    ctx.fillStyle = "#8a6a45";
    roundRect(ctx, p.x - 52 * k, p.y - 13 * k, 104 * k, 26 * k, 6 * k); ctx.fill();
    ctx.strokeStyle = "rgba(70,48,26,0.8)"; ctx.lineWidth = 2;
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(p.x + i * 12 * k, p.y - 13 * k); ctx.lineTo(p.x + i * 12 * k, p.y + 13 * k);
      ctx.stroke();
    }
    ctx.strokeStyle = "#6e5233"; ctx.lineWidth = 4 * k; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(p.x - 52 * k, p.y - 16 * k); ctx.lineTo(p.x + 52 * k, p.y - 16 * k); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x - 52 * k, p.y + 16 * k); ctx.lineTo(p.x + 52 * k, p.y + 16 * k); ctx.stroke();
    // Railing posts + a lantern at each end of the deck.
    ctx.fillStyle = "#6e5233";
    for (let i = -4; i <= 4; i++) {
      ctx.fillRect(p.x + i * 12 * k - 1.6 * k, p.y - 22 * k, 3.2 * k, 9 * k);
      ctx.fillRect(p.x + i * 12 * k - 1.6 * k, p.y + 13 * k, 3.2 * k, 9 * k);
    }
    const bridgeLit = isLit(state, b.x, b.y);
    for (const dir of [-1, 1]) {
      const lx = p.x + dir * 56 * k, ly = p.y - 30 * k;
      ctx.strokeStyle = "#5a4230"; ctx.lineWidth = 3.4 * k;
      ctx.beginPath(); ctx.moveTo(lx, p.y - 8 * k); ctx.lineTo(lx, ly); ctx.stroke();
      if (bridgeLit) {
        const glow = ctx.createRadialGradient(lx, ly - 4 * k, 1, lx, ly - 4 * k, 24 * k);
        glow.addColorStop(0, "rgba(255,220,140,0.9)");
        glow.addColorStop(1, "rgba(255,196,90,0)");
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(lx, ly - 4 * k, 24 * k, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = bridgeLit ? "#ffd977" : "#8fa8c8";
      ctx.fillRect(lx - 5 * k, ly - 10 * k, 10 * k, 12 * k);
    }
  }
}

function drawRoute(ctx, state) {
  if (!state.waypoint) return;
  const a = toScreen(state, state.hero.x, state.hero.y);
  const b = toScreen(state, state.waypoint.x, state.waypoint.y);
  // Bold gold route: dark casing under a bright dashed line, readable
  // across both the dawn and the night side at thumbnail size.
  ctx.strokeStyle = "rgba(60,36,8,0.75)";
  ctx.lineWidth = 9; ctx.lineCap = "round";
  ctx.setLineDash([18, 13]);
  ctx.lineDashOffset = state.shot ? 0 : -state.time * 40;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y - 10);
  ctx.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - 46, b.x, b.y - 8);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,205,92,0.98)";
  ctx.lineWidth = 5.5; ctx.lineCap = "round";
  ctx.setLineDash([18, 13]);
  ctx.lineDashOffset = state.shot ? 0 : -state.time * 40;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y - 10);
  ctx.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - 46, b.x, b.y - 8);
  ctx.stroke();
  ctx.setLineDash([]);
  // Destination flag.
  ctx.strokeStyle = "#fff0cd"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x, b.y - 44); ctx.stroke();
  ctx.fillStyle = "#f2a541";
  ctx.beginPath();
  ctx.moveTo(b.x, b.y - 44); ctx.lineTo(b.x + 30, b.y - 35); ctx.lineTo(b.x, b.y - 26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath(); ctx.arc(b.x + 10, b.y - 35, 4.5, 0, Math.PI * 2); ctx.fill();
  const paces = Math.round(dist(state.hero.x, state.hero.y, state.waypoint.x, state.waypoint.y) / 3);
  label(ctx, `${paces} paces`, (a.x + b.x) / 2, Math.min(a.y, b.y) - 84, "#ffe9b0", 16, 700);
}

// The Dawnwalker: big, cloaked, carrying the sunrise on a staff.
export function heroOrbScreenPos(state) {
  const p = toScreen(state, state.hero.x, state.hero.y);
  const k = heroK(state);
  // Orb held high and well to the side — never over the face.
  return { x: p.x + state.hero.face * 66 * k, y: p.y - 156 * k, k, base: p };
}

function drawHero(ctx, state) {
  const { hero } = state;
  const p = toScreen(state, hero.x, hero.y);
  const k = heroK(state);
  const f = hero.face;
  const bob = hero.moving ? Math.abs(Math.sin(hero.walkPhase)) * 5 * k : Math.sin(state.time * 1.6) * 1.6 * k;
  const y = p.y - bob;
  // Ground shadow + pool of dawn-light at the feet.
  const pool = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 92 * k);
  pool.addColorStop(0, "rgba(255,205,110,0.5)");
  pool.addColorStop(1, "rgba(255,180,80,0)");
  ctx.fillStyle = pool;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, 92 * k, 34 * k, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(8,16,24,0.4)";
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 3, 34 * k, 10 * k, 0, 0, Math.PI * 2); ctx.fill();

  ctx.save(); ctx.translate(p.x, y); ctx.scale(f * k, k);
  const stride = hero.moving ? Math.sin(hero.walkPhase) * 17 : 7;
  // Cloak: deep teal, gold hem, flowing behind the stride.
  const sway = hero.moving ? Math.sin(hero.walkPhase * 0.9) * 6 : 0;
  // Crimson cloak: the one warm-red silhouette against green/gold land
  // and blue night, so the Dawnwalker reads at thumbnail size.
  const cloak = ctx.createLinearGradient(0, -104, 0, -6);
  cloak.addColorStop(0, "#c94f5e"); cloak.addColorStop(1, "#7a2436");
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(-6, -102);
  ctx.quadraticCurveTo(-40 - sway, -72, -37 - sway, -27);
  ctx.quadraticCurveTo(-20, -18, -4, -22);
  ctx.lineTo(15, -21);
  ctx.quadraticCurveTo(24, -52, 14, -96);
  ctx.quadraticCurveTo(4, -106, -6, -102);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(58,16,26,0.85)"; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = "rgba(255,214,140,0.9)"; ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(14, -96); ctx.quadraticCurveTo(24, -52, 15, -21);
  ctx.stroke();
  ctx.strokeStyle = "#f2c14d"; ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-37 - sway, -27); ctx.quadraticCurveTo(-20, -18, -4, -22); ctx.lineTo(15, -21);
  ctx.stroke();
  // Legs and boots below the cloak hem, mid-stride.
  ctx.strokeStyle = "#3d2f26"; ctx.lineWidth = 11; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-3, -30); ctx.lineTo(stride, -3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -30); ctx.lineTo(-stride, -3); ctx.stroke();
  ctx.fillStyle = "#5a3d28";
  ctx.beginPath(); ctx.ellipse(stride + 5, -3, 10, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-stride + 5, -3, 10, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  // Tunic front + belt + satchel.
  ctx.fillStyle = "#e8d9b8";
  ctx.beginPath();
  ctx.moveTo(1, -94); ctx.lineTo(13, -90); ctx.lineTo(13, -24); ctx.lineTo(0, -22);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#6e4a2f"; ctx.fillRect(0, -52, 14, 8);
  ctx.fillStyle = "#f2c14d"; ctx.fillRect(4, -52, 7, 8);
  ctx.fillStyle = "#8a5a34";
  roundRect(ctx, -24, -58, 20, 24, 4); ctx.fill();
  ctx.fillStyle = "#ffd977";
  ctx.beginPath(); ctx.arc(-14, -46, 4.5, 0, Math.PI * 2); ctx.fill();
  // Scarf flying.
  ctx.fillStyle = "#2a9d8f";
  ctx.beginPath();
  ctx.moveTo(2, -98);
  ctx.quadraticCurveTo(-30 - sway, -96, -46 - sway * 1.6, -82);
  ctx.quadraticCurveTo(-28, -80, -2, -86);
  ctx.closePath(); ctx.fill();
  // Hood behind, face in front — lit by the orb.
  ctx.fillStyle = "#8e2f42";
  ctx.beginPath(); ctx.arc(-3, -110, 19, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#f2c14d"; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(-3, -110, 19, Math.PI * 0.85, Math.PI * 1.75); ctx.stroke();
  ctx.fillStyle = "#f6cf9f";
  ctx.beginPath(); ctx.arc(7, -107, 13.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#4a3226"; // hair fringe
  ctx.beginPath(); ctx.arc(8, -114, 10.5, Math.PI * 1.02, Math.PI * 1.92); ctx.fill();
  ctx.fillStyle = "#22303c"; // eye
  ctx.beginPath(); ctx.arc(14, -106, 2.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(240,140,110,0.7)"; // dawn-kissed cheek
  ctx.beginPath(); ctx.arc(12, -100, 4.5, 0, Math.PI * 2); ctx.fill();
  // Arm raised to the staff.
  ctx.strokeStyle = "#a83a4c"; ctx.lineWidth = 12; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(10, -88); ctx.quadraticCurveTo(34, -98, 49, -112); ctx.stroke();
  ctx.fillStyle = "#f0c8a0";
  ctx.beginPath(); ctx.arc(50, -113, 6.5, 0, Math.PI * 2); ctx.fill();
  // Staff, leaning out so the orb clears the face.
  ctx.strokeStyle = "#6e4a2f"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(24, -28); ctx.lineTo(66, -150); ctx.stroke();
  ctx.strokeStyle = "#f2c14d"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(55, -116); ctx.lineTo(60, -131); ctx.stroke();
  ctx.restore();
  drawSunOrb(ctx, state);
}

// The carried sunrise: core, rays, halo, sparkles. Drawn again above the
// night overlay so it always burns through the dark.
export function drawSunOrb(ctx, state, pos = null) {
  const { x, y, k } = pos || heroOrbScreenPos(state);
  const t = state.shot ? 2.4 : state.time;
  const pulse = 1 + Math.sin(t * 2.6) * 0.06;
  const halo = ctx.createRadialGradient(x, y, 2, x, y, 88 * k * pulse);
  halo.addColorStop(0, "rgba(255,244,196,0.95)");
  halo.addColorStop(0.3, "rgba(255,200,92,0.5)");
  halo.addColorStop(0.65, "rgba(255,150,60,0.16)");
  halo.addColorStop(1, "rgba(255,140,50,0)");
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(x, y, 88 * k * pulse, 0, Math.PI * 2); ctx.fill();
  // Rays.
  ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.22);
  ctx.fillStyle = "rgba(255,214,110,0.92)";
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    const len = (i % 2 === 0 ? 50 : 35) * k * pulse;
    ctx.beginPath();
    ctx.moveTo(13 * k, -4 * k); ctx.lineTo(len, 0); ctx.lineTo(13 * k, 4 * k);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  const core = ctx.createRadialGradient(x - 5 * k, y - 6 * k, 2, x, y, 18 * k);
  core.addColorStop(0, "#ffffff");
  core.addColorStop(0.45, "#ffe9a8");
  core.addColorStop(1, "#f59e2e");
  ctx.fillStyle = core;
  ctx.beginPath(); ctx.arc(x, y, 17.5 * k * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,240,200,0.95)"; ctx.lineWidth = 2.4; ctx.stroke();
  // Orbiting sparkles.
  ctx.fillStyle = "#fff3c4";
  for (let i = 0; i < 8; i++) {
    const a = t * 1.4 + (i / 8) * Math.PI * 2;
    const r = (32 + Math.sin(t * 3 + i) * 6) * k;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.82, 2.6 * k, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCart(ctx, state, wx, wy, mounted) {
  const p = toScreen(state, wx, wy);
  const k = spriteK(state) * (mounted ? 0.98 : 0.8);
  const f = mounted ? state.hero.face : state.cart.face;
  const t = state.shot ? 2.4 : state.time;
  if (mounted && state.hero.moving) { // speed lines on ice / road
    ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 3.4; ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      const ly = p.y - (18 + i * 17) * k;
      const len = (46 + hash2(i, 5) * 60) * k;
      ctx.beginPath();
      ctx.moveTo(p.x - f * 86 * k, ly);
      ctx.lineTo(p.x - f * (86 * k + len), ly);
      ctx.stroke();
    }
  }
  ctx.fillStyle = "rgba(8,16,24,0.35)";
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, 74 * k, 15 * k, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(f * k, k);
  // Runners (it is a sail-sled: flies on ice, rolls on roads).
  ctx.strokeStyle = "#7d92b8"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-66, 0); ctx.quadraticCurveTo(58, 2, 78, -14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-58, -8); ctx.lineTo(-58, -24); ctx.moveTo(44, -8); ctx.lineTo(44, -24); ctx.stroke();
  // Wheels for the road.
  for (const wxp of [-42, 40]) {
    ctx.fillStyle = "#6e4a2f";
    ctx.beginPath(); ctx.arc(wxp, -16, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#f2c14d"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(wxp, -16, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#e8d9b8"; ctx.lineWidth = 2.6;
    const rot = mounted && state.hero.moving ? t * 7 : 0.6;
    for (let i = 0; i < 4; i++) {
      const a = rot + (i * Math.PI) / 2;
      ctx.beginPath(); ctx.moveTo(wxp, -16);
      ctx.lineTo(wxp + Math.cos(a) * 14, -16 + Math.sin(a) * 14); ctx.stroke();
    }
  }
  // Hull / bed with dawn cargo: seed sacks, lantern, spare bells.
  ctx.fillStyle = "#8a5a34";
  ctx.beginPath();
  ctx.moveTo(-64, -26); ctx.lineTo(66, -26); ctx.lineTo(54, -52); ctx.lineTo(-52, -52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#a06a3c"; ctx.fillRect(-64, -32, 130, 8);
  ctx.fillStyle = "#e8d9b8";
  ctx.beginPath(); ctx.ellipse(-34, -58, 19, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-8, -62, 17, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f2c14d";
  ctx.beginPath(); ctx.arc(-34, -60, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-8, -64, 5, 0, Math.PI * 2); ctx.fill();
  // Mast + sail with sun emblem.
  ctx.strokeStyle = "#5a4230"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(16, -50); ctx.lineTo(16, -168); ctx.stroke();
  const billow = mounted && state.hero.moving ? 26 : 12;
  const sail = ctx.createLinearGradient(16, -168, 16, -58);
  sail.addColorStop(0, "#fff6da"); sail.addColorStop(1, "#f2d492");
  ctx.fillStyle = sail;
  ctx.beginPath();
  ctx.moveTo(18, -166);
  ctx.quadraticCurveTo(18 + 58 + billow, -118, 18, -60);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#c9862b"; ctx.lineWidth = 2.6; ctx.stroke();
  // Gold stripes on the sail (the sun itself rides on the staff).
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(18, -166);
  ctx.quadraticCurveTo(18 + 58 + billow, -118, 18, -60);
  ctx.closePath(); ctx.clip();
  ctx.fillStyle = "rgba(245,158,46,0.75)";
  ctx.fillRect(14, -138, 90, 13);
  ctx.fillRect(14, -104, 90, 13);
  ctx.restore();
  // Pennant.
  ctx.fillStyle = "#c0392b";
  ctx.beginPath();
  ctx.moveTo(16, -168); ctx.lineTo(48, -160); ctx.lineTo(16, -152);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  if (mounted) {
    // Hero seated at the tiller, staff raised — orb drawn by glow pass.
    const hx = p.x - f * 30 * k, hy = p.y - 52 * k;
    ctx.fillStyle = "#a83a4c";
    ctx.beginPath();
    ctx.moveTo(hx - 17 * k, hy + 6 * k);
    ctx.quadraticCurveTo(hx - 15 * k, hy - 38 * k, hx, hy - 44 * k);
    ctx.quadraticCurveTo(hx + 15 * k, hy - 38 * k, hx + 17 * k, hy + 6 * k);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#2a9d8f";
    ctx.beginPath();
    ctx.moveTo(hx, hy - 40 * k);
    ctx.quadraticCurveTo(hx - f * 36 * k, hy - 36 * k, hx - f * 48 * k, hy - 24 * k);
    ctx.quadraticCurveTo(hx - f * 22 * k, hy - 26 * k, hx, hy - 30 * k);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#8e2f42";
    ctx.beginPath(); ctx.arc(hx - f * 3 * k, hy - 54 * k, 15 * k, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f6cf9f";
    ctx.beginPath(); ctx.arc(hx + f * 4 * k, hy - 52 * k, 11.5 * k, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#22303c";
    ctx.beginPath(); ctx.arc(hx + f * 10 * k, hy - 53 * k, 2 * k, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#6e4a2f"; ctx.lineWidth = 5 * k; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(hx + f * 12 * k, hy - 6 * k);
    ctx.lineTo(hx + f * 44 * k, hy - 98 * k);
    ctx.stroke();
  } else if (!state.shot) {
    label(ctx, "dawn-cart · Space", p.x, p.y + 30 * k, "#ffe9b0", 14, 700);
  }
}

// Night overlay: the terminator itself. A soft radial gradient —
// clear warm dawn around the hero, deep blue night beyond — with no
// hard-edged holes, so no dark discs muddy the scene. Awakened towns
// then get a soft warm pool painted back over the night.
function drawNightOverlay(ctx, state) {
  const heroP = toScreen(state, state.hero.x, state.hero.y);
  const dawnR = dawnScreenRadius(state);
  const cy = heroP.y - 40;
  const night = ctx.createRadialGradient(heroP.x, cy, dawnR * 0.62, heroP.x, cy, dawnR * 1.18);
  night.addColorStop(0, "rgba(7,13,42,0)");
  night.addColorStop(0.55, "rgba(10,18,54,0.34)");
  night.addColorStop(1, "rgba(6,11,40,0.66)");
  ctx.fillStyle = night;
  ctx.fillRect(0, 92, VIEW.w, VIEW.h - 92);
  // Warm pools over awakened towns (soft, gold only).
  for (const town of state.towns) {
    if (!town.awake) continue;
    if (state.focusTowns && !state.focusTowns.includes(town.name)) continue;
    const p = toScreen(state, town.x, town.y);
    const r = 300 * state.cam.scale + 90;
    if (p.x < -r || p.x > VIEW.w + r || p.y < 0 || p.y > VIEW.h + r) continue;
    const pool = ctx.createRadialGradient(p.x, p.y, 6, p.x, p.y, r);
    pool.addColorStop(0, "rgba(255,198,100,0.34)");
    pool.addColorStop(0.6, "rgba(255,176,84,0.16)");
    pool.addColorStop(1, "rgba(255,160,70,0)");
    ctx.fillStyle = pool;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  }
  // Golden terminator band where dawn meets night.
  const ring = ctx.createRadialGradient(heroP.x, cy, dawnR * 0.7, heroP.x, cy, dawnR * 1.16);
  ring.addColorStop(0, "rgba(255,190,90,0)");
  ring.addColorStop(0.68, "rgba(255,166,76,0.26)");
  ring.addColorStop(0.85, "rgba(255,138,66,0.30)");
  ring.addColorStop(1, "rgba(30,40,90,0)");
  ctx.fillStyle = ring;
  ctx.beginPath(); ctx.arc(heroP.x, cy, dawnR * 1.16, 0, Math.PI * 2); ctx.fill();
  // Warm grade inside the dawn.
  const warm = ctx.createRadialGradient(heroP.x, cy, 10, heroP.x, cy, dawnR);
  warm.addColorStop(0, "rgba(255,216,134,0.26)");
  warm.addColorStop(0.7, "rgba(255,182,92,0.13)");
  warm.addColorStop(1, "rgba(255,160,70,0)");
  ctx.fillStyle = warm;
  ctx.beginPath(); ctx.arc(heroP.x, cy, dawnR, 0, Math.PI * 2); ctx.fill();
  // Stars in the night beyond the terminator.
  for (let i = 0; i < 220; i++) {
    const x = hash2(i, 31) * VIEW.w;
    const y = 96 + hash2(17, i) * (VIEW.h - 110);
    const dHero = Math.hypot(x - heroP.x, y - (heroP.y - 40));
    if (dHero < dawnR * 1.04) continue;
    const inTownPool = state.towns.some((t) => {
      if (!t.awake) return false;
      const p = toScreen(state, t.x, t.y);
      return Math.hypot(x - p.x, y - p.y) < 200 * state.cam.scale + 42;
    });
    if (inTownPool) continue;
    const tw = state.shot ? 0.8 : 0.55 + 0.45 * Math.sin(state.time * 2 + i);
    ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.55 * tw})`;
    ctx.beginPath();
    ctx.arc(x, y, hash2(i, 41) > 0.88 ? 2.2 : 1.25, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawOrbGlow(ctx, state) {
  // Orb + a warm wash so the hero always reads as the light source,
  // even when the cart carries them.
  if (state.cart.mounted) {
    const p = toScreen(state, state.hero.x, state.hero.y);
    const k = spriteK(state) * 0.98;
    drawSunOrb(ctx, state, {
      x: p.x + state.hero.face * 14 * k, y: p.y - 150 * k, k: k * 1.05,
    });
  } else {
    drawSunOrb(ctx, state);
  }
}

function drawVignette(ctx) {
  const g = ctx.createRadialGradient(640, 360, 420, 640, 360, 820);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(4,8,24,0.42)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

export { quadPoint };
