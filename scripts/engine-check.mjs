// Engine verification: rules, scoring, bosses, consumables, shop, packs, tags.
// Run with: bun scripts/engine-check.mjs
import assert from 'node:assert/strict'
import * as G from '../src/game/index.js'
import * as D from '../src/data.js'

let passed = 0
const failures = []
function test(name, fn) {
  try { fn(); passed += 1 } catch (e) { failures.push({ name, err: e }); console.error('FAIL:', name, '\n  ', e.message) }
}
const SUIT = { s: 'spades', h: 'hearts', c: 'clubs', d: 'diamonds' }
const RANK = { J: 11, Q: 12, K: 13, A: 14 }
function parse(spec) {
  if (typeof spec !== 'string') return spec
  const m = spec.match(/^(10|[2-9JQKA])([shcd])$/)
  if (!m) throw new Error('bad card ' + spec)
  return { rank: RANK[m[1]] || Number(m[1]), suit: SUIT[m[2]] }
}
function addHand(run, specs) {
  const ids = specs.map((spec) => {
    const { rank, suit, enhancement = null, edition = 'base', seal = null, permChips = 0 } = parse(spec)
    const id = G.makeCard(run, rank, suit, { enhancement, edition, seal, permChips })
    run.hand.push(id)
    return id
  })
  return ids
}
function addJoker(run, id, edition = 'base') {
  const j = G.makeJoker(run, id, edition)
  run.jokers.push(j)
  return j
}
function addConsumable(run, kind, id) {
  const item = { uid: G.newUid(run, 'c'), kind, id }
  run.consumables.push(item)
  return item
}
function fresh(opts = {}) {
  const run = G.newRun(opts.deck || 'red', opts.seed ?? 42)
  run.phase = 'playing'
  run.blind = { type: 'small', bossId: null, name: 'Test Blind', target: opts.target ?? 999999, reward: 3, index: 0, showdown: false }
  run.round = { handsPlayed: 0, playedHands: [], firstHandType: null, firstDiscardDone: false, discardsUsed: 0 }
  run.hand = []; run.selected = []; run.drawPile = Object.keys(run.cards); run.discardPile = []; run.played = []
  run.roundScore = 0; run.handsLeft = opts.hands ?? 4; run.discardsLeft = opts.discards ?? 4
  run.handsMax = run.handsLeft; run.discardsMax = run.discardsLeft
  run.blindIndex = 0; run.jokers = []; run.consumables = []
  return run
}
function setBoss(run, id) {
  run.blind.bossId = id
  run.blind.type = 'boss'
  run.blind.name = D.BOSS_BY_ID[id].name
}
function playRig(run, ids) {
  run.selected = [...ids]
  return G.playHand(run)
}

// ---------------------------------------------------------------------------
// Hand evaluation
// ---------------------------------------------------------------------------
test('royal flush evaluation', () => {
  const run = fresh()
  const ids = addHand(run, ['10s', 'Js', 'Qs', 'Ks', 'As'])
  const ev = G.evaluateHand(run, ids)
  assert.equal(ev.handId, 'straight_flush'); assert.equal(ev.displayName, 'Royal Flush'); assert.equal(ev.royal, true)
})
test('wheel straight A-2-3-4-5', () => {
  const run = fresh()
  const ev = G.evaluateHand(run, addHand(run, ['As', '2h', '3c', '4d', '5s']))
  assert.equal(ev.handId, 'straight'); assert.equal(ev.scoringIds.length, 5)
})
test('two pair, trips, full house, four of a kind, five of a kind', () => {
  let run = fresh(); let ev = G.evaluateHand(run, addHand(run, ['Ah', 'Ad', 'Kc', 'Ks', 'Qd']))
  assert.equal(ev.handId, 'two_pair'); assert.equal(ev.scoringIds.length, 4)
  run = fresh(); ev = G.evaluateHand(run, addHand(run, ['7s', '7h', '7d', '2c', '4c']))
  assert.equal(ev.handId, 'three_kind'); assert.equal(ev.scoringIds.length, 3)
  run = fresh(); ev = G.evaluateHand(run, addHand(run, ['7s', '7h', '7d', '4c', '4d']))
  assert.equal(ev.handId, 'full_house'); assert.equal(ev.scoringIds.length, 5)
  run = fresh(); ev = G.evaluateHand(run, addHand(run, ['7s', '7h', '7d', '7c', '4d']))
  assert.equal(ev.handId, 'four_kind'); assert.equal(ev.scoringIds.length, 4)
  run = fresh(); ev = G.evaluateHand(run, addHand(run, ['7s', '7h', '7d', '7c', '7s']))
  assert.equal(ev.handId, 'five_kind'); assert.equal(ev.scoringIds.length, 5)
})
test('secret hands: flush house and flush five', () => {
  let run = fresh(); let ev = G.evaluateHand(run, addHand(run, ['7s', '7s', '7s', '4s', '4s']))
  assert.equal(ev.handId, 'flush_house')
  run = fresh(); ev = G.evaluateHand(run, addHand(run, ['7s', '7h', '7c', '7d', '7s']))
  assert.equal(ev.handId, 'five_kind')
  // Duplicated cards (from Cryptid / Death / DNA) can form Flush Five.
  run = fresh(); ev = G.evaluateHand(run, addHand(run, ['7s', '7s', '7s', '7s', '7s']))
  assert.equal(ev.handId, 'flush_five')
})
test('Four Fingers makes 4-card flushes and straight flushes', () => {
  const run = fresh()
  const ids = addHand(run, ['2s', '3s', '4s', '5s', 'Kh'])
  assert.equal(G.evaluateHand(run, ids).handId, 'high_card')
  addJoker(run, 'four_fingers')
  const ev = G.evaluateHand(run, ids)
  assert.equal(ev.handId, 'straight_flush'); assert.equal(ev.contains.flush, true); assert.equal(ev.contains.straight, true)
})
test('Shortcut allows gaps of 1 or 2', () => {
  const run = fresh()
  const ids = addHand(run, ['10s', '8h', '6c', '5d', '3s'])
  assert.equal(G.evaluateHand(run, ids).handId, 'high_card')
  addJoker(run, 'shortcut')
  assert.equal(G.evaluateHand(run, ids).handId, 'straight')
})
test('Smeared Joker merges red suits', () => {
  const run = fresh()
  const ids = addHand(run, ['Ah', 'Kh', 'Qd', 'Jd', '9d'])
  assert.equal(G.evaluateHand(run, ids).handId, 'high_card')
  addJoker(run, 'smeared_joker')
  assert.equal(G.evaluateHand(run, ids).handId, 'flush')
})
test('Stone cards add 50 chips and ignore debuffs', () => {
  const run = fresh()
  const ids = addHand(run, ['10s', '10h', { rank: 5, suit: 'clubs', enhancement: 'stone' }])
  const res = playRig(run, ids)
  assert.equal(res.handId, 'pair'); assert.equal(res.finalChips, 80); assert.equal(res.finalMult, 2); assert.equal(res.score, 160)
})

