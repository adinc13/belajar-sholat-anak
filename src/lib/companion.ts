import type { QueueItem } from './queue'
import nas from '../data/an-nas.json'
import { VIDEO, type Line, type Step } from './steps'

export type Prayer = { name: string; rakaat: number }
export const PRAYERS: Prayer[] = [
  { name: 'Subuh', rakaat: 2 }, { name: 'Zhuhur', rakaat: 4 }, { name: 'Ashar', rakaat: 4 },
  { name: 'Maghrib', rakaat: 3 }, { name: 'Isya', rakaat: 4 },
]

export const SURAT = ['Al-Ikhlas', 'An-Nas'] as const
export type Surat = (typeof SURAT)[number]

/** An-Nas comes from the Hafalan app's recording (the video recites Al-Ikhlas only). */
const AN_NAS: Line[] = nas.ayat.map((a) => ({ arabic: a.text, latin: a.latin.replace(/[‘’]/g, "'"), translation: a.translation, start: a.start, end: a.end }))

export type CompanionOptions = {
  withIftitah: boolean
  iftitah: 'Versi 1' | 'Versi 2'
  itidal: 'pendek' | 'panjang'
  /** Seconds of silence between movements, to change position. */
  gap: number
  /** Reading speed (1 = as recorded). */
  rate: number
  /** Short surah of rakaat 1 and rakaat 2. */
  surat: [Surat, Surat]
}

/** One recitation line of the companion, with where we are in the prayer. image = public/gerakan/<image>.jpg */
export type CompanionItem = QueueItem & { title: string; rakaat: number; total: number; line: Line; image: string }

/** Picture of the movement for each step (the video shows the recitation text while it is read). */
const IMAGE: Record<string, string> = {
  niat: 'berdiri', takbir: 'takbir', iftitah: 'sedekap', fatihah: 'sedekap', surat: 'sedekap', rukuk: 'rukuk', itidal: 'itidal',
  sujud: 'sujud', duduk: 'duduk', sujud2: 'sujud', 'tahiyat-awal': 'tahiyat-awal', 'tahiyat-akhir': 'tahiyat-akhir',
  'salam-kanan': 'salam-kanan', 'salam-kiri': 'salam-kiri', berdiri: 'berdiri',
}

/**
 * The whole prayer as lines to play, rakaat by rakaat, from the lines of the 14 steps.
 * Lines of one movement follow each other; `gap` seconds of silence come after each movement.
 */
export function buildCompanion(steps: Step[], prayer: Prayer, o: CompanionOptions): CompanionItem[] {
  const step = (id: string) => steps.find((s) => s.id === id)!
  const group = (id: string, title: string) => step(id).groups.find((g) => g.title === title)!.lines
  const all = (id: string) => step(id).groups.flatMap((g) => g.lines)
  const takbir = all('takbir')[0]
  const takbirDuduk = all('duduk')[0] // rising from sujud to sit
  const total = prayer.rakaat
  const items: CompanionItem[] = []
  let rakaat = 1

  /** One movement: its lines in order, then the gap. */
  const add = (id: string, title: string, lines: Line[], gapAfter = true, audio = VIDEO) => {
    lines.forEach((line, k) => items.push({
      start: line.start, end: line.end, label: title, pause: false, title, rakaat, total, line, image: IMAGE[id], audio,
      ...(gapAfter && k === lines.length - 1 ? { gap: o.gap } : {}),
    }))
  }
  /** Takbir, then the tasbih read 3× (rukuk, sujud). */
  const withTasbih = (id: string) => {
    const [tk, tasbih] = all(id)
    add(id, step(id).name, [tk, tasbih, tasbih, tasbih])
  }

  for (; rakaat <= total; rakaat++) {
    if (rakaat === 1) {
      add('niat', 'Niat', [all('niat').find((l) => l.label === prayer.name)!])
      add('takbir', step('takbir').name, [takbir])
      if (o.withIftitah) add('iftitah', step('iftitah').name, group('iftitah', o.iftitah))
      // Ta'awudz (sunnah) is left out of the pendamping, as the parent asked.
    } else {
      add('berdiri', `Berdiri ke rakaat ${rakaat}`, [takbir])
    }
    add('fatihah', 'Al-Fatihah', group('fatihah', 'Al-Fatihah'))
    const surat = o.surat[rakaat - 1]
    if (surat === 'Al-Ikhlas') add('surat', surat, all('surat'))
    if (surat === 'An-Nas') add('surat', surat, AN_NAS, true, nas.audio)
    withTasbih('rukuk')
    const [samia, short, long] = all('itidal')
    add('itidal', step('itidal').name, [samia, o.itidal === 'pendek' ? short : long])
    withTasbih('sujud')
    add('duduk', step('duduk').name, all('duduk'))
    withTasbih('sujud2')
    if (rakaat === 2 && total > 2) add('tahiyat-awal', step('tahiyat-awal').name, [takbirDuduk, ...all('tahiyat-awal')])
  }
  rakaat = total
  add('tahiyat-akhir', step('tahiyat-akhir').name, [takbirDuduk, ...all('tahiyat-akhir')])
  // Doa sebelum salam (sunnah) is left out of the pendamping, as the parent asked.
  // Salam to the right, then (no gap) to the left: the video shows the head turning each way.
  const [kanan, kiri] = all('salam')
  add('salam-kanan', step('salam').name, [kanan], false)
  add('salam-kiri', step('salam').name, [kiri])
  delete items[items.length - 1].gap
  return items
}
