// day-night.js — the turning sky: dawn, noon, dusk and night lighting,
// sun/moon, stars, falling ash, ground fog and the vignette.
import { TUNING } from './config.js';
import { clamp, lerp } from './random.js';

// t in [0,1): 0.25 dawn, 0.5 noon, 0.75 dusk, 0/1 midnight.
export function skyAt(t) {
  const sun = Math.sin((t - 0.25) * Math.PI * 2); // -1 midnight .. 1 noon
  const day = clamp(sun * 1.6 + 0.35, 0, 1);
  const dusk = clamp(1 - Math.abs(sun) * 3.2, 0, 1) * (sun > -0.25 ? 1 : 0.3);
  return { sun, day, night: 1 - day, dusk };
}

export function clockLabel(t) {
  const hours = Math.floor(t * 24);
  const mins = Math.floor((t * 24 - hours) * 60);
  const names = [[5, 'deep night'], [7, 'dawn'], [11, 'morning'], [15, 'midday'],
                 [18, 'afternoon'], [20, 'dusk'], [23, 'night'], [24, 'deep night']];
  const name = names.find(([h]) => hours < h)[1];
  return `${name} ${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function drawSkyTint(ctx, t, time) {
  const sky = skyAt(t);
  if (sky.night > 0.02) {
    ctx.fillStyle = `rgba(16,22,44,${sky.night * 0.52})`;
    ctx.fillRect(0, 0, 1280, 720);
  }
  if (sky.dusk > 0.02) {
    const grad = ctx.createLinearGradient(0, 0, 0, 720);
    grad.addColorStop(0, `rgba(255,122,61,${sky.dusk * 0.16})`);
    grad.addColorStop(1, `rgba(120,40,70,${sky.dusk * 0.1})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1280, 720);
  }
  // Stars at night, sun glare by day.
  if (sky.night > 0.25) {
    ctx.fillStyle = `rgba(240,244,255,${(sky.night - 0.25) * 0.9})`;
    for (let i = 0; i < 90; i++) {
      const x = (i * 173.3) % 1280, y = (i * 97.7) % 420;
      const tw = 0.6 + 0.4 * Math.sin(time * 2 + i * 2.3);
      ctx.globalAlpha = tw;
      ctx.fillRect(x, y, 2.2, 2.2);
    }
    ctx.globalAlpha = 1;
    // Moon.
    const mx = 1120, my = 92;
    ctx.fillStyle = 'rgba(232,238,248,0.92)';
    ctx.beginPath(); ctx.arc(mx, my, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(16,22,44,0.85)';
    ctx.beginPath(); ctx.arc(mx - 11, my - 6, 22, 0, Math.PI * 2); ctx.fill();
  }
  if (sky.day > 0.4) {
    const sx = lerp(140, 1140, clamp((t - 0.25) * 2, 0, 1));
    const sy = 120 - sky.sun * 55;
    const grad = ctx.createRadialGradient(sx, sy, 8, sx, sy, 190);
    grad.addColorStop(0, `rgba(255,236,190,${0.5 * sky.day})`);
    grad.addColorStop(1, 'rgba(255,236,190,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(sx - 200, sy - 200, 400, 400);
    ctx.fillStyle = `rgba(255,244,205,${0.9 * sky.day})`;
    ctx.beginPath(); ctx.arc(sx, sy, 27, 0, Math.PI * 2); ctx.fill();
  }
  return sky;
}

// Falling ash by day, drifting snow-motes by night: the realm always breathes.
export function makeAsh(count = 130) {
  return Array.from({ length: count }, (_, i) => ({
    x: (i * 389.7) % 1280, y: (i * 211.3) % 720,
    s: 1 + (i % 5) * 0.55, drift: 8 + (i % 7) * 4, phase: i * 1.37,
  }));
}

export function drawAsh(ctx, ash, dt, time, night) {
  ctx.fillStyle = night > 0.5 ? 'rgba(220,232,245,0.75)' : 'rgba(238,232,218,0.62)';
  for (const a of ash) {
    a.y += dt * (16 + a.s * 9);
    a.x += dt * a.drift + Math.sin(time * 1.4 + a.phase) * dt * 22;
    if (a.y > 726) { a.y = -6; a.x = Math.random() * 1280; }
    if (a.x > 1286) a.x = -6;
    ctx.beginPath(); ctx.arc(a.x, a.y, a.s, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawFogAndVignette(ctx, time, night) {
  for (let i = 0; i < 4; i++) {
    const y = 470 + i * 66 + Math.sin(time * 0.24 + i * 1.8) * 16;
    const grad = ctx.createLinearGradient(0, y - 46, 0, y + 46);
    grad.addColorStop(0, 'rgba(190,205,215,0)');
    grad.addColorStop(0.5, `rgba(190,205,215,${0.07 + night * 0.05})`);
    grad.addColorStop(1, 'rgba(190,205,215,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y - 46, 1280, 92);
  }
  const vig = ctx.createRadialGradient(640, 360, 330, 640, 360, 780);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(4,5,8,0.52)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 1280, 720);
}

export const advanceClock = (t, dt) => (t + dt / TUNING.dayLengthSeconds) % 1;
