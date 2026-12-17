// Player profile, Collection discovery tracking, and profile export / import.
import {
  JOKERS, PLANETS, BOSSES,
  DECK_IDS, JOKER_IDS, TAROT_IDS, SPECTRAL_IDS, VOUCHER_IDS, TAG_IDS, STANDARD_PLANETS,
} from './data.js'
import { isLang } from './i18n.js'
import { normalizeMusicVolume } from './settings.js'

const DEFAULT_NAME = 'P1'
const PROFILE_FORMAT = 'balatro-fan-profile'
const PROFILE_VERSION = 1
const COLLECTION_KINDS = ['jokers', 'tarots', 'planets', 'spectrals', 'vouchers', 'tags', 'decks', 'bosses']

const VALID_IDS = {
  jokers: new Set(JOKER_IDS),
  tarots: new Set(TAROT_IDS),
  planets: new Set(Object.keys(PLANETS)),
  spectrals: new Set(SPECTRAL_IDS),
  vouchers: new Set(VOUCHER_IDS),
  tags: new Set(TAG_IDS),
  decks: new Set(DECK_IDS),
  bosses: new Set(BOSSES.map((b) => b.id)),
}

function whole(n) {
  const v = Number(n)
  return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0
}

export function cleanPlayerName(raw) {
  const text = String(raw ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16)
  return text || DEFAULT_NAME
}

// Starter Collection: like a fresh profile in the original, the basic cards are
// visible from the start (commons, Tarots, standard Planets and every deck).
const STARTERS = {
  jokers: JOKER_IDS.filter((id) => JOKERS[id].rarity === 'common'),
  tarots: TAROT_IDS,
  planets: STANDARD_PLANETS,
  spectrals: [],
  vouchers: [],
  tags: [],
  decks: DECK_IDS,
  bosses: [],
}

// Fill in every field a profile needs. Older saves only had runs/wins/bestAnte/bestHand.
export function normalizeMeta(raw) {
  const src = raw && typeof raw === 'object' ? raw : {}
  const oldDisc = src.discovered && typeof src.discovered === 'object' ? src.discovered : null
  const discovered = {}
  for (const kind of COLLECTION_KINDS) {
    // A key that did not exist yet gets its starter set; an existing empty list stays empty.
    const list = oldDisc && Array.isArray(oldDisc[kind]) ? oldDisc[kind] : STARTERS[kind]
    discovered[kind] = [...new Set(list.filter((id) => VALID_IDS[kind].has(id)))]
  }
  return {
    runs: whole(src.runs),
    wins: whole(src.wins),
    bestAnte: whole(src.bestAnte),
    bestHand: whole(src.bestHand),
    playerName: cleanPlayerName(src.playerName),
    discovered,
  }
}

function mark(meta, kind, id) {
  if (!VALID_IDS[kind]?.has(id)) return false
  const list = meta.discovered[kind]
  if (list.includes(id)) return false
  list.push(id)
  return true
}

// Scan the current run state (owned items, shop offers and pack offers) and add
// anything new to the Collection. Returns true when the profile changed.
export function syncDiscoveries(state) {
  const run = state?.run
  if (!run) return false
  const meta = state.meta
  if (!meta?.discovered) return false
  let changed = false
  const add = (kind, id) => { if (mark(meta, kind, id)) changed = true }
  const addConsumable = (kind, id) => {
    if (kind === 'tarot') add('tarots', id)
    else if (kind === 'planet') add('planets', id)
    else if (kind === 'spectral') add('spectrals', id)
  }

  add('decks', run.deckId)
  for (const j of run.jokers || []) add('jokers', j.id)
  for (const c of run.consumables || []) addConsumable(c.kind, c.id)
  for (const id of run.vouchers || []) add('vouchers', id)
  for (const id of run.voucherOffers || []) add('vouchers', id)
  for (const id of run.tags || []) add('tags', id)
  for (const id of Object.keys(run.usedPlanets || {})) add('planets', id)
  if (run.blind?.bossId) add('bosses', run.blind.bossId)
  for (const b of run.anteBlinds || []) if (b?.bossId) add('bosses', b.bossId)

  for (const offer of run.shop?.cards || []) {
    if (!offer) continue
    if (offer.kind === 'joker') add('jokers', offer.id)
    else if (offer.kind === 'consumable') addConsumable(offer.consumableKind, offer.id)
  }
  for (const opt of run.pack?.options || []) {
    if (!opt || opt.taken) continue
    if (opt.kind === 'joker') add('jokers', opt.id)
    else if (opt.kind === 'consumable') addConsumable(opt.consumableKind, opt.id)
  }
  return changed
}

export function seenIn(meta, kind) {
  return new Set(meta?.discovered?.[kind] || [])
}

export function collectionTotals(meta) {
  let seen = 0
  let total = 0
  const byKind = {}
  for (const kind of COLLECTION_KINDS) {
    const have = seenIn(meta, kind)
    let count = 0
    for (const id of VALID_IDS[kind]) if (have.has(id)) count += 1
    byKind[kind] = { seen: count, total: VALID_IDS[kind].size }
    seen += count
    total += VALID_IDS[kind].size
  }
  return { seen, total, byKind }
}

// The exported profile carries stats, Collection progress, name, settings and
// language. The current run is kept out so importing never overwrites a run.
export function exportProfile(state) {
  const meta = normalizeMeta(state.meta)
  const payload = {
    format: PROFILE_FORMAT,
    version: PROFILE_VERSION,
    exportedAt: new Date().toISOString(),
    name: meta.playerName,
    meta,
    settings: { sound: state.settings?.sound !== false, speed: Number(state.settings?.speed) || 1, musicVolume: normalizeMusicVolume(state.settings?.musicVolume) },
    language: isLang(state.lang) ? state.lang : 'en',
  }
  return JSON.stringify(payload, null, 2)
}

export function parseProfile(text) {
  let raw
  try {
    raw = JSON.parse(String(text ?? '').trim())
  } catch {
    return { ok: false, reason: 'invalid' }
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, reason: 'invalid' }
  if (raw.format !== PROFILE_FORMAT || Number(raw.version) !== PROFILE_VERSION) return { ok: false, reason: 'invalid' }
  if (!raw.meta || typeof raw.meta !== 'object' || Array.isArray(raw.meta)) return { ok: false, reason: 'invalid' }
  const meta = normalizeMeta({ ...raw.meta, playerName: raw.meta.playerName ?? raw.name })
  const speed = [1, 2, 4].includes(Number(raw.settings?.speed)) ? Number(raw.settings.speed) : 1
  return {
    ok: true,
    data: {
      meta,
      settings: { sound: raw.settings?.sound !== false, speed, musicVolume: normalizeMusicVolume(raw.settings?.musicVolume) },
      lang: isLang(raw.language) ? raw.language : 'en',
    },
  }
}

function profileFileBase(name) {
  const slug = cleanPlayerName(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'player'
  return `balatro-fan-profile-${slug}`
}

export function downloadProfile(json, name) {
  try {
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${profileFileBase(name)}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1500)
    return true
  } catch {
    return false
  }
}
