// Game data for the fan-made Balatro web edition.
// Rules, names and numbers are based on https://balatrowiki.org/ and the
// community references linked in the credits. The original game was created
// by LocalThunk and published by Playstack.

export const RANKS = [
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 4, label: '4' },
  { value: 5, label: '5' },
  { value: 6, label: '6' },
  { value: 7, label: '7' },
  { value: 8, label: '8' },
  { value: 9, label: '9' },
  { value: 10, label: '10' },
  { value: 11, label: 'J' },
  { value: 12, label: 'Q' },
  { value: 13, label: 'K' },
  { value: 14, label: 'A' },
]

export const RANK_LABEL = Object.fromEntries(RANKS.map((r) => [r.value, r.label]))

export const SUITS = {
  spades: { id: 'spades', symbol: '♠', name: 'Spades', color: 'black', plural: 'Spades' },
  hearts: { id: 'hearts', symbol: '♥', name: 'Hearts', color: 'red', plural: 'Hearts' },
  clubs: { id: 'clubs', symbol: '♣', name: 'Clubs', color: 'black', plural: 'Clubs' },
  diamonds: { id: 'diamonds', symbol: '♦', name: 'Diamonds', color: 'red', plural: 'Diamonds' },
}

export const SUIT_ORDER = ['spades', 'hearts', 'clubs', 'diamonds']
export const SUIT_IDS = SUIT_ORDER

export const ENHANCEMENTS = {
  bonus: { name: 'Bonus', short: 'BONUS', icon: '＋', desc: '+30 extra Chips when scored' },
  mult: { name: 'Mult', short: 'MULT', icon: '×', desc: '+4 Mult when scored' },
  wild: { name: 'Wild', short: 'WILD', icon: '🌈', desc: 'Counts as every suit' },
  glass: { name: 'Glass', short: 'GLASS', icon: '◇', desc: 'X2 Mult when scored. 1 in 4 chance to break' },
  steel: { name: 'Steel', short: 'STEEL', icon: '▰', desc: 'X1.5 Mult while held in hand' },
  stone: { name: 'Stone', short: 'STONE', icon: '▣', desc: '+50 Chips and no rank or suit' },
  gold: { name: 'Gold', short: 'GOLD', icon: '●', desc: 'Earn $3 if held in hand at end of round' },
  lucky: { name: 'Lucky', short: 'LUCKY', icon: '♣', desc: '1 in 5 chance for +20 Mult, 1 in 15 for $20' },
}

export const EDITIONS = {
  base: { name: 'Base', short: '', desc: '' },
  foil: { name: 'Foil', short: 'FOIL', desc: '+50 Chips', cost: 2 },
  holographic: { name: 'Holographic', short: 'HOLO', desc: '+10 Mult', cost: 3 },
  polychrome: { name: 'Polychrome', short: 'POLY', desc: 'X1.5 Mult', cost: 5 },
  negative: { name: 'Negative', short: 'NEGATIVE', desc: '+1 Joker or consumable slot', cost: 5 },
}

export const EDITION_COST = { base: 0, foil: 2, holographic: 3, polychrome: 5, negative: 5 }

export const SEALS = {
  gold: { name: 'Gold Seal', short: 'GOLD', desc: 'Earn $3 when this card is played and scores', color: '#f4c542' },
  red: { name: 'Red Seal', short: 'RED', desc: 'Retrigger this card 1 time', color: '#f04444' },
  blue: { name: 'Blue Seal', short: 'BLUE', desc: 'Creates the Planet card for the final hand of the round if held in hand', color: '#3f7df6' },
  purple: { name: 'Purple Seal', short: 'PURPLE', desc: 'Creates a Tarot card when discarded (must have room)', color: '#9a5cf5' },
}

// Higher order = higher precedence when several hands match.
export const HANDS = [
  {
    id: 'high_card', name: 'High Card', order: 1, baseChips: 5, baseMult: 1, addChips: 10, addMult: 1,
    planet: 'pluto', desc: 'Highest card scores',
  },
  {
    id: 'pair', name: 'Pair', order: 2, baseChips: 10, baseMult: 2, addChips: 15, addMult: 1,
    planet: 'mercury', desc: 'Two cards with the same rank',
  },
  {
    id: 'two_pair', name: 'Two Pair', order: 3, baseChips: 20, baseMult: 2, addChips: 20, addMult: 1,
    planet: 'uranus', desc: 'Two pairs of different ranks',
  },
  {
    id: 'three_kind', name: 'Three of a Kind', order: 4, baseChips: 30, baseMult: 3, addChips: 20, addMult: 2,
    planet: 'venus', desc: 'Three cards with the same rank',
  },
  {
    id: 'straight', name: 'Straight', order: 5, baseChips: 30, baseMult: 4, addChips: 30, addMult: 3,
    planet: 'saturn', desc: 'Five cards in a row',
  },
  {
    id: 'flush', name: 'Flush', order: 6, baseChips: 35, baseMult: 4, addChips: 15, addMult: 2,
    planet: 'jupiter', desc: 'Five cards of the same suit',
  },
  {
    id: 'full_house', name: 'Full House', order: 7, baseChips: 40, baseMult: 4, addChips: 25, addMult: 2,
    planet: 'earth', desc: 'Three of a Kind and a Pair',
  },
  {
    id: 'four_kind', name: 'Four of a Kind', order: 8, baseChips: 60, baseMult: 7, addChips: 30, addMult: 3,
    planet: 'mars', desc: 'Four cards with the same rank',
  },
  {
    id: 'straight_flush', name: 'Straight Flush', order: 9, baseChips: 100, baseMult: 8, addChips: 40, addMult: 4,
    planet: 'neptune', desc: 'Straight and Flush together',
  },
  {
    id: 'five_kind', name: 'Five of a Kind', order: 10, secret: true, baseChips: 120, baseMult: 12, addChips: 35, addMult: 3,
    planet: 'planet_x', desc: 'Five cards with the same rank',
  },
  {
    id: 'flush_house', name: 'Flush House', order: 11, secret: true, baseChips: 140, baseMult: 14, addChips: 40, addMult: 4,
    planet: 'ceres', desc: 'Full House with all cards sharing a suit',
  },
  {
    id: 'flush_five', name: 'Flush Five', order: 12, secret: true, baseChips: 160, baseMult: 16, addChips: 50, addMult: 3,
    planet: 'eris', desc: 'Five cards with the same rank and suit',
  },
]

export const HAND_BY_ID = Object.fromEntries(HANDS.map((h) => [h.id, h]))
export const REGULAR_HANDS = HANDS.filter((h) => !h.secret).map((h) => h.id)
export const SECRET_HANDS = HANDS.filter((h) => h.secret).map((h) => h.id)

