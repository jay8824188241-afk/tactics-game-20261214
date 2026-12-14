// Emberfall Tactics — sidebar UI: turn order, unit card, damage forecast, log, overlays.
'use strict';

const el = (id) => document.getElementById(id);

function unitCardHTML(u) {
  const c = CLASSES[u.cls];
  const tile = terrainAt(u.x, u.y);
  const frac = Math.round((u.hp / u.maxHp) * 100);
  const state = u.side === 'enemy' ? 'Ashen host'
    : u.acted ? 'Done this turn' : u.moved ? 'Moved — attack, ability or Wait' : 'Ready';
  const ability = c.ability
    ? '<div class="ability-line">✦ ' + c.ability + (u.cooldown > 0 ? ' (ready in ' + u.cooldown + ')' : ' — ready')
      + ': ' + c.abilityText + '</div>'
    : '';
  return '<h2>' + u.name + '</h2><div class="cls">' + c.label + ' · ' + state
    + (tile ? ' · on ' + tile.name : '') + '</div>'
    + '<div class="hpbar' + (frac <= 35 ? ' low' : '') + '"><i style="width:' + frac + '%"></i></div>'
    + '<div class="stats"><span>HP <b>' + u.hp + '/' + u.maxHp + '</b></span>'
    + '<span>ATK <b>' + u.atk + '</b></span><span>DEF <b>' + (u.def + u.guard) + '</b></span>'
    + '<span>MOV <b>' + (u.move + u.gallop) + '</b></span>'
    + '<span>RNG <b>' + (u.range[0] === u.range[1] ? u.range[0] : u.range[0] + '–' + u.range[1]) + '</b></span></div>'
    + ability;
}

function refreshUI() {
  el('objective').textContent = G.level.objective;
  el('turn-label').textContent = 'Turn ' + G.turn + ' · ' + G.level.name.split('·')[0].trim();
  const phase = el('phase-label');
  phase.textContent = G.phase === 'enemy' ? 'Ashen phase…' : G.phase === 'won' ? 'Victory!'
    : G.phase === 'lost' ? 'Defeat' : 'Your phase';
  phase.className = G.phase === 'enemy' ? 'enemy' : '';
  // Turn-order chips: squad then foes, dimmed once acted, ringed when selected/active.
  el('turn-order').innerHTML = turnOrder().map((u) => {
    const acted = u.side === 'player' ? u.acted : G.phase !== 'enemy';
    const cls = 'chip' + (u.side === 'enemy' ? ' enemy' : '') + (acted && G.phase === 'player' && u.side === 'player' ? ' acted' : '')
      + (u === G.selected ? ' current' : '');
    return '<span class="' + cls + '" title="' + u.name + ' — ' + CLASSES[u.cls].label + ' (HP ' + u.hp + ')">'
      + CLASSES[u.cls].icon + '</span>';
  }).join('');
  const shown = G.selected || (G.hover && unitAt(G.hover.x, G.hover.y))
    || livingUnits('player').find((u) => !u.acted) || livingUnits('player')[0];
  el('unit-card').innerHTML = shown ? unitCardHTML(shown)
    : '<h2>No unit</h2><div class="cls">Click a blue unit to command it.</div>';
  refreshForecast();
  const sel = G.selected;
  const canAct = sel && G.phase === 'player' && !G.busy && !sel.acted;
  el('btn-ability').disabled = !canAct || sel.cooldown > 0;
  el('btn-ability').textContent = sel && CLASSES[sel.cls].ability
    ? '✦ ' + CLASSES[sel.cls].ability + (sel.cooldown > 0 ? ' (' + sel.cooldown + ')' : '') : 'Ability';
  el('btn-wait').disabled = !canAct;
  el('btn-undo').disabled = !(canAct && G.undo);
  el('btn-end').disabled = G.phase !== 'player' || G.busy;
  el('log').innerHTML = G.log.slice(0, 7)
    .map((entry) => '<div class="' + entry.kind + '">' + entry.text + '</div>').join('');
  el('score-line').textContent = 'Score ' + G.score + ' · Foes felled ' + G.kills
    + ' · Sound ' + (G.soundOn ? 'on (M)' : 'off (M)');
  el('status').textContent = G.log.length ? G.log[0].text : '';
}

