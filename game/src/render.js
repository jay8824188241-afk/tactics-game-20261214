// Emberfall Tactics — canvas rendering: terrain, range overlays, unit silhouettes, effects.
'use strict';

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');

function tilePx(x) { return x * TILE; }
function tilePy(y) { return HEADER_H + y * TILE; }

// Deterministic per-tile variation so the board looks hand-placed, not noisy.
function tileHash(x, y) {
  let h = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function drawHeader() {
  const grad = ctx.createLinearGradient(0, 0, 0, HEADER_H);
  grad.addColorStop(0, '#3a2a18');
  grad.addColorStop(1, '#241a10');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, BOARD_W, HEADER_H);
  ctx.fillStyle = '#ffcf87';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(G.level.name, 18, 33);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = '#d9c39a';
  ctx.fillText(G.level.objective, 18, 58);
  ctx.textAlign = 'right';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillStyle = G.phase === 'enemy' ? '#ff8a7a' : '#8fd3ff';
  const phaseText = G.phase === 'enemy' ? 'ASHEN PHASE' : G.phase === 'won' ? 'VICTORY'
    : G.phase === 'lost' ? 'DEFEAT' : 'YOUR PHASE';
  ctx.fillText('Turn ' + G.turn + ' · ' + phaseText, BOARD_W - 18, 36);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#d9c39a';
  ctx.fillText('Foes left: ' + livingUnits('enemy').length + '   Squad: ' + livingUnits('player').length
    + '   Score: ' + G.score, BOARD_W - 18, 60);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(0, HEADER_H - 3, BOARD_W, 3);
}

function drawTerrainTile(x, y) {
  const ch = G.map[y][x];
  const px = tilePx(x), py = tilePy(y);
  const v = tileHash(x, y);
  if (ch === '~') {
    ctx.fillStyle = v > 0.5 ? '#2b6ea8' : '#25639c';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = 'rgba(190,225,255,.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const wy = py + 22 + i * 26 + v * 6;
      ctx.beginPath();
      ctx.moveTo(px + 10, wy);
      ctx.quadraticCurveTo(px + 24, wy - 7, px + 38, wy);
      ctx.quadraticCurveTo(px + 52, wy + 7, px + 64, wy);
      ctx.stroke();
    }
  } else if (ch === 'R') {
    ctx.fillStyle = '#b99a68';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = 'rgba(90,64,32,.35)';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 8 + tileHash(x + i, y) * 52, py + 8 + tileHash(x, y + i) * 52, 7, 5);
  } else {
    ctx.fillStyle = (x + y) % 2 === 0 ? '#7d9b4e' : '#749248';
    if (ch === 'H') ctx.fillStyle = '#a8895a';
    if (ch === 'T') ctx.fillStyle = '#9a9484';
    if (ch === 'F') ctx.fillStyle = '#5d7f42';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = 'rgba(255,240,200,.10)';
    for (let i = 0; i < 3; i++) ctx.fillRect(px + 6 + tileHash(x * 3 + i, y) * 56, py + 6 + tileHash(x, y * 3 + i) * 56, 3, 7);
  }
  if (ch === 'F') drawTrees(px, py, v);
  if (ch === 'H') drawHill(px, py, v);
  if (ch === 'T') drawFort(px, py);
  ctx.strokeStyle = 'rgba(30,22,12,.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