// ---------------------------------------------------------------------------
// Planet cards
// ---------------------------------------------------------------------------
export const PLANETS = {
  pluto: { id: 'pluto', name: 'Pluto', hand: 'high_card', symbol: '♇', icon: '🪐', tint: '#8f7cf7', color: 'violet', numeral: 'IX' },
  mercury: { id: 'mercury', name: 'Mercury', hand: 'pair', symbol: '☿', icon: '🪐', tint: '#ffb04a', color: 'gold', numeral: 'I' },
  uranus: { id: 'uranus', name: 'Uranus', hand: 'two_pair', symbol: '♅', icon: '🪐', tint: '#62e6ff', color: 'cyan', numeral: 'VII' },
  venus: { id: 'venus', name: 'Venus', hand: 'three_kind', symbol: '♀', icon: '🪐', tint: '#ffd36b', color: 'orange', numeral: 'II' },
  saturn: { id: 'saturn', name: 'Saturn', hand: 'straight', symbol: '♄', icon: '🪐', tint: '#f6d58a', color: 'sand', numeral: 'VI' },
  jupiter: { id: 'jupiter', name: 'Jupiter', hand: 'flush', symbol: '♃', icon: '🪐', tint: '#ff8f70', color: 'coral', numeral: 'V' },
  earth: { id: 'earth', name: 'Earth', hand: 'full_house', symbol: '♁', icon: '🌍', tint: '#62b6ff', color: 'blue', numeral: 'III' },
  mars: { id: 'mars', name: 'Mars', hand: 'four_kind', symbol: '♂', icon: '🔴', tint: '#ff6a5a', color: 'red', numeral: 'IV' },
  neptune: { id: 'neptune', name: 'Neptune', hand: 'straight_flush', symbol: '♆', icon: '🔱', tint: '#5f8dff', color: 'indigo', numeral: 'VIII' },
  planet_x: { id: 'planet_x', name: 'Planet X', hand: 'five_kind', secret: true, symbol: '⯰', icon: '🌌', tint: '#ff7bde', color: 'magenta', numeral: 'X' },
  ceres: { id: 'ceres', name: 'Ceres', hand: 'flush_house', secret: true, symbol: '⚳', icon: '🌑', tint: '#c4b5fd', color: 'lilac', numeral: 'XI' },
  eris: { id: 'eris', name: 'Eris', hand: 'flush_five', secret: true, symbol: '⯰', icon: '💫', tint: '#fb7185', color: 'rose', numeral: 'XII' },
}

export const STANDARD_PLANETS = Object.values(PLANETS).filter((p) => !p.secret).map((p) => p.id)
export const SECRET_PLANETS = Object.values(PLANETS).filter((p) => p.secret).map((p) => p.id)

// ---------------------------------------------------------------------------
// Tarot cards
// ---------------------------------------------------------------------------
export const TAROTS = {
  fool: { id: 'fool', name: 'The Fool', numeral: '0', icon: '🎒', desc: 'Creates the last Tarot or Planet card used this run (The Fool excluded)', target: { min: 0, max: 0 } },
  magician: { id: 'magician', name: 'The Magician', numeral: 'I', icon: '🪄', desc: 'Enhances up to 2 selected cards to Lucky Cards', target: { min: 1, max: 2 } },
  high_priestess: { id: 'high_priestess', name: 'The High Priestess', numeral: 'II', icon: '🕯️', desc: 'Creates up to 2 random Planet cards (must have room)', target: { min: 0, max: 0 } },
  empress: { id: 'empress', name: 'The Empress', numeral: 'III', icon: '👑', desc: 'Enhances up to 2 selected cards to Mult Cards', target: { min: 1, max: 2 } },
  emperor: { id: 'emperor', name: 'The Emperor', numeral: 'IV', icon: '🏛️', desc: 'Creates up to 2 random Tarot cards (must have room)', target: { min: 0, max: 0 } },
  hierophant: { id: 'hierophant', name: 'The Hierophant', numeral: 'V', icon: '🗝️', desc: 'Enhances up to 2 selected cards to Bonus Cards', target: { min: 1, max: 2 } },
  lovers: { id: 'lovers', name: 'The Lovers', numeral: 'VI', icon: '💞', desc: 'Enhances 1 selected card into a Wild Card', target: { min: 1, max: 1 } },
  chariot: { id: 'chariot', name: 'The Chariot', numeral: 'VII', icon: '🛞', desc: 'Enhances 1 selected card into a Steel Card', target: { min: 1, max: 1 } },
  justice: { id: 'justice', name: 'Justice', numeral: 'VIII', icon: '⚖️', desc: 'Enhances 1 selected card into a Glass Card', target: { min: 1, max: 1 } },
  hermit: { id: 'hermit', name: 'The Hermit', numeral: 'IX', icon: '🏮', desc: 'Doubles your money (max +$20)', target: { min: 0, max: 0 } },
  wheel: { id: 'wheel', name: 'The Wheel of Fortune', numeral: 'X', icon: '🎡', desc: '1 in 4 chance to add Foil, Holographic, or Polychrome to a random Joker', target: { min: 0, max: 0 } },
  strength: { id: 'strength', name: 'Strength', numeral: 'XI', icon: '💪', desc: 'Increases the rank of up to 2 selected cards by 1 (Ace becomes 2)', target: { min: 1, max: 2 } },
  hanged_man: { id: 'hanged_man', name: 'The Hanged Man', numeral: 'XII', icon: '🙃', desc: 'Destroys up to 2 selected cards', target: { min: 1, max: 2 } },
  death: { id: 'death', name: 'Death', numeral: 'XIII', icon: '💀', desc: 'Select 2 cards. The left card becomes a copy of the right card', target: { min: 2, max: 2 } },
  temperance: { id: 'temperance', name: 'Temperance', numeral: 'XIV', icon: '🍷', desc: 'Gives the total sell value of all current Jokers (max $50)', target: { min: 0, max: 0 } },
  devil: { id: 'devil', name: 'The Devil', numeral: 'XV', icon: '😈', desc: 'Enhances 1 selected card into a Gold Card', target: { min: 1, max: 1 } },
  tower: { id: 'tower', name: 'The Tower', numeral: 'XVI', icon: '🗼', desc: 'Enhances 1 selected card into a Stone Card', target: { min: 1, max: 1 } },
  star: { id: 'star', name: 'The Star', numeral: 'XVII', icon: '⭐', desc: 'Converts up to 3 selected cards to Diamonds', target: { min: 1, max: 3 } },
  moon: { id: 'moon', name: 'The Moon', numeral: 'XVIII', icon: '🌙', desc: 'Converts up to 3 selected cards to Clubs', target: { min: 1, max: 3 } },
  sun: { id: 'sun', name: 'The Sun', numeral: 'XIX', icon: '☀️', desc: 'Converts up to 3 selected cards to Hearts', target: { min: 1, max: 3 } },
  judgement: { id: 'judgement', name: 'Judgement', numeral: 'XX', icon: '📯', desc: 'Creates a random Joker card (must have room)', target: { min: 0, max: 0 } },
  world: { id: 'world', name: 'The World', numeral: 'XXI', icon: '🌍', desc: 'Converts up to 3 selected cards to Spades', target: { min: 1, max: 3 } },
}
export const TAROT_IDS = Object.keys(TAROTS)

