// Tarot, Planet and Spectral card effects.
import {
  TAROTS, TAROT_IDS, PLANETS, SPECTRALS, ENHANCEMENTS, RANKS,
  SUIT_IDS, JOKERS, HANDS, HAND_BY_ID,
} from '../data.js'
import {
  pick, shuffle, round2, newUid, makeCard, copyCard, destroyCard, cardShort,
  consumableSlots, canAddJoker, makeJoker, jokerSellValue, availablePlanets,
  weightedRarity, randomJokerId, listedChance, weightedPick, effectiveJokers,
} from './core.js'
import { sortHand } from './run.js'
import { t } from '../i18n.js'
import { dataName } from '../i18n-data.js'

function consumableName(item) {
  const kind = item?.kind === 'tarot' ? 'tarots' : item?.kind === 'planet' ? 'planets' : item?.kind === 'spectral' ? 'spectrals' : ''
  const def = getConsumableDef(item)
  return kind ? dataName(kind, item.id, def?.name || '') : (def?.name || '')
}

export function getConsumableDef(item) {
  if (!item) return null
  if (item.kind === 'tarot') return TAROTS[item.id]
  if (item.kind === 'planet') return PLANETS[item.id]
  if (item.kind === 'spectral') return SPECTRALS[item.id]
  return null
}

export function consumableTarget(item) {
  const def = getConsumableDef(item)
  return def?.target || { min: 0, max: 0 }
}

function selectedTargets(run) {
  return run.hand.map((id) => run.cards[id]).filter((c) => c && run.selected.includes(c.id))
}

function freeSlotsAfterUse(run, item, fromPack) {
  let used = run.consumables.length
  if (!fromPack) {
    const idx = run.consumables.findIndex((c) => c.uid === item.uid)
    if (idx >= 0) used -= 1
  }
  return consumableSlots(run) - used
}

export function canUseConsumable(run, item, opts = {}) {
  const fromPack = !!opts.fromPack
  const def = getConsumableDef(item)
  if (!def) return { ok: false, reason: t('msg.unknownCard') }
  if (fromPack) {
    if (run.phase !== 'pack') return { ok: false, reason: t('msg.useInPackOnly') }
  } else {
    if (!['playing', 'shop', 'pack', 'blind-select'].includes(run.phase)) {
      return { ok: false, reason: t('msg.usePhase') }
    }
    if (!run.consumables.some((c) => c.uid === item.uid)) return { ok: false, reason: t('msg.notInConsumables') }
  }
  const targets = selectedTargets(run)
  if (item.kind === 'planet') {
    if (!PLANETS[item.id]) return { ok: false, reason: t('msg.unknownPlanet') }
    return { ok: true }
  }
  const target = def.target || { min: 0, max: 0 }
  if (target.max > 0 && (targets.length < target.min || targets.length > target.max)) {
    const need = target.min === target.max ? `${target.min}` : `${target.min}–${target.max}`
    return { ok: false, reason: t('msg.selectCardsFirst', { need }) }
  }
  const free = freeSlotsAfterUse(run, item, fromPack)

  if (item.kind === 'tarot') {
    if (item.id === 'fool') {
      const lu = run.lastUsedConsumable
      if (!lu || !getConsumableDef(lu)) return { ok: false, reason: t('msg.noLastConsumable') }
      if (free < 1) return { ok: false, reason: t('msg.noRoomCard') }
    }
    if (item.id === 'high_priestess' || item.id === 'emperor') {
      if (free < 1) return { ok: false, reason: t('msg.noRoomCards') }
    }
    if (item.id === 'wheel') {
      if (!run.jokers.length) return { ok: false, reason: t('msg.needJokerWheel') }
      if (!run.jokers.some((j) => j.edition === 'base')) return { ok: false, reason: t('msg.allJokersEdition') }
    }
    if (item.id === 'judgement' && !canAddJoker(run, 'base')) {
      return { ok: false, reason: t('msg.noEmptyJokerSlot') }
    }
  }
  if (item.kind === 'spectral') {
    if (['familiar', 'grim', 'sigil', 'ouija', 'immolate'].includes(item.id) && !run.hand.length) {
      return { ok: false, reason: t('msg.needHandCard') }
    }
    if (item.id === 'aura' && targets[0]?.edition && targets[0].edition !== 'base') {
      return { ok: false, reason: t('msg.auraNoEdition') }
    }
    if (item.id === 'wraith' && !canAddJoker(run, 'base')) {
      return { ok: false, reason: t('msg.noEmptyJokerSlot') }
    }
  }
  return { ok: true }
}

