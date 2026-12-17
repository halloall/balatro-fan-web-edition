// Shared HTML builders for the interface.
import {
  JOKERS, EDITIONS, ENHANCEMENTS, SEALS, VOUCHERS, TAGS, BOSS_BY_ID, DECKS,
  RANK_LABEL, SUITS, HANDS, HAND_BY_ID,
} from '../data.js'
import { ART, consumableArt } from '../art.js'
import { t } from '../i18n.js'
import { dataName, dataDesc, dataShort } from '../i18n-data.js'
import { getConsumableDef, jokerStateText, getHandBase } from '../game/index.js'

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

export function artWrap(src, alt, fallback, cls = '') {
  return `<span class="art-wrap ${cls}">
    <span class="art-fallback" aria-hidden="true">${fallback}</span>
    <img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" draggable="false" onerror="this.closest('.art-wrap')?.classList.add('img-missing')" />
  </span>`
}

// ---------------------------------------------------------------------------
// Balatro-style hover info cards
// ---------------------------------------------------------------------------
export function tipPill(label, kind = 'neutral', cls = '') {
  if (!label) return ''
  return `<span class="tip-pill tip-pill--${esc(kind)}${cls ? ' ' + cls : ''}">${esc(label)}</span>`
}

export function tipBlock({ title, desc = '', lines = [], state = '', note = '', warn = '', pills = [], className = '' }) {
  return `<div class="bal-tip${className ? ' ' + esc(className) : ''}" role="tooltip">
    <div class="bal-tip-head"><b>${esc(title)}</b></div>
    <div class="bal-tip-body">
      ${desc ? `<p class="bal-tip-desc">${esc(desc)}</p>` : ''}
      ${lines.map((line) => `<p class="bal-tip-line">${esc(line)}</p>`).join('')}
      ${state ? `<p class="bal-tip-state">${esc(state)}</p>` : ''}
      ${note ? `<p class="bal-tip-note">${esc(note)}</p>` : ''}
      ${warn ? `<p class="bal-tip-warn">${esc(warn)}</p>` : ''}
      ${pills.length ? `<div class="bal-tip-pills">${pills.join('')}</div>` : ''}
    </div>
  </div>`
}

function cardBaseChips(card) {
  if (card.enhancement === 'stone') return 50
  return card.rank === 14 ? 11 : card.rank >= 11 ? 10 : card.rank || 0
}

function cardChipLines(card) {
  if (!card) return []
  const lines = [t('card.chipsTip', { n: cardBaseChips(card) })]
  if (card.permChips) lines.push(t('card.chipsTip', { n: card.permChips }))
  if (card.enhancement === 'bonus') lines.push(t('card.chipsTip', { n: 30 }))
  return lines
}

export function cardTipData(card, opts = {}) {
  const faceDown = !!opts.faceDown
  const displayName = faceDown
    ? t('card.faceDown')
    : card.enhancement === 'stone'
      ? t('card.stone')
      : t('card.of', { rank: RANK_LABEL[card.rank] || '', suit: t('suit.' + card.suit) })
  const suitClass = faceDown || card.enhancement === 'stone'
    ? 'is-neutral'
    : card.suit === 'hearts' || card.suit === 'diamonds' ? 'is-red' : 'is-dark'
  const extra = []
  if (!faceDown) {
    if (card.enhancement && card.enhancement !== 'stone') {
      const enh = ENHANCEMENTS[card.enhancement]
      const enhName = dataName('enh', card.enhancement, enh?.name || '')
      extra.push({ kind: `enh-${card.enhancement}`, label: t('pack.enhCard', { enh: enhName }) })
    }
    if (card.seal) extra.push({ kind: `seal-${card.seal}`, label: dataName('seals', card.seal, SEALS[card.seal]?.name || 'Seal') })
    if (card.edition && card.edition !== 'base') {
      extra.push({ kind: `edition-${card.edition}`, label: dataName('editions', card.edition, EDITIONS[card.edition]?.name || '') })
    }
  }
  return { faceDown, displayName, suitClass, chipLines: faceDown ? [] : cardChipLines(card), extra }
}

