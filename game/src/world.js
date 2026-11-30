// The world: one state for the whole game — the player, the sea, the
// wind, the enemies, the balls, the loot and the ledger. One step moves
// everything; one reset starts a fresh voyage.

import {
  PLAYER_HULL, STEP, WIN_GOLD, WORLD_W, WORLD_H, WIND_MIN, WIND_MAX,
  WIND_DRIFT, clamp, wrapAngle,
} from './config.js';
import { createRandom, range } from './random.js';
import { makeSeaDecor, makeLandmarks, makeStorms, updateStorms } from './sea.js';
import { makeShip, stepShip, clampToWorld } from './ship.js';
import { fireVolley, stepBalls, addSplash, stepSplashes } from './cannons.js';
import { updateEnemies, makeEnemies } from './enemy.js';
import {
  makeHold, cargoPenalty, reloadSeconds, stepWages, nearPort,
} from './trade.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';

export function createWorld(seed) {
  const rng = createRandom(seed);
  const world = {
    seed,
    rng,
    time: 0,
    screen: SCREEN_TITLE,
    player: makeShip('player', WORLD_W / 2, WORLD_H / 2, -Math.PI / 2),
    hold: makeHold(),
    windDir: -Math.PI * 0.75,
    windStrength: 0.8,
    windTarget: 0.8,
    windTurn: 0,
    decor: makeSeaDecor(seed),
    landmarks: makeLandmarks(),
    storms: makeStorms(seed),
    enemies: makeEnemies(),
    balls: [],
    splashes: [],
    loot: [],
    messages: [],
    tradePort: null, // the port whose trade panel is open, or null
    aim: { x: WORLD_W / 2, y: WORLD_H / 2 - 300 },
    mouse: { x: 0, y: 0, down: false },
    stats: { sunk: 0, traded: 0, salved: 0 },
    wreckIn: 14,
    gameOver: null,
  };
  return world;
}

export function resetWorld(world, seed) {
  const fresh = createWorld(seed);
  Object.assign(world, fresh);
}

export function say(world, text) {
  world.messages.push({ text, age: 0 });
  if (world.messages.length > 4) world.messages.shift();
}

function stepMessages(world, dt) {
  for (let i = world.messages.length - 1; i >= 0; i -= 1) {
    world.messages[i].age += dt;
    if (world.messages[i].age > 6) world.messages.splice(i, 1);
  }
}

// Wind: slow turn, slow breathing of strength, and the odd gust.
function stepWind(world, dt) {
  world.windTurn += (world.rng() - 0.5) * WIND_DRIFT * dt * 4;
  world.windDir = wrapAngle(world.windDir + world.windTurn * dt);
  if (world.rng() < dt * 0.05) world.windTarget = WIND_MIN + world.rng() * (WIND_MAX - WIND_MIN);
  world.windStrength += (world.windTarget - world.windStrength) * dt * 0.2;
}

function collideLandmarks(world) {
  const p = world.player;
  for (const isl of world.landmarks.islands) {
    const d = Math.hypot(p.x - isl.x, p.y - isl.y);
    if (d < isl.r + 14) {
      pushOut(p, isl.x, isl.y, isl.r + 14);
      damageHull(world, 6, 'The hull scrapes the shore.');
    }
  }
  for (const reef of world.landmarks.reefs) {
    const d = Math.hypot(p.x - reef.x, p.y - reef.y);
    if (d < reef.r) {
      pushOut(p, reef.x, reef.y, reef.r);
      p.speed *= 0.4;
      damageHull(world, 2, 'The keel grinds a reef.');
    }
  }
}

function pushOut(ship, cx, cy, r) {
  const dx = ship.x - cx;
  const dy = ship.y - cy;
  const d = Math.hypot(dx, dy) || 1;
  ship.x = cx + (dx / d) * r;
  ship.y = cy + (dy / d) * r;
  ship.speed *= 0.5;
}

let lastDamageSay = -10;
function damageHull(world, amount, text) {
  if (world.time - lastDamageSay < 2) return;
  lastDamageSay = world.time;
  world.player.hull -= amount;
  say(world, text);
}