function addConsumable(run, kind, id) {
  const item = { uid: newUid(run, 'c'), kind, id }
  run.consumables.push(item)
  return item
}

function addEnhancedCardToHand(run, rankPool, enhancement = null) {
  const rank = pick(run, rankPool)
  const suit = pick(run, SUIT_IDS)
  const enh = enhancement || pick(run, Object.keys(ENHANCEMENTS))
  const id = makeCard(run, rank, suit, { enhancement: enh })
  run.hand.push(id)
  return run.cards[id]
}

function applyTarot(run, item, targets) {
  const id = item.id
  const cards = [...targets]
  switch (id) {
    case 'fool': {
      const lu = run.lastUsedConsumable
      addConsumable(run, lu.kind, lu.id)
      return { message: t('msg.foolCreated', { name: consumableName(lu) }), keepLastUsed: true }
    }
    case 'magician':
      cards.forEach((c) => { c.enhancement = 'lucky' })
      return { message: t('msg.magicianMade', { n: cards.length }) }
    case 'high_priestess': {
      const free = Math.min(2, freeSlotsAfterUse(run, item, false))
      const pool = shuffle(run, availablePlanets(run))
      const made = []
      for (let i = 0; i < free && i < pool.length; i++) { addConsumable(run, 'planet', pool[i]); made.push(dataName('planets', pool[i], PLANETS[pool[i]].name)) }
      return { message: made.length ? t('msg.highPriestessCreated', { names: made.join(t('common.and')) }) : t('msg.noRoomPlanet') }
    }
    case 'empress':
      cards.forEach((c) => { c.enhancement = 'mult' })
      return { message: t('msg.empressMade', { n: cards.length }) }
    case 'emperor': {
      const free = Math.min(2, freeSlotsAfterUse(run, item, false))
      const pool = shuffle(run, TAROT_IDS)
      const made = []
      for (let i = 0; i < free && i < pool.length; i++) { addConsumable(run, 'tarot', pool[i]); made.push(dataName('tarots', pool[i], TAROTS[pool[i]].name)) }
      return { message: made.length ? t('msg.emperorCreated', { names: made.join(t('common.and')) }) : t('msg.noRoomTarot') }
    }
    case 'hierophant':
      cards.forEach((c) => { c.enhancement = 'bonus' })
      return { message: t('msg.hierophantMade', { n: cards.length }) }
    case 'lovers':
      cards[0].enhancement = 'wild'
      return { message: t('msg.becameEnh', { card: cardShort(cards[0]), enh: dataName('enh', 'wild', 'Wild') }) }
    case 'chariot':
      cards[0].enhancement = 'steel'
      return { message: t('msg.becameEnh', { card: cardShort(cards[0]), enh: dataName('enh', 'steel', 'Steel') }) }
    case 'justice':
      cards[0].enhancement = 'glass'
      return { message: t('msg.becameEnh', { card: cardShort(cards[0]), enh: dataName('enh', 'glass', 'Glass') }) }
    case 'hermit': {
      const gain = Math.min(Math.max(0, run.money), 20)
      run.money += gain
      return { message: t('msg.hermitGave', { gain }) }
    }
    case 'wheel': {
      const eligible = run.jokers.filter((j) => j.edition === 'base')
      if (eligible.length && listedRoll(run, 1, 4)) {
        const j = pick(run, eligible)
        j.edition = pickEdition(run)
        const ed = dataName('editions', j.edition, j.edition === 'foil' ? 'Foil' : j.edition === 'holographic' ? 'Holographic' : 'Polychrome')
        return { message: t('msg.wheelGave', { edition: ed, joker: dataName('jokers', j.id, JOKERS[j.id].name) }) }
      }
      return { message: t('msg.wheelNothing') }
    }
    case 'strength': {
      const changed = []
      for (const c of cards) {
        if (c.enhancement === 'stone') continue
        c.rank = c.rank === 14 ? 2 : c.rank + 1
        changed.push(cardShort(c))
      }
      return { message: changed.length ? t('msg.strengthRaised', { names: changed.join(t('common.and')) }) : t('msg.strengthStone') }
    }
    case 'hanged_man': {
      const names = cards.map(cardShort)
      cards.forEach((c) => destroyCard(run, c.id))
      return { message: t('msg.hangedDestroyed', { names: names.join(t('common.and')) }) }
    }
    case 'death': {
      const ordered = run.hand.map((hid) => run.cards[hid]).filter((c) => c && run.selected.includes(c.id))
      const left = ordered[0]
      const right = ordered[1]
      if (!left || !right) return { message: t('msg.deathNeedsTwo') }
      left.rank = right.rank
      left.suit = right.suit
      left.enhancement = right.enhancement
      left.edition = right.edition
      left.seal = right.seal
      left.permChips = right.permChips || 0
      return { message: t('msg.deathTurned', { card: cardShort(right) }) }
    }
    case 'temperance': {
      const total = Math.min(50, run.jokers.reduce((s, j) => s + jokerSellValue(run, j), 0))
      run.money += total
      return { message: t('msg.temperanceGave', { total }) }
    }
    case 'devil':
      cards[0].enhancement = 'gold'
      return { message: t('msg.becameEnh', { card: cardShort(cards[0]), enh: dataName('enh', 'gold', 'Gold') }) }
    case 'tower':
      cards[0].enhancement = 'stone'
      return { message: t('msg.becameEnh', { card: cardShort(cards[0]), enh: dataName('enh', 'stone', 'Stone') }) }
    case 'star': case 'moon': case 'sun': case 'world': {
      const suit = { star: 'diamonds', moon: 'clubs', sun: 'hearts', world: 'spades' }[id]
      let n = 0
      for (const c of cards) { if (c.enhancement === 'stone') continue; c.suit = suit; n += 1 }
      return { message: t('msg.convertedSuit', { n, suit: t('suit.' + suit) }) }
    }
    case 'judgement': {
      const rarity = weightedRarity(run)
      const jid = randomJokerId(run, rarity)
      run.jokers.push(makeJoker(run, jid, 'base'))
      return { message: t('msg.judgementCreated', { joker: dataName('jokers', jid, JOKERS[jid].name) }) }
    }
    default:
      return { message: t('msg.nothingHappened') }
  }
}

