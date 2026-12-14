// Painting the lake at golden hour. The palette is keyed to world.dayTime:
// the day opens in warm afternoon gold and closes in violet dusk, and the
// sun sinks to meet the water as the quota clock runs down.

import { ANGLER, DOCK, ROD_TIP, STAGE, WATER_Y } from './config.js';

function lerp(a, b, t) { return a + (b - a) * t; }

function parseColor(color) {
  if (color.startsWith('#')) return [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return color.match(/\d+/g).slice(0, 3).map(Number); // an rgb() from an earlier mix
}

function mixColor(colorA, colorB, t) {
  const pa = parseColor(colorA);
  const pb = parseColor(colorB);
  const mixed = pa.map((v, i) => Math.round(lerp(v, pb[i], t)));
  return `rgb(${mixed[0]},${mixed[1]},${mixed[2]})`;
}

/** The sky/sun/water colours for a moment of the day (0..1). */
export function palette(dayTime) {
  const t = Math.min(1, Math.max(0, dayTime));
  return {
    skyTop: mixColor('#3d6ea5', '#241a4d', t),
    skyMid: mixColor('#e8906f', '#7a3b69', t),
    skyLow: mixColor('#ffd9a0', '#e86a5e', t),
    sun: mixColor('#fff3c4', '#ff9d5c', t),
    waterTop: mixColor('#e8a06a', '#8a4a6e', t),
    waterDeep: mixColor('#2e5f7a', '#1d2440', t),
    farHill: mixColor('#7a6a8a', '#372a52', t),
    nearHill: mixColor('#4a4a68', '#241c3d', t),
    pine: mixColor('#2c4038', '#16182b', t),
  };
}

export function sunPosition(dayTime) {
  return { x: 905, y: lerp(150, WATER_Y - 26, Math.pow(dayTime, 0.85)) };
}

function drawSky(ctx, world, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STAGE.width, WATER_Y + 2);

  // Early stars fade in as dusk deepens.
  if (world.dayTime > 0.55) {
    ctx.save();
    ctx.globalAlpha = (world.dayTime - 0.55) * 1.6;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 70; i += 1) {
      const x = (i * 173) % STAGE.width;
      const y = (i * 97) % 240;
      const twinkle = 0.5 + 0.5 * Math.sin(world.clock * 2 + i * 1.7);
      ctx.globalAlpha = (world.dayTime - 0.55) * 1.4 * twinkle;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.restore();
  }

  // The sun, with a soft halo.
  const sun = sunPosition(world.dayTime);
  const halo = ctx.createRadialGradient(sun.x, sun.y, 10, sun.x, sun.y, 190);
  halo.addColorStop(0, 'rgba(255,214,140,0.55)');
  halo.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sun.x - 200, sun.y - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, 44, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds, lit from below.
  ctx.fillStyle = 'rgba(255,205,170,0.5)';
  for (let i = 0; i < 6; i += 1) {
    const cx = ((i * 263 + world.clock * (4 + i)) % (STAGE.width + 320)) - 160;
    const cy = 56 + (i % 3) * 52;
    cloud(ctx, cx, cy, 0.8 + (i % 3) * 0.35);
  }
  // Distant birds heading home.
  ctx.strokeStyle = 'rgba(40,30,60,0.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const bx = ((world.clock * 22 + i * 90) % (STAGE.width + 200)) - 100;
    const by = 92 + Math.sin(world.clock * 1.4 + i * 2) * 8 + (i % 2) * 18;
    const flap = Math.sin(world.clock * 7 + i * 1.3) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by + flap);
    ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 3, bx + 9, by + flap);
    ctx.stroke();
  }
}

function cloud(ctx, x, y, scale) {
  // A cluster of overlapping puffs in one path, so the translucent fill
  // paints once and never bands where the puffs overlap.
  const puffs = [[-52, 6, 30], [-24, -6, 38], [8, -12, 44], [40, -4, 36], [64, 7, 26]];
  ctx.beginPath();
  for (const [dx, dy, r] of puffs) {
    ctx.moveTo(x + (dx + r) * scale, y + dy * scale);
    ctx.arc(x + dx * scale, y + dy * scale, r * scale, 0, Math.PI * 2);
  }
  ctx.rect(x - 78 * scale, y + 2 * scale, 156 * scale, 12 * scale);
  ctx.fill();
}

