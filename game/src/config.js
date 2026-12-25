// config.js — world size, palette and tuning constants for ASHEN PILGRIM.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 5600;
export const WORLD_H = 5600;

// Cold-gray ascetic palette: crushed blacks, bone white, blood red, saint teal.
export const PAL = {
  bone: '#e8e0d0', boneDim: '#b8ae9a', ink: '#14161c', panel: 'rgba(16,18,24,0.82)',
  blood: '#a52a3a', bloodBright: '#d64555', teal: '#4a9d8e', tealBright: '#7fe0cd',
  gold: '#d9a441', ember: '#ff9a3c', fog: 'rgba(190,205,215,',
};

// Biome ground colours, two tones each for a hand-painted checker of noise.
export const BIOMES = {
  ash:    { a: '#6d6a63', b: '#5d5a54', name: 'Ashen Fields' },
  pine:   { a: '#44543f', b: '#39483a', name: 'Pinewood of Nails' },
  meadow: { a: '#7a8455', b: '#6b774c', name: 'Pale Meadow' },
  dune:   { a: '#c2a878', b: '#b19868', name: 'Dunes of Salt' },
  snow:   { a: '#dfe6ea', b: '#ccd6dd', name: 'Snowfield of Vows' },
  marsh:  { a: '#4c5a52', b: '#42504a', name: 'Teal Marsh' },
  rock:   { a: '#5c5e66', b: '#4e5058', name: 'Broken Heights' },
  shore:  { a: '#b3a284', b: '#a39172', name: 'Lake Shore' },
};

export const TUNING = {
  walkSpeed: 215, sprintSpeed: 335, horseSpeed: 520, horseGallop: 680,
  playerRadius: 16, attackRange: 86, attackCooldown: 0.38,
  dayLengthSeconds: 420, // one full day/night cycle
};
