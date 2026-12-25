// world-gen.js — the realm of the Borrowed Road: biomes, landmarks, roads,
// decor, villagers, foes and relics, all placed deterministically from a seed.
import { WORLD_W, WORLD_H } from './config.js';
import { mulberry32, noise2, dist, clamp } from './random.js';

export const LAKE = { x: 3350, y: 3750, rx: 760, ry: 520 };

export const LANDMARKS = [
  { id: 'village',   name: 'Emberfall Village',   x: 950,  y: 4350, kind: 'village',  icon: '⌂' },
  { id: 'crossroads',name: 'Crossroads Inn',      x: 2750, y: 2850, kind: 'inn',      icon: '✦' },
  { id: 'pine',      name: 'Pinewood of Nails',   x: 1500, y: 2950, kind: 'forest',   icon: '♣' },
  { id: 'shrine1',   name: 'Shrine of Pine',      x: 1850, y: 2400, kind: 'shrine',   icon: '♱' },
  { id: 'lake',      name: 'Lake of Mirrors',     x: 3350, y: 3750, kind: 'lake',     icon: '≈' },
  { id: 'dunes',     name: 'Dunes of Salt',       x: 4550, y: 4500, kind: 'dunes',    icon: '☀' },
  { id: 'shrine2',   name: 'Shrine of Salt',      x: 4450, y: 3980, kind: 'shrine',   icon: '♱' },
  { id: 'snow',      name: 'Snowfield of Vows',   x: 2700, y: 800,  kind: 'snow',     icon: '❄' },
  { id: 'shrine3',   name: 'Shrine of Snow',      x: 2450, y: 1150, kind: 'shrine',   icon: '♱' },
  { id: 'chapel',    name: 'Ruined Chapel',       x: 4650, y: 1150, kind: 'chapel',   icon: '⛪' },
  { id: 'bell',      name: 'Bell Tower',          x: 3950, y: 2000, kind: 'tower',    icon: '♜' },
  { id: 'heights',   name: 'Broken Heights',      x: 950,  y: 950,  kind: 'heights',  icon: '▲' },
  { id: 'marsh',     name: 'Teal Marsh',          x: 3000, y: 4750, kind: 'marsh',    icon: '≋' },
];
export const landmark = (id) => LANDMARKS.find((l) => l.id === id);

// Roads are waypoint chains the pilgrim road follows between landmarks.
export const ROADS = [
  [[950, 4350], [1500, 4000], [2050, 3500], [2750, 2850]],                    // village -> crossroads
  [[2750, 2850], [2400, 2700], [1850, 2400], [1500, 2950]],                   // crossroads -> pine shrine
  [[2750, 2850], [3050, 3300], [3350, 3250], [3950, 3450], [4450, 3980], [4550, 4500]], // crossroads -> lake -> salt
  [[2750, 2850], [3300, 2500], [3950, 2000], [4350, 1550], [4650, 1150]],     // crossroads -> bell -> chapel
  [[2750, 2850], [2600, 2050], [2450, 1150], [2700, 800]],                    // crossroads -> snow shrine
  [[950, 4350], [1100, 3500], [1500, 2950], [1200, 1900], [950, 950]],        // village -> pine -> heights
  [[950, 4350], [1900, 4650], [3000, 4750], [3950, 4600], [4550, 4500]],      // village -> marsh -> dunes
  [[2450, 1150], [3400, 1050], [4650, 1150]],                                 // snow shrine -> chapel (high road)
];

export function biomeAt(x, y) {
  const n = noise2(x, y, 620, 7);
  const lakeD = Math.hypot((x - LAKE.x) / LAKE.rx, (y - LAKE.y) / LAKE.ry);
  if (lakeD < 1.0) return 'water';
  if (lakeD < 1.14) return 'shore';
  if (y < 1250 + n * 700) return x < 1500 + noise2(x, y, 500, 13) * 600 ? 'rock' : 'snow';
  if (x > 3650 + noise2(x, y, 520, 17) * 600 && y > 3350 + noise2(x, y, 520, 19) * 600) return 'dune';
  if (y > 4150 + noise2(x, y, 480, 23) * 500 && x > 1950 && x < 4250) return 'marsh';
  if (x < 1950 + noise2(x, y, 460, 29) * 650 && y > 1950 + noise2(x, y, 460, 37) * 500 && y < 3550 + noise2(x, y, 460, 41) * 500) return 'pine';
  if (dist(x, y, 950, 4350) < 780 || noise2(x, y, 900, 21) > 0.72) return 'ash';
  return 'meadow';
}

