// Splits resources/balatro_music.mp3 into the five game music loops.
// Requires ffmpeg. Run with:
//   FFMPEG=/path/to/ffmpeg bun scripts/process-music.mjs
// Output: public/audio/{main,shop,arcana,celestial,boss}-theme.mp3
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, statSync } from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dir, '..')
const SRC = path.join(ROOT, 'resources', 'balatro_music.mp3')
const OUT = path.join(ROOT, 'public', 'audio')
const FFMPEG = process.env.FFMPEG || 'ffmpeg'
const CROSSFADE = 0.8 // seconds; tail fades into the head so HTMLAudio loop is seamless

// Start times and gains follow resources/README.md and measured EBU R128 loudness
// (target about -18 LUFS). The boss clip stops before the trailing silence.
const TRACKS = [
  { id: 'main', file: 'main-theme.mp3', title: 'Main Theme', start: 0, duration: 237, gainDb: 0.1 },
  { id: 'shop', file: 'shop-theme.mp3', title: 'Shop Theme', start: 237, duration: 237, gainDb: 0.8 },
  { id: 'arcana', file: 'arcana-theme.mp3', title: 'Arcana Theme', start: 474, duration: 235, gainDb: -0.3 },
  { id: 'celestial', file: 'celestial-theme.mp3', title: 'Celestial Theme', start: 709, duration: 239, gainDb: -3.4 },
  { id: 'boss', file: 'boss-theme.mp3', title: 'Boss Theme', start: 948, duration: 241.3, gainDb: -0.7 },
]

if (!existsSync(SRC)) {
  console.error(`Missing source audio: ${SRC}`)
  process.exit(1)
}
mkdirSync(OUT, { recursive: true })

for (const track of TRACKS) {
  const { start, duration, gainDb, title, file } = track
  const bodyEnd = duration - CROSSFADE
  // Build a loop of length (duration - CROSSFADE):
  //   [tail fading into head] + [middle]
  // The last sample comes from the middle and wraps to the original tail,
  // so playback continues across the loop point without a jump.
  const filter = [
    `[0:a]atrim=end=${duration},asetpts=PTS-STARTPTS,volume=${gainDb}dB,alimiter=limit=0.891:attack=5:release=60:level=false,asplit=3[head][mid][tail]`,
    `[head]atrim=end=${CROSSFADE},asetpts=PTS-STARTPTS[headx]`,
    `[mid]atrim=start=${CROSSFADE}:end=${bodyEnd},asetpts=PTS-STARTPTS[midx]`,
    `[tail]atrim=start=${bodyEnd}:end=${duration},asetpts=PTS-STARTPTS[tailx]`,
    `[tailx][headx]acrossfade=d=${CROSSFADE}:c1=tri:c2=tri[blend]`,
    `[blend][midx]concat=n=2:v=0:a=1[out]`,
  ].join(';')
  const args = [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-ss', String(start), '-t', String(duration), '-i', SRC,
    '-filter_complex', filter, '-map', '[out]',
    '-c:a', 'libmp3lame', '-b:a', '128k', '-ar', '44100', '-ac', '2', '-joint_stereo', '1',
    '-id3v2_version', '3', '-map_metadata', '-1',
    '-metadata', `title=${title}`,
    '-metadata', 'artist=LocalThunk / Playstack (fan use)',
    '-metadata', 'album=Balatro (Fan Web Edition)',
    path.join(OUT, file),
  ]
  const res = spawnSync(FFMPEG, args, { stdio: 'inherit' })
  if (res.error) {
    console.error(`Could not run ffmpeg (${FFMPEG}). Set FFMPEG to a valid ffmpeg path.`)
    console.error(res.error.message)
    process.exit(1)
  }
  if (res.status !== 0) process.exit(res.status || 1)
  console.log(`${file}: ${title} (${(statSync(path.join(OUT, file)).size / 1048576).toFixed(2)} MB)`)
}
