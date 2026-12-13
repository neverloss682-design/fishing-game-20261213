// Reel Dawn — the waters' catalogue: species, spots, tackle and quests.
// Everything the game can catch, buy or aim for is declared here, so the
// fight, the shop and the log all read from one source of truth.

export const RARITY = {
  common:    { label: 'COMMON',    weight: 62, coinMul: 1,   fight: 0.75 },
  rare:      { label: 'RARE',      weight: 26, coinMul: 2.4, fight: 1.0 },
  epic:      { label: 'EPIC',      weight: 9.5, coinMul: 5.5, fight: 1.35 },
  legendary: { label: 'LEGENDARY', weight: 2.5, coinMul: 14,  fight: 1.8 },
};

// shape: body profile used by the fish painter (deep, slim, long, round)
// pattern: stripes | spots | bands | plain | glow
export const SPECIES = [
  { id: 'bluegill', name: 'Bluegill', rarity: 'common', spots: ['pier', 'mangrove'],
    kg: [0.2, 0.9], baseCoins: 9, shape: 'deep', pattern: 'bands',
    colors: ['#3f7f9e', '#b8d98a', '#274b63'], flavor: 'A pier regular. Brave for its size, gone in one bite of bread.' },
  { id: 'perch', name: 'Sun Perch', rarity: 'common', spots: ['pier'],
    kg: [0.3, 1.4], baseCoins: 12, shape: 'deep', pattern: 'stripes',
    colors: ['#d98a2b', '#f6d488', '#8a4d12'], flavor: 'Wears the sunrise all day and argues about it.' },
  { id: 'trout', name: 'Rainbow Trout', rarity: 'common', spots: ['pier', 'deep'],
    kg: [0.5, 2.6], baseCoins: 16, shape: 'slim', pattern: 'spots',
    colors: ['#5d8a7a', '#e8a7b8', '#2f5245'], flavor: 'A ribbon of river colour that leaps just to show off.' },
  { id: 'catfish', name: 'Whisker Catfish', rarity: 'common', spots: ['mangrove', 'deep'],
    kg: [1.2, 6.5], baseCoins: 22, shape: 'round', pattern: 'plain',
    colors: ['#5a5f7a', '#c9c4b4', '#343850'], flavor: 'Tastes the whole lake through its whiskers. Mostly mud.' },
  { id: 'koi', name: 'Ember Koi', rarity: 'rare', spots: ['pier', 'mangrove'],
    kg: [0.8, 3.8], baseCoins: 30, shape: 'slim', pattern: 'spots',
    colors: ['#e8e2d4', '#e4572e', '#b03a1a'], flavor: 'An escaped garden jewel, still expecting to be fed by hand.' },
  { id: 'pike', name: 'Lantern Pike', rarity: 'rare', spots: ['mangrove', 'deep'],
    kg: [1.5, 7.5], baseCoins: 38, shape: 'long', pattern: 'spots',
    colors: ['#2e6e5e', '#d8e6a0', '#173f34'], flavor: 'Hangs in the roots like a lit lantern, then the light bites.' },
  { id: 'bass', name: 'Copper Bass', rarity: 'rare', spots: ['pier', 'mangrove', 'deep'],
    kg: [1.0, 5.2], baseCoins: 34, shape: 'deep', pattern: 'stripes',
    colors: ['#8a5a2b', '#e0b878', '#54340f'], flavor: 'Fights like it owes the lake money.' },
  { id: 'eel', name: 'Moon Eel', rarity: 'rare', spots: ['deep'],
    kg: [0.6, 3.2], baseCoins: 42, shape: 'long', pattern: 'glow',
    colors: ['#3a4a8a', '#b8ccff', '#1d2650'], flavor: 'Only surfaces when the moon does. Nobody knows why. The eel does.' },
  { id: 'sturgeon', name: 'Old Sturgeon', rarity: 'epic', spots: ['deep', 'mangrove'],
    kg: [6, 22], baseCoins: 70, shape: 'long', pattern: 'bands',
    colors: ['#6e7a72', '#d4d8c8', '#3c463e'], flavor: 'Older than the pier, older than the village, unimpressed by both.' },
  { id: 'arowana', name: 'Gilt Arowana', rarity: 'epic', spots: ['mangrove'],
    kg: [2.0, 8.0], baseCoins: 85, shape: 'long', pattern: 'plain',
    colors: ['#c9922e', '#ffe9a3', '#7a5410'], flavor: 'Scales like struck coins. The mangrove keeps its accounts.' },
  { id: 'koi-king', name: 'Koi King', rarity: 'epic', spots: ['pier'],
    kg: [3.0, 11], baseCoins: 95, shape: 'round', pattern: 'spots',
    colors: ['#f2ead8', '#c22e2e', '#7a1414'], flavor: 'Every bluegill on the pier bows. You will understand when it surfaces.' },
  { id: 'leviathan', name: 'Dawn Leviathan', rarity: 'legendary', spots: ['deep'],
    kg: [18, 48], baseCoins: 160, shape: 'deep', pattern: 'glow',
    colors: ['#274b8a', '#ffd97a', '#12294f'], flavor: 'The first fish, if the stories are true. It carries the sunrise on its back.' },
];

