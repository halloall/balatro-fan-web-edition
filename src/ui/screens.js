// Main screens: title, deck select, pack overlay, score stage, game router.
import {
  JOKERS, EDITIONS, PACK_TYPES, PACK_SIZE_INFO, DECKS, TAROTS, PLANETS, SPECTRALS,
} from '../data.js'
import { ART } from '../art.js'
import { cardDebuffed } from '../game/index.js'
import { esc, fmt, money, artWrap, cardEl, cardTipData, tipPill, jokerPreviewState } from './common.js'
import { t, langInfo } from '../i18n.js'
import { dataName, dataDesc, dataBonus } from '../i18n-data.js'
import { renderBlindSelect, renderPlaying, renderShop, tableShell } from './table.js'
import { cashoutBody } from './modals.js'
export { renderPlaying }

export function renderTitle(state) {
  const save = state.saveInfo
  const meta = state.meta || {}
  const name = meta.playerName || 'P1'
  const langLabel = langInfo(state.lang || 'en').label.split(' (')[0]
  return `<main class="title-screen">
    <div class="title-bg" aria-hidden="true"></div>
    <div class="title-vignette" aria-hidden="true"></div>
    <div class="title-topline">
      <span class="title-kicker">${esc(t('title.kicker'))}</span>
      <span class="title-version">${esc(t('title.version'))}</span>
    </div>
    <div class="title-hero">
      <h1 class="balatro-logo" aria-label="Balatro · Fan Web Edition">
        <span class="logo-word" aria-hidden="true">BAL</span>
        <span class="logo-card" aria-hidden="true"><img src="${ART.card(14, 'spades')}" alt="" draggable="false" /></span>
        <span class="logo-word" aria-hidden="true">TRO</span>
      </h1>
      <p class="title-tagline">${esc(t('title.tagline'))}</p>
      ${save ? `<button type="button" class="title-continue" data-action="continue-run">
        <b>${esc(t('title.continue'))}</b>
        <span>${esc(t('title.continueSub', { ante: save.ante, deck: save.deckName, money: money(save.money) }))}</span>
      </button>` : ''}
    </div>
    <div class="title-bottom">
      <button type="button" class="title-profile" data-action="open-profile" aria-label="${esc(t('profile'))}: ${esc(name)}">
        <span>${esc(t('profile'))}</span>
        <b>${esc(name)}</b>
      </button>
      <nav class="title-dock" aria-label="Balatro">
        <button type="button" class="title-btn title-btn--play" data-action="open-deck-select">${esc(t('play'))}</button>
        <button type="button" class="title-btn title-btn--options" data-action="open-settings">${esc(t('options'))}</button>
        <button type="button" class="title-btn title-btn--how" data-action="open-how-to">${esc(t('howToPlay'))}</button>
        <button type="button" class="title-btn title-btn--collection" data-action="open-collection">${esc(t('collection'))}</button>
      </nav>
      <button type="button" class="title-language" data-action="open-language" aria-label="${esc(t('language'))}: ${esc(langLabel)}">
        <span class="title-language-icon" aria-hidden="true">A<span>文</span></span>
        <span class="title-language-name">${esc(langLabel)}</span>
      </button>
    </div>
    <p class="title-credit">${esc(t('title.credit'))}</p>
  </main>`
}

export function renderDeckSelect(state) {
  const selected = state.deckChoice || 'red'
  return `<main class="deck-select-screen">
    <div class="deck-select-inner">
      <button type="button" class="btn btn--ghost btn--small back-btn" data-action="back-to-title">${esc(t('back'))}</button>
      <div class="title-kicker">${esc(t('deck.kicker'))}</div>
      <h1 class="deck-select-title">${esc(t('deck.title'))}</h1>
      <p class="deck-select-sub">${esc(t('deck.sub'))}</p>
      <div class="deck-grid">
        ${Object.values(DECKS).map((d) => `<button type="button" class="deck-choice ${selected === d.id ? 'is-selected' : ''}" data-action="select-deck" data-deck="${d.id}">
          <div class="deck-choice-art">${artWrap(ART.deck(d.id), dataName('decks', d.id, d.name), d.icon || '🂠', 'deck-art')}</div>
          <div class="deck-choice-info">
            <span class="deck-choice-icon">${esc(d.icon || '')}</span>
            <h3>${esc(dataName('decks', d.id, d.name))}</h3>
            <p>${esc(dataDesc('decks', d.id, d.desc))}</p>
            <small>${esc(dataBonus('decks', d.id, d.bonus || ''))}</small>
          </div>
          ${selected === d.id ? '<span class="deck-choice-check">✓</span>' : ''}
        </button>`).join('')}
      </div>
      <div class="seed-row">
        <label for="seed-input">${esc(t('deck.seed'))} <small>${esc(t('deck.optional'))}</small></label>
        <input id="seed-input" data-input="seed" type="text" inputmode="numeric" placeholder="${esc(t('deck.random'))}" value="${esc(state.seedInput || '')}" maxlength="12" />
      </div>
      <button type="button" class="btn btn--primary btn--big start-run-btn" data-action="start-run">${esc(t('deck.start'))}</button>
      <p class="title-credit">${esc(t('title.credit'))}</p>
    </div>
  </main>`
}