function hillPath(ctx, baseY, peaks) {
  ctx.beginPath();
  ctx.moveTo(-20, WATER_Y + 2);
  let x = -20;
  for (const [width, height] of peaks) {
    ctx.quadraticCurveTo(x + width / 2, baseY - height, x + width, baseY - height * 0.25);
    x += width;
  }
  ctx.lineTo(STAGE.width + 20, WATER_Y + 2);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, baseY, height, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2, baseY - height * 0.18, 4, height * 0.18);
  for (let tier = 0; tier < 3; tier += 1) {
    const w = height * (0.42 - tier * 0.1);
    const y = baseY - height * (0.16 + tier * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x, y - height * 0.42);
    ctx.lineTo(x + w / 2, y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawShore(ctx, world, pal) {
  ctx.fillStyle = pal.farHill;
  hillPath(ctx, WATER_Y - 58, [[300, 120], [340, 168], [300, 96], [420, 140]]);
  ctx.fillStyle = pal.nearHill;
  hillPath(ctx, WATER_Y - 16, [[260, 62], [380, 92], [320, 54], [400, 78]]);
  // Pine treeline along the far shore, denser on the right.
  for (let i = 0; i < 46; i += 1) {
    const x = 300 + i * 21 + ((i * 37) % 13);
    const h = 34 + ((i * 53) % 40);
    pine(ctx, x, WATER_Y - 4, h, pal.pine);
  }
  for (let i = 0; i < 9; i += 1) {
    pine(ctx, 12 + i * 30, WATER_Y - 2, 52 + ((i * 41) % 46), pal.pine);
  }
}

function drawWater(ctx, world, pal) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, STAGE.height);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.24, mixColor(pal.waterTop, pal.waterDeep, 0.55));
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, STAGE.width, STAGE.height - WATER_Y);

  // The sun's glitter path.
  const sun = sunPosition(world.dayTime);
  ctx.save();
  for (let row = 0; row < 26; row += 1) {
    const y = WATER_Y + 8 + row * 10;
    const spread = 26 + row * 7;
    const wobble = Math.sin(world.clock * 2.6 + row * 1.9) * 12;
    ctx.globalAlpha = 0.34 * (1 - row / 30);
    ctx.fillStyle = '#ffd98f';
    const w = spread * (0.55 + 0.45 * Math.sin(world.clock * 3.4 + row * 2.7) ** 2);
    ctx.fillRect(sun.x - w / 2 + wobble, y, w, 3);
  }
  ctx.restore();

  // Gentle wave strokes across the surface.
  ctx.strokeStyle = 'rgba(255,230,200,0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 34; i += 1) {
    const y = WATER_Y + 10 + ((i * 61) % (STAGE.height - WATER_Y - 30));
    const x = (i * 197 + world.clock * (10 + (i % 5) * 4)) % (STAGE.width + 90) - 45;
    const len = 22 + (i % 4) * 14;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 3, x + len, y);
    ctx.stroke();
  }

  // Reeds at the right bank.
  ctx.strokeStyle = pal.pine;
  ctx.lineWidth = 3;
  for (let i = 0; i < 16; i += 1) {
    const x = 1196 + i * 6 + ((i * 29) % 7);
    const h = 52 + ((i * 43) % 44);
    const sway = Math.sin(world.clock * 1.6 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 26);
    ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y + 26 - h * 0.6, x + sway, WATER_Y + 26 - h);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = '#5a4230';
      ctx.fillRect(x + sway - 2.5, WATER_Y + 20 - h, 5, 15);
    }
  }
}

