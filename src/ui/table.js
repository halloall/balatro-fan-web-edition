// Balatro-style table screens: left HUD sidebar, Joker/consumable trays, fanned hand,
// blind selection columns and the shop shelf.
import {
  JOKERS, EDITIONS, PACK_TYPES, PACK_SIZE_INFO, TAGS, VOUCHERS, TAROTS, PLANETS, SPECTRALS, HAND_BY_ID, DECKS,
} from '../data.js'
import { ART } from '../art.js'
import {
  getBlindInfo, previewHand, cardDebuffed, jokerSlots, consumableSlots, getHandSize,
  getHandsBase, getDiscardsBase, hasVoucher, offerPrice, currentRerollCost, voucherPrice,
} from '../game/index.js'
import { esc, fmt, money, artWrap, cardEl, jokerEl, consumableEl, blindArt, tagTip, tipBlock, tipPill, jokerPreviewState } from './common.js'
import { t } from '../i18n.js'
import { dataName, dataDesc } from '../i18n-data.js'

function chipDot() {
  return '<i class="chip-dot" aria-hidden="true"></i>'
}

function rewardCoins(n) {
  const count = Math.max(1, Number(n) || 0)
  return `<span class="reward-coins">${'$'.repeat(count)}</span>`
}

function rewardLine(n) {
  const [before, after = ''] = t('hud.reward').split('{coins}')
  return `${esc(before)}${rewardCoins(n)}${esc(after)}`
}

// The Boss can be rerolled on the blind-select screen when Director's Cut or
// Retcon is owned and the current Boss has a reroll left.
function canRerollBoss(run) {
  if (!run || run.phase !== 'blind-select') return false
  const info = getBlindInfo(run, run.blindIndex)
  const entry = run.anteBlinds?.[run.blindIndex]
  if (!info || !entry || info.type !== 'boss' || entry.done || entry.skipped) return false
  if (!(hasVoucher(run, 'director_cut') || hasVoucher(run, 'retcon'))) return false
  return hasVoucher(run, 'retcon') || run.bossRerolled < 1
}

// The original counts Rounds across the whole run: Ante 3 starts at Round 7,
// Ante 5's Boss is Round 15, and so on.
function roundNumber(run, mode) {
  const perAnte = run.anteBlinds?.length || 3
  const idx = mode === 'playing'
    ? (run.blind?.index ?? run.blindIndex)
    : Math.min(perAnte - 1, Math.max(0, run.blindIndex))
  const completed = Math.max(0, (Number(run.ante) || 1) - 1) * perAnte
  return completed + idx + 1
}