// ---------------------------------------------------------------------------
// Scoring and Jokers
// ---------------------------------------------------------------------------
test('base pair scores 60', () => {
  const run = fresh(); const ids = addHand(run, ['10c', '10d'])
  const res = playRig(run, ids)
  assert.equal(res.finalChips, 30); assert.equal(res.finalMult, 2); assert.equal(res.score, 60)
})
test('Joker adds +4 Mult', () => {
  const run = fresh(); addJoker(run, 'joker'); const ids = addHand(run, ['10c', '10d'])
  assert.equal(playRig(run, ids).score, 180)
})
test('Glass X2 applies before Greedy +3', () => {
  const run = fresh(); addJoker(run, 'greedy_joker')
  const ids = addHand(run, ['10c', { rank: 10, suit: 'diamonds', enhancement: 'glass' }])
  const res = playRig(run, ids)
  assert.equal(res.score, 210, `got ${res.score}`)
})
test('Jolly Joker triggers on Three of a Kind, Mad Joker triggers on Full House', () => {
  let run = fresh(); addJoker(run, 'jolly_joker'); let ids = addHand(run, ['7s', '7h', '7d'])
  assert.equal(playRig(run, ids).score, 561)
  run = fresh(); addJoker(run, 'mad_joker'); ids = addHand(run, ['7s', '7h', '7d', '4c', '4d'])
  assert.equal(playRig(run, ids).score, 966)
})
test('Hanging Chad retriggers first card and Photograph on each trigger', () => {
  const run = fresh(); addJoker(run, 'hanging_chad'); addJoker(run, 'photograph')
  const ids = addHand(run, ['Ks', 'Kh', '5d'])
  const res = playRig(run, ids)
  assert.equal(res.finalChips, 50); assert.equal(res.finalMult, 16); assert.equal(res.score, 800)
})
test('Steel held in hand with Mime', () => {
  const run = fresh(); addJoker(run, 'mime')
  const ids = addHand(run, ['10c', '10d', { rank: 14, suit: 'clubs', enhancement: 'steel' }])
  const res = playRig(run, ids.slice(0, 2))
  assert.equal(res.finalChips, 30); assert.equal(res.finalMult, 4.5); assert.equal(res.score, 135)
})
test('Blueprint, Blueprint chains and Brainstorm', () => {
  let run = fresh(); addJoker(run, 'blueprint'); addJoker(run, 'joker'); let ids = addHand(run, ['10c', '10d'])
  assert.equal(playRig(run, ids).score, 300)
  run = fresh(); addJoker(run, 'blueprint'); addJoker(run, 'blueprint'); addJoker(run, 'joker'); ids = addHand(run, ['10c', '10d'])
  assert.equal(playRig(run, ids).score, 420)
  run = fresh(); addJoker(run, 'joker'); addJoker(run, 'brainstorm'); ids = addHand(run, ['10c', '10d'])
  assert.equal(playRig(run, ids).score, 300)
})
test('Blueprint with no target still applies its own edition', () => {
  const run = fresh(); addJoker(run, 'blueprint', 'foil'); const ids = addHand(run, ['10c', '10d'])
  const res = playRig(run, ids)
  assert.equal(res.finalChips, 80); assert.equal(res.score, 160)
})
test('Observatory voucher X1.5 for matching held Planet', () => {
  const run = fresh(); run.vouchers.push('observatory')
  const pid = G.planetForHand('pair'); assert.ok(pid)
  run.consumables.push({ uid: 'cx', kind: 'planet', id: pid })
  const ids = addHand(run, ['10c', '10d'])
  const res = playRig(run, ids)
  assert.equal(res.finalMult, 3); assert.equal(res.score, 90)
})
test('Vampire absorbs Bonus card and gains X1.1', () => {
  const run = fresh(); addJoker(run, 'vampire')
  const ids = addHand(run, [{ rank: 10, suit: 'clubs', enhancement: 'bonus' }, '10d'])
  const res = playRig(run, ids)
  assert.equal(res.finalChips, 60); assert.equal(res.finalMult, 2.2); assert.equal(res.score, 132)
  assert.equal(run.cards[ids[0]].enhancement, null)
})
test('Joker Stencil counts empty slots including itself', () => {
  const run = fresh(); addJoker(run, 'joker_stencil'); const ids = addHand(run, ['10c', '10d'])
  const res = playRig(run, ids)
  assert.equal(res.finalMult, 10); assert.equal(res.score, 300)
})
test('The Flint halves base chips and mult, rounding up', () => {
  const run = fresh(); setBoss(run, 'flint'); const ids = addHand(run, ['10c', '10d'])
  const res = playRig(run, ids)
  assert.equal(res.finalChips, 25); assert.equal(res.finalMult, 1); assert.equal(res.score, 25)
})
test('The Arm lowers hand level before scoring', () => {
  const run = fresh(); setBoss(run, 'arm'); run.handLevels.pair = 3
  const lvl2 = G.getHandBase(run, 'pair', 2)
  const ids = addHand(run, ['10c', '10d'])
  const res = playRig(run, ids)
  assert.equal(run.handLevels.pair, 2); assert.equal(res.level, 2)
  assert.equal(res.finalChips, lvl2.chips + 20); assert.equal(res.finalMult, lvl2.mult)
})

