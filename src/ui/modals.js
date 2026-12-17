// Modal screens: cash-out, victory, game over, menu, info, deck, help, credits, settings.
import { JOKERS, JOKER_RARITY, EDITIONS, HANDS, HAND_BY_ID, DECKS } from '../data.js'
import { ART, consumableArt } from '../art.js'
import {
  getConsumableDef, canUseConsumable, jokerSellValue, jokerStateText,
  consumableSlots, jokerSlots, getHandSize, consumableSellValue,
} from '../game/index.js'
import {
  esc, fmt, money, artWrap, cardEl, modalShell, statRow,
  deckSummary, deckArt, allHandRows, jokerList, consumableList, tagList, voucherList,
} from './common.js'
import { t, LANGS } from '../i18n.js'
import { dataName, dataDesc } from '../i18n-data.js'
import { collectionTotals, exportProfile } from '../profile.js'

export function cashoutBody(run) {
  const c = run.cashout
  if (!c) return ''
  const blindName = c.blindType === 'boss' ? dataName('bosses', c.bossId, c.blindName) : c.blindType === 'small' ? t('blind.small') : t('blind.big')
  return `<div class="cashout">
    <div class="cashout-banner"><h2>${esc(t('cashout.title', { amount: money(c.total) }))}</h2></div>
    <p class="cashout-sub">${esc(t(c.showdown ? 'cashout.subShowdown' : 'cashout.sub', { name: blindName }))}</p>
    <div class="cashout-rows">
      ${c.rows.map((r) => `<div class="cashout-row">
        <span class="cashout-icon">${esc(r.icon || '•')}</span>
        <span class="cashout-label">${esc(r.label)}${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span>
        <b>${money(r.amount)}</b>
      </div>`).join('')}
    </div>
    <div class="cashout-total"><span>${esc(t('cashout.total'))}</span><b>${money(c.total)}</b></div>
    ${c.notes.length ? `<div class="cashout-notes">${c.notes.map((n) => `<p>${esc(n)}</p>`).join('')}</div>` : ''}
    <div class="cashout-next"><span>${esc(t('cashout.next', { blind: c.nextBlind || t('shop.sign') }))}</span><button type="button" class="btn btn--play btn--big" data-action="cashout-next">${esc(t('cashout.enterShop'))}</button></div>
  </div>`
}

function victoryBody(run) {
  const v = run.victory || { ante: 8, total: 0 }
  return `<div class="victory">
    <div class="victory-burst" aria-hidden="true">✦ ✦ ✦</div>
    <span class="panel-kicker">${esc(t('result.kickerWin'))}</span>
    <h2>${esc(t('result.titleWin'))}</h2>
    <p class="victory-sub">${esc(t('result.subWin'))}</p>
    <div class="victory-stats">
      ${statRow(t('stat.deck'), dataName('decks', run.deckId, DECKS[run.deckId]?.name || ''))}
      ${statRow(t('stat.seed'), run.seed)}
      ${statRow(t('stat.roundsWon'), fmt(run.stats.roundsWon))}
      ${statRow(t('stat.handsPlayed'), fmt(run.stats.handsPlayed))}
      ${statRow(t('stat.bestHand'), run.stats.bestHandScore ? `${fmt(run.stats.bestHandScore)} · ${esc(run.stats.bestHandId ? dataName('hands', run.stats.bestHandId, run.stats.bestHandName || '') : run.stats.bestHandName || '')}` : '—')}
      ${statRow(t('stat.bossesDefeated'), fmt(run.stats.bossesDefeated))}
    </div>
    <div class="victory-actions">
      <button type="button" class="btn btn--play btn--big" data-action="victory-continue">${esc(t('result.continueEndless'))}</button>
      <button type="button" class="btn btn--secondary" data-action="new-run">${esc(t('result.newRun'))}</button>
      <button type="button" class="btn btn--ghost" data-action="quit-title">${esc(t('result.titleBtn'))}</button>
    </div>
  </div>`
}

function gameOverBody(run) {
  return `<div class="gameover">
    <span class="panel-kicker">${esc(t('result.kickerLose'))}</span>
    <h2>${esc(t('result.titleLose'))}</h2>
    <p class="gameover-reason">${esc(run.gameOverReason || t('msg.didNotReachTargetGeneric'))}</p>
    <div class="gameover-stats">
      ${statRow(t('stat.anteReached'), run.ante)}
      ${statRow(t('stat.roundsWon'), fmt(run.stats.roundsWon))}
      ${statRow(t('stat.handsPlayed'), fmt(run.stats.handsPlayed))}
      ${statRow(t('stat.bestHand'), run.stats.bestHandScore ? `${fmt(run.stats.bestHandScore)} · ${esc(run.stats.bestHandId ? dataName('hands', run.stats.bestHandId, run.stats.bestHandName || '') : run.stats.bestHandName || '')}` : '—')}
      ${statRow(t('stat.deck'), dataName('decks', run.deckId, DECKS[run.deckId]?.name || ''))}
      ${statRow(t('stat.seed'), run.seed)}
    </div>
    <div class="victory-actions">
      <button type="button" class="btn btn--play btn--big" data-action="new-run">${esc(t('result.tryAgain'))}</button>
      <button type="button" class="btn btn--ghost" data-action="quit-title">${esc(t('result.titleBtn'))}</button>
    </div>
  </div>`
}

function menuBody(run) {
  return `<div class="menu-grid">
    <button type="button" class="menu-item" data-action="close-modal"><span>▶</span><div><b>${esc(t('menu.resume'))}</b><small>${esc(t('menu.resumeSub'))}</small></div></button>
    <button type="button" class="menu-item" data-action="open-run-info"><span>📋</span><div><b>${esc(t('menu.runInfo'))}</b><small>${esc(t('menu.runInfoSub'))}</small></div></button>
    <button type="button" class="menu-item" data-action="open-deck"><span>🂠</span><div><b>${esc(t('menu.deck'))}</b><small>${esc(t('menu.deckSub'))}</small></div></button>
    <button type="button" class="menu-item" data-action="open-how-to"><span>❓</span><div><b>${esc(t('howToPlay'))}</b><small>${esc(t('menu.howSub'))}</small></div></button>
    <button type="button" class="menu-item" data-action="open-settings"><span>⚙️</span><div><b>${esc(t('settings'))}</b><small>${esc(t('menu.settingsSub'))}</small></div></button>
    <button type="button" class="menu-item" data-action="open-credits"><span>©</span><div><b>${esc(t('credits'))}</b><small>${esc(t('menu.creditsSub'))}</small></div></button>
    <button type="button" class="menu-item menu-item--danger" data-action="quit-title"><span>🚪</span><div><b>${esc(t('menu.quit'))}</b><small>${esc(t('menu.quitSub'))}</small></div></button>
  </div>`
}

function runInfoBody(run) {
  const summary = deckSummary(run)
  return `<div class="run-info">
    <div class="run-info-grid">
      <section>
        <h3>${esc(t('run.title'))}</h3>
        ${statRow(t('stat.seed'), run.seed)}
        ${statRow(t('stat.deck'), dataName('decks', run.deckId, DECKS[run.deckId]?.name || ''))}
        ${statRow(t('stat.ante'), run.endless ? `${run.ante} · ${esc(t('run.endless'))}` : `${run.ante} / 8`)}
        ${statRow(t('stat.money'), money(run.money))}
        ${statRow(t('stat.handSize'), getHandSize(run))}
        ${statRow(t('stat.jokerSlots'), `${run.jokers.length} / ${jokerSlots(run)}`)}
        ${statRow(t('stat.consumableSlots'), `${run.consumables.length} / ${consumableSlots(run)}`)}
      </section>
      <section>
        <h3>${esc(t('run.stats'))}</h3>
        ${statRow(t('stat.roundsWon'), fmt(run.stats.roundsWon))}
        ${statRow(t('stat.handsPlayed'), fmt(run.stats.handsPlayed))}
        ${statRow(t('stat.cardsPlayed'), fmt(run.stats.cardsPlayed))}
        ${statRow(t('stat.discardsUsed'), fmt(run.stats.discardsUsed))}
        ${statRow(t('stat.tarotsUsed'), fmt(run.stats.tarotsUsed))}
        ${statRow(t('stat.planetsUsed'), fmt(run.stats.planetsUsed))}
        ${statRow(t('stat.bestHand'), run.stats.bestHandScore ? `${fmt(run.stats.bestHandScore)} · ${esc(run.stats.bestHandId ? dataName('hands', run.stats.bestHandId, run.stats.bestHandName || '') : run.stats.bestHandName || '')}` : '—')}
      </section>
      <section>
        <h3>${esc(t('run.deck'))}</h3>
        ${statRow(t('stat.cards'), summary.total)}
        ${statRow(t('stat.enhanced'), summary.enhanced)}
        ${statRow(t('stat.seals'), summary.seals)}
        ${statRow(t('suit.spades'), summary.suits.spades)}
        ${statRow(t('suit.hearts'), summary.suits.hearts)}
        ${statRow(t('suit.clubs'), summary.suits.clubs)}
        ${statRow(t('suit.diamonds'), summary.suits.diamonds)}
      </section>
    </div>
    <div class="run-info-columns">
      <section><h3>${esc(t('run.jokers'))}</h3>${jokerList(run)}</section>
      <section><h3>${esc(t('run.consumables'))}</h3>${consumableList(run)}</section>
      <section><h3>${esc(t('run.vouchers'))}</h3>${voucherList(run)}<h3>${esc(t('run.tags'))}</h3>${tagList(run)}</section>
    </div>
    <section class="run-info-hands"><h3>${esc(t('run.hands'))}</h3><div class="hand-levels">${allHandRows(run)}</div></section>
  </div>`
}

function deckViewBody(run) {
  const cards = Object.values(run.cards)
  const suits = ['spades', 'hearts', 'clubs', 'diamonds']
  const bySuit = suits.map((suit) => ({ suit, cards: cards.filter((c) => c.suit === suit).sort((a, b) => b.rank - a.rank) }))
  return `<div class="deck-view">
    <div class="deck-view-head"><div>${deckArt(run)}<div><h3>${esc(dataName('decks', run.deckId, DECKS[run.deckId]?.name || t('run.deck')))}</h3><p>${esc(t('deckView.cards', { n: cards.length }))} · ${esc(t('deckView.enhanced', { n: cards.filter((c) => c.enhancement).length }))} · ${esc(t('deckView.seals', { n: cards.filter((c) => c.seal).length }))}</p></div></div><span class="pill">${esc(t('deckView.cardCount', { n: cards.length }))}</span></div>
    ${bySuit.map(({ suit, cards: cs }) => `<section class="deck-suit"><h4>${esc(t('suit.' + suit))} <small>${cs.length}</small></h4><div class="deck-card-grid">${cs.map((c) => cardEl(c, { small: true, clickable: false, deckId: run.deckId })).join('')}</div></section>`).join('')}
  </div>`
}

function howToBody() {
  return `<div class="how-to">
    <section class="how-hero"><h3>${esc(t('how.goalTitle'))}</h3><p>${esc(t('how.goal'))}</p></section>
    <section><h3>${esc(t('how.roundTitle'))}</h3><p>${esc(t('how.round'))}</p></section>
    <section><h3>${esc(t('how.scoringTitle'))}</h3><p>${esc(t('how.scoring'))}</p>
      <div class="hand-table">${HANDS.map((h) => `<div><b>${esc(dataName('hands', h.id, h.name))}</b><span>${fmt(h.baseChips)} × ${fmt(h.baseMult)}</span><small>${esc(dataDesc('hands', h.id, h.desc || ''))}</small></div>`).join('')}</div>
    </section>
    <section><h3>${esc(t('how.blindsTitle'))}</h3><p>${esc(t('how.blinds'))}</p></section>
    <section><h3>${esc(t('how.shopTitle'))}</h3><p>${esc(t('how.shop'))}</p></section>
    <section><h3>${esc(t('how.tarotTitle'))}</h3><p>${esc(t('how.tarot'))}</p></section>
    <section><h3>${esc(t('how.controlsTitle'))}</h3><p>${esc(t('how.controls'))}</p></section>
    <section class="how-note"><p>${esc(t('how.note'))}</p></section>
  </div>`
}

function creditsBody() {
  return `<div class="credits">
    <div class="credit-hero"><span class="panel-kicker">${esc(t('credits.kicker'))}</span><h2>BALATRO</h2><p>${esc(t('credits.tagline'))}</p></div>
    <div class="credit-grid">
      <section><h3>${esc(t('credits.creatorTitle'))}</h3><p>${esc(t('credits.creator1'))}</p><p>${esc(t('credits.creator2'))}</p><p><a href="https://www.playbalatro.com/" target="_blank" rel="noopener noreferrer">playbalatro.com</a></p></section>
      <section><h3>${esc(t('credits.artTitle'))}</h3><p>${esc(t('credits.art1'))}</p><p>${esc(t('credits.art2'))}</p><p>${esc(t('credits.art3'))}</p><p>${esc(t('credits.art4'))}</p><p>${esc(t('credits.music1'))}</p></section>
      <section><h3>${esc(t('credits.projectTitle'))}</h3><p>${esc(t('credits.project1'))}</p><p>${esc(t('credits.project2'))}</p></section>
    </div>
    <p class="credit-small">${esc(t('credits.small'))}</p>
  </div>`
}

function settingsBody(state) {
  const zoomPct = Math.round((state.ui?.zoom || 1) * 100)
  const fitLabel = state.ui?.stacked ? t('set.fit.stacked') : t('set.fit.auto', { n: zoomPct })
  const fitDesc = state.ui?.stacked ? t('set.fit.descStacked') : t('set.fit.desc')
  const rawVolume = Number(state.settings?.musicVolume)
  const volumePct = Math.round((Number.isFinite(rawVolume) ? Math.max(0, Math.min(1, rawVolume)) : 0.4) * 100)
  return `<div class="settings">
    <div class="setting-row"><div><b>${esc(t('set.fit.title'))}</b><small>${esc(fitDesc)}</small></div><span class="pill">${esc(fitLabel)}</span></div>
    <div class="setting-row"><div><b>${esc(t('set.sound.title'))}</b><small>${esc(t('set.sound.desc'))}</small></div><button type="button" class="toggle ${state.settings.sound ? 'is-on' : ''}" data-action="toggle-sound">${esc(state.settings.sound ? t('set.sound.on') : t('set.sound.off'))}</button></div>
    <div class="setting-row"><div><b>${esc(t('set.music.title'))}</b><small>${esc(t('set.music.desc'))}</small></div><div class="music-volume"><input type="range" min="0" max="100" step="5" value="${volumePct}" data-input="music-volume" aria-label="${esc(t('set.music.title'))}" /><span class="pill" id="music-volume-value">${volumePct}%</span></div></div>
    <div class="setting-row"><div><b>${esc(t('set.anim.title'))}</b><small>${esc(t('set.anim.desc'))}</small></div><div class="speed-buttons">${[1, 2, 4].map((s) => `<button type="button" class="btn btn--small ${state.settings.speed === s ? 'is-active' : ''}" data-action="set-speed" data-speed="${s}">${s}×</button>`).join('')}</div></div>
    <div class="setting-row"><div><b>${esc(t('set.save.title'))}</b><small>${esc(t('set.save.desc'))}</small></div><span class="pill">${esc(t('set.save.local'))}</span></div>
    <p class="muted">${esc(t('set.save.note'))}</p>
  </div>`
}

function profileBody(state) {
  const meta = state.meta || {}
  const totals = collectionTotals(meta)
  const name = meta.playerName || 'P1'
  const draft = state.profileNameDraft ?? name
  const exportJson = exportProfile(state)
  const importText = state.profileImportText || ''
  return `<div class="profile-modal">
    <div class="profile-top">
      <div class="profile-avatar" aria-hidden="true">${esc(name.slice(0, 2).toUpperCase())}</div>
      <div class="profile-name-box">
        <label for="profile-name-input">${esc(t('profile.name'))}</label>
        <div class="profile-name-edit">
          <input id="profile-name-input" data-input="profile-name" type="text" maxlength="16" autocomplete="off" spellcheck="false" value="${esc(draft)}" />
          <button type="button" class="btn btn--small btn--play" data-action="save-profile-name">${esc(t('profile.saveName'))}</button>
        </div>
      </div>
    </div>
    <div class="profile-stats">
      <div class="profile-stat profile-stat--blue"><span>${esc(t('profile.runs'))}</span><b>${fmt(meta.runs || 0)}</b></div>
      <div class="profile-stat profile-stat--green"><span>${esc(t('profile.wins'))}</span><b>${fmt(meta.wins || 0)}</b></div>
      <div class="profile-stat profile-stat--orange"><span>${esc(t('profile.bestAnte'))}</span><b>${fmt(meta.bestAnte || 0)}</b></div>
      <div class="profile-stat profile-stat--gold"><span>${esc(t('profile.bestHand'))}</span><b>${meta.bestHand ? fmt(meta.bestHand) : '—'}</b></div>
      <div class="profile-stat profile-stat--collection"><span>${esc(t('collection'))}</span><b>${fmt(totals.seen)}</b><small>/ ${fmt(totals.total)}</small></div>
    </div>
    <div class="profile-transfer">
      <section class="profile-panel">
        <h3><span aria-hidden="true">⇩</span> ${esc(t('profile.exportTitle'))}</h3>
        <p>${esc(t('profile.exportDesc'))}</p>
        <div class="profile-btn-row">
          <button type="button" class="btn btn--small btn--play" data-action="export-profile">${esc(t('profile.download'))}</button>
          <button type="button" class="btn btn--small btn--ghost" data-action="copy-profile">${esc(t('profile.copy'))}</button>
        </div>
        <label class="profile-label" for="profile-export-json">JSON</label>
        <textarea id="profile-export-json" class="profile-json" readonly rows="6" spellcheck="false" aria-label="${esc(t('profile.exportTitle'))} JSON">${esc(exportJson)}</textarea>
      </section>
      <section class="profile-panel">
        <h3><span aria-hidden="true">⇧</span> ${esc(t('profile.importTitle'))}</h3>
        <p>${esc(t('profile.importDesc'))}</p>
        <p class="profile-warn">${esc(t('profile.importWarn'))}</p>
        <div class="profile-btn-row">
          <button type="button" class="btn btn--small btn--secondary" data-action="pick-profile-file">${esc(t('profile.chooseFile'))}</button>
        </div>
        <input type="file" id="profile-import-file" class="profile-file" accept=".json,application/json" data-input="profile-import-file" tabindex="-1" aria-hidden="true" />
        <label class="profile-label" for="profile-import-json">${esc(t('profile.orPaste'))}</label>
        <textarea id="profile-import-json" class="profile-json profile-json--import" data-input="profile-import-text" rows="4" spellcheck="false" placeholder="{\n  &quot;format&quot;: &quot;balatro-fan-profile&quot; ...\n}">${esc(importText)}</textarea>
        <div class="profile-btn-row">
          <button type="button" class="btn btn--small btn--play" data-action="import-profile">${esc(t('profile.importBtn'))}</button>
        </div>
      </section>
    </div>
  </div>`
}

function languageBody(state) {
  const active = state.lang || 'en'
  return `<div class="language-modal">
    <p class="language-lead">${esc(t('language.choose'))}</p>
    <div class="language-grid">
      ${LANGS.map((l) => `<button type="button" class="language-choice ${l.code === active ? 'is-active' : ''}" data-action="set-language" data-lang="${l.code}" aria-pressed="${l.code === active}">
        <span class="language-code" aria-hidden="true">${esc(l.short)}</span>
        <span class="language-label">${esc(l.label)}</span>
        <span class="language-check" aria-hidden="true">${l.code === active ? '✓' : ''}</span>
      </button>`).join('')}
    </div>
    <p class="language-note">${esc(t('language.note'))}</p>
  </div>`
}

function jokerDetailBody(run, joker) {
  const def = JOKERS[joker.id]
  if (!def) return ''
  if (joker.flipped) {
    // Amber Acorn keeps the Joker's identity hidden until the round ends.
    return `<div class="detail-card">
      <div class="detail-art">${artWrap(ART.deck(run.deckId || 'red'), t('detail.flippedTitle'), '?', 'joker-art')}</div>
      <div class="detail-info">
        <span class="pill">${esc(t('detail.flipped'))}</span>
        <h3>${esc(t('detail.flippedTitle'))}</h3>
        <p>${esc(t('detail.flippedDesc'))}</p>
        <div class="detail-actions">
          <button type="button" class="btn btn--ghost btn--small" data-action="move-joker" data-uid="${esc(joker.uid)}" data-dir="-1">${esc(t('detail.moveLeft'))}</button>
          <button type="button" class="btn btn--ghost btn--small" data-action="move-joker" data-uid="${esc(joker.uid)}" data-dir="1">${esc(t('detail.moveRight'))}</button>
          <button type="button" class="btn btn--danger btn--small" data-action="sell-joker" data-uid="${esc(joker.uid)}">${esc(t('detail.sell', { price: money(jokerSellValue(run, joker)) }))}</button>
        </div>
      </div>
    </div>`
  }
  const edition = joker.edition && joker.edition !== 'base' ? EDITIONS[joker.edition] : null
  const stateText = jokerStateText(run, joker)
  const name = dataName('jokers', joker.id, def.name)
  return `<div class="detail-card">
    <div class="detail-art">${artWrap(ART.joker(joker.id), name, def.icon || '🃏', 'joker-art')}</div>
    <div class="detail-info">
      <span class="rarity-pill" style="--rarity:${JOKER_RARITY[def.rarity]?.color || '#fff'}">${esc(t('rarity.' + def.rarity))}</span>
      <h3>${esc(name)}</h3>
      <p>${esc(dataDesc('jokers', joker.id, def.desc))}</p>
      ${edition ? `<p class="detail-edition">${esc(dataName('editions', joker.edition, edition.name))}: ${esc(dataDesc('editions', joker.edition, edition.desc))}</p>` : ''}
      ${stateText ? `<p class="detail-state">${esc(stateText)}</p>` : ''}
      ${joker.disabled ? `<p class="detail-warning">${esc(t('detail.disabledBoss'))}</p>` : ''}
      ${joker.flipped ? `<p class="detail-warning">${esc(t('detail.flippedWarn'))}</p>` : ''}
      <div class="detail-actions">
        <button type="button" class="btn btn--ghost btn--small" data-action="move-joker" data-uid="${esc(joker.uid)}" data-dir="-1">${esc(t('detail.moveLeft'))}</button>
        <button type="button" class="btn btn--ghost btn--small" data-action="move-joker" data-uid="${esc(joker.uid)}" data-dir="1">${esc(t('detail.moveRight'))}</button>
        <button type="button" class="btn btn--danger btn--small" data-action="sell-joker" data-uid="${esc(joker.uid)}">${esc(t('detail.sell', { price: money(jokerSellValue(run, joker)) }))}</button>
      </div>
    </div>
  </div>`
}

function consumableDetailBody(run, item) {
  const def = getConsumableDef(item)
  if (!def) return ''
  const target = def.target || { min: 0, max: 0 }
  const check = canUseConsumable(run, item, { fromPack: false })
  const selected = run.selected.length
  const kindKey = item.kind === 'tarot' ? 'tarots' : item.kind === 'planet' ? 'planets' : 'spectrals'
  const name = dataName(kindKey, item.id, def.name)
  const desc = dataDesc(kindKey, item.id, def.desc) || (item.kind === 'planet' && def.hand ? t('common.planetDesc', { hand: dataName('hands', def.hand, HAND_BY_ID[def.hand]?.name || '') }) : '')
  return `<div class="detail-card">
    <div class="detail-art">${artWrap(consumableArt(item.kind, item.id), name, def.icon || '✦', 'consumable-art')}</div>
    <div class="detail-info">
      <span class="pill">${esc(t('type.' + item.kind))}</span>
      <h3>${esc(name)}</h3>
      <p>${esc(desc)}</p>
      ${target.min ? `<p class="detail-state">${esc(t('detail.selectCards', { range: target.min === target.max ? target.min : `${target.min}–${target.max}`, n: selected }))}</p>` : ''}
      ${!check.ok ? `<p class="detail-warning">${esc(check.reason)}</p>` : ''}
      <div class="detail-actions">
        <button type="button" class="btn btn--play btn--small" data-action="use-consumable" data-uid="${esc(item.uid)}">${esc(t('detail.use'))}</button>
        <button type="button" class="btn btn--danger btn--small" data-action="sell-consumable" data-uid="${esc(item.uid)}">${esc(t('detail.sell', { price: money(consumableSellValue(run, item)) }))}</button>
      </div>
    </div>
  </div>`
}

export function renderModal(state) {
  const modal = state.modal
  if (!modal) return ''
  const run = state.run
  switch (modal.type) {
    case 'victory':
      return modalShell(t('modal.victory'), victoryBody(run), { blocking: true, wide: true, className: 'modal--victory' })
    case 'gameover':
      return modalShell(t('modal.gameover'), gameOverBody(run), { blocking: true, wide: true, className: 'modal--gameover' })
    case 'menu':
      return modalShell(t('menu.title'), menuBody(run), { wide: true })
    case 'run-info':
      return modalShell(t('menu.runInfo'), runInfoBody(run), { wide: true })
    case 'deck':
      return modalShell(t('menu.deck'), deckViewBody(run), { wide: true })
    case 'how-to':
      return modalShell(t('howToPlay'), howToBody(), { wide: true })
    case 'credits':
      return modalShell(t('credits'), creditsBody(), { wide: true })
    case 'settings':
      return modalShell(t('settings'), settingsBody(state), { wide: true })
    case 'profile':
      return modalShell(t('profile'), profileBody(state), { wide: true, className: 'modal--profile' })
    case 'language':
      return modalShell(t('language'), languageBody(state), { className: 'modal--language' })
    case 'joker': {
      const joker = run?.jokers.find((j) => j.uid === modal.uid)
      if (!joker) return ''
      return modalShell(joker.flipped ? t('detail.flippedShort') : dataName('jokers', joker.id, JOKERS[joker.id]?.name || 'JOKER'), jokerDetailBody(run, joker), { wide: true })
    }
    case 'consumable': {
      const item = run?.consumables.find((c) => c.uid === modal.uid)
      if (!item) return ''
      return modalShell(dataName(item.kind === 'tarot' ? 'tarots' : item.kind === 'planet' ? 'planets' : 'spectrals', item.id, getConsumableDef(item)?.name || 'CONSUMABLE'), consumableDetailBody(run, item), { wide: true })
    }
    default:
      return ''
  }
}
