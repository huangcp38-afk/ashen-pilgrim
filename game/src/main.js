// main.js — ASHEN PILGRIM game loop: input, movement, horse riding, combat,
// quest progression, interactions, saving, rendering and screenshot scenes.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, PAL, BIOMES, TUNING } from './config.js';
import { generateWorld, LANDMARKS, landmark, biomeAt, isWater } from './world-gen.js';
import { drawGround, drawGroundDecor, roundRect } from './terrain.js';
import { drawTree, drawRock, drawHouse, drawChapel, drawBellTower, drawShrine, drawLabel } from './landmarks.js';
import { drawPilgrim, drawHorse, drawVillager, drawFoe } from './actors.js';
import { QUEST_STEPS, currentObjective, dialogueFor } from './quests.js';
import { drawMinimap, drawFullMap } from './minimap.js';
import { drawHud, drawPrompt, drawDialogue, drawTitle, drawHelp, drawEnding } from './hud.js';
import { initAudio, toggleMute, sfx, bellToll } from './audio.js';
import { skyAt, clockLabel, drawSkyTint, makeAsh, drawAsh, drawFogAndVignette, advanceClock } from './day-night.js';
import { drawCloudShadows, drawBirdFlocks, drawChimneySmoke, drawBanner, drawFireflies, drawSunShafts } from './ambience.js';
import { WEATHERS, makeWeather, updateWeather, drawWeather, drawCampfire,
         rollFish, updateFishing, drawFishingLine, SHRINE_BLESSINGS,
         nextLitShrine, LORE_PAGES, drawLorePage } from './systems.js';
import { clamp, dist } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const SAVE_KEY = 'ashen-pilgrim-save-v1';
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

function fitCanvas() {
  const scale = Math.min(innerWidth / VIEW_W, innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
addEventListener('resize', fitCanvas);
fitCanvas();

const world = generateWorld();
const state = {
  mode: 'title', // title | play | map | help | pause | ending
  time: 0, clock: 0.34, playSeconds: 0,
  player: { x: 950, y: 4520, vx: 0, vy: 0, hp: 100, maxHp: 100, stamina: 100,
            maxStamina: 100, speedMul: 1,
            facing: 1, moving: false, walkPhase: 0, attackT: 0, attackCd: 0,
            hurtT: 0, mounted: false, stepT: 0 },
  horse: { x: 1060, y: 4560, vx: 0, vy: 0, facing: -1, moving: false, walkPhase: 0, called: false },
  cam: { x: 950, y: 4450 }, zoom: 1, zoomTarget: 1,
  questStep: 0, questDone: false, bellRung: false,
  shrinesLit: new Set(), discovered: new Set(['village']),
  relics: 0, herbs: 0, kills: 0, fish: 0, meals: 0, pages: 0,
  weather: makeWeather(), fishing: null, respawnAt: { x: 950, y: 4520 },
  dialogue: null, toast: null, toastT: 0,
  ash: makeAsh(), shake: 0, bossWoken: false,
};
const keys = new Set();
const mouse = { x: VIEW_W / 2, y: VIEW_H / 2, down: false };

function save() {
  if (SHOT) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      questStep: state.questStep, questDone: state.questDone, bellRung: state.bellRung,
      shrinesLit: [...state.shrinesLit], discovered: [...state.discovered],
      relics: state.relics, herbs: state.herbs, kills: state.kills,
      fish: state.fish, meals: state.meals, pages: state.pages,
      pagesTaken: world.lorePages.map((pg) => pg.taken), respawnAt: state.respawnAt,
      relicsTaken: world.relics.map((r) => r.taken), herbsTaken: world.herbs.map((h) => h.taken),
      x: state.player.x, y: state.player.y, hp: state.player.hp,
      bossDead: world.boss.dead, playSeconds: state.playSeconds, clock: state.clock,
    }));
  } catch { /* private mode: play on without saving */ }
}
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const s = JSON.parse(raw);
    state.questStep = s.questStep; state.questDone = s.questDone; state.bellRung = s.bellRung;
    state.shrinesLit = new Set(s.shrinesLit); state.discovered = new Set(s.discovered);
    state.relics = s.relics; state.herbs = s.herbs; state.kills = s.kills;
    state.fish = s.fish || 0; state.meals = s.meals || 0; state.pages = s.pages || 0;
    (s.pagesTaken || []).forEach((t, i) => { if (world.lorePages[i]) world.lorePages[i].taken = t; });
    if (s.respawnAt) state.respawnAt = s.respawnAt;
    for (const id of state.shrinesLit) SHRINE_BLESSINGS[id]?.apply(state.player);
    s.relicsTaken.forEach((t, i) => { if (world.relics[i]) world.relics[i].taken = t; });
    s.herbsTaken.forEach((t, i) => { if (world.herbs[i]) world.herbs[i].taken = t; });
    state.player.x = s.x; state.player.y = s.y; state.player.hp = s.hp;
    state.horse.x = s.x + 90; state.horse.y = s.y + 40;
    state.cam.x = s.x; state.cam.y = s.y;
    if (s.bossDead) { world.boss.dead = true; world.boss.hp = 0; }
    state.playSeconds = s.playSeconds || 0; state.clock = s.clock ?? 0.34;
    return true;
  } catch { return false; }
}
const hasSave = SHOT ? false : loadSave();
state.campfiresRef = world.campfires; // for map markers

function toast(text, seconds = 4.2) { state.toast = text; state.toastT = seconds; }

function advanceQuest() {
  state.questStep++;
  sfx.quest();
  const obj = currentObjective(state);
  toast(obj ? `✦ New task: ${obj.title}` : '✦ The pilgrimage is complete', 5);
  save();
}