// ---------------------------------------------------------------------------
// Boss restrictions & effects
// ---------------------------------------------------------------------------
test('The Psychic blocks hands with fewer than 5 cards', () => {
  const run = fresh(); setBoss(run, 'psychic'); const ids = addHand(run, ['10c', '10d', '5s', '6h'])
  const res = playRig(run, ids)
  assert.equal(res.valid, false); assert.equal(res.score, 0); assert.equal(res.finalChips, 0); assert.equal(run.roundScore, 0)
})
test('The Eye forbids repeating a hand in the same round', () => {
  const run = fresh(); setBoss(run, 'eye')
  let res = playRig(run, addHand(run, ['10c', '10d']))
  assert.equal(res.valid, true)
  run.hand = []
  res = playRig(run, addHand(run, ['7c', '7d']))
  assert.equal(res.valid, false); assert.equal(res.score, 0)
})
test('The Mouth allows only the first hand type', () => {
  const run = fresh(); setBoss(run, 'mouth')
  let res = playRig(run, addHand(run, ['10c', '10d']))
  assert.equal(res.valid, true)
  run.hand = []
  res = playRig(run, addHand(run, ['2c', '5d', '9h', 'Jc']))
  assert.equal(res.handId, 'high_card'); assert.equal(res.valid, false)
})
test('The Tooth can create debt', () => {
  const run = fresh(); setBoss(run, 'tooth'); run.money = 1
  playRig(run, addHand(run, ['10c', '10d']))
  assert.equal(run.money, -1)
})
test('The Ox wipes money when the most played hand is played', () => {
  const run = fresh(); setBoss(run, 'ox'); run.handPlayed.pair = 5; run.anteStartMostPlayed = 'pair'; run.money = 20
  playRig(run, addHand(run, ['10c', '10d']))
  assert.equal(run.money, 0)
})
test('The Hook discards 2 cards then draws back to hand size', () => {
  const run = fresh(); setBoss(run, 'hook')
  const ids = addHand(run, ['2c', '4d', '6h'])
  const res = playRig(run, [ids[0]])
  assert.equal(res.outcome, 'continue'); assert.equal(run.hand.length, 8); assert.equal(run.discardPile.length, 3)
  assert.ok(res.events.some((e) => e.type === 'note' && /Hook/.test(e.text)))
})
test('Start-of-blind bosses: Needle, Water, Crimson Heart, Amber Acorn', () => {
  let run = G.newRun('red', 7); run.anteBlinds[2].bossId = 'needle'; run.blindIndex = 2
  assert.equal(G.startBlind(run).ok, true); assert.equal(run.handsLeft, 1)
  run = G.newRun('red', 7); run.anteBlinds[2].bossId = 'water'; run.blindIndex = 2
  G.startBlind(run); assert.equal(run.discardsLeft, 0)
  run = G.newRun('red', 7); addJoker(run, 'joker'); addJoker(run, 'greedy_joker'); run.anteBlinds[2].bossId = 'crimson_heart'; run.blindIndex = 2
  G.startBlind(run); assert.equal(run.jokers.filter((j) => j.disabled).length, 1)
  run = G.newRun('red', 7); addJoker(run, 'joker'); addJoker(run, 'greedy_joker'); run.anteBlinds[2].bossId = 'amber_acorn'; run.blindIndex = 2
  G.startBlind(run); assert.ok(run.jokers.every((j) => j.flipped))
})
test('Cerulean Bell forces and locks one selected card, and re-forces after play', () => {
  const run = G.newRun('red', 7); run.anteBlinds[2].bossId = 'cerulean_bell'; run.blindIndex = 2
  G.startBlind(run)
  assert.ok(run.forcedCard); assert.deepEqual(run.selected, [run.forcedCard])
  assert.equal(G.toggleSelected(run, run.forcedCard).ok, false)
  const others = run.hand.filter((id) => id !== run.forcedCard).slice(0, 4)
  for (const id of others) G.toggleSelected(run, id)
  const res = G.playHand(run)
  assert.equal(res.outcome, 'continue'); assert.ok(run.forcedCard); assert.deepEqual(run.selected, [run.forcedCard])
})
test('Verdant Leaf debuffs all cards until a Joker is sold', () => {
  const run = G.newRun('red', 7); const j = addJoker(run, 'joker'); run.anteBlinds[2].bossId = 'verdant_leaf'; run.blindIndex = 2
  G.startBlind(run)
  const c = run.cards[run.hand[0]]
  assert.equal(G.cardDebuffed(run, c), true)
  assert.equal(G.sellJoker(run, j.uid).ok, true)
  assert.equal(G.cardDebuffed(run, c), false)
})

