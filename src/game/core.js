// Core helpers: RNG, cards, jokers, pricing, hand evaluation.
import {
  RANKS, RANK_LABEL, SUITS, SUIT_ORDER, SUIT_IDS, ENHANCEMENTS, EDITION_COST,
  HANDS, HAND_BY_ID, REGULAR_HANDS, PLANETS, TAROTS, SPECTRALS, JOKERS, JOKER_IDS,
  JOKER_RARITY, VOUCHERS, DECKS, CONSUMABLE_COST, BOSS_BY_ID,
} from '../data.js'
import { t } from '../i18n.js'
import { dataName } from '../i18n-data.js'

function jokerLabel(def) {
  return def ? dataName('jokers', def.id, def.name) : ''
}

// ---------------------------------------------------------------------------
// Random numbers (persisted inside the run so saves resume exactly)
// ---------------------------------------------------------------------------
export function rand(run) {
  const a = (run.rngState = (run.rngState + 0x6d2b79f5) >>> 0)
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export function randInt(run, min, max) {
  return Math.floor(rand(run) * (max - min + 1)) + min
}

export function pick(run, arr) {
  if (!arr || !arr.length) return undefined
  return arr[Math.floor(rand(run) * arr.length)]
}

export function shuffle(run, arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand(run) * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function weightedPick(run, entries) {
  // entries: [[value, weight], ...]
  const total = entries.reduce((s, e) => s + e[1], 0)
  let r = rand(run) * total
  for (const [value, weight] of entries) {
    r -= weight
    if (r <= 0) return value
  }
  return entries[entries.length - 1][0]
}

export function fmtX(n) {
  const v = Math.round(n * 100) / 100
  return Number.isInteger(v) ? `${v}` : `${v}`.replace(/0$/, '')
}

export function round2(n) {
  return Math.round(n * 100) / 100
}

export function newUid(run, prefix = 'u') {
  return `${prefix}${run.nextUid++}`
}

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------
export function makeCard(run, rank, suit, extras = {}) {
  const id = `c${run.nextCardId++}`
  run.cards[id] = {
    id, rank, suit, enhancement: null, edition: 'base', seal: null,
    permChips: 0, faceDown: false, ...extras,
  }
  return id
}

export function getCard(run, id) {
  return run.cards[id]
}

export function isStone(card) {
  return !!card && card.enhancement === 'stone'
}

export function isFace(card) {
  return !!card && !isStone(card) && card.rank >= 11 && card.rank <= 13
}

export function rankChips(card) {
  if (!card) return 0
  if (isStone(card)) return 0
  if (card.rank === 14) return 11
  if (card.rank >= 11) return 10
  return card.rank
}

export function cardShort(card) {
  if (!card) return t('card.unknown')
  if (isStone(card)) return t('card.stoneShort')
  return `${RANK_LABEL[card.rank]}${SUITS[card.suit]?.symbol || ''}`
}

export function cardName(card) {
  if (!card) return t('card.unknown')
  if (isStone(card)) return t('card.stone')
  return t('card.of', { rank: RANK_LABEL[card.rank] || '', suit: t('suit.' + card.suit) })
}

export function copyCard(run, card) {
  const c = {
    ...card,
    id: `c${run.nextCardId++}`,
    faceDown: false,
    permChips: card.permChips || 0,
  }
  run.cards[c.id] = c
  return c
}

export function destroyCard(run, id) {
  if (!run.cards[id]) return false
  delete run.cards[id]
  for (const key of ['drawPile', 'discardPile', 'hand', 'played', 'lastPlayedIds', 'antePlayed', 'selected']) {
    if (Array.isArray(run[key])) run[key] = run[key].filter((x) => x !== id)
  }
  if (run.forcedCard === id) run.forcedCard = null
  return true
}

export function cardIsSuit(card, suit, smeared = false, wildDisabled = false) {
  if (!card || isStone(card)) return false
  if (card.enhancement === 'wild' && !wildDisabled) return true
  if (!smeared) return card.suit === suit
  const group = (s) => (s === 'hearts' || s === 'diamonds' ? 'red' : 'black')
  return group(card.suit) === group(suit)
}

// ---------------------------------------------------------------------------
// Jokers
// ---------------------------------------------------------------------------
export function initJokerState(run, id) {
  switch (id) {
    case 'popcorn': return { pop: 20 }
    case 'egg': return { eggBonus: 0 }
    case 'ride_the_bus': return { bus: 0 }
    case 'green_joker': return { green: 0 }
    case 'vampire': return { vampX: 1 }
    case 'constellation': return { constX: 1 }
    case 'campfire': return { campX: 1 }
    case 'wee_joker': return { weeChips: 0 }
    case 'hit_the_road': return { hitRoadX: 1 }
    case 'ancient_joker': return { suit: pick(run, SUIT_IDS) }
    case 'mail_in_rebate': return { rank: pick(run, RANKS).value }
    case 'to_do_list': return { hand: pick(run, REGULAR_HANDS) }
    default: return {}
  }
}

export function makeJoker(run, id, edition = 'base') {
  return { uid: newUid(run, 'j'), id, edition: edition || 'base', disabled: false, flipped: false, st: initJokerState(run, id) }
}

// Blueprint and Brainstorm cannot copy passive rule changes, end-of-round
// payouts, card destruction, or other non-triggered abilities. Copies of these
// Jokers keep their own edition but have no copied ability.
const BLUEPRINT_INCOMPATIBLE = new Set([
  'four_fingers', 'credit_card', 'chaos_the_clown', 'delayed_gratification',
  'pareidolia', 'egg', 'splash', 'sixth_sense', 'shortcut', 'cloud_9',
  'rocket', 'midas_mask', 'gift_card', 'turtle_bean', 'to_the_moon',
  'juggler', 'drunkard', 'golden_joker', 'trading_card', 'mr_bones',
  'troubadour', 'smeared_joker', 'showman', 'merry_andy', 'oops_all_6s',
  'invisible_joker', 'satellite', 'astronomer', 'chicot',
])

// Resolve Blueprint / Brainstorm into the joker ability they actually use.
export function effectiveJokers(run) {
  const js = run.jokers || []
  const resolve = (idx, seen) => {
    if (idx < 0 || idx >= js.length) return null
    const raw = js[idx]
    if (raw.id !== 'blueprint' && raw.id !== 'brainstorm') return { targetIdx: idx, defId: raw.id }
    if (seen.has(idx)) return null
    const nextSeen = new Set(seen)
    nextSeen.add(idx)
    const nextIdx = raw.id === 'blueprint' ? idx + 1 : 0
    if (nextIdx >= js.length || nextIdx === idx) return null
    return resolve(nextIdx, nextSeen)
  }
  const out = []
  js.forEach((j, idx) => {
    const r = resolve(idx, new Set())
    const sourceDef = JOKERS[j.id]
    if (!sourceDef) return
    if (!r) {
      // An unresolved Blueprint/Brainstorm has no ability, but its edition still applies.
      out.push({
        idx, uid: j.uid, rawId: j.id, rawDef: sourceDef, defId: null, def: null,
        stateIdx: -1, stateJoker: null, state: {}, edition: j.edition || 'base', isCopy: true,
        disabled: !!j.disabled, active: !j.disabled, label: jokerLabel(sourceDef),
      })
      return
    }
    const target = js[r.targetIdx]
    const targetDef = JOKERS[r.defId]
    if (!targetDef) return
    if (r.targetIdx !== idx && BLUEPRINT_INCOMPATIBLE.has(r.defId)) {
      out.push({
        idx, uid: j.uid, rawId: j.id, rawDef: sourceDef, defId: null, def: null,
        stateIdx: -1, stateJoker: null, state: {}, edition: j.edition || 'base', isCopy: true,
        disabled: !!(j.disabled || target.disabled), active: !(j.disabled || target.disabled),
        label: jokerLabel(sourceDef),
      })
      return
    }
    out.push({
      idx, uid: j.uid, rawId: j.id, rawDef: sourceDef, defId: r.defId, def: targetDef,
      stateIdx: r.targetIdx, stateJoker: target, state: target.st || {},
      edition: j.edition || 'base', isCopy: r.targetIdx !== idx,
      disabled: !!(j.disabled || target.disabled), active: !(j.disabled || target.disabled),
      label: r.targetIdx !== idx ? `${jokerLabel(sourceDef)} → ${jokerLabel(targetDef)}` : jokerLabel(sourceDef),
    })
  })
  return out
}

export function hasEffective(run, defId, onlyActive = true) {
  return effectiveJokers(run).some((e) => (!onlyActive || e.active) && e.defId === defId)
}

export function countEffective(run, defId) {
  return effectiveJokers(run).filter((e) => e.active && e.defId === defId).length
}

export function jokerSlots(run) {
  let n = 5 + (run.deckId === 'black' ? 1 : 0) + (hasVoucher(run, 'antimatter') ? 1 : 0)
  for (const j of run.jokers) if (j.edition === 'negative') n += 1
  return n
}

export function consumableSlots(run) {
  return 2 + (hasVoucher(run, 'crystal_ball') ? 1 : 0)
}

export function canAddJoker(run, edition = 'base') {
  const newSlots = jokerSlots(run) + (edition === 'negative' ? 1 : 0)
  return run.jokers.length + 1 <= newSlots
}

export function jokerSellValue(run, j) {
  const def = JOKERS[j.id]
  if (!def) return 0
  const base = def.cost + (EDITION_COST[j.edition] || 0)
  return Math.max(1, Math.floor(discountedPrice(run, base) / 2)) + (j.st?.eggBonus || 0)
}

export function jokerStateText(run, j) {
  const st = j.st || {}
  const x = (n) => t('state.currentlyX', { n: fmtX(n) })
  switch (j.id) {
    case 'popcorn': return t('state.currentlyMult', { n: Math.max(0, st.pop || 0) })
    case 'egg': return t('state.currentlySell', { n: st.eggBonus || 0 })
    case 'ride_the_bus': return t('state.currentlyMult', { n: st.bus || 0 })
    case 'green_joker': return t('state.currentlyMult', { n: st.green || 0 })
    case 'vampire': return x(st.vampX || 1)
    case 'constellation': return x(st.constX || 1)
    case 'campfire': return x(st.campX || 1)
    case 'wee_joker': return t('state.currentlyChips', { n: st.weeChips || 0 })
    case 'hit_the_road': return x(st.hitRoadX || 1)
    case 'ancient_joker': return t('state.currentSuit', { suit: `${SUITS[st.suit]?.symbol || ''} ${st.suit ? t('suit.' + st.suit) : ''}`.trim() })
    case 'mail_in_rebate': return t('state.currentRank', { rank: RANK_LABEL[st.rank] || '—' })
    case 'to_do_list': return t('state.currentTarget', { hand: st.hand ? dataName('hands', st.hand, HAND_BY_ID[st.hand]?.name || '—') : '—' })
    case 'joker_stencil': return x(1 + Math.max(0, jokerSlots(run) - run.jokers.length))
    case 'supernova': {
      const hand = run.lastHand?.handId
        ? dataName('hands', run.lastHand.handId, run.lastHand.displayName || 'last hand')
        : t('state.lastHand')
      return t('state.currentlyOn', { n: run.handPlayed[run.lastHand?.handId] || 0, hand })
    }
    case 'baseball_card': return t('state.uncommonJokers', { n: run.jokers.filter((x2) => JOKERS[x2.id]?.rarity === 'uncommon').length })
    case 'blue_joker': return t('state.currentlyChips', { n: 2 * (run.drawPile?.length || 0) })
    case 'bootstraps': return t('state.currentlyMult', { n: 2 * Math.floor(Math.max(0, run.money) / 5) })
    case 'banner': return t('state.currentlyChips', { n: 30 * Math.max(0, run.discardsLeft || 0) })
    case 'abstract_joker': return t('state.currentlyMult', { n: 3 * run.jokers.length })
    case 'erosion': return t('state.currentlyMult', { n: 4 * Math.max(0, run.startingDeckSize - Object.keys(run.cards).length) })
    case 'fortune_teller': return t('state.currentlyMult', { n: run.stats?.tarotsUsed || 0 })
    case 'card_sharp': return t('state.cardSharp')
    default: return ''
  }
}

// ---------------------------------------------------------------------------
// Dynamic player stats / prices
// ---------------------------------------------------------------------------
export function hasVoucher(run, id) {
  return run.vouchers.includes(id)
}

export function getHandsBase(run) {
  let n = 4 + (run.deckId === 'blue' ? 1 : 0) - (run.deckId === 'black' ? 1 : 0)
  if (hasVoucher(run, 'grabber')) n += 1
  if (hasVoucher(run, 'nacho_tong')) n += 1
  return n
}

export function getDiscardsBase(run) {
  let n = 3 + (run.deckId === 'red' ? 1 : 0)
  if (hasVoucher(run, 'wasteful')) n += 1
  if (hasVoucher(run, 'recyclomancy')) n += 1
  return n
}

export function getHandSize(run) {
  let n = 8
  if (hasVoucher(run, 'paint_brush')) n += 1
  if (hasVoucher(run, 'palette')) n += 1
  n -= run.handSizePenalty || 0
  for (const j of run.jokers) if (j.id === 'stuntman') n -= 2
  if (run.blind && run.blind.bossId === 'manacle') n -= 1
  return Math.max(1, n)
}

export function getShopCardSlots(run) {
  return 2 + (hasVoucher(run, 'overstock') ? 1 : 0) + (hasVoucher(run, 'overstock_plus') ? 1 : 0)
}

export function getInterestCap(run) {
  if (hasVoucher(run, 'money_tree')) return 20
  if (hasVoucher(run, 'seed_money')) return 10
  return 5
}

export function priceMultiplier(run) {
  if (hasVoucher(run, 'liquidation')) return 0.5
  if (hasVoucher(run, 'clearance_sale')) return 0.75
  return 1
}

// "Rounded half down" as used by Balatro for discounted prices.
export function discountedPrice(run, base) {
  return Math.max(1, Math.ceil(base * priceMultiplier(run) - 0.5))
}

export function rerollBaseCost(run) {
  let n = 5
  if (hasVoucher(run, 'reroll_surplus')) n -= 2
  if (hasVoucher(run, 'reroll_glut')) n -= 2
  return Math.max(0, n)
}

export function consumableSellValue(run, item) {
  const base = CONSUMABLE_COST[item.kind] || 3
  return Math.max(1, Math.floor(discountedPrice(run, base) / 2))
}

// ---------------------------------------------------------------------------
// Poker hand evaluation
// ---------------------------------------------------------------------------
function kCombos(arr, k) {
  if (k === 0) return [[]]
  if (arr.length < k) return []
  const [first, ...rest] = arr
  return [...kCombos(rest, k - 1).map((c) => [first, ...c]), ...kCombos(rest, k)]
}

function straightValues(uniqueRanks, need, shortcut) {
  if (uniqueRanks.length < need) return null
  const variants = [uniqueRanks]
  if (uniqueRanks.includes(14)) variants.push(uniqueRanks.map((r) => (r === 14 ? 1 : r)))
  let best = null
  for (const vals of variants) {
    const uniq = [...new Set(vals)].sort((a, b) => b - a)
    if (uniq.length < need) continue
    for (const combo of kCombos(uniq, need)) {
      const sorted = [...combo].sort((a, b) => b - a)
      let ok = true
      for (let i = 0; i < sorted.length - 1; i++) {
        const diff = sorted[i] - sorted[i + 1]
        if (shortcut) { if (diff !== 1 && diff !== 2) { ok = false; break } }
        else if (diff !== 1) { ok = false; break }
      }
      if (!ok) continue
      if (!best || compareTuples(sorted, best) > 0) best = sorted
    }
  }
  return best
}

function compareTuples(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0)
    if (d !== 0) return d
  }
  return 0
}

