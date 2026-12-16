// Shared HTML builders for the interface.
import {
  JOKERS, JOKER_RARITY, EDITIONS, ENHANCEMENTS, SEALS, TAROTS, PLANETS, SPECTRALS,
  VOUCHERS, TAGS, BOSS_BY_ID, PACK_TYPES, PACK_SIZE_INFO, DECKS, RANK_LABEL, SUITS,
  HANDS, HAND_BY_ID,
} from '../data.js'
import { ART, consumableArt } from '../art.js'
import { t } from '../i18n.js'
import { dataName, dataDesc, dataShort } from '../i18n-data.js'
import {
  getConsumableDef, jokerSellValue, jokerStateText, getHandBase, consumableSlots,
  jokerSlots, getHandSize, hasVoucher,
} from '../game/index.js'

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

export function fmt(n) {
  const v = Number(n) || 0
  return v.toLocaleString('en-US')
}

export function money(n) {
  const v = Number(n) || 0
  return v < 0 ? `-$${fmt(Math.abs(v))}` : `$${fmt(v)}`
}

export function fmtX(n) {
  const v = Math.round((Number(n) || 0) * 100) / 100
  return Number.isInteger(v) ? String(v) : String(v).replace(/0+$/, '').replace(/\.$/, '')
}

export function pct(n, d) {
  if (!d) return 0
  return Math.max(0, Math.min(100, (n / d) * 100))
}

export function artWrap(src, alt, fallback, cls = '') {
  return `<span class="art-wrap ${cls}">
    <span class="art-fallback" aria-hidden="true">${fallback}</span>
    <img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" draggable="false" onerror="this.closest('.art-wrap')?.classList.add('img-missing')" />
  </span>`
}

function cardChips(card) {
  if (!card) return 0
  let chips = card.enhancement === 'stone' ? 50 : card.rank === 14 ? 11 : card.rank >= 11 ? 10 : card.rank || 0
  chips += card.permChips || 0
  if (card.enhancement === 'bonus') chips += 30
  return chips
}

export function cardEl(card, opts = {}) {
  if (!card) return ''
  const faceDown = !!opts.faceDown
  const deckId = opts.deckId || 'red'
  const classes = ['card']
  if (opts.small) classes.push('card--small')
  if (opts.tiny) classes.push('card--tiny')
  if (opts.selected) classes.push('is-selected')
  if (opts.scoring) classes.push('is-scoring')
  if (opts.debuffed) classes.push('is-debuffed')
  if (opts.forced) classes.push('is-forced')
  if (faceDown) classes.push('is-facedown')
  if (card.enhancement === 'stone') classes.push('is-stone')
  if (card.edition && card.edition !== 'base') classes.push(`edition-${card.edition}`)
  if (card.enhancement) classes.push(`enh-${card.enhancement}`)
  const clickable = opts.clickable !== false
  const action = clickable ? `data-action="select-card" data-card-id="${esc(card.id)}"` : ''
  const tag = clickable ? 'button' : 'div'
  const type = clickable ? ' type="button"' : ''
  const pressed = clickable ? ` aria-pressed="${opts.selected ? 'true' : 'false'}"` : ''
  const enhName = card.enhancement ? dataName('enh', card.enhancement, ENHANCEMENTS[card.enhancement]?.name || '') : ''
  const title = faceDown
    ? t('card.faceDown')
    : card.enhancement === 'stone'
      ? t('card.stone')
      : `${t('card.of', { rank: RANK_LABEL[card.rank] || '', suit: t('suit.' + card.suit) })}${enhName ? ' · ' + enhName : ''}`
  const src = faceDown ? ART.deck(deckId) : ART.card(card.rank, card.suit)
  const fallback = faceDown ? '🂠' : `${RANK_LABEL[card.rank] || '?'}<small>${SUITS[card.suit]?.symbol || ''}</small>`
  const badges = []
  if (!faceDown) {
    if (card.enhancement) {
      const enh = ENHANCEMENTS[card.enhancement]
      badges.push(`<span class="card-enh" title="${esc(dataDesc('enh', card.enhancement, enh?.desc || ''))}">${enh?.icon || '✦'}<b>${esc(dataShort('enh', card.enhancement, enh?.short || ''))}</b></span>`)
    }
    if (card.seal) {
      const seal = SEALS[card.seal]
      badges.push(`<span class="card-seal" style="--seal:${seal?.color || '#fff'}" title="${esc(dataName('seals', card.seal, seal?.name || 'Seal'))}">${esc(dataShort('seals', card.seal, seal?.short || 'S').slice(0, 1))}</span>`)
    }
    if (card.edition && card.edition !== 'base') {
      badges.push(`<span class="card-edition" title="${esc(dataDesc('editions', card.edition, EDITIONS[card.edition]?.desc || ''))}">${esc(dataShort('editions', card.edition, EDITIONS[card.edition]?.short || ''))}</span>`)
    }
    if (card.permChips) badges.push(`<span class="card-perm">+${fmt(card.permChips)}</span>`)
    if (card.faceDown) badges.push(`<span class="card-facedown-mark">?</span>`)
    if (opts.forced) badges.push(`<span class="card-forced-mark" title="${esc(t('card.forcedLock'))}">🔒</span>`)
  }
  const tip = !faceDown
    ? `<span class="card-tip"><b>${esc(title)}</b><span>${esc(t('card.chipsTip', { n: cardChips(card) }))}</span></span>`
    : ''
  return `<${tag}${type} class="${classes.join(' ')}" ${action}${pressed} data-anim-key="card:${esc(card.id)}" aria-label="${esc(title)}">
    ${artWrap(src, title, fallback, 'card-art')}
    ${badges.length ? `<span class="card-badges">${badges.join('')}</span>` : ''}
    ${opts.selected ? '<span class="card-selected-mark">▲</span>' : ''}
    ${tip}
  </${tag}>`
}