function packOption(run, opt, index, total) {
  const rot = total > 1 ? ((index / (total - 1)) - 0.5) * 7 : 0
  const lift = total > 1 ? Math.pow(Math.abs(index - (total - 1) / 2) / ((total - 1) / 2), 2) * 10 : 0
  const style = `--rot:${rot.toFixed(2)}deg;--lift:${lift.toFixed(1)}px`
  if (opt.taken) return `<article class="pack-option is-taken" style="${style}"><div class="pack-option-taken">${esc(t('pack.taken'))}</div></article>`
  let art = ''
  let name = ''
  let desc = ''
  let tipLines = []
  let tipPills = []
  let tipState = ''
  let targetHint = ''
  let useAction = false
  if (opt.kind === 'standard') {
    const c = opt.card
    art = cardEl({ ...c, id: `pack-${index}` }, { small: true, clickable: false, deckId: run.deckId, noTip: true })
    const info = cardTipData(c)
    name = info.displayName
    tipLines = info.chipLines
    tipPills = info.extra.map((x) => tipPill(x.label, x.kind))
    targetHint = `<small class="target-hint">${esc(t('pack.addCard'))}</small>`
  } else if (opt.kind === 'joker') {
    const def = JOKERS[opt.id]
    name = dataName('jokers', opt.id, def.name)
    art = artWrap(ART.joker(opt.id), name, def.icon || '🃏', 'joker-art')
    desc = dataDesc('jokers', opt.id, def.desc)
    tipPills = [tipPill(t('rarity.' + def.rarity), def.rarity)]
    const edition = opt.edition && opt.edition !== 'base' ? EDITIONS[opt.edition] : null
    if (edition) tipPills.push(tipPill(dataName('editions', opt.edition, edition.name), 'edition'))
    tipState = jokerPreviewState(run, opt.id, opt.edition || 'base')
  } else {
    useAction = true
    const def = opt.consumableKind === 'tarot' ? TAROTS[opt.id] : opt.consumableKind === 'planet' ? PLANETS[opt.id] : SPECTRALS[opt.id]
    const kindKey = opt.consumableKind === 'tarot' ? 'tarots' : opt.consumableKind === 'planet' ? 'planets' : 'spectrals'
    name = dataName(kindKey, opt.id, def?.name || opt.id)
    const target = def?.target || { min: 0, max: 0 }
    art = artWrap(opt.consumableKind === 'tarot' ? ART.tarot(opt.id) : opt.consumableKind === 'planet' ? ART.planet(opt.id) : ART.spectral(opt.id), name, def?.icon || '✦', 'consumable-art')
    desc = dataDesc(kindKey, opt.id, def?.desc || '') || t('pack.useNow')
    tipPills = [tipPill(t('type.' + (opt.consumableKind || 'tarot')), opt.consumableKind || 'tarot')]
    if (target.min) targetHint = `<small class="target-hint">${esc(t('pack.selectCards', { range: target.min === target.max ? target.min : `${target.min}–${target.max}` }))}</small>`
  }
  const pillLabel = useAction ? t('pack.use') : t('pack.choose')
  return `<article class="pack-option ${useAction ? 'pack-option--use' : 'pack-option--choose'}" style="${style}" data-action="pack-take" data-index="${index}">
    <div class="pack-option-art">${art}</div>
    <button type="button" class="pack-take-btn" data-action="pack-take" data-index="${index}" aria-label="${esc(pillLabel + ': ' + name)}">${esc(pillLabel)}</button>
    <div class="pack-tip" role="tooltip">
      <div class="pack-tip-head"><b>${esc(name)}</b></div>
      <div class="pack-tip-body">
        ${desc ? `<p>${esc(desc)}</p>` : ''}
        ${tipLines.map((line) => `<p class="pack-tip-line">${esc(line)}</p>`).join('')}
        ${tipState ? `<small class="pack-tip-state">${esc(tipState)}</small>` : ''}
        ${targetHint}
        ${tipPills.length ? `<div class="pack-tip-pills">${tipPills.join('')}</div>` : ''}
      </div>
      <span class="pack-tip-arrow" aria-hidden="true"></span>
    </div>
  </article>`
}