function rankInStraight(rank, valueSet) {
  return valueSet.has(rank) || (rank === 14 && valueSet.has(1))
}

// Suit-aware straight search used for flushes and straight flushes.
function straightInSuit(suitCards, need, shortcut) {
  const u = [...new Set(suitCards.filter(isFaceOrNumber).map((c) => c.rank))]
  const values = straightValues(u, need, shortcut)
  if (!values) return null
  const set = new Set(values)
  return { values, cards: suitCards.filter((c) => rankInStraight(c.rank, set)) }
}

function isFaceOrNumber(card) {
  return !!card && !isStone(card)
}

export function evaluateHand(run, ids) {
  const cards = ids.map((id) => run.cards[id]).filter(Boolean)
  const active = cards.filter((c) => !isStone(c))
  const stones = cards.filter((c) => isStone(c))
  const smeared = hasEffective(run, 'smeared_joker')
  const fourFingers = hasEffective(run, 'four_fingers')
  const shortcut = hasEffective(run, 'shortcut')
  // A debuffed card still counts toward the poker hand by its printed rank/suit,
  // but a debuffed Wild Card loses its Wild property and reverts to its base suit.
  // (Smeared/Shortcut/Four Fingers are handled here; card-level scoring debuffs are applied in playHand.)
  const wildOff = new Set(active.filter((c) => c.enhancement === 'wild' && cardDebuffed(run, c)).map((c) => c.id))
  const suitIs = (c, suit) => cardIsSuit(c, suit, smeared, wildOff.has(c.id))
  const need = fourFingers ? 4 : 5

  // Group by rank
  const rankMap = new Map()
  for (const c of active) {
    if (!rankMap.has(c.rank)) rankMap.set(c.rank, [])
    rankMap.get(c.rank).push(c)
  }
  const groups = [...rankMap.entries()].map(([rank, cs]) => ({ rank, cards: cs, count: cs.length }))
    .sort((a, b) => b.count - a.count || b.rank - a.rank)

  // Flush candidates
  let bestFlush = null
  for (const suit of SUIT_IDS) {
    const cs = active.filter((c) => suitIs(c, suit))
    if (cs.length >= need && (!bestFlush || cs.length > bestFlush.cards.length)) bestFlush = { suit, cards: cs }
  }
  const isFlush = !!bestFlush

  // Straight candidates (all cards)
  const allRanks = [...new Set(active.map((c) => c.rank))]
  const straightVals = straightValues(allRanks, need, shortcut)
  let straightCards = null
  if (straightVals) {
    const set = new Set(straightVals)
    straightCards = active.filter((c) => rankInStraight(c.rank, set))
  }
  const isStraight = !!straightCards

  // Straight flush: straight within a single suit group
  let sf = null
  for (const suit of SUIT_IDS) {
    const cs = active.filter((c) => suitIs(c, suit))
    if (cs.length < need) continue
    const res = straightInSuit(cs, need, shortcut)
    if (res && res.cards.length >= need) {
      if (!sf || compareTuples(res.values, sf.values) > 0) sf = res
    }
  }

  const allSameSuit = (list) => {
    if (!list.length) return false
    for (const suit of SUIT_IDS) {
      if (list.every((c) => suitIs(c, suit))) return true
    }
    return false
  }

  let handId = 'high_card'
  let scoring = []
  let royal = false
  const fiveActive = active.length === 5

  if (fiveActive && groups[0]?.count === 5 && allSameSuit(active)) {
    handId = 'flush_five'; scoring = [...active]
  } else if (fiveActive && groups[0]?.count === 3 && groups[1]?.count === 2 && allSameSuit(active)) {
    handId = 'flush_house'; scoring = [...active]
  } else if (groups[0]?.count === 5) {
    handId = 'five_kind'; scoring = [...groups[0].cards]
  } else if (sf) {
    handId = 'straight_flush'; scoring = [...sf.cards]
    const v5 = sf.values.length === 5 && sf.values[0] === 14 && sf.values[4] === 10
    royal = v5
  } else if (groups[0]?.count >= 4) {
    handId = 'four_kind'; scoring = [...groups[0].cards]
  } else if (groups[0]?.count === 3 && groups[1]?.count >= 2) {
    handId = 'full_house'; scoring = [...active]
  } else if (isFlush) {
    handId = 'flush'; scoring = [...bestFlush.cards]
  } else if (isStraight) {
    handId = 'straight'; scoring = [...straightCards]
  } else if (groups[0]?.count === 3) {
    handId = 'three_kind'; scoring = [...groups[0].cards]
  } else if (groups.filter((g) => g.count >= 2).length >= 2) {
    handId = 'two_pair'
    scoring = groups.filter((g) => g.count >= 2).slice(0, 2).flatMap((g) => g.cards)
  } else if (groups[0]?.count === 2) {
    handId = 'pair'; scoring = [...groups[0].cards]
  } else {
    handId = 'high_card'
    if (active.length) {
      const top = active.reduce((best, c) => (c.rank > best.rank ? c : best), active[0])
      scoring = [top]
    }
  }

  // Stone cards always add their own chips on top of the hand.
  const scoringSet = new Set([...scoring, ...stones].map((c) => c.id))
  const scoringIds = cards.filter((c) => scoringSet.has(c.id)).map((c) => c.id)

  const contains = {
    pair: groups.some((g) => g.count >= 2),
    three: groups.some((g) => g.count >= 3),
    // "Contains a Two Pair" includes full houses and flushes that hold two pairs,
    // but not four/five of a kind (which are a single rank group).
    two_pair: groups.filter((g) => g.count >= 2).length >= 2,
    straight: isStraight,
    flush: isFlush,
  }

  const hd = HAND_BY_ID[handId]
  return {
    handId,
    displayName: royal ? dataName('hands', 'royal_flush', 'Royal Flush') : dataName('hands', handId, hd.name),
    royal,
    cards, activeIds: active.map((c) => c.id), stoneIds: stones.map((c) => c.id),
    scoringIds, groups, contains, bestFlush, sf,
  }
}

