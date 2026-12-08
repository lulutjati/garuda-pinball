// Garuda Pinball — boot and game loop.
//
// Sets up the canvas (720x1200, drawn in the table's 540x900 logical
// units), wires input and sound, and runs the fixed-step world. The
// world is exposed as window.__game so a play-test can read it, and
// ?shot= stages a still scene for screenshots instead of playing.

import { VIEW } from './config.js';
import { World } from './world.js';
import { render } from './render.js';
import { Sound } from './audio.js';
import { bindInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.canvasWidth;
canvas.height = VIEW.canvasHeight;
ctx.scale(VIEW.canvasWidth / VIEW.width, VIEW.canvasHeight / VIEW.height);

const world = new World();
window.__game = world;
const sound = new Sound();
bindInput(world, sound, canvas);

const status = document.getElementById('status');
function updateStatus() {
  const s = world.state;
  status.textContent =
    s.phase === 'attract'
      ? 'Garuda Pinball — press Enter to play'
      : `Ball ${s.ball}/3 · Score ${s.score.toLocaleString('en-US')} · x${s.mult}` +
        (s.phase === 'gameover' ? ' · Game over — press Enter to play again' : '');
}

// Each world event gets its sound once.
let lastHeard = '';
const BUMPER_BASE = [196, 220, 175];
function hearEvents() {
  const e = world.state.lastEvent;
  if (e === lastHeard) return;
  lastHeard = e;
  if (e.startsWith('bumper')) sound.gong(BUMPER_BASE[Number(e.slice(6))] || 196);
  else if (e.startsWith('target')) sound.pluck(740);
  else if (e.startsWith('sling')) sound.thump();
  else if (e === 'lock') sound.gong(131, 0.3, 1.8);
  else if (e === 'eruption') sound.eruption();
  else if (e === 'jackpot') { sound.eruption(); sound.gong(262, 0.3, 2); }
  else if (e === 'save') sound.pluck(880);
  else if (e === 'launch') sound.pluck(330, 0.08);
  else if (e === 'ramp') sound.pluck(523, 0.12);
}

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  // A staged still: one frame, then tell the screenshot tool it is ready.
  if (stageShot(world, shot)) {
    updateStatus();
    render(ctx, world);
    window.__shotReady = true;
  }
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000);
    last = now;
    world.update(dt);
    hearEvents();
    render(ctx, world);
    updateStatus();
    requestAnimationFrame(frame);
  }
  render(ctx, world);
  updateStatus();
  requestAnimationFrame(frame);
}
