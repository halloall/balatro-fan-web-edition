// Run creation, antes, blinds, draws, selection and sorting.
import {
  HANDS, REGULAR_HANDS, JOKERS, DECKS, TAGS, TAG_IDS, VOUCHERS, VOUCHER_IDS,
  BOSSES, BOSS_BY_ID, REGULAR_BOSS_IDS, SHOWDOWN_IDS, SUIT_ORDER,
} from '../data.js'
import {
  randInt, pick, shuffle, makeCard, getCard, isFace, listedChance, countEffective,
  getHandsBase, getDiscardsBase, getHandSize, baseChipsForAnte, newUid,
  effectiveJokers, hasVoucher, mostPlayedHand,
} from './core.js'
import { t } from '../i18n.js'
import { dataName, dataDesc } from '../i18n-data.js'

export function newRun(deckId = 'red', seed = null) {
  const s = seed == null ? Math.floor(Math.random() * 0xffffffff) >>> 0 : (seed >>> 0)
  const run = {
    version: 1,
    seed: s,
    rngState: s,
    deckId: DECKS[deckId] ? deckId : 'red',
    phase: 'blind-select',
    ante: 1,
    blindIndex: 0,
    startingDeckSize: 52,
    nextUid: 1,
    nextCardId: 1,
    money: 4,
    cards: {},
    jokers: [],
    consumables: [],
    vouchers: [],
    voucherOffers: [],
    tags: [],
    tagQueue: [],
    handLevels: {},
    handPlayed: {},
    discovered: {},
    usedPlanets: {},
    hand: [], drawPile: [], discardPile: [], played: [],
    selected: [], forcedCard: null, lastPlayedIds: [], lastHand: null, lastHandPreview: null,
    round: null,
    blind: null,
    roundScore: 0,
    handsLeft: 0, handsMax: 0, discardsLeft: 0, discardsMax: 0,
    antePlayed: [],
    anteBlinds: [],
    bossUsed: {},
    bossRerolled: 0,
    verdantSold: false,
    shop: null,
    pack: null,
    cashout: null,
    victory: null,
    endless: false,
    won: false,
    gameOverReason: '',
    sortMode: 'rank',
    handSizePenalty: 0,
    stats: {
      handsPlayed: 0, discardsUsed: 0, cardsPlayed: 0, cardsDiscarded: 0,
      tarotsUsed: 0, planetsUsed: 0, spectralsUsed: 0, totalEarned: 0,
      roundsWon: 0, skips: 0, unusedDiscards: 0, bestHandScore: 0,
      moneySpent: 0, rerolls: 0, bossesDefeated: 0, bestHandName: '',
    },
    flags: { investment: 0 },
    anteBlinds: [],
  }
  for (const h of HANDS) {
    run.handLevels[h.id] = 1
    run.handPlayed[h.id] = 0
  }
  if (run.deckId === 'yellow') run.money = 14
  buildDeck(run)
  prepareAnte(run)
  return run
}

function buildDeck(run) {
  const vals = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]
  if (run.deckId === 'checkered') {
    for (const suit of ['spades', 'hearts']) {
      for (const rank of vals) makeCard(run, rank, suit)
      for (const rank of vals) makeCard(run, rank, suit)
    }
  } else {
    for (const suit of ['spades', 'hearts', 'clubs', 'diamonds']) {
      for (const rank of vals) makeCard(run, rank, suit)
    }
  }
}

export function rollBoss(run) {
  const isShowdown = run.ante > 0 && run.ante % 8 === 0
  let pool = BOSSES.filter((b) => (isShowdown ? b.showdown : !b.showdown && b.minAnte <= run.ante && b.id !== 'ox') )
  // The Ox is allowed once its ante requirement is met.
  if (!isShowdown) pool = BOSSES.filter((b) => !b.showdown && b.minAnte <= run.ante)
  if (!pool.length) pool = BOSSES.filter((b) => !b.showdown)
  const minUsed = Math.min(...pool.map((b) => run.bossUsed[b.id] || 0))
  const least = pool.filter((b) => (run.bossUsed[b.id] || 0) === minUsed)
  return pick(run, least).id
}