function listedRoll(run, num, den) {
  return listedChance(run, num, den)
}

// Foil 50%, Holographic 35%, Polychrome 15% after a successful edition roll.
function pickEdition(run) {
  return weightedPick(run, [['foil', 50], ['holographic', 35], ['polychrome', 15]])
}

function applyPlanet(run, item) {
  const p = PLANETS[item.id]
  if (!p) return { message: t('msg.nothingHappened') }
  const hand = HAND_BY_ID[p.hand]
  run.handLevels[p.hand] = (run.handLevels[p.hand] || 1) + 1
  run.stats.planetsUsed += 1
  run.usedPlanets[p.id] = true
  for (const e of effectiveJokers(run)) {
    if (e.active && !e.isCopy && e.defId === 'constellation' && e.state) {
      e.state.constX = round2((e.state.constX || 1) + 0.1)
    }
  }
  run.lastUsedConsumable = { kind: 'planet', id: p.id }
  return { message: t('msg.planetUpgraded', { planet: dataName('planets', p.id, p.name), hand: dataName('hands', p.hand, hand.name), level: run.handLevels[p.hand] }) }
}

function applySpectral(run, item, targets) {
  const id = item.id
  switch (id) {
    case 'familiar': {
      const victimId = pick(run, run.hand)
      const victim = run.cards[victimId]
      const vName = cardShort(victim)
      destroyCard(run, victimId)
      for (let i = 0; i < 3; i++) addEnhancedCardToHand(run, [11, 12, 13])
      return { message: t('msg.familiarDestroyed', { card: vName }) }
    }
    case 'grim': {
      const victimId = pick(run, run.hand)
      const victim = run.cards[victimId]
      const vName = cardShort(victim)
      destroyCard(run, victimId)
      for (let i = 0; i < 2; i++) addEnhancedCardToHand(run, [14])
      return { message: t('msg.grimDestroyed', { card: vName }) }
    }
    case 'incantation': {
      for (let i = 0; i < 4; i++) addEnhancedCardToHand(run, [2, 3, 4, 5, 6, 7, 8, 9, 10])
      return { message: t('msg.incantationAdded') }
    }
    case 'talisman': targets[0].seal = 'gold'; return { message: t('msg.gainedSeal', { card: cardShort(targets[0]), seal: dataName('seals', 'gold', 'Gold Seal') }) }
    case 'deja_vu': targets[0].seal = 'red'; return { message: t('msg.gainedSeal', { card: cardShort(targets[0]), seal: dataName('seals', 'red', 'Red Seal') }) }
    case 'trance': targets[0].seal = 'blue'; return { message: t('msg.gainedSeal', { card: cardShort(targets[0]), seal: dataName('seals', 'blue', 'Blue Seal') }) }
    case 'medium': targets[0].seal = 'purple'; return { message: t('msg.gainedSeal', { card: cardShort(targets[0]), seal: dataName('seals', 'purple', 'Purple Seal') }) }
    case 'aura': {
      const ed = pickEdition(run)
      targets[0].edition = ed
      return { message: t('msg.gainedEdition', { card: cardShort(targets[0]), edition: dataName('editions', ed, ed === 'foil' ? 'Foil' : ed === 'holographic' ? 'Holographic' : 'Polychrome') }) }
    }
    case 'wraith': {
      const jid = randomJokerId(run, 'rare')
      run.jokers.push(makeJoker(run, jid, 'base'))
      run.money = 0
      return { message: t('msg.wraithCreated', { joker: dataName('jokers', jid, JOKERS[jid].name) }) }
    }
    case 'sigil': {
      const suit = pick(run, SUIT_IDS)
      for (const hid of run.hand) { const c = run.cards[hid]; if (c && c.enhancement !== 'stone') c.suit = suit }
      return { message: t('msg.sigilConverted', { suit: t('suit.' + suit) }) }
    }
    case 'ouija': {
      const rank = pick(run, RANKS).value
      for (const hid of run.hand) { const c = run.cards[hid]; if (c && c.enhancement !== 'stone') c.rank = rank }
      run.handSizePenalty = (run.handSizePenalty || 0) + 1
      return { message: t('msg.ouijaConverted', { rank: RANKS.find((r) => r.value === rank).label }) }
    }
    case 'immolate': {
      const ids = shuffle(run, run.hand).slice(0, 5)
      const n = ids.length
      ids.forEach((cid) => destroyCard(run, cid))
      run.money += 20
      return { message: t('msg.immolateDestroyed', { n }) }
    }
    case 'cryptid': {
      const c = targets[0]
      for (let i = 0; i < 2; i++) {
        const copy = copyCard(run, c)
        run.hand.push(copy.id)
      }
      return { message: t('msg.cryptidCreated', { card: cardShort(c) }) }
    }
    case 'black_hole': {
      for (const h of HANDS) run.handLevels[h.id] = (run.handLevels[h.id] || 1) + 1
      return { message: t('msg.blackHoleUpgraded') }
    }
    default:
      return { message: t('msg.nothingHappened') }
  }
}

