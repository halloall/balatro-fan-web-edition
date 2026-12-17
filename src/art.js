// Local artwork paths. Files are downloaded from balatrowiki.org by scripts/fetch-art.mjs.
// Vite sets BASE_URL to the deploy base, so GitHub Pages sub-paths work too.
const BASE = import.meta.env.BASE_URL

export const ART = {
  hero: `${BASE}art/ui/hero.jpg`,
  tag: (id) => `${BASE}art/tags/${id}.png`,
  card: (rank, suit) => `${BASE}art/cards/${rank}_${suit}.png`,
  joker: (id) => `${BASE}art/jokers/${id}.png`,
  boss: (id) => `${BASE}art/bosses/${id}.webp`,
  tarot: (id) => `${BASE}art/tarots/${id}.png`,
  planet: (id) => `${BASE}art/planets/${id}.png`,
  spectral: (id) => `${BASE}art/spectrals/${id}.png`,
  voucher: (id) => `${BASE}art/vouchers/${id}.png`,
  pack: (type, size) => `${BASE}art/packs/${type}_${size}.png`,
  deck: (id) => `${BASE}art/decks/${id}.png`,
  smallBlind: `${BASE}art/ui/small_blind.webp`,
  bigBlind: `${BASE}art/ui/big_blind.webp`,
}

export function consumableArt(kind, id) {
  if (kind === 'tarot') return ART.tarot(id)
  if (kind === 'planet') return ART.planet(id)
  if (kind === 'spectral') return ART.spectral(id)
  return ''
}