// ---------- input ----------
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['tab', ' ', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
  initAudio();
  if (state.mode === 'title') {
    if (k === 'enter') { state.mode = 'play'; toast('WASD to walk · E to talk · M for the realm map'); }
    if (k === 'r' && hasSave) { localStorage.removeItem(SAVE_KEY); location.reload(); }
    return;
  }
  if (state.mode === 'ending') {
    if (k === 'enter') state.mode = 'play';
    return;
  }
  if (k === 'm' || k === 'tab') { state.mode = state.mode === 'map' ? 'play' : 'map'; return; }
  if (k === 'h') { state.mode = state.mode === 'help' ? 'play' : 'help'; return; }
  if (k === 'p' || (k === 'escape' && state.mode === 'play')) { state.mode = 'pause'; return; }
  if (k === 'escape') { state.mode = 'play'; return; }
  if (k === 'n') { toast(toggleMute() ? 'Sound muted' : 'Sound on', 2); return; }
  if (state.mode !== 'play') return;
  keys.add(k);
  if (k === 'e') interact();
  if (k === 'f') whistleHorse();
  if (k === 'j') attack();
  if (k === 't') shrineFastTravel();
  if (k === 'q') eatMeal();
});
addEventListener('wheel', (e) => {
  if (state.mode !== 'play') return;
  state.zoomTarget = clamp(state.zoomTarget * (e.deltaY > 0 ? 0.9 : 1.11), 0.62, 1.3);
}, { passive: true });
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * (VIEW_W / r.width);
  mouse.y = (e.clientY - r.top) * (VIEW_H / r.height);
});
canvas.addEventListener('mousedown', () => {
  initAudio();
  if (state.mode === 'title') { state.mode = 'play'; return; }
  if (state.mode !== 'play') return;
  if (state.dialogue) { nextDialogue(); return; }
  mouse.down = true;
  attack();
});
addEventListener('mouseup', () => { mouse.down = false; });

// ---------- actions ----------
function whistleHorse() {
  if (state.player.mounted) return;
  state.horse.called = true;
  sfx.whistle();
  toast('You whistle. Hooves answer.', 2.4);
}

function attack() {
  const p = state.player;
  if (p.attackCd > 0 || state.dialogue) return;
  p.attackCd = TUNING.attackCooldown;
  p.attackT = 0.32;
  sfx.swing();
  const aimX = state.cam.x + (mouse.x - VIEW_W / 2) / state.zoom;
  const aimY = state.cam.y + (mouse.y - VIEW_H / 2) / state.zoom;
  const aimAng = Math.atan2(aimY - p.y, aimX - p.x);
  p.facing = Math.cos(aimAng) >= 0 ? 1 : -1;
  const reach = p.mounted ? TUNING.attackRange + 34 : TUNING.attackRange;
  let hitAny = false;
  for (const foe of [...world.foes, world.boss]) {
    if (foe.dead) continue;
    const d = dist(p.x, p.y, foe.x, foe.y);
    const ang = Math.atan2(foe.y - p.y, foe.x - p.x);
    let diff = Math.abs(ang - aimAng);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (d < reach + (foe.kind === 'warden' ? 46 : 22) && (diff < 1.25 || d < 52)) {
      hurtFoe(foe, p.mounted ? 26 : 19);
      hitAny = true;
    }
  }
  if (hitAny) state.shake = Math.max(state.shake, 3);
}

function hurtFoe(foe, dmg) {
  foe.hp -= dmg;
  foe.hurtT = 0.28;
  foe.state = 'chase';
  sfx.hit();
  if (foe.kind === 'warden' && !state.bossWoken) wakeBoss();
  if (foe.hp <= 0 && !foe.dead) {
    foe.dead = true;
    state.kills++;
    if (foe.kind === 'warden') {
      bellToll(true);
      toast('☀ The Warden falls. The bell is silent.', 6);
      if (state.questStep === 5) advanceQuest();
    } else {
      toast(`${foe.name} felled.`, 2.6);
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 4);
    }
    save();
  }
}

function wakeBoss() {
  if (state.bossWoken || world.boss.dead) return;
  state.bossWoken = true;
  world.boss.state = 'chase';
  sfx.bossRoar();
  bellToll(true);
  state.shake = 9;
  toast('♜ THE WARDEN OF THE BELL AWAKENS', 5);
}

function nearestInteractable() {
  const p = state.player;
  const options = [];
  for (const npc of world.npcs) {
    const d = dist(p.x, p.y, npc.x, npc.y);
    if (d < 104) options.push({ d, label: `E — Talk to ${npc.name}`, run: () => talkTo(npc) });
  }
  for (const id of ['shrine1', 'shrine2', 'shrine3']) {
    const lm = landmark(id);
    const d = dist(p.x, p.y, lm.x, lm.y);
    if (d < 128 && !state.shrinesLit.has(id)) {
      options.push({ d, label: `E — Light the ${lm.name}`, run: () => lightShrine(id) });
    }
  }
  const bell = landmark('bell');
  if (dist(p.x, p.y, bell.x, bell.y) < 170 && !state.bellRung) {
    options.push({ d: dist(p.x, p.y, bell.x, bell.y),
      label: state.shrinesLit.size >= 3 ? 'E — Ring the great bell' : `The bell is sealed (${state.shrinesLit.size}/3 shrines lit)`,
      run: () => ringBell() });
  }
  for (const fire of world.campfires) {
    const d = dist(p.x, p.y, fire.x, fire.y);
    if (d < 120 && !p.mounted) {
      options.push({ d, label: state.fish > 0
        ? `E — Rest & cook at the campfire (${state.fish} fish)`
        : 'E — Rest at the campfire (sets respawn)',
        run: () => restAtCampfire(fire) });
    }
  }
  if (!p.mounted && !state.fishing && biomeAt(p.x, p.y) === 'shore') {
    options.push({ d: 40, label: 'E — Cast a line into the Lake of Mirrors', run: castLine });
  }
  if (state.fishing) {
    options.push({ d: 0, label: state.fishing.phase === 'bite' ? 'E — STRIKE! Something bites!' : 'E — Reel in (wait for the splash…)',
      run: reelLine });
  }
  for (const id of ['shrine1', 'shrine2', 'shrine3']) {
    if (!state.shrinesLit.has(id)) continue;
    const lm = landmark(id);
    if (dist(p.x, p.y, lm.x, lm.y) < 150 && nextLitShrine(state.shrinesLit, id)) {
      options.push({ d: dist(p.x, p.y, lm.x, lm.y) + 40,
        label: `T — Shrine-road to ${landmark(nextLitShrine(state.shrinesLit, id)).name}`,
        run: shrineFastTravel });
    }
  }
  const hd = dist(p.x, p.y, state.horse.x, state.horse.y);
  if (!p.mounted && hd < 118) options.push({ d: hd, label: 'E — Mount your horse', run: mountHorse });
  else if (p.mounted) options.push({ d: 0, label: 'E — Dismount', run: dismountHorse });
  options.sort((a, b) => a.d - b.d);
  return options[0] || null;
}

