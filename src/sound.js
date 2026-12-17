// Sound engine: procedural Web Audio sound effects plus looping game music.
import { DEFAULT_MUSIC_VOLUME, normalizeMusicVolume } from './settings.js'
export { DEFAULT_MUSIC_VOLUME }

const BASE = import.meta.env.BASE_URL

const MUSIC_TRACKS = {
  main: { src: `${BASE}audio/main-theme.mp3` },
  shop: { src: `${BASE}audio/shop-theme.mp3` },
  arcana: { src: `${BASE}audio/arcana-theme.mp3` },
  celestial: { src: `${BASE}audio/celestial-theme.mp3` },
  boss: { src: `${BASE}audio/boss-theme.mp3` },
}

const SFX_LEVEL = 0.18
const MUSIC_FADE_MS = 420
const MUSIC_START_MS = 650
const TICK_MS = 30
const clamp01 = (n) => Math.max(0, Math.min(1, n))

class SoundEngine {
  constructor() {
    this.ctx = null
    this.enabled = true
    this.master = null
    this.lastTick = 0
    this.musicVolume = DEFAULT_MUSIC_VOLUME
    this.scene = 'main'
    this.requested = 'main'
    this.unlocked = false
    this.current = null
    this.pending = null
    this.decks = new Set()
    this.token = 0
    this.ticker = 0
    this.hidden = typeof document !== 'undefined' && !!document.hidden
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        this.hidden = !!document.hidden
        if (this.hidden) this.pauseForHidden()
        else this.syncMusic()
      })
    }
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
      if (this.unlocked) {
        if (!this.current && !this.pending) this.syncMusic()
        return
      }
    } else {
      const Ctx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
      if (Ctx) {
        try {
          this.ctx = new Ctx()
          this.master = this.ctx.createGain()
          this.master.gain.value = this.enabled ? SFX_LEVEL : 0
          this.master.connect(this.ctx.destination)
        } catch {
          this.ctx = null
          this.master = null
        }
      }
    }
    this.unlocked = true
    this.syncMusic()
  }

  setEnabled(on) {
    this.enabled = !!on
    if (this.master) this.master.gain.value = this.enabled ? SFX_LEVEL : 0
    this.syncMusic()
  }

  setMusicVolume(value) {
    this.musicVolume = normalizeMusicVolume(value)
    this.syncMusic()
  }

  setMusic(scene) {
    const next = MUSIC_TRACKS[scene] ? scene : 'main'
    if (this.requested === next) return
    this.requested = next
    this.scene = next
    this.syncMusic()
  }

  syncMusic() {
    const playable = this.enabled && this.unlocked && !this.hidden && this.musicVolume > 0
    if (!playable) {
      this.fadeOutMusic(180)
      return
    }
    const scene = this.scene
    if (!MUSIC_TRACKS[scene]) return
    if (this.pending) {
      if (this.pending.scene === scene) return
      this.token += 1
      this.disposeDeck(this.pending)
      this.pending = null
    }
    const target = this.musicVolume
    if (this.current && this.current.scene === scene) {
      if (this.current.audio.paused) this.startPlayback(this.current, false)
      else if (this.current.target !== target) this.rampDeck(this.current, target, 160)
      return
    }
    this.startScene(scene)
  }

  startScene(scene) {
    if (typeof Audio === 'undefined') return
    const info = MUSIC_TRACKS[scene]
    if (!info) return
    const audio = new Audio(info.src)
    audio.loop = true
    audio.preload = 'auto'
    const deck = { scene, audio, source: null, gain: null, volume: 0, target: 0, step: 0, disposed: false }
    this.attachDeckAudio(deck)
    this.setDeckOutput(deck)
    audio.addEventListener('error', () => {
      if (deck.disposed) return
      if (this.pending === deck) {
        this.pending = null
        this.disposeDeck(deck)
        this.fallbackFrom(scene)
      } else if (this.current === deck) {
        this.current = null
        this.disposeDeck(deck)
        this.fallbackFrom(scene)
      } else {
        this.disposeDeck(deck)
      }
    })
    this.pending = deck
    this.startPlayback(deck, true)
  }

  // Stream the audio element through a gain node when Web Audio exists. This
  // keeps memory low and makes fades and the volume slider work on iOS Safari,
  // where HTMLAudioElement.volume is read-only.
  attachDeckAudio(deck) {
    if (!this.ctx) return
    let source = null
    let gain = null
    try {
      gain = this.ctx.createGain()
      gain.gain.value = 0
      source = this.ctx.createMediaElementSource(deck.audio)
      source.connect(gain)
      gain.connect(this.ctx.destination)
      deck.source = source
      deck.gain = gain
      try { deck.audio.volume = 1 } catch { /* ignore */ }
    } catch {
      try { source?.disconnect() } catch { /* ignore */ }
      try { gain?.disconnect() } catch { /* ignore */ }
      deck.source = null
      deck.gain = null
    }
  }

  setDeckOutput(deck) {
    const volume = clamp01(deck.volume)
    if (deck.gain) {
      try { deck.gain.gain.value = volume } catch { /* ignore */ }
    } else {
      try { deck.audio.volume = volume } catch { /* ignore */ }
    }
  }

  startPlayback(deck, isNew) {
    const token = this.token
    let p = null
    try { p = deck.audio.play() } catch { p = null }
    if (p && typeof p.then === 'function') {
      p.then(() => {
        if (token !== this.token) {
          if (isNew) this.disposeDeck(deck)
          else {
            try { deck.audio.pause() } catch { /* ignore */ }
          }
          return
        }
        this.handlePlaying(deck, isNew)
      }).catch(() => {
        if (deck.disposed) return
        if (this.pending === deck) {
          this.pending = null
          this.disposeDeck(deck)
          this.fallbackFrom(deck.scene)
        } else if (this.current === deck) {
          this.current = null
          this.disposeDeck(deck)
          this.fallbackFrom(deck.scene)
        } else if (isNew) {
          this.disposeDeck(deck)
        }
      })
    } else {
      this.handlePlaying(deck, isNew)
    }
  }

  handlePlaying(deck, isNew) {
    if (deck.disposed) return
    if (isNew) {
      if (this.pending !== deck) { this.disposeDeck(deck); return }
      this.pending = null
      if (!this.enabled || this.hidden || this.musicVolume <= 0) { this.disposeDeck(deck); return }
      const old = this.current
      this.current = deck
      deck.volume = 0
      deck.target = 0
      this.setDeckOutput(deck)
      this.rampDeck(deck, this.musicVolume, MUSIC_START_MS)
      if (old && old !== deck) this.rampDeck(old, 0, MUSIC_FADE_MS)
    } else {
      if (this.current !== deck) return
      if (!this.enabled || this.hidden || this.musicVolume <= 0) {
        try { deck.audio.pause() } catch { /* ignore */ }
        return
      }
      this.rampDeck(deck, this.musicVolume, 280)
    }
  }

  fallbackFrom(failedScene) {
    if (failedScene !== 'main') {
      if (this.scene === failedScene) {
        this.scene = 'main'
        this.syncMusic()
      }
      return
    }
    // If the Main Theme fails, keep the previous track and make scene match it
    // (or stay silent) so later setMusic('main') calls do not diverge or retry.
    if (this.scene !== 'main') return
    const active = this.current
    this.scene = active && !active.disposed && active.scene !== 'main' ? active.scene : 'main'
  }

  fadeOutMusic(ms) {
    if (!this.pending && !this.decks.size && (!this.current || (this.current.target === 0 && this.current.volume === 0))) return
    this.token += 1
    if (this.pending) {
      const pending = this.pending
      this.pending = null
      this.disposeDeck(pending)
    }
    for (const deck of [...this.decks]) {
      if (deck === this.current) this.rampDeck(deck, 0, ms)
      else this.disposeDeck(deck)
    }
    if (this.current && !this.decks.has(this.current)) this.rampDeck(this.current, 0, ms)
  }

  pauseDeck(deck) {
    try { deck.audio.pause() } catch { /* ignore */ }
    deck.volume = 0
    deck.target = 0
    this.setDeckOutput(deck)
    this.decks.delete(deck)
  }

  pauseForHidden() {
    this.token += 1
    if (this.pending) {
      const pending = this.pending
      this.pending = null
      this.disposeDeck(pending)
    }
    for (const deck of [...this.decks]) {
      if (deck !== this.current) this.disposeDeck(deck)
    }
    if (this.current) this.pauseDeck(this.current)
  }

  rampDeck(deck, target, ms) {
    if (!deck || deck.disposed) return
    target = clamp01(target)
    deck.target = target
    const steps = Math.max(1, Math.round(ms / TICK_MS))
    deck.step = Math.max(0.004, Math.abs(target - deck.volume) / steps)
    this.decks.add(deck)
    if (!this.ticker) this.ticker = setInterval(() => this.tickMusic(), TICK_MS)
  }

  tickMusic() {
    let busy = false
    for (const deck of [...this.decks]) {
      if (deck.volume !== deck.target) {
        if (deck.volume < deck.target) deck.volume = Math.min(deck.target, deck.volume + deck.step)
        else deck.volume = Math.max(deck.target, deck.volume - deck.step)
      }
      this.setDeckOutput(deck)
      if (deck.volume === deck.target) {
        if (deck.target === 0) {
          if (deck === this.current) this.pauseDeck(deck)
          else this.disposeDeck(deck)
        }
      } else {
        busy = true
      }
    }
    if (!busy) {
      clearInterval(this.ticker)
      this.ticker = 0
    }
  }

  disposeDeck(deck) {
    if (!deck) return
    deck.disposed = true
    this.decks.delete(deck)
    if (this.pending === deck) this.pending = null
    if (this.current === deck) this.current = null
    try { deck.audio.pause() } catch { /* ignore */ }
    try { deck.source?.disconnect() } catch { /* ignore */ }
    try { deck.gain?.disconnect() } catch { /* ignore */ }
    deck.source = null
    deck.gain = null
    try {
      deck.audio.removeAttribute('src')
      deck.audio.load()
    } catch { /* ignore */ }
  }

  tone(freq, dur = 0.08, type = 'square', vol = 0.5, slide = 0) {
    if (!this.enabled) return
    this.init()
    if (!this.ctx || !this.master) return
    const t = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t)
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    osc.connect(gain)
    gain.connect(this.master)
    osc.start(t)
    osc.stop(t + dur + 0.02)
  }

  noise(dur = 0.08, vol = 0.25, filterFreq = 1200) {
    if (!this.enabled) return
    this.init()
    if (!this.ctx || !this.master) return
    const t = this.ctx.currentTime
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur))
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len)
    const src = this.ctx.createBufferSource()
    src.buffer = buf
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = filterFreq
    const gain = this.ctx.createGain()
    gain.gain.value = vol
    src.connect(filter)
    filter.connect(gain)
    gain.connect(this.master)
    src.start(t)
  }

  play(name) {
    if (!this.enabled) return
    switch (name) {
      case 'click': this.tone(420, 0.045, 'square', 0.25, -80); break
      case 'select': this.tone(620, 0.055, 'triangle', 0.35, 120); break
      case 'deselect': this.tone(380, 0.05, 'triangle', 0.25, -80); break
      case 'play': this.tone(240, 0.12, 'sawtooth', 0.35, 180); break
      case 'chip': {
        const now = performance.now()
        if (now - this.lastTick < 35) return
        this.lastTick = now
        this.tone(700 + Math.random() * 180, 0.035, 'square', 0.18, 90)
        break
      }
      case 'mult': this.tone(300 + Math.random() * 60, 0.05, 'triangle', 0.28, 80); break
      case 'xmult': this.tone(180, 0.16, 'sawtooth', 0.32, 420); break
      case 'money': this.tone(880, 0.06, 'square', 0.3, 220); setTimeout(() => this.tone(1180, 0.08, 'square', 0.25), 55); break
      case 'buy': this.tone(520, 0.07, 'triangle', 0.35, 160); setTimeout(() => this.tone(780, 0.09, 'triangle', 0.3), 70); break
      case 'pack': this.noise(0.18, 0.3, 1800); this.tone(330, 0.12, 'sawtooth', 0.2, 260); break
      case 'shuffle': this.noise(0.12, 0.22, 900); break
      case 'win': [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.18, 'triangle', 0.35), i * 90)); break
      case 'lose': [330, 262, 196, 147].forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'sawtooth', 0.3), i * 110)); break
      case 'error': this.tone(160, 0.12, 'square', 0.3, -50); break
      case 'cashout': [660, 880, 1100].forEach((f, i) => setTimeout(() => this.tone(f, 0.12, 'square', 0.25), i * 70)); break
      default: break
    }
  }
}

export const sound = new SoundEngine()
