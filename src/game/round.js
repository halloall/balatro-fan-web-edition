// Playing, discarding, and scoring hands.
import { RANK_LABEL, SUITS, TAROT_IDS, TAROTS, JOKERS, HAND_BY_ID, PLANETS } from '../data.js'
import {
  evaluateHand, getHandBase, effectiveJokers, cardDebuffed, isFace, cardShort,
  cardIsSuit, listedChance, copyCard, destroyCard, jokerSlots, hasVoucher,
  consumableSlots, newUid, planetForHand, pick, round2, mostPlayedHand, makeCard,
  getHandSize, rankChips, fmtX,
} from './core.js'
import { drawCards, sortHand, setForcedCard, chooseCrimsonDisable, selectedCards } from './run.js'
import { finishRoundWin } from './cashout.js'
import { t } from '../i18n.js'
import { dataName, dataDesc } from '../i18n-data.js'

function handLabel(id, fallback = '') {
  return dataName('hands', id, fallback || HAND_BY_ID[id]?.name || '')
}

function glassBreakChance(run) {
  return listedChance(run, 1, 4)
}

export function playHand(run) {
  if (run.phase !== 'playing' || !run.blind) return { ok: false, reason: t('msg.noBlindPlaying') }
  const playedCards = selectedCards(run)
  if (!playedCards.length) return { ok: false, reason: t('msg.selectToPlay') }
  if (playedCards.length > 5) return { ok: false, reason: t('msg.canPlayUpTo5') }
  const playedIds = playedCards.map((c) => c.id)
  const bossId = run.blind.bossId
  const wasFinalHand = run.handsLeft <= 1
  const wasFirstHand = run.round.handsPlayed === 0
  const playedThisRound = [...run.round.playedHands]

  run.handsLeft = Math.max(0, run.handsLeft - 1)
  run.stats.cardsPlayed += playedCards.length
  run.stats.handsPlayed += 1
  run.hand = run.hand.filter((id) => !playedIds.includes(id))
  run.selected = []
  run.forcedCard = null
  run.played = [...playedIds]

  const E = []
  const note = (text, icon = '•') => E.push({ type: 'note', text, icon })

  // Immediate boss costs / triggers
  if (bossId === 'tooth') {
    const loss = playedCards.length
    run.money -= loss
    note(t('msg.toothTakes', { loss }), '🦷')
  }

  const ev = evaluateHand(run, playedIds)
  const handId = ev.handId
  const displayName = ev.displayName
  run.discovered[handId] = true

  // The Arm lowers the hand's level before it scores (never below 1).
  let armDropped = false
  if (bossId === 'arm' && (run.handLevels[handId] || 1) > 1) {
    run.handLevels[handId] -= 1
    armDropped = true
    note(t('msg.armLowered', { hand: handLabel(handId), level: run.handLevels[handId] }), '💪')
  }
  const baseDef = getHandBase(run, handId)
  let baseChips = baseDef.chips
  let baseMult = baseDef.mult
  if (bossId === 'flint') {
    baseChips = Math.ceil(baseChips / 2)
    baseMult = Math.ceil(baseMult / 2)
  }

  // Hand-type restrictions from Boss Blinds
  let restriction = ''
  if (bossId === 'psychic' && playedCards.length < 5) restriction = t('msg.psychicDemands')
  else if (bossId === 'eye' && playedThisRound.includes(handId)) restriction = t('msg.eyeForbids', { hand: handLabel(handId) })
  else if (bossId === 'mouth' && run.round.firstHandType && run.round.firstHandType !== handId) {
    restriction = t('msg.mouthAllows', { hand: handLabel(run.round.firstHandType) })
  }
  const valid = !restriction

  // The Ox uses the most played hand as it stood at the start of this Ante.
  if (bossId === 'ox' && valid) {
    const mp = run.anteStartMostPlayed || mostPlayedHand(run, true)
    if (mp && mp === handId) {
      run.money = 0
      note(t('msg.oxWipes'), '🐂')
    }
  }

  const effAll = effectiveJokers(run)
  const activeEff = effAll.filter((e) => e.active)
  const smeared = activeEff.some((e) => e.defId === 'smeared_joker')
  let scoringIds = valid ? ev.scoringIds.filter((id) => run.cards[id] && !cardDebuffed(run, run.cards[id])) : []
  const destroyedIds = new Set()

  let chips = 0
  let mult = 0
  let total = 0
  let finalChips = 0
  let finalMult = 0

  if (valid) {
    chips = baseChips
    mult = baseMult
    E.push({ type: 'hand', name: displayName, handId, level: baseDef.level, chips, mult, royal: ev.royal })

    const pushChips = (amount, label, cardId = null) => {
      if (!amount) return
      chips += amount
      E.push({ type: 'chips', amount, label, cardId, total: chips })
    }
    const pushMult = (amount, label, cardId = null) => {
      if (!amount) return
      mult += amount
      E.push({ type: 'mult', amount, label, cardId, total: mult })
    }
    const pushX = (x, label, cardId = null) => {
      if (x === 1) return
      mult *= x
      E.push({ type: 'xmult', x, label, cardId, total: mult })
    }
    const pushMoney = (amount, label, cardId = null) => {
      if (!amount) return
      run.money += amount
      E.push({ type: 'money', amount, label, cardId })
    }

    const faceCardsInScoring = scoringIds.filter((id) => isFace(run.cards[id]))
    const firstFaceId = faceCardsInScoring[0] || null
    const firstScoringId = scoringIds[0] || null
    const duskCount = activeEff.filter((e) => e.defId === 'dusk').length
    const chadCount = activeEff.filter((e) => e.defId === 'hanging_chad').length

    // 1. Scored cards, left to right, with retriggers.
    for (const id of scoringIds) {
      const card = run.cards[id]
      if (!card) continue
      const isFirst = id === firstScoringId
      const triggers = 1 + (card.seal === 'red' ? 1 : 0) + (wasFinalHand ? duskCount : 0) + (isFirst ? chadCount * 2 : 0)
      const face = isFace(card)
      for (let ti = 0; ti < triggers; ti++) {
        if (destroyedIds.has(id)) break
        const tr = triggers > 1 ? ` (${ti + 1}/${triggers})` : ''
        const enh = card.enhancement
        // Base chips of the card
        const base = (enh === 'stone' ? 50 : rankChips(card)) + (card.permChips || 0) + (enh === 'bonus' ? 30 : 0)
        pushChips(base, `${cardShort(card)}${tr}`, id)
        // Enhancement
        if (enh === 'mult') pushMult(4, `${t('score.multCard')}${tr}`, id)
        if (enh === 'glass') pushX(2, `${t('score.glassCard')}${tr}`, id)
        if (enh === 'lucky') {
          if (listedChance(run, 1, 5)) pushMult(20, `${t('score.lucky')}${tr}`, id)
          if (listedChance(run, 1, 15)) pushMoney(20, `${t('score.lucky')}${tr}`, id)
        }
        // Seal
        if (card.seal === 'gold') pushMoney(3, `${t('score.goldSeal')}${tr}`, id)
        // Card edition
        if (card.edition === 'foil') pushChips(50, `${dataName('editions', 'foil', 'Foil')}${tr}`, id)
        if (card.edition === 'holographic') pushMult(10, `${dataName('editions', 'holographic', 'Holographic')}${tr}`, id)
        if (card.edition === 'polychrome') pushX(1.5, `${dataName('editions', 'polychrome', 'Polychrome')}${tr}`, id)

        // Jokers that trigger when this card scores
        for (const e of activeEff) {
          if (destroyedIds.has(id)) break
          const st = e.state
          switch (e.defId) {
            case 'greedy_joker': if (cardIsSuit(card, 'diamonds', smeared)) pushMult(3, e.label, id); break
            case 'lusty_joker': if (cardIsSuit(card, 'hearts', smeared)) pushMult(3, e.label, id); break
            case 'wrathful_joker': if (cardIsSuit(card, 'spades', smeared)) pushMult(3, e.label, id); break
            case 'gluttonous_joker': if (cardIsSuit(card, 'clubs', smeared)) pushMult(3, e.label, id); break
            case 'scary_face': if (face) pushChips(30, e.label, id); break
            case 'smiley_face': if (face) pushMult(5, e.label, id); break
            case 'even_steven':
              if (!isStoneCard(card) && card.rank <= 10 && card.rank % 2 === 0) pushMult(4, e.label, id)
              break
            case 'odd_todd':
              if (!isStoneCard(card) && (card.rank === 14 || (card.rank <= 9 && card.rank % 2 === 1))) pushChips(31, e.label, id)
              break
            case 'scholar':
              if (!isStoneCard(card) && card.rank === 14) { pushChips(20, e.label, id); pushMult(4, e.label, id) }
              break
            case 'fibonacci':
              if (!isStoneCard(card) && [14, 2, 3, 5, 8].includes(card.rank)) pushMult(8, e.label, id)
              break
            case 'photograph': if (face && id === firstFaceId) pushX(2, e.label, id); break
            case 'business_card':
              if (face && listedChance(run, 1, 2)) pushMoney(2, e.label, id)
              break
            case 'bloodstone':
              if (cardIsSuit(card, 'hearts', smeared) && listedChance(run, 1, 2)) pushX(1.5, e.label, id)
              break
            case 'arrowhead': if (cardIsSuit(card, 'spades', smeared)) pushChips(50, e.label, id); break
            case 'onyx_agate': if (cardIsSuit(card, 'clubs', smeared)) pushMult(7, e.label, id); break
            case 'rough_gem':
              if (cardIsSuit(card, 'diamonds', smeared)) pushMoney(1, e.label, id)
              break
            case 'ancient_joker':
              if (st.suit && cardIsSuit(card, st.suit, smeared)) pushX(1.5, e.label, id)
              break
            case 'hiker':
              card.permChips = (card.permChips || 0) + 5
              note(t('msg.hikerGains', { joker: e.label, card: cardShort(card) }), '⛰️')
              break
            case 'wee_joker':
              if (!e.isCopy && !isStoneCard(card) && card.rank === 2) {
                st.weeChips = (st.weeChips || 0) + 8
                note(t('msg.weeGains', { joker: e.label, chips: st.weeChips }), '🍼')
              }
              break
            case 'vampire':
              if (!e.isCopy && card.enhancement) {
                card.enhancement = null
                st.vampX = round2((st.vampX || 1) + 0.1)
                note(t('msg.vampireAbsorbed', { joker: e.label, mult: fmtX(st.vampX) }), '🧛')
              }
              break
            case 'midas_mask':
              if (!e.isCopy && face && card.enhancement !== 'gold') {
                card.enhancement = 'gold'
                note(t('msg.midasGold', { joker: e.label, card: cardShort(card) }), '🎭')
              }
              break
            default:
              break
          }
        }
      }
      // Glass cards can break after they finish scoring.
      if (!destroyedIds.has(id) && run.cards[id]?.enhancement === 'glass' && glassBreakChance(run)) {
        destroyedIds.add(id)
        note(t('msg.glassBroke', { card: cardShort(card) }), '💥')
      }
    }

    // 2. Cards held in hand (Steel, Baron, Reserved Parking).
    const mimeCount = activeEff.filter((e) => e.defId === 'mime').length
    for (const hid of run.hand) {
      const card = run.cards[hid]
      if (!card || cardDebuffed(run, card)) continue
      // Red Seal adds one trigger, then each Mime (including Blueprint/Brainstorm copies) adds one.
      const trig = 1 + (card.seal === 'red' ? 1 : 0) + mimeCount
      for (let ti = 0; ti < trig; ti++) {
        const tr = trig > 1 ? ` (${ti + 1}/${trig})` : ''
        if (card.enhancement === 'steel') pushX(1.5, `${t('score.steel', { card: cardShort(card) })}${tr}`, hid)
        for (const e of activeEff) {
          if (e.defId === 'baron' && card.rank === 13 && card.enhancement !== 'stone') {
            pushX(1.5, `${e.label}${tr}`, hid)
          }
          if (e.defId === 'reserved_parking' && isFace(card) && listedChance(run, 1, 2)) {
            pushMoney(1, `${e.label}${tr}`, hid)
          }
        }
      }
    }

    // 3. Jokers in order, left to right.
    for (const e of activeEff) {
      const st = e.state
      const L = e.label
      switch (e.defId) {
        case 'joker': pushMult(4, L); break
        case 'jolly_joker': if (ev.contains.pair) pushMult(8, L); break
        case 'zany_joker': if (ev.contains.three) pushMult(12, L); break
        case 'mad_joker': if (ev.contains.two_pair) pushMult(10, L); break
        case 'crazy_joker': if (ev.contains.straight) pushMult(12, L); break
        case 'droll_joker': if (ev.contains.flush) pushMult(10, L); break
        case 'sly_joker': if (ev.contains.pair) pushChips(50, L); break
        case 'wily_joker': if (ev.contains.three) pushChips(100, L); break
        case 'clever_joker': if (ev.contains.two_pair) pushChips(80, L); break
        case 'devious_joker': if (ev.contains.straight) pushChips(100, L); break
        case 'crafty_joker': if (ev.contains.flush) pushChips(80, L); break
        case 'half_joker': if (playedCards.length <= 3) pushMult(20, L); break
        case 'banner': if (run.discardsLeft > 0) pushChips(30 * run.discardsLeft, `${L} ×${run.discardsLeft}`); break
        case 'abstract_joker': if (run.jokers.length) pushMult(3 * run.jokers.length, `${L} ×${run.jokers.length}`); break
        case 'blue_joker': {
          const n = run.drawPile.length
          if (n) pushChips(2 * n, t('score.labelDeckCount', { label: L, n }))
          break
        }
        case 'bootstraps': {
          const n = Math.floor(Math.max(0, run.money) / 5)
          if (n) pushMult(2 * n, t('score.labelMoneyHeld', { label: L, amount: n * 5 }))
          break
        }
        case 'gros_michel': pushMult(15, L); break
        case 'popcorn': if ((st.pop || 0) > 0) pushMult(st.pop, L); break
        case 'supernova': {
          const n = run.handPlayed[handId] || 0
          if (n) pushMult(n, `${L} ×${n}`)
          break
        }
        case 'ride_the_bus': if ((st.bus || 0) > 0) pushMult(st.bus, L); break
        case 'fortune_teller': if (run.stats.tarotsUsed > 0) pushMult(run.stats.tarotsUsed, L); break
        case 'green_joker': if ((st.green || 0) > 0) pushMult(st.green, L); break
        case 'erosion': {
          const below = Math.max(0, run.startingDeckSize - Object.keys(run.cards).length)
          if (below > 0) pushMult(4 * below, t('score.labelCardsBelow', { label: L, n: below }))
          break
        }
        case 'joker_stencil': {
          const n = 1 + Math.max(0, jokerSlots(run) - run.jokers.length)
          pushX(n, `${L} X${n}`)
          break
        }
        case 'vampire': pushX(st.vampX || 1, L); break
        case 'baseball_card': {
          const n = run.jokers.filter((j) => JOKERS[j.id]?.rarity === 'uncommon').length
          for (let i = 0; i < n; i++) pushX(1.5, `${L} (${i + 1}/${n})`)
          break
        }
        case 'card_sharp': if (playedThisRound.includes(handId)) pushX(3, L); break
        case 'blackboard': {
          const allBlack = run.hand.length > 0 && run.hand.every((hid) => {
            const c = run.cards[hid]
            return c && (cardIsSuit(c, 'spades', smeared) || cardIsSuit(c, 'clubs', smeared))
          })
          if (allBlack) pushX(3, L)
          break
        }
        case 'seeing_double': {
          const sc = scoringIds.map((id) => run.cards[id]).filter(Boolean)
          const hasClub = sc.some((c) => cardIsSuit(c, 'clubs', smeared))
          const hasOther = sc.some((c) => !cardIsSuit(c, 'clubs', smeared))
          if (hasClub && hasOther) pushX(2, L)
          break
        }
        case 'constellation': if ((st.constX || 1) !== 1) pushX(st.constX, L); break
        case 'campfire': if ((st.campX || 1) !== 1) pushX(st.campX, L); break
        case 'hit_the_road': if ((st.hitRoadX || 1) !== 1) pushX(st.hitRoadX, L); break
        case 'wee_joker': if ((st.weeChips || 0) > 0) pushChips(st.weeChips, L); break
        case 'to_do_list':
          if (st.hand === handId) pushMoney(4, L)
          break
        case 'stuntman': pushChips(250, L); break
        default:
          break
      }
      // Edition of the Joker itself (for copies, the edition of the copy source card).
      const srcJ = run.jokers[e.idx]
      const srcName = srcJ ? dataName('jokers', srcJ.id, JOKERS[srcJ.id]?.name || 'Joker') : L
      if (e.edition === 'foil') pushChips(50, `${dataName('editions', 'foil', 'Foil')} · ${srcName}`)
      if (e.edition === 'holographic') pushMult(10, `${dataName('editions', 'holographic', 'Holographic')} · ${srcName}`)
      if (e.edition === 'polychrome') pushX(1.5, `${dataName('editions', 'polychrome', 'Polychrome')} · ${srcName}`)
    }

    // 4. Observatory voucher: Planets held in the consumable area.
    if (hasVoucher(run, 'observatory')) {
      for (const c of run.consumables) {
        if (c.kind === 'planet' && PLANETS[c.id]?.hand === handId) pushX(1.5, t('score.observatory', { planet: dataName('planets', c.id, PLANETS[c.id].name) }))
      }
    }

    finalChips = chips
    finalMult = mult
    total = Math.max(0, Math.floor(chips * mult + 1e-9))

    // Post-scoring triggers that do not change chips or mult
    const scoredFace = scoringIds.some((id) => isFace(run.cards[id]))
    for (const e of activeEff) {
      if (e.isCopy) continue
      if (e.defId === 'ride_the_bus') e.state.bus = scoredFace ? 0 : (e.state.bus || 0) + 1
      if (e.defId === 'green_joker') e.state.green = (e.state.green || 0) + 1
    }
    for (const e of activeEff) {
      if (e.defId === 'space_joker' && listedChance(run, 1, 4)) {
        run.handLevels[handId] = (run.handLevels[handId] || 1) + 1
        note(t('msg.spaceUpgraded', { hand: handLabel(handId), level: run.handLevels[handId] }), '🚀')
      }
      if (e.defId === 'dna' && wasFirstHand && playedCards.length === 1) {
        const copy = copyCard(run, run.cards[playedIds[0]] || playedCards[0])
        run.hand.push(copy.id)
        note(t('msg.dnaCopy', { card: cardShort(playedCards[0]) }), '🧬')
      }
      if (e.defId === 'vagabond' && run.money <= 4) {
        const free = consumableSlots(run) - run.consumables.length
        if (free > 0) {
          const tid = pick(run, TAROT_IDS)
          run.consumables.push({ uid: newUid(run, 'c'), kind: 'tarot', id: tid })
          note(t('msg.vagabondCreated'), '🎒')
        }
      }
    }
    if (total > run.stats.bestHandScore) {
      run.stats.bestHandScore = total
      run.stats.bestHandName = displayName
      run.stats.bestHandId = handId
    }
  } else {
    E.push({ type: 'hand', name: displayName, handId, level: baseDef.level, chips: 0, mult: 0, blocked: true })
    note(restriction, '🚫')
  }

  // Total for the hand (even a blocked hand shows 0)
  E.push({ type: 'total', chips: valid ? finalChips : 0, mult: valid ? finalMult : 0, score: total })

  // Cleanup scored cards
  for (const id of destroyedIds) destroyCard(run, id)
  for (const id of playedIds) {
    if (run.cards[id]) run.discardPile.push(id)
  }
  run.played = []
  run.lastPlayedIds = playedIds.filter((id) => run.cards[id])
  run.lastHand = {
    handId, displayName, royal: ev.royal, chips: finalChips, mult: finalMult,
    score: total, level: baseDef.level, valid, restriction,
  }
  run.roundScore += total
  run.round.playedHands.push(handId)
  if (!run.round.firstHandType) run.round.firstHandType = handId
  run.round.handsPlayed += 1
  run.handPlayed[handId] = (run.handPlayed[handId] || 0) + 1
  for (const id of playedIds) if (!run.antePlayed.includes(id)) run.antePlayed.push(id)

  const result = {
    ok: true, events: E, score: total, handId, displayName, royal: ev.royal, valid,
    restriction, level: baseDef.level, finalChips: valid ? finalChips : 0, finalMult: valid ? finalMult : 0,
    baseChips: valid ? baseChips : 0, baseMult: valid ? baseMult : 0, playedIds, outcome: 'continue',
  }

  // Win?
  if (run.roundScore >= run.blind.target) {
    result.outcome = 'win'
    finishRoundWin(run, run.blind, run.lastHand)
    return result
  }
  // Out of hands?
  if (run.handsLeft <= 0) {
    result.outcome = 'lose'
    run.phase = 'gameover'
    const blindName = run.blind.type === 'boss' ? dataName('bosses', run.blind.bossId, run.blind.name) : run.blind.type === 'small' ? t('blind.small') : t('blind.big')
    run.gameOverReason = t('msg.didNotReachTarget', { blind: blindName })
    run.forcedCard = null
    run.selected = []
    return result
  }

  // Boss effects after the hand
  if (bossId === 'hook' && run.hand.length) {
    const shuffled = shuffleLocal(run, run.hand)
    const dropped = shuffled.slice(0, Math.min(2, shuffled.length))
    const names = dropped.map((id) => cardShort(run.cards[id]))
    run.hand = run.hand.filter((id) => !dropped.includes(id))
    for (const id of dropped) run.discardPile.push(id)
    E.push({ type: 'note', text: t('msg.hookDiscards', { cards: names.join(t('common.and')) }), icon: '🪝' })
  }

  // Draw for the next hand
  if (bossId === 'serpent') {
    drawCards(run, 3)
  } else {
    const need = getHandSize(run) - run.hand.length
    if (need > 0) drawCards(run, need, { forceFaceDown: bossId === 'fish' })
  }
  sortHand(run)

  if (!run.hand.length) {
    result.outcome = 'lose'
    run.phase = 'gameover'
    run.gameOverReason = t('msg.ranOutCards')
    return result
  }

  chooseCrimsonDisable(run)
  if (bossId === 'cerulean_bell') setForcedCard(run)
  else { run.selected = []; run.forcedCard = null }
  return result
}

