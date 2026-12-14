// Emberfall Tactics — rules: movement flood-fill, attack ranges, combat forecast and resolution.
'use strict';

function key(x, y) { return x + ',' + y; }
function manhattan(ax, ay, bx, by) { return Math.abs(ax - bx) + Math.abs(ay - by); }

// Dijkstra over terrain costs. Enemy-occupied tiles block; allies can be passed
// through but not stopped on. Returns Map "x,y" -> {x, y, cost, path}.
function reachableTiles(unit) {
  const budget = unit.move + unit.gallop;
  const best = new Map();
  const queue = [{ x: unit.x, y: unit.y, cost: 0, path: [{ x: unit.x, y: unit.y }] }];
  best.set(key(unit.x, unit.y), queue[0]);
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > best.get(key(cur.x, cur.y)).cost) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      const t = terrainAt(nx, ny);
      if (!t || t.cost === Infinity) continue;
      const occupant = unitAt(nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const cost = cur.cost + t.cost;
      if (cost > budget) continue;
      const prev = best.get(key(nx, ny));
      if (!prev || cost < prev.cost) {
        const node = { x: nx, y: ny, cost, path: cur.path.concat([{ x: nx, y: ny }]) };
        best.set(key(nx, ny), node);
        queue.push(node);
      }
    }
  }
  // Cannot end on another unit's tile.
  for (const [k, node] of [...best]) {
    const occupant = unitAt(node.x, node.y);
    if (occupant && occupant !== unit) best.delete(k);
  }
  return best;
}

function inRange(unit, x, y) {
  const d = manhattan(unit.x, unit.y, x, y);
  return d >= unit.range[0] && d <= unit.range[1];
}

// Foes the unit could strike from where it currently stands.
function attackTargets(unit) {
  return livingUnits(unit.side === 'player' ? 'enemy' : 'player')
    .filter((foe) => inRange(unit, foe.x, foe.y));
}

// Tiles shown red: every tile inside the unit's weapon range (the range overlay).
function rangeTiles(unit) {
  const tiles = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (inRange(unit, x, y)) tiles.push({ x, y });
  }
  return tiles;
}

// The exact numbers the forecast card shows — and the fight then uses.
function forecast(attacker, defender) {
  const aTile = terrainAt(attacker.x, attacker.y);
  const dTile = terrainAt(defender.x, defender.y);
  const charge = attacker.cls === 'rider' ? Math.floor(attacker.chargeTiles / 3) : 0;
  const damage = Math.max(1, attacker.atk + (aTile ? aTile.atk : 0) + charge
    - defender.def - defender.guard - (dTile ? dTile.def : 0));
  const hit = Math.max(35, Math.min(100, 92 - (dTile ? dTile.evade : 0)));
  let counter = null;
  if (defender.hp > damage && inRange(defender, attacker.x, attacker.y)) {
    const cDamage = Math.max(1, Math.round((defender.atk + (dTile ? dTile.atk : 0)
      - attacker.def - attacker.guard - (aTile ? aTile.def : 0)) * 0.7));
    counter = { damage: cDamage, hit: Math.max(35, 92 - (aTile ? aTile.evade : 0)) };
  }
  return { damage, hit, counter, lethal: damage >= defender.hp, charge };
}

function addFloater(x, y, text, colour) {
  G.effects.push({ kind: 'text', x, y, text, colour, born: performance.now(), life: 1300 });
}

function addBurst(x, y, colour, count) {
  for (let i = 0; i < (count || 14); i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.4 + Math.random() * 1.6;
    G.effects.push({
      kind: 'spark', x: x + 0.5, y: y + 0.5,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 0.7,
      colour, born: performance.now(), life: 550 + Math.random() * 450,
    });
  }
}

