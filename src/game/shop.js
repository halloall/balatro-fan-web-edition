// Shop, vouchers, tags, skipping blinds, and booster packs.
import {
  PACK_TYPES, PACK_SIZE_INFO, PACK_TYPE_IDS, TAROT_IDS, TAROTS, PLANETS, SPECTRALS, SPECTRAL_IDS,
  ENHANCEMENTS, SEALS, RANKS, SUIT_IDS, JOKERS, VOUCHERS, TAGS, BOSS_BY_ID,
  REGULAR_HANDS, EDITION_COST, HAND_BY_ID,
} from '../data.js'
import {
  rand, pick, shuffle, weightedPick, discountedPrice, getShopCardSlots, rerollBaseCost,
  canAddJoker, consumableSlots, makeJoker, makeCard, newUid, availablePlanets,
  weightedRarity, randomJokerId, jokerEditionRoll, cardEditionRoll, editionFromTag,
  mostPlayedHand, planetForHand, hasVoucher, getHandSize,
} from './core.js'
import { pickVoucherOffers, rollBoss, sortHand } from './run.js'
import { canUseConsumable, applyConsumableEffect } from './consumables.js'
import { t } from '../i18n.js'
import { dataName, dataDesc } from '../i18n-data.js'

// ---------------------------------------------------------------------------
// Offers and prices
// ---------------------------------------------------------------------------
export function offerPrice(run, offer) {
  if (!offer) return 0
  if (offer.free) return 0
  return discountedPrice(run, offer.basePrice)
}

export function voucherPrice(run, id) {
  const def = VOUCHERS[id]
  return def ? discountedPrice(run, def.cost) : 0
}

function consumableKindRoll(run) {
  const tarotW = hasVoucher(run, 'tarot_tycoon') ? 4 : hasVoucher(run, 'tarot_merchant') ? 2 : 1
  const planetW = hasVoucher(run, 'planet_tycoon') ? 4 : hasVoucher(run, 'planet_merchant') ? 2 : 1
  return weightedPick(run, [['tarot', tarotW], ['planet', planetW]])
}

function makeConsumableOffer(run, kind, free = false) {
  const id = kind === 'tarot' ? pick(run, TAROT_IDS) : pick(run, availablePlanets(run))
  return { kind: 'consumable', consumableKind: kind, id, basePrice: kind === 'spectral' ? 4 : 3, free: !!free }
}

function makeJokerOffer(run, { rarity = null, edition = null, free = false, exclude = [] } = {}) {
  const rar = rarity || weightedRarity(run)
  const jid = randomJokerId(run, rar, exclude)
  if (!jid) return null
  const ed = edition || jokerEditionRoll(run)
  return { kind: 'joker', id: jid, edition: ed, basePrice: JOKERS[jid].cost + (EDITION_COST[ed] || 0), free: !!free }
}

function makeNormalOffer(run, opts = {}) {
  const exclude = opts.exclude || []
  const roll = rand(run)
  if (roll < 0.7) {
    let offer = makeJokerOffer(run, { exclude, free: opts.free })
    if (!offer || exclude.includes(offer.id)) offer = makeJokerOffer(run, { exclude: [], free: opts.free })
    return offer
  }
  const kind = consumableKindRoll(run)
  return makeConsumableOffer(run, kind, opts.free)
}

function offeredJokerIds(offers) {
  return offers.filter((o) => o && o.kind === 'joker').map((o) => o.id)
}

function fillShopSlots(run, free = false, forcedPlans = []) {
  const slots = getShopCardSlots(run)
  const offers = run.shop.cards
  const plans = [...forcedPlans]
  while (offers.length < slots) offers.push(null)
  for (let i = 0; i < slots; i++) {
    if (offers[i]) continue
    const exclude = offeredJokerIds(offers)
    let offer = null
    if (plans.length) {
      const plan = plans.shift()
      offer = makeJokerOffer(run, { rarity: plan.rarity || null, edition: plan.edition || null, free: true, exclude })
      if (!offer) offer = makeJokerOffer(run, { edition: plan.edition || null, free: true, exclude: [] })
    } else {
      offer = makeNormalOffer(run, { exclude, free })
    }
    offers[i] = offer
  }
}