function drawTrees(px, py, v) {
  const spots = [[20, 44, 17], [46, 34, 21], [34, 56, 14]];
  for (const [ox, oy, r] of spots) {
    ctx.fillStyle = '#4a3419';
    ctx.fillRect(px + ox - 3, py + oy, 6, 12);
    ctx.fillStyle = v > 0.5 ? '#2e6b34' : '#357a3a';
    ctx.beginPath();
    ctx.moveTo(px + ox, py + oy - r - 12);
    ctx.lineTo(px + ox - r * 0.75, py + oy + 2);
    ctx.lineTo(px + ox + r * 0.75, py + oy + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,170,80,.5)';
    ctx.beginPath();
    ctx.arc(px + ox + 5, py + oy - r * 0.4, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHill(px, py, v) {
  ctx.fillStyle = '#8a6f45';
  ctx.beginPath();
  ctx.moveTo(px + 6, py + 60);
  ctx.lineTo(px + 36, py + 14 + v * 6);
  ctx.lineTo(px + 66, py + 60);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9b183';
  ctx.beginPath();
  ctx.moveTo(px + 27, py + 30);
  ctx.lineTo(px + 36, py + 14 + v * 6);
  ctx.lineTo(px + 46, py + 30);
  ctx.lineTo(px + 38, py + 36);
  ctx.lineTo(px + 31, py + 33);
  ctx.closePath();
  ctx.fill();
}

function drawFort(px, py) {
  ctx.fillStyle = '#7c7c8a';
  ctx.fillRect(px + 8, py + 22, 56, 42);
  ctx.fillStyle = '#9494a4';
  for (let i = 0; i < 4; i++) ctx.fillRect(px + 8 + i * 15, py + 12, 10, 14);
  ctx.fillStyle = '#3c3c48';
  ctx.fillRect(px + 29, py + 40, 14, 24);
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.moveTo(px + 36, py + 12);
  ctx.lineTo(px + 50, py + 17);
  ctx.lineTo(px + 36, py + 22);
  ctx.closePath();
  ctx.fill();
}

// Blue move tiles, red weapon-range tiles, green heal tiles — translucent so the board reads through.
function drawOverlays() {
  const sel = G.selected;
  if (!sel || G.phase !== 'player') return;
  for (const node of G.reachable.values()) {
    if (node.x === sel.x && node.y === sel.y) continue;
    ctx.fillStyle = 'rgba(64,150,255,.30)';
    ctx.fillRect(tilePx(node.x) + 2, tilePy(node.y) + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = 'rgba(170,215,255,.8)';
    ctx.strokeRect(tilePx(node.x) + 2.5, tilePy(node.y) + 2.5, TILE - 5, TILE - 5);
  }
  for (const t of rangeTiles(sel)) {
    const foe = unitAt(t.x, t.y);
    ctx.fillStyle = foe && foe.side === 'enemy' ? 'rgba(230,50,35,.50)' : 'rgba(230,70,45,.15)';
    ctx.fillRect(tilePx(t.x) + 2, tilePy(t.y) + 2, TILE - 4, TILE - 4);
    if (foe && foe.side === 'enemy') {
      ctx.strokeStyle = '#ff5040';
      ctx.lineWidth = 3;
      ctx.strokeRect(tilePx(t.x) + 3, tilePy(t.y) + 3, TILE - 6, TILE - 6);
      ctx.lineWidth = 1;
    }
  }
  for (const ally of G.healTargets) {
    ctx.strokeStyle = '#5ce06a';
    ctx.lineWidth = 3;
    ctx.strokeRect(tilePx(ally.x) + 3, tilePy(ally.y) + 3, TILE - 6, TILE - 6);
    ctx.lineWidth = 1;
  }
  // Path preview to the hovered reachable tile.
  if (G.hover && G.reachable.has(key(G.hover.x, G.hover.y))) {
    const path = G.reachable.get(key(G.hover.x, G.hover.y)).path;
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 4;
    ctx.setLineDash([2, 7]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    path.forEach((p, i) => {
      const cx = tilePx(p.x) + TILE / 2, cy = tilePy(p.y) + TILE / 2;
      if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 1;
  }
}

function drawCursor() {
  const { x, y } = G.cursor;
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  const px = tilePx(x), py = tilePy(y), c = 16;
  for (const [cx, cy, dx, dy] of [[px + 3, py + 3, 1, 1], [px + TILE - 3, py + 3, -1, 1],
                                  [px + 3, py + TILE - 3, 1, -1], [px + TILE - 3, py + TILE - 3, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * c, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * c);
    ctx.stroke();
  }
  ctx.lineWidth = 1;
}

// Distinct silhouettes per class: shield, bow, pointed hat, cross, horse, horns, dagger, orb, crown.
function drawUnitFigure(u, cx, cy) {
  const c = CLASSES[u.cls];
  const dir = u.side === 'player' ? 1 : -1;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(dir, 1);
  // body cloak
  ctx.fillStyle = c.colour;
  ctx.beginPath();
  ctx.moveTo(-13, 22);
  ctx.quadraticCurveTo(-15, -6, -6, -14);
  ctx.lineTo(8, -14);
  ctx.quadraticCurveTo(15, -4, 13, 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.fillRect(-13, 12, 26, 10);
  // head
  ctx.fillStyle = u.side === 'player' ? '#f0c8a0' : '#c9a189';
  ctx.beginPath();
  ctx.arc(0, -19, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b2016';
  ctx.fillRect(3, -21, 3, 3);
  if (u.cls === 'knight' || u.cls === 'brute' || u.cls === 'boss') {
    // helm + shield + sword
    ctx.fillStyle = u.cls === 'knight' ? '#cfd6e0' : '#4a3a30';
    ctx.beginPath(); ctx.arc(0, -21, 9.5, Math.PI, 0); ctx.fill();
    ctx.fillRect(-9.5, -22, 19, 4);
    if (u.cls !== 'knight') { // horns
      ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(-8, -25); ctx.quadraticCurveTo(-16, -32, -14, -40); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, -25); ctx.quadraticCurveTo(16, -32, 14, -40); ctx.stroke();
      ctx.lineWidth = 1;
    }
    if (u.cls === 'boss') { // ember crown
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.moveTo(-9, -29); ctx.lineTo(-6, -40); ctx.lineTo(-2, -31); ctx.lineTo(2, -42);
      ctx.lineTo(6, -31); ctx.lineTo(9, -40); ctx.lineTo(9, -29); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = u.cls === 'knight' ? '#2f6fb2' : '#6e2a22';
    ctx.beginPath();
    ctx.moveTo(10, -10); ctx.lineTo(22, -7); ctx.lineTo(21, 12); ctx.lineTo(15, 20); ctx.lineTo(10, 12);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 1;
    ctx.strokeStyle = '#e8ecf2'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(-12, 4); ctx.lineTo(-20, -16); ctx.stroke(); ctx.lineWidth = 1;
  } else if (u.cls === 'archer' || u.cls === 'spitter') {
    ctx.fillStyle = u.cls === 'archer' ? '#2e6b34' : '#5c5c28';
    ctx.beginPath(); ctx.arc(0, -22, 9.5, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(14, -2, 17, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = '#f3e7cf'; ctx.lineWidth = 1.4;
    const bx = 14 + Math.cos(1.25) * 17, by = Math.sin(1.25) * 17;
    ctx.beginPath(); ctx.moveTo(bx, -by); ctx.lineTo(6, 0); ctx.lineTo(bx, by); ctx.stroke();
    ctx.strokeStyle = '#e8ecf2'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(30, 0); ctx.stroke(); ctx.lineWidth = 1;
  } else if (u.cls === 'mage' || u.cls === 'hexer') {
    ctx.fillStyle = u.cls === 'mage' ? '#5a3a8a' : '#3a2048';
    ctx.beginPath();
    ctx.moveTo(-12, -24); ctx.lineTo(2, -48); ctx.lineTo(12, -24); ctx.closePath(); ctx.fill();
    ctx.fillRect(-14, -26, 28, 4);
    ctx.strokeStyle = '#6b4a26'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(16, 20); ctx.lineTo(19, -26); ctx.stroke(); ctx.lineWidth = 1;
    const glow = ctx.createRadialGradient(19, -31, 1, 19, -31, 13);
    glow.addColorStop(0, u.cls === 'mage' ? '#ffd166' : '#c07aff');
    glow.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(19, -31, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = u.cls === 'mage' ? '#ff9a3c' : '#a55eea';
    ctx.beginPath(); ctx.arc(19, -31, 5, 0, Math.PI * 2); ctx.fill();
  } else if (u.cls === 'cleric') {
    ctx.fillStyle = '#f3e7cf';
    ctx.beginPath(); ctx.arc(0, -22, 10, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#d9b84a'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(17, -26); ctx.lineTo(17, 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9, -17); ctx.lineTo(25, -17); ctx.stroke(); ctx.lineWidth = 1;
    ctx.fillStyle = '#fff3d6';
    ctx.fillRect(-4, -6, 8, 16); ctx.fillRect(-8, -1, 16, 6);
  } else if (u.cls === 'rider') {
    // horse
    ctx.fillStyle = '#7a4a2b';
    ctx.beginPath(); ctx.ellipse(-2, 12, 21, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(12, 8); ctx.lineTo(24, -8); ctx.lineTo(31, -4); ctx.lineTo(20, 10); ctx.closePath(); ctx.fill();
    ctx.fillRect(-18, 16, 5, 13); ctx.fillRect(8, 16, 5, 13);
    ctx.strokeStyle = '#4a2c14'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-22, 6); ctx.quadraticCurveTo(-30, 16, -27, 27); ctx.stroke(); ctx.lineWidth = 1;
    ctx.fillStyle = '#c46a2b';
    ctx.fillRect(-9, -8, 15, 14); // rider torso over the cloak drawn earlier
    ctx.strokeStyle = '#e8ecf2'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(10, -6); ctx.lineTo(26, -22); ctx.stroke(); ctx.lineWidth = 1;
  } else if (u.cls === 'skirm') {
    ctx.fillStyle = '#3a2a20';
    ctx.beginPath(); ctx.arc(0, -22, 9.5, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#e8ecf2'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(12, 2); ctx.lineTo(24, -8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, 6); ctx.lineTo(-22, -4); ctx.stroke(); ctx.lineWidth = 1;
  }
  ctx.restore();
}

function drawUnit(u, now) {
  const cx = tilePx(u.drawX + u.lungeX) + TILE / 2;
  const cy = tilePy(u.drawY + u.lungeY) + TILE / 2 + 4;
  const bob = G.shotMode ? 0 : Math.sin(now / 480 + u.id * 1.7) * 1.6;
  // team ring + shadow
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 26, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = u.side === 'player' ? '#57b6ff' : '#ff5040';
  ctx.lineWidth = u === G.selected ? 4 : 2.5;
  ctx.beginPath(); ctx.ellipse(cx, cy + 25, 25, 9, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 1;
  if (u.acted && u.side === 'player' && G.phase === 'player') ctx.globalAlpha = 0.55;
  drawUnitFigure(u, cx, cy + bob);
  ctx.globalAlpha = 1;
  if (now - u.flash < 160) {
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.arc(cx, cy - 8, 27, 0, Math.PI * 2); ctx.fill();
  }
  if (u.guard > 0) {
    ctx.strokeStyle = 'rgba(140,210,255,.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy - 6, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1;
  }
  // name + HP bar
  ctx.font = 'bold 12.5px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,.55)';
  const label = u.name;
  const w = Math.max(46, ctx.measureText(label).width + 10);
  ctx.fillRect(cx - w / 2, cy - 52, w, 16);
  ctx.fillStyle = u.side === 'player' ? '#bfe3ff' : '#ffc4b8';
  ctx.fillText(label, cx, cy - 40);
  const hpW = 48;
  ctx.fillStyle = '#2a0f0c';
  ctx.fillRect(cx - hpW / 2, cy + 29, hpW, 8);
  const frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = frac > 0.45 ? '#57c84b' : frac > 0.22 ? '#f0a83c' : '#e03a2a';
  ctx.fillRect(cx - hpW / 2 + 1, cy + 30, (hpW - 2) * frac, 6);
  ctx.font = 'bold 11px Georgia, serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(u.hp + '', cx, cy + 36.5);
  if (u === G.selected) {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy - 66); ctx.lineTo(cx + 9, cy - 66); ctx.lineTo(cx, cy - 56);
    ctx.closePath(); ctx.fill();
  }
}

function drawEffects(now) {
  G.effects = G.effects.filter((e) => now - e.born < e.life);
  for (const e of G.effects) {
    const t = (now - e.born) / e.life;
    if (e.kind === 'text') {
      const cx = tilePx(e.x) + TILE / 2;
      const cy = tilePy(e.y) + 14 - t * 34;
      ctx.globalAlpha = 1 - t * t;
      ctx.font = 'bold 25px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(20,10,4,.85)';
      ctx.strokeText(e.text, cx, cy);
      ctx.fillStyle = e.colour;
      ctx.fillText(e.text, cx, cy);
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1;
    } else if (e.kind === 'spark') {
      const age = (now - e.born) / 1000;
      const cx = tilePx(e.x + e.vx * age) ;
      const cy = tilePy(e.y + e.vy * age + 1.6 * age * age);
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = e.colour;
      ctx.beginPath(); ctx.arc(cx, cy, 3.2 - t * 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

function render(now) {
  ctx.clearRect(0, 0, BOARD_W, HEADER_H + BOARD_H);
  drawHeader();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrainTile(x, y);
  drawOverlays();
  const sorted = livingUnits().slice().sort((a, b) => a.drawY - b.drawY);
  for (const u of sorted) drawUnit(u, now);
  drawCursor();
  drawEffects(now);
  // smooth unit gliding toward logical tiles
  for (const u of G.units) {
    u.drawX += (u.x - u.drawX) * 0.22;
    u.drawY += (u.y - u.drawY) * 0.22;
    if (Math.abs(u.x - u.drawX) < 0.01) u.drawX = u.x;
    if (Math.abs(u.y - u.drawY) < 0.01) u.drawY = u.y;
  }
  requestAnimationFrame(render);
}