// Damage preview card: shown when hovering a foe the selected unit can strike.
function refreshForecast() {
  const box = el('forecast');
  const sel = G.selected;
  const foe = G.hover ? unitAt(G.hover.x, G.hover.y) : null;
  if (!sel || !foe || foe.side !== 'enemy' || !G.targets.includes(foe)) {
    box.className = 'hidden';
    box.innerHTML = '';
    return;
  }
  const f = forecast(sel, foe);
  const tile = terrainAt(foe.x, foe.y);
  box.className = '';
  box.innerHTML = '<h3>⚔ ' + sel.name + ' → ' + foe.name + '</h3>'
    + '<span class="big">' + f.damage + ' dmg</span> · ' + f.hit + '% hit'
    + (f.lethal ? ' · <b>LETHAL</b>' : ' · foe left at ' + (foe.hp - f.damage) + ' HP')
    + (tile && tile.def ? '<br>' + tile.name + ' gives +' + tile.def + ' DEF' + (tile.evade ? ', ' + tile.evade + '% evade' : '') : '')
    + (f.charge ? '<br>Charge bonus +' + f.charge + ' ATK' : '')
    + (f.counter ? '<br>Counter: ' + f.counter.damage + ' dmg at ' + f.counter.hit + '%'
        : '<br>No counter — out of their reach')
    + '<br><i>Click the foe to strike.</i>';
}

let bannerTimer = null;
function showBanner(main, sub) {
  const banner = el('banner');
  banner.innerHTML = main + (sub ? '<small>' + sub + '</small>' : '');
  banner.className = '';
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { banner.className = 'hidden'; }, G.shotMode ? 60000 : 1250);
}

function showOverlay(kind) {
  const overlay = el('overlay');
  if (kind === 'help') {
    overlay.innerHTML = '<div class="card"><h2>How to play</h2><p>'
      + 'Click a <b style="color:#8fd3ff">blue unit</b>, then a blue tile to move. '
      + 'Red tiles are its weapon range — hover a foe for the exact damage forecast, click to strike. '
      + 'Forests and forts protect; hills hit harder; water blocks. Each unit moves and acts once per turn, '
      + 'then the Ashen host answers. Abilities recharge over 3 turns. Win all 3 maps!<br><br>'
      + 'Keyboard: arrows/WASD move the cursor, Enter selects/confirms, Tab cycles units, '
      + 'Q ability, U undo move, E end turn, M sound.</p>'
      + '<button id="ov-close" type="button">Back to battle</button></div>';
  } else if (kind === 'victory') {
    const last = G.levelIndex >= LEVELS.length - 1;
    overlay.innerHTML = '<div class="card"><h2>' + (last ? '🏆 CAMPAIGN WON' : '⚔ VICTORY') + '</h2><p>'
      + (last ? 'Vharok falls and the ember road is free again. '
              : G.level.name + ' is yours. ')
      + 'Cleared in ' + G.turn + ' turns with ' + livingUnits('player').length + ' of your squad standing.<br>'
      + 'Score <b>' + G.score + '</b> · Foes felled ' + G.kills + '</p>'
      + (last ? '<button id="ov-restart" type="button">Play the campaign again</button>'
              : '<button id="ov-next" type="button">Next map →</button>'
                + '<button id="ov-restart" type="button">Restart campaign</button>')
      + '</div>';
  } else if (kind === 'defeat') {
    overlay.innerHTML = '<div class="card"><h2>💀 DEFEAT</h2><p>Your squad has fallen on '
      + G.level.name + ' after ' + G.turn + ' turns. Use forests and forts for cover, '
      + 'let the archer and mage soften brutes, and keep Odile behind the line.</p>'
      + '<button id="ov-retry" type="button">Retry this map</button>'
      + '<button id="ov-restart" type="button">Restart campaign</button></div>';
  }
  overlay.className = '';
  const close = el('ov-close');
  if (close) close.onclick = () => { overlay.className = 'hidden'; };
  const next = el('ov-next');
  if (next) next.onclick = () => { overlay.className = 'hidden'; loadLevel(G.levelIndex + 1, true); beginLevel(); };
  const retry = el('ov-retry');
  if (retry) retry.onclick = () => { overlay.className = 'hidden'; loadLevel(G.levelIndex, true); beginLevel(); };
  const restart = el('ov-restart');
  if (restart) restart.onclick = () => { overlay.className = 'hidden'; loadLevel(0, false); beginLevel(); };
  refreshUI();
}

function beginLevel() {
  showBanner(G.level.name.split('·')[1].trim(), G.level.objective);
  const first = livingUnits('player').find((u) => !u.acted);
  if (first) selectUnit(first);
  refreshUI();
}