export function jokerEl(joker, run, opts = {}) {
  if (!joker) return ''
  const def = JOKERS[joker.id]
  if (!def) return ''
  const flipped = !!joker.flipped
  const edition = joker.edition && joker.edition !== 'base' ? EDITIONS[joker.edition] : null
  const state = !flipped ? jokerStateText(run, joker) : ''
  const name = dataName('jokers', joker.id, def.name)
  const desc = dataDesc('jokers', joker.id, def.desc)
  const classes = ['joker', `rarity-${def.rarity}`, opts.compact ? 'joker--compact' : '', opts.large ? 'joker--large' : '', joker.disabled ? 'is-disabled' : '', flipped ? 'is-flipped' : '', edition ? `edition-${joker.edition}` : ''].filter(Boolean)
  const title = flipped ? t('detail.flippedWarn') : `${name} — ${desc}${state ? ' · ' + state : ''}`
  const tip = flipped ? '' : `<span class="joker-tip">
      <span class="joker-tip-title">${esc(name)}</span>
      <span class="joker-tip-desc">${esc(desc)}</span>
      ${state ? `<span class="joker-tip-state">${esc(state)}</span>` : ''}
      <span class="joker-tip-meta"><em>${esc(t('rarity.' + def.rarity))}</em>${edition ? `<em>${esc(dataName('editions', joker.edition, edition.name))}</em>` : ''}</span>
    </span>`
  const inner = flipped
    ? `${artWrap(ART.deck(run.deckId || 'red'), t('detail.flippedTitle'), '?', 'joker-art')}<span class="joker-name">${esc(t('common.flipped'))}</span>`
    : `${artWrap(ART.joker(joker.id), name, def.icon || '🃏', 'joker-art')}
      <span class="joker-name">${esc(name)}</span>
      ${state ? `<span class="joker-state">${esc(state)}</span>` : ''}
      ${edition ? `<span class="joker-edition">${esc(dataShort('editions', joker.edition, edition.short))}</span>` : ''}
      ${joker.disabled ? `<span class="joker-disabled">${esc(t('common.disabled'))}</span>` : ''}
      ${tip}`
  return `<button type="button" class="${classes.join(' ')}" data-action="open-joker" data-uid="${esc(joker.uid)}" data-anim-key="joker:${esc(joker.uid)}" aria-label="${esc(title)}">${inner}</button>`
}

export function consumableEl(item, opts = {}) {
  if (!item) return ''
  const def = getConsumableDef(item)
  if (!def) return ''
  const kindKey = item.kind === 'tarot' ? 'tarots' : item.kind === 'planet' ? 'planets' : 'spectrals'
  const kindLabel = t('common.' + item.kind)
  const name = dataName(kindKey, item.id, def.name)
  const target = def.target || { min: 0, max: 0 }
  const desc = dataDesc(kindKey, item.id, def.desc) || (item.kind === 'planet' && def.hand ? t('common.planetDesc', { hand: dataName('hands', def.hand, HAND_BY_ID[def.hand]?.name || '') }) : kindLabel)
  const classes = ['consumable', `consumable--${item.kind}`, opts.compact ? 'consumable--compact' : ''].filter(Boolean)
  return `<button type="button" class="${classes.join(' ')}" data-action="open-consumable" data-uid="${esc(item.uid)}" data-anim-key="consumable:${esc(item.uid)}" title="${esc(name + ' — ' + desc)}">
    ${artWrap(consumableArt(item.kind, item.id), name, def.icon || '✦', 'consumable-art')}
    <span class="consumable-name">${esc(name)}</span>
    <span class="consumable-kind">${kindLabel}${target.min ? ` · ${t('common.pickCards', { range: target.min === target.max ? target.min : `${target.min}–${target.max}` })}` : ''}</span>
  </button>`
}