export const isWater = (x, y) => biomeAt(x, y) === 'water';

// Distance from a point to the nearest road segment (for decor clearing + map).
export function roadDistance(x, y) {
  let best = 1e9;
  for (const road of ROADS) {
    for (let i = 0; i + 1 < road.length; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const dx = bx - ax, dy = by - ay;
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
      const d = dist(x, y, ax + dx * t, ay + dy * t);
      if (d < best) best = d;
    }
  }
  return best;
}

function scatter(rng, count, accept) {
  const out = [];
  let guard = count * 30;
  while (out.length < count && guard-- > 0) {
    const x = 120 + rng() * (WORLD_W - 240);
    const y = 120 + rng() * (WORLD_H - 240);
    const item = accept(x, y, rng);
    if (item) out.push(item);
  }
  return out;
}

export function generateWorld() {
  const rng = mulberry32(20261225);
  const clearOfRoad = (x, y, d) => roadDistance(x, y) > d;
  const clearOfLandmarks = (x, y, d) => LANDMARKS.every((l) => dist(x, y, l.x, l.y) > d);

  const trees = scatter(rng, 1500, (x, y, r) => {
    const b = biomeAt(x, y);
    if (b !== 'pine' && b !== 'meadow' && b !== 'ash' && b !== 'marsh') return null;
    if (b === 'meadow' && r() > 0.35) return null;
    if (!clearOfRoad(x, y, 70) || !clearOfLandmarks(x, y, 430)) return null;
    return { x, y, s: 0.75 + r() * 0.9, kind: b === 'marsh' ? 'dead' : 'pine', sway: r() * 6.28 };
  });
  const rocks = scatter(rng, 420, (x, y, r) => {
    const b = biomeAt(x, y);
    if (b === 'water' || !clearOfRoad(x, y, 55)) return null;
    return { x, y, s: 0.5 + r() * 1.3, rot: r() * 6.28, snow: b === 'snow' };
  });
  const grass = scatter(rng, 2600, (x, y, r) => {
    const b = biomeAt(x, y);
    if (b === 'water' || b === 'dune' || b === 'snow') return null;
    return { x, y, s: 0.6 + r(), hue: r() };
  });
  const flowers = scatter(rng, 500, (x, y, r) => {
    if (biomeAt(x, y) !== 'meadow') return null;
    return { x, y, c: ['#d64555', '#e8e0d0', '#d9a441', '#7fe0cd'][Math.floor(r() * 4)] };
  });
  const ruins = scatter(rng, 90, (x, y, r) => {
    const b = biomeAt(x, y);
    if (b === 'water' || !clearOfRoad(x, y, 90) || !clearOfLandmarks(x, y, 260)) return null;
    return { x, y, s: 0.7 + r() * 0.8, rot: r() * 6.28 };
  });
  const cacti = scatter(rng, 130, (x, y, r) =>
    biomeAt(x, y) === 'dune' && clearOfRoad(x, y, 60) ? { x, y, s: 0.7 + r() * 0.7 } : null);

  // Village + inn houses (hand-placed rings so streets read on screen).
  const houses = [];
  const houseRing = (cx, cy, count, radius, seed) => {
    const r = mulberry32(seed);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + r() * 0.5;
      houses.push({ x: cx + Math.cos(a) * radius * (0.75 + r() * 0.5),
                    y: cy + Math.sin(a) * radius * (0.62 + r() * 0.4),
                    w: 86 + r() * 40, h: 64 + r() * 26, rot: (r() - 0.5) * 0.24,
                    roof: ['#7a3b34', '#5d4a3a', '#4c4f57'][Math.floor(r() * 3)], lit: r() > 0.35 });
    }
  };
  houseRing(950, 4350, 11, 300, 11);
  houseRing(2750, 2850, 6, 240, 23);
  houses.push({ x: 4550, y: 4520, w: 110, h: 80, rot: 0.1, roof: '#8a6a44', lit: true }); // salt camp tent-house

  const npcs = [
    { id: 'elder', name: 'Elder Maren', x: 1010, y: 4280, color: '#8a7a5c', home: [1010, 4280] },
    { id: 'smith', name: 'Smith Corv', x: 860, y: 4450, color: '#5c5e66', home: [860, 4450] },
    { id: 'child', name: 'Little Wren', x: 1080, y: 4420, color: '#4a9d8e', home: [1080, 4420] },
    { id: 'innkeep', name: 'Innkeeper Sella', x: 2820, y: 2780, color: '#7a3b34', home: [2820, 2780] },
    { id: 'hermit', name: 'Hermit of Heights', x: 980, y: 1010, color: '#3c4048', home: [980, 1010] },
    { id: 'fisher', name: 'Fisher Ansel', x: 2680, y: 3980, color: '#44607a', home: [2680, 3980] },
    { id: 'saltwife', name: 'Salt-Wife Odile', x: 4490, y: 4430, color: '#c2a878', home: [4490, 4430] },
  ].map((n) => ({ ...n, tx: n.x, ty: n.y, wait: rng() * 4, facing: 1, walkPhase: rng() * 6 }));

  const foes = [];
  const foeKinds = [
    { kind: 'husk', name: 'Ash Husk', hp: 34, speed: 96, dmg: 9, color: '#6d6a63' },
    { kind: 'wolf', name: 'Pine Wolf', hp: 26, speed: 168, dmg: 8, color: '#4c4f57' },
    { kind: 'scorpion', name: 'Salt Scorpion', hp: 30, speed: 120, dmg: 12, color: '#a5814e' },
    { kind: 'wraith', name: 'Snow Wraith', hp: 44, speed: 132, dmg: 14, color: '#cfdbe2' },
    { kind: 'cultist', name: 'Bell Cultist', hp: 52, speed: 118, dmg: 15, color: '#5e2430' },
  ];
  const foeSpots = [
    [1700, 3200, 1], [1350, 2600, 1], [2050, 2250, 0], [2400, 3400, 0], [3100, 2400, 0],
    [4200, 4200, 2], [4750, 3850, 2], [4100, 4750, 2], [2300, 900, 3], [3050, 700, 3],
    [4200, 1500, 4], [3950, 2250, 4], [1200, 1500, 0], [3400, 4600, 0], [5000, 2600, 4],
    [5000, 4800, 2], [700, 3200, 1], [3600, 1300, 3],
  ];
  for (const [x, y, k] of foeSpots) {
    const base = foeKinds[k];
    foes.push({ ...base, x, y, homeX: x, homeY: y, maxHp: base.hp, state: 'idle',
                vx: 0, vy: 0, facing: 1, walkPhase: rng() * 6, hurtT: 0, attackT: 0, dead: false });
  }
  const boss = { kind: 'warden', name: 'Warden of the Bell', x: 4650, y: 1320, homeX: 4650, homeY: 1320,
                 hp: 420, maxHp: 420, speed: 128, dmg: 22, color: '#2e3138', state: 'sleep',
                 vx: 0, vy: 0, facing: -1, walkPhase: 0, hurtT: 0, attackT: 0, dead: false, phase: 1 };

  const relics = scatter(rng, 26, (x, y, r) => {
    if (biomeAt(x, y) === 'water' || !clearOfLandmarks(x, y, 120)) return null;
    return { x, y, taken: false, bob: r() * 6.28 };
  });
  const herbs = scatter(rng, 34, (x, y, r) => {
    const b = biomeAt(x, y);
    if (b !== 'meadow' && b !== 'pine' && b !== 'marsh') return null;
    return { x, y, taken: false, bob: r() * 6.28 };
  });

  // Campfires at the realm's resting places: rest, cook, set your respawn.
  const campfires = [
    [1080, 4200], [2620, 3020], [1900, 2620], [2780, 4050], [4380, 4320],
    [2320, 1350], [4080, 2180], [3120, 4620], [1250, 1120],
  ].map(([x, y], i) => ({ x, y, phase: i * 1.37 }));

  // Pilgrim banners flank the roads into every landmark.
  const banners = [];
  for (const lm of LANDMARKS) {
    for (const side of [-1, 1]) {
      banners.push({ x: lm.x + side * 150, y: lm.y + 120, phase: rng() * 6.28,
                     color: side < 0 ? '#a52a3a' : '#4a9d8e' });
    }
  }
  for (const road of ROADS) {
    for (let i = 1; i < road.length; i++) {
      banners.push({ x: road[i][0] + 90, y: road[i][1] + 70, phase: rng() * 6.28, color: '#a52a3a' });
    }
  }

  // Twelve lore pages hidden off the beaten road.
  const lorePages = [
    [760, 3720], [1680, 2050], [2380, 2980], [3520, 2980], [4780, 3420], [5020, 4520],
    [1980, 760], [3220, 620], [4920, 820], [620, 1320], [2620, 5020], [4180, 2620],
  ].map(([x, y], i) => ({ x, y, index: i, taken: false, phase: i * 0.9 }));

  return { trees, rocks, grass, flowers, ruins, cacti, houses, npcs, foes, boss,
           relics, herbs, campfires, banners, lorePages };
}
