// Cuts the used part of the source video and re-encodes it for phones.
//   node scripts/build-video.mjs "<source.mp4>"
// Output: public/video/sholat.mp4 — 480p H.264 + AAC, keyframe every 2 s (seeking stays exact, just decodes up to 2 s),
// moov atom at the front (starts playing before it is fully downloaded).
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'

export const OFFSET = 40 // seconds cut from the start (intro with the characters)
export const END = 890 // 14:50, after the closing salam

const src = process.argv[2]
if (!src) throw new Error('usage: node scripts/build-video.mjs <source.mp4>')
mkdirSync('public/video', { recursive: true })
execFileSync('ffmpeg', [
  '-v', 'error', '-y', '-ss', String(OFFSET), '-to', String(END), '-i', src,
  '-vf', 'scale=-2:480', '-c:v', 'libx264', '-preset', 'slow', '-crf', '31', '-profile:v', 'main',
  '-g', '60', '-keyint_min', '60', '-sc_threshold', '0',
  '-c:a', 'aac', '-b:a', '64k', '-ac', '2',
  '-movflags', '+faststart', 'public/video/sholat.mp4',
], { stdio: 'inherit' })
console.log(`ok: public/video/sholat.mp4 (bagian ${OFFSET}–${END} s dari sumber; waktu di app = waktu sumber − ${OFFSET})`)