// ---------------------------------------------------------------------------
// Spectral cards
// ---------------------------------------------------------------------------
export const SPECTRALS = {
  familiar: { id: 'familiar', name: 'Familiar', icon: '🐈‍⬛', desc: 'Destroy 1 random card in your hand. Add 3 random Enhanced face cards to your hand', target: { min: 0, max: 0 } },
  grim: { id: 'grim', name: 'Grim', icon: '🪦', desc: 'Destroy 1 random card in your hand. Add 2 random Enhanced Aces to your hand', target: { min: 0, max: 0 } },
  incantation: { id: 'incantation', name: 'Incantation', icon: '📜', desc: 'Add 4 random Enhanced numbered cards to your hand', target: { min: 0, max: 0 } },
  talisman: { id: 'talisman', name: 'Talisman', icon: '🧿', desc: 'Add a Gold Seal to 1 selected card', target: { min: 1, max: 1 } },
  deja_vu: { id: 'deja_vu', name: 'Deja Vu', icon: '👁️', desc: 'Add a Red Seal to 1 selected card', target: { min: 1, max: 1 } },
  trance: { id: 'trance', name: 'Trance', icon: '🌀', desc: 'Add a Blue Seal to 1 selected card', target: { min: 1, max: 1 } },
  medium: { id: 'medium', name: 'Medium', icon: '🔮', desc: 'Add a Purple Seal to 1 selected card', target: { min: 1, max: 1 } },
  aura: { id: 'aura', name: 'Aura', icon: '🌈', desc: 'Add Foil, Holographic, or Polychrome edition to 1 selected card', target: { min: 1, max: 1 } },
  wraith: { id: 'wraith', name: 'Wraith', icon: '👻', desc: 'Creates a random Rare Joker, sets money to $0 (must have room)', target: { min: 0, max: 0 } },
  sigil: { id: 'sigil', name: 'Sigil', icon: '🔯', desc: 'Converts every card in hand to one random suit', target: { min: 0, max: 0 } },
  ouija: { id: 'ouija', name: 'Ouija', icon: '🕯️', desc: 'Converts every card in hand to one random rank. Reduces hand size by 1', target: { min: 0, max: 0 } },
  immolate: { id: 'immolate', name: 'Immolate', icon: '🔥', desc: 'Destroy 5 random cards in hand, gain $20', target: { min: 0, max: 0 } },
  cryptid: { id: 'cryptid', name: 'Cryptid', icon: '🦕', desc: 'Create 2 copies of 1 selected card in your hand', target: { min: 1, max: 1 } },
  black_hole: { id: 'black_hole', name: 'Black Hole', icon: '🕳️', desc: 'Upgrade every poker hand by 1 level', target: { min: 0, max: 0 } },
}
export const SPECTRAL_IDS = Object.keys(SPECTRALS)

