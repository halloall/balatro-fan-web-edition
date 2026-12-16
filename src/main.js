import './style.css'
import './theme.css'
import { renderApp } from './ui.js'
import { esc } from './ui/common.js'
import { sound } from './sound.js'
import { DECKS } from './data.js'
import * as G from './game/index.js'
import { isLang, setLang, t } from './i18n.js'
import { dataName } from './i18n-data.js'
import {
  normalizeMeta, cleanPlayerName, syncDiscoveries, exportProfile, parseProfile, downloadProfile,
} from './profile.js'

const SAVE_KEY = 'balatro-fan-run-v1'
const META_KEY = 'balatro-fan-meta-v1'
const SETTINGS_KEY = 'balatro-fan-settings-v1'
const LANG_KEY = 'balatro-fan-lang-v1'

const app = document.getElementById('app')

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}
function saveJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch {}
}

function loadLang() {
  try { return localStorage.getItem(LANG_KEY) || 'en' } catch { return 'en' }
}

const bootLang = loadLang()

const state = {
  screen: 'title',
  run: null,
  modal: null,
  score: null,
  toast: null,
  deckChoice: 'red',
  seedInput: '',
  saveInfo: null,
  lang: isLang(bootLang) ? bootLang : 'en',
  collectionTab: 'jokers',
  profileNameDraft: null,
  profileImportText: '',
  meta: normalizeMeta(loadJSON(META_KEY, null)),
  settings: Object.assign({ sound: true, speed: 1 }, loadJSON(SETTINGS_KEY, {})),
  busy: false,
}

setLang(state.lang)
sound.setEnabled(state.settings.sound)

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------
let toastTimer = null
let renderQueued = false

// Auto-fit: the table is laid out on a design stage and scaled with CSS zoom so
// it fills the window at any size or browser zoom. Narrow or very short
// windows switch to the stacked, scrollable layout instead (see theme.css).
const UI_FIT = { gameW: 1280, gameH: 680, screenW: 1280, screenH: 720, maxZoom: 2.4, stackW: 820, stackH: 460 }

function uiMetrics() {
  const vw = Math.max(320, window.innerWidth)
  const vh = Math.max(320, window.innerHeight)
  const isGame = state.screen === 'game' && !!state.run
  const mode = isGame ? 'game' : 'screen'
  if (vw <= UI_FIT.stackW || vh <= UI_FIT.stackH) return { stacked: true, zoom: 1, w: vw, h: vh, mode }
  const baseW = isGame ? UI_FIT.gameW : UI_FIT.screenW
  const baseH = isGame ? UI_FIT.gameH : UI_FIT.screenH
  const fit = Math.min(vw / baseW, vh / baseH)
  const zoom = Math.max(0.5, Math.min(UI_FIT.maxZoom, fit))
  return { stacked: false, zoom, w: vw / zoom, h: vh / zoom, mode }
}

function applyUiMetrics() {
  const m = uiMetrics()
  const root = document.documentElement
  root.style.setProperty('--ui-zoom', String(Math.round(m.zoom * 10000) / 10000))
  root.style.setProperty('--stage-w', `${Math.round(m.w * 100) / 100}px`)
  root.style.setProperty('--stage-h', `${Math.round(m.h * 100) / 100}px`)
  root.dataset.ui = m.stacked ? 'stacked' : 'fit'
  state.ui = { zoom: m.zoom, stacked: m.stacked, w: m.w, h: m.h }
  return m
}

let lastOverlayKey = ''

// FLIP card motion: the table re-renders as one HTML string, so measure the old
// card positions first, then animate the new nodes from their old spots. Cards
// that leave the hand fly back to the deck pile as short-lived ghosts.
function captureCardMotion() {
  const rects = new Map()
  const ghosts = []
  for (const el of app.querySelectorAll('[data-anim-key]')) {
    const key = el.dataset.animKey
    const r = el.getBoundingClientRect()
    rects.set(key, r)
    if (el.closest('.hand-fan') || el.closest('.pack-hand')) {
      ghosts.push({ key, rect: r, html: el.outerHTML })
    }
  }
  return { rects, ghosts }
}