// ---------------------------------------------------------------------------
// Consumables
// ---------------------------------------------------------------------------
test('Planet upgrades a hand, then The Fool copies it', () => {
  const run = fresh(); addHand(run, ['2c'])
  addConsumable(run, 'planet', 'pluto')
  let res = G.useConsumable(run, run.consumables[0].uid)
  assert.equal(res.ok, true); assert.equal(run.handLevels.high_card, 2); assert.equal(run.consumables.length, 0)
  addConsumable(run, 'tarot', 'fool')
  res = G.useConsumable(run, run.consumables[0].uid)
  assert.equal(res.ok, true); assert.equal(run.consumables.length, 1)
  assert.equal(run.consumables[0].kind, 'planet'); assert.equal(run.consumables[0].id, 'pluto')
  assert.equal(run.stats.tarotsUsed, 1)
})
test('The Fool cannot be used before any Tarot or Planet', () => {
  const run = fresh(); addConsumable(run, 'tarot', 'fool')
  assert.equal(G.useConsumable(run, run.consumables[0].uid).ok, false)
})
test('Strength turns Ace into 2 and leaves Stone alone', () => {
  const run = fresh(); const ids = addHand(run, ['As', { rank: 5, suit: 'hearts', enhancement: 'stone' }])
  addConsumable(run, 'tarot', 'strength'); run.selected = ids
  assert.equal(G.useConsumable(run, run.consumables[0].uid).ok, true)
  assert.equal(run.cards[ids[0]].rank, 2); assert.equal(run.cards[ids[1]].enhancement, 'stone')
})
test('Death copies the right card onto the left', () => {
  const run = fresh(); const ids = addHand(run, ['2c', '3d']); run.selected = ids
  addConsumable(run, 'tarot', 'death')
  assert.equal(G.useConsumable(run, run.consumables[0].uid).ok, true)
  assert.equal(run.cards[ids[0]].rank, 3); assert.equal(run.cards[ids[0]].suit, 'diamonds'); assert.equal(run.cards[ids[1]].rank, 3)
})
test('The Hanged Man destroys selected cards', () => {
  const run = fresh()
  const ids = addHand(run, ['2c', '3d']); run.selected = ids
  const before = Object.keys(run.cards).length
  addConsumable(run, 'tarot', 'hanged_man')
  assert.equal(G.useConsumable(run, run.consumables[0].uid).ok, true)
  assert.equal(Object.keys(run.cards).length, before - 2); assert.equal(run.hand.length, 0)
})
test('High Priestess and Emperor respect consumable slot room', () => {
  let run = fresh()
  const hp = addConsumable(run, 'tarot', 'high_priestess'); addConsumable(run, 'tarot', 'hermit')
  assert.equal(G.useConsumable(run, hp.uid).ok, true)
  assert.equal(run.consumables.length, 2); assert.equal(run.consumables.filter((c) => c.kind === 'planet').length, 1)
  run = fresh()
  run.consumables = [{ uid: 'e1', kind: 'tarot', id: 'emperor' }, { uid: 'h1', kind: 'tarot', id: 'hermit' }]
  const res = G.useConsumable(run, 'e1')
  assert.equal(res.ok, true); assert.match(res.message, /created/)
  assert.equal(run.consumables.length, 2); assert.equal(run.consumables.filter((c) => c.kind === 'tarot').length, 2)
})
test('Cryptid adds 2 copies; Ouija changes ranks and lowers hand size', () => {
  let run = fresh(); const ids = addHand(run, ['5h']); run.selected = ids
  addConsumable(run, 'spectral', 'cryptid')
  const before = Object.keys(run.cards).length
  assert.equal(G.useConsumable(run, run.consumables[0].uid).ok, true)
  assert.equal(run.hand.length, 3); assert.equal(Object.keys(run.cards).length, before + 2)
  run = fresh(); addHand(run, ['5h', '9c', 'Kd']); addConsumable(run, 'spectral', 'ouija')
  assert.equal(G.useConsumable(run, run.consumables[0].uid).ok, true)
  const ranks = new Set(run.hand.map((id) => run.cards[id].rank))
  assert.equal(ranks.size, 1); assert.equal(run.handSizePenalty, 1); assert.equal(G.getHandSize(run), 7)
})
test('Black Hole upgrades every hand; Judgement adds a Joker', () => {
  const run = fresh(); addConsumable(run, 'spectral', 'black_hole')
  assert.equal(G.useConsumable(run, run.consumables[0].uid).ok, true)
  for (const h of D.HANDS) assert.equal(run.handLevels[h.id], 2)
  addConsumable(run, 'tarot', 'judgement')
  assert.equal(G.useConsumable(run, run.consumables[0].uid).ok, true)
  assert.equal(run.jokers.length, 1)
})