// ---------------------------------------------------------------------------
// Jokers
// ---------------------------------------------------------------------------
export const JOKERS = {
  // ------------------------------- COMMON ---------------------------------
  joker: {
    id: 'joker', name: 'Joker', rarity: 'common', cost: 2, icon: '🤡', c1: '#ff5a5f', c2: '#7a1c2e',
    desc: '+4 Mult',
  },
  greedy_joker: {
    id: 'greedy_joker', name: 'Greedy Joker', rarity: 'common', cost: 5, icon: '🤑', c1: '#ff9f1c', c2: '#8f3b00',
    desc: 'Played cards with ♦ Diamond suit give +3 Mult when scored',
  },
  lusty_joker: {
    id: 'lusty_joker', name: 'Lusty Joker', rarity: 'common', cost: 5, icon: '😍', c1: '#ff4d6d', c2: '#86112e',
    desc: 'Played cards with ♥ Heart suit give +3 Mult when scored',
  },
  wrathful_joker: {
    id: 'wrathful_joker', name: 'Wrathful Joker', rarity: 'common', cost: 5, icon: '😡', c1: '#8b6bff', c2: '#2b1a68',
    desc: 'Played cards with ♠ Spade suit give +3 Mult when scored',
  },
  gluttonous_joker: {
    id: 'gluttonous_joker', name: 'Gluttonous Joker', rarity: 'common', cost: 5, icon: '😋', c1: '#2ec4b6', c2: '#0b5a55',
    desc: 'Played cards with ♣ Club suit give +3 Mult when scored',
  },
  jolly_joker: {
    id: 'jolly_joker', name: 'Jolly Joker', rarity: 'common', cost: 3, icon: '🎪', c1: '#ff6b9d', c2: '#7c234d',
    desc: '+8 Mult if played hand contains a Pair',
  },
  zany_joker: {
    id: 'zany_joker', name: 'Zany Joker', rarity: 'common', cost: 4, icon: '🤪', c1: '#ffbe0b', c2: '#8a4b00',
    desc: '+12 Mult if played hand contains Three of a Kind',
  },
  mad_joker: {
    id: 'mad_joker', name: 'Mad Joker', rarity: 'common', cost: 4, icon: '😤', c1: '#ff5733', c2: '#7e1c0c',
    desc: '+10 Mult if played hand contains Two Pair',
  },
  crazy_joker: {
    id: 'crazy_joker', name: 'Crazy Joker', rarity: 'common', cost: 4, icon: '🤯', c1: '#e94fff', c2: '#5a176d',
    desc: '+12 Mult if played hand contains a Straight',
  },
  droll_joker: {
    id: 'droll_joker', name: 'Droll Joker', rarity: 'common', cost: 4, icon: '😐', c1: '#6a9bff', c2: '#1c2f6e',
    desc: '+10 Mult if played hand contains a Flush',
  },
  sly_joker: {
    id: 'sly_joker', name: 'Sly Joker', rarity: 'common', cost: 3, icon: '🦊', c1: '#ff8a3d', c2: '#763300',
    desc: '+50 Chips if played hand contains a Pair',
  },
  wily_joker: {
    id: 'wily_joker', name: 'Wily Joker', rarity: 'common', cost: 4, icon: '🐺', c1: '#9ca3af', c2: '#323846',
    desc: '+100 Chips if played hand contains Three of a Kind',
  },
  clever_joker: {
    id: 'clever_joker', name: 'Clever Joker', rarity: 'common', cost: 4, icon: '🧩', c1: '#3ddc97', c2: '#0e5c43',
    desc: '+80 Chips if played hand contains Two Pair',
  },
  devious_joker: {
    id: 'devious_joker', name: 'Devious Joker', rarity: 'common', cost: 4, icon: '😈', c1: '#a855f7', c2: '#41126e',
    desc: '+100 Chips if played hand contains a Straight',
  },
  crafty_joker: {
    id: 'crafty_joker', name: 'Crafty Joker', rarity: 'common', cost: 4, icon: '🎨', c1: '#22d3ee', c2: '#155e75',
    desc: '+80 Chips if played hand contains a Flush',
  },
  half_joker: {
    id: 'half_joker', name: 'Half Joker', rarity: 'common', cost: 5, icon: '🌗', c1: '#facc15', c2: '#713f12',
    desc: '+20 Mult if played hand contains 3 or fewer cards',
  },
  scary_face: {
    id: 'scary_face', name: 'Scary Face', rarity: 'common', cost: 4, icon: '👻', c1: '#c4b5fd', c2: '#3b2a7a',
    desc: 'Played face cards give +30 Chips when scored',
  },
  smiley_face: {
    id: 'smiley_face', name: 'Smiley Face', rarity: 'common', cost: 4, icon: '🙂', c1: '#fde047', c2: '#8a5a00',
    desc: 'Played face cards give +5 Mult when scored',
  },
  even_steven: {
    id: 'even_steven', name: 'Even Steven', rarity: 'common', cost: 4, icon: '2️⃣', c1: '#60a5fa', c2: '#1e3a8a',
    desc: 'Played cards with even ranks (2, 4, 6, 8, 10) give +4 Mult when scored',
  },
  odd_todd: {
    id: 'odd_todd', name: 'Odd Todd', rarity: 'common', cost: 4, icon: '7️⃣', c1: '#fb923c', c2: '#7c2d12',
    desc: 'Played cards with odd ranks (A, 3, 5, 7, 9) give +31 Chips when scored',
  },
  scholar: {
    id: 'scholar', name: 'Scholar', rarity: 'common', cost: 4, icon: '🎓', c1: '#38bdf8', c2: '#164e63',
    desc: 'Played Aces give +20 Chips and +4 Mult when scored',
  },
  fibonacci: {
    id: 'fibonacci', name: 'Fibonacci', rarity: 'common', cost: 8, icon: '🌀', c1: '#34d399', c2: '#065f46',
    desc: 'Each played Ace, 2, 3, 5, or 8 gives +8 Mult when scored',
  },
  banner: {
    id: 'banner', name: 'Banner', rarity: 'common', cost: 5, icon: '🚩', c1: '#ef4444', c2: '#7f1d1d',
    desc: '+30 Chips for each remaining discard',
  },
  abstract_joker: {
    id: 'abstract_joker', name: 'Abstract Joker', rarity: 'common', cost: 4, icon: '🟥', c1: '#fb7185', c2: '#7f1d3a',
    desc: '+3 Mult for each Joker card',
  },
  blue_joker: {
    id: 'blue_joker', name: 'Blue Joker', rarity: 'common', cost: 5, icon: '🔷', c1: '#3b82f6', c2: '#172a6b',
    desc: '+2 Chips for each remaining card in your deck',
  },
  bootstraps: {
    id: 'bootstraps', name: 'Bootstraps', rarity: 'common', cost: 7, icon: '🥾', c1: '#a16207', c2: '#422006',
    desc: '+2 Mult for every $5 you have',
  },
  gros_michel: {
    id: 'gros_michel', name: 'Gros Michel', rarity: 'common', cost: 5, icon: '🍌', c1: '#fde047', c2: '#854d0e',
    desc: '+15 Mult. 1 in 6 chance this card is destroyed at end of round',
  },
  popcorn: {
    id: 'popcorn', name: 'Popcorn', rarity: 'common', cost: 5, icon: '🍿', c1: '#f87171', c2: '#7f1d1d',
    desc: '+20 Mult, loses 4 Mult per round played',
  },
  golden_joker: {
    id: 'golden_joker', name: 'Golden Joker', rarity: 'common', cost: 6, icon: '🪙', c1: '#fbbf24', c2: '#78350f',
    desc: 'Earn $4 at end of round',
  },
  business_card: {
    id: 'business_card', name: 'Business Card', rarity: 'common', cost: 4, icon: '💼', c1: '#94a3b8', c2: '#1e293b',
    desc: 'Played face cards have a 1 in 2 chance to give $2 when scored',
  },
  delayed_gratification: {
    id: 'delayed_gratification', name: 'Delayed Gratification', rarity: 'common', cost: 4, icon: '⏳', c1: '#f59e0b', c2: '#78350f',
    desc: 'Earn $2 per remaining discard if you use no discards this round',
  },
  egg: {
    id: 'egg', name: 'Egg', rarity: 'common', cost: 4, icon: '🥚', c1: '#fef3c7', c2: '#a16207',
    desc: 'Gains $3 of sell value at end of round',
  },
  photograph: {
    id: 'photograph', name: 'Photograph', rarity: 'common', cost: 5, icon: '📸', c1: '#f472b6', c2: '#831843',
    desc: 'First played face card gives X2 Mult when scored',
  },
  reserved_parking: {
    id: 'reserved_parking', name: 'Reserved Parking', rarity: 'common', cost: 6, icon: '🅿️', c1: '#60a5fa', c2: '#1e3a8a',
    desc: 'Each face card held in hand has a 1 in 2 chance to give $1',
  },
  supernova: {
    id: 'supernova', name: 'Supernova', rarity: 'common', cost: 5, icon: '💥', c1: '#f43f5e', c2: '#4c0519',
    desc: 'Adds the number of times this poker hand has been played this run to Mult',
  },
  ride_the_bus: {
    id: 'ride_the_bus', name: 'Ride the Bus', rarity: 'common', cost: 6, icon: '🚌', c1: '#facc15', c2: '#713f12',
    desc: '+1 Mult per consecutive hand played without a scoring face card. Resets when a face card scores',
  },
  fortune_teller: {
    id: 'fortune_teller', name: 'Fortune Teller', rarity: 'common', cost: 6, icon: '🔮', c1: '#c084fc', c2: '#4c1d95',
    desc: '+1 Mult for each Tarot card used this run',
  },

  // ------------------------------ UNCOMMON --------------------------------
  joker_stencil: {
    id: 'joker_stencil', name: 'Joker Stencil', rarity: 'uncommon', cost: 8, icon: '🗂️', c1: '#fb923c', c2: '#7c2d12',
    desc: 'X1 Mult for each empty Joker slot. Joker Stencil included',
  },
  four_fingers: {
    id: 'four_fingers', name: 'Four Fingers', rarity: 'uncommon', cost: 7, icon: '🖖', c1: '#38bdf8', c2: '#0c4a6e',
    desc: 'All Flushes and Straights can be made with 4 cards',
  },
  mime: {
    id: 'mime', name: 'Mime', rarity: 'uncommon', cost: 5, icon: '🤐', c1: '#a78bfa', c2: '#3b0764',
    desc: 'Retrigger all card held-in-hand abilities',
  },
  dusk: {
    id: 'dusk', name: 'Dusk', rarity: 'uncommon', cost: 5, icon: '🌆', c1: '#f97316', c2: '#431407',
    desc: 'Retrigger all played cards in the final hand of the round',
  },
  shortcut: {
    id: 'shortcut', name: 'Shortcut', rarity: 'uncommon', cost: 7, icon: '✂️', c1: '#4ade80', c2: '#14532d',
    desc: 'Allows Straights to be made with gaps of 1 rank (for example 10, 8, 6, 5, 3)',
  },
  vampire: {
    id: 'vampire', name: 'Vampire', rarity: 'rare', cost: 7, icon: '🧛', c1: '#dc2626', c2: '#3f0a16',
    desc: 'This Joker gains X0.1 Mult per scoring Enhanced card played, removes card Enhancement',
  },
  smeared_joker: {
    id: 'smeared_joker', name: 'Smeared Joker', rarity: 'uncommon', cost: 7, icon: '💄', c1: '#f472b6', c2: '#701a45',
    desc: 'Hearts and Diamonds count as the same suit. Spades and Clubs count as the same suit',
  },
  bloodstone: {
    id: 'bloodstone', name: 'Bloodstone', rarity: 'uncommon', cost: 7, icon: '🩸', c1: '#e11d48', c2: '#4c0519',
    desc: '1 in 2 chance for played cards with ♥ Heart suit to give X1.5 Mult when scored',
  },
  arrowhead: {
    id: 'arrowhead', name: 'Arrowhead', rarity: 'uncommon', cost: 7, icon: '🏹', c1: '#94a3b8', c2: '#1e293b',
    desc: 'Played cards with ♠ Spade suit give +50 Chips when scored',
  },
  onyx_agate: {
    id: 'onyx_agate', name: 'Onyx Agate', rarity: 'uncommon', cost: 7, icon: '🖤', c1: '#475569', c2: '#020617',
    desc: 'Played cards with ♣ Club suit give +7 Mult when scored',
  },
  rough_gem: {
    id: 'rough_gem', name: 'Rough Gem', rarity: 'uncommon', cost: 7, icon: '💎', c1: '#22d3ee', c2: '#164e63',
    desc: 'Played cards with ♦ Diamond suit earn $1 when scored',
  },
  baseball_card: {
    id: 'baseball_card', name: 'Baseball Card', rarity: 'uncommon', cost: 8, icon: '⚾', c1: '#f8fafc', c2: '#7f1d1d',
    desc: 'Uncommon Jokers each give X1.5 Mult',
  },
  card_sharp: {
    id: 'card_sharp', name: 'Card Sharp', rarity: 'uncommon', cost: 6, icon: '🔪', c1: '#f43f5e', c2: '#3b0764',
    desc: 'X3 Mult if this poker hand has already been played this round',
  },
  hiker: {
    id: 'hiker', name: 'Hiker', rarity: 'uncommon', cost: 5, icon: '⛰️', c1: '#4d7c0f', c2: '#1a2e05',
    desc: 'Every played card permanently gains +5 Chips when scored',
  },
  hanging_chad: {
    id: 'hanging_chad', name: 'Hanging Chad', rarity: 'uncommon', cost: 4, icon: '🧻', c1: '#e2e8f0', c2: '#475569',
    desc: 'Retrigger the first played card used in scoring 2 additional times',
  },
  oops_all_6s: {
    id: 'oops_all_6s', name: 'Oops! All 6s', rarity: 'uncommon', cost: 4, icon: '🎲', c1: '#f87171', c2: '#7f1d1d',
    desc: 'Doubles all listed probabilities',
  },
  midas_mask: {
    id: 'midas_mask', name: 'Midas Mask', rarity: 'uncommon', cost: 7, icon: '🎭', c1: '#fbbf24', c2: '#78350f',
    desc: 'All played face cards become Gold cards when scored',
  },
  blackboard: {
    id: 'blackboard', name: 'Blackboard', rarity: 'uncommon', cost: 6, icon: '⬛', c1: '#334155', c2: '#0f172a',
    desc: 'X3 Mult if all cards held in hand are Spades or Clubs',
  },
  seeing_double: {
    id: 'seeing_double', name: 'Seeing Double', rarity: 'uncommon', cost: 6, icon: '👀', c1: '#34d399', c2: '#064e3b',
    desc: 'X2 Mult if played hand contains a scoring Club card and a scoring card of any other suit',
  },
  cloud_9: {
    id: 'cloud_9', name: 'Cloud 9', rarity: 'uncommon', cost: 7, icon: '☁️', c1: '#93c5fd', c2: '#1e40af',
    desc: 'Earn $1 for each 9 in your full deck at end of round',
  },
  erosion: {
    id: 'erosion', name: 'Erosion', rarity: 'uncommon', cost: 6, icon: '🏚️', c1: '#a8a29e', c2: '#44403c',
    desc: '+4 Mult for each card below your deck’s starting size',
  },
  space_joker: {
    id: 'space_joker', name: 'Space Joker', rarity: 'uncommon', cost: 5, icon: '🚀', c1: '#6366f1', c2: '#1e1b4b',
    desc: '1 in 4 chance to upgrade the level of the played poker hand',
  },
  burglar: {
    id: 'burglar', name: 'Burglar', rarity: 'uncommon', cost: 6, icon: '🥷', c1: '#64748b', c2: '#0f172a',
    desc: 'When Blind is selected, gain +3 Hands and lose all discards',
  },
  trading_card: {
    id: 'trading_card', name: 'Trading Card', rarity: 'uncommon', cost: 6, icon: '🔄', c1: '#2dd4bf', c2: '#134e4a',
    desc: 'If the first discard of a round has only 1 card, destroy it and earn $3',
  },
  mail_in_rebate: {
    id: 'mail_in_rebate', name: 'Mail-In Rebate', rarity: 'uncommon', cost: 4, icon: '📬', c1: '#f59e0b', c2: '#78350f',
    desc: 'Discard the chosen rank, earn $5 for each. Rank changes each round',
  },
  constellation: {
    id: 'constellation', name: 'Constellation', rarity: 'uncommon', cost: 6, icon: '✨', c1: '#818cf8', c2: '#312e81',
    desc: 'This Joker gains X0.1 Mult every time a Planet card is used',
  },
  to_do_list: {
    id: 'to_do_list', name: 'To Do List', rarity: 'uncommon', cost: 4, icon: '📝', c1: '#fde68a', c2: '#92400e',
    desc: 'Earn $4 if the poker hand matches the target. Target changes each round',
  },
  green_joker: {
    id: 'green_joker', name: 'Green Joker', rarity: 'uncommon', cost: 4, icon: '🟩', c1: '#22c55e', c2: '#14532d',
    desc: '+1 Mult per hand played, -1 Mult per discard (starts at 0)',
  },

  // -------------------------------- RARE ----------------------------------
  dna: {
    id: 'dna', name: 'DNA', rarity: 'rare', cost: 8, icon: '🧬', c1: '#22d3ee', c2: '#164e63',
    desc: 'If the first hand of the round has only 1 card, add a permanent copy to your deck and draw it to hand',
  },
  baron: {
    id: 'baron', name: 'Baron', rarity: 'rare', cost: 8, icon: '👑', c1: '#facc15', c2: '#713f12',
    desc: 'Each King held in hand gives X1.5 Mult',
  },
  blueprint: {
    id: 'blueprint', name: 'Blueprint', rarity: 'rare', cost: 10, icon: '📐', c1: '#38bdf8', c2: '#0c4a6e',
    desc: 'Copies the ability of the Joker to the right',
  },
  brainstorm: {
    id: 'brainstorm', name: 'Brainstorm', rarity: 'rare', cost: 10, icon: '🧠', c1: '#f472b6', c2: '#831843',
    desc: 'Copies the ability of the leftmost Joker',
  },
  ancient_joker: {
    id: 'ancient_joker', name: 'Ancient Joker', rarity: 'rare', cost: 8, icon: '🏺', c1: '#d97706', c2: '#451a03',
    desc: 'Each played card with the chosen suit gives X1.5 Mult when scored. Suit changes each round',
  },
  campfire: {
    id: 'campfire', name: 'Campfire', rarity: 'rare', cost: 9, icon: '🔥', c1: '#f97316', c2: '#7c2d12',
    desc: 'This Joker gains X0.25 Mult for each card sold. Resets when the Boss Blind is defeated',
  },
  wee_joker: {
    id: 'wee_joker', name: 'Wee Joker', rarity: 'rare', cost: 8, icon: '🍼', c1: '#f9a8d4', c2: '#831843',
    desc: 'This Joker gains +8 Chips when each played 2 is scored',
  },
  hit_the_road: {
    id: 'hit_the_road', name: 'Hit the Road', rarity: 'rare', cost: 8, icon: '🛣️', c1: '#f43f5e', c2: '#1e1b4b',
    desc: 'This Joker gains X0.5 Mult for every Jack discarded this round',
  },
  stuntman: {
    id: 'stuntman', name: 'Stuntman', rarity: 'rare', cost: 7, icon: '🎬', c1: '#ef4444', c2: '#450a0a',
    desc: '+250 Chips, -2 hand size',
  },
  burnt_joker: {
    id: 'burnt_joker', name: 'Burnt Joker', rarity: 'rare', cost: 8, icon: '♨️', c1: '#fb923c', c2: '#431407',
    desc: 'Upgrade the level of the first discarded poker hand each round',
  },
  vagabond: {
    id: 'vagabond', name: 'Vagabond', rarity: 'rare', cost: 8, icon: '🎒', c1: '#84cc16', c2: '#365314',
    desc: 'Create a Tarot card if a hand is played with $4 or less (must have room)',
  },
}