function animateCardMotion(before) {
  if (!before) return
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  const zoom = state.ui?.zoom || 1
  const speed = Math.max(1, Number(state.settings?.speed) || 1)
  const duration = Math.max(90, Math.round(260 / speed))
  const ease = 'cubic-bezier(.2,.8,.2,1)'
  const deck = app.querySelector('.deck-pile')?.getBoundingClientRect()
  const next = [...app.querySelectorAll('[data-anim-key]')]
  const nextKeys = new Set(next.map((el) => el.dataset.animKey))
  let entering = 0
  for (const el of next) {
    const key = el.dataset.animKey
    const prev = before.rects.get(key)
    const r = el.getBoundingClientRect()
    if (prev) {
      const dx = (prev.left - r.left) / zoom
      const dy = (prev.top - r.top) / zoom
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue
      el.animate(
        [{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }],
        { duration, easing: ease },
      )
    } else if (deck && (el.closest('.hand-fan') || el.closest('.pack-hand'))) {
      const dx = (deck.left + deck.width / 2 - (r.left + r.width / 2)) / zoom
      const dy = (deck.top + deck.height / 2 - (r.top + r.height / 2)) / zoom
      el.animate(
        [
          { translate: `${dx}px ${dy}px`, scale: 0.82, opacity: 0 },
          { translate: '0 0', scale: 1, opacity: 1 },
        ],
        { duration, delay: Math.min(entering * 22, 150), easing: ease, fill: 'backwards' },
      )
      entering += 1
    } else if (el.closest('.tray') || el.closest('.shelf-item')) {
      el.animate(
        [
          { opacity: 0, translate: '0 10px', scale: 0.92 },
          { opacity: 1, translate: '0 0', scale: 1 },
        ],
        { duration: Math.round(duration * 0.8), delay: Math.min(entering * 20, 120), easing: ease, fill: 'backwards' },
      )
      entering += 1
    }
  }
  if (!deck) return
  for (const g of before.ghosts) {
    if (nextKeys.has(g.key)) continue
    const ghost = document.createElement('div')
    ghost.className = 'card-ghost'
    ghost.style.left = `${g.rect.left}px`
    ghost.style.top = `${g.rect.top}px`
    ghost.style.width = `${g.rect.width}px`
    ghost.style.height = `${g.rect.height}px`
    ghost.innerHTML = g.html
    document.body.appendChild(ghost)
    // Ghosts live on document.body, outside the zoomed app, so use screen pixels.
    const dx = deck.left + deck.width / 2 - (g.rect.left + g.rect.width / 2)
    const dy = deck.top + deck.height / 2 - (g.rect.top + g.rect.height / 2)
    const anim = ghost.animate(
      [
        { translate: '0 0', scale: 1, opacity: 1 },
        { translate: `${dx}px ${dy}px`, scale: 0.55, opacity: 0 },
      ],
      { duration: Math.round(duration * 0.9), easing: 'cubic-bezier(.4,0,.7,1)' },
    )
    anim.onfinish = () => ghost.remove()
    anim.oncancel = () => ghost.remove()
  }
}

function render() {
  if (renderQueued) return
  renderQueued = true
  requestAnimationFrame(() => {
    renderQueued = false
    applyUiMetrics()
    // Add anything seen in the current run, shop or pack to the Collection.
    if (syncDiscoveries(state)) saveJSON(META_KEY, state.meta)
    const motion = captureCardMotion()
    app.innerHTML = renderApp(state)
    animateCardMotion(motion)
    // When an overlay opens, move keyboard focus into it. The table behind it is
    // inert, so Tab cannot reach background buttons while scoring or in a pack.
    const packOpen = state.run?.phase === 'pack' && !!state.run.pack
    const overlayKey = state.score ? 'score' : packOpen ? 'pack' : state.modal ? `modal:${state.modal.type}` : ''
    if (overlayKey && overlayKey !== lastOverlayKey) {
      let target = null
      if (overlayKey === 'score') target = app.querySelector('[data-action="skip-score"]')
      else if (overlayKey === 'pack') {
        target = app.querySelector('.pack-options [data-action="pack-take"]:not([disabled])') || app.querySelector('.pack-overlay [data-action="pack-close"]')
      } else if (overlayKey === 'modal:language') {
        target = app.querySelector('.language-choice.is-active') || app.querySelector('.language-choice')
      } else target = app.querySelector('.modal button:not([disabled]), .modal [data-action]:not([disabled])')
      target?.focus({ preventScroll: true })
    }
    lastOverlayKey = overlayKey
  })
}

