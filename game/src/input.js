// Keyboard and mouse: the helm, the sails, the guns and the trade keys.
// Keys are edge-triggered where the game wants one action per press.

export function makeInput() {
  return {
    left: false, right: false,
    sailUp: false, sailDown: false, // one-shot: main.js clears them each frame
    dock: false, // one-shot: open the trade panel
    fire: false, // held: keep firing while held, gated by reload
    pause: false, help: false, restart: false, confirm: false,
    mouseX: 0, mouseY: 0, mouseDown: false,
    anyKey: false,
  };
}

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'sailUp', KeyW: 'sailUp',
  ArrowDown: 'sailDown', KeyS: 'sailDown',
  KeyE: 'dock',
  Space: 'fire',
  KeyP: 'pause', KeyH: 'help', KeyR: 'restart', Enter: 'confirm',
};

export function bindInput(input, canvas) {
  const held = new Set();
  window.addEventListener('keydown', (ev) => {
    const name = KEYMAP[ev.code];
    if (!name) return;
    ev.preventDefault();
    input.anyKey = true;
    if (name === 'sailUp' || name === 'sailDown' || name === 'dock' ||
        name === 'pause' || name === 'help' || name === 'restart' || name === 'confirm') {
      if (!held.has(ev.code)) input[name] = true;
    } else {
      input[name] = true;
    }
    held.add(ev.code);
  });
  window.addEventListener('keyup', (ev) => {
    const name = KEYMAP[ev.code];
    if (!name) return;
    held.delete(ev.code);
    if (name !== 'sailUp' && name !== 'sailDown' && name !== 'dock' &&
        name !== 'pause' && name !== 'help' && name !== 'restart' && name !== 'confirm') {
      input[name] = false;
    }
  });
  canvas.addEventListener('mousemove', (ev) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (ev.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (ev.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (ev) => {
    if (ev.button === 0) { input.mouseDown = true; input.fire = true; }
  });
  window.addEventListener('mouseup', (ev) => {
    if (ev.button === 0) { input.mouseDown = false; input.fire = false; }
  });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
}

// Clear the one-shot keys after the frame has read them.
export function clearOneShots(input) {
  input.sailUp = false;
  input.sailDown = false;
  input.dock = false;
  input.pause = false;
  input.help = false;
  input.restart = false;
  input.confirm = false;
  input.anyKey = false;
}
