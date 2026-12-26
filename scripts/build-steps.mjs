// Joins the content (text from the video), the Kemenag surah text and the line timing into
// src/data/steps.json, and refuses to write anything that does not line up.
//   node scripts/build-steps.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const content = JSON.parse(readFileSync('src/data/content.json', 'utf8'))
const kemenag = JSON.parse(readFileSync('src/data/kemenag.json', 'utf8'))
const timing = JSON.parse(readFileSync('src/data/timing.json', 'utf8'))

const problems = []
const steps = content.steps.map((step) => {
  const t = timing[step.id]
  if (!t) { problems.push(`${step.id}: tidak ada waktu`); return null }
  const groups = step.groups.map((g) => {
    const lines = g.fromSurah
      ? kemenag.find((s) => s.number === g.fromSurah).ayat.map((a) => ({ arabic: a.text, latin: a.latin.replace(/[‘’]/g, "'"), translation: a.translation }))
      : g.lines
    return { ...(g.title ? { title: g.title } : {}), lines }
  })
  const all = groups.flatMap((g) => g.lines)
  if (all.length !== t.lines.length) problems.push(`${step.id}: ${all.length} baris teks, ${t.lines.length} waktu`)
  let i = 0
  for (const g of groups) g.lines = g.lines.map((l) => { const [start, end] = t.lines[i++] ?? [0, 0]; return { ...l, start, end } })
  const flat = groups.flatMap((g) => g.lines)
  flat.forEach((l, k) => {
    if (!(l.start < l.end)) problems.push(`${step.id} baris ${k + 1}: mulai ≥ selesai`)
    if (l.start < t.clip[0] || l.end > t.clip[1]) problems.push(`${step.id} baris ${k + 1}: di luar klip`)
    if (k > 0 && l.start < flat[k - 1].end) problems.push(`${step.id} baris ${k + 1}: tumpang tindih / tidak urut`)
  })
  const { fromSurah: _f, ...rest } = step
  return { ...rest, clip: { start: t.clip[0], end: t.clip[1] }, groups }
})
if (problems.length) { console.error(problems.join('\n')); process.exit(1) }
writeFileSync('src/data/steps.json', JSON.stringify(steps, null, 1) + '\n')
console.log(`ok: ${steps.length} bagian, ${steps.reduce((n, s) => n + s.groups.reduce((m, g) => m + g.lines.length, 0), 0)} baris`)
