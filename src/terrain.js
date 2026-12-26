// terrain.js — ground painting: biome cells, the pilgrim roads, the lake,
// border mountains and ground-level decor (grass, flowers, ruins, cacti).
import { BIOMES, WORLD_W, WORLD_H, VIEW_W, VIEW_H } from './config.js';
import { biomeAt, ROADS, LAKE } from './world-gen.js';
import { noise2, hash2, clamp } from './random.js';

const CELL = 52;

export function drawGround(ctx, cam, viewW, viewH, time) {
  const x0 = Math.max(0, Math.floor((cam.x - viewW / 2) / CELL) * CELL);
  const y0 = Math.max(0, Math.floor((cam.y - viewH / 2) / CELL) * CELL);
  const x1 = Math.min(WORLD_W, cam.x + viewW / 2 + CELL);
  const y1 = Math.min(WORLD_H, cam.y + viewH / 2 + CELL);
  for (let y = y0; y < y1; y += CELL) {
    for (let x = x0; x < x1; x += CELL) {
      const b = biomeAt(x + CELL / 2, y + CELL / 2);
      if (b === 'water' || b === 'shore') { ctx.fillStyle = BIOMES.shore.b; }
      else {
        const tone = BIOMES[b];
        const n = noise2(x, y, 340, 31) + hash2(x / CELL, y / CELL, 5) * 0.22;
        ctx.fillStyle = n > 0.62 ? tone.a : tone.b;
      }
      ctx.fillRect(x - cam.x + VIEW_W / 2, y - cam.y + VIEW_H / 2, CELL + 1, CELL + 1);
    }
  }
  drawRiver(ctx, cam, viewW, viewH, time);
  drawLake(ctx, cam, viewW, viewH, time);
  drawRoads(ctx, cam, viewW, viewH);
  drawBorderMountains(ctx, cam, viewW, viewH);
}

function toScreen(cam, viewW, viewH, x, y) {
  // viewW/viewH are the visible span (wider when zoomed out);
  // the screen centre is always the fixed viewport centre.
  return [x - cam.x + VIEW_W / 2, y - cam.y + VIEW_H / 2];
}

function drawLake(ctx, cam, viewW, viewH, time) {
  const [cx, cy] = toScreen(cam, viewW, viewH, LAKE.x, LAKE.y);
  if (cx < -LAKE.rx - 100 || cy < -LAKE.ry - 100 || cx > viewW + LAKE.rx + 100 || cy > viewH + LAKE.ry + 100) return;
  ctx.fillStyle = '#b3a284'; // sand apron hides the cell edges
  ctx.beginPath(); ctx.ellipse(cx, cy, LAKE.rx + 64, LAKE.ry + 52, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a39172';
  ctx.beginPath(); ctx.ellipse(cx, cy, LAKE.rx + 30, LAKE.ry + 26, 0, 0, Math.PI * 2); ctx.fill();
  const grad = ctx.createRadialGradient(cx, cy, 60, cx, cy, LAKE.rx);
  grad.addColorStop(0, '#3d7484'); grad.addColorStop(0.75, '#2e5a66'); grad.addColorStop(1, '#274e5c');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.ellipse(cx, cy, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2); ctx.fill();
  // Animated mirror sparkles + slow ripple rings.
  ctx.strokeStyle = 'rgba(190,230,235,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const a = hash2(i, 3, 9) * Math.PI * 2;
    const rr = 0.25 + hash2(i, 7, 9) * 0.65;
    const px = cx + Math.cos(a) * LAKE.rx * rr;
    const py = cy + Math.sin(a) * LAKE.ry * rr;
    const w = 26 + 30 * (0.5 + 0.5 * Math.sin(time * 1.4 + i * 1.7));
    ctx.beginPath(); ctx.moveTo(px - w / 2, py); ctx.lineTo(px + w / 2, py); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(232,224,208,0.5)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(cx, cy, LAKE.rx + 4, LAKE.ry + 4, 0, 0, Math.PI * 2); ctx.stroke();
  // Shoreline foam breathes in and out along the sand.
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2 + hash2(i, 21, 4) * 0.14;
    const breathe = 1 + Math.sin(time * 1.3 + i * 1.9) * 0.012;
    const px = cx + Math.cos(a) * (LAKE.rx + 10) * breathe;
    const py = cy + Math.sin(a) * (LAKE.ry + 8) * breathe;
    ctx.strokeStyle = `rgba(240,248,250,${0.34 + 0.3 * Math.sin(time * 1.3 + i * 1.9)})`;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.ellipse(px, py, 26, 8, a + Math.PI / 2, 0, Math.PI);
    ctx.stroke();
  }
}

// The Mirror River runs from the lake down through the teal marsh,
// its current drawn as bright threads racing south.
const RIVER = [[3350, 4240], [3260, 4520], [3120, 4780], [3180, 5120], [3060, 5480]];
function drawRiver(ctx, cam, viewW, viewH, time) {
  const pts = RIVER.map(([x, y]) => toScreen(cam, viewW, viewH, x, y));
  if (pts.every(([x, y]) => x < -260 || y < -260 || x > viewW + 260 || y > viewH + 260)) return;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [w, color] of [[86, 'rgba(163,145,114,0.85)'], [64, '#2e5a66'], [46, '#35697a']]) {
    ctx.strokeStyle = color; ctx.lineWidth = w;
    ctx.beginPath();
    pts.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(190,230,235,0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([26, 34]);
  ctx.lineDashOffset = -time * 130;
  for (const off of [-16, 14]) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x + off, y); else ctx.lineTo(x + off, y); });
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

