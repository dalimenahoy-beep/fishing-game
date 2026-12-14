// The screenshot scenes behind ?shot=cover|play|catch|title. Each one puts
// the real world into a genuine moment of play — a surging legendary on the
// line, a bite about to be struck, a catch card over the day log — then the
// normal renderer paints it. Seeded, so the same URL always frames the same.

import { WATER_Y } from './config.js';
import { SPECIES } from './species.js';
import { PHASE, startGame } from './world.js';

function speciesById(id) {
  return SPECIES.find((fish) => fish.id === id);
}

function stockCreel(world) {
  const picks = [
    ['perch', 0.9, 38], ['bluegill', 1.2, 64], ['trout', 1.8, 92],
    ['pike', 3.4, 118], ['koi', 2.4, 132],
  ];
  world.creel = picks.map(([id, weight, paid]) => ({
    species: speciesById(id), weight, paid, perfect: false, comboMult: 1,
  }));
  world.earnedToday = picks.reduce((sum, [, , paid]) => sum + paid, 0);
  world.coins = 486;
  world.bait = 9;
  world.combo = 5;
}

/** Stage `world` for the named screenshot. Returns true if a shot was staged. */
export function stageShot(name, world) {
  if (!['cover', 'play', 'catch', 'title'].includes(name)) return false;
  startGame(world);
  world.clock = 42; // a settled moment for clouds, waves and wobbles
  world.events.length = 0;
  world.message = null;

  if (name === 'title') {
    world.phase = PHASE.TITLE;
    world.dayTime = 0.42;
    return true;
  }

  stockCreel(world);
  world.day = 3;
  world.quota = 547;

  if (name === 'cover') {
    // Mid-fight with the Gilded King, leaping, tension in the gold.
    world.dayTime = 0.58;
    world.phase = PHASE.FIGHT;
    world.reelHeld = true;
    world.hooked = {
      species: speciesById('king'), weight: 9.6, x: 812, depth: 0.5,
      distance: 0.62, tension: 68, surge: 0.8, surgeIn: 2.4, slack: 0,
      perfect: true, leap: 0.52, dir: 1, wobble: 2.1,
    };
    world.bobber = null; // the line runs straight to the fish
    world.message = { text: 'The Gilded King!', until: world.clock + 99 };
  } else if (name === 'play') {
    // The bobber plunges, a Copper Trout on it, strike cue flashing.
    world.dayTime = 0.3;
    world.phase = PHASE.BITE;
    world.biteTimer = 0.8;
    world.bobber = { x: 760, y: WATER_Y + 3, landed: true };
    world.visitor = {
      species: speciesById('trout'), state: 'bite', x: 742, depth: 0.42,
      timer: 0, nibblesLeft: 0, dir: 1, size: 1.1, wobble: 1.4,
    };
    world.ripples.push(
      { x: 760, y: WATER_Y + 4, r: 34, alpha: 0.7, grow: 40 },
      { x: 760, y: WATER_Y + 4, r: 16, alpha: 0.85, grow: 40 },
    );
  } else if (name === 'catch') {
    // A Paper Koi just landed; card up, creel and quota behind it.
    world.dayTime = 0.74;
    world.phase = PHASE.CAUGHT;
    world.lastCatch = {
      species: speciesById('koi'), weight: 2.85, paid: 612,
      perfect: true, comboMult: 1.5,
    };
  }
  return true;
}
