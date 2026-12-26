// minimap.js — the always-on minimap and the full realm map (M / Tab):
// painted terrain, roads, named landmarks and the teal route to your task.
import { PAL, WORLD_W, WORLD_H, BIOMES } from './config.js';
import { biomeAt, LANDMARKS, ROADS } from './world-gen.js';
import { roundRect } from './terrain.js';
import { clamp } from './random.js';

let mapCanvas = null;
export function buildMapCanvas() {
  if (mapCanvas) return mapCanvas;
  const S = 560;
  mapCanvas = document.createElement('canvas');
  mapCanvas.width = S; mapCanvas.height = S;
  const c = mapCanvas.getContext('2d');
  const cell = 4;
  for (let y = 0; y < S; y += cell) {
    for (let x = 0; x < S; x += cell) {
      const b = biomeAt((x / S) * WORLD_W, (y / S) * WORLD_H);
      c.fillStyle = b === 'water' ? '#2e5a66' : BIOMES[b].a;
      c.fillRect(x, y, cell, cell);
    }
  }
  c.strokeStyle = 'rgba(232,224,208,0.85)';
  c.lineWidth = 3; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const road of ROADS) {
    c.beginPath();
    road.forEach(([x, y], i) => {
      const px = (x / WORLD_W) * S, py = (y / WORLD_H) * S;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    });
    c.stroke();
  }
  return mapCanvas;
}

const toMap = (x, y, mx, my, size) => [mx + (x / WORLD_W) * size, my + (y / WORLD_H) * size];