export function getHandBase(run, handId, levelOverride = null) {
  const def = HAND_BY_ID[handId] || HAND_BY_ID.high_card
  const level = Math.max(1, levelOverride ?? run.handLevels[handId] ?? 1)
  return {
    handId: def.id,
    level,
    chips: def.baseChips + (level - 1) * def.addChips,
    mult: def.baseMult + (level - 1) * def.addMult,
  }
}

export function previewHand(run) {
  const ids = run.hand.filter((id) => run.selected.includes(id) && run.cards[id])
  if (!ids.length) return null
  const ev = evaluateHand(run, ids)
  const base = getHandBase(run, ev.handId)
  let chips = base.chips
  let mult = base.mult
  if (run.blind?.bossId === 'flint') {
    chips = Math.ceil(chips / 2)
    mult = Math.ceil(mult / 2)
  }
  return { ...ev, ...base, chips, mult }
}

export function cardDebuffed(run, card) {
  if (!card) return false
  const blind = run.blind
  if (!blind || blind.type !== 'boss') return false
  const id = blind.bossId
  // Stone cards have no rank or suit, so suit/face bosses cannot affect them.
  // Verdant Leaf and The Pillar still debuff them (they lose the +50 Chips).
  if (id === 'verdant_leaf') return !run.verdantSold
  if (id === 'pillar') return run.antePlayed.includes(card.id)
  if (id === 'plant' && isFace(card)) return true
  if (isStone(card)) return false
  const smeared = hasEffective(run, 'smeared_joker')
  if (id === 'club' && cardIsSuit(card, 'clubs', smeared)) return true
  if (id === 'goad' && cardIsSuit(card, 'spades', smeared)) return true
  if (id === 'window' && cardIsSuit(card, 'diamonds', smeared)) return true
  if (id === 'head' && cardIsSuit(card, 'hearts', smeared)) return true
  return false
}

