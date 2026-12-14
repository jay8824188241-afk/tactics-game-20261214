// Emberfall Tactics — game state: building a battle, unit lookup, turn bookkeeping.
'use strict';

let nextUnitId = 1;

function makeUnit(cls, name, side, x, y) {
  const c = CLASSES[cls];
  return {
    id: nextUnitId++, cls, name, side, x, y,
    hp: c.hp, maxHp: c.hp, atk: c.atk, def: c.def, move: c.move,
    range: c.range.slice(), acted: false, moved: false, alive: true,
    guard: 0, cooldown: 0, gallop: 0, chargeTiles: 0, flash: 0, lungeX: 0, lungeY: 0,
    drawX: x, drawY: y,
  };
}

// The single mutable game object every other file reads.
const G = {
  levelIndex: 0, level: null, map: [], units: [],
  turn: 1, phase: 'player', // player | enemy | won | lost
  selected: null, reachable: new Map(), targets: [], healTargets: [],
  cursor: { x: 1, y: 4 }, hover: null, busy: false,
  log: [], effects: [], score: 0, kills: 0, startedAt: Date.now(),
  undo: null, bannerUntil: 0, shotMode: null, soundOn: true,
};

function loadLevel(index, keepScore) {
  const level = LEVELS[index];
  G.levelIndex = index;
  G.level = level;
  G.map = level.map.map((row) => row.split(''));
  G.units = [];
  for (const [cls, name, x, y] of level.players) G.units.push(makeUnit(cls, name, 'player', x, y));
  for (const [cls, name, x, y] of level.enemies) G.units.push(makeUnit(cls, name, 'enemy', x, y));
  G.turn = 1;
  G.phase = 'player';
  G.selected = null;
  G.reachable = new Map();
  G.targets = [];
  G.healTargets = [];
  G.effects = [];
  G.undo = null;
  G.busy = false;
  if (!keepScore) { G.score = 0; G.kills = 0; }
  G.log = [];
  pushLog(level.name + ' — ' + level.intro, 'good');
  pushLog('Your phase: click a blue unit. Blue tiles = move, red foes = attack.');
  const first = G.units.find((u) => u.side === 'player');
  G.cursor = { x: first.x, y: first.y };
}

function terrainAt(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return TERRAIN[G.map[y][x]];
}

function unitAt(x, y) {
  return G.units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

function livingUnits(side) {
  return G.units.filter((u) => u.alive && (!side || u.side === side));
}

function pushLog(text, kind) {
  G.log.unshift({ text, kind: kind || '' });
  if (G.log.length > 30) G.log.length = 30;
}

// Turn order strip: player squad first (in roster order), then the Ashen host.
function turnOrder() {
  return livingUnits('player').concat(livingUnits('enemy'));
}

function checkBattleEnd() {
  if (G.phase === 'won' || G.phase === 'lost') return true;
  const boss = G.units.find((u) => u.cls === 'boss');
  if (livingUnits('player').length === 0) {
    G.phase = 'lost';
    showOverlay('defeat');
    return true;
  }
  if (livingUnits('enemy').length === 0 || (boss && !boss.alive)) {
    G.phase = 'won';
    G.score += Math.max(0, 600 - G.turn * 40) + livingUnits('player').length * 100;
    showOverlay('victory');
    playTone('win');
    return true;
  }
  return false;
}

function startPlayerPhase() {
  G.turn += 1;
  G.phase = 'player';
  for (const u of livingUnits('player')) {
    u.acted = false; u.moved = false; u.guard = 0; u.gallop = 0; u.chargeTiles = 0;
    if (u.cooldown > 0) u.cooldown -= 1;
    const t = terrainAt(u.x, u.y);
    if (t && t.heal && u.hp < u.maxHp) {
      const healed = Math.min(t.heal, u.maxHp - u.hp);
      u.hp += healed;
      addFloater(u.x, u.y, '+' + healed, '#7be382');
      pushLog(u.name + ' rests at the wayfort (+' + healed + ' HP).', 'good');
    }
  }
  G.selected = null;
  G.reachable = new Map();
  G.targets = [];
  G.healTargets = [];
  showBanner('Turn ' + G.turn, 'Your phase');
  pushLog('— Turn ' + G.turn + ': your phase. —');
  refreshUI();
}
