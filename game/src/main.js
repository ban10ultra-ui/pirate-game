// SALT & SAIL: the game loop, the screens, and the wiring between the
// helm, the world and the canvas. In shot mode (?shot=cover|broadside|
// harbor|storm&seed=N) the scene is staged once and held still, so a
// screenshot is the same frame every time it is taken.

import { VIEW_W, VIEW_H, STEP, GOODS } from './config.js';
import { createWorld, resetWorld, stepWorld, stepTitle, say, SCREEN_TITLE, SCREEN_PLAY, SCREEN_WIN, SCREEN_LOSE } from './world.js';
import { makeInput, bindInput, clearOneShots } from './input.js';
import { drawFrame, cameraFor } from './render.js';
import { stageShot } from './shots.js';
import { buyGood, sellGood, buyPowder, hireCrew } from './trade.js';
import { ensureAudio, boom, splash, clink, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = parseInt(params.get('seed') || '7', 10) || 7;

const world = createWorld(seed);
const input = makeInput();
input.mouseX = VIEW_W / 2;
input.mouseY = VIEW_H / 2 - 120;
bindInput(input, canvas);

let showHelp = false;
let paused = false;
let lastSplashCount = 0;
let lastFlash = 0;

// Trade clicks: buy on click, sell on Shift-click, in the panel's rows.
canvas.addEventListener('click', (ev) => {
  if (!world.tradePort || !world.tradeRows) return;
  const r = canvas.getBoundingClientRect();
  const x = (ev.clientX - r.left) * (canvas.width / r.width);
  const y = (ev.clientY - r.top) * (canvas.height / r.height);
  for (const row of world.tradeRows) {
    if (x >= row.x && x <= row.x + row.w && y >= row.y && y <= row.y + row.h) {
      const res = ev.shiftKey
        ? sellGood(world.hold, world.tradePort, row.good)
        : buyGood(world.hold, world.tradePort, row.good);
      say(world, res.why);
      if (res.ok) clink();
      return;
    }
  }
});

// Trade keys: 1-4 buy, Shift+1-4 sell, 5 powder, 6 hire crew.
window.addEventListener('keydown', (ev) => {
  if (!world.tradePort) return;
  const idx = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(ev.code);
  if (idx >= 0) {
    const good = GOODS[idx];
    const res = ev.shiftKey
      ? sellGood(world.hold, world.tradePort, good.id)
      : buyGood(world.hold, world.tradePort, good.id);
    say(world, res.why);
    if (res.ok) clink();
    ev.preventDefault();
    return;
  }
  if (ev.code === 'Digit5') {
    const res = buyPowder(world.hold);
    say(world, res.why);
    if (res.ok) clink();
    ev.preventDefault();
    return;
  }
  if (ev.code === 'Digit6') {
    const res = hireCrew(world.hold);
    say(world, res.why);
    if (res.ok) clink();
    ev.preventDefault();
  }
});

window.addEventListener('keydown', (ev) => {
  if (ev.code === 'KeyM') {
    const muted = toggleMute();
    say(world, muted ? 'Sound off.' : 'Sound on.');
  }
});

// Shot mode: stage once, then hold the frame still.
if (shotName) {
  stageShot(shotName, world, seed);
  world.mouse.x = VIEW_W / 2;
  world.mouse.y = VIEW_H / 2;
  drawFrame(ctx, world, false);
  statusEl.textContent = `SALT & SAIL — ${shotName} scene, seed ${seed}.`;
} else {
  requestAnimationFrame(loop);
}

let last = performance.now();
let acc = 0;

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  ensureAudio();

  // Aim follows the mouse, in world space.
  const cam = cameraFor(world);
  world.aim.x = cam.x + input.mouseX;
  world.aim.y = cam.y + input.mouseY;

  if (input.help) showHelp = !showHelp;
  if (input.pause && world.screen === SCREEN_PLAY) paused = !paused;
  if (input.restart && (world.screen === SCREEN_WIN || world.screen === SCREEN_LOSE)) {
    resetWorld(world, seed);
    world.screen = SCREEN_PLAY;
  }
  if (input.confirm && world.screen === SCREEN_TITLE) {
    world.screen = SCREEN_PLAY;
    say(world, 'Set sail! Find a port, buy cheap, sell dear.');
  }

  if (!paused && !showHelp) {
    acc += dt;
    while (acc >= STEP) {
      if (world.screen === SCREEN_TITLE) stepTitle(world, STEP);
      else if (world.screen === SCREEN_PLAY) stepWorld(world, input, STEP);
      acc -= STEP;
    }
  }
  clearOneShots(input);

  // Sounds for what just happened: one boom per broadside.
  if (world.player.flash > 0 && lastFlash <= 0) boom();
  lastFlash = world.player.flash;
  if (world.splashes.length > lastSplashCount) splash();
  lastSplashCount = world.splashes.length;

  drawFrame(ctx, world, showHelp);
  const phase = world.screen === SCREEN_TITLE ? 'title screen'
    : world.screen === SCREEN_WIN ? 'victory'
    : world.screen === SCREEN_LOSE ? 'defeat'
    : `sailing with ${world.hold.gold} gold and ${Math.round(world.player.hull)} hull`;
  statusEl.textContent = `SALT & SAIL — ${phase}.`;
}
