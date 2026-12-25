// landmarks.js — buildings and standing stones: houses, the ruined chapel,
// the bell tower, road shrines, pines and rocks, plus floating name labels.
import { PAL } from './config.js';
import { roundRect } from './terrain.js';

function shadow(ctx, w, alpha = 0.28) {
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  ctx.beginPath(); ctx.ellipse(6, 8, w, w * 0.26, 0, 0, Math.PI * 2); ctx.fill();
}

export function drawTree(ctx, x, y, tree, time) {
  ctx.save(); ctx.translate(x, y); ctx.scale(tree.s, tree.s);
  shadow(ctx, 30);
  const sway = Math.sin(time * 1.1 + tree.sway) * 2.2;
  ctx.fillStyle = '#4a3826';
  ctx.fillRect(-4, -26, 8, 28);
  if (tree.kind === 'dead') {
    ctx.strokeStyle = '#3c4048'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -20); ctx.lineTo(sway, -78);
    ctx.moveTo(sway * 0.6, -52); ctx.lineTo(-30, -82);
    ctx.moveTo(sway * 0.8, -64); ctx.lineTo(28, -96);
    ctx.stroke();
    ctx.fillStyle = PAL.teal;
    ctx.beginPath(); ctx.arc(28, -96, 4, 0, Math.PI * 2); ctx.fill();
  } else {
    const layers = [[46, -34, '#2f4433'], [38, -62, '#38503c'], [28, -88, '#425e45']];
    for (const [w, top, color] of layers) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-w / 2, top + 34);
      ctx.lineTo(sway, top - 22);
      ctx.lineTo(w / 2, top + 34);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(232,224,208,0.55)'; // ash dusting
    ctx.beginPath(); ctx.arc(sway, -112, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawRock(ctx, x, y, rock) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rock.rot); ctx.scale(rock.s, rock.s);
  shadow(ctx, 30);
  ctx.fillStyle = '#6a6d75';
  ctx.beginPath();
  ctx.moveTo(-30, 10); ctx.lineTo(-16, -20); ctx.lineTo(8, -30); ctx.lineTo(30, -8); ctx.lineTo(26, 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7e818a';
  ctx.beginPath();
  ctx.moveTo(-16, -20); ctx.lineTo(8, -30); ctx.lineTo(14, -4); ctx.lineTo(-8, 2);
  ctx.closePath(); ctx.fill();
  if (rock.snow) {
    ctx.fillStyle = '#eef3f6';
    ctx.beginPath();
    ctx.moveTo(-16, -20); ctx.lineTo(8, -30); ctx.lineTo(20, -16); ctx.lineTo(-2, -12);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawHouse(ctx, x, y, house, night) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(house.rot);
  const { w, h } = house;
  shadow(ctx, w * 0.62, 0.3);
  ctx.fillStyle = '#cbbfa5'; // limewashed walls
  roundRect(ctx, -w / 2, -h, w, h, 4); ctx.fill();
  ctx.fillStyle = '#b3a284';
  ctx.fillRect(-w / 2, -14, w, 14);
  // Roof: two slabs with a ridge, chimney with drifting smoke handled by caller time.
  ctx.fillStyle = house.roof;
  ctx.beginPath();
  ctx.moveTo(-w / 2 - 10, -h + 6); ctx.lineTo(0, -h - 40); ctx.lineTo(w / 2 + 10, -h + 6);
  ctx.lineTo(w / 2 - 4, -h + 16); ctx.lineTo(-w / 2 + 4, -h + 16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.moveTo(0, -h - 40); ctx.lineTo(w / 2 + 10, -h + 6); ctx.lineTo(w / 2 - 4, -h + 16); ctx.lineTo(0, -h - 24);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6a6d75';
  ctx.fillRect(w * 0.24, -h - 34, 13, 26);
  // Door and windows; windows glow at night.
  ctx.fillStyle = '#4a3826';
  roundRect(ctx, -10, -36, 20, 36, 8); ctx.fill();
  ctx.fillStyle = PAL.gold;
  ctx.beginPath(); ctx.arc(5, -18, 2.4, 0, Math.PI * 2); ctx.fill();
  for (const wx of [-w / 2 + 14, w / 2 - 26]) {
    ctx.fillStyle = night > 0.35 && house.lit ? '#ffca6a' : '#33404c';
    roundRect(ctx, wx, -h + 20, 13, 16, 2); ctx.fill();
    ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 2;
    ctx.strokeRect(wx, -h + 20, 13, 16);
  }
  ctx.restore();
}

export function drawChapel(ctx, x, y, time, night) {
  ctx.save(); ctx.translate(x, y); ctx.scale(0.8, 0.8);
  shadow(ctx, 210, 0.34);
  // Nave walls, broken roof, rose window, twin spires: the realm's great landmark.
  ctx.fillStyle = '#9aa0a8';
  ctx.fillRect(-170, -190, 340, 190);
  ctx.fillStyle = '#868c96';
  ctx.fillRect(-170, -190, 340, 26);
  for (let i = 0; i < 6; i++) { // buttresses
    ctx.fillStyle = '#7c828c';
    ctx.fillRect(-170 + i * 62, -120, 22, 120);
  }
  ctx.fillStyle = '#3c4048'; // shattered roofline
  ctx.beginPath();
  ctx.moveTo(-186, -190); ctx.lineTo(-60, -268); ctx.lineTo(30, -226); ctx.lineTo(96, -262); ctx.lineTo(186, -190);
  ctx.lineTo(170, -172); ctx.lineTo(-170, -172);
  ctx.closePath(); ctx.fill();
  for (const sx of [-150, 150]) { // spires
    ctx.fillStyle = '#8d939d';
    ctx.fillRect(sx - 30, -300, 60, 300);
    ctx.fillStyle = '#2e3138';
    ctx.beginPath();
    ctx.moveTo(sx - 40, -300); ctx.lineTo(sx, -428); ctx.lineTo(sx + 40, -300);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = PAL.blood; ctx.lineWidth = 5; // red cross finial
    ctx.beginPath();
    ctx.moveTo(sx, -452); ctx.lineTo(sx, -424);
    ctx.moveTo(sx - 11, -442); ctx.lineTo(sx + 11, -442);
    ctx.stroke();
    ctx.fillStyle = night > 0.3 ? '#ffca6a' : '#26313c';
    roundRect(ctx, sx - 11, -268, 22, 44, 10); ctx.fill();
  }
  // Rose window in saint teal and blood red.
  const glow = 0.55 + 0.45 * Math.sin(time * 1.6);
  ctx.fillStyle = '#26313c';
  ctx.beginPath(); ctx.arc(0, -138, 44, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + time * 0.05;
    ctx.fillStyle = i % 2 ? `rgba(74,157,142,${0.55 + glow * 0.4})` : `rgba(165,42,58,${0.55 + glow * 0.4})`;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 26, -138 + Math.sin(a) * 26, 13, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PAL.bone;
  ctx.beginPath(); ctx.arc(0, -138, 10, 0, Math.PI * 2); ctx.fill();
  // Great door, ajar with teal light.
  ctx.fillStyle = '#1c2027';
  roundRect(ctx, -34, -96, 68, 96, 30); ctx.fill();
  ctx.fillStyle = `rgba(127,224,205,${0.35 + glow * 0.3})`;
  ctx.fillRect(-3, -92, 6, 92);
  ctx.restore();
}

export function drawBellTower(ctx, x, y, time, night) {
  ctx.save(); ctx.translate(x, y);
  shadow(ctx, 90, 0.32);
  ctx.fillStyle = '#8d939d';
  ctx.fillRect(-52, -330, 104, 330);
  ctx.fillStyle = '#7c828c';
  for (let i = 0; i < 5; i++) ctx.fillRect(-52, -300 + i * 62, 104, 8);
  ctx.fillStyle = '#2e3138';
  ctx.beginPath();
  ctx.moveTo(-66, -330); ctx.lineTo(0, -448); ctx.lineTo(66, -330);
  ctx.closePath(); ctx.fill();
  // Belfry arch with the great bell, swinging slowly.
  ctx.fillStyle = '#1c2027';
  roundRect(ctx, -34, -322, 68, 86, 30); ctx.fill();
  const swing = Math.sin(time * 0.9) * 0.16;
  ctx.save(); ctx.translate(0, -318); ctx.rotate(swing);
  ctx.fillStyle = PAL.gold;
  ctx.beginPath();
  ctx.moveTo(-24, 58); ctx.quadraticCurveTo(-26, 10, -10, 0);
  ctx.lineTo(10, 0); ctx.quadraticCurveTo(26, 10, 24, 58);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a87c2c';
  ctx.fillRect(-27, 54, 54, 9);
  ctx.beginPath(); ctx.arc(0, 70, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = night > 0.3 ? '#ffca6a' : '#26313c';
  roundRect(ctx, -10, -190, 20, 38, 9); ctx.fill();
  ctx.fillStyle = '#4a3826';
  roundRect(ctx, -16, -58, 32, 58, 14); ctx.fill();
  ctx.restore();
}

export function drawShrine(ctx, x, y, lit, time) {
  ctx.save(); ctx.translate(x, y);
  shadow(ctx, 56, 0.3);
  ctx.fillStyle = '#8d8f96';
  ctx.fillRect(-46, -14, 92, 14);
  ctx.fillRect(-34, -30, 68, 16);
  for (const px of [-30, 30]) { // pillars
    ctx.fillStyle = '#9aa0a8';
    ctx.fillRect(px - 8, -108, 16, 80);
    ctx.fillStyle = '#7c828c';
    ctx.fillRect(px - 12, -116, 24, 10);
  }
  ctx.fillStyle = '#3c4048'; // little roof
  ctx.beginPath();
  ctx.moveTo(-56, -112); ctx.lineTo(0, -158); ctx.lineTo(56, -112); ctx.lineTo(44, -102); ctx.lineTo(-44, -102);
  ctx.closePath(); ctx.fill();
  // Standing stone with carved cross; flame when lit.
  ctx.fillStyle = '#6a6d75';
  roundRect(ctx, -17, -96, 34, 68, 12); ctx.fill();
  ctx.strokeStyle = lit ? PAL.tealBright : '#4e5058';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, -88); ctx.lineTo(0, -52);
  ctx.moveTo(-11, -76); ctx.lineTo(11, -76);
  ctx.stroke();
  if (lit) {
    const flicker = 1 + Math.sin(time * 11 + x) * 0.18;
    const grad = ctx.createRadialGradient(0, -118, 2, 0, -118, 66);
    grad.addColorStop(0, 'rgba(255,190,90,0.85)');
    grad.addColorStop(0.4, 'rgba(255,130,50,0.35)');
    grad.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, -118, 66, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PAL.ember;
    ctx.beginPath();
    ctx.ellipse(0, -118, 9, 17 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.ellipse(0, -112, 4.5, 9 * flicker, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#2e3138';
    ctx.beginPath(); ctx.ellipse(0, -112, 8, 12, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawLabel(ctx, x, y, text, opts = {}) {
  const size = opts.size || 21;
  ctx.font = `700 ${size}px Georgia, 'Times New Roman', serif`;
  const w = ctx.measureText(text).width + 26;
  ctx.fillStyle = 'rgba(12,14,18,0.62)';
  roundRect(ctx, x - w / 2, y - size - 10, w, size + 16, 9); ctx.fill();
  ctx.strokeStyle = opts.color || 'rgba(232,224,208,0.35)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x - w / 2, y - size - 10, w, size + 16, 9); ctx.stroke();
  ctx.fillStyle = opts.color || PAL.bone;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y - size / 2 - 1);
}
