// actors.js — character painting: the red-cloaked pilgrim, the horse,
// villagers, the realm's foes and the Warden of the Bell.
import { PAL } from './config.js';
import { roundRect } from './terrain.js';

function groundShadow(ctx, w) {
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(3, 4, w, w * 0.3, 0, 0, Math.PI * 2); ctx.fill();
}

export function drawPilgrim(ctx, x, y, p, time) {
  ctx.save(); ctx.translate(x, y);
  groundShadow(ctx, 24);
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 4 : Math.sin(time * 2) * 1.2;
  ctx.translate(0, -bob);
  ctx.scale(p.facing, 1);
  // Legs in stride.
  ctx.strokeStyle = '#2e3138'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  const stride = p.moving ? Math.sin(p.walkPhase) * 13 : 4;
  ctx.beginPath();
  ctx.moveTo(0, -26); ctx.lineTo(stride, -2);
  ctx.moveTo(0, -26); ctx.lineTo(-stride, -2);
  ctx.stroke();
  // Blood-red cloak, flowing behind.
  const flow = p.moving ? 12 + Math.sin(p.walkPhase * 0.5) * 5 : 6;
  ctx.fillStyle = PAL.blood;
  ctx.beginPath();
  ctx.moveTo(-4, -72);
  ctx.quadraticCurveTo(-26 - flow, -44, -20 - flow, -6);
  ctx.quadraticCurveTo(-6, -14, 4, -8);
  ctx.lineTo(10, -66);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7e1f2d';
  ctx.beginPath();
  ctx.moveTo(-4, -72); ctx.quadraticCurveTo(-18 - flow, -40, -14 - flow, -10);
  ctx.lineTo(-2, -14); ctx.closePath(); ctx.fill();
  // Tunic, belt, satchel.
  ctx.fillStyle = '#d8cdb4';
  roundRect(ctx, -11, -70, 24, 46, 9); ctx.fill();
  ctx.fillStyle = '#4a3826';
  ctx.fillRect(-11, -38, 24, 7);
  ctx.fillStyle = PAL.gold;
  ctx.fillRect(0, -37, 7, 5);
  ctx.fillStyle = '#6b5136';
  roundRect(ctx, -19, -34, 13, 16, 3); ctx.fill();
  // Arm + pilgrim staff; swing arc while attacking.
  const swing = p.attackT > 0 ? Math.sin((0.32 - p.attackT) / 0.32 * Math.PI) : 0;
  ctx.strokeStyle = '#d8cdb4'; ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(8, -62);
  ctx.lineTo(20 + swing * 16, -44 - swing * 26);
  ctx.stroke();
  ctx.save();
  ctx.translate(20 + swing * 16, -44 - swing * 26);
  ctx.rotate(-0.5 + swing * 1.9);
  ctx.strokeStyle = '#5d4630'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(0, -58); ctx.stroke();
  ctx.strokeStyle = PAL.tealBright; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -72); ctx.lineTo(0, -54);
  ctx.moveTo(-8, -65); ctx.lineTo(8, -65);
  ctx.stroke();
  ctx.restore();
  if (swing > 0.15) { // slash arc
    ctx.strokeStyle = `rgba(127,224,205,${swing * 0.75})`;
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(14, -48, 52, -1.5, 0.5); ctx.stroke();
  }
  // Hooded head with bone-white mask.
  ctx.fillStyle = '#8e2434';
  ctx.beginPath(); ctx.arc(2, -82, 16, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-12, -88); ctx.lineTo(4, -108); ctx.lineTo(16, -86);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PAL.bone;
  ctx.beginPath(); ctx.ellipse(7, -80, 9, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14161c';
  ctx.beginPath(); ctx.arc(10, -83, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(8, -72, 6, 2);
  ctx.restore();
}

export function drawHorse(ctx, x, y, h, time, mounted) {
  ctx.save(); ctx.translate(x, y);
  groundShadow(ctx, 52);
  const gallop = h.moving ? Math.sin(h.walkPhase) : 0;
  ctx.translate(0, h.moving ? -Math.abs(gallop) * 5 : 0);
  ctx.scale(h.facing, 1);
  // Legs.
  ctx.strokeStyle = '#3a332c'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  const legs = [[-34, gallop * 22], [-26, -gallop * 22], [32, -gallop * 22], [40, gallop * 22]];
  for (const [lx, off] of legs) {
    ctx.beginPath();
    ctx.moveTo(lx, -44);
    ctx.lineTo(lx + off, -4);
    ctx.stroke();
  }
  // Tail and mane in ash gray.
  ctx.strokeStyle = '#8d8f96'; ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-52, -78);
  ctx.quadraticCurveTo(-74, -52, -66 + gallop * 6, -16);
  ctx.stroke();
  // Body.
  ctx.fillStyle = '#57493c';
  ctx.beginPath(); ctx.ellipse(0, -66, 56, 27, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#66564a';
  ctx.beginPath(); ctx.ellipse(-4, -74, 48, 20, 0, 0, Math.PI * 2); ctx.fill();
  // Neck and head.
  ctx.fillStyle = '#57493c';
  ctx.beginPath();
  ctx.moveTo(34, -84); ctx.lineTo(72, -118); ctx.lineTo(88, -104); ctx.lineTo(52, -58);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(84, -106, 24, 13, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a332c';
  ctx.beginPath(); ctx.arc(96, -98, 3.4, 0, Math.PI * 2); ctx.fill(); // nostril
  ctx.fillStyle = '#14161c';
  ctx.beginPath(); ctx.arc(78, -112, 3.2, 0, Math.PI * 2); ctx.fill(); // eye
  ctx.fillStyle = '#57493c'; // ears
  ctx.beginPath();
  ctx.moveTo(62, -124); ctx.lineTo(66, -140); ctx.lineTo(74, -126);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8d8f96'; ctx.lineWidth = 9; // mane
  ctx.beginPath();
  ctx.moveTo(66, -126);
  ctx.quadraticCurveTo(44, -100, 38, -72);
  ctx.stroke();
  // Saddle blanket in pilgrim red with teal trim; saddle on top.
  ctx.fillStyle = PAL.blood;
  roundRect(ctx, -26, -92, 52, 34, 6); ctx.fill();
  ctx.strokeStyle = PAL.teal; ctx.lineWidth = 3;
  roundRect(ctx, -26, -92, 52, 34, 6); ctx.stroke();
  ctx.fillStyle = '#4a3826';
  roundRect(ctx, -18, -100, 38, 14, 6); ctx.fill();
  if (!mounted) { // reins hanging, waiting
    ctx.strokeStyle = '#2e2419'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(80, -102); ctx.quadraticCurveTo(52, -78, 22, -88);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawVillager(ctx, x, y, npc, time) {
  ctx.save(); ctx.translate(x, y);
  groundShadow(ctx, 20);
  const bob = npc.moving ? Math.abs(Math.sin(npc.walkPhase)) * 3 : 0;
  ctx.translate(0, -bob);
  ctx.scale(npc.facing, 1);
  ctx.strokeStyle = '#33363e'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  const stride = npc.moving ? Math.sin(npc.walkPhase) * 10 : 3;
  ctx.beginPath();
  ctx.moveTo(0, -22); ctx.lineTo(stride, -2);
  ctx.moveTo(0, -22); ctx.lineTo(-stride, -2);
  ctx.stroke();
  ctx.fillStyle = npc.color;
  roundRect(ctx, -12, -62, 25, 44, 10); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(-12, -62, 25, 7);
  ctx.strokeStyle = npc.color; ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(9, -54); ctx.lineTo(17, -32 + Math.sin(time * 2 + npc.walkPhase) * 3);
  ctx.stroke();
  ctx.fillStyle = '#d9b48f';
  ctx.beginPath(); ctx.arc(2, -74, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a3826'; // cap
  ctx.beginPath(); ctx.arc(2, -78, 12.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-11, -80, 27, 4);
  ctx.fillStyle = '#14161c';
  ctx.beginPath(); ctx.arc(7, -73, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawFoe(ctx, x, y, foe, time) {
  ctx.save(); ctx.translate(x, y);
  if (foe.hurtT > 0) ctx.translate((Math.random() - 0.5) * 6, 0);
  groundShadow(ctx, foe.kind === 'warden' ? 62 : 26);
  ctx.scale(foe.facing, 1);
  const flash = foe.hurtT > 0.12;
  const body = flash ? '#f2e8da' : foe.color;
  const bob = foe.moving ? Math.abs(Math.sin(foe.walkPhase)) * 4 : Math.sin(time * 2.4 + foe.homeX) * 1.6;
  ctx.translate(0, -bob);

  if (foe.kind === 'wolf' || foe.kind === 'scorpion') {
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(0, -26, 34, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = body; ctx.lineWidth = 7; ctx.lineCap = 'round';
    const g = foe.moving ? Math.sin(foe.walkPhase) * 12 : 0;
    for (const [lx, off] of [[-22, g], [-14, -g], [18, -g], [26, g]]) {
      ctx.beginPath(); ctx.moveTo(lx, -16); ctx.lineTo(lx + off, -2); ctx.stroke();
    }
    if (foe.kind === 'wolf') {
      ctx.beginPath(); ctx.ellipse(36, -38, 17, 12, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(26, -50); ctx.lineTo(30, -64); ctx.lineTo(38, -50);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = body; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(-32, -34); ctx.quadraticCurveTo(-52, -26, -56, -8); ctx.stroke();
      ctx.fillStyle = PAL.bloodBright;
      ctx.beginPath(); ctx.arc(42, -40, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PAL.bone; // fangs
      ctx.beginPath();
      ctx.moveTo(48, -30); ctx.lineTo(52, -30); ctx.lineTo(50, -22);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.strokeStyle = body; ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-30, -34); ctx.quadraticCurveTo(-58, -62, -38, -86);
      ctx.stroke();
      ctx.fillStyle = PAL.blood;
      ctx.beginPath(); ctx.arc(-36, -88, 7, 0, Math.PI * 2); ctx.fill();
      for (const s of [-1, 1]) { // claws
        ctx.fillStyle = body;
        ctx.beginPath(); ctx.ellipse(38, -22 + s * 12, 15, 9, s * 0.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#14161c';
      ctx.beginPath(); ctx.arc(28, -36, 3, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    const big = foe.kind === 'warden' ? 1.9 : 1;
    ctx.scale(big, big);
    // Tattered robe.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-16, 0); ctx.lineTo(-11, -64); ctx.quadraticCurveTo(0, -76, 11, -64);
    ctx.lineTo(17, 0); ctx.lineTo(8, -8); ctx.lineTo(0, 0); ctx.lineTo(-8, -8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(-3, -64, 6, 58);
    // Arms with claws / great bell-hammer for the Warden.
    const reach = foe.attackT > 0 ? 16 : 0;
    ctx.strokeStyle = body; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(9, -56); ctx.lineTo(26 + reach, -34 - reach * 0.6);
    ctx.moveTo(-9, -56); ctx.lineTo(-22, -30);
    ctx.stroke();
    if (foe.kind === 'warden') {
      ctx.save();
      ctx.translate(26 + reach, -34 - reach * 0.6);
      ctx.rotate(-0.7 + (foe.attackT > 0 ? 1.2 : Math.sin(time * 1.8) * 0.12));
      ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(0, -44); ctx.stroke();
      ctx.fillStyle = PAL.gold; // bell head
      ctx.beginPath();
      ctx.moveTo(-17, -44); ctx.quadraticCurveTo(-18, -72, 0, -76);
      ctx.quadraticCurveTo(18, -72, 17, -44);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#a87c2c';
      ctx.fillRect(-19, -46, 38, 7);
      ctx.restore();
      // Horned crown-helm.
      ctx.fillStyle = '#1e2127';
      ctx.beginPath(); ctx.arc(0, -78, 17, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = PAL.bone; ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-14, -88); ctx.quadraticCurveTo(-34, -104, -30, -126);
      ctx.moveTo(14, -88); ctx.quadraticCurveTo(34, -104, 30, -126);
      ctx.stroke();
      ctx.fillStyle = PAL.bloodBright;
      ctx.beginPath();
      ctx.arc(-6, -78, 3.4, 0, Math.PI * 2);
      ctx.arc(7, -78, 3.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = foe.kind === 'wraith' ? 'rgba(230,240,246,0.92)' : '#c9bda6';
      ctx.beginPath(); ctx.ellipse(2, -72, 11, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#14161c';
      ctx.beginPath();
      ctx.arc(-2, -74, 2.6, 0, Math.PI * 2);
      ctx.arc(7, -74, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(0, -62, 7, 3);
      if (foe.kind === 'cultist') {
        ctx.fillStyle = PAL.blood;
        ctx.beginPath();
        ctx.moveTo(-13, -80); ctx.lineTo(2, -102); ctx.lineTo(15, -79);
        ctx.closePath(); ctx.fill();
      }
    }
  }
  ctx.restore();

  // Health bar when wounded or aggro.
  if (!foe.dead && (foe.hp < foe.maxHp || foe.state === 'chase')) {
    const w = foe.kind === 'warden' ? 150 : 56;
    const top = foe.kind === 'warden' ? 268 : 104;
    ctx.fillStyle = 'rgba(10,12,16,0.72)';
    roundRect(ctx, x - w / 2 - 2, y - top - 2, w + 4, 11, 5); ctx.fill();
    ctx.fillStyle = foe.kind === 'warden' ? PAL.bloodBright : '#c8543f';
    roundRect(ctx, x - w / 2, y - top, w * Math.max(0, foe.hp / foe.maxHp), 7, 3); ctx.fill();
  }
}
