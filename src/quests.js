// quests.js — the pilgrimage: a seven-step quest chain, villager dialogue
// and the objective text the tracker and map route both read.
import { landmark } from './world-gen.js';

export const QUEST_STEPS = [
  { id: 'elder',   title: 'Speak with Elder Maren',        target: 'village',
    detail: 'Emberfall Village — the road begins with a borrowed breath.' },
  { id: 'shrine1', title: 'Light the Shrine of Pine',      target: 'shrine1',
    detail: 'Ride north-west through the Pinewood of Nails. Press E at the shrine.' },
  { id: 'shrine2', title: 'Light the Shrine of Salt',      target: 'shrine2',
    detail: 'Cross by the Lake of Mirrors to the Dunes of Salt.' },
  { id: 'shrine3', title: 'Light the Shrine of Snow',      target: 'shrine3',
    detail: 'Take the north road from Crossroads Inn into the Snowfield of Vows.' },
  { id: 'bell',    title: 'Ring the Bell Tower',           target: 'bell',
    detail: 'Three flames lit. Ring the great bell so the chapel door unseals.' },
  { id: 'warden',  title: 'Face the Warden of the Bell',   target: 'chapel',
    detail: 'The Ruined Chapel, north-east. End the tolling. Click / J to strike.' },
  { id: 'dawn',    title: 'Return the Borrowed Breath',    target: 'village',
    detail: 'Carry the dawn back to Elder Maren in Emberfall Village.' },
];

export function currentObjective(state) {
  if (state.questDone) return null;
  const step = QUEST_STEPS[state.questStep];
  const lm = landmark(step.target);
  return { ...step, x: lm.x, y: lm.y, landmarkName: lm.name,
           index: state.questStep + 1, total: QUEST_STEPS.length };
}

export const DIALOGUE = {
  elder: [
    ['Elder Maren', 'Pilgrim. You wear the red of the road, so hear the village plainly: our breath was borrowed a hundred years ago, and the Warden of the Bell still collects.'],
    ['Elder Maren', 'Light the three road shrines — Pine, Salt and Snow — then ring the Bell Tower. The chapel door will unseal, and what waits inside can finally be faced.'],
    ['Elder Maren', 'Your horse waits by the well. F whistles her to you, E mounts. Follow the teal route on your map, and mind the husks after dark.'],
  ],
  elderDone: [
    ['Elder Maren', 'The bell is silent and the ash falls soft. You returned our borrowed breath, pilgrim. Emberfall breathes free — and so, at last, do you.'],
  ],
  smith: [
    ['Smith Corv', 'Staff, cloak, stubborn look. You will do. Strike with a click or J; hold Shift to sprint, but watch your stamina, eh?'],
    ['Smith Corv', 'Wolves in the pinewood, scorpions in the salt, wraiths in the snow. Every road here bites something.'],
  ],
  child: [
    ['Little Wren', 'I counted twenty-six teal relics scattered on the roads! Grown-ups walk past them. I would not.'],
    ['Little Wren', 'When you ring the big bell, ring it twice. Once for the village. Once for me.'],
  ],
  innkeep: [
    ['Innkeeper Sella', 'Crossroads Inn, last warm roof before every bad idea in the realm. Rest here a moment — your wounds close faster near my hearth.'],
    ['Innkeeper Sella', 'North road to the snow, east road to the bell, south-east to the lake. Choose your route; the map (M) remembers the rest.'],
  ],
  hermit: [
    ['Hermit of Heights', 'I climbed up here to be left alone, and the view followed me. Fine. A gift: the high road from Snow Shrine runs straight to the chapel.'],
    ['Hermit of Heights', 'The Warden swings his bell-hammer in wide arcs. Strike, step away, strike again. Patience is a weapon too.'],
  ],
  fisher: [
    ['Fisher Ansel', 'Lake of Mirrors. On still mornings it shows the chapel twice — once in the sky, once drowned. I fish the drowned one.'],
    ['Fisher Ansel', 'Herbs on the shore mend wounds. Walk over them; your satchel does the rest.'],
  ],
  saltwife: [
    ['Salt-Wife Odile', 'Salt keeps what the ash would take. The shrine stands north of my camp — light it and the dunes will let you pass kindly.'],
    ['Salt-Wife Odile', 'Scorpions bury themselves by the road. If the sand ticks, move.'],
  ],
};

export function dialogueFor(npcId, state) {
  if (npcId === 'elder' && state.questDone) return DIALOGUE.elderDone;
  return DIALOGUE[npcId] || [['Villager', 'Safe roads, pilgrim.']];
}