function interact() {
  if (state.dialogue) { nextDialogue(); return; }
  const it = nearestInteractable();
  if (it) it.run();
}

function talkTo(npc) {
  state.dialogue = { lines: dialogueFor(npc.id, state), index: 0, npcId: npc.id };
  sfx.talk();
}
function nextDialogue() {
  const d = state.dialogue;
  if (!d) return;
  d.index++;
  sfx.talk();
  if (d.index >= d.lines.length) {
    const npcId = d.npcId;
    state.dialogue = null;
    if (npcId === 'elder' && state.questStep === 0) advanceQuest();
    else if (npcId === 'elder' && state.questStep === 6 && !state.questDone) {
      state.questDone = true;
      state.mode = 'ending';
      bellToll(true);
      save();
    }
  }
}

function lightShrine(id) {
  state.shrinesLit.add(id);
  sfx.shrine();
  const blessing = SHRINE_BLESSINGS[id];
  blessing.apply(state.player);
  state.player.hp = state.player.maxHp;
  toast(`♱ ${landmark(id).name} lit — ${blessing.name}: ${blessing.gift}. (${state.shrinesLit.size}/3)`, 5.6);
  const stepTarget = QUEST_STEPS[state.questStep]?.target;
  if (stepTarget === id) advanceQuest(); else save();
}

function ringBell() {
  if (state.shrinesLit.size < 3) { toast('Three shrine flames must burn before the bell will speak.', 4); return; }
  state.bellRung = true;
  bellToll(true);
  state.shake = 10;
  toast('♜ THE GREAT BELL TOLLS — the chapel door unseals!', 6);
  if (state.questStep === 4) advanceQuest(); else save();
}

function mountHorse() {
  state.player.mounted = true;
  state.horse.called = false;
  toast('Mounted. Shift to gallop — the realm is yours to cross.', 3.4);
}
function dismountHorse() {
  state.player.mounted = false;
  state.player.x = state.horse.x + 44 * state.horse.facing;
  state.player.y = state.horse.y + 18;
}

// Campfire rest: full mend, cook every fish into a meal, sleep till dawn
// if night is deep, and wake here next time the ash takes you.
function restAtCampfire(fire) {
  const p = state.player;
  const cooked = state.fish;
  state.meals += cooked;
  state.fish = 0;
  p.hp = p.maxHp;
  p.stamina = p.maxStamina;
  state.respawnAt = { x: fire.x + 60, y: fire.y + 40 };
  const night = skyAt(state.clock).night;
  if (night > 0.55) state.clock = 0.27; // sleep through to dawn
  sfx.shrine();
  toast(cooked > 0
    ? `🔥 Rested. Cooked ${cooked} fish into meals (Q eats, +45 breath). Respawn set here.`
    : '🔥 Rested by the fire. Breath mended, respawn set here. Catch fish at the lake to cook.', 5.4);
  save();
}

function eatMeal() {
  const p = state.player;
  if (state.meals <= 0) { toast('No meals in your satchel — fish the lake, cook at a campfire.', 3.2); return; }
  if (p.hp >= p.maxHp) { toast('Your breath is already full.', 2.4); return; }
  state.meals--;
  p.hp = Math.min(p.maxHp, p.hp + 45);
  p.stamina = p.maxStamina;
  sfx.pickup();
  toast(`🍲 A warm meal. Breath +45 (${state.meals} meals left)`, 3);
  save();
}

// Fishing: cast toward the lake centre, wait for the splash, strike fast.
function castLine() {
  const p = state.player;
  const lake = landmark('lake');
  const d = dist(p.x, p.y, lake.x, lake.y) || 1;
  state.fishing = {
    phase: 'cast', t: 0, biteAt: 1.6 + Math.random() * 3.4,
    dx: ((lake.x - p.x) / d) * 190, dy: ((lake.y - p.y) / d) * 150,
  };
  p.facing = lake.x >= p.x ? 1 : -1;
  sfx.swing();
  toast('🎣 Line cast. Wait for the splash, then press E!', 3.4);
}
function reelLine() {
  if (!state.fishing) return;
  if (state.fishing.phase === 'bite') {
    const fish = rollFish();
    state.fish++;
    state.fishing = null;
    sfx.pickup();
    toast(`🐟 Caught a ${fish.name}! Cook it at a campfire (fish: ${state.fish})`, 4);
    save();
  } else {
    state.fishing = null;
    toast('You reel in an empty line. Patience, pilgrim.', 2.6);
  }
}