// ---------------------------------------------------------------------------
// Shop, packs, tags
// ---------------------------------------------------------------------------
function winToCashout() {
  const run = fresh({ target: 1 }); run.money = 10
  const res = playRig(run, addHand(run, ['10c', '10d']))
  assert.equal(res.outcome, 'win')
  return run
}
test('Win -> cashout -> shop transitions and payouts', () => {
  const run = winToCashout()
  assert.equal(run.phase, 'cashout')
  assert.equal(run.money, 10 + run.cashout.total)
  assert.ok(run.cashout.rows.some((r) => r.kind === 'interest' && r.amount === 2))
  assert.equal(G.enterShop(run).ok, true)
  assert.equal(run.phase, 'shop'); assert.equal(run.shop.cards.length, 2); assert.equal(run.shop.packs.length, 2)
  assert.ok(run.voucherOffers.length >= 1)
  assert.equal(G.nextRoundFromShop(run).ok, true); assert.equal(run.phase, 'blind-select'); assert.equal(run.shop, null)
})
test('Buying Jokers and consumables, plus slot limits', () => {
  const run = winToCashout(); G.enterShop(run); run.money = 20
  run.shop.cards[0] = { kind: 'joker', id: 'joker', edition: 'base', basePrice: 2, free: false }
  run.shop.cards[1] = { kind: 'consumable', consumableKind: 'planet', id: 'pluto', basePrice: 3, free: false }
  assert.equal(G.buyShopCard(run, 0).ok, true); assert.equal(run.jokers.length, 1); assert.equal(run.money, 18); assert.equal(run.shop.cards[0], null)
  assert.equal(G.buyShopCard(run, 0).ok, false)
  assert.equal(G.buyShopCard(run, 1).ok, true); assert.equal(run.consumables.length, 1); assert.equal(run.money, 15)
  run.shop.cards[1] = { kind: 'consumable', consumableKind: 'planet', id: 'pluto', basePrice: 3, free: false }
  assert.equal(G.buyShopCard(run, 1).ok, true); assert.equal(run.consumables.length, 2)
  run.shop.cards[1] = { kind: 'consumable', consumableKind: 'planet', id: 'pluto', basePrice: 3, free: false }
  assert.equal(G.buyShopCard(run, 1).ok, false)
})
test('Reroll costs $5, then $6, prices round half-down with vouchers', () => {
  const run = winToCashout(); G.enterShop(run); run.money = 30
  const c0 = G.currentRerollCost(run); assert.equal(c0, 5)
  assert.equal(G.rerollShop(run).ok, true); assert.equal(run.money, 25); assert.equal(G.currentRerollCost(run), 6)
  assert.equal(run.shop.cards.length, 2); assert.ok(run.shop.cards.every(Boolean))
  run.vouchers.push('clearance_sale')
  assert.equal(G.offerPrice(run, { basePrice: 4, free: false }), 3)
  assert.equal(G.offerPrice(run, { basePrice: 10, free: false }), 7)
  run.vouchers.push('liquidation')
  assert.equal(G.offerPrice(run, { basePrice: 4, free: false }), 2)
  assert.equal(G.voucherPrice(run, 'overstock'), 5)
})
test('Overstock voucher restocks and adds a third card slot', () => {
  const run = winToCashout(); G.enterShop(run); run.money = 20; run.voucherOffers = ['overstock']
  assert.equal(G.buyVoucher(run, 0).ok, true)
  assert.ok(run.vouchers.includes('overstock')); assert.equal(run.shop.cards.length, 3); assert.ok(run.shop.cards.every(Boolean))
  assert.equal(run.money, 10); assert.equal(G.voucherPrice(run, 'overstock_plus'), 10)
})
test('Opening an Arcana pack and taking The Hermit twice', () => {
  const run = winToCashout(); G.enterShop(run); run.money = 20
  run.shop.packs[0] = { type: 'arcana', size: 'normal', basePrice: 4, free: false }
  assert.equal(G.buyPack(run, 0).ok, true)
  assert.equal(run.phase, 'pack'); assert.equal(run.pack.picksLeft, 1); assert.equal(run.pack.options.length, 3); assert.equal(run.money, 16)
  run.pack.options[0] = { kind: 'consumable', consumableKind: 'tarot', id: 'hermit', taken: false }
  const res = G.usePackOption(run, 0)
  assert.equal(res.ok, true); assert.equal(res.closed, true); assert.equal(run.phase, 'shop'); assert.equal(run.pack, null); assert.equal(run.money, 32)
})
test('Buffoon mega pack takes 2 Jokers, respects Joker slots', () => {
  const run = winToCashout(); G.enterShop(run); G.openPack(run, 'buffoon', 'mega', { source: 'shop' })
  assert.equal(run.pack.options.length, 4); assert.equal(run.pack.picksLeft, 2)
  run.pack.options[0] = { kind: 'joker', id: 'joker', edition: 'base', taken: false }
  run.pack.options[1] = { kind: 'joker', id: 'greedy_joker', edition: 'base', taken: false }
  assert.equal(G.usePackOption(run, 0).ok, true); assert.equal(run.phase, 'pack'); assert.equal(run.jokers.length, 1)
  assert.equal(G.usePackOption(run, 1).ok, true); assert.equal(run.phase, 'shop'); assert.equal(run.jokers.length, 2); assert.equal(run.jokers[1].id, 'greedy_joker')
  // Full slots reject a Joker pick.
  run.jokers = []
  for (let i = 0; i < 5; i++) addJoker(run, 'joker')
  G.openPack(run, 'buffoon', 'normal', { source: 'shop' })
  run.pack.options[0] = { kind: 'joker', id: 'joker', edition: 'base', taken: false }
  const rej = G.usePackOption(run, 0)
  assert.equal(rej.ok, false); assert.equal(run.pack.picksLeft, 1); assert.equal(G.closePack(run).ok, true); assert.equal(run.phase, 'shop')
})
test('Standard pack adds the card and enhancements to the deck', () => {
  const run = winToCashout(); G.enterShop(run)
  G.openPack(run, 'standard', 'normal', { source: 'shop' })
  const before = Object.keys(run.cards).length
  run.pack.options[0] = { kind: 'standard', card: { rank: 14, suit: 'spades', enhancement: 'glass', edition: 'polychrome', seal: 'red', permChips: 0 }, taken: false }
  run.pack.picksLeft = 1; run.pack.totalPicks = 1
  assert.equal(G.usePackOption(run, 0).ok, true)
  assert.equal(Object.keys(run.cards).length, before + 1); assert.equal(run.phase, 'shop')
  const added = Object.values(run.cards).find((c) => c.rank === 14 && c.suit === 'spades' && c.id.startsWith('c') && Number(c.id.slice(1)) > 100)
  assert.ok(Object.values(run.cards).some((c) => c.enhancement === 'glass' && c.seal === 'red' && c.edition === 'polychrome' && c.rank === 14))
  void added
})
test('Arcana pack with full consumable slots rejects Emperor', () => {
  const run = winToCashout(); G.enterShop(run)
  addConsumable(run, 'tarot', 'hermit'); addConsumable(run, 'tarot', 'star')
  G.openPack(run, 'arcana', 'normal', { source: 'shop' })
  run.pack.options[0] = { kind: 'consumable', consumableKind: 'tarot', id: 'emperor', taken: false }
  const res = G.usePackOption(run, 0)
  assert.equal(res.ok, false); assert.equal(run.pack.picksLeft, 1); assert.equal(G.closePack(run).ok, true)
})
test('Skipping blinds: Speed Tag, D6 + Negative Tags, Voucher Tag, Charm Tag pack', () => {
  let run = G.newRun('red', 3); run.anteBlinds[0].tag = 'speed'; const m0 = run.money
  let res = G.skipBlind(run)
  assert.equal(res.ok, true); assert.equal(run.money, m0 + 5); assert.equal(run.blindIndex, 1); assert.ok(run.tags.includes('speed'))
  assert.equal(G.skipBlind(run).ok, true); assert.equal(run.blindIndex, 2); assert.equal(G.skipBlind(run).ok, false)
  run = G.newRun('red', 4); run.anteBlinds[0].tag = 'd6'; G.skipBlind(run); run.phase = 'cashout'; G.enterShop(run)
  assert.equal(G.rerollShop(run).cost, 0); assert.equal(G.rerollShop(run).cost, 1)
  run = G.newRun('red', 5); run.anteBlinds[0].tag = 'negative'; G.skipBlind(run); run.phase = 'cashout'; G.enterShop(run)
  assert.equal(run.shop.cards[0].kind, 'joker'); assert.equal(run.shop.cards[0].edition, 'negative'); assert.equal(run.shop.cards[0].free, true)
  run = G.newRun('red', 6); const v0 = run.voucherOffers.length; run.anteBlinds[0].tag = 'voucher'; G.skipBlind(run); run.phase = 'cashout'; G.enterShop(run)
  assert.equal(run.voucherOffers.length, v0 + 1)
  run = G.newRun('red', 8); run.anteBlinds[0].tag = 'charm'; G.skipBlind(run)
  assert.equal(run.phase, 'pack'); assert.equal(run.pack.type, 'arcana'); assert.equal(run.pack.size, 'mega'); assert.equal(run.pack.returnTo, 'blind-select')
  assert.equal(G.closePack(run).ok, true); assert.equal(run.phase, 'blind-select'); assert.equal(run.blindIndex, 1)
})
test('Reroll Surplus and D6 affect reroll pricing', () => {
  const run = winToCashout(); G.enterShop(run); run.shop.rerollBase = 3
  assert.equal(G.currentRerollCost(run), 3)
  run.voucherOffers = ['reroll_glut']; run.money = 50
  assert.equal(G.buyVoucher(run, 0).ok, true); assert.equal(run.shop.rerollBase, 1)
})
test('Victory at Ante 8 boss, continue endless into Ante 9', () => {
  const run = G.newRun('red', 99)
  run.ante = 8; run.blindIndex = 2; run.anteBlinds[2].bossId = 'amber_acorn'; run.voucherOffers = []
  assert.equal(G.startBlind(run).ok, true)
  assert.equal(run.blind.showdown, true)
  run.roundScore = run.blind.target - 1
  run.hand = []; run.selected = []
  const res = playRig(run, addHand(run, ['10c', '10d']))
  assert.equal(res.outcome, 'win'); assert.equal(run.phase, 'victory'); assert.equal(run.won, true)
  assert.equal(G.continueEndless(run).ok, true); assert.equal(run.ante, 9); assert.equal(run.phase, 'cashout')
  assert.equal(G.enterShop(run).ok, true); assert.equal(G.nextRoundFromShop(run).ok, true); assert.equal(run.phase, 'blind-select')
})
test('Arcana pack deals a hand from the deck; targeted Tarot works and hand restores', () => {
  const run = winToCashout(); G.enterShop(run)
  const handBefore = [...run.hand]
  G.openPack(run, 'arcana', 'normal', { source: 'shop' })
  assert.equal(run.hand.length, G.getHandSize(run))
  run.pack.options[0] = { kind: 'consumable', consumableKind: 'tarot', id: 'chariot', taken: false }
  run.selected = [run.hand[0]]
  const res = G.usePackOption(run, 0)
  assert.equal(res.ok, true); assert.equal(res.closed, true); assert.equal(run.phase, 'shop')
  assert.ok(Object.values(run.cards).some((c) => c.enhancement === 'steel'))
  assert.deepEqual(run.hand, handBefore)
  G.openPack(run, 'standard', 'normal', { source: 'shop' })
  assert.deepEqual(run.hand, handBefore)
  assert.equal(G.closePack(run).ok, true)
})