function rollPack(run, usedTypes = []) {
  let typePool = PACK_TYPE_IDS.filter((t) => !usedTypes.includes(t))
  if (!typePool.length) typePool = PACK_TYPE_IDS
  const type = weightedPick(run, [
    ['standard', 29], ['arcana', 29], ['celestial', 29], ['buffoon', 8.7], ['spectral', 4.3],
  ].filter(([t]) => typePool.includes(t)))
  const size = weightedPick(run, [['normal', 60], ['jumbo', 30], ['mega', 10]])
  return { type, size }
}

function makePackOffer(run, type, size, free = false) {
  return { type, size, basePrice: PACK_SIZE_INFO[size].cost, free: !!free }
}

// ---------------------------------------------------------------------------
// Enter shop / leave shop
// ---------------------------------------------------------------------------
export function enterShop(run) {
  if (run.phase !== 'cashout') return { ok: false, reason: t('msg.noCashout') }
  const queue = [...(run.tagQueue || [])]
  run.tagQueue = []
  const forcedPlans = []
  let coupon = false
  let d6 = false
  let extraVouchers = 0
  for (const q of queue) {
    if (q.type === 'joker') forcedPlans.push({ rarity: q.rarity || null, edition: q.edition || 'base' })
    else if (q.type === 'coupon') coupon = true
    else if (q.type === 'd6') d6 = true
    else if (q.type === 'voucher') extraVouchers += 1
  }
  run.phase = 'shop'
  run.cashout = null
  run.selected = []
  run.forcedCard = null
  run.shop = {
    cards: [], packs: [],
    rerollBase: d6 ? 0 : rerollBaseCost(run),
    rerolls: 0,
  }
  fillShopSlots(run, coupon, forcedPlans)
  // The first shop of a run always offers one normal Buffoon Pack.
  const firstShop = !run.flags.firstShopDone
  const p1 = firstShop ? { type: 'buffoon', size: 'normal' } : rollPack(run)
  const p2 = rollPack(run, [p1.type])
  run.shop.packs = [makePackOffer(run, p1.type, p1.size, coupon), makePackOffer(run, p2.type, p2.size, coupon)]
  run.flags.firstShopDone = true
  for (let i = 0; i < extraVouchers; i++) {
    const extra = pickVoucherOffers(run, 1)[0]
    run.voucherOffers.push(extra)
  }
  return { ok: true }
}

export function currentRerollCost(run) {
  if (!run.shop) return rerollBaseCost(run)
  return Math.max(0, (run.shop.rerollBase || 0) + (run.shop.rerolls || 0))
}

export function rerollShop(run) {
  if (run.phase !== 'shop' || !run.shop) return { ok: false, reason: t('msg.shopClosed') }
  const cost = currentRerollCost(run)
  if (run.money < cost) return { ok: false, reason: t('msg.needMoneyReroll', { cost }) }
  run.money -= cost
  run.stats.moneySpent += cost
  run.shop.rerolls += 1
  run.stats.rerolls += 1
  run.shop.cards = []
  fillShopSlots(run, false, [])
  return { ok: true, cost, message: t('msg.rerolled', { cost }) }
}

export function nextRoundFromShop(run) {
  if (run.phase !== 'shop') return { ok: false, reason: t('msg.finishShop') }
  run.phase = 'blind-select'
  run.shop = null
  run.selected = []
  run.forcedCard = null
  return { ok: true }
}

// ---------------------------------------------------------------------------
// Buying / selling
// ---------------------------------------------------------------------------
export function buyShopCard(run, index) {
  if (run.phase !== 'shop' || !run.shop) return { ok: false, reason: t('msg.shopClosed') }
  const offer = run.shop.cards[index]
  if (!offer) return { ok: false, reason: t('msg.itemSold') }
  const price = offerPrice(run, offer)
  if (run.money < price) return { ok: false, reason: t('msg.needMoneyBuy', { price }) }
  if (offer.kind === 'joker') {
    if (!canAddJoker(run, offer.edition)) return { ok: false, reason: t('msg.noJokerSlot') }
    run.jokers.push(makeJoker(run, offer.id, offer.edition))
  } else {
    if (run.consumables.length >= consumableSlots(run)) return { ok: false, reason: t('msg.noConsumableSlot') }
    run.consumables.push({ uid: newUid(run, 'c'), kind: offer.consumableKind, id: offer.id })
  }
  run.money -= price
  run.stats.moneySpent += price
  run.shop.cards[index] = null
  const nm = offer.kind === 'joker'
    ? dataName('jokers', offer.id, JOKERS[offer.id].name)
    : offer.consumableKind === 'tarot'
      ? dataName('tarots', offer.id, TAROTS[offer.id]?.name || offer.id)
      : offer.consumableKind === 'spectral'
        ? dataName('spectrals', offer.id, SPECTRALS[offer.id]?.name || offer.id)
        : dataName('planets', offer.id, PLANETS[offer.id]?.name || offer.id)
  return { ok: true, message: t('msg.bought', { name: nm, price }), price }
}

