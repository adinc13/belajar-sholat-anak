import { describe, expect, it } from 'vitest'
import type { Step } from '../lib/steps'
import kemenag from './kemenag.json'
import raw from './steps.json'

const steps = raw as Step[]
const lines = (s: Step) => s.groups.flatMap((g) => g.lines)

describe('steps.json', () => {
  it('has the 14 parts in video order', () => {
    expect(steps.map((s) => s.id)).toEqual([
      'niat', 'takbir', 'iftitah', 'fatihah', 'surat', 'rukuk', 'itidal', 'sujud', 'duduk', 'sujud2', 'tahiyat-awal', 'tahiyat-akhir', 'doa-salam', 'salam',
    ])
    for (let i = 1; i < steps.length; i++) expect(steps[i].clip.start).toBeGreaterThanOrEqual(steps[i - 1].clip.start)
  })
  it('gives every line Arabic, Latin and a translation', () => {
    for (const s of steps) for (const l of lines(s)) {
      expect(l.arabic.trim()).not.toBe('')
      expect(l.latin.trim()).not.toBe('')
      expect(l.translation.trim()).not.toBe('')
    }
  })
  it('keeps every line inside its clip, in order, without overlaps, at least 0.8 s long', () => {
    for (const s of steps) {
      const ls = lines(s)
      ls.forEach((l, i) => {
        expect(l.end - l.start, `${s.id} baris ${i + 1}`).toBeGreaterThanOrEqual(0.8)
        expect(l.start, `${s.id} baris ${i + 1}`).toBeGreaterThanOrEqual(s.clip.start)
        expect(l.end, `${s.id} baris ${i + 1}`).toBeLessThanOrEqual(s.clip.end)
        if (i > 0) expect(l.start, `${s.id} baris ${i + 1}`).toBeGreaterThanOrEqual(ls[i - 1].end)
      })
    }
  })
  it('uses the Kemenag text for Al-Fatihah and Al-Ikhlas', () => {
    const fatihah = steps.find((s) => s.id === 'fatihah')!.groups.find((g) => g.title === 'Al-Fatihah')!
    expect(fatihah.lines.map((l) => l.arabic)).toEqual(kemenag[0].ayat.map((a) => a.text))
    const ikhlas = steps.find((s) => s.id === 'surat')!.groups[0]
    expect(ikhlas.lines.map((l) => l.arabic)).toEqual(kemenag[1].ayat.map((a) => a.text))
  })
  it('shows the two iftitah versions as two groups', () => {
    expect(steps.find((s) => s.id === 'iftitah')!.groups.map((g) => g.title)).toEqual(['Versi 1', 'Versi 2'])
  })
})

describe('niat', () => {
  it('is a list of alternatives, not one recitation (no "play all")', () => {
    expect(steps.find((s) => s.id === 'niat')!.single).toBe(true)
  })
})

describe('audit fixes', () => {
  it('starts the first tahiyat line before the "At-" of At-taḥiyyātu', () => {
    expect(steps.find((s) => s.id === 'tahiyat-awal')!.groups[0].lines[0].start).toBeLessThanOrEqual(583.8)
    expect(steps.find((s) => s.id === 'tahiyat-akhir')!.groups[0].lines[0].start).toBeLessThanOrEqual(677.25)
  })
  it('uses one kind of apostrophe in the Latin', () => {
    for (const s of steps) for (const l of lines(s)) expect(l.latin).not.toMatch(/[‘’]/)
  })
})
