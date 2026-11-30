// Cannon fire: volleys, balls in flight, splashes, and the dashed arc
// drawn on the water so the captain can see where the shot will fall.

import { BALL_SPEED, CANNON_RANGE, CANNON_DAMAGE } from './config.js';
import { createRandom } from './random.js';

// Fire a broadside from `ship` toward `angle` (radians, world space).
// `guns` balls spread across a small fan; `crew` shortens nothing here —
// reload is handled by the caller. Returns the new balls.
export function fireVolley(ship, angle, guns, rng) {
  const balls = [];
  const side = Math.sin(angle - ship.heading) >= 0 ? 1 : -1;
  for (let i = 0; i < guns; i += 1) {
    const spread = (i - (guns - 1) / 2) * 0.09 + (rng() - 0.5) * 0.05;
    const a = angle + spread;
    const along = (i - (guns - 1) / 2) * 14;
    balls.push({
      x: ship.x + Math.cos(ship.heading + side * Math.PI / 2) * 16 + Math.cos(ship.heading) * along,
      y: ship.y + Math.sin(ship.heading + side * Math.PI / 2) * 16 + Math.sin(ship.heading) * along,
      vx: Math.cos(a) * BALL_SPEED,
      vy: Math.sin(a) * BALL_SPEED,
      traveled: 0, range: CANNON_RANGE * (0.9 + rng() * 0.2),
      fromPlayer: ship.kind === 'player',
    });
  }
  ship.flash = 0.25;
  return balls;
}

// Step every ball; returns events: {type:'splash'|'hit', x, y, ball}.
export function stepBalls(balls, ships, dt) {
  const events = [];
  for (let i = balls.length - 1; i >= 0; i -= 1) {
    const b = balls[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.traveled += BALL_SPEED * dt;
    let spent = b.traveled >= b.range;
    if (!spent) {
      for (const s of ships) {
        if (s.hull <= 0) continue;
        if (b.fromPlayer && s.kind === 'player') continue;
        if (!b.fromPlayer && s.kind !== 'player') continue;
        const dx = b.x - s.x;
        const dy = b.y - s.y;
        if (dx * dx + dy * dy < 26 * 26) {
          s.hull -= CANNON_DAMAGE;
          events.push({ type: 'hit', x: b.x, y: b.y, ball: b, ship: s });
          spent = true;
          break;
        }
      }
    }
    if (spent) {
      if (b.traveled >= b.range) events.push({ type: 'splash', x: b.x, y: b.y, ball: b });
      balls.splice(i, 1);
    }
  }
  return events;
}

// The firing arc: a dashed curve from the ship toward the aim point,
// with a ring where the balls will fall. Drawn on the water, always.
export function drawCannonArc(ctx, ship, aimX, aimY, canFire) {
  const dx = aimX - ship.x;
  const dy = aimY - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 30) return;
  const aimAngle = Math.atan2(dy, dx);
  const range = Math.min(dist, CANNON_RANGE);
  const tx = ship.x + Math.cos(aimAngle) * range;
  const ty = ship.y + Math.sin(aimAngle) * range;
  const midX = (ship.x + tx) / 2 - Math.sin(aimAngle) * 26;
  const midY = (ship.y + ty) / 2 + Math.cos(aimAngle) * 26;
  ctx.save();
  ctx.strokeStyle = canFire ? 'rgba(255,220,120,0.85)' : 'rgba(255,220,120,0.35)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.quadraticCurveTo(midX, midY, tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);
  // Fall ring at the end of the arc.
  ctx.strokeStyle = canFire ? 'rgba(255,220,120,0.7)' : 'rgba(255,220,120,0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(tx, ty, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(tx, ty, 4, 0, Math.PI * 2);
  ctx.fillStyle = canFire ? 'rgba(255,220,120,0.9)' : 'rgba(255,220,120,0.4)';
  ctx.fill();
  ctx.restore();
}

export function drawBalls(ctx, balls) {
  ctx.fillStyle = '#1a1a1a';
  for (const b of balls) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// Splash rings: {x, y, age, life}. Pure decoration with a little weight.
export function makeSplashes() {
  return [];
}

export function addSplash(splashes, x, y) {
  splashes.push({ x, y, age: 0, life: 0.9 });
}

export function stepSplashes(splashes, dt) {
  for (let i = splashes.length - 1; i >= 0; i -= 1) {
    splashes[i].age += dt;
    if (splashes[i].age >= splashes[i].life) splashes.splice(i, 1);
  }
}

export function drawSplashes(ctx, splashes) {
  for (const s of splashes) {
    const f = s.age / s.life;
    ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - f)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 4 + f * 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.4 * (1 - f)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 2 + f * 14, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function makeRandom(seed) {
  return createRandom(seed);
}
