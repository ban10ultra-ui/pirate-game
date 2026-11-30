// SALT & SAIL: tuning, goods, ports and names. One place for every number
// the game balances on, so a balance change is one edit here.

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const WORLD_W = 5200;
export const WORLD_H = 3600;
export const STEP = 1 / 60;

export const WIN_GOLD = 1000;
export const MAX_CREW = 40;
export const MAX_CARGO = 24;
export const MAX_POWDER = 20;
export const WAGE_PER_CREW = 1; // gold per crew, per wage tick (60 s)
export const WAGE_TICK = 60;

export const PLAYER_NAME = 'The Crimson Gull';
export const PLAYER_HULL = 100;
export const PLAYER_BASE_SPEED = 150;
export const PLAYER_TURN = 0.95; // radians per second at full speed
export const CANNON_RANGE = 430;
export const CANNON_RELOAD = 2.6; // seconds, at 10 crew
export const CANNON_DAMAGE = 12;
export const BALL_SPEED = 520;

// Wind: strength 0..1, direction in radians, drifts slowly.
export const WIND_MIN = 0.45;
export const WIND_MAX = 1.0;
export const WIND_DRIFT = 0.02; // radians per second of slow turning

// Goods: every port buys and sells every good, at its own prices.
export const GOODS = [
  { id: 'rum', name: 'Rum', color: '#c98a2b' },
  { id: 'spice', name: 'Spice', color: '#a34d2d' },
  { id: 'sugar', name: 'Sugar', color: '#e8dcc0' },
  { id: 'silk', name: 'Silk', color: '#7fb3d5' },
];

// Ports, spread so the sea is worth crossing in more than one direction.
export const PORTS = [
  {
    id: 'rumcay', name: 'Rum Cay', x: 4300, y: 700, r: 150,
    blurb: 'Rum flows cheap here.',
    prices: { rum: 6, spice: 22, sugar: 14, silk: 30 },
  },
  {
    id: 'spiceatoll', name: 'Spice Atoll', x: 900, y: 2900, r: 150,
    blurb: 'Spice is the coin of the south.',
    prices: { rum: 18, spice: 7, sugar: 16, silk: 26 },
  },
  {
    id: 'sugarshoal', name: 'Sugar Shoal', x: 800, y: 700, r: 140,
    blurb: 'Sweet sugar, dear silk.',
    prices: { rum: 14, spice: 18, sugar: 5, silk: 34 },
  },
];

export const ENEMY_TYPES = {
  raider: {
    name: 'Black-sailed Raider', hull: 34, speed: 165, turn: 1.05,
    guns: 2, reload: 3.4, bounty: 35, sailColor: '#1c1c22', hullColor: '#2e2a26',
  },
  frigate: {
    name: 'King’s Frigate', hull: 80, speed: 118, turn: 0.7,
    guns: 4, reload: 4.2, bounty: 90, sailColor: '#f2ead8', hullColor: '#3a2f2a',
  },
};

export const ENEMY_SPAWN_EVERY = 26; // seconds
export const ENEMY_MAX_ALIVE = 3;

// Sailing into the wind: how much of the ship's speed the wind allows,
// by the angle off the wind (0 = dead into it, 180 = running before it).
export function windFactor(angleOffWindDeg) {
  const a = angleOffWindDeg;
  if (a < 30) return 0.12;
  if (a < 60) return 0.45;
  if (a < 120) return 1.0;
  if (a < 160) return 0.8;
  return 0.6;
}

export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function angleDiff(a, b) {
  return Math.abs(wrapAngle(a - b));
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
