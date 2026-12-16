// Downloads fan-reference artwork from balatrowiki.org into public/art.
// Run with: bun scripts/fetch-art.mjs
import { mkdir, writeFile, stat } from 'node:fs/promises'
import path from 'node:path'
import * as D from '../src/data.js'

const ROOT = path.resolve(import.meta.dir, '..')
const OUT = path.join(ROOT, 'public', 'art')
const API = 'https://balatrowiki.org/api.php'
const BASE = 'https://balatrowiki.org/images/'
const UA = 'BalatroFanWeb/1.0 (non-commercial fan project; art credit: LocalThunk / Playstack / balatrowiki.org)'

const report = { ok: [], missing: [], failed: [] }

async function ensureDir(file) {
  await mkdir(path.dirname(file), { recursive: true })
}

async function download(url, out) {
  const file = path.join(OUT, out)
  try {
    await stat(file)
    report.ok.push(out)
    return true
  } catch {}
  await ensureDir(file)
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA } })
      if (!res.ok) continue
      const ct = res.headers.get('content-type') || ''
      if (!ct.startsWith('image/')) continue
      const buf = Buffer.from(await res.arrayBuffer())
      if (buf.length < 300) continue
      await writeFile(file, buf)
      report.ok.push(out)
      return true
    } catch {}
  }
  report.failed.push(out)
  return false
}

async function resolvePages(titles) {
  const map = new Map()
  for (let i = 0; i < titles.length; i += 40) {
    const batch = titles.slice(i, i + 40)
    const url = `${API}?action=query&titles=${encodeURIComponent(batch.join('|'))}&prop=pageimages&piprop=original&format=json&redirects=1`
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (!res.ok) continue
    const data = await res.json()
    const q = data.query || {}
    for (const n of q.normalized || []) if (!map.has(n.from)) map.set(n.from, n.to)
    for (const r of q.redirects || []) if (!map.has(r.from)) map.set(r.from, r.to)
    const pages = new Map()
    for (const p of Object.values(q.pages || {})) pages.set(p.title, p)
    for (const t of batch) {
      let key = t
      for (let hop = 0; hop < 3; hop++) {
        const nxt = map.get(key)
        if (!nxt || nxt === key) break
        key = nxt
      }
      const p = pages.get(key) || pages.get(t)
      const src = p?.original?.source
      if (src) map.set('SRC:' + t, src)
    }
  }
  return map
}

function cleanUrl(u) {
  return u.replace(/\?[a-z0-9]+$/i, '')
}

async function main() {
  console.log('Resolving wiki page images...')
  const jokerTitles = D.JOKER_IDS.map((id) => D.JOKERS[id].name)
  const tarotTitles = D.TAROT_IDS.map((id) => D.TAROTS[id].name)
  const spectralTitles = D.SPECTRAL_IDS.map((id) => D.SPECTRALS[id].name)
  const planetTitles = Object.values(D.PLANETS).map((p) => p.name)
  const voucherTitles = Object.values(D.VOUCHERS).map((v) => v.name)
  const bossTitles = D.BOSSES.map((b) => b.name)
  const deckTitles = Object.values(D.DECKS).map((d) => d.name)
  const allTitles = [...jokerTitles, ...tarotTitles, ...spectralTitles, ...planetTitles, ...voucherTitles, ...bossTitles, ...deckTitles]
  const src = await resolvePages(allTitles)

  const jobs = []
  const add = (out, url) => jobs.push({ out, url })

  function viaPage(out, title) {
    const s = src.get('SRC:' + title)
    if (s) add(out, cleanUrl(s))
    else report.missing.push(`${out} (page image: ${title})`)
  }

  for (const id of D.JOKER_IDS) {
    const name = D.JOKERS[id].name
    const s = src.get('SRC:' + name)
    if (s) add(`jokers/${id}.png`, cleanUrl(s))
    else {
      const direct = `${BASE}${encodeURIComponent(name.replace(/ /g, '_'))}.png`
      add(`jokers/${id}.png`, direct)
    }
  }
  for (const id of D.TAROT_IDS) viaPage(`tarots/${id}.png`, D.TAROTS[id].name)
  for (const id of D.SPECTRAL_IDS) viaPage(`spectrals/${id}.png`, D.SPECTRALS[id].name)
  for (const [id, p] of Object.entries(D.PLANETS)) viaPage(`planets/${id}.png`, p.name)
  for (const [id, v] of Object.entries(D.VOUCHERS)) viaPage(`vouchers/${id}.png`, v.name)
  for (const b of D.BOSSES) viaPage(`bosses/${b.id}.webp`, b.name)
  for (const [id, d] of Object.entries(D.DECKS)) viaPage(`decks/${id}.png`, d.name)

  // Booster pack art (Normal/Jumbo/Mega, first variant of each).
  const packPrefix = { arcana: 'Arcana', celestial: 'Celestial', standard: 'Standard', buffoon: 'Buffoon', spectral: 'Spectral' }
  for (const [id, prefix] of Object.entries(packPrefix)) {
    for (const [size, cap] of [['normal', 'Normal'], ['jumbo', 'Jumbo'], ['mega', 'Mega']]) {
      add(`packs/${id}_${size}.png`, `${BASE}${prefix}_${cap}_1.png`)
    }
  }
  // Blind badges and hero image.
  add('ui/small_blind.webp', `${BASE}Small_Blind.webp`)
  add('ui/big_blind.webp', `${BASE}Big_Blind.webp`)
  add('ui/hero.jpg', `${BASE}Balatro.jpg`)

  // 52 standard playing cards.
  const rankName = { 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10', 11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace' }
  const suitName = { spades: 'Spades', hearts: 'Hearts', clubs: 'Clubs', diamonds: 'Diamonds' }
  for (let rank = 2; rank <= 14; rank++) {
    for (const suit of D.SUIT_IDS) {
      add(`cards/${rank}_${suit}.png`, `${BASE}${rankName[rank]}_of_${suitName[suit]}.png`)
    }
  }

  console.log(`Downloading ${jobs.length} images...`)
  let idx = 0
  const worker = async () => {
    while (idx < jobs.length) {
      const job = jobs[idx++]
      await download(job.url, job.out)
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
  console.log(`Done. ok=${report.ok.length} failed=${report.failed.length} missing-page=${report.missing.length}`)
  if (report.failed.length) console.log('FAILED:\n' + report.failed.join('\n'))
  if (report.missing.length) console.log('MISSING PAGE IMAGE:\n' + report.missing.join('\n'))
  await writeFile(path.join(OUT, 'credits.txt'), [
    'Artwork downloaded from https://balatrowiki.org/ for this non-commercial fan project.',
    'Balatro was created by LocalThunk and is published by Playstack. All game art belongs to its rightful owners.',
    'Wiki text and files are under CC BY-NC-SA 3.0 unless noted otherwise.',
    '',
  ].join('\n'))
}

main().catch((e) => { console.error(e); process.exit(1) })
