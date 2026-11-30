// The sea itself: water, swell, chart marks, islands, reefs and storms.
// The swell is drawn, never driven: it bobs the ships a little and never
// takes the helm away from the player.

import { WORLD_W, WORLD_H, clamp, lerp } from './config.js';
import { createRandom, range } from './random.js';

// Pre-rolled decoration: wave strokes, depth soundings and seabirds, fixed
// per seed so the chart looks the same every time it is drawn.
export function makeSeaDecor(seed) {
  const rng = createRandom(seed);
  const strokes = [];
  for (let i = 0; i < 260; i += 1) {
    strokes.push({
      x: rng() * WORLD_W, y: rng() * WORLD_H,
      len: range(rng, 26, 70), phase: rng() * Math.PI * 2, speed: range(rng, 0.4, 1.1),
    });
  }
  const soundings = [];
  for (let i = 0; i < 60; i += 1) {
    soundings.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, depth: Math.floor(range(rng, 4, 42)) });
  }
  const birds = [];
  for (let i = 0; i < 24; i += 1) {
    birds.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, phase: rng() * Math.PI * 2 });
  }
  return { strokes, soundings, birds };
}

// Islands and reefs, placed by hand so the chart reads like a chart:
// three port islands and a scatter of reefs and rocks to dodge.
export function makeLandmarks() {
  return {
    islands: [
      { x: 4300, y: 700, r: 150, name: 'Rum Cay', palm: 9 },
      { x: 900, y: 2900, r: 150, name: 'Spice Atoll', palm: 11 },
      { x: 800, y: 700, r: 140, name: 'Sugar Shoal', palm: 7 },
      { x: 2900, y: 1900, r: 90, name: 'Wreck Rock', palm: 3 },
      { x: 4600, y: 2700, r: 80, name: 'Gull Rock', palm: 2 },
    ],
    reefs: [
      { x: 2100, y: 900, r: 90 }, { x: 3300, y: 1500, r: 110 },
      { x: 1600, y: 2100, r: 80 }, { x: 3900, y: 2100, r: 100 },
      { x: 2600, y: 3000, r: 90 }, { x: 1200, y: 1600, r: 70 },
    ],
  };
}

export function makeStorms(seed) {
  const rng = createRandom(seed + 77);
  const storms = [];
  for (let i = 0; i < 3; i += 1) {
    storms.push({
      x: range(rng, 600, WORLD_W - 600), y: range(rng, 600, WORLD_H - 600),
      r: range(rng, 260, 380), vx: range(rng, -8, 8), vy: range(rng, -6, 6),
      phase: rng() * Math.PI * 2,
    });
  }
  return storms;
}

export function updateStorms(storms, dt) {
  for (const s of storms) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.x < 300 || s.x > WORLD_W - 300) s.vx = -s.vx;
    if (s.y < 300 || s.y > WORLD_H - 300) s.vy = -s.vy;
  }
}

// Gentle swell: a height 0..1 at a world point and time. Purely visual.
export function swellAt(x, y, t) {
  return (
    Math.sin(x * 0.004 + t * 0.9) * 0.5 +
    Math.sin(y * 0.006 - t * 0.7) * 0.3 +
    Math.sin((x + y) * 0.002 + t * 0.5) * 0.2
  ) * 0.5 + 0.5;
}

function drawWaveStrokes(ctx, decor, cam, t) {
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const s of decor.strokes) {
    if (s.x < cam.x - 80 || s.x > cam.x + cam.w + 80 || s.y < cam.y - 80 || s.y > cam.y + cam.h + 80) continue;
    const wob = Math.sin(t * s.speed + s.phase) * 4;
    ctx.moveTo(s.x - s.len / 2, s.y + wob);
    ctx.quadraticCurveTo(s.x, s.y + wob - 5, s.x + s.len / 2, s.y + wob);
  }
  ctx.stroke();
}

function drawSoundings(ctx, decor, cam) {
  ctx.fillStyle = 'rgba(20,60,80,0.35)';
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'center';
  for (const s of decor.soundings) {
    if (s.x < cam.x || s.x > cam.x + cam.w || s.y < cam.y || s.y > cam.y + cam.h) continue;
    ctx.fillText(String(s.depth), s.x, s.y);
  }
}

function drawBirds(ctx, decor, cam, t) {
  ctx.strokeStyle = 'rgba(30,40,50,0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (const b of decor.birds) {
    if (b.x < cam.x || b.x > cam.x + cam.w || b.y < cam.y || b.y > cam.y + cam.h) continue;
    const flap = Math.sin(t * 3 + b.phase) * 3;
    const bx = b.x + Math.sin(t * 0.4 + b.phase) * 30;
    const by = b.y + Math.cos(t * 0.3 + b.phase) * 16;
    ctx.moveTo(bx - 7, by + flap);
    ctx.quadraticCurveTo(bx - 2, by - 3, bx, by);
    ctx.quadraticCurveTo(bx + 2, by - 3, bx + 7, by + flap);
  }
  ctx.stroke();
}

