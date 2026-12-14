// Emberfall Tactics — the Ashen host's brain: each foe picks the tile + target
// that deals the most expected damage for the least risk, preferring kills and cover.
'use strict';

function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, G.shotMode ? 0 : ms)); }

// Score one (destination, target) plan for an enemy unit.
function planScore(enemy, dest, target) {
  const from = { x: enemy.x, y: enemy.y };
  enemy.x = dest.x; enemy.y = dest.y;
  const f = forecast(enemy, target);
  enemy.x = from.x; enemy.y = from.y;
  let score = f.damage * (f.hit / 100) * 10;
  if (f.lethal) score += 260;                       // finish wounded units
  if (target.cls === 'cleric' || target.cls === 'mage') score += 26; // hunt the soft back line
  if (f.counter) score -= f.counter.damage * (f.counter.hit / 100) * 6;
  const tile = terrainAt(dest.x, dest.y);
  if (tile) score += tile.def * 7 + tile.evade * 0.5; // end the move in cover
  score -= dest.cost * 0.6;
  return score;
}

function planEnemyTurn(enemy) {
  const reach = reachableTiles(enemy);
  let best = null;
  for (const dest of reach.values()) {
    for (const target of livingUnits('player')) {
      const d = manhattan(dest.x, dest.y, target.x, target.y);
      if (d < enemy.range[0] || d > enemy.range[1]) continue;
      const score = planScore(enemy, dest, target);
      if (!best || score > best.score) best = { dest, target, score };
    }
  }
  if (best) return best;
  // No shot available: advance on the nearest player, ending in the best cover.
  let bestAdvance = null;
  for (const dest of reach.values()) {
    const nearest = Math.min(...livingUnits('player').map((p) => manhattan(dest.x, dest.y, p.x, p.y)));
    const tile = terrainAt(dest.x, dest.y);
    const score = -nearest * 12 + (tile ? tile.def * 5 + tile.evade * 0.4 : 0) - dest.cost;
    if (!bestAdvance || score > bestAdvance.score) bestAdvance = { dest, target: null, score };
  }
  return bestAdvance;
}

async function runEnemyPhase() {
  G.phase = 'enemy';
  G.selected = null;
  G.reachable = new Map();
  G.targets = [];
  showBanner('Ashen Phase', 'The enemy host moves…');
  playTone('turn');
  refreshUI();
  await sleep(750);
  for (const enemy of livingUnits('enemy')) {
    if (!enemy.alive || G.phase !== 'enemy') continue;
    if (livingUnits('player').length === 0) break;
    const plan = planEnemyTurn(enemy);
    if (!plan) continue;
    G.cursor = { x: enemy.x, y: enemy.y };
    refreshUI();
    await sleep(260);
    if (plan.dest.x !== enemy.x || plan.dest.y !== enemy.y) {
      enemy.x = plan.dest.x;
      enemy.y = plan.dest.y;
      playTone('move');
      await sleep(430); // let the glide animation land
    }
    if (plan.target && plan.target.alive && inRange(enemy, plan.target.x, plan.target.y)) {
      resolveAttack(enemy, plan.target);
      refreshUI();
      await sleep(620);
    }
    enemy.acted = true;
    refreshUI();
    if (checkBattleEnd()) return;
  }
  if (checkBattleEnd()) return;
  G.busy = false;
  startPlayerPhase();
}

function endPlayerPhase() {
  if (G.phase !== 'player' || G.busy) return;
  G.busy = true;
  deselect();
  runEnemyPhase();
}
