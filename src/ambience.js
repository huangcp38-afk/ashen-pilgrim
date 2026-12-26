// ambience.js — the living air of the realm: drifting cloud shadows, bird
// flocks crossing the horizon, chimney smoke, pilgrim banners snapping at
// every landmark, and fireflies that rise over the marsh at dusk.
import { PAL, VIEW_W, VIEW_H } from './config.js';
import { hash2 } from './random.js';

// Soft cloud shadows crawl across the ground so the world never sits still.
export function drawCloudShadows(ctx, cam, zoom, time) {
  const span = 2600;
  for (let i = 0; i < 7; i++) {
    const speed = 26 + i * 7;
    const wx = ((hash2(i, 11, 3) * span + time * speed) % (span + 1400)) - 700 + cam.x - span / 2;
    const wy = cam.y - 900 + hash2(i, 17, 3) * 1800 + Math.sin(time * 0.05 + i) * 90;
    const sx = (wx - cam.x) * zoom + VIEW_W / 2;
    const sy = (wy - cam.y) * zoom + VIEW_H / 2;
    const r = (300 + hash2(i, 23, 3) * 340) * zoom;
    if (sx < -r || sy < -r || sx > VIEW_W + r || sy > VIEW_H + r) continue;
    const grad = ctx.createRadialGradient(sx, sy, r * 0.15, sx, sy, r);
    grad.addColorStop(0, 'rgba(20,26,38,0.20)');
    grad.addColorStop(0.7, 'rgba(20,26,38,0.10)');
    grad.addColorStop(1, 'rgba(20,26,38,0)');
    ctx.fillStyle = grad;
    ctx.save();
    ctx.translate(sx, sy); ctx.scale(1.5, 0.72); ctx.translate(-sx, -sy);
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// A V of ash-crows crosses the sky, wings beating; two flocks on slow loops.
export function drawBirdFlocks(ctx, cam, zoom, time, night) {
  if (night > 0.75) return;
  for (let flock = 0; flock < 2; flock++) {
    const period = 95 + flock * 47;
    const t = ((time + flock * 41) % period) / period;
    const dir = flock === 0 ? 1 : -1;
    const baseX = dir > 0 ? -240 + t * (VIEW_W + 480) : VIEW_W + 240 - t * (VIEW_W + 480);
    const baseY = 120 + flock * 130 + Math.sin(time * 0.4 + flock * 2) * 26
      + ((cam.y * 0.02) % 60);
    ctx.strokeStyle = `rgba(24,28,36,${0.75 - night * 0.4})`;
    ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const row = Math.ceil(i / 2);
      const side = i === 0 ? 0 : (i % 2 ? 1 : -1);
      const bx = baseX - dir * row * 34;
      const by = baseY + side * row * 17 + Math.sin(time * 2 + i) * 3;
      const flap = Math.sin(time * 9 + i * 1.3) * 7;
      const s = (1 - row * 0.07) * Math.max(0.8, zoom);
      ctx.beginPath();
      ctx.moveTo(bx - 11 * s, by - flap * s);
      ctx.quadraticCurveTo(bx, by + 3 * s, bx + 11 * s, by - flap * s);
      ctx.stroke();
    }
  }
}

// Chimney smoke: each lit house breathes a slow column of gray puffs.
export function drawChimneySmoke(ctx, sx, sy, house, time, zoom) {
  if (!house.lit) return;
  const cx = sx + house.w * 0.24 * zoom + 6 * zoom;
  const cy = sy + (-house.h - 36) * zoom;
  for (let i = 0; i < 6; i++) {
    const age = ((time * 0.14 + i / 6 + house.x * 0.001) % 1);
    const px = cx + age * 46 * zoom + Math.sin(age * 9 + house.y) * 6 * zoom;
    const py = cy - age * 92 * zoom;
    const r = (5 + age * 17) * zoom;
    ctx.fillStyle = `rgba(205,212,218,${0.34 * (1 - age)})`;
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
  }
}

// Pilgrim banners: blood-red cloth on tall poles marking roads and shrines,
// snapping in the wind so landmarks pull the eye from far off.
export function drawBanner(ctx, sx, sy, banner, time, zoom) {
  const h = 168 * zoom;
  const sway = Math.sin(time * 1.7 + banner.phase) * 3 * zoom;
  ctx.strokeStyle = '#3a2f22'; ctx.lineWidth = Math.max(2, 5 * zoom); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + sway * 0.4, sy - h); ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(sx + 4 * zoom, sy + 3 * zoom, 22 * zoom, 7 * zoom, 0, 0, Math.PI * 2); ctx.fill();
  const wave = Math.sin(time * 5.2 + banner.phase) * 7 * zoom;
  const wave2 = Math.sin(time * 5.2 + banner.phase + 1.4) * 10 * zoom;
  const bw = 62 * zoom, bh = 92 * zoom;
  const top = sy - h + 6 * zoom;
  ctx.fillStyle = banner.color;
  ctx.beginPath();
  ctx.moveTo(sx + sway * 0.4, top);
  ctx.quadraticCurveTo(sx + bw * 0.55, top + wave, sx + bw, top + 8 * zoom + wave2);
  ctx.lineTo(sx + bw - 12 * zoom, top + bh * 0.62 + wave2);
  ctx.lineTo(sx + bw * 0.5, top + bh + wave);
  ctx.lineTo(sx + sway * 0.4, top + bh * 0.8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath();
  ctx.moveTo(sx + sway * 0.4, top);
  ctx.quadraticCurveTo(sx + bw * 0.55, top + wave, sx + bw, top + 8 * zoom + wave2);
  ctx.lineTo(sx + bw * 0.5, top + bh * 0.4);
  ctx.lineTo(sx + sway * 0.4, top + bh * 0.34);
  ctx.closePath(); ctx.fill();
  // Saint-teal cross stitched on every banner.
  ctx.strokeStyle = PAL.tealBright; ctx.lineWidth = Math.max(1.6, 4 * zoom);
  const cx = sx + bw * 0.42, cy = top + bh * 0.38 + wave * 0.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 17 * zoom); ctx.lineTo(cx, cy + 17 * zoom);
  ctx.moveTo(cx - 11 * zoom, cy - 6 * zoom); ctx.lineTo(cx + 11 * zoom, cy - 6 * zoom);
  ctx.stroke();
  ctx.fillStyle = PAL.gold;
  ctx.beginPath(); ctx.arc(sx + sway * 0.4, sy - h - 4 * zoom, 5 * zoom, 0, Math.PI * 2); ctx.fill();
}

