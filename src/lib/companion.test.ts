import { describe, expect, it } from 'vitest'
import nas from '../data/an-nas.json'
import built from '../data/steps.json'
import { buildCompanion, PRAYERS, type CompanionOptions } from './companion'
import type { Step } from './steps'

const steps = built as Step[]
const opts: CompanionOptions = { withIftitah: true, iftitah: 'Versi 1', itidal: 'pendek', gap: 3, rate: 1.25, surat: ['Al-Ikhlas', 'An-Nas'] }
const plan = (name: string, o: Partial<CompanionOptions> = {}) =>
  buildCompanion(steps, PRAYERS.find((p) => p.name === name)!, { ...opts, ...o })
const titles = (items: ReturnType<typeof plan>) => items.map((i) => i.title)
/** Step titles in order, one per step (consecutive lines of one step collapsed). */
const flow = (items: ReturnType<typeof plan>) => titles(items).filter((t, k, all) => t !== all[k - 1] || items[k - 1].gap)

describe('buildCompanion', () => {
  it('lists the five prayers with their rakaat', () => {
    expect(PRAYERS.map((p) => [p.name, p.rakaat])).toEqual([['Subuh', 2], ['Zhuhur', 4], ['Ashar', 4], ['Maghrib', 3], ['Isya', 4]])
  })

  it('Subuh: niat Subuh, 2 rakaat, tahiyat akhir straight to salam (right then left)', () => {
    const items = plan('Subuh')
    expect(items[0]).toMatchObject({ title: 'Niat', rakaat: 1, total: 2 })
    expect(items[0].line.label).toBe('Subuh')
    expect(items.filter((i) => i.title === 'Niat')).toHaveLength(1)
    expect(titles(items)).not.toContain('Tahiyat Awal')
    expect(flow(items).slice(-2)).toEqual(['Tahiyat Akhir', 'Salam'])
    expect(titles(items)).not.toContain('Doa Sebelum Salam')
    expect(items.slice(-2).map((i) => i.line.label)).toEqual(['Ke kanan', 'Ke kiri'])
    // the video shows the head turning right, then left
    expect(items.slice(-2).map((i) => i.image)).toEqual(['salam-kanan', 'salam-kiri'])
    expect(items.at(-2)!.gap).toBeUndefined()
    expect(Math.max(...items.map((i) => i.rakaat))).toBe(2)
  })

  it('rakaat 1 in full order; rakaat 2 starts by standing up, without niat/iftitah', () => {
    const items = plan('Subuh')
    const r1 = flow(items.filter((i) => i.rakaat === 1))
    expect(r1).toEqual(['Niat', 'Takbiratul Ihram', 'Doa Iftitah', 'Al-Fatihah', 'Al-Ikhlas', 'Rukuk', "I'tidal", 'Sujud', 'Duduk di Antara Dua Sujud', 'Sujud Kedua'])
    const r2 = flow(items.filter((i) => i.rakaat === 2))
    expect(r2.slice(0, 4)).toEqual(['Berdiri ke rakaat 2', 'Al-Fatihah', 'An-Nas', 'Rukuk'])
  })

  it('Maghrib: tahiyat awal after rakaat 2, rakaat 3 has Al-Fatihah only', () => {
    const items = plan('Maghrib')
    const r2 = flow(items.filter((i) => i.rakaat === 2))
    expect(r2.slice(-2)).toEqual(['Sujud Kedua', 'Tahiyat Awal'])
    const r3 = flow(items.filter((i) => i.rakaat === 3))
    expect(r3.slice(0, 3)).toEqual(['Berdiri ke rakaat 3', 'Al-Fatihah', 'Rukuk'])
    expect(r3.slice(-3)).toEqual(['Sujud Kedua', 'Tahiyat Akhir', 'Salam'])
  })

  it('Zhuhur: surat in rakaat 1–2 only, iftitah in rakaat 1 only, no ta\'awudz, 3 stand-ups', () => {
    const items = plan('Zhuhur')
    const rakaatOf = (t: string) => [...new Set(items.filter((i) => i.title === t).map((i) => i.rakaat))]
    expect(rakaatOf('Al-Ikhlas')).toEqual([1])
    expect(rakaatOf('An-Nas')).toEqual([2])
    expect(rakaatOf("Ta'awudz")).toEqual([]) // left out, as the parent asked
    expect(rakaatOf('Doa Iftitah')).toEqual([1])
    expect(rakaatOf('Al-Fatihah')).toEqual([1, 2, 3, 4])
    expect(titles(items).filter((t) => t.startsWith('Berdiri'))).toEqual(['Berdiri ke rakaat 2', 'Berdiri ke rakaat 3', 'Berdiri ke rakaat 4'])
  })

  it('says "Allāhu akbar" when sitting up for tahiyat awal and tahiyat akhir', () => {
    const items = plan('Maghrib')
    for (const t of ['Tahiyat Awal', 'Tahiyat Akhir']) {
      const lines = items.filter((i) => i.title === t)
      expect(lines[0].line.latin, t).toBe('Allāhu akbar.')
      expect(lines[1].line.latin, t).toMatch(/^At-taḥiyyātu/)
    }
  })

  it('reads the rukuk and sujud tasbih 3× after the takbir', () => {
    const r1 = plan('Subuh').filter((i) => i.rakaat === 1)
    for (const t of ['Rukuk', 'Sujud', 'Sujud Kedua']) {
      const lines = r1.filter((i) => i.title === t).map((i) => i.line.latin.slice(0, 8))
      expect(lines).toHaveLength(4)
      expect(lines[0]).toBe('Allāhu a')
      expect(new Set(lines.slice(1)).size).toBe(1)
    }
  })

  it('skips the doa iftitah when it is switched off', () => {
    const r1 = flow(plan('Subuh', { withIftitah: false }).filter((i) => i.rakaat === 1))
    expect(r1.slice(0, 3)).toEqual(['Niat', 'Takbiratul Ihram', 'Al-Fatihah'])
  })

  it('follows the iftitah and i\'tidal choices', () => {
    const v1 = plan('Subuh').filter((i) => i.title === 'Doa Iftitah')
    const v2 = plan('Subuh', { iftitah: 'Versi 2' }).filter((i) => i.title === 'Doa Iftitah')
    expect([v1.length, v2.length]).toEqual([4, 3])
    const short = plan('Subuh').filter((i) => i.title === "I'tidal" && i.rakaat === 1).map((i) => i.line.latin)
    const long = plan('Subuh', { itidal: 'panjang' }).filter((i) => i.title === "I'tidal" && i.rakaat === 1).map((i) => i.line.latin)
    expect(short).toHaveLength(2)
    expect(short[1]).toMatch(/^Rabbanā wa lakal/)
    expect(long[1]).toMatch(/^Rabbanā lakal-ḥamdu/)
  })

  it('pauses only between movements, never after the last item; no "your turn" gaps', () => {
    const items = plan('Subuh', { gap: 5 })
    expect(items.every((i) => !i.pause)).toBe(true)
    expect(items.at(-1)!.gap).toBeUndefined()
    // inside a movement: no gap (the tasbih lines follow each other)
    const rukuk = items.filter((i) => i.title === 'Rukuk' && i.rakaat === 1)
    expect(rukuk.slice(0, -1).every((i) => !i.gap)).toBe(true)
    expect(rukuk.at(-1)!.gap).toBe(5)
    expect(items.find((i) => i.title === 'Niat')!.gap).toBe(5)
  })

  it('shows a picture of the movement for every line (no text-filled video frame)', () => {
    const items = plan('Isya')
    const files = Object.keys(import.meta.glob('/public/gerakan/*.jpg'))
    for (const i of items) expect(files, i.image).toContain(`/public/gerakan/${i.image}.jpg`)
    const imageOf = (t: string) => items.find((i) => i.title === t)!.image
    expect([imageOf('Al-Fatihah'), imageOf('Rukuk'), imageOf('Sujud Kedua'), imageOf('Tahiyat Akhir'), imageOf('Berdiri ke rakaat 2')])
      .toEqual(['sedekap', 'rukuk', 'sujud', 'tahiyat-akhir', 'berdiri'])
  })

  it('reads the chosen short surah in rakaat 1 and 2; An-Nas from its own recording', () => {
    const items = plan('Subuh', { surat: ['An-Nas', 'Al-Ikhlas'] })
    const r1 = items.filter((i) => i.rakaat === 1 && i.title === 'An-Nas')
    expect(r1.map((i) => [i.start, i.end])).toEqual(nas.ayat.map((a) => [a.start, a.end]))
    expect(r1.every((i) => i.audio === 'audio/an-nas.mp3' && i.image === 'sedekap')).toBe(true)
    expect(r1.at(-1)!.gap).toBe(3)
    expect(r1[0].line.latin).not.toMatch(/[‘’]/)
    expect(items.filter((i) => i.rakaat === 2 && i.title === 'Al-Ikhlas')).toHaveLength(4)
    // everything else comes from the video
    expect(items.filter((i) => i.title !== 'An-Nas').every((i) => i.audio === 'video/sholat.mp4')).toBe(true)
    expect(plan('Subuh', { surat: ['An-Nas', 'An-Nas'] }).filter((i) => i.title === 'An-Nas')).toHaveLength(12)
  })

  it('every item is a real line range of the video', () => {
    for (const i of plan('Isya')) expect(i.end).toBeGreaterThan(i.start)
  })
})
