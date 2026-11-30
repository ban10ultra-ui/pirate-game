// Screenshot scenes: each one plays the real rules forward from a fresh
// voyage for a fixed stretch, steered by a small autopilot, so the frame
// is what a real game looks like and the same seed always gives the
// same frame. The autopilot never touches the world's own random stream:
// it rolls its own, so the world stays the same for every scene.

import { STEP, WORLD_W, WORLD_H, PORTS, wrapAngle } from './config.js';
import { createRandom } from './random.js';
import { resetWorld, stepWorld, say, playerFire, SCREEN_PLAY } from './world.js';
import { makeShip } from './ship.js';
import { ENEMY_TYPES } from './config.js';
import { stepBalls } from './cannons.js';

const PILOT_RNG = 13579;

function runSteps(world, pilot, seconds, rng) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const input = pilot(world, rng);
    stepWorld(world, input, STEP);
    if (world.screen !== SCREEN_PLAY) break;
  }
}

// Steer the helm toward a point, keep full sail, fire when an enemy is
// near the aim. `fireAt` is a function(world) returning a point or null.
function makePilot(target, fireAt) {
  return function pilot(world) {
    const p = world.player;
    const want = Math.atan2(target.y - p.y, target.x - p.x);
    const diff = wrapAngle(want - p.heading);
    const input = {
      left: diff < -0.08, right: diff > 0.08,
      sailUp: false, sailDown: false, dock: false,
      fire: false, pause: false, help: false, restart: false, confirm: false,
      mouseX: 0, mouseY: 0, mouseDown: false, anyKey: false,
    };
    if (p.sail < 2) input.sailUp = true;
    const aim = fireAt ? fireAt(world) : null;
    if (aim) {
      world.aim.x = aim.x;
      world.aim.y = aim.y;
      input.fire = p.reload <= 0 && world.hold.powder > 0;
    }
    return input;
  };
}

// Put an enemy on the horizon in the given direction from the player.
function placeEnemy(world, angleDeg, dist, type) {
  const a = angleDeg * Math.PI / 180;
  const e = makeShip(type, world.player.x + Math.cos(a) * dist, world.player.y + Math.sin(a) * dist, a + Math.PI);
  e.type = ENEMY_TYPES[type];
  e.ai = { state: 'chase', fireIn: 2 };
  world.enemies.list.push(e);
  return e;
}

/**
 * Set `world` to the named scene and return the screen to draw.
 * cover: the whole game at once — ship under sail, cargo panel, an
 *   enemy sail on the horizon, and a cannon arc on the water.
 * broadside: close action — a volley in flight, splashes, an enemy near.
 * harbor: docked at Rum Cay with the trade panel open.
 * storm: inside a storm cell, rain and heavy swell, enemy on the horizon.
 */
export function stageShot(name, world, seed) {
  const rng = createRandom(PILOT_RNG);
  resetWorld(world, seed);
  world.screen = SCREEN_PLAY;
  const p = world.player;

  if (name === 'broadside') {
    p.x = WORLD_W / 2;
    p.y = WORLD_H / 2;
    p.heading = -0.4;
    p.sail = 2;
    p.speed = 120;
    const foe = placeEnemy(world, -20, 330, 'raider');
    foe.heading = Math.PI + 0.3;
    runSteps(world, makePilot({ x: foe.x, y: foe.y }, (w) => ({ x: foe.x, y: foe.y })), 1.2, rng);
    // One fresh volley right at the frame, balls a third of the way there.
    world.aim.x = foe.x;
    world.aim.y = foe.y;
    p.reload = 0;
    playerFire(world);
    stepBalls(world.balls, [p, ...world.enemies.list], 0.35);
    return SCREEN_PLAY;
  }

  if (name === 'harbor') {
    const port = PORTS.find((q) => q.id === 'rumcay');
    p.x = 4080;
    p.y = 960;
    p.heading = -0.8;
    p.sail = 1;
    world.hold.cargo = { rum: 3, spice: 5, sugar: 2, silk: 1 };
    world.hold.gold = 180;
    world.hold.crew = 14;
    placeEnemy(world, 30, 900, 'frigate');
    // Sail to a point off the island's south shore, inside docking range.
    runSteps(world, makePilot({ x: 4250, y: 880 }, null), 3, rng);
    world.tradePort = port;
    return SCREEN_PLAY;
  }

  if (name === 'storm') {
    // Open water south-west of Wreck Rock: inside a storm cell, clear of land.
    p.x = 1800;
    p.y = 2600;
    p.heading = 0.6;
    p.sail = 2;
    p.speed = 130;
    world.storms[0].x = p.x + 60;
    world.storms[0].y = p.y - 40;
    world.storms[0].r = 380;
    runSteps(world, makePilot({ x: 2400, y: 2900 }, null), 2.5, rng);
    // The enemy sail goes on the horizon after the sail, so it lands
    // in frame, upper right, clear of the panels.
    placeEnemy(world, -35, 480, 'raider');
    world.aim.x = p.x + 300;
    world.aim.y = p.y - 260;
    return SCREEN_PLAY;
  }

  // cover: everything at once.
  p.x = 2600;
  p.y = 1700;
  p.heading = -0.5;
  p.sail = 2;
  p.speed = 130;
  world.hold.cargo = { rum: 4, spice: 2, sugar: 6, silk: 0 };
  world.hold.gold = 240;
  const foe = placeEnemy(world, -35, 560, 'raider');
  foe.heading = Math.PI + 0.5;
  say(world, 'An enemy sail on the horizon!');
  runSteps(world, makePilot({ x: 3100, y: 1400 }, (w) => ({ x: foe.x, y: foe.y })), 2.2, rng);
  return SCREEN_PLAY;
}
