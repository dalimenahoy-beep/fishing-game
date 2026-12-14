// Golden Hour Angler's rules and state — no drawing here. The world advances
// in fixed steps from main.js; render.js reads this state and paints it.
// Sound is requested by pushing names onto `events`, which main.js drains.

import {
  BITE_WINDOW, CAST, DAY_SECONDS, FIGHT, FIRST_QUOTA, QUOTA_GROWTH,
  SHOP, START, STAGE, WATER_Y,
} from './config.js';
import { fishValue, rollSpecies, rollWeight } from './species.js';

export const PHASE = {
  TITLE: 'title', AIM: 'aim', CHARGE: 'charge', CASTING: 'casting',
  WAITING: 'waiting', BITE: 'bite', FIGHT: 'fight', CAUGHT: 'caught',
  SHOP: 'shop', DAY_END: 'dayend', OVER: 'over',
};

const SHADOW_COUNT = 9; // ambient fish cruising the lake

export function createWorld(random) {
  const world = {
    random,
    phase: PHASE.TITLE,
    clock: 0, // seconds since the game booted (drives all animation)
    day: 1,
    dayTime: 0, // 0 at dawn of the session, 1 when the sun sets
    coins: START.coins,
    bait: START.bait,
    levels: { rod: 0, line: 0, lure: 0 },
    quota: FIRST_QUOTA,
    earnedToday: 0,
    creel: [], // today's catches, for the day log
    totalCatches: 0,
    totalEarned: 0,
    bestCatch: null,
    combo: 0, // consecutive catches without a loss
    aimX: 720, // where the cast marker sits
    power: 0, // cast charge 0..1 while holding
    bobber: null, // {x, y, vx, vy, landed}
    visitor: null, // the fish coming for the bobber
    hooked: null, // the fish on the line during a fight
    lastCatch: null, // shown on the catch card
    message: null, // {text, until} transient banner
    shadows: [],
    particles: [],
    ripples: [],
    events: [],
    paused: false,
    shopReturn: PHASE.AIM,
    castReach: 0, // 0..1 how far the current cast went
    waitTimer: 0,
    biteTimer: 0,
    reelHeld: false,
    reelClickTimer: 0,
  };
  seedShadows(world);
  return world;
}

function seedShadows(world) {
  world.shadows = [];
  for (let i = 0; i < SHADOW_COUNT; i += 1) {
    world.shadows.push(newShadow(world, world.random.range(340, STAGE.width - 40)));
  }
}

function newShadow(world, x) {
  const r = world.random;
  const dir = r.chance(0.5) ? 1 : -1;
  return {
    x, dir,
    depth: r.range(0.12, 0.92),
    speed: r.range(14, 42),
    size: r.range(0.55, 1.35),
    wobble: r.range(0, Math.PI * 2),
    species: null, // ambient shadows are anonymous until one takes the bait
  };
}

export function shadowY(shadow) {
  return WATER_Y + 26 + shadow.depth * (STAGE.height - WATER_Y - 70);
}

function say(world, text, seconds = 2.2) {
  world.message = { text, until: world.clock + seconds };
}

function splash(world, x, strength = 1) {
  world.ripples.push({ x, y: WATER_Y + 4, r: 6, alpha: 0.75, grow: 46 * strength });
  const drops = Math.round(10 * strength);
  for (let i = 0; i < drops; i += 1) {
    world.particles.push({
      x: x + world.random.range(-8, 8), y: WATER_Y,
      vx: world.random.range(-46, 46) * strength,
      vy: world.random.range(-190, -70) * strength,
      life: world.random.range(0.35, 0.7), size: world.random.range(1.6, 3.6),
    });
  }
}

/** Farthest cast the current rod allows, in stage pixels. */
export function maxCastX(world) {
  return CAST.maxX + world.levels.rod * CAST.rodBonusX;
}

export function startGame(world) {
  world.day = 1;
  world.coins = START.coins;
  world.bait = START.bait;
  world.levels = { rod: 0, line: 0, lure: 0 };
  world.quota = FIRST_QUOTA;
  world.totalCatches = 0;
  world.totalEarned = 0;
  world.bestCatch = null;
  world.combo = 0;
  beginDay(world);
}

function beginDay(world) {
  world.dayTime = 0;
  world.earnedToday = 0;
  world.creel = [];
  world.bobber = null;
  world.visitor = null;
  world.hooked = null;
  world.phase = PHASE.AIM;
  seedShadows(world);
  say(world, `Day ${world.day} — earn ${world.quota} coins before dark`, 3.2);
}

