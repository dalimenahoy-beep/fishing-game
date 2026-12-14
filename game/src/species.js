// The lake's fish: ten original species across five rarity tiers. Each entry
// carries everything the game needs — how deep it swims, how hard it fights,
// what a kilo of it sells for, and the colours its portrait is painted with.

export const SPECIES = [
  {
    id: 'minnow', name: 'Dusk Minnow', rarity: 0, weight: [0.08, 0.4], coinsPerKg: 18,
    strength: 0.35, depth: [0.08, 0.3], length: 54,
    body: '#9fb6bd', belly: '#e8f0ee', fin: '#7d979e', pattern: 'plain',
    note: 'Small, silver, and always hungry.',
  },
  {
    id: 'perch', name: 'Ember Perch', rarity: 0, weight: [0.3, 1.1], coinsPerKg: 22,
    strength: 0.5, depth: [0.15, 0.45], length: 78,
    body: '#d98a4b', belly: '#f6ddba', fin: '#b96a32', pattern: 'stripes',
    note: 'Wears the sunset on its flanks.',
  },
  {
    id: 'bluegill', name: 'Lantern Bluegill', rarity: 1, weight: [0.4, 1.4], coinsPerKg: 30,
    strength: 0.6, depth: [0.2, 0.5], length: 84,
    body: '#4d7fa8', belly: '#f2c14e', fin: '#38607f', pattern: 'spot',
    note: 'Its belly glows like a dock lantern.',
  },
  {
    id: 'trout', name: 'Copper Trout', rarity: 1, weight: [0.6, 2.2], coinsPerKg: 34,
    strength: 0.8, depth: [0.3, 0.6], length: 104,
    body: '#b06a3b', belly: '#f3e2c7', fin: '#8a4f28', pattern: 'speckle',
    note: 'Fights well above its weight.',
  },
  {
    id: 'pike', name: 'Reed Pike', rarity: 2, weight: [1.2, 4.5], coinsPerKg: 42,
    strength: 1.1, depth: [0.35, 0.7], length: 142,
    body: '#5d7d4a', belly: '#dde3c2', fin: '#435c34', pattern: 'mottle',
    note: 'All teeth and bad temper.',
  },
  {
    id: 'catfish', name: 'Mudwhisker', rarity: 2, weight: [1.8, 6.5], coinsPerKg: 38,
    strength: 1.25, depth: [0.65, 0.95], length: 138,
    body: '#5a5f6e', belly: '#c9ccd4', fin: '#424652', pattern: 'whiskers',
    note: 'Sleeps in the deep mud all day.',
  },
  {
    id: 'koi', name: 'Paper Koi', rarity: 3, weight: [1.0, 3.6], coinsPerKg: 64,
    strength: 1.0, depth: [0.25, 0.55], length: 118,
    body: '#f4ead8', belly: '#fffaf0', fin: '#e2703a', pattern: 'patches',
    note: 'Too pretty for the frying pan. Sells anyway.',
  },
  {
    id: 'sturgeon', name: 'Granite Sturgeon', rarity: 3, weight: [4, 11], coinsPerKg: 60,
    strength: 1.6, depth: [0.7, 1], length: 172,
    body: '#6e7683', belly: '#d8dce2', fin: '#525a66', pattern: 'plates',
    note: 'Older than the dock. Nearly as heavy.',
  },
  {
    id: 'eel', name: 'Violet Eel', rarity: 4, weight: [0.8, 2.8], coinsPerKg: 120,
    strength: 1.45, depth: [0.55, 0.9], length: 156,
    body: '#6d4a9e', belly: '#c9a8e8', fin: '#4e3375', pattern: 'glow',
    note: 'It hums, very faintly, in B flat.',
  },
  {
    id: 'king', name: 'The Gilded King', rarity: 4, weight: [6, 14], coinsPerKg: 160,
    strength: 2.0, depth: [0.45, 0.8], length: 196,
    body: '#e8a91c', belly: '#ffe9a8', fin: '#b97e0e', pattern: 'crown',
    note: 'One per lake. The lake knows it too.',
  },
];

/**
 * Pick a species for a cast that landed `reach` of the way out (0..1) with a
 * lure of `lureLevel`. Farther water and a better lure shift the odds toward
 * the deep, rare end of the table.
 */
export function rollSpecies(random, reach, lureLevel) {
  const luck = reach * 0.55 + lureLevel * 0.12;
  const weights = SPECIES.map((fish) => {
    const base = [34, 28, 14, 11, 5.5, 4.5, 2.2, 1.4, 0.5, 0.22][SPECIES.indexOf(fish)];
    return base * Math.pow(1 + luck, fish.rarity * 0.9);
  });
  let total = weights.reduce((sum, w) => sum + w, 0);
  let roll = random.next() * total;
  for (let i = 0; i < SPECIES.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

/** A caught fish's weight: most are middling, a few are monsters. */
export function rollWeight(random, species) {
  const [lo, hi] = species.weight;
  const skew = Math.pow(random.next(), 1.6); // lean toward the small end
  return lo + (hi - lo) * (1 - skew) * 0.92 + (hi - lo) * 0.04;
}

/** What the fishmonger pays, before any combo multiplier. */
export function fishValue(species, weightKg) {
  return Math.max(4, Math.round(weightKg * species.coinsPerKg));
}