let resizeRaf = 0
function onResize() {
  if (resizeRaf) return
  resizeRaf = requestAnimationFrame(() => {
    resizeRaf = 0
    applyUiMetrics()
    // The Settings window shows the live fit percentage, so refresh it on resize.
    if (state.modal?.type === 'settings') render()
  })
}
window.addEventListener('resize', onResize)
window.addEventListener('orientationchange', onResize)

function toast(message, type = 'info', ms = 2600) {
  state.toast = { message, type }
  render()
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { state.toast = null; render() }, ms)
}

function refreshSaveInfo() {
  const save = loadJSON(SAVE_KEY, null)
  if (save && save.run) {
    state.saveInfo = {
      ante: save.run.ante,
      money: save.run.money,
      deckName: dataName('decks', save.run.deckId, DECKS[save.run.deckId]?.name || 'Deck'),
      phase: save.run.phase,
    }
  } else {
    state.saveInfo = null
  }
}

function persist() {
  const run = state.run
  if (run && run.phase !== 'gameover') saveJSON(SAVE_KEY, { run, savedAt: Date.now() })
  else { try { localStorage.removeItem(SAVE_KEY) } catch {} }
  saveJSON(META_KEY, state.meta)
  saveJSON(SETTINGS_KEY, state.settings)
  refreshSaveInfo()
}

function updateMeta() {
  const run = state.run
  if (!run) return
  state.meta.runs = Math.max(state.meta.runs || 0, 1)
  state.meta.bestAnte = Math.max(state.meta.bestAnte || 0, run.ante)
  state.meta.bestHand = Math.max(state.meta.bestHand || 0, run.stats.bestHandScore || 0)
  if (run.won && !run.flags.winCredited) {
    run.flags.winCredited = true
    state.meta.wins = (state.meta.wins || 0) + 1
  }
}

// ---------------------------------------------------------------------------
// Modal helpers
// ---------------------------------------------------------------------------
function openModal(type, extra = {}) {
  // Remember the control that opened the first modal so Escape/close can return focus there.
  if (!state.modal) {
    const opener = document.activeElement?.closest?.('[data-action]')
    state.modalReturn = opener?.dataset.action || null
  }
  state.modal = { type, ...extra }
  render()
}
function closeModal() {
  if (state.modal?.blocking) return
  const returnTo = state.modalReturn
  state.modal = null
  state.modalReturn = null
  render()
  if (returnTo) {
    // render() swaps the DOM on the next frame, so focus the opener after that swap.
    requestAnimationFrame(() => {
      const el = document.querySelector(`[data-action="${returnTo}"]`)
      if (el) el.focus({ preventScroll: true })
    })
  }
}

async function copyToClipboard(text) {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true }
  } catch { /* fall through to the old selection method */ }
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  } catch { return false }
}

// Apply an imported profile. Only profile keys are written: a saved run in
// localStorage is left alone, so importing at the title never removes it.
function applyProfileFromText(text) {
  const parsed = parseProfile(text)
  if (!parsed.ok) {
    sound.play('error')
    toast(t('profile.importInvalid'), 'error')
    return false
  }
  state.meta = parsed.data.meta
  state.settings = { ...state.settings, ...parsed.data.settings }
  state.lang = parsed.data.lang
  setLang(state.lang)
  sound.setEnabled(state.settings.sound)
  state.profileNameDraft = null
  state.profileImportText = ''
  state.modal = null
  state.modalReturn = null
  saveJSON(META_KEY, state.meta)
  saveJSON(SETTINGS_KEY, state.settings)
  try { localStorage.setItem(LANG_KEY, state.lang) } catch {}
  refreshSaveInfo()
  render()
  toast(t('profile.imported'), 'success')
  return true
}

function syncPhaseModal() {
  const run = state.run
  if (!run) return
  if (run.phase === 'cashout') state.modal = { type: 'cashout', blocking: true }
  else if (run.phase === 'victory') state.modal = { type: 'victory', blocking: true }
  else if (run.phase === 'gameover') state.modal = { type: 'gameover', blocking: true }
  else if (state.modal && ['cashout', 'victory', 'gameover'].includes(state.modal.type)) state.modal = null
}

