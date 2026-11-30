// Ships: how a hull moves through wind and water, and how a ship looks.
// The player sails a red-sailed sloop; enemies are told apart by
// silhouette and sail colour, never by a label alone.

import { clamp, lerp, windFactor, wrapAngle, angleDiff } from './config.js';
import { swellAt } from './sea.js';

export function makeShip(kind, x, y, heading) {
  return {
    kind, // 'player' | 'raider' | 'frigate'
    x, y, heading,
    speed: 0,
    sail: 2, // 0 furled, 1 half, 2 full
    hull: kind === 'player' ? 100 : kind === 'frigate' ? 80 : 34,
    maxHull: kind === 'player' ? 100 : kind === 'frigate' ? 80 : 34,
    baseSpeed: kind === 'player' ? 150 : kind === 'frigate' ? 118 : 165,
    turnRate: kind === 'player' ? 0.95 : kind === 'frigate' ? 0.7 : 1.05,
    reload: 0,
    flash: 0, // frames since last broadside, for the muzzle flash
    heel: 0, // visual lean from the wind
    bob: 0,
  };
}

// Steer and sail one step. `steer` is -1..1, `sailChange` -1/0/1.
// Wind direction in radians; windStrength 0..1. Returns nothing; the
// ship's own fields move. The swell only bobs the ship: it never steers.
export function stepShip(ship, steer, sailChange, windDir, windStrength, dt, t) {
  if (sailChange !== 0) ship.sail = clamp(ship.sail + sailChange, 0, 2);
  const speedFrac = Math.min(Math.abs(ship.speed) / 60, 1);
  ship.heading = wrapAngle(ship.heading + steer * ship.turnRate * (0.35 + 0.65 * speedFrac) * dt);
  const offWind = angleDiff(ship.heading, windDir) * 180 / Math.PI;
  const sailFrac = [0, 0.55, 1][ship.sail];
  const target = ship.baseSpeed * sailFrac * windFactor(offWind) * (0.55 + 0.45 * windStrength);
  ship.speed = lerp(ship.speed, target, 1 - Math.exp(-0.7 * dt));
  ship.x += Math.cos(ship.heading) * ship.speed * dt;
  ship.y += Math.sin(ship.heading) * ship.speed * dt;
  // Heel into the wind, bob on the swell: both are feel, not control.
  const heelTarget = Math.sin(wrapAngle(windDir - ship.heading)) * 0.1 * windStrength * sailFrac;
  ship.heel = lerp(ship.heel, heelTarget, 1 - Math.exp(-2 * dt));
  ship.bob = swellAt(ship.x, ship.y, t) * 3;
  if (ship.flash > 0) ship.flash -= dt;
}

export function clampToWorld(ship, w, h, margin) {
  const m = margin || 40;
  if (ship.x < m) { ship.x = m; ship.speed *= 0.4; }
  if (ship.x > w - m) { ship.x = w - m; ship.speed *= 0.4; }
  if (ship.y < m) { ship.y = m; ship.speed *= 0.4; }
  if (ship.y > h - m) { ship.y = h - m; ship.speed *= 0.4; }
}

