// Emberfall Tactics — entry point: start the campaign, or stage a screenshot scene.
// ?shot=cover|forecast|fort|victory arranges a real mid-battle state of the game
// itself (same code paths a player reaches) so screenshots show true gameplay.
'use strict';

function stageShot(name) {
  G.shotMode = name;
  G.soundOn = false;
  const byName = (n) => G.units.find((u) => u.name === n);
  if (name === 'cover' || name === 'forecast') {
    // Turn 2 at the crossing: squad advanced, archer lining up a shot on the brute.
    G.turn = 2;
    const bram = byName('Bram'); bram.x = 4; bram.y = 4; bram.hp = 29;
    const wren = byName('Wren'); wren.x = 5; wren.y = 2;
    const sella = byName('Sella'); sella.x = 4; sella.y = 6; sella.acted = true; sella.moved = true;
    const odile = byName('Odile'); odile.x = 3; odile.y = 4;
    const tam = byName('Tam'); tam.x = 5; tam.y = 7;
    const ghor = byName('Ghor'); ghor.x = 8; ghor.y = 3; ghor.hp = 27;
    const pell = byName('Pell'); pell.x = 7; pell.y = 5; pell.hp = 15;
    const mira = byName('Mira-of-Ash'); mira.x = 9; mira.y = 6;
    for (const u of G.units) { u.drawX = u.x; u.drawY = u.y; }
    G.log = [];
    pushLog('Sella singes Pell for 9 — the cinderwood cover kept it from being worse.', 'good');
    pushLog('— Turn 2: your phase. —');
    pushLog('Wren draws on Ghor. Hover shows the forecast; click to loose.');
    if (name === 'cover') {
      selectUnit(bram); // blue move flood + red range around the knight
      G.hover = { x: 6, y: 4 };
      G.cursor = { x: 6, y: 4 };
      addFloater(7, 5, '-9', '#ffd166');
    } else {
      wren.x = 6; wren.y = 3; wren.drawX = 6; wren.drawY = 3; wren.moved = true;
      selectUnit(wren);
      G.hover = { x: ghor.x, y: ghor.y };
      G.cursor = { x: ghor.x, y: ghor.y };
      addFloater(ghor.x, ghor.y, '-11', '#ffd166');
      addBurst(ghor.x, ghor.y, '#ff8a5c', 12);
    }
    refreshUI();
  } else if (name === 'fort') {
    loadLevel(1, false);
    G.shotMode = name;
    G.turn = 3;
    const bram = byName('Bram'); bram.x = 9; bram.y = 3; bram.hp = 24; bram.guard = 3;
    const wren = byName('Wren'); wren.x = 6; wren.y = 3;
    const sella = byName('Sella'); sella.x = 8; sella.y = 5;
    const odile = byName('Odile'); odile.x = 6; odile.y = 4; odile.hp = 19;
    const tam = byName('Tam'); tam.x = 8; tam.y = 6; tam.acted = true; tam.moved = true;
    const ghor = byName('Ghor'); ghor.x = 9; ghor.y = 4; ghor.hp = 18;
    const dunna = byName('Dunna'); dunna.x = 10; dunna.y = 6; dunna.hp = 31;
    const mira = byName('Mira-of-Ash'); mira.x = 10; mira.y = 2;
    for (const u of G.units) { u.drawX = u.x; u.drawY = u.y; }
    G.log = [];
    pushLog('Bram holds the wayfort under Shield Wall (+3 DEF, heals each turn).', 'good');
    pushLog('— Turn 3: your phase. —');
    selectUnit(sella);
    G.hover = { x: ghor.x, y: ghor.y };
    G.cursor = { x: ghor.x, y: ghor.y };
    refreshUI();
  } else if (name === 'victory') {
    loadLevel(2, false);
    G.shotMode = name;
    G.turn = 6;
    G.score = 1840;
    G.kills = 16;
    const bram = byName('Bram'); bram.x = 8; bram.y = 4; bram.hp = 21;
    const wren = byName('Wren'); wren.x = 7; wren.y = 2; wren.hp = 18;
    const sella = byName('Sella'); sella.x = 7; sella.y = 6; sella.hp = 22;
    const odile = byName('Odile'); odile.x = 6; odile.y = 4;
    const tam = byName('Tam'); tam.x = 9; tam.y = 5; tam.hp = 14;
    for (const u of livingUnits('enemy')) { u.alive = false; u.hp = 0; }
    for (const u of G.units) { u.drawX = u.x; u.drawY = u.y; }
    G.log = [];
    pushLog('Vharok falls to Tam\'s charge!', 'good');
    G.phase = 'won';
    showOverlay('victory');
    refreshUI();
  }
}

function startGame() {
  const params = new URLSearchParams(location.search);
  loadLevel(0, false);
  bindInput();
  const shot = params.get('shot');
  if (shot) stageShot(shot);
  else beginLevel();
  refreshUI();
  requestAnimationFrame(render);
}

startGame();