export function applyConsumableEffect(run, item, opts = {}) {
  const targets = selectedTargets(run)
  let res
  if (item.kind === 'planet') {
    res = applyPlanet(run, item)
  } else if (item.kind === 'tarot') {
    res = applyTarot(run, item, targets)
    run.stats.tarotsUsed += 1
    if (!res.keepLastUsed) run.lastUsedConsumable = { kind: 'tarot', id: item.id }
  } else if (item.kind === 'spectral') {
    res = applySpectral(run, item, targets)
    run.stats.spectralsUsed += 1
  } else {
    res = { message: t('msg.nothingHappened') }
  }
  return res
}

export function useConsumable(run, uid) {
  const idx = run.consumables.findIndex((c) => c.uid === uid)
  if (idx < 0) return { ok: false, reason: t('msg.notInConsumables') }
  const item = run.consumables[idx]
  const check = canUseConsumable(run, item, { fromPack: false })
  if (!check.ok) return check
  const before = { kind: item.kind, id: item.id }
  run.consumables.splice(idx, 1)
  const res = applyConsumableEffect(run, item, { fromPack: false })
  run.selected = []
  if (run.phase === 'playing') sortHand(run)
  return { ok: true, message: res.message, item: before }
}

export function sellConsumable(run, uid) {
  if (!['playing', 'shop', 'pack', 'blind-select'].includes(run.phase)) return { ok: false, reason: t('msg.cannotSellNow') }
  const idx = run.consumables.findIndex((c) => c.uid === uid)
  if (idx < 0) return { ok: false, reason: t('msg.notInConsumables') }
  const item = run.consumables[idx]
  const value = Math.max(1, Math.floor(requirePrice(run, item) / 2))
  run.consumables.splice(idx, 1)
  run.money += value
  // Campfire gains X0.25 Mult whenever any Joker or consumable is sold.
  for (const j of run.jokers) {
    if (j.id === 'campfire') j.st.campX = round2((j.st.campX || 1) + 0.25)
  }
  return { ok: true, message: t('msg.soldConsumable', { name: consumableName(item), value }), value }
}

function requirePrice(run, item) {
  // Mirrors discountedPrice without importing more shop state.
  const base = item.kind === 'spectral' ? 4 : 3
  let d = 1
  if (run.vouchers.includes('liquidation')) d = 0.5
  else if (run.vouchers.includes('clearance_sale')) d = 0.75
  return Math.max(1, Math.ceil(base * d - 0.5))
}

export { addConsumable, freeSlotsAfterUse }