export function drawMinimap(ctx, state, objective, time) {
  const size = 196, mx = 1280 - size - 22, my = 22;
  ctx.save();
  ctx.fillStyle = PAL.panel;
  roundRect(ctx, mx - 8, my - 8, size + 16, size + 16, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(232,224,208,0.4)'; ctx.lineWidth = 2;
  roundRect(ctx, mx - 8, my - 8, size + 16, size + 16, 14); ctx.stroke();
  ctx.beginPath(); roundRect(ctx, mx, my, size, size, 9); ctx.clip();
  ctx.drawImage(buildMapCanvas(), mx, my, size, size);
  // Route line to the objective.
  if (objective) {
    const [px, py] = toMap(state.player.x, state.player.y, mx, my, size);
    const [ox, oy] = toMap(objective.x, objective.y, mx, my, size);
    ctx.strokeStyle = PAL.tealBright; ctx.lineWidth = 3;
    ctx.setLineDash([7, 6]); ctx.lineDashOffset = -time * 26;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ox, oy); ctx.stroke();
    ctx.setLineDash([]);
    pulseMarker(ctx, ox, oy, time, PAL.tealBright);
  }
  for (const lm of LANDMARKS) {
    const [lx, ly] = toMap(lm.x, lm.y, mx, my, size);
    ctx.fillStyle = state.discovered.has(lm.id) ? PAL.bone : 'rgba(232,224,208,0.45)';
    ctx.beginPath(); ctx.arc(lx, ly, 3.2, 0, Math.PI * 2); ctx.fill();
  }
  const [hx, hy] = toMap(state.horse.x, state.horse.y, mx, my, size);
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath(); ctx.arc(hx, hy, 4, 0, Math.PI * 2); ctx.fill();
  const [px, py] = toMap(state.player.x, state.player.y, mx, my, size);
  ctx.fillStyle = PAL.bloodBright;
  ctx.strokeStyle = PAL.bone; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(px, py, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = PAL.bone;
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('M — REALM MAP', mx + size / 2, my + size + 30);
}

function pulseMarker(ctx, x, y, time, color) {
  const r = 8 + Math.sin(time * 4) * 2.4;
  ctx.strokeStyle = color; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.fill();
}

export function drawFullMap(ctx, state, objective, time) {
  ctx.fillStyle = 'rgba(8,10,14,0.78)';
  ctx.fillRect(0, 0, 1280, 720);
  const size = 620, mx = (1280 - size) / 2 - 90, my = (720 - size) / 2;
  ctx.fillStyle = '#171a20';
  roundRect(ctx, mx - 16, my - 52, size + 32, size + 84, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(232,224,208,0.45)'; ctx.lineWidth = 2;
  roundRect(ctx, mx - 16, my - 52, size + 32, size + 84, 16); ctx.stroke();
  ctx.fillStyle = PAL.bone;
  ctx.font = '700 30px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('THE BORROWED ROAD', mx, my - 16);
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = PAL.boneDim;
  ctx.fillText('seven roads · three shrines · one bell', mx + 372, my - 16);

  ctx.save();
  ctx.beginPath(); roundRect(ctx, mx, my, size, size, 10); ctx.clip();
  ctx.drawImage(buildMapCanvas(), mx, my, size, size);
  if (objective) {
    const [px, py] = toMap(state.player.x, state.player.y, mx, my, size);
    const [ox, oy] = toMap(objective.x, objective.y, mx, my, size);
    ctx.strokeStyle = 'rgba(10,20,20,0.55)'; ctx.lineWidth = 7;
    ctx.setLineDash([12, 9]); ctx.lineDashOffset = -time * 34;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ox, oy); ctx.stroke();
    ctx.strokeStyle = PAL.tealBright; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ox, oy); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  for (const lm of LANDMARKS) {
    const [lx, ly] = toMap(lm.x, lm.y, mx, my, size);
    const known = state.discovered.has(lm.id);
    ctx.fillStyle = known ? PAL.bone : 'rgba(232,224,208,0.5)';
    ctx.beginPath(); ctx.arc(lx, ly, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(10,12,16,0.8)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(lx, ly, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.font = '700 15.5px Georgia, serif';
    const labelSide = { shrine3: 'left', chapel: 'right', crossroads: 'right', pine: 'left', lake: 'right' }[lm.id];
    const alignRight = labelSide ? labelSide === 'left' : lm.x > WORLD_W * 0.78;
    ctx.textAlign = alignRight ? 'right' : 'left';
    const tx = alignRight ? lx - 10 : lx + 10;
    ctx.fillStyle = 'rgba(10,12,16,0.75)';
    const label = `${lm.icon} ${lm.name}`;
    const w = ctx.measureText(label).width;
    roundRect(ctx, ctx.textAlign === 'right' ? tx - w - 6 : tx - 4, ly - 11, w + 10, 21, 6); ctx.fill();
    ctx.fillStyle = known ? PAL.bone : PAL.boneDim;
    ctx.fillText(label, tx, ly + 5);
  }
  for (const fire of state.campfiresRef || []) {
    const [fx, fy] = toMap(fire.x, fire.y, mx, my, size);
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath(); ctx.arc(fx, fy, 4.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.arc(fx, fy, 2, 0, Math.PI * 2); ctx.fill();
  }
  if (objective) {
    const [ox, oy] = toMap(objective.x, objective.y, mx, my, size);
    pulseMarker(ctx, ox, oy, time, PAL.tealBright);
  }
  const [hx, hy] = toMap(state.horse.x, state.horse.y, mx, my, size);
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath(); ctx.arc(hx, hy, 6, 0, Math.PI * 2); ctx.fill();
  ctx.font = '700 14px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('horse', hx + 9, hy + 5);
  const [px, py] = toMap(state.player.x, state.player.y, mx, my, size);
  ctx.fillStyle = PAL.bloodBright;
  ctx.strokeStyle = PAL.bone; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PAL.bone;
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText('YOU', px + 13, py - 12);

  // Side panel: task + legend.
  const sx = mx + size + 36;
  ctx.fillStyle = PAL.panel;
  roundRect(ctx, sx, my - 52, 252, size + 84, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(232,224,208,0.35)';
  roundRect(ctx, sx, my - 52, 252, size + 84, 16); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = PAL.tealBright;
  ctx.font = '700 17px Georgia, serif';
  ctx.fillText('PILGRIMAGE', sx + 18, my - 18);
  ctx.fillStyle = PAL.bone;
  ctx.font = '700 19px Georgia, serif';
  wrapText(ctx, objective ? objective.title : 'The road is yours. Wander free.', sx + 18, my + 14, 218, 24);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = PAL.boneDim;
  if (objective) wrapText(ctx, objective.detail, sx + 18, my + 92, 218, 20);
  const legend = [
    [PAL.bloodBright, 'You, the pilgrim'], ['#c9a86a', 'Your horse (F whistles)'],
    [PAL.tealBright, 'Route to your task'], [PAL.bone, 'Landmark — roads join them all'],
    ['#ff9a3c', 'Campfire — rest, cook, respawn'],
  ];
  let ly2 = my + 250;
  ctx.font = '700 16px Georgia, serif';
  ctx.fillStyle = PAL.bone;
  ctx.fillText('LEGEND', sx + 18, ly2); ly2 += 26;
  ctx.font = '15px Georgia, serif';
  for (const [color, text] of legend) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(sx + 26, ly2 - 5, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PAL.boneDim;
    wrapText(ctx, text, sx + 44, ly2, 192, 19);
    ly2 += text.length > 26 ? 44 : 28;
  }
  ctx.fillStyle = PAL.bone;
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText(`Shrines lit  ${state.shrinesLit.size} / 3`, sx + 18, ly2 + 16);
  ctx.fillText(`Teal relics  ${state.relics} / 26`, sx + 18, ly2 + 44);
  ctx.fillText(`Lore pages  ${state.pages} / 12`, sx + 18, ly2 + 72);
  ctx.fillText(`Roads discovered  ${state.discovered.size} / ${LANDMARKS.length}`, sx + 18, ly2 + 100);
  ctx.fillStyle = PAL.boneDim;
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('M / Tab / Esc — close map', sx + 18, my + size + 16);
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', cy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word; cy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, cy);
  return cy + lineHeight;
}

export const mapClamp = clamp;
