// Small procedural sound engine. No audio files, no network.
class SoundEngine {
  constructor() {
    this.ctx = null
    this.enabled = true
    this.master = null
    this.lastTick = 0
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
      return
    }
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    this.ctx = new Ctx()
    this.master = this.ctx.createGain()
    this.master.gain.value = 0.18
    this.master.connect(this.ctx.destination)
  }

  setEnabled(on) {
    this.enabled = !!on
    if (this.master) this.master.gain.value = this.enabled ? 0.18 : 0
  }

  tone(freq, dur = 0.08, type = 'square', vol = 0.5, slide = 0) {
    if (!this.enabled) return
    this.init()
    if (!this.ctx) return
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
    if (!this.ctx) return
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
