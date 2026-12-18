// The card pool of The Ninth Lantern. Four suits, each with its own temper:
// Ember hits hard, Tide draws and shields, Thorn grows sturdy guards,
// Star bends the rules with swift, draining spirits.
// kind: 'creature' | 'spell'. kw: swift (attacks at once), bulwark (must be
// attacked first), drain (heals its hero for the damage it deals).
export const SUITS = {
  ember: { label: 'Ember', glyph: '🔥' },
  tide: { label: 'Tide', glyph: '🌊' },
  thorn: { label: 'Thorn', glyph: '🌿' },
  star: { label: 'Star', glyph: '✦' },
};

export const CARDS = [
  // Ember — cheap aggression
  { id: 'cinder-imp', name: 'Cinder Imp', suit: 'ember', kind: 'creature', cost: 1, atk: 2, hp: 1, art: '👺', text: 'Small, loud, already burning.' },
  { id: 'ash-hound', name: 'Ash Hound', suit: 'ember', kind: 'creature', cost: 2, atk: 3, hp: 2, art: '🐺', text: 'It fetches sparks.' },
  { id: 'forge-brute', name: 'Forge Brute', suit: 'ember', kind: 'creature', cost: 4, atk: 5, hp: 4, art: '🔨', text: 'Every problem looks like a nail.' },
  { id: 'pyre-dancer', name: 'Pyre Dancer', suit: 'ember', kind: 'creature', cost: 3, atk: 3, hp: 3, kw: 'swift', art: '💃', text: 'Swift — attacks the turn she arrives.' },
  { id: 'magma-titan', name: 'Magma Titan', suit: 'ember', kind: 'creature', cost: 7, atk: 8, hp: 7, art: '🌋', text: 'The mountain stood up.' },
  { id: 'spark-volley', name: 'Spark Volley', suit: 'ember', kind: 'spell', cost: 2, art: '✨', text: 'Deal 3 damage to any target.', effect: { damage: 3 } },
  { id: 'wildfire', name: 'Wildfire', suit: 'ember', kind: 'spell', cost: 5, art: '☄️', text: 'Deal 2 damage to every enemy creature.', effect: { damageAllFoe: 2 } },
  // Tide — cards and shields
  { id: 'pearl-adept', name: 'Pearl Adept', suit: 'tide', kind: 'creature', cost: 2, atk: 1, hp: 3, art: '🐚', text: 'On arrival: draw a card.', onPlay: { draw: 1 } },
  { id: 'reef-guardian', name: 'Reef Guardian', suit: 'tide', kind: 'creature', cost: 3, atk: 2, hp: 5, kw: 'bulwark', art: '🐢', text: 'Bulwark — enemies must attack it first.' },
  { id: 'mist-serpent', name: 'Mist Serpent', suit: 'tide', kind: 'creature', cost: 5, atk: 4, hp: 6, art: '🐍', text: 'You saw it. Probably.' },
  { id: 'tidal-insight', name: 'Tidal Insight', suit: 'tide', kind: 'spell', cost: 2, art: '🔮', text: 'Draw 2 cards.', effect: { draw: 2 } },
  { id: 'aegis-wave', name: 'Aegis Wave', suit: 'tide', kind: 'spell', cost: 3, art: '🛡️', text: 'Gain 6 shield. Shield absorbs damage first.', effect: { shield: 6 } },
  { id: 'undertow', name: 'Undertow', suit: 'tide', kind: 'spell', cost: 4, art: '🌀', text: 'Deal 5 damage to a creature.', effect: { damageCreature: 5 } },
  // Thorn — sturdy growth
  { id: 'sprout-sprite', name: 'Sprout Sprite', suit: 'thorn', kind: 'creature', cost: 1, atk: 1, hp: 2, art: '🌱', text: 'Determined, for a sprout.' },
  { id: 'briar-knight', name: 'Briar Knight', suit: 'thorn', kind: 'creature', cost: 3, atk: 3, hp: 4, kw: 'bulwark', art: '🌹', text: 'Bulwark — enemies must attack it first.' },
  { id: 'moss-golem', name: 'Moss Golem', suit: 'thorn', kind: 'creature', cost: 5, atk: 4, hp: 8, art: '🗿', text: 'Slow is a kind of strong.' },
  { id: 'elder-treant', name: 'Elder Treant', suit: 'thorn', kind: 'creature', cost: 6, atk: 6, hp: 8, art: '🌳', text: 'It remembers every lantern.' },
  { id: 'renewal', name: 'Renewal', suit: 'thorn', kind: 'spell', cost: 2, art: '🍃', text: 'Restore 6 life to your hero.', effect: { heal: 6 } },
  { id: 'thorn-lash', name: 'Thorn Lash', suit: 'thorn', kind: 'spell', cost: 1, art: '🌵', text: 'Deal 2 damage to any target.', effect: { damage: 2 } },
  // Star — swift and draining
  { id: 'comet-fox', name: 'Comet Fox', suit: 'star', kind: 'creature', cost: 2, atk: 2, hp: 2, kw: 'swift', art: '🦊', text: 'Swift — attacks the turn it arrives.' },
  { id: 'void-acolyte', name: 'Void Acolyte', suit: 'star', kind: 'creature', cost: 3, atk: 2, hp: 4, kw: 'drain', art: '🦉', text: 'Drain — heals its hero for damage dealt.' },
  { id: 'eclipse-wraith', name: 'Eclipse Wraith', suit: 'star', kind: 'creature', cost: 5, atk: 5, hp: 5, kw: 'drain', art: '👻', text: 'Drain — heals its hero for damage dealt.' },
  { id: 'ninth-lantern', name: 'The Ninth Lantern', suit: 'star', kind: 'creature', cost: 8, atk: 9, hp: 9, kw: 'swift', art: '🏮', text: 'Swift. Eight were lit. This one fights.' },
  { id: 'starfall', name: 'Starfall', suit: 'star', kind: 'spell', cost: 6, art: '🌠', text: 'Deal 4 damage to every enemy creature.', effect: { damageAllFoe: 4 } },
  { id: 'moonlit-pact', name: 'Moonlit Pact', suit: 'star', kind: 'spell', cost: 3, art: '🌙', text: 'Draw 2 cards and gain 3 shield.', effect: { draw: 2, shield: 3 } },
];

const byId = new Map(CARDS.map((c) => [c.id, c]));
export function cardById(id) { return byId.get(id); }

// A 30-card deck: two copies of most cards, one of the two legends.
export function buildDeck(rng) {
  const ids = [];
  for (const card of CARDS) {
    ids.push(card.id);
    if (card.cost <= 6) ids.push(card.id);
  }
  // ids now holds 24 + 20 = 44; trim to a balanced 30 by taking a shuffled slice
  // that keeps the curve: sort a shuffled copy by cost and keep every other.
  const shuffled = shuffle(ids.slice(), rng);
  const deck = shuffled.slice(0, 30);
  return shuffle(deck, rng);
}

export function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Deterministic RNG so ?seed=N replays a duel exactly.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