export const JOKER_IDS = Object.keys(JOKERS)
export const JOKER_RARITY = {
  common: { name: 'Common', weight: 70, color: '#60a5fa' },
  uncommon: { name: 'Uncommon', weight: 25, color: '#4ade80' },
  rare: { name: 'Rare', weight: 5, color: '#fb7185' },
}

// ---------------------------------------------------------------------------
// Boss blinds
// ---------------------------------------------------------------------------
export const BOSSES = [
  { id: 'hook', name: 'The Hook', icon: '🪝', minAnte: 1, mult: 2, desc: 'Discards 2 random cards from your hand after every hand played', c1: '#ef4444', c2: '#450a0a' },
  { id: 'club', name: 'The Club', icon: '♣', minAnte: 1, mult: 2, desc: 'All Club cards are debuffed', c1: '#0ea5e9', c2: '#082f49' },
  { id: 'goad', name: 'The Goad', icon: '♠', minAnte: 1, mult: 2, desc: 'All Spade cards are debuffed', c1: '#8b5cf6', c2: '#2e1065' },
  { id: 'window', name: 'The Window', icon: '♦', minAnte: 1, mult: 2, desc: 'All Diamond cards are debuffed', c1: '#f97316', c2: '#431407' },
  { id: 'head', name: 'The Head', icon: '♥', minAnte: 1, mult: 2, desc: 'All Heart cards are debuffed', c1: '#ec4899', c2: '#500724' },
  { id: 'psychic', name: 'The Psychic', icon: '🔮', minAnte: 1, mult: 2, desc: 'You must play 5 cards', c1: '#a855f7', c2: '#3b0764' },
  { id: 'manacle', name: 'The Manacle', icon: '⛓️', minAnte: 1, mult: 2, desc: '-1 Hand Size', c1: '#64748b', c2: '#0f172a' },
  { id: 'pillar', name: 'The Pillar', icon: '🏛️', minAnte: 1, mult: 2, desc: 'Cards played previously this Ante are debuffed', c1: '#d6d3d1', c2: '#44403c' },
  { id: 'house', name: 'The House', icon: '🏠', minAnte: 2, mult: 2, desc: 'First hand is drawn face down', c1: '#fb923c', c2: '#7c2d12' },
  { id: 'wall', name: 'The Wall', icon: '🧱', minAnte: 2, mult: 4, desc: 'Extra large blind', c1: '#ef4444', c2: '#7f1d1d' },
  { id: 'wheel', name: 'The Wheel', icon: '🎡', minAnte: 2, mult: 2, desc: '1 in 7 cards gets drawn face down', c1: '#f59e0b', c2: '#78350f' },
  { id: 'arm', name: 'The Arm', icon: '💪', minAnte: 2, mult: 2, desc: 'Decrease the level of the played poker hand', c1: '#22c55e', c2: '#14532d' },
  { id: 'fish', name: 'The Fish', icon: '🐟', minAnte: 2, mult: 2, desc: 'Cards drawn face down after each hand played', c1: '#38bdf8', c2: '#0c4a6e' },
  { id: 'mouth', name: 'The Mouth', icon: '👄', minAnte: 2, mult: 2, desc: 'Play only 1 hand type this round', c1: '#f472b6', c2: '#831843' },
  { id: 'flint', name: 'The Flint', icon: '🔥', minAnte: 2, mult: 2, desc: 'Base Chips and Mult are halved', c1: '#f97316', c2: '#7c2d12' },
  { id: 'mark', name: 'The Mark', icon: '❓', minAnte: 2, mult: 2, desc: 'All face cards are drawn face down', c1: '#94a3b8', c2: '#1e293b' },
  { id: 'eye', name: 'The Eye', icon: '👁️', minAnte: 3, mult: 2, desc: 'No repeat hand types this round', c1: '#14b8a6', c2: '#134e4a' },
  { id: 'tooth', name: 'The Tooth', icon: '🦷', minAnte: 3, mult: 2, desc: 'Lose $1 per card played', c1: '#f8fafc', c2: '#475569' },
  { id: 'plant', name: 'The Plant', icon: '🪴', minAnte: 4, mult: 2, desc: 'All face cards are debuffed', c1: '#22c55e', c2: '#052e16' },
  { id: 'needle', name: 'The Needle', icon: '💉', minAnte: 2, mult: 1, desc: 'Play only 1 hand', c1: '#e2e8f0', c2: '#334155' },
  { id: 'serpent', name: 'The Serpent', icon: '🐍', minAnte: 5, mult: 2, desc: 'After Play or Discard, always draw 3 cards', c1: '#84cc16', c2: '#1a2e05' },
  { id: 'ox', name: 'The Ox', icon: '🐂', minAnte: 6, mult: 2, desc: 'Playing your most played poker hand sets money to $0', c1: '#d97706', c2: '#451a03' },
  { id: 'water', name: 'The Water', icon: '💧', minAnte: 2, mult: 2, desc: 'Start with 0 discards', c1: '#0ea5e9', c2: '#082f49' },

  // Showdown blinds
  { id: 'amber_acorn', name: 'Amber Acorn', icon: '🌰', minAnte: 8, mult: 2, showdown: true, desc: 'Flips and shuffles all Joker cards', c1: '#f59e0b', c2: '#451a03' },
  { id: 'verdant_leaf', name: 'Verdant Leaf', icon: '🍃', minAnte: 8, mult: 2, showdown: true, desc: 'All cards debuffed until 1 Joker is sold', c1: '#22c55e', c2: '#052e16' },
  { id: 'violet_vessel', name: 'Violet Vessel', icon: '🏺', minAnte: 8, mult: 6, showdown: true, desc: 'Very large blind', c1: '#8b5cf6', c2: '#2e1065' },
  { id: 'crimson_heart', name: 'Crimson Heart', icon: '❤️‍🔥', minAnte: 8, mult: 2, showdown: true, desc: 'One random Joker is disabled every hand', c1: '#e11d48', c2: '#4c0519' },
  { id: 'cerulean_bell', name: 'Cerulean Bell', icon: '🔔', minAnte: 8, mult: 2, showdown: true, desc: 'Forces 1 card to always be selected', c1: '#0ea5e9', c2: '#082f49' },
]
export const BOSS_BY_ID = Object.fromEntries(BOSSES.map((b) => [b.id, b]))
export const REGULAR_BOSS_IDS = BOSSES.filter((b) => !b.showdown).map((b) => b.id)
export const SHOWDOWN_IDS = BOSSES.filter((b) => b.showdown).map((b) => b.id)