export function buyPack(run, index) {
  if (run.phase !== 'shop' || !run.shop) return { ok: false, reason: t('msg.shopClosed') }
  const offer = run.shop.packs[index]
  if (!offer) return { ok: false, reason: t('msg.packOpened') }
  const price = offerPrice(run, offer)
  if (run.money < price) return { ok: false, reason: t('msg.needMoneyPack', { price }) }
  run.money -= price
  run.stats.moneySpent += price
  run.shop.packs[index] = null
  openPack(run, offer.type, offer.size, { source: 'shop' })
  return { ok: true, message: t('msg.openedPack', { name: t('pack.fullName', { size: dataName('sizes', offer.size, PACK_SIZE_INFO[offer.size].name), type: dataName('packs', offer.type, PACK_TYPES[offer.type].name) }) }), price }
}

export function buyVoucher(run, index) {
  if (run.phase !== 'shop' || !run.shop) return { ok: false, reason: t('msg.shopClosed') }
  const id = run.voucherOffers[index]
  if (!id) return { ok: false, reason: t('msg.voucherRedeemedAlready') }
  if (id !== 'blank' && run.vouchers.includes(id)) return { ok: false, reason: t('msg.voucherOwned') }
  const def = VOUCHERS[id]
  const price = voucherPrice(run, id)
  if (run.money < price) return { ok: false, reason: t('msg.needMoneyVoucher', { price }) }
  run.money -= price
  run.stats.moneySpent += price
  run.voucherOffers.splice(index, 1)
  run.vouchers.push(id)

  if (id === 'overstock' || id === 'overstock_plus') {
    const slots = getShopCardSlots(run)
    // Only fill newly opened slots; already sold slots stay empty.
    const newIndex = run.shop.cards.length
    while (run.shop.cards.length < slots) run.shop.cards.push(null)
    for (let i = newIndex; i < slots; i++) {
      if (!run.shop.cards[i]) {
        const exclude = offeredJokerIds(run.shop.cards)
        run.shop.cards[i] = makeNormalOffer(run, { exclude, free: false })
      }
    }
  }
  if (id === 'reroll_surplus' || id === 'reroll_glut') {
    run.shop.rerollBase = Math.max(0, (run.shop.rerollBase || 0) - 2)
  }
  return { ok: true, message: t('msg.redeemed', { name: dataName('vouchers', id, def.name) }), price, voucherId: id }
}

export function sellJoker(run, uid) {
  if (!['playing', 'shop', 'pack', 'blind-select'].includes(run.phase)) return { ok: false, reason: t('msg.cannotSellJoker') }
  const idx = run.jokers.findIndex((j) => j.uid === uid)
  if (idx < 0) return { ok: false, reason: t('msg.jokerNotOwned') }
  const j = run.jokers[idx]
  if (j.id === 'invisible_joker') return { ok: false, reason: t('msg.notImplemented') }
  const value = jokerSellValueSafe(run, j)
  run.jokers.splice(idx, 1)
  run.money += value
  if (run.blind && run.blind.bossId === 'verdant_leaf' && !run.verdantSold) run.verdantSold = true
  // Campfire gains X0.25 per card sold.
  for (const c of run.jokers) if (c.id === 'campfire') c.st.campX = Math.round(((c.st.campX || 1) + 0.25) * 100) / 100
  return { ok: true, message: t('msg.soldJoker', { name: dataName('jokers', j.id, JOKERS[j.id].name), value }), value }
}

function jokerSellValueSafe(run, j) {
  const base = JOKERS[j.id].cost + (EDITION_COST[j.edition] || 0)
  return Math.max(1, Math.floor(discountedPrice(run, base) / 2)) + (j.st?.eggBonus || 0)
}

