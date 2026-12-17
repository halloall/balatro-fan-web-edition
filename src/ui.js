import { renderTitle, renderDeckSelect, renderGame, renderScoreOverlay, renderPlaying } from './ui/screens.js'
import { renderModal } from './ui/modals.js'
import { renderCollection } from './ui/collection.js'
import { esc } from './ui/common.js'
import { t } from './i18n.js'

function renderToast(toast) {
  if (!toast) return ''
  return `<div class="toast toast--${esc(toast.type || 'info')}" role="status" aria-live="polite">
    <span class="toast-icon">${toast.type === 'error' ? '!' : toast.type === 'success' ? '✓' : 'i'}</span>
    <span>${esc(toast.message)}</span>
  </div>`
}

function tableMode(run) {
  if (!run) return ''
  if (run.phase === 'playing') return 'playing'
  if (run.phase === 'shop') return 'shop'
  if (run.phase === 'pack') return 'pack'
  if (run.phase === 'cashout') return 'cashout'
  return 'blind'
}

export function renderApp(state) {
  const isGame = state.screen === 'game' && !!state.run
  let stage = ''
  if (state.screen === 'title') stage = renderTitle(state)
  else if (state.screen === 'deck-select') stage = renderDeckSelect(state)
  else if (state.screen === 'collection') stage = renderCollection(state)
  else if (state.score?.before) {
    // Keep the round table under the scoring view: remove the played cards from
    // the hand and leave the Jokers and the rest of the hand in place. Pass the
    // live scoring values so any re-render keeps the HUD counters in sync.
    const score = state.score
    const before = score.before
    const played = new Set(score.result?.playedIds || [])
    const tableRun = { ...before, hand: (before.hand || []).filter((id) => !played.has(id)), selected: [] }
    const liveHud = {
      name: score.result?.displayName || t('hud.handFallback'),
      level: score.result?.level || 0,
      chips: Math.round(score.chips || 0),
      mult: Math.round((score.mult || 0) * 100) / 100,
      roundScore: Math.max(0, Math.round((before.roundScore || 0) + (score.total || 0))),
    }
    stage = renderPlaying(tableRun, { ...state, run: tableRun }, liveHud)
  } else stage = renderGame(state)

  let overlays = ''
  if (state.bossIntro) overlays += `<div class="boss-intro" role="status" aria-live="polite"><p>${esc(state.bossIntro)}</p></div>`
  if (state.score) overlays += renderScoreOverlay(state)
  if (state.modal) overlays += renderModal(state)
  overlays += renderToast(state.toast)

  const frameClass = isGame ? 'zoom-frame zoom-frame--game' : 'zoom-frame zoom-frame--screen'
  const stageClass = isGame ? 'table-stage table-stage--game' : 'table-stage table-stage--screen'
  const modeAttr = isGame ? ` data-mode="${tableMode(state.run)}"` : ''
  // While scoring or a modal is open the table behind it must not take pointer
  // or keyboard input. `inert` removes it from focus order and clicks. Packs now
  // sit inside the table so the sidebar, trays and deck pile stay visible.
  const tableInert = state.score || state.modal ? ' inert aria-hidden="true"' : ''
  return `<div class="${frameClass}">
    <div class="${stageClass}"${tableInert}>${stage}</div>
    ${overlays ? `<div class="overlay-stage"${modeAttr}>${overlays}</div>` : ''}
  </div>`
}
