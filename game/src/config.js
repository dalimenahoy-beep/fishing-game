// Golden Hour Angler — shared layout, timing and tuning constants.
// The whole game is drawn on a fixed 1280x720 logical stage and scaled to fit
// the window, so every coordinate below is in stage pixels.

export const STAGE = { width: 1280, height: 720 };
export const WATER_Y = 438; // the waterline; everything below it is lake
export const DOCK = { x: 0, deckY: 452, endX: 268 }; // wooden dock on the left
export const ANGLER = { x: 196, feetY: 452 }; // where the angler stands
export const ROD_TIP = { x: 252, y: 330 }; // rod tip at rest, before bend

// A cast lands between CAST.minX (a short lob off the dock) and CAST.maxX
// (a full-power throw); a better rod stretches maxX.
export const CAST = { minX: 400, maxX: 1040, rodBonusX: 55, flightTime: 0.85 };

// One fishing day: the sun crosses the sky and sets over DAY_SECONDS.
export const DAY_SECONDS = 170;
export const FIRST_QUOTA = 320; // coins to earn on day 1
export const QUOTA_GROWTH = 1.8; // each following day asks this much more

// The hook window after a real bite, in seconds. Rarer fish bite faster.
export const BITE_WINDOW = { base: 1.05, rareShrink: 0.45, perfect: 0.28 };

// Reel-fight tuning. Tension runs 0..100; at 100 the line snaps.
export const FIGHT = {
  reelSpeed: 0.16, // fish distance closed per second while reeling
  tensionRise: 26, // tension gained per second reeling a calm fish
  surgeTension: 62, // extra tension per second reeling through a surge
  tensionDecay: 34, // tension shed per second with the reel released
  driftBack: 0.022, // distance the fish regains per second while you rest
  slackLimit: 4.5, // seconds at near-zero tension before the hook shakes free
};

// Shop prices, indexed by the level you are buying (level 1 is the first buy).
export const SHOP = {
  rod: { name: 'Longer Rod', prices: [180, 450, 950], blurb: 'Cast farther, where the big ones lurk' },
  line: { name: 'Braided Line', prices: [150, 400, 850], blurb: 'Tension rises slower, sheds faster' },
  lure: { name: 'Golden Lure', prices: [220, 550, 1200], blurb: 'Rarer fish bite, and bite sooner' },
  bait: { name: 'Bait ×10', prices: [30, 30, 30], blurb: 'Ten fresh baits for the tin' },
};

export const START = { coins: 40, bait: 12 };

// Rarity tiers, dullest to brightest. Colour is used for cards, stars and log.
export const RARITY = [
  { name: 'Common', color: '#b8c4cc', stars: 1 },
  { name: 'Uncommon', color: '#7fd08a', stars: 2 },
  { name: 'Rare', color: '#5db9e8', stars: 3 },
  { name: 'Epic', color: '#c792ea', stars: 4 },
  { name: 'Legendary', color: '#ffd257', stars: 5 },
];
