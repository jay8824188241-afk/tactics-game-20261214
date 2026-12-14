// Emberfall Tactics — input: mouse clicks/hover, keyboard cursor, action buttons, abilities.
'use strict';

function tileFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor(((event.clientX - rect.left) / rect.width) * BOARD_W / TILE);
  const y = Math.floor((((event.clientY - rect.top) / rect.height) * (HEADER_H + BOARD_H) - HEADER_H) / TILE);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y };
}

// The one click verb, shared by mouse and keyboard Enter.
function activateTile(x, y) {
  if (G.phase !== 'player' || G.busy) return;
  ensureAudio();
  const clicked = unitAt(x, y);
  const sel = G.selected;
  // Strike a highlighted foe.
  if (sel && clicked && clicked.side === 'enemy' && G.targets.includes(clicked)) {
    const attacker = sel;
    resolveAttack(attacker, clicked);
    pushLog(attacker.name + ' has acted.');
    finishUnit(attacker);
    return;
  }
  // Cleric mends a highlighted ally.
  if (sel && sel.cls === 'cleric' && clicked && G.healTargets.includes(clicked)) {
    healUnit(sel, clicked, 11);
    finishUnit(sel);
    return;
  }
  // Move onto a blue tile.
  if (sel && !sel.moved && G.reachable.has(key(x, y)) && !(x === sel.x && y === sel.y)) {
    const node = G.reachable.get(key(x, y));
    G.undo = { unit: sel, x: sel.x, y: sel.y };
    sel.chargeTiles = node.path.length - 1;
    sel.x = x; sel.y = y; sel.moved = true;
    G.cursor = { x, y };
    playTone('move');
    const tile = terrainAt(x, y);
    pushLog(sel.name + ' moves to ' + tile.name.toLowerCase()
      + (tile.def ? ' (+' + tile.def + ' DEF)' : '') + (tile.atk ? ' (+' + tile.atk + ' ATK)' : '')
      + '. Now attack, use an ability, or Wait.');
    refreshSelectionAfterMove(sel);
    return;
  }
  // Select one of your units.
  if (clicked && clicked.side === 'player' && !clicked.acted) {
    playTone('select');
    selectUnit(clicked);
    return;
  }
  if (clicked) { // inspect any unit in the card
    G.cursor = { x, y };
    G.hover = { x, y };
    refreshUI();
    return;
  }
  if (sel && x === sel.x && y === sel.y && !sel.moved) {
    sel.moved = true; // stay put and act from here
    refreshSelectionAfterMove(sel);
  }
}

function useAbility() {
  const u = G.selected;
  if (!u || G.phase !== 'player' || G.busy || u.acted || u.cooldown > 0) return;
  ensureAudio();
  playTone('ability');
  if (u.cls === 'knight') {
    u.guard = 3;
    for (const ally of livingUnits('player')) {
      if (manhattan(u.x, u.y, ally.x, ally.y) <= 1) ally.guard = 3;
    }
    addBurst(u.x, u.y, '#8fd3ff', 18);
    pushLog(u.name + ' raises Shield Wall — nearby allies +3 DEF.', 'good');
  } else if (u.cls === 'archer') {
    const foes = livingUnits('enemy').filter((f) => manhattan(u.x, u.y, f.x, f.y) <= 3);
    if (!foes.length) { pushLog('Arrow Rain: no foe within 3 tiles.'); return; }
    for (const foe of foes) dealDamage(foe, Math.max(1, Math.round(forecast(u, foe).damage * 0.6)), u.name);
    pushLog(u.name + ' looses Arrow Rain on ' + foes.length + ' foe(s).', 'good');
  } else if (u.cls === 'mage') {
    const foes = livingUnits('enemy').filter((f) => manhattan(u.x, u.y, f.x, f.y) <= 1);
    if (!foes.length) { pushLog('Ember Nova: no foe beside ' + u.name + '.'); return; }
    for (const foe of foes) {
      dealDamage(foe, 10, u.name);
      const nx = foe.x + Math.sign(foe.x - u.x), ny = foe.y + Math.sign(foe.y - u.y);
      const t = terrainAt(nx, ny);
      if (foe.alive && t && t.cost !== Infinity && !unitAt(nx, ny)) { foe.x = nx; foe.y = ny; }
    }
    addBurst(u.x, u.y, '#ff9a3c', 26);
    pushLog(u.name + ' detonates Ember Nova!', 'good');
  } else if (u.cls === 'cleric') {
    const allies = livingUnits('player').filter((a) => manhattan(u.x, u.y, a.x, a.y) <= 2 && a.hp < a.maxHp);
    if (!allies.length) { pushLog('Dawn Mend: nobody nearby is hurt.'); return; }
    for (const ally of allies) healUnit(u, ally, 9);
  } else if (u.cls === 'rider') {
    if (u.moved) { pushLog('Gallop must be used before moving.'); return; }
    u.gallop = 3;
    u.cooldown = 3;
    G.reachable = reachableTiles(u);
    pushLog(u.name + ' gallops — +3 movement this turn.', 'good');
    refreshUI();
    return; // gallop does not end the unit's turn
  }
  u.cooldown = 3;
  finishUnit(u);
}

function undoMove() {
  if (!G.undo || G.phase !== 'player' || G.busy) return;
  const { unit, x, y } = G.undo;
  unit.x = x; unit.y = y; unit.moved = false; unit.chargeTiles = 0;
  G.undo = null;
  pushLog(unit.name + ' steps back — move undone.');
  selectUnit(unit);
}

function cycleUnit() {
  const ready = livingUnits('player').filter((u) => !u.acted);
  if (!ready.length) return;
  const idx = G.selected ? ready.indexOf(G.selected) : -1;
  selectUnit(ready[(idx + 1) % ready.length]);
  playTone('select');
}

function bindInput() {
  canvas.addEventListener('mousemove', (event) => {
    const tile = tileFromEvent(event);
    G.hover = tile;
    if (tile) G.cursor = tile;
    refreshUI();
  });
  canvas.addEventListener('click', (event) => {
    const tile = tileFromEvent(event);
    if (tile) activateTile(tile.x, tile.y);
  });
  canvas.addEventListener('contextmenu', (event) => { event.preventDefault(); deselect(); });
  el('btn-end').onclick = () => { ensureAudio(); endPlayerPhase(); };
  el('btn-wait').onclick = () => { if (G.selected) { pushLog(G.selected.name + ' waits.'); finishUnit(G.selected); } };
  el('btn-ability').onclick = useAbility;
  el('btn-undo').onclick = undoMove;
  document.addEventListener('keydown', (event) => {
    const k = event.key.toLowerCase();
    const moves = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
                    arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
    if (moves[k]) {
      event.preventDefault();
      G.cursor = {
        x: Math.max(0, Math.min(COLS - 1, G.cursor.x + moves[k][0])),
        y: Math.max(0, Math.min(ROWS - 1, G.cursor.y + moves[k][1])),
      };
      G.hover = { ...G.cursor };
      refreshUI();
    } else if (k === 'enter' || k === ' ') {
      event.preventDefault();
      activateTile(G.cursor.x, G.cursor.y);
    } else if (k === 'tab') { event.preventDefault(); cycleUnit(); }
    else if (k === 'e') endPlayerPhase();
    else if (k === 'q') useAbility();
    else if (k === 'u') undoMove();
    else if (k === 'escape') deselect();
    else if (k === 'h') showOverlay('help');
    else if (k === 'm') { G.soundOn = !G.soundOn; refreshUI(); }
  });
}
