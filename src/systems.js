// systems.js — the road's deeper systems: turning weather (clear, rain,
// ash-storm), campfire rest and cooking, lake fishing, shrine blessings
// with fast-travel between lit shrines, and the twelve lore pages.
import { PAL, VIEW_W, VIEW_H } from './config.js';
import { roundRect } from './terrain.js';
import { clamp, hash2 } from './random.js';

// ---------- weather: the sky has moods, and they cost or grant stamina ----
export const WEATHERS = {
  clear: { label: 'clear ash-fall', staminaDrain: 0, speedMul: 1 },
  rain: { label: 'cold rain', staminaDrain: 5, speedMul: 0.94 },
  storm: { label: 'ASH-STORM', staminaDrain: 11, speedMul: 0.88 },
};

export function makeWeather() {
  return { kind: 'clear', timer: 55, blend: 0 };
}

// Weather turns every minute or so; storms are rare and announced.
export function updateWeather(weather, dt, onChange) {
  weather.timer -= dt;
  weather.blend = clamp(weather.blend + (weather.kind === 'clear' ? -dt : dt) * 0.5, 0, 1);
  if (weather.timer > 0) return;
  const roll = Math.random();
  const next = weather.kind === 'clear'
    ? (roll < 0.42 ? 'rain' : roll < 0.58 ? 'storm' : 'clear')
    : 'clear';
  weather.timer = next === 'clear' ? 60 + Math.random() * 70 : 38 + Math.random() * 34;
  if (next !== weather.kind) {
    weather.kind = next;
    if (onChange) onChange(next);
  }
}

