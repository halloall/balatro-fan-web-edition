// Collection screen: browse every Joker, consumable, voucher, tag, deck and Boss.
// Seen items show their artwork and text; unseen items show a locked silhouette.
import {
  JOKERS, JOKER_RARITY, TAROTS, PLANETS, SPECTRALS, VOUCHERS, TAGS, DECKS, BOSSES,
  DECK_IDS, JOKER_IDS, TAROT_IDS, SPECTRAL_IDS, VOUCHER_IDS, TAG_IDS, HAND_BY_ID,
} from '../data.js'
import { ART } from '../art.js'
import { esc, fmt, money, artWrap } from './common.js'
import { t } from '../i18n.js'
import { dataName, dataDesc, dataBonus } from '../i18n-data.js'
import { collectionTotals, seenIn } from '../profile.js'

export const COLLECTION_TABS = [
  { id: 'jokers', labelKey: 'cat.jokers', icon: '🃏', artClass: 'collection-art--joker' },
  { id: 'tarots', labelKey: 'cat.tarots', icon: '🎴', artClass: 'collection-art--card' },
  { id: 'planets', labelKey: 'cat.planets', icon: '🪐', artClass: 'collection-art--card' },
  { id: 'spectrals', labelKey: 'cat.spectrals', icon: '👻', artClass: 'collection-art--card' },
  { id: 'vouchers', labelKey: 'cat.vouchers', icon: '🎟️', artClass: 'collection-art--voucher' },
  { id: 'tags', labelKey: 'cat.tags', icon: '🏷️', artClass: 'collection-art--tag' },
  { id: 'decks', labelKey: 'cat.decks', icon: '🂠', artClass: 'collection-art--deck' },
  { id: 'bosses', labelKey: 'cat.bosses', icon: '👹', artClass: 'collection-art--boss' },
]

function buildItems(tab) {
  if (tab === 'jokers') {
    return JOKER_IDS.map((id) => {
      const d = JOKERS[id]
      return {
        id, name: dataName('jokers', id, d.name), desc: dataDesc('jokers', id, d.desc), meta: t(`rarity.${d.rarity}`),
        art: ART.joker(id), fallback: d.icon || '🃏', accent: JOKER_RARITY[d.rarity]?.color || '#9fb4c4',
      }
    })
  }
  if (tab === 'tarots') {
    return TAROT_IDS.map((id) => {
      const d = TAROTS[id]
      return { id, name: dataName('tarots', id, d.name), desc: dataDesc('tarots', id, d.desc), meta: t('type.tarot'), art: ART.tarot(id), fallback: d.icon || '✦', accent: '#e8c56a' }
    })
  }
  if (tab === 'planets') {
    return Object.keys(PLANETS).map((id) => {
      const d = PLANETS[id]
      const hand = dataName('hands', d.hand, HAND_BY_ID[d.hand]?.name || '')
      return {
        id, name: dataName('planets', id, d.name), desc: t('common.planetDesc', { hand }), meta: t('type.planet'),
        art: ART.planet(id), fallback: d.icon || '🪐', accent: '#7dd3fc',
      }
    })
  }
  if (tab === 'spectrals') {
    return SPECTRAL_IDS.map((id) => {
      const d = SPECTRALS[id]
      return { id, name: dataName('spectrals', id, d.name), desc: dataDesc('spectrals', id, d.desc), meta: t('type.spectral'), art: ART.spectral(id), fallback: d.icon || '👻', accent: '#5eead4' }
    })
  }
  if (tab === 'vouchers') {
    return VOUCHER_IDS.map((id) => {
      const d = VOUCHERS[id]
      return {
        id, name: dataName('vouchers', id, d.name), desc: dataDesc('vouchers', id, d.desc), meta: `${t('type.voucher')} · ${money(d.cost)}`,
        art: ART.voucher(id), fallback: d.icon || '🎟️', accent: '#f6c453',
      }
    })
  }
  if (tab === 'tags') {
    return TAG_IDS.map((id) => {
      const d = TAGS[id]
      return { id, name: dataName('tags', id, d.name), desc: dataDesc('tags', id, d.desc), meta: t('type.tag'), art: ART.tag(id), fallback: d.icon || '🏷️', accent: '#f6c453' }
    })
  }
  if (tab === 'decks') {
    return DECK_IDS.map((id) => {
      const d = DECKS[id]
      const desc = `${dataDesc('decks', id, d.desc)}${d.bonus ? ' ' + dataBonus('decks', id, d.bonus) : ''}`
      return {
        id, name: dataName('decks', id, d.name), desc, meta: t('type.deck'),
        art: ART.deck(id), fallback: d.icon || '🂠', accent: '#93c5fd',
      }
    })
  }
  return BOSSES.map((d) => ({
    id: d.id,
    name: dataName('bosses', d.id, d.name),
    desc: dataDesc('bosses', d.id, d.desc),
    meta: d.showdown ? t('type.showdown') : t('type.boss'),
    art: ART.boss(d.id),
    fallback: d.icon || '👹',
    accent: d.showdown ? '#fb7185' : '#c4b5fd',
  }))
}