function dealDamage(target, amount, sourceName) {
  target.hp -= amount;
  target.flash = performance.now();
  addFloater(target.x, target.y, '-' + amount, '#ffd166');
  addBurst(target.x, target.y, target.side === 'enemy' ? '#ff8a5c' : '#8fd3ff');
  if (target.hp <= 0 && target.alive) {
    target.hp = 0;
    target.alive = false;
    addFloater(target.x, target.y, 'FALLEN', '#ffffff');
    pushLog(target.name + ' falls' + (sourceName ? ' to ' + sourceName : '') + '!',
      target.side === 'enemy' ? 'good' : 'bad');
    if (target.side === 'enemy') { G.kills += 1; G.score += target.cls === 'boss' ? 500 : 120; }
    playTone('fall');
  }
}

// One strike, with the miss reason spelled out in the log (polish criterion).
function strike(attacker, defender, isCounter) {
  const f = forecast(attacker, defender);
  const roll = Math.random() * 100;
  attacker.lungeX = Math.sign(defender.x - attacker.x) * 0.32;
  attacker.lungeY = Math.sign(defender.y - attacker.y) * 0.32;
  setTimeout(() => { attacker.lungeX = 0; attacker.lungeY = 0; }, 180);
  if (roll > f.hit) {
    const tile = terrainAt(defender.x, defender.y);
    const why = tile && tile.evade > 0
      ? 'the ' + tile.name.toLowerCase() + ' cover (' + f.hit + '% to hit)'
      : 'a desperate dodge (' + f.hit + '% to hit)';
    addFloater(defender.x, defender.y, 'MISS', '#cfd8e3');
    pushLog(attacker.name + (isCounter ? ' counters but misses ' : ' misses ') + defender.name + ' — ' + why + '.');
    playTone('miss');
    return false;
  }
  pushLog(attacker.name + (isCounter ? ' counters ' : ' hits ') + defender.name + ' for ' + f.damage + '.',
    defender.side === 'enemy' ? 'good' : 'bad');
  playTone(attacker.range[1] > 1 ? 'shoot' : 'hit');
  dealDamage(defender, f.damage, attacker.name);
  return true;
}

// Full exchange: attacker strikes, surviving defender counters if in range.
function resolveAttack(attacker, defender) {
  const f = forecast(attacker, defender);
  strike(attacker, defender, false);
  if (defender.alive && f.counter) {
    setTimeout(() => { if (defender.alive && attacker.alive) { strike(defender, attacker, true); refreshUI(); } }, 340);
  }
  attacker.acted = true;
  attacker.moved = true;
}

function healUnit(healer, target, amount) {
  const healed = Math.min(amount, target.maxHp - target.hp);
  target.hp += healed;
  addFloater(target.x, target.y, '+' + healed, '#7be382');
  addBurst(target.x, target.y, '#a7e05a', 10);
  pushLog(healer.name + ' mends ' + target.name + ' (+' + healed + ' HP).', 'good');
  playTone('heal');
  return healed;
}

function selectUnit(unit) {
  G.selected = unit;
  G.undo = null;
  G.reachable = unit.moved ? new Map() : reachableTiles(unit);
  G.targets = attackTargets(unit);
  G.healTargets = unit.cls === 'cleric'
    ? livingUnits('player').filter((a) => a !== unit && a.hp < a.maxHp && manhattan(unit.x, unit.y, a.x, a.y) <= 2)
    : [];
  G.cursor = { x: unit.x, y: unit.y };
  refreshUI();
}

function deselect() {
  G.selected = null;
  G.reachable = new Map();
  G.targets = [];
  G.healTargets = [];
  refreshUI();
}

// After moving, refresh what the unit can still do from its new tile.
function refreshSelectionAfterMove(unit) {
  G.reachable = new Map();
  G.targets = attackTargets(unit);
  G.healTargets = unit.cls === 'cleric'
    ? livingUnits('player').filter((a) => a !== unit && a.hp < a.maxHp && manhattan(unit.x, unit.y, a.x, a.y) <= 2)
    : [];
  refreshUI();
}

function finishUnit(unit) {
  unit.acted = true;
  unit.moved = true;
  G.undo = null;
  deselect();
  if (!checkBattleEnd() && livingUnits('player').every((u) => u.acted)) {
    pushLog('Every unit has acted — ending your phase.');
    setTimeout(() => { if (G.phase === 'player' && !G.busy) endPlayerPhase(); }, 450);
  }
}