// ---------------------------------------------------------------------------
// Left HUD sidebar (replaces the old topbar/side panels)
// ---------------------------------------------------------------------------
function hudSide(run, state, mode, hud = null) {
  const blind = mode === 'playing' ? run.blind : null
  const preview = mode === 'playing' && !hud ? previewHand(run) : null
  const hands = mode === 'playing' ? run.handsLeft : getHandsBase(run)
  const discards = mode === 'playing' ? run.discardsLeft : getDiscardsBase(run)
  const roundScore = hud ? hud.roundScore : (mode === 'playing' || mode === 'cashout') ? (run.roundScore || 0) : 0
  let top = ''
  if (mode === 'cashout') {
    top = ''
  } else if (mode === 'playing' && blind) {
    const blindName = blind.type === 'boss' ? dataName('bosses', blind.bossId, blind.name) : blind.type === 'small' ? t('blind.small') : t('blind.big')
    const blindDesc = blind.type === 'boss' ? dataDesc('bosses', blind.bossId, blind.desc) : blind.desc
    top = `<div class="hud-blind">
      <div class="hud-banner" style="--c1:${blind.c1 || '#3f7fe0'};--c2:${blind.c2 || '#1c3a8a'}">${esc(blindName)}</div>
      ${blind.type === 'boss' && blindDesc ? `<p class="hud-blind-rule">${esc(blindDesc)}</p>` : ''}
      <div class="hud-box hud-blind-box">
        <div class="hud-token">${blindArt(blind)}</div>
        <div class="hud-blind-info">
          <div class="hud-label">${esc(t('hud.scoreAtLeast'))}</div>
          <div class="hud-target">${chipDot()}${fmt(blind.target)}</div>
          <div class="hud-reward">${esc(t('hud.toEarn'))} ${rewardCoins(blind.reward)}</div>
        </div>
      </div>
    </div>`
  } else if (mode === 'blind') {
    const reroll = canRerollBoss(run)
    top = `<div class="hud-choose-wrap">
      <div class="hud-choose">${esc(t('hud.chooseBlind'))}</div>
      ${reroll ? `<button type="button" class="reroll-boss-btn hud-reroll-boss" data-action="reroll-boss" ${run.money < 10 ? 'disabled' : ''}>${esc(t('hud.rerollBoss', { price: money(10) }))}</button>` : ''}
    </div>`
  } else {
    top = `<div class="shop-sign"><div class="shop-sign-frame"><span>${esc(t('shop.sign'))}</span></div><small>${esc(t('shop.tagline'))}</small></div>`
  }
  // `hud` carries live scoring values so any re-render during scoring keeps the
  // sidebar counters correct instead of flashing back to 0 × 0.
  const hasHand = !!(preview || hud)
  const handName = hud
    ? `${esc(hud.name || t('hud.handFallback'))}${hud.level ? ` <small>${esc(t('common.lvlShort', { n: hud.level }))}</small>` : ''}`
    : preview ? `${esc(preview.displayName)} <small>${esc(t('common.lvlShort', { n: preview.level }))}</small>` : '&nbsp;'
  const chipsText = hud ? fmt(hud.chips) : preview ? fmt(preview.chips) : '0'
  const multText = hud ? fmt(hud.mult) : preview ? fmt(preview.mult) : '0'
  return `<aside class="hud-side">
    ${top}
    <div class="hud-round"><span>${esc(t('hud.roundScore'))}</span><b>${chipDot()}<span id="hud-roundscore">${fmt(roundScore)}</span></b></div>
    <div class="hud-box hud-hand ${hasHand ? '' : 'is-empty'}">
      <div class="hud-hand-name" id="hud-hand-name">${handName}</div>
      <div class="hud-cm">
        <span class="cm-box cm-box--chips" id="hud-chips">${chipsText}</span>
        <span class="cm-x">X</span>
        <span class="cm-box cm-box--mult" id="hud-mult">${multText}</span>
      </div>
    </div>
    <div class="hud-tools">
      <button type="button" class="corner-btn" data-action="cycle-speed" title="${esc(t('hud.speedTitle'))}">${esc(t('hud.speed'))} ${state.settings.speed}×</button>
      <button type="button" class="corner-btn" data-action="toggle-sound" title="${esc(state.settings.sound ? t('hud.soundOnTitle') : t('hud.soundOffTitle'))}">${esc(state.settings.sound ? t('hud.soundOn') : t('hud.soundOff'))}</button>
    </div>
    <div class="hud-controls">
      <div class="hud-ctl-buttons">
        <button type="button" class="hud-btn hud-btn--run" data-action="open-run-info">${esc(t('hud.runInfo'))}</button>
        <button type="button" class="hud-btn hud-btn--opt" data-action="open-menu">${esc(t('hud.options'))}</button>
      </div>
      <div class="hud-stats-grid">
        <div class="hud-stat"><span>${esc(t('hud.hands'))}</span><b class="num num--blue">${hands}</b></div>
        <div class="hud-stat"><span>${esc(t('hud.discards'))}</span><b class="num num--red">${discards}</b></div>
        <div class="hud-money">${money(run.money)}</div>
        <div class="hud-stat"><span>${esc(t('hud.ante'))}</span><div class="hud-stat-line"><b class="num num--orange">${run.ante}</b>${run.endless ? '' : '<small>/ 8</small>'}</div></div>
        <div class="hud-stat"><span>${esc(t('hud.round'))}</span><b class="num num--orange">${roundNumber(run, mode)}</b></div>
      </div>
    </div>
  </aside>`
}

// ---------------------------------------------------------------------------
// Joker / consumable trays and the deck pile
// ---------------------------------------------------------------------------
function emptyTraySlots(count, cls) {
  return Array.from({ length: Math.max(0, count) }, () => `<span class="tray-empty ${cls}" aria-hidden="true"></span>`).join('')
}