export function moveJoker(run, uid, dir) {
  const idx = run.jokers.findIndex((j) => j.uid === uid)
  if (idx < 0) return { ok: false, reason: t('msg.jokerNotOwned') }
  const to = idx + dir
  if (to < 0 || to >= run.jokers.length) return { ok: false, reason: t('msg.cannotMove') }
  const tmp = run.jokers[idx]
  run.jokers[idx] = run.jokers[to]
  run.jokers[to] = tmp
  return { ok: true }
}

// ---------------------------------------------------------------------------
// Boss reroll
// ---------------------------------------------------------------------------
export function rerollBoss(run) {
  if (run.phase !== 'blind-select') return { ok: false, reason: t('msg.bossRerollPhase') }
  if (!hasVoucher(run, 'director_cut') && !hasVoucher(run, 'retcon')) return { ok: false, reason: t('msg.needDirectorsCut') }
  if (!hasVoucher(run, 'retcon') && run.bossRerolled >= 1) return { ok: false, reason: t('msg.directorsCutOnce') }
  const entry = run.anteBlinds[2]
  if (!entry || entry.done) return { ok: false, reason: t('msg.noBossLeftReroll') }
  const cost = 10
  if (run.money < cost) return { ok: false, reason: t('msg.needMoneyBossReroll', { cost }) }
  run.money -= cost
  run.bossRerolled += 1
  const oldId = entry.bossId
  run.bossUsed[oldId] = (run.bossUsed[oldId] || 0) + 1
  const newId = rollBoss(run)
  entry.bossId = newId
  run.stats.moneySpent += cost
  return { ok: true, message: t('msg.bossRerolled', { boss: dataName('bosses', newId, BOSS_BY_ID[newId].name) }), bossId: newId }
}

// ---------------------------------------------------------------------------
// Skipping blinds and tags
// ---------------------------------------------------------------------------
export function skipBlind(run) {
  if (run.phase !== 'blind-select') return { ok: false, reason: t('msg.skipPhase') }
  const idx = run.blindIndex
  const entry = run.anteBlinds[idx]
  if (!entry) return { ok: false, reason: t('msg.noBlindToSkip') }
  if (entry.type === 'boss') return { ok: false, reason: t('msg.cannotSkipBoss') }
  if (entry.done || entry.skipped) return { ok: false, reason: t('msg.blindFinished') }

  entry.skipped = true
  run.stats.skips += 1
  run.blindIndex = idx + 1
  const tagId = entry.tag
  const tag = TAGS[tagId]
  run.tags.push(tagId)
  let moneyGained = 0
  let packOpened = false
  let message = ''
  const gain = (n) => { run.money += n; moneyGained += n; run.stats.totalEarned += n }

  const queue = (item) => run.tagQueue.push(item)

  switch (tagId) {
    case 'uncommon':
      queue({ type: 'joker', rarity: 'uncommon', edition: 'base' })
      message = t('msg.tag.uncommon')
      break
    case 'rare':
      queue({ type: 'joker', rarity: 'rare', edition: 'base' })
      message = t('msg.tag.rare')
      break
    case 'foil': case 'holographic': case 'polychrome': case 'negative':
      queue({ type: 'joker', rarity: null, edition: editionFromTag(tagId) })
      message = t('msg.tag.edition', { edition: dataName('editions', tagId, tagId === 'foil' ? 'Foil' : tagId === 'holographic' ? 'Holographic' : tagId === 'polychrome' ? 'Polychrome' : 'Negative') })
      break
    case 'investment':
      run.flags.investment = (run.flags.investment || 0) + 25
      message = t('msg.tag.investment')
      break
    case 'voucher':
      queue({ type: 'voucher' })
      message = t('msg.tag.voucher')
      break
    case 'coupon':
      queue({ type: 'coupon' })
      message = t('msg.tag.coupon')
      break
    case 'd6':
      queue({ type: 'd6' })
      message = t('msg.tag.d6')
      break
    case 'boss': {
      const oldId = run.anteBlinds[2].bossId
      run.bossUsed[oldId] = (run.bossUsed[oldId] || 0) + 1
      const newId = rollBoss(run)
      run.anteBlinds[2].bossId = newId
      message = t('msg.tag.boss', { boss: dataName('bosses', newId, BOSS_BY_ID[newId].name) })
      break
    }
    case 'handy':
      gain(run.stats.handsPlayed)
      message = t('msg.tag.handy', { n: run.stats.handsPlayed })
      break
    case 'garbage':
      gain(run.stats.unusedDiscards)
      message = t('msg.tag.garbage', { n: run.stats.unusedDiscards })
      break
    case 'speed':
      gain(5 * run.stats.skips)
      message = t('msg.tag.speed', { n: 5 * run.stats.skips })
      break
    case 'economy': {
      const n = Math.min(Math.max(0, run.money), 40)
      gain(n)
      message = t('msg.tag.economy', { n })
      break
    }
    case 'orbital': {
      const hid = pick(run, REGULAR_HANDS)
      run.handLevels[hid] = (run.handLevels[hid] || 1) + 3
      message = t('msg.tag.orbital', { hand: dataName('hands', hid, HAND_BY_ID[hid].name), level: run.handLevels[hid] })
      break
    }
    case 'charm':
      openPack(run, 'arcana', 'mega', { source: 'tag' })
      packOpened = true
      message = t('msg.tag.charm')
      break
    case 'standard':
      openPack(run, 'standard', 'mega', { source: 'tag' })
      packOpened = true
      message = t('msg.tag.standard')
      break
    case 'meteor':
      openPack(run, 'celestial', 'mega', { source: 'tag' })
      packOpened = true
      message = t('msg.tag.meteor')
      break
    case 'buffoon':
      openPack(run, 'buffoon', 'mega', { source: 'tag' })
      packOpened = true
      message = t('msg.tag.buffoon')
      break
    case 'ethereal':
      openPack(run, 'spectral', 'normal', { source: 'tag' })
      packOpened = true
      message = t('msg.tag.ethereal')
      break
    default:
      message = t('msg.tag.collected')
  }
  return {
    ok: true, tagId, tagName: dataName('tags', tagId, tag.name), tagDesc: dataDesc('tags', tagId, tag.desc), tagIcon: tag.icon,
    message, moneyGained, packOpened,
  }
}

