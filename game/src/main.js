// Golden Hour Angler — entry point. Sets up the canvas, runs the world in
// fixed steps, drains sound events, and paints each frame. With ?shot= in
// the URL it stages a screenshot scene and holds it still instead.

import { STAGE } from './config.js';
import { makeRandom, seedFromUrl } from './random.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';
import { attachInput } from './input.js';
import { playEvent } from './audio.js';
import { createWorld, updateWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const world = createWorld(makeRandom(seedFromUrl()));
const shotName = new URLSearchParams(location.search).get('shot');
const staged = shotName ? stageShot(shotName, world) : false;

let scale = 1;
let offsetX = 0;
let offsetY = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  scale = Math.min(canvas.width / STAGE.width, canvas.height / STAGE.height);
  offsetX = (canvas.width - STAGE.width * scale) / 2;
  offsetY = (canvas.height - STAGE.height * scale) / 2;
}
window.addEventListener('resize', resize);
resize();

function toStage(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const px = ((clientX - rect.left) / rect.width) * canvas.width;
  const py = ((clientY - rect.top) / rect.height) * canvas.height;
  return { x: (px - offsetX) / scale, y: (py - offsetY) / scale };
}

if (!staged) attachInput(canvas, world, toStage);

function paint() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#1d2440';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  drawGame(ctx, world);
}

const STEP = 1 / 120;
let accumulator = 0;
let lastTime = performance.now();
let announced = '';

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  if (!staged) {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      updateWorld(world, STEP);
      accumulator -= STEP;
    }
    // Sound events arrive as name, or name + numeric detail pairs.
    while (world.events.length > 0) {
      const name = world.events.shift();
      const detail = typeof world.events[0] === 'number' ? world.events.shift() : 0;
      playEvent(name, detail);
    }
    const line = world.message && world.clock < world.message.until ? world.message.text : '';
    if (line !== announced) {
      announced = line;
      status.textContent = line;
    }
  }
  paint();
}
requestAnimationFrame(frame);
