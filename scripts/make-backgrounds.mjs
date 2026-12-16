// Generates the paint-swirl table backgrounds in the spirit of Balatro's
// animated shader. Run with: bun scripts/make-backgrounds.mjs
// Output: public/art/ui/bg-1.png ... bg-8.png (original artwork for this fan project).
import { deflateSync } from 'node:zlib'
import { writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dir, '..')
const OUT = path.join(ROOT, 'public', 'art', 'ui')
const W = 640
const H = 360

// Eight palettes that follow the original game's shifting Ante colours:
// deep shadow, two mids, two lights, and a bright highlight.
const PALETTES = [
  { name: 'teal',   stops: [[5, 28, 32], [10, 62, 70], [18, 108, 106], [38, 158, 142], [98, 204, 172], [200, 244, 220]] },
  { name: 'green',  stops: [[9, 32, 22], [18, 76, 42], [38, 120, 58], [78, 168, 78], [142, 212, 118], [224, 248, 196]] },
  { name: 'orange', stops: [[42, 16, 7], [102, 38, 8], [172, 68, 9], [232, 118, 16], [252, 172, 42], [255, 224, 128]] },
  { name: 'blue',   stops: [[8, 16, 54], [20, 38, 108], [34, 68, 164], [62, 108, 212], [108, 160, 244], [190, 228, 255]] },
  { name: 'gold',   stops: [[32, 28, 9], [74, 58, 13], [128, 100, 22], [184, 152, 38], [232, 202, 82], [252, 242, 168]] },
  { name: 'crimson',stops: [[38, 8, 16], [92, 16, 28], [150, 30, 42], [210, 58, 56], [246, 112, 92], [255, 198, 170]] },
  { name: 'violet', stops: [[24, 10, 44], [52, 22, 86], [90, 38, 132], [134, 66, 178], [184, 112, 220], [236, 200, 252]] },
  { name: 'indigo', stops: [[26, 10, 48], [62, 18, 94], [108, 30, 134], [162, 50, 158], [214, 86, 178], [255, 198, 226]] },
]

function hash(ix, iy, seed) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 144665)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

function smooth(t) { return t * t * t * (t * (t * 6 - 15) + 10) }

function noise(x, y, seed) {
  const x0 = Math.floor(x), y0 = Math.floor(y)
  const fx = smooth(x - x0), fy = smooth(y - y0)
  const a = hash(x0, y0, seed), b = hash(x0 + 1, y0, seed)
  const c = hash(x0, y0 + 1, seed), d = hash(x0 + 1, y0 + 1, seed)
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy
}

function fbm(x, y, seed, octaves) {
  let sum = 0, amp = 0.5, norm = 0, fx = x, fy = y
  for (let i = 0; i < octaves; i++) {
    sum += noise(fx, fy, seed + i * 13) * amp
    norm += amp
    amp *= 0.5
    const nx = fx * 1.6 - fy * 1.2 + 3.7
    const ny = fx * 1.2 + fy * 1.6 + 1.9
    fx = nx; fy = ny
  }
  return sum / norm
}

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }

function sampleGradient(stops, t) {
  const n = stops.length - 1
  const p = clamp(t) * n
  const i = Math.min(n - 1, Math.floor(p))
  const f = p - i
  const a = stops[i], b = stops[i + 1]
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]
}

function swirlField(px, py, seed) {
  // Rotate space around an off-centre vortex so bands curl like pouring paint.
  const cx = 0.16, cy = -0.04
  let dx = px - cx, dy = py - cy
  const r = Math.hypot(dx, dy)
  const ang = Math.atan2(dy, dx)
  const bend = fbm(px * 1.2 + 2.1, py * 1.2 + 5.3, seed + 3, 3) - 0.5
  const twist = 2.1 * Math.exp(-r * 1.35) + 0.55 + bend * 1.7
  const aa = ang + twist
  // Integer angular multiples keep the vortex seamless across the atan2 branch cut.
  // A small core radius softens the pinch at the exact centre.
  const core = Math.sqrt(r * r + 0.08)
  const rr = core * (1 + 0.1 * Math.sin(aa * 2 + bend * 3))
  const sx = Math.cos(aa) * rr
  const sy = Math.sin(aa) * rr

  // Two passes of domain warping fold the bands into marbled ribbons.
  const w1x = fbm(sx * 1.55 + 1.3, sy * 1.55 + 7.7, seed + 11, 4) - 0.5
  const w1y = fbm(sx * 1.55 + 8.1, sy * 1.55 + 2.6, seed + 23, 4) - 0.5
  const wx = sx + 1.25 * w1x
  const wy = sy + 1.25 * w1y
  const w2x = fbm(wx * 2.6 + 3.2, wy * 2.6 + 1.4, seed + 31, 3) - 0.5
  const w2y = fbm(wx * 2.6 + 6.9, wy * 2.6 + 8.3, seed + 41, 3) - 0.5
  const vx = wx + 0.62 * w2x
  const vy = wy + 0.62 * w2y

  const body = fbm(vx * 2.25 + 5.7, vy * 2.25 + 2.3, seed + 51, 5)
  const band = 0.5 + 0.5 * Math.sin(aa * 2 + core * 4.5 + w1x * 5.2 + w1y * 3.4)
  const fine = fbm(vx * 5.4 + 1.1, vy * 5.4 + 4.4, seed + 67, 3)
  return { r, value: body * 0.62 + band * 0.31 + fine * 0.16 }
}