function drawIsland(ctx, isl, t) {
  // Sand rim, green heart, palms and a little surf ring.
  ctx.fillStyle = '#d9c48a';
  ctx.beginPath();
  ctx.arc(isl.x, isl.y, isl.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fae5a';
  ctx.beginPath();
  ctx.arc(isl.x, isl.y, isl.r * 0.78, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d8f43';
  ctx.beginPath();
  ctx.arc(isl.x - isl.r * 0.25, isl.y - isl.r * 0.2, isl.r * 0.4, 0, Math.PI * 2);
  ctx.fill();
  const surf = 0.5 + 0.5 * Math.sin(t * 1.2 + isl.x);
  ctx.strokeStyle = `rgba(255,255,255,${0.25 + surf * 0.25})`;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(isl.x, isl.y, isl.r + 6 + surf * 4, 0, Math.PI * 2);
  ctx.stroke();
  // Palms: a trunk and a fan of fronds.
  for (let i = 0; i < isl.palm; i += 1) {
    const a = (i / isl.palm) * Math.PI * 2 + isl.x * 0.01;
    const px = isl.x + Math.cos(a) * isl.r * 0.5;
    const py = isl.y + Math.sin(a) * isl.r * 0.5;
    ctx.strokeStyle = '#6b4a2a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + 4, py - 12);
    ctx.stroke();
    ctx.strokeStyle = '#3f7a33';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let f = 0; f < 5; f += 1) {
      const fa = -Math.PI / 2 + (f - 2) * 0.5;
      ctx.moveTo(px + 4, py - 12);
      ctx.quadraticCurveTo(px + 4 + Math.cos(fa) * 10, py - 12 + Math.sin(fa) * 8, px + 4 + Math.cos(fa) * 16, py - 12 + Math.sin(fa) * 12);
    }
    ctx.stroke();
  }
  // Chart label.
  ctx.fillStyle = 'rgba(20,40,60,0.75)';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(isl.name, isl.x, isl.y + isl.r + 22);
}

function drawReef(ctx, reef, t) {
  const glint = 0.5 + 0.5 * Math.sin(t * 1.6 + reef.x);
  ctx.fillStyle = 'rgba(190,170,120,0.55)';
  ctx.beginPath();
  ctx.arc(reef.x, reef.y, reef.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(255,255,255,${0.2 + glint * 0.2})`;
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.arc(reef.x, reef.y, reef.r - 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(20,40,60,0.5)';
  ctx.font = 'italic 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('shoal', reef.x, reef.y + 4);
}

function drawStorm(ctx, storm, t) {
  const g = ctx.createRadialGradient(storm.x, storm.y, 10, storm.x, storm.y, storm.r);
  g.addColorStop(0, 'rgba(28,32,58,0.78)');
  g.addColorStop(0.6, 'rgba(38,44,74,0.55)');
  g.addColorStop(1, 'rgba(38,44,74,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(storm.x, storm.y, storm.r, 0, Math.PI * 2);
  ctx.fill();
  // Cloud puffs: soft dark billows around the cell, edges fading out.
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2 + storm.phase;
    const rr = storm.r * (0.25 + ((i * 37) % 55) / 100);
    const px = storm.x + Math.cos(a) * rr;
    const py = storm.y + Math.sin(a) * rr;
    const pr = 42 + ((i * 29) % 24);
    const pg = ctx.createRadialGradient(px, py, 2, px, py, pr);
    pg.addColorStop(0, 'rgba(30,34,60,0.5)');
    pg.addColorStop(1, 'rgba(30,34,60,0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rain streaks inside the cell.
  ctx.strokeStyle = 'rgba(210,220,240,0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 44; i += 1) {
    const a = (i / 44) * Math.PI * 2 + storm.phase;
    const rr = ((i * 53) % 100) / 100 * storm.r * 0.85;
    const rx = storm.x + Math.cos(a) * rr;
    const ry = storm.y + Math.sin(a) * rr + ((t * 260 + i * 37) % 60);
    ctx.moveTo(rx, ry - 20);
    ctx.lineTo(rx - 4, ry);
  }
  ctx.stroke();
}

// Draw the whole sea for the camera rect {x, y, w, h}.
export function drawSea(ctx, decor, landmarks, storms, cam, t) {
  // Water: deep teal with a slow drifting gradient.
  const g = ctx.createLinearGradient(cam.x, cam.y, cam.x + cam.w * 0.3, cam.y + cam.h);
  g.addColorStop(0, '#175d6e');
  g.addColorStop(0.5, '#14607a');
  g.addColorStop(1, '#0f4f68');
  ctx.fillStyle = g;
  ctx.fillRect(cam.x, cam.y, cam.w, cam.h);
  // Faint chart grid.
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = Math.floor(cam.x / 260) * 260; gx < cam.x + cam.w; gx += 260) {
    ctx.moveTo(gx, cam.y);
    ctx.lineTo(gx, cam.y + cam.h);
  }
  for (let gy = Math.floor(cam.y / 260) * 260; gy < cam.y + cam.h; gy += 260) {
    ctx.moveTo(cam.x, gy);
    ctx.lineTo(cam.x + cam.w, gy);
  }
  ctx.stroke();
  drawWaveStrokes(ctx, decor, cam, t);
  drawSoundings(ctx, decor, cam);
  for (const reef of landmarks.reefs) drawReef(ctx, reef, t);
  for (const isl of landmarks.islands) drawIsland(ctx, isl, t);
  for (const s of storms) drawStorm(ctx, s, t);
  drawBirds(ctx, decor, cam, t);
  // World edge: the chart's border, so the sailor knows where the map ends.
  ctx.strokeStyle = 'rgba(230,220,180,0.5)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, WORLD_W - 6, WORLD_H - 6);
  ctx.strokeStyle = 'rgba(230,220,180,0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, WORLD_W - 28, WORLD_H - 28);
}