export function rollTag(run, exclude = []) {
  const pool = TAG_IDS.filter((id) => TAGS[id].minAnte <= run.ante && !exclude.includes(id))
  if (!pool.length) return 'handy'
  return pick(run, pool)
}

export function pickVoucherOffers(run, count = 1) {
  const owned = run.vouchers
  const candidates = VOUCHER_IDS.filter((id) => {
    if (owned.includes(id)) return false
    const v = VOUCHERS[id]
    if (v.requires) return owned.includes(v.requires)
    return true
  })
  const picked = []
  while (picked.length < count && candidates.length) {
    const id = pick(run, candidates)
    picked.push(id)
    candidates.splice(candidates.indexOf(id), 1)
  }
  while (picked.length < count) picked.push('blank')
  return picked
}

export function prepareAnte(run) {
  run.antePlayed = []
  run.bossRerolled = 0
  // The Ox locks onto the most played hand at the start of the Ante (High Card at run start).
  run.anteStartMostPlayed = mostPlayedHand(run, true)
  const bossId = rollBoss(run)
  const tag1 = rollTag(run, [])
  const tag2 = rollTag(run, [tag1])
  run.anteBlinds = [
    { type: 'small', tag: tag1, skipped: false, done: false, bossId: null },
    { type: 'big', tag: tag2, skipped: false, done: false, bossId: null },
    { type: 'boss', tag: null, skipped: false, done: false, bossId },
  ]
  run.blindIndex = 0
  run.voucherOffers = pickVoucherOffers(run, 1)
}

export function getBlindInfo(run, index = run.blindIndex) {
  const i = Math.max(0, Math.min(2, index))
  const entry = run.anteBlinds?.[i]
  if (!entry) return null
  const base = baseChipsForAnte(run.ante)
  if (entry.type === 'boss') {
    const boss = BOSS_BY_ID[entry.bossId]
    const target = Math.round(base * boss.mult)
    return {
      type: 'boss', bossId: boss.id, name: dataName('bosses', boss.id, boss.name), desc: dataDesc('bosses', boss.id, boss.desc), icon: boss.icon,
      c1: boss.c1, c2: boss.c2, target, reward: boss.showdown ? 8 : 5, mult: boss.mult,
      showdown: !!boss.showdown, typeLabel: boss.showdown ? 'SHOWDOWN BLIND' : 'BOSS BLIND',
      tagId: null, base,
    }
  }
  if (entry.type === 'small') {
    return {
      type: 'small', bossId: null, name: t('blind.small'), desc: t('blind.noEffect'),
      icon: '🎴', c1: '#3b82f6', c2: '#172554', target: Math.round(base * 1), reward: 3, mult: 1,
      showdown: false, typeLabel: 'SMALL BLIND', tagId: entry.tag, base,
    }
  }
  return {
    type: 'big', bossId: null, name: t('blind.big'), desc: t('blind.noEffect'),
    icon: '🃏', c1: '#eab308', c2: '#713f12', target: Math.round(base * 1.5), reward: 4, mult: 1.5,
    showdown: false, typeLabel: 'BIG BLIND', tagId: entry.tag, base,
  }
}

export function drawCards(run, n, opts = {}) {
  const drawn = []
  for (let i = 0; i < n; i++) {
    if (!run.drawPile.length) {
      if (!run.discardPile.length) break
      run.drawPile = shuffle(run, run.discardPile)
      run.discardPile = []
    }
    const id = run.drawPile.pop()
    const card = run.cards[id]
    if (!card) continue
    let fd = false
    const bossId = run.blind?.bossId
    if (opts.forceFaceDown) fd = true
    if (opts.initial && bossId === 'house') fd = true
    if (bossId === 'mark' && isFace(card)) fd = true
    if (bossId === 'wheel') { if (listedChance(run, 1, 7)) fd = true }
    card.faceDown = fd
    run.hand.push(id)
    drawn.push(id)
  }
  return drawn
}

export function setForcedCard(run) {
  if (!run.blind || run.blind.bossId !== 'cerulean_bell') return
  if (!run.hand.length) { run.forcedCard = null; run.selected = []; return }
  const id = pick(run, run.hand)
  run.forcedCard = id
  run.selected = [id]
}