// ---------------------------------------------------------------------------
// Vouchers
// ---------------------------------------------------------------------------
export const VOUCHERS = {
  overstock: { id: 'overstock', name: 'Overstock', icon: '📦', cost: 10, desc: '+1 card slot available in shop', upgrade: 'overstock_plus' },
  overstock_plus: { id: 'overstock_plus', name: 'Overstock Plus', icon: '🏬', cost: 10, desc: '+1 more card slot available in shop', requires: 'overstock' },
  clearance_sale: { id: 'clearance_sale', name: 'Clearance Sale', icon: '🏷️', cost: 10, desc: 'All cards and packs in shop are 25% off', upgrade: 'liquidation' },
  liquidation: { id: 'liquidation', name: 'Liquidation', icon: '💥', cost: 10, desc: 'All cards and packs in shop are 50% off', requires: 'clearance_sale' },
  reroll_surplus: { id: 'reroll_surplus', name: 'Reroll Surplus', icon: '🎯', cost: 10, desc: 'Rerolls cost $2 less', upgrade: 'reroll_glut' },
  reroll_glut: { id: 'reroll_glut', name: 'Reroll Glut', icon: '🎲', cost: 10, desc: 'Rerolls cost an additional $2 less', requires: 'reroll_surplus' },
  crystal_ball: { id: 'crystal_ball', name: 'Crystal Ball', icon: '🔮', cost: 10, desc: '+1 consumable slot', upgrade: 'omen_globe' },
  omen_globe: { id: 'omen_globe', name: 'Omen Globe', icon: '🌐', cost: 10, desc: 'Spectral cards may appear in any Arcana Pack', requires: 'crystal_ball' },
  telescope: { id: 'telescope', name: 'Telescope', icon: '🔭', cost: 10, desc: 'Celestial Packs always contain the Planet card for your most played poker hand', upgrade: 'observatory' },
  observatory: { id: 'observatory', name: 'Observatory', icon: '🏛️', cost: 10, desc: 'Planet cards in your consumable area give X1.5 Mult for their specified poker hand', requires: 'telescope' },
  grabber: { id: 'grabber', name: 'Grabber', icon: '🤏', cost: 10, desc: '+1 hand per round', upgrade: 'nacho_tong' },
  nacho_tong: { id: 'nacho_tong', name: 'Nacho Tong', icon: '🥄', cost: 10, desc: '+1 more hand per round', requires: 'grabber' },
  wasteful: { id: 'wasteful', name: 'Wasteful', icon: '🗑️', cost: 10, desc: '+1 discard per round', upgrade: 'recyclomancy' },
  recyclomancy: { id: 'recyclomancy', name: 'Recyclomancy', icon: '♻️', cost: 10, desc: '+1 more discard per round', requires: 'wasteful' },
  paint_brush: { id: 'paint_brush', name: 'Paint Brush', icon: '🖌️', cost: 10, desc: '+1 hand size', upgrade: 'palette' },
  palette: { id: 'palette', name: 'Palette', icon: '🎨', cost: 10, desc: '+1 more hand size', requires: 'paint_brush' },
  seed_money: { id: 'seed_money', name: 'Seed Money', icon: '🌱', cost: 10, desc: 'Raise the cap on interest earned each round to $10', upgrade: 'money_tree' },
  money_tree: { id: 'money_tree', name: 'Money Tree', icon: '🌳', cost: 10, desc: 'Raise the cap on interest earned each round to $20', requires: 'seed_money' },
  director_cut: { id: 'director_cut', name: "Director's Cut", icon: '🎬', cost: 10, desc: 'Reroll Boss Blind 1 time per Ante for $10 per roll', upgrade: 'retcon' },
  retcon: { id: 'retcon', name: 'Retcon', icon: '🧵', cost: 10, desc: 'Reroll Boss Blind unlimited times for $10 per roll', requires: 'director_cut' },
  tarot_merchant: { id: 'tarot_merchant', name: 'Tarot Merchant', icon: '🃏', cost: 10, desc: 'Tarot cards appear 2X more frequently in the shop', upgrade: 'tarot_tycoon' },
  tarot_tycoon: { id: 'tarot_tycoon', name: 'Tarot Tycoon', icon: '👑', cost: 10, desc: 'Tarot cards appear 4X more frequently in the shop', requires: 'tarot_merchant' },
  planet_merchant: { id: 'planet_merchant', name: 'Planet Merchant', icon: '🪐', cost: 10, desc: 'Planet cards appear 2X more frequently in the shop', upgrade: 'planet_tycoon' },
  planet_tycoon: { id: 'planet_tycoon', name: 'Planet Tycoon', icon: '🌌', cost: 10, desc: 'Planet cards appear 4X more frequently in the shop', requires: 'planet_merchant' },
  blank: { id: 'blank', name: 'Blank', icon: '⬜', cost: 10, desc: 'Does nothing?' },
  antimatter: { id: 'antimatter', name: 'Antimatter', icon: '⚛️', cost: 10, desc: '+1 Joker Slot', requires: 'blank' },
}
export const VOUCHER_IDS = Object.keys(VOUCHERS)
export const BASE_VOUCHER_IDS = VOUCHER_IDS.filter((id) => !VOUCHERS[id].requires)