function trays(run) {
  const jSlots = jokerSlots(run)
  const cSlots = consumableSlots(run)
  // Cards sit directly on the paint swirl, with faint outlines showing free slots.
  return `<section class="trays">
    <div class="tray tray--jokers" aria-label="${esc(t('common.jokersAria'))}">
      <div class="tray-slots">
        ${run.jokers.map((j) => jokerEl(j, run, { compact: true })).join('')}${emptyTraySlots(jSlots - run.jokers.length, 'tray-empty--joker')}
      </div>
      <div class="tray-count">${run.jokers.length}/${jSlots}</div>
    </div>
    <div class="tray tray--consumables" aria-label="${esc(t('common.consumablesAria'))}">
      <div class="tray-slots">
        ${run.consumables.map((c) => consumableEl(c, { compact: true })).join('')}${emptyTraySlots(cSlots - run.consumables.length, 'tray-empty--consumable')}
      </div>
      <div class="tray-count">${run.consumables.length}/${cSlots}</div>
    </div>
  </section>`
}

function deckPile(run) {
  const total = Object.keys(run.cards).length
  const remaining = run.phase === 'playing' ? run.drawPile.length : total
  const deckName = dataName('decks', run.deckId, DECKS[run.deckId]?.name || 'Deck')
  const tip = tipBlock({
    title: deckName,
    lines: [t('deckView.cards', { n: remaining })],
    state: t('common.viewDeck'),
    pills: [tipPill(t('type.deck'), 'deck')],
    className: 'deck-tip',
  })
  return `<button type="button" class="deck-pile" data-action="open-deck" aria-label="${esc(deckName + ', ' + t('common.viewDeck'))}">
    <span class="deck-pile-art">${artWrap(ART.deck(run.deckId), deckName, '🂠', 'deck-pile-img')}</span>
    <span class="deck-pile-count">${remaining}/${total}</span>
    ${tip}
  </button>`
}

// Boss tables use a themed paint swirl based on the Boss (The Eye is blue,
// The Head purple, Verdant Leaf green, and so on) instead of one fixed colour.
const BOSS_BG = {
  eye: '4', fish: '4', water: '4', cerulean_bell: '4', needle: '4', tooth: '4', manacle: '4', pillar: '4', mark: '4',
  head: '7', psychic: '7', amber_acorn: '7', violet_vessel: '7',
  club: '8', goad: '8',
  arm: '2', verdant_leaf: '2', serpent: '2', plant: '2',
  ox: '3', house: '3', flint: '3', wheel: '3', window: '3',
  wall: '6', crimson_heart: '6', hook: '6', mouth: '6',
}

export function tableShell(run, state, mode, mainHtml, hud = null) {
  const palette = Math.min(8, Math.max(1, Number(run.ante) || 1))
  const boss = mode === 'playing' && run.blind?.type === 'boss'
  const pack = run.phase === 'pack' && run.pack ? run.pack.type : ''
  const bossBg = boss ? (BOSS_BG[run.blind.bossId] || '6') : ''
  return `<div class="app-shell" data-ante="${palette}" data-mode="${mode}"${boss ? ` data-blind="boss" data-boss-bg="${bossBg}"` : ''}${pack ? ` data-pack="${esc(pack)}"` : ''}>
    <div class="bg-swirl" aria-hidden="true"></div>
    <div class="balatro-table">
      ${hudSide(run, state, mode, hud)}
      <main class="table-main">
        ${trays(run)}
        ${mainHtml}
        ${deckPile(run)}
      </main>
    </div>
  </div>`
}