// Shrine-road: lit shrines are joined by teal light; T walks it instantly.
function shrineFastTravel() {
  const p = state.player;
  const here = ['shrine1', 'shrine2', 'shrine3'].find((id) => {
    const lm = landmark(id);
    return state.shrinesLit.has(id) && dist(p.x, p.y, lm.x, lm.y) < 170;
  });
  if (!here) { toast('Stand at a lit shrine to walk the shrine-road (T).', 3.2); return; }
  const destId = nextLitShrine(state.shrinesLit, here);
  if (!destId) { toast('Light another shrine first — the road needs two flames.', 3.4); return; }
  const dest = landmark(destId);
  p.x = dest.x + 70; p.y = dest.y + 90;
  state.horse.x = dest.x + 150; state.horse.y = dest.y + 130;
  p.mounted = false;
  state.cam.x = p.x; state.cam.y = p.y;
  sfx.shrine();
  toast(`♱ The shrine-road carries you to ${dest.name}.`, 4.2);
  save();
}

// ---------- update ----------
function moveActor(a, dx, dy, dt) {
  const nx = clamp(a.x + dx * dt, 90, WORLD_W - 90);
  const ny = clamp(a.y + dy * dt, 90, WORLD_H - 90);
  if (!isWater(nx, a.y)) a.x = nx;
  if (!isWater(a.x, ny)) a.y = ny;
}