/** The one context-sensitive press: start, charge, hook, confirm. */
export function pressAction(world) {
  switch (world.phase) {
    case PHASE.TITLE:
    case PHASE.OVER:
      startGame(world);
      break;
    case PHASE.AIM:
      if (world.bait <= 0) {
        say(world, 'Out of bait! Press B for the shop');
        world.events.push('denied');
        break;
      }
      world.phase = PHASE.CHARGE;
      world.power = 0;
      break;
    case PHASE.WAITING:
      // Striking at a nibble usually scares the fish off.
      if (world.visitor && world.visitor.state === 'nibble') {
        scareVisitor(world, 'Too soon! It spooked…');
      } else {
        say(world, 'Wait for the bite…', 1.1);
      }
      break;
    case PHASE.BITE:
      hookFish(world);
      break;
    case PHASE.CAUGHT:
      world.phase = PHASE.AIM;
      world.lastCatch = null;
      break;
    case PHASE.DAY_END:
      if (world.earnedToday >= world.quota) {
        world.day += 1;
        world.quota = Math.round(world.quota * QUOTA_GROWTH);
        beginDay(world);
      } else {
        world.phase = PHASE.OVER;
        world.events.push('gameOver');
      }
      break;
    default:
      break;
  }
}

/** Releasing the press: lets the cast fly if one was charging. */
export function releaseAction(world) {
  if (world.phase !== PHASE.CHARGE) return;
  const reach = 0.15 + world.power * 0.85;
  const targetX = CAST.minX + (maxCastX(world) - CAST.minX) * reach * (world.aimX / maxCastX(world)) ** 0.35;
  const clampedX = Math.min(maxCastX(world), Math.max(CAST.minX, targetX));
  world.castReach = (clampedX - CAST.minX) / (CAST.maxX - CAST.minX);
  world.bait -= 1;
  world.bobber = {
    x: 252, y: 330, landed: false, t: 0,
    fromX: 252, fromY: 330, toX: clampedX,
    arc: 130 + world.power * 130,
  };
  world.phase = PHASE.CASTING;
  world.events.push('cast');
}

function landBobber(world) {
  const bobber = world.bobber;
  bobber.landed = true;
  bobber.y = WATER_Y + 3;
  splash(world, bobber.x, 0.8);
  world.events.push('splash');
  world.phase = PHASE.WAITING;
  // Roll who comes to investigate, and how long the wait will be. A golden
  // lure shortens the wait and sweetens the species roll.
  const species = rollSpecies(world.random, world.castReach, world.levels.lure);
  const lureFactor = 1 - world.levels.lure * 0.16;
  world.visitor = {
    species,
    state: 'approach',
    x: bobber.x + world.random.pick([-1, 1]) * world.random.range(190, 320),
    depth: (species.depth[0] + species.depth[1]) / 2,
    timer: world.random.range(2.4, 5.6) * lureFactor,
    nibblesLeft: world.random.int(0, 2),
    dir: 1,
    size: 0.7 + species.length / 220,
    wobble: world.random.range(0, 6),
  };
  world.visitor.dir = world.visitor.x < bobber.x ? 1 : -1;
}

function scareVisitor(world, text) {
  if (world.visitor) world.visitor.state = 'flee';
  say(world, text, 1.8);
  world.events.push('escape');
  world.combo = 0;
  world.phase = PHASE.AIM;
  world.bobber = null;
}

function hookFish(world) {
  const visitor = world.visitor;
  const perfect = world.biteTimer > biteWindow(world) - 0.28;
  const weight = rollWeight(world.random, visitor.species);
  world.hooked = {
    species: visitor.species,
    weight,
    x: world.bobber.x,
    depth: visitor.depth,
    distance: Math.min(1, Math.max(0.25, (world.bobber.x - 300) / 780)),
    tension: 18,
    surge: 0, // seconds of surge remaining
    surgeIn: world.random.range(1.6, 3.2),
    slack: 0,
    perfect,
    leap: 0, // 0..1 leap animation when it breaks the surface
    dir: world.random.pick([-1, 1]),
    wobble: world.random.range(0, 6),
  };
  world.visitor = null;
  world.phase = PHASE.FIGHT;
  world.events.push(perfect ? 'perfect' : 'hook');
  say(world, perfect ? 'PERFECT HOOK!' : 'Hooked!', 1.4);
  splash(world, world.hooked.x, 1.1);
}

export function biteWindow(world) {
  const rarity = world.visitor ? world.visitor.species.rarity : 0;
  return BITE_WINDOW.base - (rarity / 4) * BITE_WINDOW.rareShrink;
}