// Draw one ship at its position, pointing along its heading.
// The player is a sloop with red-and-cream sails and a gold stripe;
// raiders fly black sails, frigates fly pale sails on a heavier hull.
export function drawShip(ctx, ship, t) {
  ctx.save();
  ctx.translate(ship.x, ship.y + ship.bob);
  ctx.rotate(ship.heading + ship.heel * 0.4);
  // Wake: a fading V behind the stern.
  const wakeLen = 30 + Math.abs(ship.speed) * 0.35;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(-22 - wakeLen, -10 - wakeLen * 0.25);
  ctx.moveTo(-22, 0);
  ctx.lineTo(-22 - wakeLen, 10 + wakeLen * 0.25);
  ctx.stroke();
  // Hull: a pointed bow, a broad stern.
  const hullColor = ship.kind === 'player' ? '#5a2e1e' : ship.kind === 'frigate' ? '#3a2f2a' : '#2e2a26';
  ctx.fillStyle = hullColor;
  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.quadraticCurveTo(18, -13, -6, -12);
  ctx.lineTo(-24, -9);
  ctx.lineTo(-24, 9);
  ctx.lineTo(-6, 12);
  ctx.quadraticCurveTo(18, 13, 30, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d8b25e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(26, -6);
  ctx.quadraticCurveTo(10, -10, -20, -8);
  ctx.moveTo(26, 6);
  ctx.quadraticCurveTo(10, 10, -20, 8);
  ctx.stroke();
  // Deck stripe and stern castle.
  ctx.fillStyle = ship.kind === 'player' ? '#8a5a2e' : '#4a4038';
  ctx.fillRect(-24, -7, 10, 14);
  ctx.fillStyle = '#c9a25e';
  ctx.fillRect(-26, -8, 3, 16);
  // Masts and sails. The sail billow breathes with the swell.
  const billow = Math.sin(t * 1.8 + ship.x * 0.01) * 2;
  const sailColor = ship.kind === 'player' ? '#b83a2e' : ship.kind === 'frigate' ? '#f2ead8' : '#1c1c22';
  const sailTrim = ship.kind === 'player' ? '#f2e6c8' : ship.kind === 'frigate' ? '#8a7a5e' : '#3a3a44';
  drawMast(ctx, 12, 26, sailColor, sailTrim, billow, ship.sail);
  drawMast(ctx, -12, 20, sailColor, sailTrim, billow * 0.7, ship.sail);
  // Flag on the mainmast.
  ctx.fillStyle = ship.kind === 'player' ? '#b83a2e' : '#111';
  ctx.beginPath();
  ctx.moveTo(12, -30);
  ctx.lineTo(12 + 14, -26);
  ctx.lineTo(12, -22);
  ctx.closePath();
  ctx.fill();
  // Muzzle flash when a broadside has just gone off: a short starburst.
  if (ship.flash > 0) {
    const a = Math.min(1, ship.flash * 8);
    ctx.strokeStyle = `rgba(255,200,80,${a})`;
    ctx.lineWidth = 2;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i < 5; i += 1) {
        const ang = (i / 5) * Math.PI * 2;
        ctx.moveTo(Math.cos(ang) * 4, side * 16 + Math.sin(ang) * 4);
        ctx.lineTo(Math.cos(ang) * 13, side * 16 + Math.sin(ang) * 13);
      }
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(255,220,120,${a * 0.8})`;
    ctx.beginPath();
    ctx.arc(0, -16, 5, 0, Math.PI * 2);
    ctx.arc(0, 16, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMast(ctx, x, sailLen, sailColor, trim, billow, sailSetting) {
  if (sailSetting === 0) {
    ctx.strokeStyle = '#4a3220';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, -sailLen);
    ctx.lineTo(x, sailLen);
    ctx.stroke();
    return;
  }
  const h = sailLen * (sailSetting === 1 ? 0.55 : 1);
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x, -sailLen);
  ctx.lineTo(x, sailLen);
  ctx.stroke();
  // The sail: a curved triangle, billowing to leeward.
  ctx.fillStyle = sailColor;
  ctx.beginPath();
  ctx.moveTo(x, -h);
  ctx.quadraticCurveTo(x + billow + 16, 0, x, h);
  ctx.quadraticCurveTo(x + billow * 0.5, 0, x, -h);
  ctx.closePath();
  ctx.fill();
  // Sail seams and trim.
  ctx.strokeStyle = trim;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x, -h * 0.4);
  ctx.quadraticCurveTo(x + billow * 0.7 + 10, -h * 0.4, x, h * 0.2);
  ctx.moveTo(x, -h * 0.1);
  ctx.quadraticCurveTo(x + billow * 0.7 + 10, -h * 0.1, x, h * 0.5);
  ctx.stroke();
}