function renderPackOverlay(run, state) {
  const pack = run.pack
  if (!pack) return ''
  const type = PACK_TYPES[pack.type]
  const size = PACK_SIZE_INFO[pack.size]
  const dealsHand = !!pack.prev
  const packName = t('pack.fullName', { size: dataName('sizes', pack.size, size.name), type: dataName('packs', pack.type, type.name) })
  const closeLabel = pack.picksLeft > 0 ? t('pack.skip') : t('pack.continue')
  return `<div class="pack-overlay pack-overlay--${esc(pack.type)}" role="region" aria-label="${esc(packName)}">
    <div class="pack-window">
      ${dealsHand ? `<div class="pack-hand">
        <div class="pack-hand-head"><span>${esc(t('pack.yourHand'))}</span><span>${esc(t('pack.handHint'))}</span></div>
        <div class="hand hand--pack">${run.hand.map((id) => {
          const c = run.cards[id]
          return c ? cardEl(c, { selected: run.selected.includes(id), faceDown: c.faceDown, debuffed: cardDebuffed(run, c), deckId: run.deckId, clickable: true }) : ''
        }).join('')}</div>
      </div>` : ''}
      <div class="pack-options">${pack.options.map((o, i) => packOption(run, o, i, pack.options.length)).join('')}</div>
      <div class="pack-dock">
        <div class="pack-label"><b>${esc(packName)}</b><span>${esc(t('shop.choose', { picks: pack.picksLeft, count: pack.options.length }))}</span></div>
        <button type="button" class="btn btn--ghost pack-skip" data-action="pack-close">${esc(closeLabel)}</button>
      </div>
    </div>
  </div>`
}

function renderPackTable(run, state) {
  const mode = run.pack?.returnTo === 'shop' ? 'shop' : 'blind'
  return tableShell(run, state, mode, renderPackOverlay(run, state))
}

function renderCashout(run, state) {
  return tableShell(run, state, 'cashout', `<section class="cashout-panel" role="region" aria-label="${esc(t('cashout.aria'))}">${cashoutBody(run)}</section>`)
}

export function renderScoreOverlay(state) {
  const s = state.score
  if (!s) return ''
  const { before, result } = s
  const scoring = new Set(s.scoringIds || [])
  const played = (result.playedIds || []).map((id) => before.cards[id]).filter(Boolean)
  const log = (s.log || []).slice(-7)
  return `<div class="score-overlay">
    <div class="score-stage">
      <div class="score-stage-head sr-only">
        ${result.valid ? '' : `<span class="panel-kicker">${esc(t('score.blocked'))}</span>`}
        <h1>${esc(result.displayName || t('hud.handFallback'))}${result.level ? ` <small>${esc(t('common.lvlShort', { n: result.level }))}</small>` : ''}</h1>
        ${result.valid ? '' : `<p class="score-restriction">${esc(result.restriction || t('score.cannotScore'))}</p>`}
      </div>
      <div class="score-played">${played.map((c) => cardEl(c, { small: true, clickable: false, noTip: true, scoring: scoring.has(c.id), deckId: before.deckId })).join('')}</div>
      <div class="score-log sr-only" id="score-log" aria-live="polite">${log.map((l) => `<div class="score-log-row">${esc(l)}</div>`).join('')}</div>
      <div class="score-counters sr-only">
        <div class="score-counter score-counter--chips"><span>${esc(t('score.chips'))}</span><b id="score-chips">${fmt(s.chips || 0)}</b></div>
        <div class="score-times">×</div>
        <div class="score-counter score-counter--mult"><span>${esc(t('score.mult'))}</span><b id="score-mult">${fmt(s.mult || 0)}</b></div>
        <div class="score-equals">=</div>
        <div class="score-counter score-counter--total"><span>${esc(t('score.total'))}</span><b id="score-total">${fmt(s.total || 0)}</b></div>
      </div>
      <div id="score-pops" class="score-pops" aria-hidden="true"></div>
      <div class="score-stage-foot">
        <button type="button" class="btn btn--ghost" data-action="skip-score">${esc(t('score.skip'))}</button>
      </div>
    </div>
  </div>`
}

export function renderGame(state) {
  const run = state.run
  if (!run) return renderTitle(state)
  if (run.phase === 'playing') return renderPlaying(run, state)
  if (run.phase === 'shop') return renderShop(run, state)
  if (run.phase === 'cashout') return renderCashout(run, state)
  if (run.phase === 'pack') return renderPackTable(run, state)
  return renderBlindSelect(run, state)
}