export function drawWeather(ctx, weather, time, dt) {
  if (weather.blend <= 0.02) return;
  const storm = weather.kind === 'storm' || weather.blend > 0.6;
  ctx.fillStyle = storm ? `rgba(58,50,44,${0.34 * weather.blend})` : `rgba(30,40,56,${0.22 * weather.blend})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const drops = storm ? 240 : 170;
  ctx.strokeStyle = storm ? `rgba(216,204,186,${0.5 * weather.blend})` : `rgba(180,205,228,${0.55 * weather.blend})`;
  ctx.lineWidth = storm ? 2.2 : 1.7;
  ctx.lineCap = 'round';
  const slant = storm ? -340 : -120;
  ctx.beginPath();
  for (let i = 0; i < drops; i++) {
    const speed = 620 + hash2(i, 5, 3) * 380;
    const x = ((hash2(i, 7, 3) * (VIEW_W + 420) + time * slant) % (VIEW_W + 420) + VIEW_W + 420) % (VIEW_W + 420) - 210;
    const y = ((hash2(i, 9, 3) * VIEW_H + time * speed) % (VIEW_H + 60)) - 30;
    const len = storm ? 30 : 19;
    ctx.moveTo(x, y);
    ctx.lineTo(x + slant * 0.045, y + len);
  }
  ctx.stroke();
  // Ground splashes where rain lands.
  if (!storm) {
    ctx.strokeStyle = `rgba(190,215,235,${0.4 * weather.blend})`;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 36; i++) {
      const phase = (time * 1.7 + hash2(i, 13, 3)) % 1;
      const x = hash2(i, 15, 3) * VIEW_W;
      const y = 240 + hash2(i, 19, 3) * (VIEW_H - 260);
      ctx.beginPath();
      ctx.ellipse(x, y, 3 + phase * 11, 1.4 + phase * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

// ---------- campfires: rest, cook, and wake where you slept ---------------
export function drawCampfire(ctx, sx, sy, fire, time, zoom) {
  const s = zoom;
  ctx.save(); ctx.translate(sx, sy); ctx.scale(s, s);
  const glowR = 130 + Math.sin(time * 6 + fire.phase) * 12;
  const grad = ctx.createRadialGradient(0, -18, 4, 0, -18, glowR);
  grad.addColorStop(0, 'rgba(255,170,80,0.42)');
  grad.addColorStop(0.55, 'rgba(255,120,50,0.16)');
  grad.addColorStop(1, 'rgba(255,110,40,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(0, -18, glowR, 0, Math.PI * 2); ctx.fill();
  // Stone ring and crossed logs.
  ctx.fillStyle = '#6a6d75';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * 34, Math.sin(a) * 13, 10, 7, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-24, 2); ctx.lineTo(22, -8);
  ctx.moveTo(24, 2); ctx.lineTo(-20, -10);
  ctx.stroke();
  // Layered flames, never twice the same shape.
  for (const [w, h, color, speed] of [
    [21, 52, 'rgba(230,92,40,0.9)', 9], [14, 40, PAL.ember, 12], [8, 27, '#ffe9b0', 15],
  ]) {
    const flick = 1 + Math.sin(time * speed + fire.phase) * 0.16;
    const lean = Math.sin(time * 3.1 + fire.phase) * 5;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-w, -4);
    ctx.quadraticCurveTo(-w * 0.4, -h * 0.62, lean, -h * flick);
    ctx.quadraticCurveTo(w * 0.5, -h * 0.6, w, -4);
    ctx.quadraticCurveTo(0, 4, -w, -4);
    ctx.closePath(); ctx.fill();
  }
  // Rising sparks.
  ctx.fillStyle = 'rgba(255,196,110,0.9)';
  for (let i = 0; i < 9; i++) {
    const age = (time * 0.5 + hash2(i, 3, 11) + fire.phase) % 1;
    const px = Math.sin(age * 12 + i * 2.4) * 14 * age;
    const py = -34 - age * 96;
    ctx.globalAlpha = 1 - age;
    ctx.beginPath(); ctx.arc(px, py, 2.4 - age * 1.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Tripod + cooking pot when a meal is on.
  ctx.strokeStyle = '#3a2f22'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-26, 4); ctx.lineTo(0, -74);
  ctx.moveTo(26, 4); ctx.lineTo(0, -74);
  ctx.moveTo(0, 8); ctx.lineTo(0, -74);
  ctx.stroke();
  ctx.fillStyle = '#2e3138';
  roundRect(ctx, -15, -52, 30, 22, 7); ctx.fill();
  ctx.fillStyle = 'rgba(232,224,208,0.75)';
  for (let i = 0; i < 3; i++) {
    const age = (time * 0.7 + i / 3) % 1;
    ctx.globalAlpha = 0.5 * (1 - age);
    ctx.beginPath();
    ctx.arc(Math.sin(age * 8 + i) * 7, -56 - age * 34, 3 + age * 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// ---------- fishing: cast, wait for the ring, strike on the splash --------
export const FISH_KINDS = [
  { name: 'Mirror Carp', heal: 18, weight: 5 },
  { name: 'Teal Trout', heal: 26, weight: 3 },
  { name: 'Ashen Pike', heal: 34, weight: 2 },
  { name: 'Golden Bellfish', heal: 60, weight: 1 },
];

export function rollFish() {
  const total = FISH_KINDS.reduce((n, f) => n + f.weight, 0);
  let roll = Math.random() * total;
  for (const fish of FISH_KINDS) {
    roll -= fish.weight;
    if (roll <= 0) return fish;
  }
  return FISH_KINDS[0];
}

// The fishing state machine: idle -> cast (bobber out) -> bite (strike now!).
export function updateFishing(fishing, dt) {
  if (!fishing) return null;
  fishing.t += dt;
  if (fishing.phase === 'cast' && fishing.t >= fishing.biteAt) {
    fishing.phase = 'bite';
    fishing.t = 0;
    return 'bite';
  }
  if (fishing.phase === 'bite' && fishing.t > 0.85) return 'escaped';
  return null;
}

export function drawFishingLine(ctx, px, py, fishing, time, zoom) {
  if (!fishing) return;
  const bx = px + fishing.dx * zoom;
  const by = py + fishing.dy * zoom;
  ctx.strokeStyle = 'rgba(232,224,208,0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(px + 18 * zoom, py - 96 * zoom);
  ctx.quadraticCurveTo((px + bx) / 2, Math.min(py, by) - 90 * zoom, bx, by);
  ctx.stroke();
  const bob = fishing.phase === 'bite'
    ? Math.abs(Math.sin(time * 16)) * 9
    : Math.sin(time * 2.4) * 2.4;
  ctx.strokeStyle = 'rgba(190,230,235,0.65)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const r = ((time * 26 + i * 15) % 44) + 6;
    ctx.globalAlpha = 1 - r / 52;
    ctx.beginPath();
    ctx.ellipse(bx, by, r * zoom, r * 0.36 * zoom, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = PAL.bloodBright;
  ctx.beginPath(); ctx.arc(bx, by - bob * zoom, 6 * zoom, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PAL.bone;
  ctx.beginPath(); ctx.arc(bx, by - bob * zoom - 4 * zoom, 3.4 * zoom, 0, Math.PI * 2); ctx.fill();
  if (fishing.phase === 'bite') {
    ctx.fillStyle = PAL.gold;
    ctx.font = `700 ${Math.round(34 * zoom)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('!', bx, by - 34 * zoom);
  }
}