export function mostPlayedHand(run, allowEmpty = false) {
  let best = null
  let bestCount = 0
  for (const h of HANDS) {
    const c = run.handPlayed[h.id] || 0
    if (c > bestCount || (c === bestCount && c > 0 && best && h.order > HAND_BY_ID[best].order)) {
      best = h.id
      bestCount = c
    }
  }
  if (!best && allowEmpty) return 'high_card'
  return best
}

export function availablePlanets(run) {
  const ids = Object.values(PLANETS).filter((p) => !p.secret).map((p) => p.id)
  for (const p of Object.values(PLANETS)) {
    if (p.secret && run.discovered[HAND_BY_ID[p.hand].id]) ids.push(p.id)
  }
  return ids
}

export function planetForHand(handId) {
  return Object.values(PLANETS).find((p) => p.hand === handId)?.id || null
}

export function baseChipsForAnte(ante) {
  const table = [100, 300, 800, 2000, 5000, 11000, 20000, 35000, 50000, 110000, 560000, 7200000, 300000000, 47000000000, 2.9e13, 7.7e16, 8.6e20]
  if (ante <= 0) return 100
  if (ante < table.length) return table[ante]
  return table[table.length - 1] * Math.pow(1000, ante - 16)
}

export function deckList(run) {
  return Object.values(run.cards)
}