export function chooseCrimsonDisable(run) {
  for (const j of run.jokers) j.disabled = false
  if (!run.blind || run.blind.bossId !== 'crimson_heart') return
  if (!run.jokers.length) return
  const target = pick(run, run.jokers)
  target.disabled = true
}

export function sortHand(run) {
  const suitIdx = Object.fromEntries(SUIT_ORDER.map((s, i) => [s, i]))
  const mode = run.sortMode || 'rank'
  run.hand.sort((a, b) => {
    const ca = run.cards[a]
    const cb = run.cards[b]
    if (!ca || !cb) return 0
    if (mode === 'suit') {
      const s = (suitIdx[ca.suit] ?? 9) - (suitIdx[cb.suit] ?? 9)
      if (s) return s
      return cb.rank - ca.rank
    }
    const r = cb.rank - ca.rank
    if (r) return r
    return (suitIdx[ca.suit] ?? 9) - (suitIdx[cb.suit] ?? 9)
  })
}

export function selectedCards(run) {
  return run.hand.map((id) => run.cards[id]).filter((c) => c && run.selected.includes(c.id))
}

export function toggleSelected(run, id) {
  if (!run.hand.includes(id) || !run.cards[id]) return { ok: false, reason: t('msg.cardNotInHand') }
  if (run.forcedCard === id) return { ok: false, reason: t('msg.cardLocked') }
  const i = run.selected.indexOf(id)
  if (i >= 0) {
    run.selected.splice(i, 1)
    return { ok: true, selected: false }
  }
  if (run.selected.length >= 5) return { ok: false, reason: t('msg.canSelectUpTo5') }
  run.selected.push(id)
  return { ok: true, selected: true }
}

// Gather every card in the deck and draw a fresh opening hand.
export function startBlind(run) {
  if (run.phase !== 'blind-select') return { ok: false, reason: t('msg.cannotStartBlind') }
  if (run.blindIndex > 2) return { ok: false, reason: t('msg.noBlindLeftAnte') }
  const entry = run.anteBlinds[run.blindIndex]
  if (!entry || entry.done || entry.skipped) return { ok: false, reason: t('msg.blindFinished') }
  const info = getBlindInfo(run, run.blindIndex)
  run.blind = { ...info, index: run.blindIndex, type: entry.type, bossId: entry.bossId || null }
  run.phase = 'playing'
  run.round = {
    handsPlayed: 0, playedHands: [], firstHandType: null,
    firstDiscardDone: false, discardsUsed: 0,
  }
  run.roundScore = 0
  run.lastHand = null
  run.lastPlayedIds = []
  run.played = []
  run.hand = []
  run.discardPile = []
  run.drawPile = []
  run.selected = []
  run.forcedCard = null
  run.verdantSold = false
  for (const c of Object.values(run.cards)) c.faceDown = false
  for (const j of run.jokers) { j.disabled = false; j.flipped = false }

  const bossId = run.blind.bossId
  let hands = getHandsBase(run)
  let discards = getDiscardsBase(run)
  if (bossId === 'needle') hands = 1
  if (bossId === 'water') discards = 0
  const burglars = countEffective(run, 'burglar')
  if (burglars > 0) { hands += 3 * burglars; discards = 0 }
  run.handsMax = hands
  run.handsLeft = hands
  run.discardsMax = discards
  run.discardsLeft = discards

  if (bossId === 'amber_acorn') {
    run.jokers = shuffle(run, run.jokers)
    for (const j of run.jokers) j.flipped = true
  }

  run.drawPile = shuffle(run, Object.keys(run.cards))
  drawCards(run, getHandSize(run), { initial: true })
  sortHand(run)
  chooseCrimsonDisable(run)
  if (bossId === 'cerulean_bell') setForcedCard(run)
  return { ok: true, info }
}

// Pick the next available shop/round helper used by the UI sidebar.
export function nextBlindForDisplay(run) {
  if (!run) return null
  if (run.phase === 'playing' && run.blind) return run.blind
  if (run.phase === 'blind-select') return getBlindInfo(run, run.blindIndex)
  if (run.phase === 'shop' || run.phase === 'pack') return getBlindInfo(run, Math.min(run.blindIndex, 2))
  return getBlindInfo(run, Math.min(run.blindIndex, 2))
}
