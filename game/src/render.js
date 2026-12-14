// Drawing everything that is not the lake itself: the fish in the water, the
// bobber and line, the HUD, and every panel — title, catch card, shop, the
// day log and game over. Reads world state; never changes it.

import { CAST, RARITY, SHOP, STAGE, WATER_Y } from './config.js';
import { drawFish } from './fish-art.js';
import { drawAngler, drawScene } from './scene.js';
import { PHASE, maxCastX, shadowY } from './world.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function text(ctx, str, x, y, size, color = '#fff7e8', align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(20,16,40,0.55)';
  ctx.fillText(str, x + 2, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.save();
  ctx.fillStyle = `rgba(26,22,48,${alpha})`;
  ctx.strokeStyle = 'rgba(255,205,140,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function coinIcon(ctx, x, y, r = 11) {
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b97e0e';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#8a5f08';
  ctx.font = `bold ${r * 1.15}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('¢', x, y + 1);
}

function drawShadowsAndFish(ctx, world) {
  for (const shadow of world.shadows) {
    const y = shadowY(shadow) + Math.sin(shadow.wobble) * 4;
    drawFish(ctx, { body: '', belly: '', fin: '', pattern: 'plain' },
      shadow.x, y, 74 * shadow.size, shadow.dir, shadow.wobble * 2.2, true);
  }
  const visitor = world.visitor;
  if (visitor) {
    const y = WATER_Y + 30 + visitor.depth * (STAGE.height - WATER_Y - 90)
      + Math.sin(visitor.wobble) * 3;
    const near = world.phase === PHASE.BITE || visitor.state === 'nibble';
    drawFish(ctx, visitor.species, visitor.x, y,
      visitor.species.length * 0.92, visitor.dir, visitor.wobble * 2.6, !near);
  }
  const hooked = world.hooked;
  if (hooked) {
    const leapY = hooked.leap > 0 ? Math.sin(hooked.leap * Math.PI) * 92 : 0;
    const y = WATER_Y + 34 + hooked.depth * 120 - leapY + Math.sin(hooked.wobble) * 4;
    const dir = hooked.surge > 0 ? 1 : -1;
    ctx.save();
    if (leapY > 4) {
      ctx.translate(hooked.x, y);
      ctx.rotate(dir * -0.5 * Math.cos(hooked.leap * Math.PI));
      ctx.translate(-hooked.x, -y);
    }
    drawFish(ctx, hooked.species, hooked.x, y,
      hooked.species.length * 1.06, dir, hooked.wobble * 3.2, false);
    ctx.restore();
    hooked.renderY = y;
  }
}

function drawBobberAndLine(ctx, world) {
  const bobber = world.bobber;
  let bend = 0;
  let lineTo = null;
  if (world.phase === PHASE.CHARGE) bend = 0.12 + world.power * 0.3;
  if (world.phase === PHASE.FIGHT && world.hooked) {
    bend = 0.25 + (world.hooked.tension / 100) * 0.75;
    lineTo = { x: world.hooked.x, y: (world.hooked.renderY ?? WATER_Y + 40) - 6 };
  } else if (bobber) {
    lineTo = { x: bobber.x, y: bobber.y };
    if (world.phase === PHASE.BITE) bend = 0.45;
    else if (bobber.landed) bend = 0.1;
  }
  drawAngler(ctx, world, bend, lineTo);

  if (!bobber) return;
  const dip = world.phase === PHASE.BITE ? 13
    : world.visitor && world.visitor.state === 'nibble' ? 5 + Math.sin(world.clock * 14) * 3 : 0;
  const bobY = bobber.y + (bobber.landed ? Math.sin(world.clock * 2.4) * 2.4 + dip : 0);
  // Red-and-white bobber.
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.arc(bobber.x, bobY, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d8433a';
  ctx.beginPath();
  ctx.arc(bobber.x, bobY, 9, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(bobber.x - 1.6, bobY - 17, 3.2, 9);
  ctx.fillStyle = '#ffd257';
  ctx.beginPath();
  ctx.arc(bobber.x, bobY - 18, 3.4, 0, Math.PI * 2);
  ctx.fill();

  if (world.phase === PHASE.BITE) {
    const pulse = 1 + Math.sin(world.clock * 16) * 0.14;
    ctx.save();
    ctx.translate(bobber.x, bobY - 58);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffd257';
    ctx.strokeStyle = '#7a4a08';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    text(ctx, '!', 0, 1, 30, '#5a3405', 'center');
    ctx.restore();
    text(ctx, 'STRIKE!', bobber.x, bobY - 96, 24, '#ffd257', 'center');
  }
}

function drawRipplesAndParticles(ctx, world) {
  for (const ripple of world.ripples) {
    ctx.strokeStyle = `rgba(255,240,215,${Math.max(0, ripple.alpha)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, ripple.r, ripple.r * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,246,228,0.9)';
  for (const p of world.particles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawAim(ctx, world) {
  if (world.phase !== PHASE.AIM && world.phase !== PHASE.CHARGE) return;
  const x = world.aimX;
  const pulse = 0.65 + Math.sin(world.clock * 4) * 0.2;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(x, WATER_Y + 8, 30, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, WATER_Y + 8, 15, 4, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Faint dotted arc previewing the cast.
  ctx.save();
  ctx.fillStyle = 'rgba(255,240,210,0.5)';
  const power = world.phase === PHASE.CHARGE ? world.power : 0.45;
  const reach = 0.15 + power * 0.85;
  const targetX = Math.min(maxCastX(world),
    CAST.minX + (maxCastX(world) - CAST.minX) * reach * (x / maxCastX(world)) ** 0.35);
  for (let i = 1; i < 14; i += 1) {
    const t = i / 14;
    const px = 252 + (targetX - 252) * t;
    const py = 330 + (WATER_Y - 330) * t - Math.sin(t * Math.PI) * (130 + power * 130);
    ctx.beginPath();
    ctx.arc(px, py, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (world.phase === PHASE.CHARGE) {
    // Power meter beside the angler.
    const mx = 120;
    const my = 300;
    panel(ctx, mx - 14, my - 16, 40, 168, 0.6);
    const grad = ctx.createLinearGradient(0, my + 140, 0, my);
    grad.addColorStop(0, '#7fd08a');
    grad.addColorStop(0.65, '#ffd257');
    grad.addColorStop(1, '#e86a5e');
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(mx, my, 12, 140);
    ctx.fillStyle = grad;
    const filled = world.power * 140;
    ctx.fillRect(mx, my + 140 - filled, 12, filled);
    text(ctx, 'POWER', mx + 6, my - 30, 13, '#ffe9a8', 'center');
  }
}

function drawHud(ctx, world) {
  // Top-left: coins and bait.
  panel(ctx, 18, 16, 252, 52, 0.62);
  coinIcon(ctx, 46, 42, 13);
  text(ctx, `${world.coins}`, 68, 42, 26, '#ffd98f');
  text(ctx, `Bait ${world.bait}`, 158, 42, 20, world.bait <= 2 ? '#ff9d8a' : '#cfe8d8');
  if (world.combo >= 2) {
    text(ctx, `Combo ×${(1 + Math.min(10, world.combo) * 0.1).toFixed(1)}`, 34, 92, 19, '#ffd257');
  }
  // Top-centre: day, quota progress and the sinking-sun clock.
  panel(ctx, 440, 16, 400, 52, 0.62);
  text(ctx, `Day ${world.day}`, 466, 42, 24, '#fff7e8');
  const quotaFrac = Math.min(1, world.earnedToday / world.quota);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(556, 32, 196, 20, 10);
  ctx.fill();
  ctx.fillStyle = quotaFrac >= 1 ? '#7fd08a' : '#f2c14e';
  if (quotaFrac > 0) {
    ctx.beginPath();
    ctx.roundRect(556, 32, Math.max(20, 196 * quotaFrac), 20, 10);
    ctx.fill();
  }
  text(ctx, `${world.earnedToday} / ${world.quota}`, 654, 43, 17, '#2a2140', 'center');
  // Sun clock: a little arc the sun slides along.
  const sx = 786 + world.dayTime * 40;
  const sy = 50 - Math.sin((1 - world.dayTime) * Math.PI * 0.5) * 22;
  ctx.strokeStyle = 'rgba(255,220,170,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(806, 52, 24, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd98f';
  ctx.beginPath();
  ctx.arc(sx, sy, 6, 0, Math.PI * 2);
  ctx.fill();
  // Top-right: creel count and controls hint.
  panel(ctx, 1010, 16, 252, 52, 0.62);
  text(ctx, `Creel ${world.creel.length} fish`, 1032, 42, 20, '#cfe8d8');
  text(ctx, 'B shop · P pause · M mute', 1250, 92, 15, 'rgba(255,247,232,0.75)', 'right', 'normal');
}

function drawFightHud(ctx, world) {
  if (world.phase !== PHASE.FIGHT || !world.hooked) return;
  const hooked = world.hooked;
  const w = 520;
  const x = (STAGE.width - w) / 2;
  const y = STAGE.height - 74;
  panel(ctx, x - 18, y - 34, w + 36, 92, 0.72);
  text(ctx, `${hooked.species.name} — ${hooked.weight.toFixed(1)} kg`, STAGE.width / 2, y - 14, 21,
    RARITY[hooked.species.rarity].color, 'center');
  // Tension bar: green through gold to the snap zone.
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd08a');
  grad.addColorStop(0.6, '#ffd257');
  grad.addColorStop(0.85, '#e8863a');
  grad.addColorStop(1, '#e8433a');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y + 2, w, 20, 10);
  ctx.fill();
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y + 2, Math.max(20, (w * hooked.tension) / 100), 20, 10);
  ctx.fill();
  text(ctx, 'TENSION', x, y + 38, 14, '#ffe9a8');
  const hint = hooked.surge > 0 ? 'IT SURGES — LET GO!' : world.reelHeld ? 'Reeling…' : 'HOLD to reel';
  text(ctx, hint, x + w, y + 38, 16, hooked.surge > 0 ? '#ff9d8a' : '#cfe8d8', 'right');
  if (hooked.tension > 82) {
    text(ctx, 'LINE ABOUT TO SNAP!', STAGE.width / 2, y - 52, 22, '#ff8a7a', 'center');
  }
}

function drawHint(ctx, world) {
  const hints = {
    [PHASE.AIM]: 'Move mouse to aim · HOLD click / SPACE to charge your cast',
    [PHASE.CHARGE]: 'Release to cast — farther water, rarer fish',
    [PHASE.WAITING]: 'Watch the bobber… strike only when it plunges!',
    [PHASE.CAUGHT]: 'Click / SPACE to cast again',
  };
  const hint = hints[world.phase];
  if (hint) text(ctx, hint, STAGE.width / 2, STAGE.height - 26, 19, 'rgba(255,247,232,0.92)', 'center', 'normal');
  if (world.message && world.clock < world.message.until) {
    text(ctx, world.message.text, STAGE.width / 2, 118, 27, '#ffe9a8', 'center');
  }
}

function stars(ctx, count, x, y, size, color) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    const cx = x + i * (size * 2.3);
    ctx.beginPath();
    for (let p = 0; p < 10; p += 1) {
      const r = p % 2 ? size * 0.45 : size;
      const a = (p / 10) * Math.PI * 2 - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
}

function drawCatchCard(ctx, world) {
  if (world.phase !== PHASE.CAUGHT || !world.lastCatch) return;
  const caught = world.lastCatch;
  const rarity = RARITY[caught.species.rarity];
  const w = 460;
  const h = 330;
  const x = (STAGE.width - w) / 2;
  const y = 118;
  panel(ctx, x, y, w, h, 0.92);
  text(ctx, caught.perfect ? 'PERFECT CATCH!' : 'You caught…', STAGE.width / 2, y + 36, 22, '#ffe9a8', 'center');
  // Portrait in a little pond oval.
  ctx.save();
  ctx.fillStyle = 'rgba(70,130,160,0.35)';
  ctx.beginPath();
  ctx.ellipse(STAGE.width / 2, y + 122, 168, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawFish(ctx, caught.species, STAGE.width / 2, y + 122,
    Math.min(280, caught.species.length * 1.5), 1, world.clock * 5, false);
  text(ctx, caught.species.name, STAGE.width / 2, y + 206, 32, rarity.color, 'center');
  stars(ctx, rarity.stars, STAGE.width / 2 - (rarity.stars - 1) * 13, y + 234, 10, rarity.color);
  text(ctx, `${rarity.name} · ${caught.weight.toFixed(2)} kg`, STAGE.width / 2, y + 260, 19, '#cfe8d8', 'center', 'normal');
  text(ctx, `“${caught.species.note}”`, STAGE.width / 2, y + 286, 16, 'rgba(255,247,232,0.8)', 'center', 'normal');
  coinIcon(ctx, STAGE.width / 2 - 52, y + h - 4, 13);
  text(ctx, `+${caught.paid}`, STAGE.width / 2 - 30, y + h - 4, 28, '#ffd98f');
  if (caught.comboMult > 1) {
    text(ctx, `(combo ×${caught.comboMult.toFixed(1)})`, STAGE.width / 2 + 62, y + h - 4, 16, '#ffd257');
  }
}

function drawShop(ctx, world) {
  if (world.phase !== PHASE.SHOP) return;
  const w = 620;
  const h = 430;
  const x = (STAGE.width - w) / 2;
  const y = 96;
  panel(ctx, x, y, w, h, 0.94);
  text(ctx, 'Tackle Shop', STAGE.width / 2, y + 40, 34, '#ffe9a8', 'center');
  coinIcon(ctx, STAGE.width / 2 - 70, y + 78, 12);
  text(ctx, `${world.coins} coins · ${world.bait} bait`, STAGE.width / 2 - 48, y + 78, 20, '#ffd98f');
  const keys = ['rod', 'line', 'lure', 'bait'];
  keys.forEach((key, i) => {
    const item = SHOP[key];
    const rowY = y + 128 + i * 66;
    const level = key === 'bait' ? 0 : world.levels[key];
    const maxed = key !== 'bait' && level >= item.prices.length;
    const price = maxed ? null : item.prices[level];
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.beginPath();
    ctx.roundRect(x + 28, rowY - 27, w - 56, 56, 12);
    ctx.fill();
    text(ctx, `${i + 1}`, x + 52, rowY, 22, '#ffd257', 'center');
    text(ctx, item.name, x + 84, rowY - 11, 21, '#fff7e8');
    text(ctx, item.blurb, x + 84, rowY + 14, 15, 'rgba(255,247,232,0.72)', 'left', 'normal');
    if (key !== 'bait') {
      for (let pip = 0; pip < item.prices.length; pip += 1) {
        ctx.fillStyle = pip < level ? '#ffd257' : 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.arc(x + 330 + pip * 22, rowY - 11, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (maxed) {
      text(ctx, 'MAX', x + w - 52, rowY, 20, '#7fd08a', 'right');
    } else {
      coinIcon(ctx, x + w - 118, rowY, 11);
      text(ctx, `${price}`, x + w - 98, rowY, 22, world.coins >= price ? '#ffd98f' : '#ff9d8a');
    }
  });
  text(ctx, 'Press 1–4 to buy · B or ESC to close', STAGE.width / 2, y + h - 26, 17, '#cfe8d8', 'center', 'normal');
}

function drawDayLog(ctx, world) {
  if (world.phase !== PHASE.DAY_END) return;
  const met = world.earnedToday >= world.quota;
  const w = 560;
  const rows = Math.min(world.creel.length, 7);
  const h = 300 + rows * 34;
  const x = (STAGE.width - w) / 2;
  const y = Math.max(60, (STAGE.height - h) / 2 - 30);
  panel(ctx, x, y, w, h, 0.94);
  text(ctx, `Day ${world.day} — the log`, STAGE.width / 2, y + 40, 32, '#ffe9a8', 'center');
  if (world.creel.length === 0) {
    text(ctx, 'Not a single fish. The lake kept its secrets.', STAGE.width / 2, y + 96, 19, '#cfe8d8', 'center', 'normal');
  }
  world.creel.slice(0, 7).forEach((caught, i) => {
    const rowY = y + 92 + i * 34;
    const rarity = RARITY[caught.species.rarity];
    drawFish(ctx, caught.species, x + 66, rowY, 62, 1, i * 1.7, false);
    text(ctx, caught.species.name, x + 116, rowY, 19, rarity.color);
    text(ctx, `${caught.weight.toFixed(1)} kg`, x + w - 150, rowY, 18, '#cfe8d8', 'right', 'normal');
    coinIcon(ctx, x + w - 118, rowY, 10);
    text(ctx, `${caught.paid}`, x + w - 96, rowY, 19, '#ffd98f');
  });
  if (world.creel.length > 7) {
    text(ctx, `…and ${world.creel.length - 7} more in the creel`, STAGE.width / 2, y + 92 + 7 * 34, 16, 'rgba(255,247,232,0.75)', 'center', 'normal');
  }
  const footY = y + h - 92;
  text(ctx, `Earned ${world.earnedToday} of ${world.quota} coins`, STAGE.width / 2, footY, 24,
    met ? '#7fd08a' : '#ff9d8a', 'center');
  text(ctx, met ? 'Quota met — the lake provides. Tomorrow asks more.'
    : 'Quota missed. The dock rent comes due…', STAGE.width / 2, footY + 34, 17, '#cfe8d8', 'center', 'normal');
  text(ctx, met ? 'Click / SPACE for the next day' : 'Click / SPACE to face the music',
    STAGE.width / 2, footY + 66, 17, '#ffe9a8', 'center', 'normal');
}

function drawTitle(ctx, world) {
  if (world.phase !== PHASE.TITLE) return;
  ctx.save();
  ctx.fillStyle = 'rgba(24,18,48,0.34)';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  ctx.restore();
  text(ctx, 'GOLDEN HOUR', STAGE.width / 2, 150, 76, '#ffd98f', 'center');
  text(ctx, 'A N G L E R', STAGE.width / 2, 222, 54, '#fff7e8', 'center');
  text(ctx, 'One lake, one sunset, one quota to meet before dark.', STAGE.width / 2, 278, 21, '#ffe9d0', 'center', 'normal');
  const lines = [
    'Aim with the mouse — HOLD to charge, RELEASE to cast',
    'Strike when the bobber plunges and the ! flashes',
    'HOLD to reel, but LET GO when the fish surges',
    'Sell your catch, upgrade your tackle, beat the quota',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, STAGE.width / 2, 340 + i * 34, 20, 'rgba(255,247,232,0.94)', 'center', 'normal');
  });
  const pulse = 0.75 + Math.sin(world.clock * 3.4) * 0.25;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'Click or press SPACE to start fishing', STAGE.width / 2, 530, 26, '#ffd257', 'center');
  ctx.restore();
}

function drawGameOver(ctx, world) {
  if (world.phase !== PHASE.OVER) return;
  ctx.save();
  ctx.fillStyle = 'rgba(16,12,36,0.55)';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  ctx.restore();
  const w = 560;
  const h = 380;
  const x = (STAGE.width - w) / 2;
  const y = 150;
  panel(ctx, x, y, w, h, 0.94);
  text(ctx, 'The season ends', STAGE.width / 2, y + 48, 38, '#ffe9a8', 'center');
  text(ctx, `You fished ${world.day} day${world.day === 1 ? '' : 's'} on the lake.`, STAGE.width / 2, y + 96, 20, '#cfe8d8', 'center', 'normal');
  const stats = [
    ['Fish caught', `${world.totalCatches}`],
    ['Coins earned', `${world.totalEarned}`],
    ['Best catch', world.bestCatch ? `${world.bestCatch.species.name} (${world.bestCatch.paid}¢)` : '—'],
  ];
  stats.forEach(([label, value], i) => {
    text(ctx, label, x + 90, y + 152 + i * 44, 21, 'rgba(255,247,232,0.85)');
    text(ctx, value, x + w - 90, y + 152 + i * 44, 21, '#ffd98f', 'right');
  });
  const pulse = 0.75 + Math.sin(world.clock * 3.4) * 0.25;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'Click or press SPACE to fish again', STAGE.width / 2, y + h - 44, 23, '#ffd257', 'center');
  ctx.restore();
}

/** Paint one frame of the whole game. */
export function drawGame(ctx, world) {
  drawScene(ctx, world);
  drawShadowsAndFish(ctx, world);
  drawRipplesAndParticles(ctx, world);
  drawAim(ctx, world);
  drawBobberAndLine(ctx, world);
  if (world.phase !== PHASE.TITLE) drawHud(ctx, world);
  drawFightHud(ctx, world);
  drawCatchCard(ctx, world);
  drawShop(ctx, world);
  drawDayLog(ctx, world);
  drawTitle(ctx, world);
  drawGameOver(ctx, world);
  drawHint(ctx, world);
  if (world.paused) {
    ctx.fillStyle = 'rgba(16,12,36,0.5)';
    ctx.fillRect(0, 0, STAGE.width, STAGE.height);
    text(ctx, 'Paused — press P to resume', STAGE.width / 2, STAGE.height / 2, 34, '#ffe9a8', 'center');
  }
}