function afterAction(res, opts = {}) {
  if (!res) return
  if (!res.ok) {
    if (res.reason) toast(res.reason, 'error')
    sound.play('error')
    render()
    return
  }
  if (res.message) toast(res.message, opts.type || 'success')
  if (opts.sound) sound.play(opts.sound)
  updateMeta()
  persist()
  syncPhaseModal()
  render()
}

// ---------------------------------------------------------------------------
// Scoring animation
// ---------------------------------------------------------------------------
function cloneRun(run) {
  return JSON.parse(JSON.stringify(run))
}

function playHandAnimated() {
  if (state.busy || !state.run || state.run.phase !== 'playing') return
  if (!state.run.selected.length) { toast(t('msg.selectToPlay'), 'error'); sound.play('error'); return }
  const before = cloneRun(state.run)
  const result = G.playHand(state.run)
  if (!result.ok) { toast(result.reason || t('msg.cannotPlayHand'), 'error'); sound.play('error'); return }
  state.modal = null
  let scoringIds = []
  if (result.valid) {
    try { scoringIds = G.evaluateHand(before, result.playedIds || []).scoringIds || [] } catch { scoringIds = [] }
  }
  state.score = {
    before, result, events: result.events || [], index: 0,
    chips: result.baseChips || 0, mult: result.baseMult || 0, total: 0,
    log: [], scoringIds,
  }
  state.busy = true
  sound.play('play')
  render()
  // After the table render swaps in, mirror the first scoring values into the HUD.
  requestAnimationFrame(() => updateScoreDom())
  runScoreAnimation()
}

function scoreStepDelay() {
  return Math.max(18, 170 / (state.settings.speed || 1))
}

function runScoreAnimation() {
  const s = state.score
  if (!s) return
  const ev = s.events[s.index]
  if (!ev) {
    finishScoreAnimation()
    return
  }
  s.index += 1
  if (ev.type === 'hand') {
    s.chips = ev.chips
    s.mult = ev.mult
    // Keep the pop-up short like the original's "+10" / "X1.5 Mult" callouts:
    // the hand name and level already sit in the heading and sidebar.
    if (ev.blocked) s.log.push(t('score.blockedByName', { name: ev.name }))
    else s.log.push(`${ev.chips} × ${ev.mult}`)
  } else if (ev.type === 'chips') {
    s.chips = ev.total
    s.log.push(t('score.chipsGain', { label: ev.label, amount: ev.amount }))
    sound.play('chip')
  } else if (ev.type === 'mult') {
    s.mult = ev.total
    s.log.push(t('score.multGain', { label: ev.label, amount: ev.amount }))
    sound.play('mult')
  } else if (ev.type === 'xmult') {
    s.mult = ev.total
    s.log.push(t('score.xMultGain', { label: ev.label, x: ev.x }))
    sound.play('xmult')
  } else if (ev.type === 'money') {
    s.log.push(t('score.moneyGain', { label: ev.label, amount: ev.amount }))
    sound.play('money')
  } else if (ev.type === 'note') {
    s.log.push(ev.text)
  } else if (ev.type === 'total') {
    s.total = ev.score
    s.log.push(t('score.totalLine', { total: Math.round(ev.score).toLocaleString('en-US') }))
    sound.play('cashout')
  }
  updateScoreDom()
  setTimeout(runScoreAnimation, scoreStepDelay())
}

function updateScoreDom() {
  const s = state.score
  if (!s) return
  const chips = document.getElementById('score-chips')
  const mult = document.getElementById('score-mult')
  const total = document.getElementById('score-total')
  const log = document.getElementById('score-log')
  if (chips) chips.textContent = Math.round(s.chips).toLocaleString('en-US')
  if (mult) mult.textContent = (Math.round(s.mult * 100) / 100).toLocaleString('en-US')
  if (total) total.textContent = Math.round(s.total).toLocaleString('en-US')
  // Live values in the left HUD behind the scoring view.
  const hudName = document.getElementById('hud-hand-name')
  const hudChips = document.getElementById('hud-chips')
  const hudMult = document.getElementById('hud-mult')
  const hudRound = document.getElementById('hud-roundscore')
  if (hudName && s.result) {
    hudName.closest('.hud-hand')?.classList.remove('is-empty')
    hudName.innerHTML = `${esc(s.result.displayName || t('hud.handFallback'))}${s.result.level ? ` <small>${esc(t('common.lvlShort'))}${s.result.level}</small>` : ''}`
  }
  if (hudChips) hudChips.textContent = Math.round(s.chips).toLocaleString('en-US')
  if (hudMult) hudMult.textContent = (Math.round(s.mult * 100) / 100).toLocaleString('en-US')
  if (hudRound) hudRound.textContent = Math.max(0, Math.round((s.before?.roundScore || 0) + (s.total || 0))).toLocaleString('en-US')
  if (log) {
    log.innerHTML = s.log.slice(-7).map((l) => `<div class="score-log-row">${esc(l)}</div>`).join('')
    log.scrollTop = log.scrollHeight
  }
}