function isStoneCard(card) {
  return card.enhancement === 'stone'
}

function shuffleLocal(run, arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    // Use a tiny inline RNG step to avoid importing rand twice in hot paths.
    const r = (run.rngState = (run.rngState + 0x6d2b79f5) >>> 0)
    let t = Math.imul(r ^ (r >>> 15), 1 | r)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    const j = Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// ---------------------------------------------------------------------------
// Discard
// ---------------------------------------------------------------------------
export function discardSelected(run) {
  if (run.phase !== 'playing' || !run.blind) return { ok: false, reason: t('msg.noBlindPlaying') }
  const cards = selectedCards(run)
  if (!cards.length) return { ok: false, reason: t('msg.selectToDiscard') }
  if (cards.length > 5) return { ok: false, reason: t('msg.canDiscardUpTo5') }
  if (run.discardsLeft <= 0) return { ok: false, reason: t('msg.noDiscardsLeft') }
  const ids = cards.map((c) => c.id)
  const bossId = run.blind.bossId
  const wasFirstDiscard = !run.round.firstDiscardDone
  run.discardsLeft -= 1
  run.round.discardsUsed += 1
  run.stats.discardsUsed += 1
  run.stats.cardsDiscarded += cards.length
  run.hand = run.hand.filter((id) => !ids.includes(id))
  run.selected = []
  run.forcedCard = null

  const notes = []
  const eff = effectiveJokers(run).filter((e) => e.active)

  // Burnt Joker upgrades the first discarded hand each round.
  if (wasFirstDiscard) {
    const burnt = eff.filter((e) => e.defId === 'burnt_joker')
    if (burnt.length) {
      const dEval = evaluateHand(run, ids)
      for (let i = 0; i < burnt.length; i++) run.handLevels[dEval.handId] = (run.handLevels[dEval.handId] || 1) + 1
      notes.push(t('msg.burntUpgraded', { hand: handLabel(dEval.handId), level: run.handLevels[dEval.handId] }))
    }
  }

  // Purple Seals create Tarot cards if there is room. Debuffed cards lose seals.
  for (const card of cards) {
    if (card.seal === 'purple' && !cardDebuffed(run, card) && consumableSlots(run) - run.consumables.length > 0) {
      const tid = pick(run, TAROT_IDS)
      run.consumables.push({ uid: newUid(run, 'c'), kind: 'tarot', id: tid })
      notes.push(t('msg.purpleSealCreated', { tarot: dataName('tarots', tid, TAROTS[tid]?.name || '') }))
    }
  }

  // Trading Card: first discard of exactly 1 card
  let destroyed = false
  if (wasFirstDiscard && ids.length === 1) {
    const trading = eff.filter((e) => e.defId === 'trading_card')
    if (trading.length) {
      const nm = cardShort(cards[0])
      destroyCard(run, ids[0])
      destroyed = true
      const gain = 3 * trading.length
      run.money += gain
      notes.push(t('msg.tradingDestroyed', { card: nm, gain }))
    }
  }
  run.round.firstDiscardDone = true

  // Mail-In Rebate
  for (const e of eff) {
    if (e.defId !== 'mail_in_rebate') continue
    const rank = e.state.rank
    const matches = cards.filter((c) => c.enhancement !== 'stone' && c.rank === rank).length
    if (matches > 0) {
      const gain = 5 * matches
      run.money += gain
      notes.push(t('msg.mailRebate', { joker: e.label, gain, rank: RANK_LABEL[rank] }))
    }
  }

  // Hit the Road gains X0.5 for every Jack discarded this round.
  const jacks = cards.filter((c) => c.enhancement !== 'stone' && c.rank === 11).length
  if (jacks > 0) {
    for (const e of eff) {
      if (e.isCopy || e.defId !== 'hit_the_road') continue
      e.state.hitRoadX = round2((e.state.hitRoadX || 1) + 0.5 * jacks)
      notes.push(t('msg.hitRoadNow', { joker: e.label, mult: fmtX(e.state.hitRoadX) }))
    }
  }

  // Green Joker loses 1 Mult per discard (minimum 0). Copies do not scale it.
  for (const e of eff) {
    if (!e.isCopy && e.defId === 'green_joker') e.state.green = Math.max(0, (e.state.green || 0) - 1)
  }

  for (const id of ids) {
    if (!destroyed || run.cards[id]) {
      if (run.cards[id]) run.discardPile.push(id)
    }
  }

  // Draw replacements (The Serpent draws exactly 3 regardless of hand size).
  if (bossId === 'serpent') drawCards(run, 3)
  else {
    const need = getHandSize(run) - run.hand.length
    if (need > 0) drawCards(run, need)
  }
  sortHand(run)

  if (bossId === 'cerulean_bell') setForcedCard(run)
  else { run.selected = []; run.forcedCard = null }

  const message = notes.length ? notes.join(' ') : t('msg.discardedN', { n: cards.length })
  return { ok: true, message, notes, discardedIds: ids }
}