function stepLoot(world, dt) {
  // A wreck drifts by now and then: sail over it to salvage.
  world.wreckIn -= dt;
  if (world.wreckIn <= 0) {
    world.wreckIn = 26 + world.rng() * 20;
    const a = world.rng() * Math.PI * 2;
    world.loot.push({
      x: clamp(world.player.x + Math.cos(a) * 700, 100, WORLD_W - 100),
      y: clamp(world.player.y + Math.sin(a) * 700, 100, WORLD_H - 100),
      kind: world.rng() < 0.5 ? 'gold' : 'cargo',
      amount: 15 + Math.floor(world.rng() * 25),
      age: 0,
    });
    say(world, 'A wreck drifts nearby — salvage it!');
  }
  for (let i = world.loot.length - 1; i >= 0; i -= 1) {
    const l = world.loot[i];
    l.age += dt;
    if (l.age > 45) { world.loot.splice(i, 1); continue; }
    if (Math.hypot(l.x - world.player.x, l.y - world.player.y) < 46) {
      if (l.kind === 'gold') {
        world.hold.gold += l.amount;
        say(world, `Salvaged ${l.amount} gold from the wreck.`);
      } else {
        world.hold.gold += l.amount;
        say(world, `Salvaged cargo worth ${l.amount} gold.`);
      }
      world.stats.salved += 1;
      world.loot.splice(i, 1);
    }
  }
}

function onEnemySunk(world, enemy) {
  world.stats.sunk += 1;
  const bounty = enemy.type.bounty;
  world.hold.gold += bounty;
  world.hold.score += 25;
  say(world, `Sank the ${enemy.type.name}! +${bounty} gold bounty.`);
  // A little loot floats where she went down.
  world.loot.push({
    x: enemy.x, y: enemy.y, kind: 'gold',
    amount: 10 + Math.floor(world.rng() * 15), age: 0,
  });
}

export function playerFire(world) {
  const p = world.player;
  if (p.reload > 0) return;
  if (world.hold.powder <= 0) {
    say(world, 'Out of powder! Buy more at a port.');
    p.reload = 0.5;
    return;
  }
  const aim = Math.atan2(world.aim.y - p.y, world.aim.x - p.x);
  world.balls.push(...fireVolley(p, aim, 3, world.rng));
  world.hold.powder -= 1;
  p.reload = reloadSeconds(world.hold, 2.6);
}

// One fixed step of the whole game while playing.
export function stepWorld(world, input, dt) {
  world.time += dt;
  stepWind(world, dt);
  updateStorms(world.storms, dt);
  stepMessages(world, dt);
  stepWages(world.hold, dt, (text) => say(world, text));
  stepLoot(world, dt);

  const p = world.player;
  const penalty = cargoPenalty(world.hold);
  const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (input.sailUp) p.sail = clamp(p.sail + 1, 0, 2);
  if (input.sailDown) p.sail = clamp(p.sail - 1, 0, 2);
  // Apply the cargo penalty through a slower base speed.
  const savedBase = p.baseSpeed;
  p.baseSpeed = savedBase * penalty.speed;
  const savedTurn = p.turnRate;
  p.turnRate = savedTurn * penalty.turn;
  stepShip(p, steer, 0, world.windDir, world.windStrength, dt, world.time);
  p.baseSpeed = savedBase;
  p.turnRate = savedTurn;
  clampToWorld(p, WORLD_W, WORLD_H, 40);
  collideLandmarks(world);
  if (input.fire) playerFire(world);
  if (p.reload > 0) p.reload -= dt;

  // Storms gust the wind and roughen the sea near them.
  for (const s of world.storms) {
    if (Math.hypot(p.x - s.x, p.y - s.y) < s.r) {
      world.windStrength = Math.min(1, world.windStrength + dt * 0.1);
    }
  }

  updateEnemies(world.enemies, p, world.balls, world.rng, dt, world.time, (e) => onEnemySunk(world, e));
  const events = stepBalls(world.balls, [p, ...world.enemies.list], dt);
  for (const ev of events) {
    if (ev.type === 'splash') addSplash(world.splashes, ev.x, ev.y);
    if (ev.type === 'hit' && ev.ship.kind === 'player') say(world, 'A cannonball finds us!');
  }
  stepSplashes(world.splashes, dt);

  // Docking: near a port, E opens the trade panel; sailing away closes it.
  const port = nearPort(p.x, p.y);
  if (input.dock && port) world.tradePort = port;
  if (!port) world.tradePort = null;

  // Win and lose.
  if (world.hold.gold >= WIN_GOLD && world.screen === SCREEN_PLAY) {
    world.screen = SCREEN_WIN;
    world.gameOver = 'win';
  }
  if (p.hull <= 0 && world.screen === SCREEN_PLAY) {
    p.hull = 0;
    world.screen = SCREEN_LOSE;
    world.gameOver = 'lose';
  }
}

// Title screen drift: the ship sails itself in a slow circle.
export function stepTitle(world, dt) {
  world.time += dt;
  stepWind(world, dt);
  updateStorms(world.storms, dt);
  const p = world.player;
  stepShip(p, 0.25, 0, world.windDir, world.windStrength, dt, world.time);
  clampToWorld(p, WORLD_W, WORLD_H, 200);
}