// ---------------------------------------------------------------------------
// Tags (earned by skipping Small / Big Blind)
// ---------------------------------------------------------------------------
export const TAGS = {
  uncommon: { id: 'uncommon', name: 'Uncommon Tag', icon: '🃏', minAnte: 1, desc: 'Shop has a free Uncommon Joker' },
  rare: { id: 'rare', name: 'Rare Tag', icon: '💎', minAnte: 1, desc: 'Shop has a free Rare Joker' },
  foil: { id: 'foil', name: 'Foil Tag', icon: '✨', minAnte: 1, desc: 'Next base-edition shop Joker is free and becomes Foil' },
  holographic: { id: 'holographic', name: 'Holographic Tag', icon: '🌈', minAnte: 1, desc: 'Next base-edition shop Joker is free and becomes Holographic' },
  polychrome: { id: 'polychrome', name: 'Polychrome Tag', icon: '🎨', minAnte: 1, desc: 'Next base-edition shop Joker is free and becomes Polychrome' },
  negative: { id: 'negative', name: 'Negative Tag', icon: '🌑', minAnte: 2, desc: 'Next base-edition shop Joker is free and becomes Negative' },
  investment: { id: 'investment', name: 'Investment Tag', icon: '📈', minAnte: 1, desc: 'After defeating the Boss Blind, gain $25' },
  voucher: { id: 'voucher', name: 'Voucher Tag', icon: '🎟️', minAnte: 1, desc: 'Adds one Voucher to the next shop' },
  boss: { id: 'boss', name: 'Boss Tag', icon: '👹', minAnte: 1, desc: 'Rerolls the Boss Blind' },
  charm: { id: 'charm', name: 'Charm Tag', icon: '🔮', minAnte: 1, desc: 'Gives a free Mega Arcana Pack' },
  standard: { id: 'standard', name: 'Standard Tag', icon: '🂠', minAnte: 2, desc: 'Gives a free Mega Standard Pack' },
  meteor: { id: 'meteor', name: 'Meteor Tag', icon: '☄️', minAnte: 2, desc: 'Gives a free Mega Celestial Pack' },
  buffoon: { id: 'buffoon', name: 'Buffoon Tag', icon: '🤹', minAnte: 2, desc: 'Gives a free Mega Buffoon Pack' },
  ethereal: { id: 'ethereal', name: 'Ethereal Tag', icon: '👻', minAnte: 2, desc: 'Gives a free Spectral Pack' },
  handy: { id: 'handy', name: 'Handy Tag', icon: '🤲', minAnte: 2, desc: 'Gives $1 per played hand this run' },
  garbage: { id: 'garbage', name: 'Garbage Tag', icon: '🗑️', minAnte: 2, desc: 'Gives $1 per unused discard this run' },
  speed: { id: 'speed', name: 'Speed Tag', icon: '⚡', minAnte: 1, desc: 'Gives $5 per skipped Blind this run' },
  orbital: { id: 'orbital', name: 'Orbital Tag', icon: '🪐', minAnte: 2, desc: 'Upgrade a random poker hand by 3 levels' },
  economy: { id: 'economy', name: 'Economy Tag', icon: '💰', minAnte: 1, desc: 'Doubles your money (max +$40)' },
  coupon: { id: 'coupon', name: 'Coupon Tag', icon: '🏷️', minAnte: 1, desc: 'Initial cards and booster packs in the next shop are free' },
  d6: { id: 'd6', name: 'D6 Tag', icon: '🎲', minAnte: 1, desc: 'Rerolls in the next shop start at $0' },
}
export const TAG_IDS = Object.keys(TAGS)

