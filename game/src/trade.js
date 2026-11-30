// Cargo, crew and gold: the trading game. Cargo is heavy — it slows the
// ship and dulls the helm — and crew is quick hands, paid in gold. The
// trade is buying cheap at one port and selling dear at another.

import { GOODS, MAX_CARGO, MAX_CREW, MAX_POWDER, PORTS, WAGE_PER_CREW, WAGE_TICK, clamp } from './config.js';

export function makeHold() {
  return {
    gold: 40,
    crew: 10,
    powder: 12,
    cargo: { rum: 0, spice: 0, sugar: 0, silk: 0 },
    score: 0,
    wageIn: WAGE_TICK,
  };
}

export function cargoCount(hold) {
  return GOODS.reduce((n, g) => n + hold.cargo[g.id], 0);
}

export function cargoValue(hold, port) {
  return GOODS.reduce((n, g) => n + hold.cargo[g.id] * port.prices[g.id], 0);
}

// Cargo slows the ship: each unit takes a little speed and a little turn.
export function cargoPenalty(hold) {
  const frac = cargoCount(hold) / MAX_CARGO;
  return { speed: 1 - frac * 0.35, turn: 1 - frac * 0.25 };
}

// Crew quickens the guns: reload falls as the crew grows, to a floor.
export function reloadSeconds(hold, base) {
  const frac = hold.crew / MAX_CREW;
  return base * (1.35 - 0.7 * frac);
}

export function buyGood(hold, port, goodId) {
  const price = port.prices[goodId];
  if (hold.gold < price) return { ok: false, why: 'Not enough gold.' };
  if (cargoCount(hold) >= MAX_CARGO) return { ok: false, why: 'The hold is full.' };
  hold.gold -= price;
  hold.cargo[goodId] += 1;
  return { ok: true, why: `Bought 1 ${nameOf(goodId)} for ${price} gold.` };
}

export function sellGood(hold, port, goodId) {
  if (hold.cargo[goodId] <= 0) return { ok: false, why: `No ${nameOf(goodId)} in the hold.` };
  const price = port.prices[goodId];
  hold.gold += price;
  hold.cargo[goodId] -= 1;
  return { ok: true, why: `Sold 1 ${nameOf(goodId)} for ${price} gold.` };
}

export function buyPowder(hold) {
  if (hold.gold < 10) return { ok: false, why: 'Not enough gold.' };
  if (hold.powder >= MAX_POWDER) return { ok: false, why: 'Powder room is full.' };
  hold.gold -= 10;
  hold.powder += 1;
  return { ok: true, why: 'Bought 1 powder for 10 gold.' };
}

export function hireCrew(hold) {
  if (hold.gold < 15) return { ok: false, why: 'Not enough gold.' };
  if (hold.crew >= MAX_CREW) return { ok: false, why: 'No berth left for crew.' };
  hold.gold -= 15;
  hold.crew += 1;
  return { ok: true, why: 'A sailor signs on. Crew grows quicker hands.' };
}

export function nameOf(goodId) {
  return GOODS.find((g) => g.id === goodId).name;
}

// Wages tick down once a minute: pay the crew or lose them.
export function stepWages(hold, dt, onMessage) {
  hold.wageIn -= dt;
  if (hold.wageIn > 0) return;
  hold.wageIn = WAGE_TICK;
  const due = hold.crew * WAGE_PER_CREW;
  if (hold.gold >= due) {
    hold.gold -= due;
    onMessage(`Paid the crew ${due} gold in wages.`);
  } else if (hold.crew > 4) {
    hold.crew -= 1;
    hold.gold = 0;
    onMessage('No gold for wages — a sailor jumps ship.');
  } else {
    hold.gold = 0;
    onMessage('No gold for wages — the crew grumbles.');
  }
}

// The nearest port within docking range, or null.
export function nearPort(x, y) {
  for (const p of PORTS) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < p.r + 90) return p;
  }
  return null;
}

export function portById(id) {
  return PORTS.find((p) => p.id === id);
}
