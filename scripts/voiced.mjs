// Voiced parts inside a window of the video, with the background music filtered out.
//   node scripts/voiced.mjs <start> <end>   (seconds in public/video/sholat.mp4)
import { execFileSync } from 'node:child_process'

export function voiced(file, from, to, noise = -25, minSilence = 0.35) {
  const out = execFileSync('sh', ['-c',
    `ffmpeg -hide_banner -ss ${from} -to ${to} -i "$0" -vn -af "highpass=f=150,lowpass=f=4000,silencedetect=noise=${noise}dB:d=${minSilence}" -f null - 2>&1`, file],
  { encoding: 'utf8' })
  const starts = [...out.matchAll(/silence_start: ([\d.]+)/g)].map((m) => +m[1] + from)
  const ends = [...out.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1] + from)
  const parts = []
  let cursor = starts[0] > from + 0.2 ? from : null
  for (let i = 0; i < starts.length; i++) {
    if (cursor !== null && starts[i] - cursor > 0.3) parts.push([cursor, starts[i]])
    cursor = ends[i] ?? null
  }
  if (cursor !== null && to - cursor > 0.3) parts.push([cursor, to])
  return parts.map(([s, e]) => [+s.toFixed(2), +e.toFixed(2)])
}

if (process.argv[2]) {
  const [a, b] = process.argv.slice(2).map(Number)
  for (const [s, e] of voiced('public/video/sholat.mp4', a, b)) console.log(`${s.toFixed(2)}–${e.toFixed(2)} (${(e - s).toFixed(1)} s)`)
}