function cardTipMarkup(card, opts = {}) {
  const info = cardTipData(card, opts)
  return `<span class="card-tip" role="tooltip">
    <span class="card-tip-box card-tip-name ${info.suitClass}">${esc(info.displayName)}</span>
    ${info.chipLines.length ? `<span class="card-tip-box card-tip-chips">${info.chipLines.map((line) => `<span>${esc(line)}</span>`).join('')}</span>` : ''}
    ${info.extra.length ? `<span class="card-tip-extra">${info.extra.map((x) => tipPill(x.label, x.kind, 'card-tip-pill')).join('')}</span>` : ''}
    ${opts.forced ? `<span class="card-tip-box card-tip-lock">${esc(t('card.forcedLock'))}</span>` : ''}
  </span>`
}

export function tagTip(tagId) {
  const tag = TAGS[tagId]
  if (!tag) return ''
  return tipBlock({
    title: dataName('tags', tagId, tag.name),
    desc: dataDesc('tags', tagId, tag.desc),
    pills: [tipPill(t('type.tag'), 'tag')],
    className: 'tag-tip',
  })
}

// Live state line for a Joker that is not owned yet (shop or pack preview).
// Show only values that are correct when the Joker is acquired; skip values
// that depend on random setup or on round-only state such as draw pile size.
const PREVIEW_STATE_SKIP = new Set(['ancient_joker', 'mail_in_rebate', 'to_do_list', 'blue_joker', 'banner', 'supernova'])
export function jokerPreviewState(run, id, edition = 'base') {
  if (!id || PREVIEW_STATE_SKIP.has(id)) return ''
  const st = id === 'popcorn' ? { pop: 20 } : {}
  return jokerStateText(run, { id, edition, st })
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
  const info = cardTipData(card, { faceDown })
  const title = info.displayName
  const src = faceDown ? ART.deck(deckId) : ART.card(card.rank, card.suit)
  const fallback = faceDown ? '🂠' : `${RANK_LABEL[card.rank] || '?'}<small>${SUITS[card.suit]?.symbol || ''}</small>`
  const badges = []
  if (!faceDown) {
    if (card.enhancement) {
      const enh = ENHANCEMENTS[card.enhancement]
      badges.push(`<span class="card-enh">${enh?.icon || '✦'}<b>${esc(dataShort('enh', card.enhancement, enh?.short || ''))}</b></span>`)
    }
    if (card.seal) {
      const seal = SEALS[card.seal]
      badges.push(`<span class="card-seal" style="--seal:${seal?.color || '#fff'}">${esc(dataShort('seals', card.seal, seal?.short || 'S').slice(0, 1))}</span>`)
    }
    if (card.edition && card.edition !== 'base') {
      badges.push(`<span class="card-edition">${esc(dataShort('editions', card.edition, EDITIONS[card.edition]?.short || ''))}</span>`)
    }
    if (card.permChips) badges.push(`<span class="card-perm">+${fmt(card.permChips)}</span>`)
    if (card.faceDown) badges.push(`<span class="card-facedown-mark">?</span>`)
    if (opts.forced) badges.push(`<span class="card-forced-mark">🔒</span>`)
  }
  const tip = opts.noTip ? '' : cardTipMarkup(card, { faceDown, forced: opts.forced })
  const aria = [title, ...info.chipLines, ...info.extra.map((x) => x.label), opts.forced ? t('card.forcedLock') : ''].filter(Boolean).join(', ')
  return `<${tag}${type} class="${classes.join(' ')}" ${action}${pressed} data-anim-key="card:${esc(card.id)}" aria-label="${esc(aria)}">
    ${artWrap(src, title, fallback, 'card-art')}
    ${badges.length ? `<span class="card-badges" aria-hidden="true">${badges.join('')}</span>` : ''}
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
  const editionName = edition ? dataName('editions', joker.edition, edition.name) : ''
  const editionDesc = edition ? dataDesc('editions', joker.edition, edition.desc || '') : ''
  const tip = tipBlock({
    title: flipped ? t('detail.flippedTitle') : name,
    desc: flipped ? t('detail.flippedDesc') : desc,
    state,
    note: !flipped && editionDesc ? `${editionName}: ${editionDesc}` : '',
    warn: !flipped && joker.disabled ? t('detail.disabledBoss') : '',
    pills: flipped
      ? [tipPill(t('detail.flipped'), 'neutral')]
      : [tipPill(t('rarity.' + def.rarity), def.rarity), ...(edition ? [tipPill(editionName, 'edition')] : [])],
    className: 'joker-tip',
  })
  const inner = flipped
    ? `${artWrap(ART.deck(run.deckId || 'red'), t('detail.flippedTitle'), '?', 'joker-art')}<span class="joker-name">${esc(t('common.flipped'))}</span>${tip}`
    : `${artWrap(ART.joker(joker.id), name, def.icon || '🃏', 'joker-art')}
      <span class="joker-name">${esc(name)}</span>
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
  const range = target.min === target.max ? `${target.min}` : `${target.min}–${target.max}`
  const desc = dataDesc(kindKey, item.id, def.desc) || (item.kind === 'planet' && def.hand ? t('common.planetDesc', { hand: dataName('hands', def.hand, HAND_BY_ID[def.hand]?.name || '') }) : kindLabel)
  const classes = ['consumable', `consumable--${item.kind}`, opts.compact ? 'consumable--compact' : ''].filter(Boolean)
  const tip = tipBlock({
    title: name,
    desc,
    state: target.min ? t('common.pickCards', { range }).replace(/^./, (ch) => ch.toUpperCase()) : '',
    pills: [tipPill(t('type.' + item.kind), item.kind)],
    className: 'consumable-tip',
  })
  return `<button type="button" class="${classes.join(' ')}" data-action="open-consumable" data-uid="${esc(item.uid)}" data-anim-key="consumable:${esc(item.uid)}" aria-label="${esc(name + ' — ' + desc)}">
    ${artWrap(consumableArt(item.kind, item.id), name, def.icon || '✦', 'consumable-art')}
    <span class="consumable-name">${esc(name)}</span>
    <span class="consumable-kind">${kindLabel}${target.min ? ` · ${t('common.pickCards', { range })}` : ''}</span>
    ${tip}
  </button>`
}

function tagChip(tagId, opts = {}) {
  const tag = TAGS[tagId]
  if (!tag) return ''
  const name = dataName('tags', tagId, tag.name)
  const desc = dataDesc('tags', tagId, tag.desc)
  const tip = tipBlock({ title: name, desc, pills: [tipPill(t('type.tag'), 'tag')], className: 'chip-tip' })
  return `<span class="tag-chip ${opts.small ? 'tag-chip--small' : ''}" tabindex="0" aria-label="${esc(name + ': ' + desc)}">
    <span class="tag-icon"><img src="${esc(ART.tag(tagId))}" alt="" loading="lazy" onerror="this.style.display='none'" /><span>${esc(tag.icon || '🏷️')}</span></span><span>${esc(name)}</span>${tip}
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
    if (!v) return ''
    const name = dataName('vouchers', id, v.name)
    const desc = dataDesc('vouchers', id, v.desc)
    const tip = tipBlock({ title: name, desc, pills: [tipPill(t('type.voucher'), 'voucher')], className: 'chip-tip' })
    return `<span class="voucher-chip" tabindex="0" aria-label="${esc(name + ': ' + desc)}">${esc(v.icon || '🎟️')} ${esc(name)}${tip}</span>`
  }).join('')}</div>`
}

