// Main screens: title, deck select, pack overlay, score stage, game router.
import {
  JOKERS, PACK_TYPES, PACK_SIZE_INFO, DECKS, TAROTS, PLANETS, SPECTRALS,
} from '../data.js'
import { ART } from '../art.js'
import { cardDebuffed } from '../game/index.js'
import { esc, fmt, money, artWrap, cardEl } from './common.js'
import { t, langInfo } from '../i18n.js'
import { dataName, dataDesc, dataBonus } from '../i18n-data.js'
import { renderBlindSelect, renderPlaying, renderShop } from './table.js'
export { renderBlindSelect, renderPlaying, renderShop }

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

function packOption(run, opt, index) {
  if (opt.taken) return `<article class="pack-option is-taken"><div class="pack-option-taken">${esc(t('pack.taken'))}</div></article>`
  if (opt.kind === 'standard') {
    const c = opt.card
    return `<article class="pack-option">
      <div class="pack-option-art">${cardEl({ ...c, id: `pack-${index}` }, { small: true, clickable: false, deckId: run.deckId })}</div>
      <div class="pack-option-body"><span class="pill">${esc(t('pack.playingCard'))}</span><h4>${esc(c.enhancement ? t('pack.enhCard', { enh: dataName('enh', c.enhancement, c.enhancement) }) : t('pack.playingCardTitle'))}</h4><p>${esc(t('pack.addCard'))}</p><button type="button" class="btn btn--buy" data-action="pack-take" data-index="${index}">${esc(t('pack.take'))}</button></div>
    </article>`
  }
  if (opt.kind === 'joker') {
    const def = JOKERS[opt.id]
    const name = dataName('jokers', opt.id, def.name)
    return `<article class="pack-option">
      <div class="pack-option-art">${artWrap(ART.joker(opt.id), name, def.icon || '🃏', 'joker-art')}</div>
      <div class="pack-option-body"><span class="pill">${esc(t('pack.joker'))}</span><h4>${esc(name)}</h4><p>${esc(dataDesc('jokers', opt.id, def.desc))}</p><button type="button" class="btn btn--buy" data-action="pack-take" data-index="${index}">${esc(t('pack.take'))}</button></div>
    </article>`
  }
  const def = opt.consumableKind === 'tarot' ? TAROTS[opt.id] : opt.consumableKind === 'planet' ? PLANETS[opt.id] : SPECTRALS[opt.id]
  const kindKey = opt.consumableKind === 'tarot' ? 'tarots' : opt.consumableKind === 'planet' ? 'planets' : 'spectrals'
  const name = dataName(kindKey, opt.id, def?.name || opt.id)
  const target = def?.target || { min: 0, max: 0 }
  const art = opt.consumableKind === 'tarot' ? ART.tarot(opt.id) : opt.consumableKind === 'planet' ? ART.planet(opt.id) : ART.spectral(opt.id)
  return `<article class="pack-option">
    <div class="pack-option-art">${artWrap(art, name, def?.icon || '✦', 'consumable-art')}</div>
    <div class="pack-option-body"><span class="pill">${esc(t('type.' + (opt.consumableKind || 'tarot')))}</span><h4>${esc(name)}</h4><p>${esc(dataDesc(kindKey, opt.id, def?.desc || '') || t('pack.useNow'))}</p>${target.min ? `<small class="target-hint">${esc(t('pack.selectCards', { range: target.min === target.max ? target.min : `${target.min}–${target.max}` }))}</small>` : ''}<button type="button" class="btn btn--buy" data-action="pack-take" data-index="${index}">${esc(t('pack.use'))}</button></div>
  </article>`
}

export function renderPackOverlay(run, state) {
  const pack = run.pack
  if (!pack) return ''
  const type = PACK_TYPES[pack.type]
  const size = PACK_SIZE_INFO[pack.size]
  const dealsHand = !!pack.prev
  return `<div class="pack-overlay">
    <div class="pack-window">
      <header class="pack-head">
        <div class="pack-head-art">${artWrap(ART.pack(pack.type, pack.size), t('pack.fullName', { size: dataName('sizes', pack.size, size.name), type: dataName('packs', pack.type, type.name) }), type.icon || '📦', 'pack-art')}</div>
        <div><span class="panel-kicker">${esc(t('pack.kicker', { size: dataName('sizes', pack.size, size.name).toUpperCase() }))}</span><h1>${esc(dataName('packs', pack.type, type.name))}</h1><p>${esc(dataDesc('packs', pack.type, type.blurb))}</p></div>
        <div class="pack-picks-left"><b>${pack.picksLeft}</b><span>${esc(t('pack.picksLeft'))}</span></div>
        <button type="button" class="btn btn--ghost btn--small" data-action="pack-close">${esc(t('pack.skip'))}</button>
      </header>
      <div class="pack-options">${pack.options.map((o, i) => packOption(run, o, i)).join('')}</div>
      ${dealsHand ? `<div class="pack-hand">
        <div class="pack-hand-head"><span class="panel-kicker">${esc(t('pack.yourHand'))}</span><span>${esc(t('pack.handHint'))}</span></div>
        <div class="hand hand--pack">${run.hand.map((id) => {
          const c = run.cards[id]
          return c ? cardEl(c, { selected: run.selected.includes(id), faceDown: c.faceDown, debuffed: cardDebuffed(run, c), deckId: run.deckId, clickable: true }) : ''
        }).join('')}</div>
      </div>` : ''}
      <footer class="pack-foot"><span>${esc(pack.picksLeft > 0 ? t('pack.footTake') : t('pack.footDone'))}</span><button type="button" class="btn btn--play" data-action="pack-close">${esc(pack.picksLeft > 0 ? t('pack.close') : t('pack.continue'))}</button></footer>
    </div>
  </div>`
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
      <div class="score-stage-head">
        ${result.valid ? '' : `<span class="panel-kicker">${esc(t('score.blocked'))}</span>`}
        <h1>${esc(result.displayName || t('hud.handFallback'))}${result.level ? ` <small>${esc(t('common.lvlShort', { n: result.level }))}</small>` : ''}</h1>
        ${result.valid ? '' : `<p class="score-restriction">${esc(result.restriction || t('score.cannotScore'))}</p>`}
      </div>
      <div class="score-log" id="score-log">${log.map((l) => `<div class="score-log-row">${esc(l)}</div>`).join('')}</div>
      <div class="score-played">${played.map((c) => cardEl(c, { small: true, clickable: false, scoring: scoring.has(c.id), deckId: before.deckId })).join('')}</div>
      <div class="score-counters">
        <div class="score-counter score-counter--chips"><span>${esc(t('score.chips'))}</span><b id="score-chips">${fmt(s.chips || 0)}</b></div>
        <div class="score-times">×</div>
        <div class="score-counter score-counter--mult"><span>${esc(t('score.mult'))}</span><b id="score-mult">${fmt(s.mult || 0)}</b></div>
        <div class="score-equals">=</div>
        <div class="score-counter score-counter--total"><span>${esc(t('score.total'))}</span><b id="score-total">${fmt(s.total || 0)}</b></div>
      </div>
      <div class="score-stage-foot">
        <span>${esc(result.valid ? t('score.order') : t('score.consumed'))}</span>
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
  if (run.phase === 'pack') {
    return run.pack?.returnTo === 'shop' ? renderShop(run, state) : renderBlindSelect(run, state)
  }
  return renderBlindSelect(run, state)
}