function drawRoads(ctx, cam, viewW, viewH) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const pass of [[64, 'rgba(70,60,48,0.55)'], [46, '#9a8668'], [34, '#ab9674']]) {
    ctx.strokeStyle = pass[1]; ctx.lineWidth = pass[0];
    for (const road of ROADS) {
      ctx.beginPath();
      road.forEach(([x, y], i) => {
        const [sx, sy] = toScreen(cam, viewW, viewH, x, y);
        if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      });
      ctx.stroke();
    }
  }
  // Stepping stones along the road centre.
  ctx.fillStyle = 'rgba(90,78,60,0.6)';
  for (const road of ROADS) {
    for (let i = 0; i + 1 < road.length; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      for (let d = 40; d < len; d += 92) {
        const x = ax + (bx - ax) * (d / len), y = ay + (by - ay) * (d / len);
        const [sx, sy] = toScreen(cam, viewW, viewH, x, y);
        if (sx < -30 || sy < -30 || sx > viewW + 30 || sy > viewH + 30) continue;
        ctx.beginPath(); ctx.ellipse(sx, sy, 13, 8, (i * 1.3 + d) % 3, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}

function drawBorderMountains(ctx, cam, viewW, viewH) {
  // A ring of great peaks frames the realm so the horizon always has landmarks.
  const step = 340;
  for (let x = -step; x < WORLD_W + step; x += step) {
    peak(ctx, cam, viewW, viewH, x, -60, 1);
    peak(ctx, cam, viewW, viewH, x + step / 2, WORLD_H + 60, -1);
  }
  for (let y = 0; y < WORLD_H + step; y += step) {
    peak(ctx, cam, viewW, viewH, -60, y, 1);
    peak(ctx, cam, viewW, viewH, WORLD_W + 60, y + step / 2, -1);
  }
}

function peak(ctx, cam, viewW, viewH, x, y, flip) {
  const [sx, sy] = toScreen(cam, viewW, viewH, x, y);
  if (sx < -420 || sy < -420 || sx > viewW + 420 || sy > viewH + 420) return;
  const h = 300 + hash2(Math.round(x / 340), Math.round(y / 340), 3) * 190;
  const w = 380;
  ctx.fillStyle = '#454a55';
  ctx.beginPath();
  ctx.moveTo(sx - w / 2, sy + 130 * flip);
  ctx.lineTo(sx, sy + 130 * flip - h);
  ctx.lineTo(sx + w / 2, sy + 130 * flip);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#565c68';
  ctx.beginPath();
  ctx.moveTo(sx, sy + 130 * flip - h);
  ctx.lineTo(sx + w / 2, sy + 130 * flip);
  ctx.lineTo(sx + 30, sy + 130 * flip);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e6edf2'; // snow cap
  ctx.beginPath();
  const capY = sy + 130 * flip - h;
  ctx.moveTo(sx - 52, capY + 92); ctx.lineTo(sx, capY); ctx.lineTo(sx + 52, capY + 92);
  ctx.lineTo(sx + 18, capY + 66); ctx.lineTo(sx - 6, capY + 84); ctx.lineTo(sx - 28, capY + 60);
  ctx.closePath(); ctx.fill();
}

export function drawGroundDecor(ctx, world, cam, viewW, viewH, time) {
  const inView = (x, y, m = 60) => {
    const [sx, sy] = toScreen(cam, viewW, viewH, x, y);
    return sx > -m && sy > -m && sx < viewW + m && sy < viewH + m ? [sx, sy] : null;
  };
  for (const g of world.grass) {
    const p = inView(g.x, g.y, 30); if (!p) continue;
    ctx.strokeStyle = g.hue > 0.5 ? 'rgba(90,110,64,0.8)' : 'rgba(70,88,54,0.8)';
    ctx.lineWidth = 2;
    const sway = Math.sin(time * 1.8 + g.x * 0.02) * 3;
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] - 4 + sway, p[1] - 13 * g.s);
    ctx.moveTo(p[0] + 3, p[1]); ctx.lineTo(p[0] + 6 + sway, p[1] - 11 * g.s);
    ctx.stroke();
  }
  for (const f of world.flowers) {
    const p = inView(f.x, f.y, 20); if (!p) continue;
    ctx.fillStyle = f.c;
    ctx.beginPath(); ctx.arc(p[0], p[1], 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.arc(p[0] - 1, p[1] - 1, 1.3, 0, Math.PI * 2); ctx.fill();
  }
  for (const r of world.ruins) {
    const p = inView(r.x, r.y, 90); if (!p) continue;
    ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(r.rot); ctx.scale(r.s, r.s);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(4, 16, 44, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8d8f96';
    ctx.fillRect(-38, -6, 16, 24); ctx.fillRect(14, -22, 15, 40); ctx.fillRect(-30, 6, 62, 11);
    ctx.fillStyle = '#a6a8ae';
    ctx.fillRect(-38, -6, 16, 5); ctx.fillRect(14, -22, 15, 5);
    ctx.restore();
  }
  for (const c of world.cacti) {
    const p = inView(c.x, c.y, 70); if (!p) continue;
    ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(c.s, c.s);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(3, 4, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4e7a52';
    roundRect(ctx, -8, -62, 16, 64, 8); ctx.fill();
    roundRect(ctx, -26, -44, 11, 26, 5); ctx.fill();
    roundRect(ctx, 15, -52, 11, 32, 5); ctx.fill();
    ctx.fillStyle = '#d64555';
    ctx.beginPath(); ctx.arc(0, -66, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = clamp(r, 0, Math.min(w, h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
