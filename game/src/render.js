// Painterly renderer: golden-hour sky over a sea of cloud, extruded floating islands,
// and the giant sky-whale with a living town on her back. All shapes, no images.
import { seededRandom } from "./world.js";

const TAU = Math.PI * 2;
export function makeCamera(state, view) {
  const zoom = state.vista ? Math.min(view.w / 6800, view.h / 2950) : 1;
  return {
    zoom,
    x: state.vista ? 3200 : state.whale.x + 135,
    y: state.vista ? 1300 : state.whale.y - 6,
  };
}
const sx = (cam, view, wx) => (wx - cam.x) * cam.zoom + view.w / 2;
const sy = (cam, view, wy) => (wy - cam.y) * cam.zoom + view.h / 2;

function paintSky(ctx, view, stormy) {
  // Rich golden hour: indigo zenith -> violet -> magenta-orange -> molten gold horizon.
  const g = ctx.createLinearGradient(0, 0, 0, view.h);
  if (stormy) { g.addColorStop(0, "#232a44"); g.addColorStop(0.5, "#4c4c68"); g.addColorStop(0.82, "#7a6a72"); g.addColorStop(1, "#9a7a68"); }
  else {
    g.addColorStop(0, "#5463ac"); g.addColorStop(0.24, "#9678b8"); g.addColorStop(0.46, "#d9828f");
    g.addColorStop(0.66, "#f59a63"); g.addColorStop(0.86, "#f9c06e"); g.addColorStop(1, "#ef8a5e");
  }
  ctx.fillStyle = g; ctx.fillRect(0, 0, view.w, view.h);
  // low sun with halo, right of frame so the whale flies toward the light
  const sunX = view.w * 0.6, sunY = view.h * 0.31;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 430);
  halo.addColorStop(0, stormy ? "rgba(255,230,190,0.3)" : "rgba(255,240,200,0.95)");
  halo.addColorStop(0.22, "rgba(255,205,140,0.55)"); halo.addColorStop(0.6, "rgba(255,160,110,0.22)");
  halo.addColorStop(1, "rgba(255,150,110,0)");
  ctx.fillStyle = halo; ctx.fillRect(0, 0, view.w, view.h);
  const disc = ctx.createRadialGradient(sunX - 12, sunY - 14, 6, sunX, sunY, 58);
  disc.addColorStop(0, "#fffbe8"); disc.addColorStop(0.75, stormy ? "#e8dcc0" : "#ffe9a8"); disc.addColorStop(1, "#ffc978");
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.arc(sunX, sunY, 54, 0, TAU); ctx.fill();
  // high layered cloud bands, lit from below, for painterly depth
  if (!stormy) {
    const rand = seededRandom(2024);
    for (let band = 0; band < 3; band++) {
      const by = view.h * [0.1, 0.22, 0.55][band];
      for (let i = 0; i < 7; i++) {
        const bx = rand() * view.w, br = 90 + rand() * 170;
        cloudPuff(ctx, bx, by + (rand() - 0.5) * 34, br,
          ["#8a6fb8", "#c97a9a", "#f7a56b"][band], 0.34 - band * 0.05);
        cloudPuff(ctx, bx, by - br * 0.1, br * 0.72,
          ["#a88fd0", "#e89ab0", "#ffc98a"][band], 0.3 - band * 0.04);
      }
    }
  }
}

const PUFFS = [[0, 0, 1], [-0.8, 0.15, 0.7], [0.8, 0.18, 0.75], [-0.35, -0.3, 0.65], [0.4, -0.28, 0.6]];
function cloudPuff(ctx, x, y, r, colour, alpha) {
  // shadowed underside first, then the lit body slightly higher: two-tone painterly cloud
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * alpha * 0.3; ctx.fillStyle = "rgba(110,75,120,1)";
  for (const [dx, dy, rr] of PUFFS) {
    ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r * 0.55 + r * 0.1, rr * r * 0.62, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = prev * alpha; ctx.fillStyle = colour;
  for (const [dx, dy, rr] of PUFFS) {
    ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r * 0.55, rr * r * 0.62, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = prev;
}

function paintCloudSea(ctx, view, cam, time, stormy) {
  const rand = seededRandom(777);
  for (let layer = 0; layer < 3; layer++) {
    const par = [0.18, 0.38, 0.65][layer];
    const baseY = view.h * [0.62, 0.76, 0.92][layer];
    const colour = stormy ? ["#5f5f7e", "#74748f", "#8f8fa8"][layer]
      : ["#f0ab8d", "#f9c79c", "#ffe9cb"][layer];
    for (let i = 0; i < 26; i++) {
      const wx = rand() * 2600, wy = rand() * 90, r = 80 + rand() * 160;
      const x = ((wx - cam.x * par) % 1700 + 1700) % 1700 - 220;
      cloudPuff(ctx, x, baseY + wy + Math.sin(time * 0.2 + i) * 3, r, colour, 0.42 + layer * 0.2);
    }
  }
}

function paintFarIslands(ctx, view, cam, time) {
  const rand = seededRandom(4242);
  for (let i = 0; i < 14; i++) {
    const wx = rand() * 2400, wy = 70 + rand() * 240, r = 18 + rand() * 40;
    const x = ((wx - cam.x * 0.12) % 1600 + 1600) % 1600 - 160;
    const y = wy + Math.sin(time * 0.3 + i * 2) * 4;
    ctx.fillStyle = "rgba(150,125,175,0.22)";
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.22, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - r * 0.8, y); ctx.lineTo(x, y + r * 1.15); ctx.lineTo(x + r * 0.8, y); ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 3, y - r * 0.55, 6, r * 0.55); // distant lighthouse silhouette
  }
  // birds
  ctx.strokeStyle = "rgba(60,50,80,0.75)"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const bx = ((i * 173 + time * 22) % 1500) - 100, by = 90 + (i % 4) * 42 + Math.sin(time * 2 + i) * 5;
    const flap = Math.sin(time * 7 + i * 1.7) * 5;
    ctx.beginPath(); ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 4, bx + 11, by + flap); ctx.stroke();
  }
}

