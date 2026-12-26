// audio.js — procedural WebAudio: wind, distant bells, hoofbeats, staff
// strikes and shrine flames. No audio files, nothing loaded.
let ctx = null;
let master = null;
let muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch { return; }
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startWind();
  scheduleBell();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export const isMuted = () => muted;

function noiseBuffer(seconds = 2) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function startWind() {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(3);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = 420; filter.Q.value = 0.6;
  const gain = ctx.createGain(); gain.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.028;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(); lfo.start();
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type; osc.frequency.value = freq;
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(); osc.stop(ctx.currentTime + dur + 0.05);
}

export function bellToll(big = false) {
  if (!ctx) return;
  const base = big ? 196 : 294;
  tone(base, big ? 4.5 : 3, 'sine', big ? 0.34 : 0.16);
  tone(base * 2.02, 2.4, 'sine', 0.1);
  tone(base * 2.74, 1.4, 'sine', 0.05);
  tone(base * 4.1, 0.7, 'triangle', 0.03);
}

function scheduleBell() {
  setTimeout(() => { bellToll(false); scheduleBell(); }, 26000 + Math.random() * 30000);
}

export const sfx = {
  swing() { tone(720, 0.14, 'triangle', 0.06, 240); },
  hit() { tone(160, 0.16, 'square', 0.1, 70); },
  hurt() { tone(220, 0.22, 'sawtooth', 0.09, 110); },
  pickup() { tone(880, 0.18, 'sine', 0.1); setTimeout(() => tone(1318, 0.24, 'sine', 0.09), 90); },
  shrine() { [392, 494, 587, 784].forEach((f, i) => setTimeout(() => tone(f, 0.9, 'sine', 0.11), i * 160)); },
  quest() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.7, 'triangle', 0.1), i * 130)); },
  whistle() { tone(1560, 0.16, 'sine', 0.08, 1980); setTimeout(() => tone(1560, 0.22, 'sine', 0.08, 2100), 190); },
  hoof() { tone(95, 0.07, 'sine', 0.07, 55); },
  step() { tone(130, 0.05, 'sine', 0.025, 80); },
  talk() { tone(520, 0.09, 'triangle', 0.05, 620); },
  bossRoar() { tone(98, 1.1, 'sawtooth', 0.16, 62); tone(147, 0.9, 'square', 0.07, 88); },
};