// Fireflies rise where the light fails: marsh, pinewood edge, lake shore.
export function drawFireflies(ctx, cam, zoom, time, dusk, night) {
  const glow = Math.max(dusk, night * 0.9);
  if (glow < 0.18) return;
  for (let i = 0; i < 46; i++) {
    const seedX = hash2(i, 31, 7) * 5600;
    const seedY = 2400 + hash2(i, 37, 7) * 3000;
    const wx = seedX + Math.sin(time * 0.5 + i * 2.1) * 70;
    const wy = seedY + Math.cos(time * 0.37 + i * 1.7) * 46;
    const sx = (wx - cam.x) * zoom + VIEW_W / 2;
    const sy = (wy - cam.y) * zoom + VIEW_H / 2 - 30 * zoom;
    if (sx < -30 || sy < -30 || sx > VIEW_W + 30 || sy > VIEW_H + 30) continue;
    const pulse = 0.35 + 0.65 * Math.max(0, Math.sin(time * 2.2 + i * 2.7));
    const r = 13 * zoom;
    const grad = ctx.createRadialGradient(sx, sy, 1, sx, sy, r);
    grad.addColorStop(0, `rgba(190,255,170,${0.85 * pulse * glow})`);
    grad.addColorStop(1, 'rgba(190,255,170,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(235,255,215,${pulse * glow})`;
    ctx.beginPath(); ctx.arc(sx, sy, 2.2 * zoom, 0, Math.PI * 2); ctx.fill();
  }
}

// Sun-shafts at dawn and dusk rake across the ground toward the horizon.
export function drawSunShafts(ctx, clock, dusk) {
  if (dusk < 0.25) return;
  const fromLeft = clock < 0.5;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const y = 60 + i * 130;
    const grad = ctx.createLinearGradient(fromLeft ? 0 : VIEW_W, y, fromLeft ? VIEW_W : 0, y + 240);
    grad.addColorStop(0, `rgba(255,166,88,${0.13 * dusk})`);
    grad.addColorStop(1, 'rgba(255,166,88,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(fromLeft ? 0 : VIEW_W, y);
    ctx.lineTo(fromLeft ? VIEW_W : 0, y + 190);
    ctx.lineTo(fromLeft ? VIEW_W : 0, y + 270);
    ctx.lineTo(fromLeft ? 0 : VIEW_W, y + 90);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