// ---------------------------------------------------------------------------
// Playing
// ---------------------------------------------------------------------------
function handFan(run) {
  const n = run.hand.length
  // Desktop card width is 112px, stacked/mobile width is 86px. The overlaps keep every fan
  // inside the table and clear of the deck pile on the right.
  const fanW = 112
  const maxFan = 660
  const naturalStep = fanW - (n <= 5 ? 10 : n === 6 ? 18 : 26)
  const desktopStep = n <= 1 ? 0 : Math.min(naturalStep, (maxFan - fanW) / (n - 1))
  const desktopOverlap = fanW - desktopStep
  const mobileStep = n <= 1 ? 0 : Math.min(76, Math.max(14, (322 - 86) / (n - 1)))
  const mobileOverlap = n <= 1 ? 0 : Math.max(0, 86 - mobileStep)
  const cards = run.hand.map((id, i) => {
    const card = run.cards[id]
    if (!card) return ''
    const rot = n > 1 ? ((i / (n - 1)) - 0.5) * 14 : 0
    const lift = n > 1 ? Math.pow(Math.abs(i - (n - 1) / 2) / ((n - 1) / 2), 2) * 8 : 0
    const html = cardEl(card, {
      selected: run.selected.includes(id), forced: run.forcedCard === id, faceDown: card.faceDown,
      debuffed: cardDebuffed(run, card), deckId: run.deckId, clickable: true,
    })
    const mlDesktop = i === 0 ? 0 : -desktopOverlap.toFixed(1)
    const mlMobile = i === 0 ? 0 : -mobileOverlap.toFixed(1)
    return html.replace('class="card', `style="--rot:${rot.toFixed(2)}deg;--lift:${lift.toFixed(1)}px;--ml:${mlDesktop}px;--ml-m:${mlMobile}px" class="card`)
  }).join('')
  return `<div class="hand-fan-wrap">
    <div class="hand-fan" aria-label="${esc(t('common.yourHand'))}">${cards || `<div class="empty-hand">${esc(t('hud.noCards'))}</div>`}</div>
    <div class="hand-fan-count">${n}/${getHandSize(run)}</div>
  </div>`
}

function playActions(run) {
  const selected = run.selected.length
  return `<div class="play-actions">
    <button type="button" class="big-btn big-btn--play" data-action="play-hand" ${selected === 0 || run.handsLeft <= 0 ? 'disabled' : ''}>${esc(t('hud.playHand'))}</button>
    <div class="sort-box">
      <div class="sort-title">${esc(t('hud.sortHand'))}</div>
      <div class="sort-btns">
        <button type="button" class="sort-btn ${run.sortMode === 'rank' ? 'is-active' : ''}" data-action="sort-rank">${esc(t('hud.rank'))}</button>
        <button type="button" class="sort-btn ${run.sortMode === 'suit' ? 'is-active' : ''}" data-action="sort-suit">${esc(t('hud.suit'))}</button>
      </div>
    </div>
    <button type="button" class="big-btn big-btn--discard" data-action="discard-hand" ${selected === 0 || run.discardsLeft <= 0 ? 'disabled' : ''}>${esc(t('hud.discard'))}</button>
  </div>`
}

export function renderPlaying(run, state, hud = null) {
  const main = `<section class="play-area">
    ${handFan(run)}
    ${playActions(run)}
  </section>`
  return tableShell(run, state, 'playing', main, hud)
}

// ---------------------------------------------------------------------------
// Blind select
// ---------------------------------------------------------------------------
export function renderBlindSelect(run, state) {
  const current = run.blindIndex
  const cols = [0, 1, 2].map((i) => {
    const info = getBlindInfo(run, i)
    const entry = run.anteBlinds?.[i]
    if (!info || !entry) return ''
    const isCurrent = i === current && !entry.done && !entry.skipped && run.phase === 'blind-select'
    const isDone = !!entry.done || !!entry.skipped
    const canSkip = isCurrent && info.type !== 'boss'
    const tag = info.tagId ? TAGS[info.tagId] : null
    return `<article class="blind-col ${isCurrent ? 'is-current' : ''} ${isDone ? 'is-done' : ''}" style="--c1:${info.c1 || '#3f7fe0'};--c2:${info.c2 || '#1c3a8a'}">
      ${isCurrent
    ? `<button type="button" class="select-blind-btn" data-action="start-blind">${esc(t('hud.select'))}</button>`
    : `<div class="blind-top-strip" aria-hidden="true"></div>`}
      <div class="blind-pill">${esc(info.name)}</div>
      <div class="blind-token">${blindArt(info)}${entry.skipped ? `<span class="blind-stamp">${esc(t('hud.skipped'))}</span>` : ''}</div>
      ${info.type === 'boss' && info.desc ? `<p class="blind-col-desc">${esc(info.desc)}</p>` : ''}
      <div class="blind-req">${esc(t('hud.scoreAtLeast'))}<div class="blind-col-score">${chipDot()}${fmt(info.target)}</div></div>
      <div class="blind-reward">${rewardLine(info.reward)}</div>
      ${info.type === 'boss' && info.showdown ? `<div class="showdown-tag">${esc(t('hud.showdown'))}</div>` : ''}
      ${isCurrent && canSkip ? `<div class="blind-or">${esc(t('common.or'))}</div>
        <div class="skip-row">
          ${tag ? `<span class="skip-tag-token" tabindex="0" aria-label="${esc(dataName('tags', info.tagId, tag.name) + ': ' + dataDesc('tags', info.tagId, tag.desc))}"><img src="${esc(ART.tag(info.tagId))}" alt="" loading="lazy" onerror="this.style.display='none'" />${tagTip(info.tagId)}</span>` : ''}
          <button type="button" class="skip-blind-btn" data-action="skip-blind">${esc(t('hud.skipBlind'))}</button>
        </div>` : ''}
    </article>`
  }).join('')
  return tableShell(run, state, 'blind', `<section class="blind-columns">${cols}</section>`)
}