// ---------------------------------------------------------------------------
// Decks
// ---------------------------------------------------------------------------
export const DECKS = {
  red: {
    id: 'red', name: 'Red Deck', icon: '🔴', c1: '#ef4444', c2: '#7f1d1d',
    desc: '+1 discard every round', bonus: 'Start with 4 hands and 4 discards.',
  },
  blue: {
    id: 'blue', name: 'Blue Deck', icon: '🔵', c1: '#3b82f6', c2: '#1e3a8a',
    desc: '+1 hand every round', bonus: 'Start with 5 hands and 3 discards.',
  },
  yellow: {
    id: 'yellow', name: 'Yellow Deck', icon: '🟡', c1: '#eab308', c2: '#713f12',
    desc: 'Start with an extra $10', bonus: 'Start each run with $14.',
  },
  checkered: {
    id: 'checkered', name: 'Checkered Deck', icon: '🏁', c1: '#f8fafc', c2: '#0f172a',
    desc: 'Start with 26 Spades and 26 Hearts', bonus: 'Flushes are easier to find. 4 hands, 3 discards.',
  },
  black: {
    id: 'black', name: 'Black Deck', icon: '⚫', c1: '#475569', c2: '#020617',
    desc: '+1 Joker slot, -1 hand every round', bonus: 'Start with 3 hands, 3 discards and 6 Joker slots.',
  },
}
export const DECK_IDS = Object.keys(DECKS)

// ---------------------------------------------------------------------------
// Booster packs
// ---------------------------------------------------------------------------
export const PACK_TYPES = {
  arcana: {
    id: 'arcana', name: 'Arcana Pack', short: 'ARCANA', icon: '🔮', c1: '#7c3aed', c2: '#2e1065', accent: '#c4b5fd',
    blurb: 'Choose Tarot cards to use right now', kind: 'consumable', consumable: 'tarot',
    counts: { normal: 3, jumbo: 5, mega: 5 }, picks: { normal: 1, jumbo: 1, mega: 2 },
  },
  celestial: {
    id: 'celestial', name: 'Celestial Pack', short: 'CELESTIAL', icon: '🪐', c1: '#0284c7', c2: '#082f49', accent: '#7dd3fc',
    blurb: 'Choose Planet cards to level up your poker hands', kind: 'consumable', consumable: 'planet',
    counts: { normal: 3, jumbo: 5, mega: 5 }, picks: { normal: 1, jumbo: 1, mega: 2 },
  },
  standard: {
    id: 'standard', name: 'Standard Pack', short: 'STANDARD', icon: '🂠', c1: '#2563eb', c2: '#172554', accent: '#93c5fd',
    blurb: 'Choose playing cards to add to your deck', kind: 'standard',
    counts: { normal: 3, jumbo: 5, mega: 5 }, picks: { normal: 1, jumbo: 1, mega: 2 },
  },
  buffoon: {
    id: 'buffoon', name: 'Buffoon Pack', short: 'BUFFOON', icon: '🤹', c1: '#dc2626', c2: '#450a0a', accent: '#fca5a5',
    blurb: 'Choose a Joker to help your build', kind: 'buffoon',
    counts: { normal: 2, jumbo: 4, mega: 4 }, picks: { normal: 1, jumbo: 1, mega: 2 },
  },
  spectral: {
    id: 'spectral', name: 'Spectral Pack', short: 'SPECTRAL', icon: '👻', c1: '#0d9488', c2: '#042f2e', accent: '#5eead4',
    blurb: 'Choose strange Spectral cards with wild effects', kind: 'consumable', consumable: 'spectral',
    counts: { normal: 2, jumbo: 4, mega: 4 }, picks: { normal: 1, jumbo: 1, mega: 2 },
  },
}
export const PACK_SIZE_INFO = {
  normal: { name: 'Normal', cost: 4 },
  jumbo: { name: 'Jumbo', cost: 6 },
  mega: { name: 'Mega', cost: 8 },
}
export const PACK_TYPE_IDS = Object.keys(PACK_TYPES)
export const CONSUMABLE_SELL = { tarot: 1, planet: 1, spectral: 2 }
export const CONSUMABLE_COST = { tarot: 3, planet: 3, spectral: 4 }

export const SPEEDS = [1, 2, 4]

export const APP_CREDITS = {
  creator: 'LocalThunk',
  publisher: 'Playstack',
  official: 'https://www.playbalatro.com/',
  wiki: 'https://balatrowiki.org/',
}
