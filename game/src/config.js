// Emberfall Tactics — static data: terrain, unit classes and the three campaign maps.
// Every name, map and number here is original to this game.
'use strict';

const COLS = 12;
const ROWS = 9;
const TILE = 72;
const BOARD_W = COLS * TILE; // 864
const BOARD_H = ROWS * TILE; // 648, canvas adds a 72px header strip on top
const HEADER_H = 72;

// Terrain keyed by the map characters below. cost = movement points to enter,
// def = bonus defence, evade = hit-chance penalty for attackers, atk = bonus attack.
const TERRAIN = {
  '.': { name: 'Embergrass', cost: 1, def: 0, evade: 0, atk: 0 },
  'R': { name: 'Old Road', cost: 1, def: 0, evade: 0, atk: 0 },
  'F': { name: 'Cinderwood', cost: 2, def: 2, evade: 15, atk: 0 },
  'H': { name: 'Ashen Hill', cost: 2, def: 1, evade: 10, atk: 2 },
  'T': { name: 'Wayfort', cost: 1, def: 3, evade: 20, atk: 0, heal: 5 },
  '~': { name: 'Glasswater', cost: Infinity, def: 0, evade: 0, atk: 0 },
};

// cls: hp, atk, def, move, range [min,max], ability text, silhouette colour.
const CLASSES = {
  knight:  { label: 'Ember Knight', icon: 'K', hp: 34, atk: 13, def: 7, move: 4, range: [1, 1], colour: '#3f7fbf',
             ability: 'Shield Wall', abilityText: 'Self + adjacent allies gain +3 DEF until your next turn.' },
  archer:  { label: 'Thorn Archer', icon: 'A', hp: 24, atk: 12, def: 3, move: 5, range: [2, 3], colour: '#4d9e57',
             ability: 'Arrow Rain', abilityText: 'Every foe within 3 tiles takes 60% damage. No counter.' },
  mage:    { label: 'Cinder Mage', icon: 'M', hp: 22, atk: 15, def: 2, move: 4, range: [1, 2], colour: '#8a5fc0',
             ability: 'Ember Nova', abilityText: 'All foes beside the mage take 10 damage and are pushed back.' },
  cleric:  { label: 'Dawn Cleric', icon: 'C', hp: 26, atk: 8, def: 4, move: 4, range: [1, 2], colour: '#d9b84a',
             ability: 'Dawn Mend', abilityText: 'Heal self and allies within 2 tiles for 9 HP. Click an ally to heal one.' },
  rider:   { label: 'Ember Rider', icon: 'R', hp: 30, atk: 12, def: 5, move: 7, range: [1, 1], colour: '#c46a2b',
             ability: 'Gallop', abilityText: '+3 movement this turn, before moving. Charge: +1 ATK per 3 tiles ridden.' },
  brute:   { label: 'Ash Brute', icon: 'B', hp: 38, atk: 14, def: 5, move: 4, range: [1, 1], colour: '#a03a30' },
  skirm:   { label: 'Soot Skirmisher', icon: 'S', hp: 24, atk: 11, def: 3, move: 6, range: [1, 1], colour: '#b25a3a' },
  hexer:   { label: 'Gloam Hexer', icon: 'X', hp: 22, atk: 14, def: 2, move: 4, range: [1, 2], colour: '#6e3a7a' },
  spitter: { label: 'Tar Spitter', icon: 'P', hp: 24, atk: 12, def: 3, move: 4, range: [2, 3], colour: '#7a7a35' },
  boss:    { label: 'Vharok, Ashen Warlord', icon: 'V', hp: 56, atk: 17, def: 8, move: 4, range: [1, 1], colour: '#7a1f1f' },
};

// Three hand-made maps. Player squad deploys on the left, the Ashen host on the right.
const LEVELS = [
  {
    name: 'Map 1 · Cinderwood Crossing',
    objective: 'Rout the Ashen raiders at the river crossing.',
    intro: 'Hold the crossing. Forests blunt arrows; the hill rewards whoever takes it first.',
    map: [
      '....FF......',
      '..F....~~.H.',
      '.....F.~~...',
      '.H...RRR..F.',
      '....F.RR....',
      '..F...RR.H..',
      '.....F.~~...',
      '.T...H.~~.F.',
      '....FF......',
    ],
    players: [
      ['knight', 'Bram', 1, 4], ['archer', 'Wren', 1, 2], ['mage', 'Sella', 1, 6],
      ['cleric', 'Odile', 0, 4], ['rider', 'Tam', 2, 7],
    ],
    enemies: [
      ['brute', 'Ghor', 9, 4], ['skirm', 'Pell', 8, 2], ['hexer', 'Mira-of-Ash', 10, 6],
      ['spitter', 'Ugg', 10, 1], ['skirm', 'Fen', 9, 7],
    ],
  },
  {
    name: 'Map 2 · The Sunken Wayfort',
    objective: 'Take the wayfort and break the Ashen line.',
    intro: 'The fort heals whoever holds it. Cross the water at the road bridge — or go around.',
    map: [
      '..F..~~...H.',
      '.....~~..F..',
      '.H...~~.....',
      '....F.RR.T..',
      '..F..RRR....',
      '.....~~..F..',
      '.T...~~.....',
      '....H~~..H..',
      '..F..~~...F.',
    ],
    players: [
      ['knight', 'Bram', 1, 4], ['archer', 'Wren', 0, 2], ['mage', 'Sella', 1, 6],
      ['cleric', 'Odile', 0, 5], ['rider', 'Tam', 2, 3],
    ],
    enemies: [
      ['brute', 'Ghor', 8, 4], ['brute', 'Dunna', 9, 6], ['hexer', 'Mira-of-Ash', 10, 3],
      ['spitter', 'Ugg', 10, 1], ['skirm', 'Pell', 7, 2], ['skirm', 'Fen', 7, 7],
    ],
  },
  {
    name: 'Map 3 · Vharok\'s Ember Throne',
    objective: 'Defeat Vharok, the Ashen Warlord.',
    intro: 'Vharok hits like a falling gate. Soften him at range, then finish him together.',
    map: [
      '.F...HH...F.',
      '....F....H..',
      '..H...TT....',
      '.....F..F...',
      '.R.RRRRRR.T.',
      '.....F..F...',
      '..H...TT....',
      '....F....H..',
      '.F...HH...F.',
    ],
    players: [
      ['knight', 'Bram', 1, 4], ['archer', 'Wren', 1, 2], ['mage', 'Sella', 1, 6],
      ['cleric', 'Odile', 0, 4], ['rider', 'Tam', 2, 7],
    ],
    enemies: [
      ['boss', 'Vharok', 10, 4], ['brute', 'Dunna', 9, 2], ['brute', 'Ghor', 9, 6],
      ['hexer', 'Mira-of-Ash', 11, 1], ['spitter', 'Ugg', 11, 7], ['skirm', 'Fen', 8, 4],
    ],
  },
];