// ---------------------------------------------------------------------------
// Shop
// ---------------------------------------------------------------------------
function priceTag(action, index, price, disabled, label) {
  return `<button type="button" class="price-tag" data-action="${action}" data-index="${index}" ${disabled ? 'disabled' : ''} aria-label="${esc(label)}">${price === 0 ? esc(t('shop.free')) : money(price)}</button>`
}

function shopOffer(run, offer, index) {
  if (!offer) return `<div class="shelf-empty">${esc(t('shop.sold'))}</div>`
  const price = offerPrice(run, offer)
  const isJoker = offer.kind === 'joker'
  const def = isJoker ? JOKERS[offer.id]
    : offer.consumableKind === 'tarot' ? TAROTS[offer.id]
      : offer.consumableKind === 'planet' ? PLANETS[offer.id] : SPECTRALS[offer.id]
  const kindKey = isJoker ? 'jokers' : offer.consumableKind === 'tarot' ? 'tarots' : offer.consumableKind === 'planet' ? 'planets' : 'spectrals'
  const name = dataName(kindKey, offer.id, def?.name || offer.id || '')
  const desc = dataDesc(kindKey, offer.id, def?.desc || '') || (offer.consumableKind === 'planet' && def?.hand ? t('common.planetDesc', { hand: dataName('hands', def.hand, HAND_BY_ID[def.hand]?.name || '') }) : t('common.consumableCard'))
  const art = isJoker ? ART.joker(offer.id)
    : offer.consumableKind === 'tarot' ? ART.tarot(offer.id)
      : offer.consumableKind === 'planet' ? ART.planet(offer.id) : ART.spectral(offer.id)
  const edition = isJoker && offer.edition && offer.edition !== 'base' ? EDITIONS[offer.edition] : null
  const editionDesc = edition ? dataDesc('editions', offer.edition, edition.desc || '') : ''
  const stateText = isJoker ? jokerPreviewState(run, offer.id, offer.edition || 'base') : ''
  const pills = isJoker && def?.rarity
    ? [tipPill(t('rarity.' + def.rarity), def.rarity), ...(edition ? [tipPill(dataName('editions', offer.edition, edition.name), 'edition')] : [])]
    : [tipPill(t('type.' + (offer.consumableKind || 'tarot')), offer.consumableKind || 'tarot')]
  return `<article class="shelf-item ${isJoker ? 'shelf-item--joker' : 'shelf-item--consumable'} ${isJoker ? 'rarity-' + def.rarity : ''}" data-anim-key="offer:${index}:${esc(offer.id || offer.consumableKind || '')}">
    ${priceTag('buy-shop-card', index, price, run.money < price, t('common.buyTitle', { name, desc }))}
    <div class="shelf-item-art ${isJoker ? 'shelf-art--joker' : 'shelf-art--consumable'}">${artWrap(art, name, def?.icon || (isJoker ? '🃏' : '✦'), 'shelf-art')}</div>
    <div class="shelf-item-info">
      <b>${esc(name)}</b>
      ${editionDesc ? `<span class="edition-note">${esc(editionDesc)}</span>` : ''}
      <p>${esc(desc)}</p>
      ${stateText ? `<small class="shelf-tip-state">${esc(stateText)}</small>` : ''}
      <div class="shelf-tip-pills">${pills.join('')}</div>
    </div>
  </article>`
}