// ---------------------------------------------------------------------------
// Booster packs
// ---------------------------------------------------------------------------
function generatePackOptions(run, typeId, size) {
  const type = PACK_TYPES[typeId]
  const count = type.counts[size]
  const picks = type.picks[size]
  const options = []

  if (typeId === 'arcana') {
    const tarots = shuffle(run, TAROT_IDS)
    const spectrals = shuffle(run, SPECTRAL_IDS)
    let ti = 0
    let si = 0
    for (let i = 0; i < count; i++) {
      if (hasVoucher(run, 'omen_globe') && rand(run) < 0.2 && si < spectrals.length) {
        options.push({ kind: 'consumable', consumableKind: 'spectral', id: spectrals[si++], taken: false })
      } else {
        options.push({ kind: 'consumable', consumableKind: 'tarot', id: tarots[ti++ % tarots.length], taken: false })
      }
    }
  } else if (typeId === 'celestial') {
    const pool = shuffle(run, availablePlanets(run))
    let ids = pool.slice(0, count)
    if (hasVoucher(run, 'telescope')) {
      const mp = mostPlayedHand(run, true)
      const pid = planetForHand(mp)
      if (pid && !ids.includes(pid)) {
        if (ids.length < count) ids.push(pid)
        else ids[count - 1] = pid
      }
    }
    while (ids.length < count) ids.push('pluto')
    options.push(...ids.map((id) => ({ kind: 'consumable', consumableKind: 'planet', id, taken: false })))
  } else if (typeId === 'standard') {
    for (let i = 0; i < count; i++) {
      const rank = pick(run, RANKS).value
      const suit = pick(run, SUIT_IDS)
      const enhancement = rand(run) < 0.4 ? pick(run, Object.keys(ENHANCEMENTS)) : null
      const seal = rand(run) < 0.2 ? pick(run, Object.keys(SEALS)) : null
      const edition = cardEditionRoll(run)
      options.push({ kind: 'standard', card: { rank, suit, enhancement, edition, seal, permChips: 0 }, taken: false })
    }
  } else if (typeId === 'buffoon') {
    const used = []
    for (let i = 0; i < count; i++) {
      const rar = weightedRarity(run)
      const id = randomJokerId(run, rar, used)
      used.push(id)
      options.push({ kind: 'joker', id, edition: jokerEditionRoll(run), taken: false })
    }
  } else if (typeId === 'spectral') {
    const pool = shuffle(run, SPECTRAL_IDS)
    for (let i = 0; i < count; i++) {
      const id = pool[i % pool.length]
      options.push({ kind: 'consumable', consumableKind: 'spectral', id, taken: false })
    }
  }
  return { options, picks }
}

