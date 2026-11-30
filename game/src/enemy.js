// Enemy captains: raiders and frigates that hunt the player, keep a
// firing distance, and loose broadsides when the arc is right.

import { ENEMY_TYPES, ENEMY_MAX_ALIVE, ENEMY_SPAWN_EVERY, WORLD_W, WORLD_H, angleDiff, clamp, wrapAngle } from './config.js';
import { makeShip, stepShip } from './ship.js';
import { fireVolley } from './cannons.js';
import { pick, range } from './random.js';

export function makeEnemies() {
  return { list: [], spawnIn: 8, rngSeed: 4242 };
}

// Pick a spawn point on the horizon: just off the edge nearest the
// player, so the enemy sail appears on the horizon and closes in.
function spawnPoint(rng, player) {
  const edge = Math.floor(rng() * 4);
  const m = 120;
  if (edge === 0) return { x: player.x + range(rng, -700, 700), y: m };
  if (edge === 1) return { x: player.x + range(rng, -700, 700), y: WORLD_H - m };
  if (edge === 2) return { x: m, y: player.y + range(rng, -700, 700) };
  return { x: WORLD_W - m, y: player.y + range(rng, -700, 700) };
}

export function updateEnemies(enemies, player, balls, rng, dt, t, onSunk) {
  enemies.spawnIn -= dt;
  const alive = enemies.list.filter((e) => e.hull > 0).length;
  if (enemies.spawnIn <= 0 && alive < ENEMY_MAX_ALIVE) {
    enemies.spawnIn = ENEMY_SPAWN_EVERY;
    const type = rng() < 0.62 ? 'raider' : 'frigate';
    const p = spawnPoint(rng, player);
    const ship = makeShip(type, p.x, p.y, Math.atan2(player.y - p.y, player.x - p.x));
    ship.type = ENEMY_TYPES[type];
    ship.ai = { state: 'chase', fireIn: range(rng, 2, 4) };
    enemies.list.push(ship);
  }
  for (let i = enemies.list.length - 1; i >= 0; i -= 1) {
    const e = enemies.list[i];
    if (e.hull <= 0) {
      onSunk(e);
      enemies.list.splice(i, 1);
      continue;
    }
    steerEnemy(e, player, dt);
    e.reload -= dt;
    if (e.reload <= 0) {
      const d = Math.hypot(player.x - e.x, player.y - e.y);
      if (d < 460) {
        const aim = Math.atan2(player.y - e.y, player.x - e.x);
        const side = Math.abs(wrapAngle(aim - e.heading));
        // Fire when the player is roughly abeam: a broadside, not a chase gun.
        if (side > 0.9 && side < 2.3) {
          balls.push(...fireVolley(e, aim, e.type.guns, rng));
          e.reload = e.type.reload * (0.85 + rng() * 0.3);
        }
      }
    }
  }
}

// Steer toward the player, then hold a firing ring around them.
function steerEnemy(e, player, dt) {
  const d = Math.hypot(player.x - e.x, player.y - e.y);
  const toPlayer = Math.atan2(player.y - e.y, player.x - e.x);
  let want;
  if (d > 420) {
    want = toPlayer;
    e.sail = 2;
  } else if (d < 280) {
    // Too close: turn away and open the range again.
    want = toPlayer + Math.PI * 0.7;
    e.sail = 1;
  } else {
    // On the ring: sail across the player's bow, guns to bear.
    want = toPlayer + Math.PI / 2;
    e.sail = 2;
  }
  const diff = wrapAngle(want - e.heading);
  const steer = clamp(diff * 1.6, -1, 1);
  // Enemy captains always find the wind: sail them at beam reach so
  // their speed never depends on which way they point.
  stepShip(e, steer, 0, e.heading + Math.PI / 2, 1, dt, 0);
  e.x = clamp(e.x, 40, WORLD_W - 40);
  e.y = clamp(e.y, 40, WORLD_H - 40);
}