function landCatch(world) {
  const hooked = world.hooked;
  const comboMult = 1 + Math.min(10, world.combo) * 0.1;
  const base = fishValue(hooked.species, hooked.weight);
  const perfectBonus = hooked.perfect ? Math.round(base * 0.25) : 0;
  const paid = Math.round(base * comboMult) + perfectBonus;
  const caught = {
    species: hooked.species, weight: hooked.weight, paid,
    perfect: hooked.perfect, comboMult,
  };
  world.coins += paid;
  world.earnedToday += paid;
  world.totalEarned += paid;
  world.totalCatches += 1;
  world.combo += 1;
  world.creel.push(caught);
  if (!world.bestCatch || paid > world.bestCatch.paid) world.bestCatch = caught;
  world.lastCatch = caught;
  world.hooked = null;
  world.bobber = null;
  world.phase = PHASE.CAUGHT;
  world.events.push('catch', hooked.species.rarity);
  splash(world, 330, 1.2);
}

function loseFish(world, how) {
  const name = world.hooked ? world.hooked.species.name : 'It';
  world.hooked = null;
  world.bobber = null;
  world.combo = 0;
  world.phase = PHASE.AIM;
  world.events.push(how === 'snap' ? 'snap' : 'escape');
  say(world, how === 'snap' ? `The line snapped! The ${name} is gone…` : `The ${name} shook the hook…`, 2.4);
}

export function openShop(world) {
  if ([PHASE.AIM, PHASE.TITLE, PHASE.DAY_END].includes(world.phase)) {
    world.shopReturn = world.phase;
    world.phase = PHASE.SHOP;
  }
}

export function closeShop(world) {
  if (world.phase === PHASE.SHOP) world.phase = world.shopReturn;
}

/** Buy one shop item by key ('rod' | 'line' | 'lure' | 'bait'). */
export function buyItem(world, key) {
  const item = SHOP[key];
  if (!item) return false;
  if (key === 'bait') {
    if (world.coins < item.prices[0]) { world.events.push('denied'); return false; }
    world.coins -= item.prices[0];
    world.bait += 10;
    world.events.push('buy');
    return true;
  }
  const level = world.levels[key];
  if (level >= item.prices.length) { world.events.push('denied'); return false; }
  const price = item.prices[level];
  if (world.coins < price) { world.events.push('denied'); return false; }
  world.coins -= price;
  world.levels[key] += 1;
  world.events.push('buy');
  return true;
}

function endDay(world) {
  world.bobber = null;
  world.visitor = null;
  world.hooked = null;
  world.phase = PHASE.DAY_END;
  world.events.push('dayEnd');
}

/** Advance the world by dt seconds. */
export function updateWorld(world, dt) {
  world.clock += dt;
  updateAmbient(world, dt);
  if (world.paused) return;

  const fishing = [PHASE.AIM, PHASE.CHARGE, PHASE.CASTING, PHASE.WAITING, PHASE.BITE, PHASE.FIGHT, PHASE.CAUGHT];
  if (fishing.includes(world.phase)) {
    world.dayTime += dt / DAY_SECONDS;
    if (world.dayTime >= 1) { endDay(world); return; }
  }

  switch (world.phase) {
    case PHASE.CHARGE:
      world.power = Math.min(1, world.power + dt * 0.85);
      break;
    case PHASE.CASTING: {
      const bobber = world.bobber;
      bobber.t += dt / CAST.flightTime;
      const t = Math.min(1, bobber.t);
      bobber.x = bobber.fromX + (bobber.toX - bobber.fromX) * t;
      bobber.y = bobber.fromY + (WATER_Y - bobber.fromY) * t - Math.sin(t * Math.PI) * bobber.arc;
      if (t >= 1) landBobber(world);
      break;
    }
    case PHASE.WAITING:
      updateVisitor(world, dt);
      break;
    case PHASE.BITE:
      world.biteTimer -= dt;
      if (world.biteTimer <= 0) {
        // Missed it — sometimes it takes the bait as a tip.
        if (world.random.chance(0.4) && world.bait > 0) {
          world.bait -= 1;
          scareVisitor(world, 'It stole your bait!');
        } else {
          scareVisitor(world, 'It slipped away…');
        }
      }
      break;
    case PHASE.FIGHT:
      updateFight(world, dt);
      break;
    default:
      break;
  }
}

