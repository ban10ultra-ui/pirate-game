// Everything the eye sees: the sea, the ships, the chart, the panels.
// The HUD is drawn on the canvas so a screenshot shows the game whole.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, GOODS, MAX_CARGO, MAX_POWDER, PLAYER_NAME, WIN_GOLD, PORTS, clamp, windFactor, angleDiff } from './config.js';
import { drawSea } from './sea.js';
import { drawShip } from './ship.js';
import { drawCannonArc, drawBalls, drawSplashes } from './cannons.js';
import { cargoCount, cargoValue, nameOf } from './trade.js';

const PANEL = 'rgba(12,26,36,0.82)';
const PANEL_EDGE = 'rgba(216,178,94,0.85)';
const INK = '#f2e6c8';
const DIM = '#b8c4b0';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg || 'rgba(0,0,0,0.5)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function compassLabel(deg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}

// The camera: centred on the ship, clamped to the chart.
export function cameraFor(world) {
  const p = world.player;
  return {
    x: clamp(p.x - VIEW_W / 2, 0, WORLD_W - VIEW_W),
    y: clamp(p.y - VIEW_H / 2, 0, WORLD_H - VIEW_H),
    w: VIEW_W, h: VIEW_H,
  };
}

function drawLoot(ctx, world) {
  for (const l of world.loot) {
    const bob = Math.sin(world.time * 2 + l.x) * 3;
    ctx.save();
    ctx.translate(l.x, l.y + bob);
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(-14, -4, 28, 8);
    ctx.fillStyle = '#d8b25e';
    ctx.beginPath();
    ctx.arc(0, -6, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,120,0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -2, 18 + Math.sin(world.time * 3) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPorts(ctx, world) {
  // Docks at the three trading ports: a little jetty and a flag.
  for (const port of PORTS) {
    const isl = world.landmarks.islands.find((i) => i.name === port.name);
    if (!isl) continue;
    ctx.save();
    ctx.translate(isl.x + isl.r * 0.7, isl.y + isl.r * 0.55);
    ctx.fillStyle = '#8a6a3a';
    ctx.fillRect(-6, -4, 12, 46);
    ctx.fillStyle = '#a8824a';
    ctx.fillRect(-10, 38, 20, 6);
    ctx.strokeStyle = '#4a3220';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(0, -26);
    ctx.stroke();
    ctx.fillStyle = '#b83a2e';
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(14, -22);
    ctx.lineTo(0, -18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawAimArc(ctx, world, cam) {
  const p = world.player;
  drawCannonArc(ctx, p, world.aim.x, world.aim.y, p.reload <= 0 && world.hold.powder > 0);
}

function drawShipPanel(ctx, world) {
  const p = world.player;
  const hold = world.hold;
  panel(ctx, 14, 14, 268, 108);
  ctx.fillStyle = INK;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(PLAYER_NAME, 26, 38);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = DIM;
  ctx.fillText(`Gold ${hold.gold}  •  Crew ${hold.crew}  •  Powder ${hold.powder}/${MAX_POWDER}`, 26, 58);
  ctx.fillStyle = INK;
  ctx.fillText('Hull', 26, 80);
  bar(ctx, 66, 70, 200, 12, p.hull / p.maxHull, p.hull > 40 ? '#7fae5a' : '#b83a2e');
  ctx.fillText('Sails', 26, 102);
  const sailNames = ['Furled', 'Half sail', 'Full sail'];
  ctx.fillStyle = DIM;
  ctx.fillText(`${sailNames[p.sail]}  •  ${Math.round(Math.abs(p.speed))} kn`, 66, 102);
  // Reload: a little fuse that burns down.
  ctx.fillStyle = INK;
  ctx.fillText('Guns', 26, 118 - 2);
  const reloadFrac = p.reload > 0 ? 1 - p.reload / 2.6 : 1;
  bar(ctx, 66, 106, 200, 8, reloadFrac, reloadFrac >= 1 ? '#d8b25e' : '#8a6a3a');
}

function drawWindCompass(ctx, world) {
  const cx = VIEW_W - 86;
  const cy = 78;
  panel(ctx, VIEW_W - 158, 14, 144, 172);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(242,230,200,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -50);
  ctx.fillText('S', 0, 60);
  ctx.fillText('E', 54, 4);
  ctx.fillText('W', -54, 4);
  // The wind arrow points where the wind blows TO.
  ctx.rotate(world.windDir);
  ctx.fillStyle = '#d8b25e';
  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.lineTo(-8, -9);
  ctx.lineTo(-8, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const deg = ((world.windDir * 180 / Math.PI) % 360 + 360) % 360;
  ctx.fillStyle = INK;
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Wind ${compassLabel(deg)}`, cx, 152);
  const strength = world.windStrength < 0.6 ? 'light' : world.windStrength < 0.85 ? 'steady' : 'strong';
  ctx.fillStyle = DIM;
  ctx.fillText(`${strength} • ${Math.round(world.windStrength * 100)}%`, cx, 168);
  // How the wind treats the present course.
  const off = angleDiff(world.player.heading, world.windDir) * 180 / Math.PI;
  const f = windFactor(off);
  ctx.fillStyle = f > 0.9 ? '#9fd08a' : f > 0.5 ? '#d8b25e' : '#d98a7a';
  ctx.fillText(off < 30 ? 'In irons!' : f > 0.9 ? 'Beam reach — fast' : 'Close-hauled', cx, 182);
}

function drawCargoPanel(ctx, world) {
  const hold = world.hold;
  const port = world.tradePort;
  const px = 14;
  const py = VIEW_H - 176;
  const pw = 268;
  const ph = 162;
  panel(ctx, px, py, pw, ph);
  ctx.fillStyle = INK;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Cargo Hold', px + 12, py + 24);
  ctx.font = '12px Georgia, serif';
  let y = py + 46;
  for (const g of GOODS) {
    const n = hold.cargo[g.id];
    ctx.fillStyle = g.color;
    ctx.fillRect(px + 12, y - 9, 10, 10);
    ctx.fillStyle = INK;
    ctx.fillText(`${g.name}  × ${n}`, px + 28, y);
    if (port) {
      ctx.fillStyle = DIM;
      ctx.textAlign = 'right';
      ctx.fillText(`${port.prices[g.id]}g`, px + pw - 12, y);
      ctx.textAlign = 'left';
    }
    y += 18;
  }
  ctx.fillStyle = DIM;
  ctx.fillText(`Hold ${cargoCount(hold)}/${MAX_CARGO}  •  Value here ${port ? cargoValue(hold, port) + 'g' : '—'}`, px + 12, y + 4);
  bar(ctx, px + 12, y + 12, pw - 24, 8, cargoCount(hold) / MAX_CARGO, '#c98a2b');
  if (port) {
    ctx.fillStyle = '#9fd08a';
    ctx.fillText(`Docked at ${port.name} — press E to trade`, px + 12, py + ph - 10);
  } else {
    ctx.fillStyle = DIM;
    ctx.fillText('Sail to a port and press E to trade', px + 12, py + ph - 10);
  }
}

function drawMinimap(ctx, world) {
  const w = 190;
  const h = 130;
  const x = VIEW_W - w - 14;
  const y = VIEW_H - h - 14;
  panel(ctx, x, y, w, h);
  const sx = w / WORLD_W;
  const sy = h / WORLD_H;
  ctx.fillStyle = '#14607a';
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  for (const isl of world.landmarks.islands) {
    ctx.fillStyle = '#7fae5a';
    ctx.beginPath();
    ctx.arc(x + isl.x * sx, y + isl.y * sy, Math.max(3, isl.r * sx), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of world.storms) {
    ctx.fillStyle = 'rgba(40,45,70,0.7)';
    ctx.beginPath();
    ctx.arc(x + s.x * sx, y + s.y * sy, Math.max(4, s.r * sx), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const e of world.enemies.list) {
    ctx.fillStyle = '#e05a4a';
    ctx.beginPath();
    ctx.arc(x + e.x * sx, y + e.y * sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + world.player.x * sx, y + world.player.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + world.player.x * sx, y + world.player.y * sy, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = DIM;
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Chart — red: enemy sails', x + 6, y + h - 6);
}

function drawMessages(ctx, world) {
  ctx.font = '14px Georgia, serif';
  ctx.textAlign = 'center';
  let y = VIEW_H - 168;
  for (let i = world.messages.length - 1; i >= 0; i -= 1) {
    const m = world.messages[i];
    const alpha = m.age > 4 ? Math.max(0, 1 - (m.age - 4) / 2) : 1;
    ctx.fillStyle = `rgba(242,230,200,${alpha})`;
    ctx.fillText(m.text, VIEW_W / 2, y);
    y -= 20;
  }
}

function drawTradePanel(ctx, world) {
  const port = world.tradePort;
  if (!port) return;
  const hold = world.hold;
  const w = 460;
  const h = 340;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2 - 20;
  ctx.fillStyle = 'rgba(8,18,26,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, x, y, w, h);
  ctx.fillStyle = INK;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(port.name, x + 22, y + 34);
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillStyle = DIM;
  ctx.fillText(port.blurb, x + 22, y + 54);
  ctx.font = '13px Georgia, serif';
  let rowY = y + 84;
  ctx.fillStyle = INK;
  ctx.fillText('Good', x + 22, rowY);
  ctx.fillText('You hold', x + 150, rowY);
  ctx.fillText('Price', x + 250, rowY);
  ctx.fillText('Buy [1-4]   Sell [Shift+1-4]', x + 320, rowY);
  rowY += 10;
  ctx.strokeStyle = 'rgba(216,178,94,0.5)';
  ctx.beginPath();
  ctx.moveTo(x + 22, rowY);
  ctx.lineTo(x + w - 22, rowY);
  ctx.stroke();
  rowY += 26;
  for (const g of GOODS) {
    ctx.fillStyle = g.color;
    ctx.fillRect(x + 22, rowY - 10, 10, 10);
    ctx.fillStyle = INK;
    ctx.fillText(g.name, x + 38, rowY);
    ctx.fillText(String(hold.cargo[g.id]), x + 150, rowY);
    ctx.fillText(`${port.prices[g.id]} gold`, x + 250, rowY);
    rowY += 28;
  }
  rowY += 6;
  ctx.fillStyle = INK;
  ctx.fillText(`Powder  ${hold.powder}/${MAX_POWDER}  —  [5] buy 1 for 10 gold`, x + 22, rowY);
  rowY += 24;
  ctx.fillText(`Crew  ${hold.crew}/${40}  —  [6] hire 1 for 15 gold`, x + 22, rowY);
  rowY += 24;
  ctx.fillStyle = '#d8b25e';
  ctx.fillText(`Your gold: ${hold.gold}`, x + 22, rowY);
  rowY += 30;
  ctx.fillStyle = DIM;
  ctx.font = '12px Georgia, serif';
  ctx.fillText('Click a row to buy, Shift-click to sell. Sail away or press E to leave.', x + 22, rowY);
  // Store clickable rows for the mouse handler.
  world.tradeRows = GOODS.map((g, i) => ({
    good: g.id, x: x + 22, y: y + 84 + 10 + 26 + i * 28 - 14, w: w - 44, h: 26,
  }));
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(8,18,26,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2e6c8';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('SALT & SAIL', VIEW_W / 2, 210);
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillStyle = '#d8b25e';
  ctx.fillText('A pirate’s chart, a fickle wind, and a hold full of trouble.', VIEW_W / 2, 250);
  panel(ctx, VIEW_W / 2 - 330, 300, 660, 190);
  ctx.fillStyle = INK;
  ctx.font = '16px Georgia, serif';
  const lines = [
    'Steer with ← → or A / D.  Raise and lower sail with ↑ ↓ or W / S.',
    'Aim with the mouse — the dashed arc shows where the shot will fall.',
    'Click or press Space to fire a broadside.  E docks at a port to trade.',
    'Buy cheap, sell dear. Crew quickens the guns; cargo slows the ship.',
    `Reach ${WIN_GOLD} gold to become Pirate Lord of the Salt Sea.`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 332 + i * 30));
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillStyle = '#9fd08a';
  const blink = Math.sin(world.time * 3) > -0.2 ? 1 : 0.25;
  ctx.globalAlpha = blink;
  ctx.fillText('Press Enter to set sail', VIEW_W / 2, 540);
  ctx.globalAlpha = 1;
  ctx.fillStyle = DIM;
  ctx.font = '13px Georgia, serif';
  ctx.fillText('P pause   •   H help   •   M mute', VIEW_W / 2, 576);
}

function drawEnd(ctx, world, won) {
  ctx.fillStyle = 'rgba(8,18,26,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#d8b25e' : '#e05a4a';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText(won ? 'PIRATE LORD!' : 'SUNK!', VIEW_W / 2, 300);
  ctx.fillStyle = INK;
  ctx.font = '20px Georgia, serif';
  ctx.fillText(
    won
      ? `The Salt Sea is yours: ${world.hold.gold} gold, ${world.stats.sunk} ships sunk.`
      : `The Gull goes down with ${world.hold.gold} gold and ${world.stats.sunk} ships sunk.`,
    VIEW_W / 2, 350,
  );
  ctx.fillStyle = DIM;
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Press R to sail again', VIEW_W / 2, 400);
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(8,18,26,0.7)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 320, 180, 640, 380);
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('How to sail', VIEW_W / 2 - 296, 220);
  ctx.font = '15px Georgia, serif';
  const lines = [
    '← → / A D — steer the helm',
    '↑ ↓ / W S — raise and lower sail',
    'Mouse — aim the guns; the dashed arc is the shot',
    'Click / Space — fire a broadside (costs 1 powder)',
    'E — dock at a port and trade',
    '1–4 buy, Shift+1–4 sell, 5 powder, 6 hire crew',
    'Wind: sail across it for speed, never straight into it',
    'Cargo slows you; crew quickens the guns; wages fall due',
    `Reach ${WIN_GOLD} gold to win. Lose your hull and you are sunk.`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2 - 296, 252 + i * 30));
  ctx.fillStyle = DIM;
  ctx.fillText('Press H to close', VIEW_W / 2 - 296, 540);
}

// The whole frame.
export function drawFrame(ctx, world, showHelp) {
  const cam = cameraFor(world);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW_W, VIEW_H);
  ctx.clip();
  ctx.translate(-cam.x, -cam.y);
  drawSea(ctx, world.decor, world.landmarks, world.storms, cam, world.time);
  drawPorts(ctx, world);
  drawLoot(ctx, world);
  for (const e of world.enemies.list) drawShip(ctx, e, world.time);
  drawShip(ctx, world.player, world.time);
  drawBalls(ctx, world.balls);
  drawSplashes(ctx, world.splashes);
  if (world.screen === 'play') drawAimArc(ctx, world, cam);
  ctx.restore();
  // HUD in screen space.
  drawShipPanel(ctx, world);
  drawWindCompass(ctx, world);
  drawCargoPanel(ctx, world);
  drawMinimap(ctx, world);
  drawMessages(ctx, world);
  if (world.tradePort) drawTradePanel(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world);
  if (world.screen === 'win') drawEnd(ctx, world, true);
  if (world.screen === 'lose') drawEnd(ctx, world, false);
  if (showHelp) drawHelp(ctx);
}