function drawDock(ctx, world, pal) {
  // Posts going into the water.
  ctx.fillStyle = '#4a3423';
  for (const x of [36, 128, 222]) {
    ctx.fillRect(x, DOCK.deckY - 4, 13, 96);
    ctx.fillStyle = 'rgba(255,220,180,0.16)';
    ctx.fillRect(x, WATER_Y + 8, 13, 42);
    ctx.fillStyle = '#4a3423';
  }
  // Deck planks with warm rim light.
  for (let i = 0; i < 7; i += 1) {
    const x = i * 40 - 6;
    ctx.fillStyle = i % 2 ? '#7a5636' : '#86603c';
    ctx.fillRect(x, DOCK.deckY - 12, 38, 13);
    ctx.fillStyle = 'rgba(255,205,150,0.35)';
    ctx.fillRect(x, DOCK.deckY - 12, 38, 2.5);
  }
  ctx.fillStyle = '#5d4028';
  ctx.fillRect(0, DOCK.deckY + 1, DOCK.endX, 7);
  // A lantern on a post at the dock's end — it matters more as dusk falls.
  const lx = 258;
  ctx.fillStyle = '#4a3423';
  ctx.fillRect(lx - 3, DOCK.deckY - 74, 6, 74);
  const glow = 0.35 + world.dayTime * 0.65;
  const halo = ctx.createRadialGradient(lx, DOCK.deckY - 84, 4, lx, DOCK.deckY - 84, 86);
  halo.addColorStop(0, `rgba(255,196,96,${0.5 * glow})`);
  halo.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(lx - 90, DOCK.deckY - 174, 180, 180);
  ctx.fillStyle = '#2e2a33';
  ctx.fillRect(lx - 9, DOCK.deckY - 98, 18, 24);
  ctx.fillStyle = mixColor('#ffe2a8', '#ffb84d', world.dayTime);
  ctx.fillRect(lx - 6, DOCK.deckY - 95, 12, 18);
  // Tackle box and bait tin by the angler's feet.
  ctx.fillStyle = '#9c4a38';
  ctx.fillRect(96, DOCK.deckY - 30, 46, 18);
  ctx.fillStyle = '#7c382a';
  ctx.fillRect(96, DOCK.deckY - 34, 46, 6);
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath();
  ctx.ellipse(160, DOCK.deckY - 14, 13, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  void pal;
}

/**
 * The angler, rod and line. `bend` (0..1) curls the rod under load;
 * `lineTo` is where the line ends (bobber or hooked fish), or null.
 */
export function drawAngler(ctx, world, bend, lineTo) {
  const { x, feetY } = ANGLER;
  const bob = Math.sin(world.clock * 1.7) * 1.6;
  const hipY = feetY - 52 + bob;
  const shoulderY = feetY - 96 + bob;

  // Reflection smudge under the dock.
  ctx.fillStyle = 'rgba(30,24,48,0.3)';
  ctx.beginPath();
  ctx.ellipse(x + 14, WATER_Y + 66, 56, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs in waders, one foot forward.
  ctx.strokeStyle = '#33404f';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, hipY);
  ctx.lineTo(x - 12, feetY - 4);
  ctx.moveTo(x, hipY);
  ctx.lineTo(x + 22, feetY - 16);
  ctx.lineTo(x + 26, feetY - 3);
  ctx.stroke();
  // Boots.
  ctx.fillStyle = '#22262e';
  ctx.fillRect(x - 22, feetY - 8, 24, 8);
  ctx.fillRect(x + 18, feetY - 8, 26, 8);

  // Coat torso, leaning into the cast a little as bend grows.
  const lean = bend * 10;
  ctx.strokeStyle = '#b3543e';
  ctx.lineWidth = 21;
  ctx.beginPath();
  ctx.moveTo(x, hipY + 6);
  ctx.lineTo(x + 4 + lean, shoulderY);
  ctx.stroke();
  // Scarf.
  ctx.strokeStyle = '#e8b64c';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x + 2 + lean, shoulderY + 6);
  ctx.quadraticCurveTo(x - 16, shoulderY + 14 + Math.sin(world.clock * 3) * 3, x - 26, shoulderY + 26);
  ctx.stroke();

  // Head with a wide-brim hat.
  const headX = x + 7 + lean;
  const headY = shoulderY - 17;
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(headX, headY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6e5636';
  ctx.beginPath();
  ctx.ellipse(headX, headY - 8, 23, 6, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(headX - 12, headY - 24, 24, 15);
  ctx.fillStyle = '#8a3b2e';
  ctx.fillRect(headX - 12, headY - 13, 24, 5);

  // Arms reaching to the rod grip.
  const gripX = x + 34 + lean;
  const gripY = shoulderY + 26;
  ctx.strokeStyle = '#a34a36';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(x + 4 + lean, shoulderY + 8);
  ctx.quadraticCurveTo(x + 26 + lean, shoulderY + 30, gripX, gripY);
  ctx.moveTo(x + 4 + lean, shoulderY + 10);
  ctx.quadraticCurveTo(x + 18 + lean, shoulderY + 38, gripX - 12, gripY + 12);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(gripX, gripY, 6, 0, Math.PI * 2);
  ctx.fill();

  // The rod: a quadratic curve from grip to tip, curling with bend.
  const tipX = ROD_TIP.x + bend * 18;
  const tipY = ROD_TIP.y + bend * 36;
  const ctrlX = (gripX + tipX) / 2 + 16;
  const ctrlY = (gripY + tipY) / 2 - 34 + bend * 44;
  ctx.strokeStyle = '#3d2c1e';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 16);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,170,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 14);
  ctx.quadraticCurveTo(ctrlX, ctrlY - 2, tipX, tipY - 1);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath();
  ctx.arc(gripX - 4, gripY + 12, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7d838d';
  ctx.beginPath();
  ctx.arc(gripX - 4, gripY + 12, 3.4, 0, Math.PI * 2);
  ctx.fill();

  // The line, sagging when slack and bar-taut under tension.
  if (lineTo) {
    const sag = (1 - bend) * Math.min(90, Math.abs(lineTo.x - tipX) * 0.16);
    ctx.strokeStyle = 'rgba(255,250,235,0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo((tipX + lineTo.x) / 2, Math.max(tipY, lineTo.y) + sag, lineTo.x, lineTo.y);
    ctx.stroke();
  }
  return { tipX, tipY };
}

/** Everything behind the action: sky, shore, water, dock. */
export function drawScene(ctx, world) {
  const pal = palette(world.dayTime);
  drawSky(ctx, world, pal);
  drawShore(ctx, world, pal);
  drawWater(ctx, world, pal);
  drawDock(ctx, world, pal);
}