function finishScoreAnimation() {
  const s = state.score
  if (!s) return
  state.score = null
  state.busy = false
  const result = s.result
  if (result.outcome === 'win') sound.play('win')
  else if (result.outcome === 'lose') sound.play('lose')
  updateMeta()
  persist()
  syncPhaseModal()
  render()
  if (result.outcome === 'continue' && result.valid) {
    // Nothing extra: the table shows the new hand.
  }
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------
function scrollToTop() {
  requestAnimationFrame(() => {
    window.scrollTo(0, 0)
    const frame = document.querySelector('.zoom-frame--screen')
    if (frame) frame.scrollTop = 0
  })
}

const actions = {
  'open-deck-select'() { state.screen = 'deck-select'; render() },
  'back-to-title'() { state.screen = 'title'; render(); scrollToTop() },
  'open-collection'() {
    state.screen = 'collection'
    state.modal = null
    sound.play('click')
    render()
    scrollToTop()
  },
  'set-collection-tab'(el) {
    if (!el.dataset.tab) return
    state.collectionTab = el.dataset.tab
    sound.play('click')
    render()
    scrollToTop()
  },
  'select-deck'(el) { state.deckChoice = el.dataset.deck; render() },
  'start-run'() {
    const raw = (state.seedInput || '').trim()
    let seed = null
    if (raw) {
      if (/^\d+$/.test(raw)) seed = Number(raw) >>> 0
      else {
        let h = 2166136261
        for (let i = 0; i < raw.length; i++) { h ^= raw.charCodeAt(i); h = Math.imul(h, 16777619) }
        seed = h >>> 0
      }
    }
    startRun(state.deckChoice || 'red', seed)
  },
  'continue-run'() {
    const save = loadJSON(SAVE_KEY, null)
    if (!save?.run) { toast(t('msg.noSavedRun'), 'error'); return }
    state.run = save.run
    state.screen = 'game'
    state.modal = null
    state.score = null
    state.busy = false
    syncPhaseModal()
    render()
    toast(t('msg.runLoaded'), 'success')
  },
  'start-blind'() {
    const res = G.startBlind(state.run)
    if (res.ok) { sound.play('shuffle'); state.modal = null }
    afterAction(res)
  },
  'skip-blind'() {
    const res = G.skipBlind(state.run)
    if (res.ok) {
      sound.play('select')
      if (res.packOpened) sound.play('pack')
    }
    afterAction(res)
  },
  'reroll-boss'() { afterAction(G.rerollBoss(state.run), { sound: 'buy' }) },
  'select-card'(el) {
    if (state.busy) return
    const id = el.dataset.cardId
    const res = G.toggleSelected(state.run, id)
    if (!res.ok) { toast(res.reason, 'error'); sound.play('error'); return }
    sound.play(res.selected ? 'select' : 'deselect')
    persist()
    render()
  },
  'sort-hand'() {
    state.run.sortMode = state.run.sortMode === 'rank' ? 'suit' : 'rank'
    G.sortHand(state.run)
    sound.play('click')
    persist()
    render()
  },
  'sort-rank'() {
    state.run.sortMode = 'rank'
    G.sortHand(state.run)
    sound.play('click')
    persist()
    render()
  },
  'sort-suit'() {
    state.run.sortMode = 'suit'
    G.sortHand(state.run)
    sound.play('click')
    persist()
    render()
  },
  'play-hand'() { playHandAnimated() },
  'discard-hand'() {
    if (state.busy) return
    const res = G.discardSelected(state.run)
    if (res.ok) sound.play('shuffle')
    afterAction(res)
  },
  'skip-score'() {
    if (!state.score) return
    state.score.index = state.score.events.length
    finishScoreAnimation()
  },
  'cashout-next'() {
    const res = G.enterShop(state.run)
    if (res.ok) sound.play('cashout')
    afterAction(res)
  },
  'next-round'() { afterAction(G.nextRoundFromShop(state.run), { sound: 'click' }) },
  'buy-shop-card'(el) { afterAction(G.buyShopCard(state.run, Number(el.dataset.index)), { sound: 'buy' }) },
  'buy-pack'(el) {
    const res = G.buyPack(state.run, Number(el.dataset.index))
    if (res.ok) sound.play('pack')
    afterAction(res)
  },
  'buy-voucher'(el) { afterAction(G.buyVoucher(state.run, Number(el.dataset.index)), { sound: 'buy' }) },
  'reroll-shop'() { afterAction(G.rerollShop(state.run), { sound: 'shuffle' }) },
  'pack-take'(el) {
    const res = G.usePackOption(state.run, Number(el.dataset.index))
    if (res.ok) sound.play('select')
    afterAction(res)
  },
  'pack-close'() { afterAction(G.closePack(state.run), { sound: 'click' }) },
  'open-joker'(el) { openModal('joker', { uid: el.dataset.uid }) },
  'open-consumable'(el) { openModal('consumable', { uid: el.dataset.uid }) },
  'sell-joker'(el) {
    const res = G.sellJoker(state.run, el.dataset.uid)
    if (res.ok) state.modal = null
    afterAction(res, { sound: 'money' })
  },
  'move-joker'(el) {
    const res = G.moveJoker(state.run, el.dataset.uid, Number(el.dataset.dir))
    if (!res.ok) { toast(res.reason, 'error'); return }
    sound.play('click')
    persist()
    render()
  },
  'use-consumable'(el) {
    const item = state.run?.consumables?.find((c) => c.uid === el.dataset.uid)
    const def = item ? G.getConsumableDef(item) : null
    if (state.run?.phase === 'shop' && item && item.kind !== 'planet' && (def?.target?.min || 0) > 0) {
      const req = def.target.min === def.target.max ? `${def.target.min}` : `${def.target.min}–${def.target.max}`
      toast(t('msg.needsSelectedCards', { req }), 'error')
      sound.play('error')
      return
    }
    const res = G.useConsumable(state.run, el.dataset.uid)
    if (res.ok) state.modal = null
    afterAction(res, { sound: 'select' })
  },
  'sell-consumable'(el) {
    const res = G.sellConsumable(state.run, el.dataset.uid)
    if (res.ok) state.modal = null
    afterAction(res, { sound: 'money' })
  },
  'open-menu'() { openModal('menu') },
  'open-run-info'() { openModal('run-info') },
  'open-deck'() { openModal('deck') },
  'open-how-to'() { openModal('how-to') },
  'open-credits'() { openModal('credits') },
  'open-settings'() { openModal('settings') },
  'open-profile'() {
    state.profileNameDraft = state.meta.playerName || 'P1'
    state.profileImportText = ''
    openModal('profile')
  },
  'open-language'() { openModal('language') },
  'set-language'(el) {
    const code = el.dataset.lang
    if (!isLang(code)) return
    state.lang = code
    setLang(code)
    try { localStorage.setItem(LANG_KEY, code) } catch {}
    sound.play('click')
    state.modal = null
    refreshSaveInfo()
    render()
  },
  'save-profile-name'() {
    const raw = state.profileNameDraft ?? document.getElementById('profile-name-input')?.value ?? state.meta.playerName
    state.meta.playerName = cleanPlayerName(raw)
    state.profileNameDraft = null
    saveJSON(META_KEY, state.meta)
    sound.play('click')
    render()
    toast(t('profile.nameSaved'), 'success')
  },
  'export-profile'() {
    const json = exportProfile(state)
    const ok = downloadProfile(json, state.meta.playerName)
    if (!ok) { sound.play('error'); toast(t('profile.copyFail'), 'error') }
  },
  'copy-profile'() {
    const json = exportProfile(state)
    copyToClipboard(json).then((ok) => {
      if (ok) sound.play('click')
      else sound.play('error')
      toast(t(ok ? 'profile.copied' : 'profile.copyFail'), ok ? 'success' : 'error')
    })
  },
  'pick-profile-file'() { document.getElementById('profile-import-file')?.click() },
  'import-profile'() { applyProfileFromText(state.profileImportText || '') },
  'close-modal'() { closeModal() },
  'toggle-sound'() {
    state.settings.sound = !state.settings.sound
    sound.setEnabled(state.settings.sound)
    if (state.settings.sound) sound.play('click')
    saveJSON(SETTINGS_KEY, state.settings)
    render()
  },
  'set-speed'(el) {
    state.settings.speed = Number(el.dataset.speed) || 1
    saveJSON(SETTINGS_KEY, state.settings)
    sound.play('click')
    render()
  },
  'cycle-speed'() {
    const speeds = [1, 2, 4]
    const i = speeds.indexOf(state.settings.speed)
    state.settings.speed = speeds[(i + 1) % speeds.length]
    saveJSON(SETTINGS_KEY, state.settings)
    sound.play('click')
    render()
  },
  'victory-continue'() { afterAction(G.continueEndless(state.run), { sound: 'win' }) },
  'new-run'() {
    state.run = null
    state.modal = null
    state.score = null
    state.busy = false
    state.screen = 'deck-select'
    try { localStorage.removeItem(SAVE_KEY) } catch {}
    refreshSaveInfo()
    render()
  },
  'quit-title'() {
    if (state.run) persist()
    state.run = null
    state.modal = null
    state.score = null
    state.busy = false
    state.screen = 'title'
    refreshSaveInfo()
    render()
  },
}

function startRun(deckId, seed) {
  const run = G.newRun(deckId, seed)
  state.run = run
  state.screen = 'game'
  state.modal = null
  state.score = null
  state.busy = false
  state.meta.runs = (state.meta.runs || 0) + 1
  persist()
  refreshSaveInfo()
  sound.play('shuffle')
  render()
  toast(t('common.started', { deck: dataName('decks', deckId, DECKS[deckId]?.name || 'Run'), seed: run.seed }), 'success')
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------
document.addEventListener('click', (e) => {
  sound.init()
  const target = e.target.closest('[data-action]')
  if (!target) return
  const action = target.dataset.action
  if (action === 'close-modal' && target.classList.contains('modal-backdrop') && e.target !== target) return
  const fn = actions[action]
  if (!fn) return
  e.preventDefault()
  e.stopPropagation()
  fn(target)
})

document.addEventListener('input', (e) => {
  const input = e.target.closest('[data-input]')
  if (!input) return
  const key = input.dataset.input
  if (key === 'seed') state.seedInput = input.value
  else if (key === 'profile-name') state.profileNameDraft = input.value
  else if (key === 'profile-import-text') state.profileImportText = input.value
})

document.addEventListener('change', (e) => {
  const input = e.target.closest('input[type="file"][data-input="profile-import-file"]')
  if (!input) return
  const file = input.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    const text = String(reader.result || '')
    state.profileImportText = text
    applyProfileFromText(text)
  }
  reader.onerror = () => { sound.play('error'); toast(t('profile.importInvalid'), 'error') }
  reader.readAsText(file)
  input.value = ''
})

document.addEventListener('keydown', (e) => {
  if (e.target.matches?.('[data-input="profile-name"]') && e.key === 'Enter') {
    e.preventDefault()
    actions['save-profile-name']()
    return
  }
  if (e.target.matches('input, textarea')) return
  // Let a focused button or link handle Space/Enter itself instead of firing a game shortcut.
  if ((e.key === ' ' || e.key === 'Enter') && e.target.closest && e.target.closest('button, a, select, [role="button"]')) return
  if (e.key === 'Escape') {
    if (state.modal) closeModal()
    else if (state.score) actions['skip-score']()
    else if (state.run) openModal('menu')
    return
  }
  if (state.score && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); actions['skip-score'](); return }
  if (state.modal || state.busy) return
  if (e.key === 'm' || e.key === 'M') { if (state.run) openModal('menu'); return }
  if (!state.run || state.run.phase !== 'playing') return
  if (e.key === ' ') { e.preventDefault(); playHandAnimated() }
  if (e.key === 'd' || e.key === 'D') actions['discard-hand']()
  if (e.key === 's' || e.key === 'S') actions['sort-hand']()
})

window.addEventListener('beforeunload', () => { if (state.run) persist() })

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
refreshSaveInfo()
render()

// Debug hook for automated checks (harmless in production).
window.__balatro = { state, G, render, actions }
