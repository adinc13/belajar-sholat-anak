import type { Surah } from './queue'

export type Line = { arabic: string; latin: string; translation: string; label?: string; note?: string; start: number; end: number }
export type Group = { title?: string; lines: Line[] }
export type Step = {
  id: string
  name: string
  arabic: string
  explanation: string[]
  clip: { start: number; end: number }
  defaultRepeat?: number
  /** Lines are alternatives (the five niat), not one recitation: no "play all" or build-up. */
  single?: boolean
  groups: Group[]
}

export const VIDEO = 'video/sholat.mp4'

/**
 * A step's lines in the shape the shared (Hafalan) queue and player understand:
 * every line of every group, numbered 1..n in order, all inside the one video file.
 */
export function toRecitation(step: Step): Surah {
  const lines = step.groups.flatMap((g) => g.lines)
  return {
    id: step.id,
    number: 0,
    latin: step.name,
    level: '',
    audio: VIDEO,
    opening: null,
    ayat: lines.map((l, i) => ({ n: i + 1, text: l.arabic, latin: l.latin, translation: l.translation, start: l.start, end: l.end })),
  }
}