export function openPack(run, typeId, size, opts = {}) {
  const { options, picks } = generatePackOptions(run, typeId, size)
  const pack = {
    type: typeId, size, options, picksLeft: picks, totalPicks: picks,
    source: opts.source || 'shop',
    returnTo: opts.source === 'tag' ? 'blind-select' : 'shop',
  }
  run.selected = []
  run.forcedCard = null
  // Arcana and Spectral packs deal a hand from the deck so Tarot/Spectral effects have targets.
  if (typeId === 'arcana' || typeId === 'spectral') {
    const prevHand = [...run.hand]
    const prevSet = new Set(prevHand)
    const pool = shuffle(run, Object.keys(run.cards).filter((id) => !prevSet.has(id)))
    for (const id of prevHand) if (run.cards[id]) pool.push(id)
    pack.prev = { hand: prevHand }
    run.hand = pool.slice(0, Math.max(0, getHandSize(run)))
    for (const id of run.hand) if (run.cards[id]) run.cards[id].faceDown = false
    sortHand(run)
  }
  run.pack = pack
  run.phase = 'pack'
  return run.pack
}

export function closePack(run) {
  if (run.phase !== 'pack' || !run.pack) return { ok: false, reason: t('msg.noPackOpen') }
  const ret = run.pack.returnTo
  const prev = run.pack.prev
  run.pack = null
  run.phase = ret === 'shop' ? 'shop' : 'blind-select'
  run.selected = []
  if (prev) run.hand = (prev.hand || []).filter((id) => run.cards[id])
  return { ok: true }
}

export function usePackOption(run, index) {
  if (run.phase !== 'pack' || !run.pack) return { ok: false, reason: t('msg.noPackOpen') }
  const pack = run.pack
  const opt = pack.options[index]
  if (!opt) return { ok: false, reason: t('msg.optionUnavailable') }
  if (opt.taken) return { ok: false, reason: t('msg.optionTaken') }
  if (pack.picksLeft <= 0) return { ok: false, reason: t('msg.noPicksLeft') }

  let message = ''
  if (opt.kind === 'standard') {
    const spec = opt.card
    makeCard(run, spec.rank, spec.suit, {
      enhancement: spec.enhancement || null, edition: spec.edition || 'base',
      seal: spec.seal || null, permChips: 0,
    })
    opt.taken = true
    pack.picksLeft -= 1
    message = t('msg.addedToDeck', { card: `${spec.enhancement ? dataName('enh', spec.enhancement, ENHANCEMENTS[spec.enhancement].name) + ' ' : ''}${rankLabel(spec.rank)}${suitSymbol(spec.suit)}` })
  } else if (opt.kind === 'joker') {
    if (!canAddJoker(run, opt.edition)) return { ok: false, reason: t('msg.noJokerSlotPack') }
    run.jokers.push(makeJoker(run, opt.id, opt.edition))
    opt.taken = true
    pack.picksLeft -= 1
    message = t('msg.tookJoker', { joker: dataName('jokers', opt.id, JOKERS[opt.id].name) })
  } else if (opt.kind === 'consumable') {
    const item = { kind: opt.consumableKind, id: opt.id }
    const check = canUseConsumable(run, item, { fromPack: true })
    if (!check.ok) return check
    const res = applyConsumableEffect(run, item, { fromPack: true })
    run.selected = []
    sortHand(run)
    opt.taken = true
    pack.picksLeft -= 1
    message = res.message
  } else {
    return { ok: false, reason: t('msg.unknownPackOption') }
  }

  let closed = false
  if (pack.picksLeft <= 0) {
    closePack(run)
    closed = true
  }
  return { ok: true, message, closed }
}

function rankLabel(rank) {
  return RANKS.find((r) => r.value === rank)?.label || ''
}
function suitSymbol(suit) {
  return { spades: '♠', hearts: '♥', clubs: '♣', diamonds: '♦' }[suit] || ''
}