test('Gold Card payouts count toward interest, Golden Joker does not', () => {
  const run = fresh({ target: 1, hands: 4 }); run.money = 19
  addHand(run, [{ rank: 14, suit: 'spades', enhancement: 'gold' }])
  addJoker(run, 'golden_joker')
  const res = playRig(run, addHand(run, ['2c', '2d']))
  assert.equal(res.outcome, 'win')
  assert.equal(run.cashout.interest, 4) // floor((19 + 3) / 5), not (19 + 3 + 4) / 5
  assert.equal(run.cashout.rows.filter((r) => r.kind === 'held').reduce((s, r) => s + r.amount, 0), 3)
  assert.equal(run.money, 19 + run.cashout.total)
})
test('Red Seal held Gold Card with Mime triggers three times ($9) and raises interest', () => {
  const run = fresh({ target: 1, hands: 4 }); run.money = 0
  addHand(run, [{ rank: 14, suit: 'spades', enhancement: 'gold', seal: 'red' }])
  addJoker(run, 'mime')
  const res = playRig(run, addHand(run, ['2c', '2d']))
  assert.equal(res.outcome, 'win')
  assert.equal(run.cashout.rows.filter((r) => r.kind === 'held').reduce((s, r) => s + r.amount, 0), 9)
  assert.equal(run.cashout.interest, 1)
})
test('Red Seal Steel card held with Mime triggers three times', () => {
  const run = fresh(); addJoker(run, 'mime')
  addHand(run, [{ rank: 13, suit: 'spades', enhancement: 'steel', seal: 'red' }])
  const res = playRig(run, addHand(run, ['2c', '2d']))
  assert.equal(res.finalMult, 6.75)
})
test('Blue Joker counts only remaining cards in the draw pile', () => {
  const run = fresh(); addJoker(run, 'blue_joker')
  run.drawPile = new Array(40).fill('placeholder'); run.discardPile = new Array(4).fill('placeholder')
  const res = playRig(run, addHand(run, ['2c', '2d']))
  assert.equal(res.finalChips, 10 + 4 + 80)
})
test('Stuntman grants +250 Chips', () => {
  const run = fresh(); addJoker(run, 'stuntman')
  const res = playRig(run, addHand(run, ['2c', '2d']))
  assert.equal(res.finalChips, 10 + 4 + 250)
})
test('Mad and Clever Joker trigger on Full House (contains Two Pair)', () => {
  const run = fresh(); addJoker(run, 'mad_joker'); addJoker(run, 'clever_joker')
  const res = playRig(run, addHand(run, ['10s', '10h', '10c', '9s', '9h']))
  assert.equal(res.handId, 'full_house')
  assert.equal(res.finalChips, 40 + 80 + 48)
  assert.equal(res.finalMult, 4 + 10)
})
test('The Ox uses the most played hand locked at the start of the Ante', () => {
  let run = fresh(); run.money = 10; setBoss(run, 'ox'); run.handPlayed.high_card = 50
  run.anteStartMostPlayed = 'high_card'
  playRig(run, addHand(run, ['2c', '2d']))
  assert.equal(run.money, 10)
  run = fresh(); run.money = 10; setBoss(run, 'ox'); run.anteStartMostPlayed = 'pair'
  const res = playRig(run, addHand(run, ['2c', '2d']))
  assert.equal(res.handId, 'pair'); assert.equal(run.money, 0)
})
test('Debuffed Wild Cards revert to their base suit when forming hands', () => {
  const run = fresh()
  const ids = addHand(run, ['As', 'Ks', 'Qs', 'Js', { rank: 9, suit: 'hearts', enhancement: 'wild' }])
  assert.equal(G.evaluateHand(run, ids).handId, 'flush')
  setBoss(run, 'goad')
  assert.equal(G.cardDebuffed(run, run.cards[ids[4]]), true)
  const ev = G.evaluateHand(run, ids)
  assert.notEqual(ev.handId, 'flush')
  assert.equal(ev.handId, 'high_card')
})
test('Debuffs respect Wild cards, Smeared Joker and Stone cards', () => {
  const run = fresh(); setBoss(run, 'club')
  const wildId = addHand(run, [{ rank: 2, suit: 'hearts', enhancement: 'wild' }])[0]
  assert.equal(G.cardDebuffed(run, run.cards[wildId]), true)
  const spadeId = addHand(run, ['3s'])[0]
  assert.equal(G.cardDebuffed(run, run.cards[spadeId]), false)
  addJoker(run, 'smeared_joker')
  assert.equal(G.cardDebuffed(run, run.cards[spadeId]), true)
  setBoss(run, 'pillar'); run.antePlayed = [wildId]
  assert.equal(G.cardDebuffed(run, run.cards[wildId]), true)
  setBoss(run, 'club')
  const stoneId = addHand(run, [{ rank: 4, suit: 'clubs', enhancement: 'stone' }])[0]
  assert.equal(G.cardDebuffed(run, run.cards[stoneId]), false)
  setBoss(run, 'pillar'); run.antePlayed = [stoneId]
  assert.equal(G.cardDebuffed(run, run.cards[stoneId]), true)
})
test('Selling a consumable grows Campfire by X0.25', () => {
  const run = fresh(); addJoker(run, 'campfire'); addConsumable(run, 'tarot', 'star')
  const c = run.consumables[0]
  assert.equal(G.sellConsumable(run, c.uid).ok, true)
  assert.equal(run.jokers[0].st.campX, 1.25)
})
test('Blueprint does not copy incompatible passive Jokers', () => {
  const run = fresh(); addJoker(run, 'blueprint'); addJoker(run, 'oops_all_6s')
  assert.equal(G.countEffective(run, 'oops_all_6s'), 1)
  addJoker(run, 'four_fingers')
  assert.equal(G.countEffective(run, 'four_fingers'), 1)
})
test('Blueprint copies scaling values but does not scale them twice', () => {
  let run = fresh(); addJoker(run, 'blueprint'); addJoker(run, 'constellation')
  const planet = addConsumable(run, 'planet', 'mercury')
  assert.equal(G.useConsumable(run, planet.uid).ok, true)
  assert.equal(run.jokers[1].st.constX, 1.1)
  run = fresh(); addJoker(run, 'blueprint'); addJoker(run, 'green_joker')
  playRig(run, addHand(run, ['2c', '2d']))
  assert.equal(run.jokers[1].st.green, 1)
  run = fresh(); addJoker(run, 'blueprint'); addJoker(run, 'wee_joker')
  playRig(run, addHand(run, ['2c', '2d']))
  assert.equal(run.jokers[1].st.weeChips, 16)
  run = fresh(); addJoker(run, 'blueprint'); addJoker(run, 'hit_the_road')
  const jack = addHand(run, ['Jc']); run.selected = jack
  G.discardSelected(run)
  assert.equal(run.jokers[1].st.hitRoadX, 1.5)
  run = fresh(); addJoker(run, 'blueprint'); addJoker(run, 'vampire')
  playRig(run, addHand(run, [{ rank: 5, suit: 'clubs', enhancement: 'bonus' }]))
  assert.equal(run.jokers[1].st.vampX, 1.1)
})
test('Blueprint does not duplicate end-of-round payouts or destruction', () => {
  let run = fresh(); addJoker(run, 'blueprint'); addJoker(run, 'golden_joker')
  run.round.discardsUsed = 0; run.handsLeft = 1; run.discardsLeft = 4; run.hand = []
  G.finishRoundWin(run, run.blind, { handId: 'high_card' })
  assert.equal(run.cashout.rows.filter((r) => r.kind === 'golden').length, 1)
  run = fresh(); addJoker(run, 'blueprint'); addJoker(run, 'egg')
  run.round.discardsUsed = 0; run.handsLeft = 1; run.discardsLeft = 4; run.hand = []
  G.finishRoundWin(run, run.blind, { handId: 'high_card' })
  assert.equal(run.jokers[1].st.eggBonus, 3)
  run = fresh(); addJoker(run, 'blueprint'); addJoker(run, 'trading_card')
  const id = addHand(run, ['2c'])[0]; run.selected = [id]
  G.discardSelected(run)
  assert.equal(run.cards[id], undefined)
  assert.equal(run.money, 7)
})
test('Non-target consumables work with cards selected', () => {
  const run = fresh(); const item = addConsumable(run, 'tarot', 'hermit')
  run.selected = addHand(run, ['2c', '3d'])
  assert.equal(G.canUseConsumable(run, item).ok, true)
})
test('Debuffed Purple Seal does not create a Tarot', () => {
  const run = fresh(); setBoss(run, 'pillar')
  const id = addHand(run, [{ rank: 2, suit: 'clubs', seal: 'purple' }])[0]
  run.antePlayed = [id]; run.selected = [id]
  G.discardSelected(run)
  assert.equal(run.consumables.length, 0)
})
test('Aura needs a card without an edition', () => {
  const run = fresh(); const item = addConsumable(run, 'spectral', 'aura')
  run.selected = addHand(run, [{ rank: 2, suit: 'clubs', edition: 'foil' }])
  assert.equal(G.canUseConsumable(run, item).ok, false)
})
test('The first shop offers a normal Buffoon Pack', () => {
  const run = fresh(); run.phase = 'cashout'; run.tagQueue = []; run.voucherOffers = []; run.shop = null
  assert.equal(G.enterShop(run).ok, true)
  assert.equal(run.shop.packs.some((p) => p.type === 'buffoon' && p.size === 'normal'), true)
})
console.log(`\n${passed} passed, ${failures.length} failed`)
if (failures.length) process.exit(1)
