// End-of-round triggers and the cash-out summary.
import {
  PLANETS, SUITS, SUIT_IDS, RANKS, REGULAR_HANDS, JOKERS,
} from '../data.js'
import {
  newUid, cardShort, cardDebuffed, consumableSlots, getInterestCap, effectiveJokers,
  listedChance, pick, planetForHand,
} from './core.js'
import { prepareAnte, getBlindInfo } from './run.js'
import { t } from '../i18n.js'
import { dataName, dataDesc } from '../i18n-data.js'

function blindLabel(blind) {
  if (!blind) return ''
  if (blind.type === 'boss' && blind.bossId) return dataName('bosses', blind.bossId, blind.name)
  if (blind.type === 'small') return t('blind.small')
  if (blind.type === 'big') return t('blind.big')
  return blind.name
}

function addRow(rows, label, amount, kind, icon = '') {
  if (amount > 0) rows.push({ label, amount, kind, icon })
}

export function finishRoundWin(run, blind, lastHand) {
  for (const j of run.jokers) { j.disabled = false; j.flipped = false }
  run.forcedCard = null
  run.selected = []
  for (const c of Object.values(run.cards)) c.faceDown = false

  const eff = effectiveJokers(run).filter((e) => e.active)
  const mimeCount = eff.filter((e) => e.defId === 'mime').length
  const notes = []
  const otherRows = []
  const startMoney = run.money

  // Held-in-hand end-of-round effects (Gold cards, Blue Seals).
  // Red Seal adds one trigger, then each Mime adds one (Mime never re-triggers the Seal itself).
  let goldCardMoney = 0
  for (const id of run.hand) {
    const card = run.cards[id]
    if (!card || cardDebuffed(run, card)) continue
    const trig = 1 + (card.seal === 'red' ? 1 : 0) + mimeCount
    for (let ti = 0; ti < trig; ti++) {
      if (card.enhancement === 'gold') {
        addRow(otherRows, t('cashout.goldCard', { card: cardShort(card) }), 3, 'held', 'gold')
        goldCardMoney += 3
      }
      if (card.seal === 'blue') {
        const free = consumableSlots(run) - run.consumables.length
        if (free > 0) {
          const pid = planetForHand(lastHand?.handId)
          if (pid) {
            run.consumables.push({ uid: newUid(run, 'c'), kind: 'planet', id: pid })
            notes.push(t('msg.blueSealCreated', { planet: dataName('planets', pid, PLANETS[pid].name) }))
          }
        }
      }
    }
  }

  // Cloud 9
  for (const e of eff) {
    if (e.defId !== 'cloud_9') continue
    const n = Object.values(run.cards).filter((c) => c.rank === 9 && c.enhancement !== 'stone').length
    if (n > 0) addRow(otherRows, t('cashout.nines', { joker: e.label, n }), n, 'cloud', '☁️')
  }

  // Delayed Gratification
  if (run.round.discardsUsed === 0) {
    for (const e of eff) {
      if (e.defId === 'delayed_gratification') {
        const n = 2 * Math.max(0, run.discardsLeft)
        if (n > 0) addRow(otherRows, t('cashout.discardsKept', { joker: e.label, n: run.discardsLeft }), n, 'delay', '⏳')
      }
    }
  }

  // Golden Joker
  for (const e of eff) {
    if (e.defId === 'golden_joker') addRow(otherRows, e.label, 4, 'golden', '🪙')
  }

  // Investment tags pay out after the Boss Blind.
  if (blind.type === 'boss' && (run.flags.investment || 0) > 0) {
    const amt = run.flags.investment
    addRow(otherRows, t('cashout.investment', { n: Math.floor(amt / 25) }), amt, 'investment', '📈')
    run.flags.investment = 0
  }

  // End-of-round joker growth and destruction.
  const removeUids = []
  for (const j of [...run.jokers]) {
    if (!j.st) j.st = {}
    switch (j.id) {
      case 'egg':
        j.st.eggBonus = (j.st.eggBonus || 0) + 3
        notes.push(t('cashout.eggNote', { bonus: j.st.eggBonus }))
        break
      case 'popcorn':
        j.st.pop = (j.st.pop || 0) - 4
        if (j.st.pop <= 0) removeUids.push(j.uid)
        else notes.push(t('cashout.popcornNote', { mult: j.st.pop }))
        break
      case 'gros_michel':
        if (listedChance(run, 1, 6)) {
          removeUids.push(j.uid)
          notes.push(t('cashout.grosDestroyed'))
        }
        break
      case 'ancient_joker': {
        const others = SUIT_IDS.filter((s) => s !== j.st.suit)
        j.st.suit = pick(run, others)
        notes.push(t('cashout.ancientSuit', { suit: t('suit.' + j.st.suit) }))
        break
      }
      case 'hit_the_road':
        j.st.hitRoadX = 1
        break
      case 'mail_in_rebate':
        j.st.rank = pick(run, RANKS).value
        break
      case 'to_do_list':
        j.st.hand = pick(run, REGULAR_HANDS)
        break
      case 'campfire':
        if (blind.type === 'boss') {
          j.st.campX = 1
          notes.push(t('cashout.campfireReset'))
        }
        break
      default:
        break
    }
  }
  if (removeUids.length) {
    run.jokers = run.jokers.filter((j) => !removeUids.includes(j.uid))
    if (!run.jokers.length) notes.push(t('cashout.lastJokerDestroyed'))
  }

  const cap = getInterestCap(run)
  // Money earned during the round and Gold Card payouts count toward interest.
  // Other end-of-round payouts (Golden Joker, Cloud 9, Delayed Gratification, Investment) do not.
  const interestBase = Math.max(0, startMoney) + goldCardMoney
  const interest = Math.min(Math.floor(interestBase / 5), cap)
  const baseReward = blind.reward || 0
  const handsBonus = Math.max(0, run.handsLeft)
  const rows = []
  const bName = blindLabel(blind)
  rows.push({ label: t('blind.reward', { name: bName }), amount: baseReward, kind: 'blind', icon: '🎴' })
  rows.push({ label: t('cashout.handsLeft', { n: handsBonus }), amount: handsBonus, kind: 'hands', icon: '✋' })
  rows.push({ label: t('cashout.interest'), amount: interest, kind: 'interest', icon: '🏦', sub: t('cashout.interestSub', { base: interestBase, cap }) })
  rows.push(...otherRows)
  const total = rows.reduce((s, r) => s + r.amount, 0)
  run.money = startMoney + total
  run.stats.totalEarned += total
  run.stats.unusedDiscards += Math.max(0, run.discardsLeft)
  run.stats.roundsWon += 1

  const cashout = {
    rows, total, notes,
    blindName: bName, blindType: blind.type, showdown: !!blind.showdown,
    bossId: blind.bossId || null, anteCleared: run.ante,
    handsLeft: run.handsLeft, interest, baseReward, handsBonus,
    otherTotal: otherRows.reduce((s, r) => s + r.amount, 0),
    startMoney, nextAnte: null, nextBlind: '',
  }

  if (blind.type === 'boss') {
    run.bossUsed[blind.bossId] = (run.bossUsed[blind.bossId] || 0) + 1
    run.stats.bossesDefeated += 1
    if (run.ante === 8 && !run.won) {
      run.won = true
      run.victory = { ante: 8, total: cashout.total }
      run.cashout = cashout
      run.phase = 'victory'
      run.blind = null
      run.hand = []
      run.drawPile = []
      run.discardPile = []
      run.selected = []
      run.forcedCard = null
      return cashout
    }
    run.ante += 1
    prepareAnte(run)
    cashout.nextAnte = run.ante
    cashout.nextBlind = getBlindInfo(run, 0)?.name || ''
    run.phase = 'cashout'
  } else {
    const idx = blind.index ?? run.blindIndex
    if (run.anteBlinds[idx]) run.anteBlinds[idx].done = true
    run.blindIndex = Math.min(2, idx + 1)
    cashout.nextBlind = getBlindInfo(run, run.blindIndex)?.name || ''
    run.phase = 'cashout'
  }
  run.cashout = cashout
  run.blind = null
  // Do not keep last round's unplayed cards in hand outside a round.
  run.hand = []
  run.drawPile = []
  run.discardPile = []
  run.selected = []
  run.forcedCard = null
  return cashout
}

export function continueEndless(run) {
  if (run.phase !== 'victory') return { ok: false, reason: t('cashout.noVictory') }
  run.endless = true
  run.victory = null
  run.ante += 1
  prepareAnte(run)
  if (run.cashout) {
    run.cashout.nextAnte = run.ante
    run.cashout.nextBlind = getBlindInfo(run, 0)?.name || ''
  }
  run.phase = 'cashout'
  return { ok: true }
}
