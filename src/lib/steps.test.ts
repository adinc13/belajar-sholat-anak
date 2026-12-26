import { describe, expect, it } from 'vitest'
import { buildQueue } from './queue'
import { toRecitation, type Step } from './steps'

const step: Step = {
  id: 'rukuk', name: 'Rukuk', arabic: 'الركوع', explanation: ['x'], clip: { start: 320, end: 362 }, defaultRepeat: 3,
  groups: [
    { title: 'Takbir', lines: [{ arabic: 'a', latin: 'a', translation: 'a', start: 335, end: 337 }] },
    { title: 'Bacaan', lines: [{ arabic: 'b', latin: 'b', translation: 'b', start: 340, end: 344 }] },
  ],
}

describe('toRecitation', () => {
  it('numbers the lines of all groups in order, like ayat', () => {
    const r = toRecitation(step)
    expect(r.ayat.map((a) => [a.n, a.start])).toEqual([[1, 335], [2, 340]])
    expect(r.opening).toBeNull()
    expect(r.audio).toBe('video/sholat.mp4')
  })
  it('plays one line N times through the shared queue', () => {
    const q = buildQueue(toRecitation(step), { kind: 'ayat', n: 2 }, 3)
    expect(q).toHaveLength(3)
    expect(q[0]).toMatchObject({ start: 340, end: 344, label: 'Baris 2' })
  })
})

describe('clip range', () => {
  it('plays the movement clip as one range', () => {
    expect(buildQueue(toRecitation(step), { kind: 'range', start: 320, end: 362, label: 'Contoh gerakan' }, 1)).toEqual([
      { start: 320, end: 362, label: 'Contoh gerakan', pause: false }, // no "your turn" gap after a movement clip
    ])
  })
})