export const SPOTS = [
  { id: 'pier', name: 'Dawn Pier', icon: '🌅', unlock: 0,
    blurb: 'Sunrise water, friendly fish, coffee weather.',
    sky: ['#2b4a7a', '#e88a4d', '#ffd97a'], sun: [1010, 205], sunColor: '#ffe9a3',
    hills: '#3d5a6e', water: ['#2e7d9e', '#155e7d', '#0b3d57'], deep: '#07293e',
    pier: '#7a5230', night: 0 },
  { id: 'mangrove', name: 'Mangrove Dusk', icon: '🌿', unlock: 350,
    blurb: 'Root shadows and ambush hunters. Pike country.',
    sky: ['#3a2b5e', '#b8546e', '#f0a868'], sun: [300, 250], sunColor: '#ffb37a',
    hills: '#2c3a3a', water: ['#2e7d6e', '#175e52', '#0b3d38'], deep: '#062925',
    pier: '#5e4630', night: 0.35 },
  { id: 'deep', name: 'Moonlit Deep', icon: '🌙', unlock: 900,
    blurb: 'Black water, silver moon-path, and things with names.',
    sky: ['#060d24', '#14264f', '#2b4a7a'], sun: [1030, 130], sunColor: '#eef3ff',
    hills: '#101c30', water: ['#1d4a7a', '#12355e', '#081f3d'], deep: '#04142a',
    pier: '#4a3a30', night: 1 },
];

// Tackle: three ladders. Each tier names what it changes, so the shop
// reads as a promise the fight then keeps.
export const GEAR = [
  { id: 'rod', icon: '🎣', name: 'Rod', tiers: [
    { name: 'Bamboo Rod', price: 0, cast: 1.0, reel: 1.0, desc: 'Grandad’s bamboo. Casts where it wants, mostly.' },
    { name: 'Glass Rod', price: 120, cast: 1.18, reel: 1.15, desc: 'Longer casts (+18%), steadier reel-in.' },
    { name: 'Carbon Rod', price: 420, cast: 1.38, reel: 1.32, desc: 'Feather-light, casts far (+38%), reels hard.' },
    { name: 'Dawnwood Rod', price: 1100, cast: 1.6, reel: 1.55, desc: 'Carved from pier timber that survived a leviathan.' },
  ] },
  { id: 'line', icon: '🧵', name: 'Line', tiers: [
    { name: 'Cotton Line', price: 0, strength: 1.0, desc: 'Snaps if you bully it. Ease off when it sings.' },
    { name: 'Nylon Line', price: 100, strength: 1.35, desc: '35% more tension before it breaks.' },
    { name: 'Braided Line', price: 380, strength: 1.75, desc: '75% more tension. Surge-proof, almost.' },
    { name: 'Silksteel Line', price: 950, strength: 2.3, desc: 'Holds a legend. The rod complains first.' },
  ] },
  { id: 'bait', icon: '🪱', name: 'Bait', tiers: [
    { name: 'Bread Crust', price: 0, rare: 1.0, bite: 1.0, desc: 'The bluegills approve. Nothing else does.' },
    { name: 'River Worms', price: 90, rare: 1.5, bite: 0.82, desc: 'Faster bites, rarer visitors (+50%).' },
    { name: 'Glow Shrimp', price: 340, rare: 2.3, bite: 0.66, desc: 'Shines in the deep. Epic fish notice (+130%).' },
    { name: 'Moon Moth', price: 850, rare: 3.6, bite: 0.52, desc: 'Legends rise for it. Handle with reverence.' },
  ] },
];

export const QUESTS = [
  { id: 'first-five', text: 'Catch 5 fish', goal: 5, reward: 60, metric: 'caught' },
  { id: 'rare-one', text: 'Land a RARE or better fish', goal: 1, reward: 90, metric: 'rarePlus' },
  { id: 'heavy', text: 'Land a fish over 5 kg', goal: 1, reward: 140, metric: 'heavy' },
  { id: 'collector', text: 'Log 6 different species', goal: 6, reward: 220, metric: 'species' },
  { id: 'epic-one', text: 'Land an EPIC or LEGENDARY fish', goal: 1, reward: 320, metric: 'epicPlus' },
  { id: 'rich-day', text: 'Earn 1,500 coins in total', goal: 1500, reward: 400, metric: 'earned' },
  { id: 'full-log', text: 'Complete the log — all 12 species', goal: 12, reward: 1500, metric: 'species' },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);
export const spotById = (id) => SPOTS.find((s) => s.id === id);
export const gearById = (id) => GEAR.find((g) => g.id === id);

// Pick what bites: rarity first (bait bends the odds), then a species
// that actually lives at this spot, then a weight inside its range.
// Deeper casts (castT 0..1) tilt toward the heavy end and rarer fish.
export function rollCatch(spotId, baitTier, castT, rng) {
  const bait = gearById('bait').tiers[baitTier];
  const pool = SPECIES.filter((s) => s.spots.includes(spotId));
  const depthBoost = 0.7 + castT * 0.9;
  const weighted = pool.map((s) => {
    let w = RARITY[s.rarity].weight;
    if (s.rarity !== 'common') w *= bait.rare * depthBoost;
    return { s, w };
  });
  let total = weighted.reduce((a, b) => a + b.w, 0);
  let roll = rng() * total;
  let species = weighted[weighted.length - 1].s;
  for (const { s, w } of weighted) { roll -= w; if (roll <= 0) { species = s; break; } }
  const [lo, hi] = species.kg;
  const skew = Math.pow(rng(), 1.6 - castT * 0.7); // deep casts, heavier fish
  const kg = lo + (hi - lo) * (1 - skew);
  const lengthCm = Math.round(14 + Math.cbrt(kg) * 26 + rng() * 6);
  const coins = Math.max(3, Math.round(species.baseCoins * RARITY[species.rarity].coinMul * (0.55 + kg / hi)));
  return { species, kg, lengthCm, coins };
}
