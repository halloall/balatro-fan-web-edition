// Local artwork paths. Files are downloaded from balatrowiki.org by scripts/fetch-art.mjs.
export const ART = {
  hero: '/art/ui/hero.jpg',
  tag: (id) => `/art/tags/${id}.png`,
  card: (rank, suit) => `/art/cards/${rank}_${suit}.png`,
  joker: (id) => `/art/jokers/${id}.png`,
  boss: (id) => `/art/bosses/${id}.webp`,
  tarot: (id) => `/art/tarots/${id}.png`,
  planet: (id) => `/art/planets/${id}.png`,
  spectral: (id) => `/art/spectrals/${id}.png`,
  voucher: (id) => `/art/vouchers/${id}.png`,
  pack: (type, size) => `/art/packs/${type}_${size}.png`,
  deck: (id) => `/art/decks/${id}.png`,
  smallBlind: '/art/ui/small_blind.webp',
  bigBlind: '/art/ui/big_blind.webp',
}

export function consumableArt(kind, id) {
  if (kind === 'tarot') return ART.tarot(id)
  if (kind === 'planet') return ART.planet(id)
  if (kind === 'spectral') return ART.spectral(id)
  return ''
}