export function weightedRarity(run) {
  return weightedPick(run, [
    ['common', JOKER_RARITY.common.weight],
    ['uncommon', JOKER_RARITY.uncommon.weight],
    ['rare', JOKER_RARITY.rare.weight],
  ])
}

export function randomJokerId(run, rarity = null, exclude = []) {
  const pool = JOKER_IDS.filter((id) => (!rarity || JOKERS[id].rarity === rarity) && !exclude.includes(id))
  const source = pool.length ? pool : JOKER_IDS.filter((id) => !exclude.includes(id))
  return pick(run, source)
}

export function editionFromTag(tag) {
  if (tag === 'foil') return 'foil'
  if (tag === 'holographic') return 'holographic'
  if (tag === 'polychrome') return 'polychrome'
  if (tag === 'negative') return 'negative'
  return 'base'
}

export function jokerEditionRoll(run, { forceBase = false } = {}) {
  if (forceBase) return 'base'
  let mult = 1
  if (hasVoucher(run, 'glow_up')) mult = 4
  else if (hasVoucher(run, 'hone')) mult = 2
  const r = rand(run) * 100
  if (r < 0.3 * mult) return 'negative'
  if (r < 0.6 * mult) return 'polychrome'
  if (r < 2.0 * mult) return 'holographic'
  if (r < 4.0 * mult) return 'foil'
  return 'base'
}

export function cardEditionRoll(run) {
  let mult = 1
  if (hasVoucher(run, 'glow_up')) mult = 4
  else if (hasVoucher(run, 'hone')) mult = 2
  const r = rand(run) * 100
  if (r < 1.2 * mult) return 'polychrome'
  if (r < 4.0 * mult) return 'holographic'
  if (r < 8.0 * mult) return 'foil'
  return 'base'
}

// Chance used for "listed probabilities" (each active Oops! All 6s doubles them).
export function listedChance(run, num, den) {
  const mult = Math.pow(2, countEffective(run, 'oops_all_6s'))
  return rand(run) < Math.min(1, (num / den) * mult)
}

export { RANKS, RANK_LABEL, SUITS, SUIT_IDS, SUIT_ORDER, JOKERS, JOKER_IDS, BOSS_BY_ID, VOUCHERS, DECKS }