export function voucherEl(voucher, opts = {}) {
  if (!voucher) return ''
  const owned = !!opts.owned
  const price = opts.price ?? voucher.cost
  const name = dataName('vouchers', voucher.id, voucher.name)
  const desc = dataDesc('vouchers', voucher.id, voucher.desc)
  return `<article class="voucher ${owned ? 'is-owned' : ''}" data-anim-key="voucher:${esc(voucher.id)}">
    ${artWrap(ART.voucher(voucher.id), name, voucher.icon || '🎟️', 'voucher-art')}
    <div class="voucher-info">
      <h4>${esc(name)}</h4>
      <p>${esc(desc)}</p>
      ${owned ? `<span class="pill pill--owned">${esc(t('common.owned'))}</span>` : `<button type="button" class="btn btn--buy" data-action="buy-voucher" data-index="${opts.index ?? 0}" ${opts.disabled ? 'disabled' : ''}>${price === 0 ? esc(t('common.free')) : money(price)}</button>`}
    </div>
  </article>`
}

export function packEl(offer, opts = {}) {
  if (!offer) return ''
  const type = PACK_TYPES[offer.type]
  const size = PACK_SIZE_INFO[offer.size]
  if (!type || !size) return ''
  const price = opts.price ?? offer.basePrice
  const sizeName = dataName('sizes', offer.size, size.name)
  const typeName = dataName('packs', offer.type, type.name)
  const fullName = t('pack.fullName', { size: sizeName, type: typeName })
  return `<article class="pack-offer pack-offer--${offer.type}" data-anim-key="pack:${esc(offer.type)}:${esc(offer.size)}:${opts.index ?? 0}">
    ${artWrap(ART.pack(offer.type, offer.size), fullName, type.icon || '📦', 'pack-art')}
    <div class="pack-info">
      <span class="pack-size">${esc(sizeName)}</span>
      <h4>${esc(typeName)}</h4>
      <p>${esc(dataDesc('packs', offer.type, type.blurb))}</p>
      <span class="pack-picks">${esc(t('common.chooseOf', { picks: type.picks[offer.size], count: type.counts[offer.size] }))}</span>
      <button type="button" class="btn btn--buy" data-action="buy-pack" data-index="${opts.index ?? 0}" ${opts.disabled ? 'disabled' : ''}>${price === 0 ? esc(t('common.free')) : money(price)}</button>
    </div>
  </article>`
}

export function tagChip(tagId, opts = {}) {
  const tag = TAGS[tagId]
  if (!tag) return ''
  const name = dataName('tags', tagId, tag.name)
  const desc = dataDesc('tags', tagId, tag.desc)
  return `<span class="tag-chip ${opts.small ? 'tag-chip--small' : ''}" title="${esc(name + ' — ' + desc)}">
    <span class="tag-icon"><img src="${esc(ART.tag(tagId))}" alt="" loading="lazy" onerror="this.style.display='none'" /><span>${esc(tag.icon || '🏷️')}</span></span><span>${esc(name)}</span>
  </span>`
}

export function blindArt(info) {
  if (!info) return ''
  if (info.type === 'boss' && info.bossId) {
    const boss = BOSS_BY_ID[info.bossId]
    return artWrap(ART.boss(info.bossId), info.name, boss?.icon || '👹', 'blind-art')
  }
  return artWrap(info.type === 'small' ? ART.smallBlind : ART.bigBlind, info.name, info.icon || '🎴', 'blind-art')
}

export function handLevelBadge(handId, run) {
  const base = getHandBase(run, handId)
  const def = HAND_BY_ID[handId]
  return `<span class="hand-badge"><b>${esc(dataName('hands', handId, def?.name || handId))}</b><span>${esc(t('common.lv', { n: base.level }))}</span><small>${fmt(base.chips)} × ${fmt(base.mult)}</small></span>`
}

export function progressBar(value, max, cls = '') {
  return `<div class="progress ${cls}" role="progressbar" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${Math.min(value, max)}"><span style="width:${pct(value, max)}%"></span></div>`
}

export function modalShell(title, body, opts = {}) {
  return `<div class="modal-backdrop" data-action="close-modal">
    <section class="modal ${opts.wide ? 'modal--wide' : ''} ${opts.className || ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <header class="modal-head">
        <h2>${esc(title)}</h2>
        ${opts.blocking ? '' : `<button type="button" class="icon-btn modal-close" data-action="close-modal" aria-label="${esc(t('close'))}">✕</button>`}
      </header>
      <div class="modal-body">${body}</div>
      ${opts.footer ? `<footer class="modal-foot">${opts.footer}</footer>` : ''}
    </section>
  </div>`
}

