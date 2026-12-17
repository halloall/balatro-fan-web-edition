// Settings defaults and normalization shared by the app, audio and profiles.
export const DEFAULT_MUSIC_VOLUME = 0.4

export function normalizeMusicVolume(raw) {
  const value = Number(raw)
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : DEFAULT_MUSIC_VOLUME
}

export function normalizeSettings(raw) {
  const src = raw && typeof raw === 'object' ? raw : {}
  return {
    sound: src.sound !== false,
    speed: [1, 2, 4].includes(Number(src.speed)) ? Number(src.speed) : 1,
    musicVolume: normalizeMusicVolume(src.musicVolume),
  }
}