function updateVisitor(world, dt) {
  const visitor = world.visitor;
  const bobber = world.bobber;
  if (!visitor || !bobber) return;
  visitor.wobble += dt * 3;
  const dx = bobber.x - visitor.x;

  if (visitor.state === 'approach') {
    visitor.timer -= dt;
    const speed = 56;
    if (Math.abs(dx) > 26) {
      visitor.x += Math.sign(dx) * speed * dt;
      visitor.dir = Math.sign(dx);
    } else if (visitor.timer <= 0) {
      if (visitor.nibblesLeft > 0) {
        visitor.state = 'nibble';
        visitor.timer = world.random.range(0.55, 0.95);
        world.events.push('nibble');
        world.ripples.push({ x: bobber.x, y: WATER_Y + 4, r: 4, alpha: 0.6, grow: 30 });
      } else {
        startBite(world);
      }
    }
  } else if (visitor.state === 'nibble') {
    visitor.timer -= dt;
    visitor.x += Math.sin(world.clock * 2.2) * 12 * dt;
    if (visitor.timer <= 0) {
      visitor.nibblesLeft -= 1;
      visitor.state = 'approach';
      visitor.timer = world.random.range(0.7, 1.7);
      visitor.x += world.random.pick([-1, 1]) * 46;
    }
  }
}

function startBite(world) {
  world.phase = PHASE.BITE;
  world.biteTimer = biteWindow(world);
  world.events.push('bite');
  splash(world, world.bobber.x, 0.9);
}

function updateFight(world, dt) {
  const hooked = world.hooked;
  const strength = hooked.species.strength;
  const lineLevel = world.levels.line;

  // Surge cycle: calm, then a telegraphed burst of strength.
  if (hooked.surge > 0) {
    hooked.surge -= dt;
  } else {
    hooked.surgeIn -= dt;
    if (hooked.surgeIn <= 0) {
      hooked.surge = world.random.range(0.7, 1.3);
      hooked.surgeIn = world.random.range(1.7, 3.4) / Math.sqrt(strength);
      world.events.push('surge');
      splash(world, hooked.x, 1.15);
      if (world.random.chance(0.55)) hooked.leap = 1; // it breaks the surface
    }
  }
  if (hooked.leap > 0) hooked.leap = Math.max(0, hooked.leap - dt * 1.5);

  if (world.reelHeld) {
    const surgeLoad = hooked.surge > 0 ? FIGHT.surgeTension * strength : 0;
    const rise = (FIGHT.tensionRise * strength + surgeLoad) * (1 - lineLevel * 0.14);
    hooked.tension += rise * dt;
    const closeRate = FIGHT.reelSpeed * (hooked.surge > 0 ? 0.35 : 1) / Math.sqrt(strength);
    hooked.distance -= closeRate * dt;
    world.reelClickTimer -= dt;
    if (world.reelClickTimer <= 0) {
      world.reelClickTimer = 0.09;
      world.events.push('reelClick');
    }
  } else {
    hooked.tension -= FIGHT.tensionDecay * (1 + lineLevel * 0.22) * dt;
    hooked.distance += FIGHT.driftBack * strength * dt;
  }
  hooked.tension = Math.max(0, hooked.tension);
  hooked.distance = Math.min(1.05, hooked.distance);

  // The fish's stage position follows its distance from the dock.
  hooked.x = 330 + hooked.distance * 760;
  hooked.wobble += dt * (hooked.surge > 0 ? 9 : 4.5);

  if (hooked.tension < 6) {
    hooked.slack += dt;
    if (hooked.slack > FIGHT.slackLimit / Math.sqrt(strength)) {
      loseFish(world, 'escape');
      return;
    }
  } else {
    hooked.slack = 0;
  }

  if (hooked.tension >= 100) { loseFish(world, 'snap'); return; }
  if (hooked.distance <= 0.02) landCatch(world);
}

function updateAmbient(world, dt) {
  for (const shadow of world.shadows) {
    shadow.wobble += dt * 2.4;
    shadow.x += shadow.dir * shadow.speed * dt;
    if (shadow.x > STAGE.width + 70) { shadow.x = -70; shadow.depth = world.random.range(0.12, 0.92); }
    if (shadow.x < -70) { shadow.x = STAGE.width + 70; shadow.depth = world.random.range(0.12, 0.92); }
  }
  if (world.visitor && world.visitor.state === 'flee') {
    world.visitor.x += world.visitor.dir * 260 * dt;
    if (world.visitor.x < -80 || world.visitor.x > STAGE.width + 80) world.visitor = null;
  }
  for (const ripple of world.ripples) {
    ripple.r += ripple.grow * dt;
    ripple.alpha -= dt * 0.55;
  }
  world.ripples = world.ripples.filter((r) => r.alpha > 0);
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 620 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0 && p.y < WATER_Y + 26);
}