// ---------- shrine blessings + fast travel ---------------------------------
export const SHRINE_BLESSINGS = {
  shrine1: { name: 'Blessing of Pine', gift: '+30 max stamina', apply: (p) => { p.maxStamina = 130; } },
  shrine2: { name: 'Blessing of Salt', gift: '+12% road speed', apply: (p) => { p.speedMul = 1.12; } },
  shrine3: { name: 'Blessing of Snow', gift: '+25 max breath', apply: (p) => { p.maxHp = 125; } },
};

// The next lit shrine in the pilgrim ring, for T-key fast travel.
export function nextLitShrine(litShrines, fromId) {
  const ring = ['shrine1', 'shrine2', 'shrine3'];
  const start = ring.indexOf(fromId);
  for (let i = 1; i <= ring.length; i++) {
    const id = ring[(start + i) % ring.length];
    if (litShrines.has(id) && id !== fromId) return id;
  }
  return null;
}

// ---------- lore pages: the realm remembers in twelve fragments -----------
export const LORE_PAGES = [
  'Page I — “We borrowed breath from the bell, and the bell kept the receipt.”',
  'Page II — “The road was seven before it was one. Walk them all.”',
  'Page III — “Ash falls upward on the day the Warden dreams.”',
  'Page IV — “A horse knows the way home better than any map.”',
  'Page V — “Salt keeps what sorrow would spoil.”',
  'Page VI — “The lake shows the chapel twice: once in sky, once drowned.”',
  'Page VII — “Snow keeps every vow, including the broken ones.”',
  'Page VIII — “Ring once for the village. Once for Little Wren.”',
  'Page IX — “Teal is the colour of a debt forgiven.”',
  'Page X — “The hermit climbed for silence and found a view.”',
  'Page XI — “Cook fish by firelight; eat like the road is kind.”',
  'Page XII — “When the bell is silent, breathe. It is yours again.”',
];

export function drawLorePage(ctx, sx, sy, page, time, zoom) {
  const bob = Math.sin(time * 2.2 + page.phase) * 5 * zoom;
  const grad = ctx.createRadialGradient(sx, sy - 24 * zoom + bob, 2, sx, sy - 24 * zoom + bob, 40 * zoom);
  grad.addColorStop(0, 'rgba(255,220,150,0.7)');
  grad.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(sx, sy - 24 * zoom + bob, 40 * zoom, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(sx, sy - 24 * zoom + bob);
  ctx.rotate(Math.sin(time * 1.6 + page.phase) * 0.16);
  ctx.scale(zoom, zoom);
  ctx.fillStyle = '#efe3c2';
  roundRect(ctx, -13, -17, 26, 34, 3); ctx.fill();
  ctx.strokeStyle = '#a5814e'; ctx.lineWidth = 2;
  roundRect(ctx, -13, -17, 26, 34, 3); ctx.stroke();
  ctx.strokeStyle = 'rgba(90,70,44,0.8)'; ctx.lineWidth = 1.8;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-8, -9 + i * 7);
    ctx.lineTo(8 - (i % 2) * 4, -9 + i * 7);
    ctx.stroke();
  }
  ctx.fillStyle = PAL.blood;
  ctx.beginPath(); ctx.arc(7, 12, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
