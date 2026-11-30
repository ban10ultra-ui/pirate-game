// Sound, made from nothing: a few WebAudio oscillators and noise, no
// files, no network. Silent until the player first touches the game.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  } catch {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function noiseBuffer(duration) {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buf;
}

function playNoise(duration, filterFreq, gainValue, when) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + (when || 0);
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(duration);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainValue, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t0);
  src.stop(t0 + duration);
}

function playTone(freq, duration, type, gainValue, slideTo) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainValue, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration);
}

// A broadside: a low boom, then a rumble.
export function boom() {
  playNoise(0.5, 220, 0.5);
  playTone(70, 0.4, 'sine', 0.4, 40);
}

// A ball hitting water or wood: a short splash.
export function splash() {
  playNoise(0.25, 900, 0.2);
}

// Gold changing hands: a bright clink.
export function clink() {
  playTone(1180, 0.12, 'triangle', 0.18);
  playTone(1560, 0.15, 'triangle', 0.12, 0);
  playTone(1560, 0.15, 'triangle', 0.12, 0);
}

// A creak of timber as the ship heels.
export function creak() {
  playTone(90, 0.5, 'sawtooth', 0.05, 70);
}
