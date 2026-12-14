// Keyboard and mouse for Golden Hour Angler. One press does everything
// contextually — charge a cast, strike at a bite, reel, confirm — so the
// mouse button and SPACE are wired to the same press/release pair.

import { CAST } from './config.js';
import { PHASE, buyItem, closeShop, maxCastX, openShop, pressAction, releaseAction } from './world.js';
import { toggleMute, unlockAudio } from './audio.js';

/** Wire input on `canvas` to `world`. `toStage` maps client coords to stage coords. */
export function attachInput(canvas, world, toStage) {
  const press = () => {
    unlockAudio();
    if (world.phase === PHASE.FIGHT) world.reelHeld = true;
    else pressAction(world);
  };
  const release = () => {
    world.reelHeld = false;
    releaseAction(world);
  };

  canvas.addEventListener('pointermove', (event) => {
    const point = toStage(event.clientX, event.clientY);
    world.aimX = Math.min(maxCastX(world), Math.max(CAST.minX - 30, point.x));
  });
  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    press();
  });
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  const held = new Set();
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      held.add(key);
      press();
    } else if (key === 'b') {
      unlockAudio();
      if (world.phase === PHASE.SHOP) closeShop(world);
      else openShop(world);
    } else if (key === 'escape') {
      closeShop(world);
    } else if (key === 'p') {
      world.paused = !world.paused;
    } else if (key === 'm') {
      unlockAudio();
      toggleMute();
    } else if (['1', '2', '3', '4'].includes(key) && world.phase === PHASE.SHOP) {
      buyItem(world, ['rod', 'line', 'lure', 'bait'][Number(key) - 1]);
    } else if (key === 'arrowleft') {
      world.aimX = Math.max(CAST.minX - 30, world.aimX - 36);
    } else if (key === 'arrowright') {
      world.aimX = Math.min(maxCastX(world), world.aimX + 36);
    }
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if ((key === ' ' || key === 'enter') && held.has(key)) {
      held.delete(key);
      release();
    }
  });
  // Losing focus mid-reel should not leave the reel held forever.
  window.addEventListener('blur', () => {
    held.clear();
    release();
  });
}
