// hud.js — heads-up display: health/stamina, quest tracker, compass,
// interaction prompts, dialogue box, title / help / ending screens.
import { PAL } from './config.js';
import { roundRect } from './terrain.js';
import { wrapText } from './minimap.js';
import { clamp, dist } from './random.js';

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(10,12,16,0.72)';
  roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 7); ctx.fill();
  ctx.fillStyle = 'rgba(232,224,208,0.18)';
  roundRect(ctx, x, y, w, h, 4); ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w * clamp(frac, 0, 1), h, 4); ctx.fill();
  ctx.fillStyle = PAL.bone;
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h - 3);
}

export function drawHud(ctx, state, objective, biomeName, clockLabel) {
  const p = state.player;
  // Bottom-left vitals + satchel.
  bar(ctx, 26, 616, 252, 20, p.hp / p.maxHp, PAL.bloodBright, `BREATH  ${Math.ceil(p.hp)} / ${p.maxHp}`);
  bar(ctx, 26, 648, 252, 15, p.stamina / p.maxStamina, PAL.teal, 'STAMINA');
  if (!state.dialogue) {
  ctx.fillStyle = PAL.panel;
  roundRect(ctx, 292, 606, 348, 92, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(232,224,208,0.3)'; ctx.lineWidth = 1.5;
  roundRect(ctx, 292, 606, 348, 92, 10); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = '700 16px Georgia, serif';
  ctx.fillStyle = PAL.tealBright;
  ctx.fillText(`◆ relics ${state.relics}/26`, 308, 632);
  ctx.fillStyle = PAL.ember;
  ctx.fillText(`♱ shrines ${state.shrinesLit.size}/3`, 308, 658);
  ctx.fillStyle = PAL.gold;
  ctx.fillText(`📜 lore ${state.pages}/12`, 308, 684);
  ctx.fillStyle = PAL.bone;
  ctx.fillText(p.mounted ? '🐎 riding — E dismount' : '🐎 horse — F whistle · E mount', 420, 632);
  ctx.fillStyle = PAL.boneDim;
  ctx.font = '14.5px Georgia, serif';
  ctx.fillText(`🐟 fish ${state.fish} · 🍲 meals ${state.meals} (Q eat)`, 420, 658);
  ctx.fillText(`herbs ${state.herbs} · foes ${state.kills} · 🔥 rest & cook`, 420, 684);
  }

  // Top-left quest tracker.
  ctx.fillStyle = PAL.panel;
  roundRect(ctx, 22, 22, 392, objective ? 118 : 76, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(127,224,205,0.55)'; ctx.lineWidth = 2;
  roundRect(ctx, 22, 22, 392, objective ? 118 : 76, 14); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = PAL.tealBright;
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText(objective ? `✦ PILGRIMAGE  ${objective.index} / ${objective.total}` : '✦ PILGRIMAGE COMPLETE', 40, 50);
  ctx.fillStyle = PAL.bone;
  ctx.font = '700 23px Georgia, serif';
  ctx.fillText(objective ? objective.title : 'The road is yours', 40, 80);
  if (objective) {
    const metres = Math.round(dist(p.x, p.y, objective.x, objective.y) / 10);
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = PAL.boneDim;
    wrapText(ctx, `${objective.landmarkName} · ${metres} paces — follow the teal route`, 40, 106, 360, 20);
  }

  // Top-centre compass + place + clock.
  ctx.fillStyle = PAL.panel;
  roundRect(ctx, 470, 20, 340, 58, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(232,224,208,0.3)';
  roundRect(ctx, 470, 20, 340, 58, 12); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PAL.bone;
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText(biomeName, 640, 46);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = PAL.boneDim;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  let compass = '';
  if (objective) {
    const ang = Math.atan2(objective.x - p.x, -(objective.y - p.y));
    const idx = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
    compass = `task ${dirs[idx]} · `;
  }
  ctx.fillText(`${compass}${clockLabel}`, 640, 68);
}

export function drawPrompt(ctx, text) {
  ctx.font = '700 20px Georgia, serif';
  const w = ctx.measureText(text).width + 44;
  ctx.fillStyle = 'rgba(12,14,18,0.85)';
  roundRect(ctx, 640 - w / 2, 552, w, 44, 12); ctx.fill();
  ctx.strokeStyle = PAL.tealBright; ctx.lineWidth = 2;
  roundRect(ctx, 640 - w / 2, 552, w, 44, 12); ctx.stroke();
  ctx.fillStyle = PAL.bone;
  ctx.textAlign = 'center';
  ctx.fillText(text, 640, 581);
}

export function drawDialogue(ctx, lines, index) {
  const [speaker, text] = lines[index];
  ctx.fillStyle = 'rgba(12,14,18,0.92)';
  roundRect(ctx, 190, 516, 900, 168, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(232,224,208,0.5)'; ctx.lineWidth = 2;
  roundRect(ctx, 190, 516, 900, 168, 16); ctx.stroke();
  ctx.fillStyle = PAL.blood;
  roundRect(ctx, 190, 516, 900, 6, 3); ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = PAL.gold;
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText(speaker, 226, 562);
  ctx.fillStyle = PAL.bone;
  ctx.font = '21px Georgia, serif';
  wrapText(ctx, text, 226, 598, 828, 29);
  ctx.fillStyle = PAL.tealBright;
  ctx.font = '700 16px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(index + 1 < lines.length ? 'E / click — continue ▸' : 'E / click — close ✕', 1054, 664);
}

export function drawTitle(ctx, time, hasSave) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, 'rgba(10,12,18,0.25)');
  grad.addColorStop(0.62, 'rgba(10,12,18,0.55)');
  grad.addColorStop(1, 'rgba(8,9,13,0.92)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = PAL.tealBright;
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText('♱   A N   O P E N - W O R L D   P I L G R I M A G E   ♱', 640, 150);
  ctx.fillStyle = PAL.bone;
  ctx.font = '700 92px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 18;
  ctx.fillText('ASHEN PILGRIM', 640, 248);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PAL.bloodBright;
  ctx.fillRect(440, 272, 400, 4);
  ctx.fillStyle = PAL.bone;
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillText('— The Borrowed Road —', 640, 322);
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = PAL.boneDim;
  ctx.fillText('Cross pinewood, dunes, lake and snowfield on foot or horseback.', 640, 372);
  ctx.fillText('Light three shrines. Ring the bell. Face the Warden.', 640, 400);
  const pulse = 0.72 + 0.28 * Math.sin(time * 3.2);
  ctx.fillStyle = `rgba(127,224,205,${pulse})`;
  ctx.font = '700 27px Georgia, serif';
  ctx.fillText(hasSave ? 'Press ENTER to continue the pilgrimage' : 'Press ENTER to begin the pilgrimage', 640, 486);
  ctx.fillStyle = PAL.boneDim;
  ctx.font = '17px Georgia, serif';
  ctx.fillText('WASD move · Shift sprint · mouse aim · click / J strike · E talk & mount · F whistle horse', 640, 548);
  ctx.fillText('M realm map · wheel zoom · T shrine-road · Q eat meal · H help · P pause · N mute', 640, 576);
  if (hasSave) {
    ctx.fillStyle = 'rgba(214,69,85,0.9)';
    ctx.fillText('Press R on this screen to start a new pilgrimage (erases save)', 640, 624);
  }
}

export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(8,10,14,0.8)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = PAL.panel;
  roundRect(ctx, 340, 92, 600, 536, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(232,224,208,0.45)'; ctx.lineWidth = 2;
  roundRect(ctx, 340, 92, 600, 536, 18); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = PAL.bone;
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText('The Pilgrim’s Handbook', 386, 152);
  const rows = [
    ['WASD / arrows', 'Walk the road (mouse aims your staff)'],
    ['Shift', 'Sprint / gallop — drains stamina'],
    ['Click / J', 'Strike with the teal-cross staff'],
    ['E', 'Talk · shrines · bell · mount · campfire · fish'],
    ['F', 'Whistle — your horse comes running'],
    ['T / Q', 'Shrine-road fast travel / eat a cooked meal'],
    ['Wheel', 'Camera zoom — survey the whole horizon'],
    ['M / Tab', 'Realm map with route to your task'],
    ['H', 'This handbook'], ['P / Esc', 'Pause'], ['N', 'Mute the wind and bells'],
  ];
  ctx.font = '19px Georgia, serif';
  let y = 204;
  for (const [key, what] of rows) {
    ctx.fillStyle = PAL.tealBright;
    ctx.font = '700 19px Georgia, serif';
    ctx.fillText(key, 386, y);
    ctx.fillStyle = PAL.boneDim;
    ctx.font = '19px Georgia, serif';
    ctx.fillText(what, 560, y);
    y += 34;
  }
  ctx.fillStyle = PAL.bone;
  ctx.font = 'italic 18px Georgia, serif';
  wrapText(ctx, 'Rest and cook fish at campfires; eat meals with Q. Lit shrines grant blessings and join the shrine-road (T). Rain and ash-storms drain stamina. The Warden swings wide — strike, step away, strike again.', 386, y + 10, 508, 25);
}

export function drawEnding(ctx, state, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, 'rgba(20,16,10,0.35)');
  grad.addColorStop(1, 'rgba(8,9,13,0.94)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = PAL.gold;
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText('☀   D A W N   R E T U R N E D   ☀', 640, 170);
  ctx.fillStyle = PAL.bone;
  ctx.font = '700 64px Georgia, serif';
  ctx.fillText('The Borrowed Breath', 640, 252);
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillStyle = PAL.boneDim;
  ctx.fillText('is repaid. The bell is silent, the ash falls soft,', 640, 308);
  ctx.fillText('and Emberfall breathes free.', 640, 342);
  ctx.font = '21px Georgia, serif';
  ctx.fillStyle = PAL.bone;
  const mins = Math.floor(state.playSeconds / 60), secs = Math.floor(state.playSeconds % 60);
  ctx.fillText(`Pilgrimage time ${mins}:${String(secs).padStart(2, '0')}   ·   relics ${state.relics}/26   ·   foes felled ${state.kills}   ·   landmarks found ${state.discovered.size}/13`, 640, 428);
  const pulse = 0.72 + 0.28 * Math.sin(time * 3.2);
  ctx.fillStyle = `rgba(127,224,205,${pulse})`;
  ctx.font = '700 25px Georgia, serif';
  ctx.fillText('Press ENTER to keep wandering the open road', 640, 520);
}