export function renderCollection(state) {
  const validTab = COLLECTION_TABS.some((x) => x.id === state.collectionTab)
  const tab = validTab ? state.collectionTab : 'jokers'
  const tabInfo = COLLECTION_TABS.find((x) => x.id === tab)
  const totals = collectionTotals(state.meta)
  const seen = seenIn(state.meta, tab)
  const items = buildItems(tab)
  return `<main class="collection-screen">
    <div class="collection-inner">
      <header class="collection-head">
        <button type="button" class="btn btn--ghost btn--small back-btn" data-action="back-to-title">${esc(t('back'))}</button>
        <div class="collection-title-block">
          <div class="title-kicker">${esc(t('collection.kicker'))}</div>
          <h1 class="collection-title">${esc(t('collection.title'))}</h1>
        </div>
        <div class="collection-total" title="${esc(t('collection.discovered'))}">
          <b>${fmt(totals.seen)}</b><span>/ ${fmt(totals.total)}</span>
          <small>${esc(t('collection.discovered'))}</small>
        </div>
      </header>
      <nav class="collection-tabs" role="tablist" aria-label="${esc(t('collection.title'))}">
        ${COLLECTION_TABS.map((tb) => {
          const c = totals.byKind[tb.id]
          return `<button type="button" role="tab" id="collection-tab-${tb.id}" aria-controls="collection-panel" aria-selected="${tb.id === tab}" class="collection-tab ${tb.id === tab ? 'is-active' : ''}" data-action="set-collection-tab" data-tab="${tb.id}">
            <span class="collection-tab-icon" aria-hidden="true">${tb.icon}</span>
            <span class="collection-tab-name">${esc(t(tb.labelKey))}</span>
            <small>${c.seen}/${c.total}</small>
          </button>`
        }).join('')}
      </nav>
      <p class="collection-hint">${esc(t('collection.hint'))}</p>
      <section class="collection-grid" id="collection-panel" role="tabpanel" aria-labelledby="collection-tab-${tab}" aria-label="${esc(t(tabInfo.labelKey))}">
        ${items.map((it) => {
          const have = seen.has(it.id)
          return `<article class="collection-tile ${have ? 'is-seen' : 'is-locked'}">
            <div class="collection-art ${tabInfo.artClass}">
              ${have
    ? artWrap(it.art, it.name, it.fallback, 'collection-img')
    : '<div class="collection-silhouette" aria-hidden="true"><span>?</span></div>'}
            </div>
            <div class="collection-info">
              <h3>${have ? esc(it.name) : '???'}</h3>
              <small class="collection-meta" style="--c:${it.accent}">${esc(it.meta)}</small>
              <p>${esc(have ? it.desc : t('collection.locked'))}</p>
            </div>
          </article>`
        }).join('')}
      </section>
    </div>
  </main>`
}