function shopPackItem(run, offer, index) {
  if (!offer) return `<div class="shelf-empty">${esc(t('shop.opened'))}</div>`
  const type = PACK_TYPES[offer.type]
  const size = PACK_SIZE_INFO[offer.size]
  if (!type || !size) return ''
  const price = offerPrice(run, offer)
  const name = t('pack.fullName', { size: dataName('sizes', offer.size, size.name), type: dataName('packs', offer.type, type.name) })
  return `<article class="shelf-item shelf-item--pack pack-offer--${offer.type}" data-anim-key="pack:${esc(offer.type)}:${esc(offer.size)}:${index}">
    ${priceTag('buy-pack', index, price, run.money < price, t('common.buyPackTitle', { name, picks: type.picks[offer.size], count: type.counts[offer.size] }))}
    <div class="shelf-item-art shelf-art--pack">${artWrap(ART.pack(offer.type, offer.size), name, type.icon || '📦', 'shelf-art')}</div>
    <div class="shelf-item-info"><b>${esc(name)}</b><p>${esc(t('shop.choose', { picks: type.picks[offer.size], count: type.counts[offer.size] }))}</p><div class="shelf-tip-pills">${tipPill(t('pack.kicker', { size: '' }).trim(), 'pack')}</div></div>
  </article>`
}

function shopVoucherItem(run, id, index) {
  const v = VOUCHERS[id]
  if (!v) return ''
  const price = voucherPrice(run, id)
  const name = dataName('vouchers', id, v.name)
  const desc = dataDesc('vouchers', id, v.desc)
  return `<article class="shelf-item shelf-item--voucher" data-anim-key="voucher:${esc(id)}">
    ${priceTag('buy-voucher', index, price, run.money < price, t('common.buyTitle', { name, desc }))}
    <div class="shelf-item-art shelf-art--voucher">${artWrap(ART.voucher(v.id), name, v.icon || '🎟️', 'shelf-art')}</div>
    <div class="shelf-item-info"><b>${esc(name)}</b><p>${esc(desc)}</p><div class="shelf-tip-pills">${tipPill(t('type.voucher'), 'voucher')}</div></div>
  </article>`
}

export function renderShop(run, state) {
  const shop = run.shop
  if (!shop) return renderBlindSelect(run, state)
  const next = getBlindInfo(run, Math.min(2, run.blindIndex))
  const rerollCost = currentRerollCost(run)
  const vouchers = (run.voucherOffers || []).map((id, i) => shopVoucherItem(run, id, i)).join('')
  const main = `<section class="shop-panel">
    <div class="shop-row shop-row--top">
      <div class="shop-actions">
        <button type="button" class="shop-main-btn shop-main-btn--next" data-action="next-round">${esc(t('shop.next'))}</button>
        <button type="button" class="shop-main-btn shop-main-btn--reroll" data-action="reroll-shop" ${run.money < rerollCost ? 'disabled' : ''}>${esc(t('shop.reroll'))}<br><span>${money(rerollCost)}</span></button>
        <div class="shop-next-note">${esc(t('shop.nextNote', { blind: next?.name || '' }))}<br>${esc(t('shop.targetNote', { target: fmt(next?.target || 0) }))}</div>
      </div>
      <div class="shop-shelf shop-shelf--cards">
        ${(shop.cards || []).map((o, i) => shopOffer(run, o, i)).join('')}
      </div>
    </div>
    <div class="shop-row shop-row--bottom">
      <div class="shop-shelf shop-shelf--vouchers">
        <span class="voucher-rail">${esc(t('shop.voucherRail', { ante: run.ante }))}</span>
        ${vouchers || `<div class="shelf-empty">${esc(t('shop.noVoucher'))}</div>`}
      </div>
      <div class="shop-shelf shop-shelf--packs">
        ${(shop.packs || []).map((o, i) => shopPackItem(run, o, i)).join('')}
      </div>
    </div>
  </section>`
  return tableShell(run, state, 'shop', main)
}
