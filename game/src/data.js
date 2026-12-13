// LAST COURSE static data: the 10x6 banquet table, both squads, and the
// sweep schedule that eats two columns every two rounds.
export const COLS = 10;
export const ROWS = 6;

// Terrain legend: . tablecloth, G glass (blocks), P plate (+1 ATK/+1 DEF),
// S spill (costs 2 to enter), K cake (blocks), V void (instant KO).
export const MAP_ROWS = [
  '.G..P..G.V',
  '..P..S..PV',
  '.........V',
  '.S..K..S.V',
  '..P...P..V',
  '.G..S..G.V',
];

// Hazard columns telegraphed during odd rounds; swept into void at the end
// of the following even round. Round 8 is the final clear: everyone loses.
export const SWEEP_PLAN = [
  { hazardFromRound: 1, sweepAtEndOfRound: 2, cols: [7, 8] },
  { hazardFromRound: 3, sweepAtEndOfRound: 4, cols: [5, 6] },
  { hazardFromRound: 5, sweepAtEndOfRound: 6, cols: [3, 4] },
  { hazardFromRound: 7, sweepAtEndOfRound: 8, cols: [0, 1, 2] },
];

export const PLAYER_DEFS = [
  { id: 'tine', name: 'TINE', kind: 'fork', x: 3, y: 2, hp: 16, atk: 6, def: 2, mov: 4, rngMin: 1, rngMax: 2, spd: 8,
    skill: { name: 'SKEWER', cd: 2, power: 6, piercePower: 5, rngMin: 1, rngMax: 2, blurb: 'Pierce 2 tiles: 6 then 5' } },
  { id: 'spoon', name: 'SPOON', kind: 'spoon', x: 1, y: 2, hp: 12, atk: 5, def: 1, mov: 3, rngMin: 2, rngMax: 4, spd: 5,
    skill: { name: 'SPLASH', cd: 2, power: 4, rngMin: 2, rngMax: 4, blurb: 'Lobbed + blast, power 4' } },
  { id: 'salt', name: 'SALT', kind: 'salt', x: 2, y: 3, hp: 12, atk: 4, def: 1, mov: 3, rngMin: 1, rngMax: 3, spd: 4,
    skill: { name: 'SNEEZE', cd: 3, power: 3, rngMin: 1, rngMax: 3, blurb: '+ blast 3, centre stunned' } },
  { id: 'pin', name: 'PIN', kind: 'pin', x: 3, y: 3, hp: 18, atk: 5, def: 3, mov: 3, rngMin: 1, rngMax: 1, spd: 3,
    skill: { name: 'ROLLOUT', cd: 2, power: 3, rngMin: 1, rngMax: 1, blurb: 'Hit 3 + push 2; void = KO' } },
];

export const ENEMY_DEFS = [
  { id: 'wasp', name: 'WASP', kind: 'wasp', x: 7, y: 1, hp: 7, atk: 4, def: 0, mov: 4, rngMin: 1, rngMax: 1, spd: 7, fly: true },
  { id: 'ant1', name: 'ANT', kind: 'ant', x: 4, y: 2, hp: 5, atk: 3, def: 0, mov: 4, rngMin: 1, rngMax: 1, spd: 6 },
  { id: 'ant2', name: 'ANT', kind: 'ant', x: 5, y: 2, hp: 5, atk: 3, def: 0, mov: 4, rngMin: 1, rngMax: 1, spd: 6 },
  { id: 'ant3', name: 'ANT', kind: 'ant', x: 5, y: 4, hp: 5, atk: 3, def: 0, mov: 4, rngMin: 1, rngMax: 1, spd: 6 },
  { id: 'baron', name: 'BARON', kind: 'baron', x: 6, y: 2, hp: 24, atk: 6, def: 2, mov: 3, rngMin: 1, rngMax: 1, spd: 4, pushImmune: true },
  { id: 'beetle', name: 'BEETLE', kind: 'beetle', x: 6, y: 4, hp: 12, atk: 5, def: 2, mov: 2, rngMin: 1, rngMax: 1, spd: 2 },
];

export const COLORS = {
  ink: '#17233b', navy: '#14213d', navy2: '#1d2f52', cream: '#f7ead2',
  moveBlue: '#0086c9', strikeRed: '#d94326', hazard: '#f2a900',
  player: '#0e7c86', enemy: '#b5341f', gold: '#f2a900',
};