export function emptySlot(label = 'Empty') {
  return `<div class="empty-slot"><span>${esc(label)}</span></div>`
}

export function sectionTitle(text, extra = '') {
  return `<div class="section-title"><h3>${esc(text)}</h3>${extra}</div>`
}

export function statRow(label, value, cls = '') {
  return `<div class="stat-row ${cls}"><span>${esc(label)}</span><b>${value}</b></div>`
}

export function deckSummary(run) {
  const cards = Object.values(run.cards)
  const suits = { spades: 0, hearts: 0, clubs: 0, diamonds: 0 }
  let enhanced = 0
  let seals = 0
  for (const c of cards) {
    if (suits[c.suit] != null) suits[c.suit] += 1
    if (c.enhancement) enhanced += 1
    if (c.seal) seals += 1
  }
  return { total: cards.length, suits, enhanced, seals }
}

export function deckArt(run) {
  return artWrap(ART.deck(run.deckId || 'red'), dataName('decks', run.deckId, DECKS[run.deckId]?.name || 'Deck'), '🂠', 'deck-art')
}

export function jokerSlotsText(run) {
  return `${run.jokers.length}/${jokerSlots(run)}`
}

export function consumableSlotsText(run) {
  return `${run.consumables.length}/${consumableSlots(run)}`
}

export function handSizeText(run) {
  return String(getHandSize(run))
}

export function voucherCount(run) {
  return run.vouchers.length
}

export function hasVoucherSafe(run, id) {
  return hasVoucher(run, id)
}

export function jokerSell(run, joker) {
  return jokerSellValue(run, joker)
}

export function allHandRows(run) {
  return HANDS.map((h) => {
    const base = getHandBase(run, h.id)
    return `<div class="hand-row ${run.lastHand?.handId === h.id ? 'is-last' : ''}">
      <span class="hand-row-name">${esc(dataName('hands', h.id, h.name))}</span>
      <span class="hand-row-lv">${esc(t('common.lv', { n: base.level }))}</span>
      <span class="hand-row-score">${fmt(base.chips)} × ${fmt(base.mult)}</span>
      <span class="hand-row-played">${run.handPlayed[h.id] || 0}×</span>
    </div>`
  }).join('')
}

export function jokerList(run) {
  if (!run.jokers.length) return `<p class="muted">${esc(t('common.noJokers'))}</p>`
  return `<div class="joker-list">${run.jokers.map((j) => {
    const def = JOKERS[j.id]
    const name = dataName('jokers', j.id, def?.name || j.id)
    return `<div class="joker-list-row">
      ${artWrap(ART.joker(j.id), name, def?.icon || '🃏', 'joker-list-art')}
      <div><b>${esc(name)}</b><small>${esc(dataDesc('jokers', j.id, def?.desc || ''))}</small></div>
      <span class="pill">${esc(def?.rarity ? t('rarity.' + def.rarity) : '')}</span>
    </div>`
  }).join('')}</div>`
}

export function consumableList(run) {
  if (!run.consumables.length) return `<p class="muted">${esc(t('common.noConsumables'))}</p>`
  return `<div class="consumable-list">${run.consumables.map((c) => {
    const def = getConsumableDef(c)
    const kindKey = c.kind === 'tarot' ? 'tarots' : c.kind === 'planet' ? 'planets' : 'spectrals'
    const name = dataName(kindKey, c.id, def?.name || c.id)
    return `<div class="consumable-list-row">${artWrap(consumableArt(c.kind, c.id), name, def?.icon || '✦', 'consumable-list-art')}<div><b>${esc(name)}</b><small>${esc(dataDesc(kindKey, c.id, def?.desc || ''))}</small></div></div>`
  }).join('')}</div>`
}

export function tagList(run) {
  if (!run.tags.length) return `<p class="muted">${esc(t('common.noTags'))}</p>`
  return `<div class="tag-list">${run.tags.map((t) => tagChip(t, { small: true })).join('')}</div>`
}

export function voucherList(run) {
  if (!run.vouchers.length) return `<p class="muted">${esc(t('common.noVouchers'))}</p>`
  return `<div class="voucher-list">${run.vouchers.map((id) => {
    const v = VOUCHERS[id]
    return v ? `<span class="voucher-chip" title="${esc(dataDesc('vouchers', id, v.desc))}">${esc(v.icon || '🎟️')} ${esc(dataName('vouchers', id, v.name))}</span>` : ''
  }).join('')}</div>`
}

export function rarityColor(rarity) {
  return JOKER_RARITY[rarity]?.color || '#fff'
}

export function allTarotNames() {
  return Object.values(TAROTS).map((t) => t.name)
}
export function allPlanetNames() {
  return Object.values(PLANETS).map((p) => p.name)
}
export function allSpectralNames() {
  return Object.values(SPECTRALS).map((s) => s.name)
}