function drawHouse(ctx, x, y, w, h, roof, wall = "#fdf3e0") {
  // soft ground shadow, warm wall with shaded right face, roof with sunlit left slope
  ctx.fillStyle = "rgba(60,40,60,0.25)";
  ctx.beginPath(); ctx.ellipse(x + w * 0.08, y + 2, w * 0.58, Math.max(2, h * 0.09), 0, 0, TAU); ctx.fill();
  ctx.fillStyle = wall; ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = "rgba(160,90,60,0.28)"; ctx.fillRect(x + w * 0.14, y - h, w * 0.36, h);
  ctx.fillStyle = "rgba(255,240,210,0.5)"; ctx.fillRect(x - w / 2, y - h, w * 0.16, h);
  ctx.fillStyle = roof;
  ctx.beginPath(); ctx.moveTo(x - w * 0.64, y - h); ctx.lineTo(x, y - h - w * 0.55); ctx.lineTo(x + w * 0.64, y - h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,225,180,0.45)";
  ctx.beginPath(); ctx.moveTo(x - w * 0.64, y - h); ctx.lineTo(x, y - h - w * 0.55); ctx.lineTo(x, y - h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(50,30,50,0.35)";
  ctx.beginPath(); ctx.moveTo(x, y - h - w * 0.55); ctx.lineTo(x + w * 0.64, y - h); ctx.lineTo(x, y - h); ctx.closePath(); ctx.fill();
  // two glowing windows + door: lived-in at golden hour
  const win = (wx, wy, ww, wh) => {
    ctx.fillStyle = "rgba(255,190,90,0.45)"; ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
    ctx.fillStyle = "#ffe29a"; ctx.fillRect(wx, wy, ww, wh);
    ctx.fillStyle = "rgba(150,90,40,0.8)"; ctx.fillRect(wx + ww / 2 - 0.8, wy, 1.6, wh);
  };
  win(x - w * 0.36, y - h * 0.72, w * 0.22, h * 0.3);
  win(x + w * 0.16, y - h * 0.72, w * 0.22, h * 0.3);
  ctx.fillStyle = "#7a4a2e"; ctx.fillRect(x - w * 0.11, y - h * 0.42, w * 0.22, h * 0.42);
  ctx.fillStyle = "#ffd977"; ctx.beginPath(); ctx.arc(x + w * 0.05, y - h * 0.2, Math.max(1.2, w * 0.035), 0, TAU); ctx.fill();
}

function drawLandmark(ctx, kind, x, y, s, time, roof) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (kind === "lighthouse") {
    ctx.fillStyle = "#fdf6ea"; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-6, -64); ctx.lineTo(6, -64); ctx.lineTo(9, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#c94f38"; ctx.fillRect(-7.5, -46, 15, 11); ctx.fillRect(-8.5, -24, 17, 11);
    ctx.fillStyle = "#ffe9a3"; ctx.beginPath(); ctx.arc(0, -70, 7, 0, TAU); ctx.fill();
    ctx.fillStyle = "#8a3b2e"; ctx.beginPath(); ctx.moveTo(-9, -76); ctx.lineTo(0, -88); ctx.lineTo(9, -76); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,233,163,0.28)";
    ctx.beginPath(); ctx.moveTo(0, -70); ctx.lineTo(120, -92 + Math.sin(time) * 14); ctx.lineTo(120, -48 + Math.sin(time) * 14); ctx.closePath(); ctx.fill();
  } else if (kind === "windmill") {
    ctx.fillStyle = "#f3e2c2"; ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(-6, -52); ctx.lineTo(6, -52); ctx.lineTo(11, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(-9, -52); ctx.lineTo(0, -64); ctx.lineTo(9, -52); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#fdf6ea"; ctx.lineWidth = 5; ctx.lineCap = "round";
    for (let b = 0; b < 4; b++) {
      const a = time * 0.9 + b * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(0, -54); ctx.lineTo(Math.cos(a) * 34, -54 + Math.sin(a) * 34); ctx.stroke();
    }
    ctx.fillStyle = "#8a5a33"; ctx.beginPath(); ctx.arc(0, -54, 5, 0, TAU); ctx.fill();
  } else if (kind === "bell tower") {
    ctx.fillStyle = "#e8d9bd"; ctx.fillRect(-9, -58, 18, 58);
    ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(-13, -58); ctx.lineTo(0, -80); ctx.lineTo(13, -58); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f2c14e"; ctx.beginPath(); ctx.arc(0, -46, 7, 0, TAU); ctx.fill(); ctx.fillRect(-7, -46, 14, 6);
  } else if (kind === "waterfall shrine") {
    ctx.strokeStyle = "#fdf6ea"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-12, -26); ctx.moveTo(12, 0); ctx.lineTo(12, -26); ctx.stroke();
    ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(-18, -26); ctx.lineTo(0, -38); ctx.lineTo(18, -26); ctx.closePath(); ctx.fill();
  } else if (kind === "standing stones") {
    ctx.fillStyle = "#9aa3ad";
    for (const [dx, h, tilt] of [[-16, 30, -0.08], [0, 40, 0.04], [16, 26, 0.1]]) {
      ctx.save(); ctx.translate(dx, 0); ctx.rotate(tilt); ctx.fillRect(-5, -h, 10, h); ctx.restore();
    }
  } else if (kind === "crystal arch") {
    ctx.strokeStyle = "#bfe8ff"; ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(0, 0, 26, Math.PI, TAU); ctx.stroke();
    ctx.fillStyle = "#dff4ff";
    for (const a of [Math.PI, Math.PI * 1.5, TAU]) { ctx.beginPath(); ctx.arc(Math.cos(a) * 26, Math.sin(a) * 26, 6, 0, TAU); ctx.fill(); }
  } else if (kind === "cloud tree") {
    ctx.strokeStyle = "#7a5230"; ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(3, -26, -4, -44); ctx.stroke();
    cloudPuff(ctx, -4, -58, 30, "#ffb7c9", 0.95); cloudPuff(ctx, 14, -44, 20, "#ffd3de", 0.9);
  } else if (kind === "observatory") {
    ctx.fillStyle = "#e8d9bd"; ctx.fillRect(-13, -30, 26, 30);
    ctx.fillStyle = "#5b6fb8"; ctx.beginPath(); ctx.arc(0, -30, 15, Math.PI, TAU); ctx.fill();
    ctx.strokeStyle = "#f2c14e"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(2, -38); ctx.lineTo(26, -56); ctx.stroke();
  } else if (kind === "sky dock") {
    ctx.fillStyle = "#8a5a33"; ctx.fillRect(-30, -6, 60, 7);
    ctx.fillRect(-26, -6, 5, 26); ctx.fillRect(21, -6, 5, 26);
    ctx.strokeStyle = "#6f4525"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(18, -6); ctx.lineTo(18, -52); ctx.lineTo(-16, -52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-16, -52); ctx.lineTo(-16, -30); ctx.stroke();
    ctx.fillStyle = "#c98a4b"; ctx.fillRect(-24, -30, 16, 14);
  } else if (kind === "hot spring") {
    ctx.fillStyle = "#a8e0e8"; ctx.beginPath(); ctx.ellipse(0, -3, 24, 8, 0, 0, TAU); ctx.fill();
    cloudPuff(ctx, 0, -22 - Math.sin(time * 2) * 3, 13, "#ffffff", 0.55);
  } else if (kind === "ruined gate") {
    ctx.fillStyle = "#b8b0a0"; ctx.fillRect(-20, -44, 9, 44); ctx.fillRect(11, -36, 9, 36); ctx.fillRect(-22, -52, 44, 9);
  } else { // sundial
    ctx.fillStyle = "#d9c9a3"; ctx.beginPath(); ctx.ellipse(0, -4, 18, 7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#8a5a33"; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, -24); ctx.lineTo(11, -4); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawIsland(ctx, isl, x, y, zoom, time, opts) {
  // Background islands (not the quest target, off the whale's plane) render smaller,
  // shorter-coned and hazed toward the sky so they read as atmosphere, not rivals.
  const bg = Math.max(0, Math.min(1, opts.background || 0)); // 0 = hero plane, 1 = full haze
  const r = isl.radius * zoom * (1 - 0.36 * bg);
  const bob = Math.sin(time * 0.5 + isl.seed % 7) * 4 * zoom;
  y += bob;
  const rand = seededRandom(isl.seed);
  ctx.save();
  if (bg) ctx.globalAlpha = 1 - 0.62 * bg;
  // rock underside: extruded cone with strata bands; warm sunlit rim, violet shadow side
  const depth = r * (zoom < 0.3 ? 1.0 : 1.5 - 0.5 * bg);
  const rock = ctx.createLinearGradient(x - r, y, x + r * 0.6, y + depth);
  if (bg > 0.45) { rock.addColorStop(0, "#c9a58e"); rock.addColorStop(0.55, "#a8888f"); rock.addColorStop(1, "#8a7a9e"); }
  else { rock.addColorStop(0, "#a97a5c"); rock.addColorStop(0.45, "#7d5a4e"); rock.addColorStop(1, "#4a3648"); }
  ctx.fillStyle = rock;
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.quadraticCurveTo(x - r * 0.72, y + depth * 0.55, x - r * 0.12, y + depth);
  ctx.quadraticCurveTo(x + r * 0.3, y + depth * 0.6, x + r * 0.94, y + r * 0.1);
  ctx.quadraticCurveTo(x + r * 0.4, y - r * 0.16, x - r, y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,220,180,0.25)"; ctx.lineWidth = Math.max(1, 3 * zoom);
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x - r * (1 - i * 0.24), y + depth * i * 0.24);
    ctx.quadraticCurveTo(x, y + depth * i * 0.24 + r * 0.16, x + r * (0.94 - i * 0.24), y + depth * i * 0.24);
    ctx.stroke();
  }
  // grass top
  const grass = ctx.createLinearGradient(x, y - r * 0.3, x, y + r * 0.25);
  if (bg > 0.45) { grass.addColorStop(0, "#a8c9a0"); grass.addColorStop(1, "#7fae8a"); }
  else { grass.addColorStop(0, "#9ed97e"); grass.addColorStop(0.6, "#63b45e"); grass.addColorStop(1, "#3f8f4c"); }
  ctx.fillStyle = grass;
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.3, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "rgba(255,244,200,0.35)";
  ctx.beginPath(); ctx.ellipse(x - r * 0.25, y - r * 0.1, r * 0.62, r * 0.17, -0.08, 0, TAU); ctx.fill();
  // waterfall off the rim into the cloud sea
  if (zoom > 0.25) {
    const fx = x + r * 0.82;
    const fall = ctx.createLinearGradient(0, y, 0, y + r * 2.1);
    fall.addColorStop(0, "rgba(190,235,255,0.9)"); fall.addColorStop(1, "rgba(190,235,255,0)");
    ctx.fillStyle = fall;
    ctx.beginPath(); ctx.moveTo(fx - 7 * zoom, y + r * 0.08); ctx.lineTo(fx + 7 * zoom, y + r * 0.08);
    ctx.lineTo(fx + 13 * zoom, y + r * 2.1); ctx.lineTo(fx - 13 * zoom, y + r * 2.1); ctx.closePath(); ctx.fill();
    cloudPuff(ctx, fx, y + r * 2.05, 26 * zoom, "#ffffff", 0.6);
  }
  if (zoom > 0.12) {
    // houses: island roof colour, warm varied walls
    const walls = ["#fdf3e0", "#f7dfba", "#f2c9a8", "#e8eef2", "#f7d9d9", "#fff8ea"];
    for (let h = 0; h < isl.houses; h++) {
      const hx = x + (rand() - 0.5) * r * 1.35;
      const hy = y - Math.abs(hx - x) * 0.12 + (rand() - 0.5) * r * 0.14;
      const hs = 1 - 0.3 * bg;
      drawHouse(ctx, hx, hy, (24 + rand() * 16) * zoom * hs, (20 + rand() * 14) * zoom * hs,
        isl.roof, walls[Math.floor(rand() * walls.length)]);
    }
    // landmarks: all 12 exist in data; draw every one at gameplay zoom (vista mush omitted)
    const order = zoom > 0.25 ? [...isl.landmarks].sort((a, b) => a.offset - b.offset) : [];
    for (const lm of order) {
      const lx = x + lm.offset * zoom;
      const ly = y - Math.abs(lm.offset) * 0.1 * zoom + r * 0.04;
      drawLandmark(ctx, lm.kind, lx, ly, zoom * lm.scale * (r / isl.radius) * 0.95, time + (lm.seed % 9), isl.roof);
    }
    // trees: layered canopies in varied greens, a few blossom-pink
    for (let t = 0; t < 9; t++) {
      const tx = x + (rand() - 0.5) * r * 1.6, ty = y + (rand() - 0.5) * r * 0.2;
      const ts = (1 - 0.3 * bg) * zoom;
      ctx.fillStyle = "#7a5230"; ctx.fillRect(tx - 2 * ts, ty - 8 * ts, 4 * ts, 10 * ts);
      ctx.fillStyle = ["#2f7a42", "#3f9a52", "#57b06a", "#e89ab0"][Math.floor(rand() * 4)];
      ctx.beginPath(); ctx.arc(tx, ty - 16 * ts, 12 * ts, 0, TAU); ctx.fill();
      ctx.fillStyle = "rgba(255,240,200,0.4)";
      ctx.beginPath(); ctx.arc(tx - 4 * ts, ty - 21 * ts, 6 * ts, 0, TAU); ctx.fill();
    }
  }
  if (opts.label) {
    const fontPx = zoom < 0.3 ? 11.5 : 17;
    ctx.font = `700 ${fontPx}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    const label = opts.distance ? `${isl.name}  ·  ${opts.distance}` : isl.name;
    const wpx = ctx.measureText(label).width + 20;
    const pillH = zoom < 0.3 ? 22 : 30;
    const pillY = y - r * 0.3 - 52 * zoom - pillH / 2 - 8 + (opts.labelDy || 0);
    ctx.fillStyle = "rgba(38,30,52,0.78)";
    ctx.beginPath(); ctx.roundRect(x - wpx / 2, pillY, wpx, pillH, pillH / 2); ctx.fill();
    ctx.fillStyle = "#ffe9b8"; ctx.fillText(label, x, pillY + pillH / 2 + fontPx * 0.36);
    if (opts.trade) {
      ctx.font = `600 13px system-ui, sans-serif`; ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.fillText(`trades ${isl.trade}`, x, pillY + pillH + 17);
    }
  }
  ctx.restore();
  return y;
}

function drawStorm(ctx, x, y, r, time, anger) {
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + time * 0.25;
    cloudPuff(ctx, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.3, r * (0.34 + (i % 3) * 0.09), i % 2 ? "#3d405c" : "#2e3049", 0.92);
  }
  cloudPuff(ctx, x, y, r * 0.62, "#343650", 0.95);
  // rain sheet
  ctx.strokeStyle = "rgba(170,200,240,0.4)"; ctx.lineWidth = 2;
  const rand = seededRandom(99);
  ctx.beginPath();
  for (let i = 0; i < 70; i++) {
    const rx = x + (rand() - 0.5) * r * 1.7, ry = y + r * 0.25 + rand() * r * 0.9;
    ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 22);
  }
  ctx.stroke();
  // lightning
  if (Math.sin(time * 2.7) > 0.55 || anger > 1.2) {
    ctx.strokeStyle = "#ffe97a"; ctx.lineWidth = 4; ctx.lineJoin = "round";
    ctx.beginPath();
    let lx = x + r * 0.15, ly = y + r * 0.3; ctx.moveTo(lx, ly);
    for (const [dx, dy] of [[-16, 44], [12, 40], [-20, 52], [8, 46]]) { lx += dx; ly += dy; ctx.lineTo(lx, ly); }
    ctx.stroke();
  }
  ctx.font = "800 15px system-ui, sans-serif"; ctx.textAlign = "center";
  const label = "⚠ STORM CELL";
  const lx = Math.max(96, Math.min(1184, x)), ly = Math.max(196, y - r * 0.52);
  const wpx = ctx.measureText(label).width + 24;
  ctx.fillStyle = "rgba(38,30,52,0.82)";
  ctx.beginPath(); ctx.roundRect(lx - wpx / 2, ly - 20, wpx, 28, 14); ctx.fill();
  ctx.fillStyle = "rgba(255,220,150,0.98)";
  ctx.fillText(label, lx, ly);
}

function drawWindCurrent(ctx, cam, view, c, time) {
  const x1 = sx(cam, view, c.x1), y1 = sy(cam, view, c.y1);
  const x2 = sx(cam, view, c.x2), y2 = sy(cam, view, c.y2);
  if (Math.max(x1, x2) < -80 || Math.min(x1, x2) > view.w + 80) return;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - 60 * cam.zoom;
  ctx.strokeStyle = "rgba(255,255,255,0.4)"; ctx.lineWidth = Math.max(2, 13 * cam.zoom);
  ctx.lineCap = "round"; ctx.setLineDash([26 * cam.zoom + 4, 20 * cam.zoom + 4]);
  ctx.lineDashOffset = -time * 90 * cam.zoom;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx, my, x2, y2); ctx.stroke();
  ctx.setLineDash([]);
  // chevrons showing flow direction
  ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = Math.max(2, 4 * cam.zoom);
  const ang = Math.atan2(y2 - y1, x2 - x1);
  for (let i = 0; i < 7; i++) {
    const t = ((i / 7 + time * 0.05) % 1);
    const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
    const py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2;
    const s = 13 * cam.zoom + 3;
    ctx.beginPath();
    ctx.moveTo(px - Math.cos(ang - 0.6) * s, py - Math.sin(ang - 0.6) * s);
    ctx.lineTo(px, py);
    ctx.lineTo(px - Math.cos(ang + 0.6) * s, py - Math.sin(ang + 0.6) * s);
    ctx.stroke();
  }
}

function drawRoute(ctx, cam, view, state, time) {
  if (!state.waypoint) return;
  const x1 = sx(cam, view, state.whale.x), y1 = sy(cam, view, state.whale.y);
  const x2 = sx(cam, view, state.waypoint.x), y2 = sy(cam, view, state.waypoint.y);
  const ax = x1 + 150 * cam.zoom, ay = y1 - 46 * cam.zoom;
  const bx = x2, by = y2 - 46 * cam.zoom;
  const cx = (ax + bx) / 2, cy = Math.min(ay, by) - 105 * cam.zoom;
  const path = () => { ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(cx, cy, bx, by); };
  // dark underlay so the gold dashes read on any sky, then thick gold, then white core ticks
  ctx.lineCap = "round"; ctx.setLineDash([16, 12]); ctx.lineDashOffset = -time * 60;
  ctx.strokeStyle = "rgba(58,38,20,0.75)"; ctx.lineWidth = 11; path(); ctx.stroke();
  ctx.strokeStyle = "#ffd24d"; ctx.lineWidth = 7; path(); ctx.stroke();
  ctx.setLineDash([]);
  // chevrons marching toward the target
  ctx.strokeStyle = "#fff3d0"; ctx.lineWidth = 3.4; ctx.lineJoin = "round";
  for (let i = 0; i < 5; i++) {
    const t = 0.14 + i * 0.18;
    const px = (1 - t) * (1 - t) * ax + 2 * (1 - t) * t * cx + t * t * bx;
    const py = (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * cy + t * t * by;
    const dx = 2 * (1 - t) * (cx - ax) + 2 * t * (bx - cx);
    const dy = 2 * (1 - t) * (cy - ay) + 2 * t * (by - cy);
    const ang = Math.atan2(dy, dx), s = 11;
    ctx.beginPath();
    ctx.moveTo(px - Math.cos(ang - 0.65) * s, py - Math.sin(ang - 0.65) * s);
    ctx.lineTo(px, py);
    ctx.lineTo(px - Math.cos(ang + 0.65) * s, py - Math.sin(ang + 0.65) * s);
    ctx.stroke();
  }
  // distance pill riding the route midpoint (non-vista; vista already labels everything)
  if (!state.vista) {
    const dist = Math.round(Math.hypot(state.waypoint.x - state.whale.x, state.waypoint.y - state.whale.y));
    const label = `${dist}m →`;
    ctx.font = "900 16px system-ui, sans-serif"; ctx.textAlign = "center";
    const wpx = ctx.measureText(label).width + 22;
    const mxp = Math.max(64, Math.min(view.w - 64, 0.25 * ax + 0.5 * cx + 0.25 * bx));
    const myp = Math.max(118, Math.min(view.h - 130, 0.25 * ay + 0.5 * cy + 0.25 * by));
    ctx.fillStyle = "rgba(58,38,20,0.9)";
    ctx.beginPath(); ctx.roundRect(mxp - wpx / 2, myp - 42, wpx, 30, 15); ctx.fill();
    ctx.strokeStyle = "#ffd24d"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#ffe9b8"; ctx.fillText(label, mxp, myp - 21);
  }
  // destination beacon: pulsing ring + gold core
  const pulse = 12 + Math.sin(time * 4) * 4;
  ctx.strokeStyle = "rgba(255,210,77,0.85)"; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(bx, by, pulse, 0, TAU); ctx.stroke();
  ctx.fillStyle = "#ffd24d"; ctx.beginPath(); ctx.arc(bx, by, 8, 0, TAU); ctx.fill();
  ctx.strokeStyle = "#fff3d0"; ctx.lineWidth = 2.5; ctx.stroke();
}

function drawCaptain(ctx, x, y, s, time) {
  // Big hero captain standing on the whale's head, reins in hand, scarf streaming.
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const sway = Math.sin(time * 1.6) * 2;
  ctx.strokeStyle = "#3a2c4a"; ctx.lineWidth = 9; ctx.lineCap = "round";       // legs / boots
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(-11, 0); ctx.moveTo(0, -34); ctx.lineTo(13, -2); ctx.stroke();
  ctx.fillStyle = "#b03a3a";                                                  // long coat
  ctx.beginPath(); ctx.moveTo(-13, -78 + sway); ctx.quadraticCurveTo(-24, -30, -16, -6);
  ctx.lineTo(4, -16); ctx.lineTo(14, -6); ctx.quadraticCurveTo(18, -44, 12, -78 + sway); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f2c14e"; ctx.fillRect(-13, -52 + sway, 26, 6);           // belt
  ctx.strokeStyle = "#8a2e2e"; ctx.lineWidth = 10;                            // arms forward to reins
  ctx.beginPath(); ctx.moveTo(8, -72 + sway); ctx.lineTo(38, -56 + sway); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -66 + sway); ctx.lineTo(34, -46 + sway); ctx.stroke();
  ctx.fillStyle = "#f2c49b"; ctx.beginPath(); ctx.arc(40, -55 + sway, 6, 0, TAU); ctx.arc(36, -45 + sway, 6, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(1, -92 + sway, 13, 0, TAU); ctx.fill();           // head
  ctx.fillStyle = "#5a3a26"; ctx.beginPath(); ctx.arc(6, -84 + sway, 8, 0.2, 2.4); ctx.fill(); // beard
  ctx.fillStyle = "#2e4a6b";                                                  // captain hat
  ctx.beginPath(); ctx.ellipse(1, -103 + sway, 19, 6, -0.06, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-12, -103 + sway); ctx.quadraticCurveTo(1, -124 + sway, 15, -103 + sway); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f2c14e"; ctx.beginPath(); ctx.arc(15, -106 + sway, 4, 0, TAU); ctx.fill();
  ctx.strokeStyle = "#ffd24d"; ctx.lineWidth = 6;                             // streaming scarf
  ctx.beginPath(); ctx.moveTo(-8, -80 + sway);
  ctx.quadraticCurveTo(-34, -74 + Math.sin(time * 5) * 5, -60, -62 + Math.sin(time * 5 + 1) * 8); ctx.stroke();
  ctx.restore();
}

function drawWhaleTown(ctx, state, x, y, len, time) {
  const w = state.whale;
  const facing = Math.cos(w.heading) >= 0 ? 1 : -1;
  const tilt = Math.sin(w.heading) * 0.3 * facing + Math.sin(time * 0.8) * 0.015;
  const bob = Math.sin(time * 0.9) * len * 0.012;
  ctx.save(); ctx.translate(x, y + bob); ctx.rotate(tilt); ctx.scale(facing * len / 640, len / 640);
  const flap = Math.sin(time * 1.7) * 0.16;

  // tail fluke (behind body)
  ctx.save(); ctx.translate(-292, -6); ctx.rotate(flap * 0.9);
  const tailGrad = ctx.createLinearGradient(0, -84, 0, 84);
  tailGrad.addColorStop(0, "#1d7f9c"); tailGrad.addColorStop(0.55, "#1a6a8a"); tailGrad.addColorStop(1, "#d8e8da");
  ctx.fillStyle = tailGrad;
  ctx.beginPath(); ctx.moveTo(26, 0);
  ctx.quadraticCurveTo(-46, -78, -96, -84); ctx.quadraticCurveTo(-58, -18, -34, 2);
  ctx.quadraticCurveTo(-58, 24, -92, 82); ctx.quadraticCurveTo(-40, 74, 26, 8); ctx.closePath(); ctx.fill();
  ctx.restore();

  // far pectoral fin
  ctx.save(); ctx.translate(96, 66); ctx.rotate(0.5 + flap);
  ctx.fillStyle = "#256b8a";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-88, 26, -150, 96);
  ctx.quadraticCurveTo(-62, 76, 18, 34); ctx.closePath(); ctx.fill(); ctx.restore();

  // body: huge painterly silhouette, head right. Dark teal back melting through a
  // sunlit flank band into a cream belly — never one flat colour.
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(-300, -14);
    ctx.quadraticCurveTo(-250, -96, -120, -122);          // back rising to town plateau
    ctx.quadraticCurveTo(30, -142, 150, -118);
    ctx.quadraticCurveTo(268, -96, 318, -34);             // great rounded head
    ctx.quadraticCurveTo(348, 6, 316, 44);
    ctx.quadraticCurveTo(240, 104, 90, 118);              // throat / belly
    ctx.quadraticCurveTo(-90, 128, -212, 74);
    ctx.quadraticCurveTo(-292, 40, -300, -14);
    ctx.closePath();
  };
  const body = ctx.createLinearGradient(0, -150, 0, 135);
  body.addColorStop(0, "#155e73"); body.addColorStop(0.3, "#1d7f9c");
  body.addColorStop(0.52, "#35a3bd"); body.addColorStop(0.72, "#7fc6cf");
  body.addColorStop(0.88, "#cfe8dd"); body.addColorStop(1, "#f2ecd8");
  ctx.fillStyle = body; bodyPath(); ctx.fill();
  // painterly modelling clipped inside the silhouette
  ctx.save(); bodyPath(); ctx.clip();
  const sheen = ctx.createRadialGradient(150, -96, 30, 60, -30, 430);
  sheen.addColorStop(0, "rgba(255,224,170,0.5)"); sheen.addColorStop(0.55, "rgba(255,200,150,0.12)");
  sheen.addColorStop(1, "rgba(255,200,150,0)");
  ctx.fillStyle = sheen; ctx.fillRect(-320, -160, 690, 300);
  const shade = ctx.createRadialGradient(-215, 96, 40, -215, 96, 360);
  shade.addColorStop(0, "rgba(10,44,66,0.55)"); shade.addColorStop(1, "rgba(10,44,66,0)");
  ctx.fillStyle = shade; ctx.fillRect(-320, -160, 690, 300);
  // warm sunlit swell on the mid-flank + cool shadow pooling under the belly curve
  const swell = ctx.createRadialGradient(30, -34, 20, 30, -34, 300);
  swell.addColorStop(0, "rgba(255,214,160,0.34)"); swell.addColorStop(0.6, "rgba(160,225,220,0.14)");
  swell.addColorStop(1, "rgba(160,225,220,0)");
  ctx.fillStyle = swell; ctx.fillRect(-320, -160, 690, 300);
  const bellyShade = ctx.createLinearGradient(0, 52, 0, 132);
  bellyShade.addColorStop(0, "rgba(90,140,160,0)"); bellyShade.addColorStop(1, "rgba(70,115,145,0.42)");
  ctx.fillStyle = bellyShade; ctx.fillRect(-320, 40, 690, 100);
  // broad brush bands sweeping along the flank, light over dark
  ctx.lineCap = "round";
  for (const [yy, ww, col] of [[-92, 44, "rgba(16,80,102,0.28)"], [-56, 40, "rgba(110,205,215,0.22)"],
      [-20, 38, "rgba(20,95,120,0.18)"], [16, 40, "rgba(180,230,225,0.24)"], [54, 44, "rgba(242,240,218,0.3)"]]) {
    ctx.strokeStyle = col; ctx.lineWidth = ww;
    ctx.beginPath(); ctx.moveTo(-292, yy + 26);
    ctx.quadraticCurveTo(-40, yy - 24, 322, yy + 8); ctx.stroke();
  }
  // fin cast-shadow on the flank + head shading under the town deck
  ctx.fillStyle = "rgba(10,50,72,0.38)";
  ctx.beginPath(); ctx.ellipse(66, 84, 128, 34, 0.42, 0, TAU); ctx.fill();
  ctx.fillStyle = "rgba(10,50,72,0.3)";
  ctx.beginPath(); ctx.ellipse(-8, -104, 238, 26, -0.015, 0, TAU); ctx.fill();
  // speckles: fine dapple concentrated on the back, sparse stars on the flank
  const rand = seededRandom(31);
  for (let i = 0; i < 130; i++) {
    const px = -270 + rand() * 560, py = -128 + rand() * 150;
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.28)" : "rgba(12,60,84,0.3)";
    ctx.beginPath(); ctx.arc(px, py, 1.4 + rand() * 3.2, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = "rgba(255,217,163,0.9)";
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(-190 + rand() * 380, -40 + rand() * 80, 4, 0, TAU); ctx.fill(); }
  ctx.restore();
  // sunlit rim along the back + a darker belly edge line for form
  ctx.strokeStyle = "rgba(255,230,175,0.95)"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-252, -82); ctx.quadraticCurveTo(-60, -140, 150, -118);
  ctx.quadraticCurveTo(262, -98, 314, -40); ctx.stroke();
  ctx.strokeStyle = "rgba(14,66,88,0.55)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(314, 42); ctx.quadraticCurveTo(240, 102, 92, 116);
  ctx.quadraticCurveTo(-90, 126, -208, 76); ctx.stroke();
  // throat pleats on the cream belly
  ctx.strokeStyle = "rgba(110,160,175,0.6)"; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath(); ctx.moveTo(30 + i * 40, 76 + i * 2);
    ctx.quadraticCurveTo(76 + i * 37, 104, 128 + i * 30, 108 - i * 5); ctx.stroke();
  }

  // eye: smaller, deep-set, with brow ridge and lid — character, not cute sticker
  ctx.fillStyle = "rgba(12,58,80,0.45)";
  ctx.beginPath(); ctx.ellipse(250, -26, 24, 17, -0.12, 0, TAU); ctx.fill();
  ctx.fillStyle = "#f4ead2"; ctx.beginPath(); ctx.ellipse(252, -18, 12.5, 14, 0, 0, TAU); ctx.fill();
  const iris = ctx.createRadialGradient(256, -20, 2, 256, -18, 9);
  iris.addColorStop(0, "#3a6a7a"); iris.addColorStop(0.7, "#16303e"); iris.addColorStop(1, "#0c1e28");
  ctx.fillStyle = iris; ctx.beginPath(); ctx.arc(256, -18, 8, 0, TAU); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(259, -22, 2.8, 0, TAU); ctx.fill();
  ctx.fillStyle = "rgba(255,220,170,0.85)"; ctx.beginPath(); ctx.arc(252, -12, 1.7, 0, TAU); ctx.fill();
  ctx.strokeStyle = "#0f3a4e"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(252, -20, 14.5, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); // heavy lid
  ctx.lineWidth = 3.4;
  for (const dx of [-9, -2, 6]) { ctx.beginPath(); ctx.moveTo(252 + dx, -32); ctx.lineTo(249 + dx, -41); ctx.stroke(); }
  ctx.strokeStyle = "rgba(18,52,70,0.85)"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(268, 26, 52, 0.25, 1.25); ctx.stroke();
  ctx.fillStyle = "rgba(255,165,150,0.42)"; ctx.beginPath(); ctx.ellipse(216, 14, 19, 11, 0, 0, TAU); ctx.fill();

  // near pectoral fin with rope bridge from the town
  ctx.save(); ctx.translate(118, 78); ctx.rotate(0.42 - flap);
  const finGrad = ctx.createLinearGradient(0, -10, -170, 130);
  finGrad.addColorStop(0, "#2b90ae"); finGrad.addColorStop(0.6, "#1d6a8c"); finGrad.addColorStop(1, "#7fb8bc");
  ctx.fillStyle = finGrad;
  ctx.beginPath(); ctx.moveTo(10, -10);
  ctx.quadraticCurveTo(-80, 6, -168, 104); ctx.quadraticCurveTo(-178, 118, -162, 122);
  ctx.quadraticCurveTo(-70, 104, 30, 42); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,226,170,0.7)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(6, -6); ctx.quadraticCurveTo(-80, 8, -162, 106); ctx.stroke();
  ctx.restore();

  // ---- THE TOWN on her back ----
  const deckY = (px) => -128 + Math.pow(Math.abs(px + 10) / 240, 2) * 34;
  // grassy deck + wooden rim + path (a plateau the town sits on, not a plate)
  ctx.fillStyle = "#8a5a33";
  ctx.beginPath(); ctx.ellipse(-8, -116, 242, 20, -0.015, 0, TAU); ctx.fill();
  ctx.fillStyle = "#5fae5f";
  ctx.beginPath(); ctx.ellipse(-8, -124, 240, 19, -0.015, 0, TAU); ctx.fill();
  ctx.fillStyle = "#e8d9a8"; ctx.beginPath(); ctx.ellipse(-8, -121, 222, 7, -0.015, 0, TAU); ctx.fill();
  // sails (Sail Rig tool) — tall mast amidships, triangular canvas
  if (state.sails) {
    ctx.strokeStyle = "#7a5230"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-38, deckY(-38)); ctx.lineTo(-38, -318); ctx.stroke();
    const sailGrad = ctx.createLinearGradient(-40, -312, 40, -190);
    sailGrad.addColorStop(0, "#fff8ea"); sailGrad.addColorStop(0.6, "#f7e3c2"); sailGrad.addColorStop(1, "#e8c9a0");
    ctx.fillStyle = sailGrad;
    ctx.beginPath(); ctx.moveTo(-33, -312); ctx.quadraticCurveTo(46, -252, -30, -188); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(160,115,70,0.75)"; ctx.lineWidth = 2.4; ctx.stroke();
    // canvas seams + a whale emblem painted on the mainsail
    ctx.strokeStyle = "rgba(190,150,100,0.55)"; ctx.lineWidth = 2;
    for (const f of [0.28, 0.52, 0.76]) {
      ctx.beginPath(); ctx.moveTo(-33 + f * 4, -312 + f * 124);
      ctx.quadraticCurveTo(6 + Math.sin(f * Math.PI) * 26, -308 + f * 124, -31 + f * 3, -300 + f * 112); ctx.stroke();
    }
    ctx.fillStyle = "rgba(29,127,156,0.85)";
    ctx.beginPath(); ctx.ellipse(-8, -252, 17, 9, -0.08, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-24, -252); ctx.lineTo(-36, -262); ctx.lineTo(-34, -244); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#c94f38"; ctx.fillRect(-16, -266, 15, 7);
    const sailGrad2 = ctx.createLinearGradient(-104, -304, -42, -192);
    sailGrad2.addColorStop(0, "#f2d9b8"); sailGrad2.addColorStop(1, "#e0b98e");
    ctx.fillStyle = sailGrad2;
    ctx.beginPath(); ctx.moveTo(-43, -304); ctx.quadraticCurveTo(-108, -250, -44, -192); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(160,115,70,0.75)"; ctx.stroke();
    ctx.fillStyle = "#c94f38";
    ctx.beginPath(); ctx.moveTo(-38, -318); ctx.lineTo(8 + Math.sin(time * 6) * 4, -308); ctx.lineTo(-38, -296); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(90,60,40,0.7)"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-38, -316); ctx.lineTo(168, deckY(168)); ctx.moveTo(-38, -316); ctx.lineTo(-226, deckY(-226)); ctx.stroke();
  }
  // houses row: big warm-walled homes with coloured roofs + chimney smoke
  const townHouses = [
    [-222, 50, 46, "#c94f38", "#f7dfba"], [-166, 60, 56, "#2e7f8f", "#fdf3e0"],
    [-112, 50, 46, "#e0a83c", "#f2c9a8"], [58, 58, 54, "#7a5fb0", "#f7d9d9"],
    [112, 50, 46, "#3f8f5f", "#fff8ea"], [160, 60, 56, "#c94f8a", "#f7dfba"],
    [210, 46, 42, "#d97b4f", "#e8eef2"],
  ];
  for (const [hx, hw, hh, roof, wall] of townHouses) {
    drawHouse(ctx, hx, deckY(hx) + 5, hw, hh, roof, wall);
    if (hx === -166 || hx === 160) {
      ctx.fillStyle = "#8a6a58"; ctx.fillRect(hx + hw * 0.24, deckY(hx) - hh - hw * 0.42, 9, 20);
      ctx.fillStyle = "#6f5348"; ctx.fillRect(hx + hw * 0.24 - 2, deckY(hx) - hh - hw * 0.42 - 4, 13, 5);
      for (let i = 0; i < 4; i++) {
        const t = ((time * 0.38 + i / 4 + (hx + 400) / 97) % 1);
        cloudPuff(ctx, hx + hw * 0.24 + 4 - t * 34, deckY(hx) - hh - hw * 0.42 - 12 - t * 42,
          7 + t * 14, "#fff6e8", 0.7 * (1 - t));
      }
    }
  }
  drawLandmark(ctx, "bell tower", 6, deckY(6) + 5, 1.95, time, "#c94f38");
  drawLandmark(ctx, "lighthouse", -58, deckY(-58) + 5, 1.45, time, "#c94f38");
  drawLandmark(ctx, "cloud tree", -258, deckY(-258) + 8, 1.3, time, "#c94f38");
  drawLandmark(ctx, "windmill", 238, deckY(238) + 8, 1.1, time, "#2e7f8f");
  // deck trees between the houses
  for (const [tx, pink] of [[-196, 0], [-84, 1], [84, 0], [186, 1]]) {
    const ty = deckY(tx) + 5;
    ctx.fillStyle = "#7a5230"; ctx.fillRect(tx - 3, ty - 16, 6, 16);
    ctx.fillStyle = pink ? "#e89ab0" : "#3f9a52";
    ctx.beginPath(); ctx.arc(tx, ty - 30, 17, 0, TAU); ctx.fill();
    ctx.fillStyle = pink ? "#f7c9d9" : "#63c47a";
    ctx.beginPath(); ctx.arc(tx - 7, ty - 39, 10, 0, TAU); ctx.fill();
  }
  // string lanterns across the town
  ctx.strokeStyle = "rgba(70,50,40,0.8)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-232, deckY(-232) - 44); ctx.quadraticCurveTo(-8, deckY(0) - 66, 216, deckY(216) - 40); ctx.stroke();
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const lx = -232 + t * 448, ly = deckY(lx) - 46 - Math.sin(t * Math.PI) * 20;
    ctx.fillStyle = ["#ffd24d", "#ff9a7a", "#9ae8ff"][i % 3];
    ctx.beginPath(); ctx.arc(lx, ly + 6, 5, 0, TAU); ctx.fill();
  }
  // tiny townsfolk on deck
  const folk = seededRandom(7);
  for (let i = 0; i < 12; i++) {
    const fx = -210 + folk() * 420, fy = deckY(fx) + 2;
    ctx.fillStyle = ["#c94f38", "#2e7f8f", "#e0a83c", "#7a5fb0"][i % 4];
    ctx.fillRect(fx - 3.5, fy - 13, 7, 13);
    ctx.fillStyle = "#f2c49b"; ctx.beginPath(); ctx.arc(fx, fy - 17, 4.6, 0, TAU); ctx.fill();
  }
  // blowhole cloud-spout: bright plume off the crown, drawn over the town so it reads
  for (let i = 0; i < 6; i++) {
    const t = ((time * 0.5 + i / 6) % 1);
    cloudPuff(ctx, 290 - t * 72, -114 - t * 142 + t * t * 30, 10 + t * 30,
      i % 2 ? "#fff6e8" : "#ffffff", 0.9 * (1 - t * 0.45));
  }
  ctx.fillStyle = "rgba(12,58,80,0.65)";
  ctx.beginPath(); ctx.ellipse(292, -110, 12, 5, -0.25, 0, TAU); ctx.fill();
  // harness: broad leather noseband strapped around the head, clear of the eye
  const collar = () => {
    ctx.beginPath(); ctx.moveTo(272, -116); ctx.quadraticCurveTo(334, -78, 338, -4);
    ctx.quadraticCurveTo(334, 46, 292, 80);
  };
  ctx.strokeStyle = "#6f4525"; ctx.lineWidth = 13; ctx.lineCap = "round"; collar(); ctx.stroke();
  ctx.strokeStyle = "#a86f3c"; ctx.lineWidth = 5; collar(); ctx.stroke();
  ctx.fillStyle = "#f2c14e";
  for (const [sx2, sy2] of [[308, -96], [332, -52], [337, 2], [318, 52]]) {
    ctx.beginPath(); ctx.arc(sx2, sy2, 5.5, 0, TAU); ctx.fill();
  }
  // captain grounded on a strapped lookout platform on the crown
  ctx.fillStyle = "rgba(10,50,72,0.4)";
  ctx.beginPath(); ctx.ellipse(232, -84, 44, 10, -0.06, 0, TAU); ctx.fill();
  ctx.fillStyle = "#8a5a33";
  ctx.beginPath(); ctx.ellipse(232, -88, 46, 11, -0.06, 0, TAU); ctx.fill();
  ctx.fillStyle = "#a86f3c";
  ctx.beginPath(); ctx.ellipse(232, -92, 46, 10, -0.06, 0, TAU); ctx.fill();
  ctx.strokeStyle = "rgba(90,58,34,0.8)"; ctx.lineWidth = 2.5;
  for (const px of [202, 222, 242, 262]) {
    ctx.beginPath(); ctx.moveTo(px, -100); ctx.lineTo(px - 2, -84); ctx.stroke();
  }
  drawCaptain(ctx, 232, -90, 1.32, time);
  // reins: thick dark leather with a gold edge, sagging from both hands to the cheek ring
  const rein = (hx, hy, sag) => {
    ctx.strokeStyle = "#4a2f1a"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(hx, hy);
    ctx.quadraticCurveTo(hx + 16, hy + sag, 330, -50); ctx.stroke();
    ctx.strokeStyle = "#d9a84e"; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(hx, hy - 2);
    ctx.quadraticCurveTo(hx + 16, hy + sag - 2, 330, -52); ctx.stroke();
  };
  rein(285, -163, 58);
  rein(280, -150, 48);
  ctx.strokeStyle = "#f2c14e"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(330, -50, 12, 0, TAU); ctx.stroke();
  ctx.strokeStyle = "#fff3d0"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(330, -50, 12, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke();

  // boost wake: streaming cloud ribbons
  if (state.boosting) {
    ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      ctx.lineWidth = 5 - i * 0.5;
      ctx.beginPath(); ctx.moveTo(-300 - (i % 3) * 30, -50 + i * 22);
      ctx.lineTo(-470 - Math.sin(time * 9 + i) * 26, -56 + i * 24); ctx.stroke();
    }
  }
  ctx.restore();
}

export function renderWorld(ctx, state, view) {
  const cam = makeCamera(state, view);
  const time = state.time;
  const stormDist = Math.hypot(state.storm.x - state.whale.x, state.storm.y - state.whale.y);
  const stormy = !state.vista && stormDist < 1150;
  paintSky(ctx, view, stormy);
  if (!state.vista) paintFarIslands(ctx, view, cam, time);
  paintCloudSea(ctx, view, cam, time, stormy);

  for (const c of state.currents) drawWindCurrent(ctx, cam, view, c, time);
  drawRoute(ctx, cam, view, state, time);

  const sorted = [...state.islands].sort((a, b) => a.y - b.y);
  for (const isl of sorted) {
    const x = sx(cam, view, isl.x), y = sy(cam, view, isl.y);
    if (x < -340 || x > view.w + 340 || y < -340 || y > view.h + 420) continue;
    const dist = Math.hypot(isl.x - state.whale.x, isl.y - state.whale.y);
    const isTarget = state.quest && state.quest.targetIndex === isl.index;
    // Depth plane: target + docked island stay hero-sharp; everything else hazes
    // with distance so background cones never fight the whale for the frame.
    const hero = isTarget || state.dockedAt === isl.index;
    const background = state.vista || hero ? 0 : Math.max(0, Math.min(1, (dist - 300) / 380));
    drawIsland(ctx, isl, x, y, cam.zoom, time, {
      label: state.vista ? cam.zoom > 0.1 : (hero || dist < 280),
      distance: isTarget && !state.vista ? `${Math.round(dist)}m` : null,
      trade: isTarget && !state.vista,
      background,
      // vista: stagger name plates in three lanes so neighbours stop colliding
      labelDy: state.vista ? ((isl.index % 3) - 1) * 27 : 0,
    });
    if (isTarget && !state.vista) {
      ctx.strokeStyle = "rgba(255,210,77,0.9)"; ctx.lineWidth = 3.5; ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -time * 40;
      ctx.beginPath(); ctx.ellipse(x, y, isl.radius * cam.zoom * 1.18, isl.radius * cam.zoom * 0.42, 0, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // storm cell (drawn over islands, under the whale so she can outrun it visually)
  const stx = sx(cam, view, state.storm.x), sty = sy(cam, view, state.storm.y);
  if (stx > -520 && stx < view.w + 520 && sty > -420 && sty < view.h + 420) {
    drawStorm(ctx, stx, sty, state.storm.radius * cam.zoom, time, state.storm.anger);
  }

  if (state.vista) {
    // archipelago name plates, over islands/storm, clamped clear of the HUD panels
    ctx.font = "800 18px system-ui, sans-serif"; ctx.textAlign = "center";
    const placed = [];
    for (let a = 0; a < 6; a++) {
      const hub = state.islands[a * 6];
      const label = hub.archipelago.toUpperCase();
      const wpx = ctx.measureText(label).width + 24;
      const rawX = sx(cam, view, hub.x);
      const x = Math.min(view.w - 300 - wpx / 2, rawX);
      let y = Math.max(104, sy(cam, view, hub.y) - 152);
      if (rawX < 330) y = Math.max(y, 234); // clear of the top-left panel + island labels
      // nudge down until this plate clears every plate already placed
      for (let guard = 0; guard < 4; guard++) {
        const hit = placed.find((p) => Math.abs(p.x - x) < (p.w + wpx) / 2 + 8 && Math.abs(p.y - y) < 36);
        if (!hit) break;
        y = hit.y + 40;
      }
      placed.push({ x, y, w: wpx });
      ctx.fillStyle = "rgba(38,30,52,0.72)";
      ctx.beginPath(); ctx.roundRect(x - wpx / 2, y - 17, wpx, 29, 14); ctx.fill();
      ctx.strokeStyle = "rgba(255,217,163,0.55)"; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = "#ffe9b8"; ctx.fillText(label, x, y + 4);
    }
  }

  // THE WHALE — hero of every frame
  const wx = sx(cam, view, state.whale.x), wy = sy(cam, view, state.whale.y);
  const whaleLen = state.vista ? 185 : 660;
  if (!state.vista) { // soft shadow on the cloud sea sells her altitude and scale
    ctx.fillStyle = "rgba(90,60,90,0.22)";
    ctx.beginPath(); ctx.ellipse(wx - 10, wy + 218, 300, 34, -0.03, 0, TAU); ctx.fill();
  }
  drawWhaleTown(ctx, state, wx, wy, whaleLen, time);
  if (state.vista) {
    ctx.font = "800 17px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillStyle = "rgba(38,30,52,0.85)";
    const label = "🐋 YOUR TOWN-WHALE";
    const wpx = ctx.measureText(label).width + 24;
    ctx.beginPath(); ctx.roundRect(wx - wpx / 2, wy + 78, wpx, 30, 15); ctx.fill();
    ctx.strokeStyle = "#ffd24d"; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = "#ffe9b8"; ctx.fillText(label, wx, wy + 98);
  }

  // foreground cloud wisps for depth (never over the whale's town)
  if (!state.vista) {
    cloudPuff(ctx, 60, view.h - 6, 150, stormy ? "#8a8aa2" : "#fff4e2", 0.85);
    cloudPuff(ctx, view.w - 40, view.h + 4, 170, stormy ? "#8a8aa2" : "#fff4e2", 0.85);
  }
  // soft vignette
  const vg = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.42, view.w / 2, view.h / 2, view.h * 0.95);
  vg.addColorStop(0, "rgba(40,20,40,0)"); vg.addColorStop(1, "rgba(40,20,40,0.28)");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, view.w, view.h);
}