function generate(palette, seed) {
  const stops = palette.stops
  const coreStops = palette.coreStops || null
  const raw = Buffer.alloc((W * 3 + 1) * H)
  for (let y = 0; y < H; y++) {
    const row = y * (W * 3 + 1)
    raw[row] = 0
    const py = ((y + 0.5) / H * 2 - 1) * (H / W) * 1.35
    for (let x = 0; x < W; x++) {
      const px = ((x + 0.5) / W * 2 - 1) * 1.35
      const { r, value } = swirlField(px, py, seed)
      // Centre the palette around the middle and stretch the lights so thin
      // cream-coloured ribbons appear, as in the original shader.
      let t = clamp((value - 0.27) * 1.55)
      t = smoothstep(0, 1, t)
      t = clamp(Math.pow(t, 0.92) + 0.06 * Math.sin(t * 18 + value * 9))
      let c = sampleGradient(stops, t)
      // Optional second palette pooled around the vortex (used by the title
      // screen: red paint outside, a deep blue pool in the middle).
      const coreW = coreStops ? smoothstep(0.62, 0.2, r) * 0.9 : 0
      if (coreW > 0) {
        const cc = sampleGradient(coreStops, t)
        c = [c[0] + (cc[0] - c[0]) * coreW, c[1] + (cc[1] - c[1]) * coreW, c[2] + (cc[2] - c[2]) * coreW]
      }
      // Specular streaks where the paint folds over itself.
      const ribbon = smoothstep(0.58, 0.9, t) * (0.35 + 0.4 * noise(px * 6 + 3, py * 6 + 1, seed + 91))
      const spec = coreStops && coreW > 0.5 ? coreStops[coreStops.length - 1] : stops[stops.length - 1]
      // Subtle darkening toward the corners keeps cards and text readable.
      const vig = clamp(1.06 - 0.26 * Math.hypot(px * 0.92, py * 0.94), 0.68, 1.03)
      const idx = row + 1 + x * 3
      raw[idx] = clamp(Math.round((c[0] + (spec[0] - c[0]) * ribbon * 0.45) * vig), 0, 255)
      raw[idx + 1] = clamp(Math.round((c[1] + (spec[1] - c[1]) * ribbon * 0.45) * vig), 0, 255)
      raw[idx + 2] = clamp(Math.round((c[2] + (spec[2] - c[2]) * ribbon * 0.45) * vig), 0, 255)
    }
  }
  return raw
}

// Minimal PNG encoder (RGB, 8-bit).
const CRC_TABLE = (() => {
  const table = new Int32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c
  }
  return table
})()
function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}
function encodePng(raw) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4)
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

await mkdir(OUT, { recursive: true })
for (let i = 0; i < PALETTES.length; i++) {
  const raw = generate(PALETTES[i], 101 + i * 37)
  const png = encodePng(raw)
  const file = path.join(OUT, `bg-${i + 1}.png`)
  await writeFile(file, png)
  console.log(`bg-${i + 1}.png (${PALETTES[i].name}) ${Math.round(png.length / 1024)} KB`)
}

// Title screen: crimson paint around a deep blue pool, like the original menu.
const TITLE_PALETTE = {
  name: 'title',
  stops: [[38, 8, 14], [96, 14, 24], [168, 26, 34], [224, 52, 52], [250, 104, 86], [255, 186, 158]],
  coreStops: [[6, 14, 48], [12, 42, 104], [20, 82, 168], [40, 128, 220], [98, 180, 248], [206, 238, 255]],
}
const titleRaw = generate(TITLE_PALETTE, 101 + 8 * 37 + 11)
const titlePng = encodePng(titleRaw)
await writeFile(path.join(OUT, 'bg-title.png'), titlePng)
console.log(`bg-title.png (${TITLE_PALETTE.name}) ${Math.round(titlePng.length / 1024)} KB`)