function update(dt) {
  state.time += dt;
  if (state.toastT > 0) state.toastT -= dt;
  if (state.mode !== 'play') return;
  state.playSeconds += dt;
  state.clock = advanceClock(state.clock, dt);
  state.zoom += (state.zoomTarget - state.zoom) * Math.min(1, dt * 5);
  updateWeather(state.weather, dt, (kind) => {
    if (kind === 'storm') toast('🌩 AN ASH-STORM rolls over the realm — stamina drains, roads slow!', 5);
    else if (kind === 'rain') toast('🌧 Cold rain sweeps the Borrowed Road.', 3.6);
    else toast('☀ The sky clears. Ash falls soft again.', 3.2);
  });
  const fishEvent = updateFishing(state.fishing, dt);
  if (fishEvent === 'bite') { sfx.pickup(); toast('🐟 Something bites — press E NOW!', 1.6); }
  if (fishEvent === 'escaped') { state.fishing = null; toast('It slipped the hook… cast again.', 2.6); }
  const p = state.player, h = state.horse;

  // Player movement (or horse movement while mounted).
  let mx = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  let my = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
  if (state.dialogue) { mx = 0; my = 0; }
  const len = Math.hypot(mx, my) || 1;
  const sprinting = keys.has('shift') && p.stamina > 1 && (mx || my);
  let speed = p.mounted
    ? (sprinting ? TUNING.horseGallop : TUNING.horseSpeed)
    : (sprinting ? TUNING.sprintSpeed : TUNING.walkSpeed);
  if (biomeAt(p.x, p.y) === 'snow' && !p.mounted) speed *= 0.82;
  if (biomeAt(p.x, p.y) === 'dune' && !p.mounted) speed *= 0.88;
  speed *= p.speedMul * WEATHERS[state.weather.kind].speedMul;
  if (state.fishing && (mx || my)) state.fishing = null; // walking reels in
  p.moving = !!(mx || my);
  if (p.moving) {
    const vx = (mx / len) * speed, vy = (my / len) * speed;
    if (p.mounted) { moveActor(h, vx, vy, dt); p.x = h.x; p.y = h.y - 6; h.facing = mx ? Math.sign(mx) : h.facing; p.facing = h.facing; }
    else { moveActor(p, vx, vy, dt); if (mx) p.facing = Math.sign(mx); }
    p.walkPhase += dt * (p.mounted ? speed / 34 : speed / 24);
    p.stepT -= dt;
    if (p.stepT <= 0) { p.stepT = p.mounted ? 0.24 : 0.34; if (p.mounted) sfx.hoof(); else sfx.step(); }
  }
  h.moving = p.mounted && p.moving;
  if (h.moving) h.walkPhase = p.walkPhase;
  p.stamina = clamp(p.stamina
    + ((sprinting ? -26 : 17) - WEATHERS[state.weather.kind].staminaDrain) * dt,
    0, p.maxStamina);
  p.attackCd = Math.max(0, p.attackCd - dt);
  p.attackT = Math.max(0, p.attackT - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
  if (mouse.down && p.attackCd <= 0) attack();

  // Horse answers the whistle / idles near where left.
  if (!p.mounted && h.called) {
    const d = dist(h.x, h.y, p.x, p.y);
    if (d < 84) { h.called = false; h.moving = false; }
    else {
      const sp = d > 700 ? 640 : 470;
      moveActor(h, ((p.x - h.x) / d) * sp, ((p.y - h.y) / d) * sp, dt);
      h.facing = p.x >= h.x ? 1 : -1;
      h.moving = true;
      h.walkPhase += dt * 13;
    }
  } else if (!p.mounted) h.moving = false;

  // Villagers wander their home patch.
  for (const npc of world.npcs) {
    npc.wait -= dt;
    const d = dist(npc.x, npc.y, npc.tx, npc.ty);
    if (d < 8) {
      npc.moving = false;
      if (npc.wait <= 0) {
        npc.tx = npc.home[0] + (Math.random() - 0.5) * 260;
        npc.ty = npc.home[1] + (Math.random() - 0.5) * 190;
        npc.wait = 2 + Math.random() * 4;
      }
    } else if (!state.dialogue || state.dialogue.npcId !== npc.id) {
      moveActor(npc, ((npc.tx - npc.x) / d) * 62, ((npc.ty - npc.y) / d) * 62, dt);
      npc.facing = npc.tx >= npc.x ? 1 : -1;
      npc.moving = true;
      npc.walkPhase += dt * 8;
    } else npc.moving = false;
  }

  // Foes: sleep, chase, strike.
  const night = skyAt(state.clock).night;
  for (const foe of [...world.foes, world.boss]) {
    if (foe.dead) continue;
    foe.hurtT = Math.max(0, foe.hurtT - dt);
    foe.attackT = Math.max(0, foe.attackT - dt);
    const d = dist(foe.x, foe.y, p.x, p.y);
    const aggroRange = (foe.kind === 'warden' ? 560 : 430) * (night > 0.6 ? 1.25 : 1);
    if (foe.kind === 'warden' && d < aggroRange && state.bellRung) wakeBoss();
    if (foe.state === 'sleep' && d < aggroRange && foe.kind !== 'warden') foe.state = 'chase';
    if (foe.state === 'chase') {
      if (d > (foe.kind === 'warden' ? 1200 : 780)) foe.state = foe.kind === 'warden' ? 'chase' : 'return';
      else if (d > (foe.kind === 'warden' ? 104 : 56)) {
        const sp = foe.speed * (foe.kind === 'warden' && foe.hp < foe.maxHp * 0.4 ? 1.35 : 1);
        moveActor(foe, ((p.x - foe.x) / d) * sp, ((p.y - foe.y) / d) * sp, dt);
        foe.facing = p.x >= foe.x ? 1 : -1;
        foe.moving = true;
        foe.walkPhase += dt * 9;
      } else {
        foe.moving = false;
        foe.facing = p.x >= foe.x ? 1 : -1;
        if (foe.attackT <= 0 && p.hurtT <= 0) {
          foe.attackT = foe.kind === 'warden' ? 1.25 : 0.95;
          p.hp -= foe.dmg;
          p.hurtT = 0.65;
          state.shake = Math.max(state.shake, foe.kind === 'warden' ? 8 : 4);
          sfx.hurt();
          if (p.hp <= 0) respawn();
        }
      }
    } else if (foe.state === 'return') {
      const hd = dist(foe.x, foe.y, foe.homeX, foe.homeY);
      if (hd < 14) { foe.state = 'sleep'; foe.moving = false; foe.hp = Math.min(foe.maxHp, foe.hp + dt * 6); }
      else {
        moveActor(foe, ((foe.homeX - foe.x) / hd) * foe.speed * 0.7, ((foe.homeY - foe.y) / hd) * foe.speed * 0.7, dt);
        foe.facing = foe.homeX >= foe.x ? 1 : -1;
        foe.moving = true;
        foe.walkPhase += dt * 8;
      }
    } else foe.moving = false;
  }

  // Pickups.
  for (const r of world.relics) {
    if (!r.taken && dist(p.x, p.y, r.x, r.y) < 52) {
      r.taken = true; state.relics++; sfx.pickup();
      toast(`◆ Teal relic gathered (${state.relics}/26)`, 2.8); save();
    }
  }
  for (const herb of world.herbs) {
    if (!herb.taken && dist(p.x, p.y, herb.x, herb.y) < 52) {
      herb.taken = true; state.herbs++;
      p.hp = Math.min(p.maxHp, p.hp + 22);
      sfx.pickup();
      toast('🌿 Pilgrim herb — breath mended (+22)', 2.8); save();
    }
  }

  for (const page of world.lorePages) {
    if (!page.taken && dist(p.x, p.y, page.x, page.y) < 56) {
      page.taken = true; state.pages++; sfx.quest();
      toast(`📜 ${LORE_PAGES[page.index]}  (${state.pages}/12)`, 6);
      save();
    }
  }

  // Resting places mend wounds.
  const inn = landmark('crossroads');
  const nearShrine = ['shrine1', 'shrine2', 'shrine3'].some((id) => {
    const lm = landmark(id);
    return state.shrinesLit.has(id) && dist(p.x, p.y, lm.x, lm.y) < 240;
  });
  if ((dist(p.x, p.y, inn.x, inn.y) < 300 || nearShrine) && p.hp < p.maxHp) {
    p.hp = Math.min(p.maxHp, p.hp + dt * 5);
  }

  // Discovery + shrine quest auto-advance if lit out of order.
  for (const lm of LANDMARKS) {
    if (!state.discovered.has(lm.id) && dist(p.x, p.y, lm.x, lm.y) < 540) {
      state.discovered.add(lm.id);
      toast(`✦ Discovered: ${lm.name}`, 3.6);
      save();
    }
  }
  const step = QUEST_STEPS[state.questStep];
  if (step && step.id.startsWith('shrine') && state.shrinesLit.has(step.target)) advanceQuest();

  // Camera follows with lookahead toward movement and mouse.
  const lookX = p.x + (mx * 90) + (mouse.x - VIEW_W / 2) * 0.12;
  const lookY = p.y + (my * 60) + (mouse.y - VIEW_H / 2) * 0.1;
  state.cam.x += (clamp(lookX, VIEW_W / 2 - 160, WORLD_W - VIEW_W / 2 + 160) - state.cam.x) * Math.min(1, dt * 4.2);
  state.cam.y += (clamp(lookY, VIEW_H / 2 - 160, WORLD_H - VIEW_H / 2 + 160) - state.cam.y) * Math.min(1, dt * 4.2);
  state.shake = Math.max(0, state.shake - dt * 26);
}

function respawn() {
  const p = state.player;
  p.hp = p.maxHp;
  p.mounted = false;
  state.fishing = null;
  p.x = state.respawnAt.x; p.y = state.respawnAt.y;
  state.horse.x = p.x + 110; state.horse.y = p.y + 40;
  state.cam.x = p.x; state.cam.y = p.y;
  toast('The ash takes you, and your last campfire gives you back. Rise, pilgrim.', 5);
  save();
}

// ---------- render ----------
const screen = (x, y) => [x - state.cam.x + VIEW_W / 2, y - state.cam.y + VIEW_H / 2];
const onScreen = (x, y, m = 240) => {
  const [sx, sy] = screen(x, y);
  const mm = m + (1 - state.zoom) * 900; // wider view when zoomed out
  return sx > -mm && sy > -mm && sx < VIEW_W + mm && sy < VIEW_H + mm;
};

function render(dt) {
  const objective = currentObjective(state);
  const shakeX = state.shake ? (Math.random() - 0.5) * state.shake : 0;
  const shakeY = state.shake ? (Math.random() - 0.5) * state.shake : 0;
  const cam = { x: state.cam.x + shakeX, y: state.cam.y + shakeY };
  const night = skyAt(state.clock).night;

  // World layer under camera zoom (mouse wheel); HUD stays fixed after.
  ctx.save();
  ctx.translate(VIEW_W / 2, VIEW_H / 2);
  ctx.scale(state.zoom, state.zoom);
  ctx.translate(-VIEW_W / 2, -VIEW_H / 2);
  drawGround(ctx, cam, VIEW_W / state.zoom + 80, VIEW_H / state.zoom + 80, state.time);
  drawGroundDecor(ctx, world, cam, VIEW_W / state.zoom + 80, VIEW_H / state.zoom + 80, state.time);

  // Pickups glow above the ground.
  for (const r of world.relics) {
    if (r.taken || !onScreen(r.x, r.y, 80)) continue;
    const [sx, sy] = screen(r.x, r.y);
    const bob = Math.sin(state.time * 2.6 + r.bob) * 6;
    const grad = ctx.createRadialGradient(sx, sy - 26 + bob, 2, sx, sy - 26 + bob, 44);
    grad.addColorStop(0, 'rgba(127,224,205,0.75)');
    grad.addColorStop(1, 'rgba(127,224,205,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(sx, sy - 26 + bob, 44, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PAL.tealBright;
    ctx.save(); ctx.translate(sx, sy - 26 + bob); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-9, -9, 18, 18);
    ctx.restore();
  }
  for (const herb of world.herbs) {
    if (herb.taken || !onScreen(herb.x, herb.y, 60)) continue;
    const [sx, sy] = screen(herb.x, herb.y);
    ctx.strokeStyle = '#6fae5e'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    for (const off of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.moveTo(sx + off, sy);
      ctx.quadraticCurveTo(sx + off * 1.6, sy - 16, sx + off * 2, sy - 26);
      ctx.stroke();
    }
    ctx.fillStyle = '#a8e063';
    ctx.beginPath(); ctx.arc(sx, sy - 28, 5, 0, Math.PI * 2); ctx.fill();
  }

  // Objective beacon: a pillar of teal light on the horizon.
  if (objective && state.mode !== 'title') {
    const [ox, oy] = screen(objective.x, objective.y);
    if (ox > -80 && ox < VIEW_W + 80 && oy > -80 && oy < VIEW_H + 80) {
      const grad = ctx.createLinearGradient(0, oy - 340, 0, oy);
      grad.addColorStop(0, 'rgba(127,224,205,0)');
      grad.addColorStop(1, 'rgba(127,224,205,0.5)');
      ctx.fillStyle = grad;
      ctx.fillRect(ox - 13, oy - 340, 26, 340);
      ctx.fillStyle = PAL.tealBright;
      const bob = Math.sin(state.time * 3.4) * 7;
      ctx.save(); ctx.translate(ox, oy - 120 + bob); ctx.rotate(Math.PI / 4);
      ctx.fillRect(-13, -13, 26, 26);
      ctx.restore();
    }
  }

  // Y-sorted standing things: trees, rocks, buildings, people, foes, horse, pilgrim.
  const entities = [];
  for (const t of world.trees) if (onScreen(t.x, t.y, 160)) entities.push({ y: t.y, draw: () => { const [x, y] = screen(t.x, t.y); drawTree(ctx, x, y, t, state.time); } });
  for (const r of world.rocks) if (onScreen(r.x, r.y, 120)) entities.push({ y: r.y, draw: () => { const [x, y] = screen(r.x, r.y); drawRock(ctx, x, y, r); } });
  for (const house of world.houses) if (onScreen(house.x, house.y, 260)) entities.push({ y: house.y, draw: () => { const [x, y] = screen(house.x, house.y); drawHouse(ctx, x, y, house, night); drawChimneySmoke(ctx, x, y, house, state.time, 1); } });
  for (const banner of world.banners) if (onScreen(banner.x, banner.y, 220)) entities.push({ y: banner.y, draw: () => { const [x, y] = screen(banner.x, banner.y); drawBanner(ctx, x, y, banner, state.time, 1); } });
  for (const fire of world.campfires) if (onScreen(fire.x, fire.y, 260)) entities.push({ y: fire.y, draw: () => { const [x, y] = screen(fire.x, fire.y); drawCampfire(ctx, x, y, fire, state.time, 1); } });
  for (const page of world.lorePages) if (!page.taken && onScreen(page.x, page.y, 120)) entities.push({ y: page.y, draw: () => { const [x, y] = screen(page.x, page.y); drawLorePage(ctx, x, y, page, state.time, 1); } });
  const chapel = landmark('chapel'), bell = landmark('bell');
  if (onScreen(chapel.x, chapel.y, 520)) entities.push({ y: chapel.y + 60, draw: () => { const [x, y] = screen(chapel.x, chapel.y + 90); drawChapel(ctx, x, y, state.time, night); } });
  if (onScreen(bell.x, bell.y, 520)) entities.push({ y: bell.y + 40, draw: () => { const [x, y] = screen(bell.x, bell.y + 60); drawBellTower(ctx, x, y, state.time, night); } });
  for (const id of ['shrine1', 'shrine2', 'shrine3']) {
    const lm = landmark(id);
    if (onScreen(lm.x, lm.y, 260)) entities.push({ y: lm.y, draw: () => { const [x, y] = screen(lm.x, lm.y); drawShrine(ctx, x, y, state.shrinesLit.has(id), state.time); } });
  }
  for (const npc of world.npcs) if (onScreen(npc.x, npc.y, 160)) entities.push({ y: npc.y, draw: () => { const [x, y] = screen(npc.x, npc.y); drawVillager(ctx, x, y, npc, state.time); } });
  for (const foe of [...world.foes, world.boss]) {
    if (foe.dead || !onScreen(foe.x, foe.y, 320)) continue;
    entities.push({ y: foe.y, draw: () => { const [x, y] = screen(foe.x, foe.y); drawFoe(ctx, x, y, foe, state.time); } });
  }
  const p = state.player, h = state.horse;
  entities.push({ y: h.y, draw: () => { const [x, y] = screen(h.x, h.y); drawHorse(ctx, x, y, h, state.time, p.mounted); } });
  entities.push({ y: p.mounted ? h.y + 1 : p.y, draw: () => {
    const [x, y] = screen(p.x, p.mounted ? h.y - 64 : p.y);
    if (p.hurtT > 0.35) ctx.globalAlpha = 0.55;
    drawPilgrim(ctx, x, y, p, state.time);
    ctx.globalAlpha = 1;
  } });
  entities.sort((a, b) => a.y - b.y);
  for (const e of entities) e.draw();

  // Name labels for landmarks and nearby people.
  const labelHeights = { chapel: 470, tower: 500, shrine: 205, village: 210, inn: 190, lake: 60, dunes: 90, snow: 90, forest: 130, heights: 130, marsh: 80 };
  for (const lm of LANDMARKS) {
    if (!onScreen(lm.x, lm.y, 60)) continue;
    const [sx, sy] = screen(lm.x, lm.y - (labelHeights[lm.kind] || 120));
    if (sy < 96 || sy > VIEW_H - 30) continue;
    drawLabel(ctx, clamp(sx, 130, VIEW_W - 130), sy, `${lm.icon} ${lm.name}`,
      { color: objective && objective.target === lm.id ? PAL.tealBright : PAL.bone, size: 20 });
  }
  for (const npc of world.npcs) {
    if (!onScreen(npc.x, npc.y, 60) || dist(p.x, p.y, npc.x, npc.y) > 560) continue;
    const [sx, sy] = screen(npc.x, npc.y - 104);
    drawLabel(ctx, sx, sy, npc.name, { size: 16, color: PAL.gold });
  }
  if (!world.boss.dead && onScreen(world.boss.x, world.boss.y, 200) && state.bossWoken) {
    const [sx, sy] = screen(world.boss.x, world.boss.y - 300);
    drawLabel(ctx, sx, sy, '♜ Warden of the Bell', { size: 21, color: PAL.bloodBright });
  }

  if (state.fishing) {
    const [px, py] = screen(p.x, p.y);
    drawFishingLine(ctx, px, py, state.fishing, state.time, 1);
  }
  ctx.restore(); // end camera-zoom world layer

  const sky = skyAt(state.clock);
  drawCloudShadows(ctx, cam, state.zoom, state.time);
  drawSkyTint(ctx, state.clock, state.time);
  drawSunShafts(ctx, state.clock, sky.dusk);
  drawBirdFlocks(ctx, cam, state.zoom, state.time, night);
  drawFireflies(ctx, cam, state.zoom, state.time, sky.dusk, night);
  drawAsh(ctx, state.ash, dt, state.time, night);
  drawWeather(ctx, state.weather, state.time, dt);
  drawFogAndVignette(ctx, state.time, night);

  if (state.mode === 'title') { drawTitle(ctx, state.time, hasSave); return; }

  const biome = biomeAt(p.x, p.y);
  const place = LANDMARKS.find((l) => dist(p.x, p.y, l.x, l.y) < 560);
  drawHud(ctx, state, objective, place ? place.name : (BIOMES[biome]?.name || 'The Borrowed Road'),
    `${clockLabel(state.clock)} · ${WEATHERS[state.weather.kind].label}`);
  drawMinimap(ctx, state, objective, state.time);
  drawEdgeMarkers(objective);

  if (state.toast && state.toastT > 0 && !state.dialogue) {
    ctx.font = '700 21px Georgia, serif';
    const w = ctx.measureText(state.toast).width + 48;
    ctx.fillStyle = 'rgba(12,14,18,0.88)';
    roundRect(ctx, 640 - w / 2, 498, w, 46, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(232,224,208,0.45)'; ctx.lineWidth = 1.6;
    roundRect(ctx, 640 - w / 2, 498, w, 46, 12); ctx.stroke();
    ctx.fillStyle = PAL.bone;
    ctx.textAlign = 'center';
    ctx.fillText(state.toast, 640, 528);
  }
  const prompt = state.mode === 'play' && !state.dialogue ? nearestInteractable() : null;
  if (prompt) drawPrompt(ctx, prompt.label);
  if (state.dialogue) drawDialogue(ctx, state.dialogue.lines, state.dialogue.index);
  if (state.mode === 'map') drawFullMap(ctx, state, objective, state.time);
  if (state.mode === 'help') drawHelp(ctx);
  if (state.mode === 'pause') {
    ctx.fillStyle = 'rgba(8,10,14,0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = PAL.bone;
    ctx.font = '700 52px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('The road rests', 640, 330);
    ctx.font = '21px Georgia, serif';
    ctx.fillStyle = PAL.boneDim;
    ctx.fillText('P / Esc — walk on', 640, 382);
  }
  if (state.mode === 'ending') drawEnding(ctx, state, state.time);
}

// Direction markers at the screen edge for the task and near landmarks,
// so the horizon always pulls the pilgrim forward.
function drawEdgeMarkers(objective) {
  const p = state.player;
  const marks = [];
  if (objective) marks.push({ x: objective.x, y: objective.y, name: objective.landmarkName, color: PAL.tealBright, main: true });
  const near = LANDMARKS
    .filter((l) => (!objective || l.id !== objective.target) && dist(p.x, p.y, l.x, l.y) < 2700 && !onScreen(l.x, l.y, 40))
    .sort((a, b) => dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b.x, b.y))
    .slice(0, 3);
  for (const lm of near) marks.push({ x: lm.x, y: lm.y, name: lm.name, color: 'rgba(232,224,208,0.85)' });
  const placed = [];
  for (const m of marks) {
    const [sx, sy] = screen(m.x, m.y);
    if (sx > 70 && sx < VIEW_W - 70 && sy > 110 && sy < VIEW_H - 90) continue;
    ctx.font = `700 ${m.main ? 17 : 14.5}px Georgia, serif`;
    const labelW = ctx.measureText(`${m.name} 999m`).width + 40;
    const cx = clamp(sx, labelW / 2 + 14, VIEW_W - labelW / 2 - 14);
    let cy = clamp(sy, 150, VIEW_H - 120);
    if (cy < 272 && (cx < 480 || cx > 1000)) cy = 272; // keep clear of tracker + minimap
    for (const q of placed) if (Math.abs(q[0] - cx) < 230 && Math.abs(q[1] - cy) < 42) cy = q[1] + 44;
    cy = clamp(cy, 150, VIEW_H - 110);
    placed.push([cx, cy]);
    const ang = Math.atan2(sy - cy, sx - cx);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(12,14,18,0.78)';
    const label = `${m.name} ${Math.round(dist(p.x, p.y, m.x, m.y) / 10)}m`;
    const w = ctx.measureText(label).width + 40;
    roundRect(ctx, -w / 2, -17, w, 34, 10); ctx.fill();
    ctx.strokeStyle = m.color; ctx.lineWidth = m.main ? 2.2 : 1.4;
    roundRect(ctx, -w / 2, -17, w, 34, 10); ctx.stroke();
    ctx.fillStyle = m.color;
    ctx.textAlign = 'center';
    ctx.fillText(label, 6, 6);
    ctx.translate(-w / 2 + 16, 0);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(9, 0); ctx.lineTo(-6, -7); ctx.lineTo(-6, 7);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

// ---------- screenshot scenes (deterministic, for the entry's screenshots) ----------
function setupShot(name) {
  const p = state.player, h = state.horse;
  state.mode = 'play';
  if (name === 'cover') {
    // Dawn on the Borrowed Road: mounted pilgrim, inn town, lake, pinewood,
    // banners and the teal route — the whole open world in one frame.
    p.x = 2400; p.y = 3320; h.x = p.x; h.y = p.y + 6;
    p.mounted = true; p.facing = 1; h.facing = 1; p.moving = true; h.moving = true;
    p.walkPhase = 2.2; h.walkPhase = 2.2;
    state.clock = 0.29; state.questStep = 4;
    state.zoom = 0.66; state.zoomTarget = 0.66;
    state.shrinesLit = new Set(['shrine1', 'shrine2', 'shrine3']);
    for (const id of state.shrinesLit) SHRINE_BLESSINGS[id].apply(p);
    p.hp = p.maxHp; p.stamina = p.maxStamina;
    state.discovered = new Set(LANDMARKS.map((l) => l.id));
    state.relics = 14; state.herbs = 5; state.kills = 11;
    state.fish = 2; state.meals = 1; state.pages = 5;
    state.cam.x = 2640; state.cam.y = 3160;
    toast('♱ ASHEN PILGRIM — ride the Borrowed Road ♱', 99);
  } else if (name === 'map') {
    p.x = 2750; p.y = 2920; h.x = 2860; h.y = 2960;
    state.clock = 0.44; state.questStep = 4;
    state.shrinesLit = new Set(['shrine1', 'shrine2', 'shrine3']);
    state.discovered = new Set(LANDMARKS.map((l) => l.id));
    state.relics = 14; state.herbs = 6; state.kills = 11;
    state.fish = 2; state.meals = 1; state.pages = 5;
    state.cam.x = p.x; state.cam.y = p.y;
    state.mode = 'map';
  } else if (name === 'boss') {
    const chapel = landmark('chapel');
    p.x = chapel.x - 340; p.y = chapel.y + 440;
    h.x = p.x - 200; h.y = p.y + 56; h.facing = 1;
    p.facing = 1; p.hp = 68; p.attackT = 0.2; p.moving = true; p.walkPhase = 1.4;
    world.boss.x = chapel.x + 190; world.boss.y = chapel.y + 430;
    world.boss.hp = 258; world.boss.state = 'chase'; world.boss.facing = -1;
    world.boss.moving = true; world.boss.walkPhase = 2.6;
    state.bossWoken = true; state.bellRung = true;
    state.clock = 0.74; state.questStep = 5;
    state.shrinesLit = new Set(['shrine1', 'shrine2', 'shrine3']);
    state.discovered = new Set(LANDMARKS.map((l) => l.id));
    state.relics = 19; state.herbs = 8; state.kills = 17;
    state.fish = 1; state.meals = 2; state.pages = 9;
    state.zoom = 0.86; state.zoomTarget = 0.86;
    state.cam.x = chapel.x - 60; state.cam.y = chapel.y + 240;
    toast('♜ THE WARDEN OF THE BELL AWAKENS', 99);
  } else if (name === 'village') {
    p.x = 990; p.y = 4380; p.facing = 1;
    h.x = 880; h.y = 4470; h.facing = 1;
    state.clock = 0.80; state.questStep = 0;
    state.discovered = new Set(['village']);
    state.fish = 3; state.meals = 1; state.pages = 2;
    state.zoom = 0.92; state.zoomTarget = 0.92;
    state.cam.x = 1000; state.cam.y = 4340;
    const elder = world.npcs.find((n) => n.id === 'elder');
    elder.x = 1090; elder.y = 4372; elder.facing = -1;
    state.dialogue = { lines: dialogueFor('elder', state), index: 1, npcId: 'elder' };
  }
}
if (SHOT) setupShot(SHOT);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!SHOT || state.mode === 'map') update(SHOT ? 0 : dt);
  else { state.time += dt; }
  render(SHOT ? 0.016 : dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for smoke tests.
window.__ashenPilgrim = { state, world, currentObjective };
