import { ArrowLeft, Pause, Play, RotateCcw, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { buildCompanion, PRAYERS, SURAT, type CompanionItem, type CompanionOptions, type Prayer } from './lib/companion'
import { toRecitation, type Step } from './lib/steps'
import type { Player } from './lib/usePlayer'

type Props = { steps: Step[]; player: Player; onBack: () => void }
const GAPS = [2, 3, 5]
const RATES = [1, 1.25, 1.5]

/** Pendamping sholat: the child prays along; the whole prayer plays by itself, movement by movement. */
export function Companion({ steps, player, onBack }: Props) {
  const [prayer, setPrayer] = useState<Prayer>(PRAYERS[0])
  const [o, setO] = useState<CompanionOptions>({ withIftitah: true, iftitah: 'Versi 1', itidal: 'pendek', gap: 3, rate: 1.25, surat: ['Al-Ikhlas', 'An-Nas'] })
  const [items, setItems] = useState<CompanionItem[] | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  const lastIndex = useRef(-1)

  // The shared <video> lives in this page's panel while it is open.
  useEffect(() => {
    panel.current?.appendChild(player.media)
    player.load(toRecitation(steps[0]))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const item = items && (player.item as CompanionItem | null)
  const index = item ? items.indexOf(item) : -1
  if (index >= 0) lastIndex.current = index
  const done = items !== null && player.status === 'stopped' && lastIndex.current === items.length - 1
  const running = items !== null && player.status !== 'stopped'

  function start() {
    const list = buildCompanion(steps, prayer, o)
    lastIndex.current = -1
    setItems(list)
    player.setRate(o.rate)
    player.playQueue(list, `Sholat ${prayer.name}`)
    window.scrollTo(0, 0)
  }
  function stop() {
    player.stop()
    setItems(null)
  }

  const next = index >= 0 && items ? items.slice(index + 1).find((i) => i.title !== item!.title) : undefined
  // In the gap the picture already shows the next movement, so the child can get into position.
  const shown = running ? (player.status === 'turn' ? next : item) : undefined
  const pose = shown ? { image: shown.image, alt: `Gerakan ${shown.title}` } : { image: 'berdiri', alt: 'Berdiri menghadap kiblat' }

  return (
    <main className="page detail companion">
      <header className="detail-head">
        <button className="icon-btn ghost" onClick={onBack} aria-label="Kembali"><ArrowLeft size={22} /></button>
        <div className="detail-title">
          <h1>Pendamping Sholat</h1>
          <p className="meta">{running || done ? `Sholat ${prayer.name} · ${prayer.rakaat} rakaat` : 'Ikuti video dan bacaannya'}</p>
        </div>
      </header>

      {item && running && (
        <div className="rakaat">
          <span>Rakaat {item.rakaat} dari {item.total}</span>
          <span className="dots">{Array.from({ length: item.total }, (_, k) => <i key={k} className={k < item.rakaat ? 'on' : ''} />)}</span>
        </div>
      )}

      {/* The video plays the recitation sound only; while a line is read the video shows its text,
          which is already below, so the picture of the movement is shown instead. */}
      <div ref={panel} className="sound-only" />
      <img className="pose" alt={pose.alt} src={`${import.meta.env.BASE_URL}gerakan/${pose.image}.jpg`} />

      {running && item && (
        <>
          <section className="panel now-step">
            {player.status === 'turn' ? (
              <p className="moving">Pindah gerakan… <b>{next?.title}</b></p>
            ) : (
              <>
                <h2>{item.title}</h2>
                <p className="arab" lang="ar" dir="rtl">{item.line.arabic}</p>
                <p className="latin">{item.line.latin}</p>
              </>
            )}
          </section>
          <div className="main-actions">
            <button className="btn primary" onClick={() => (player.status === 'paused' ? player.resume() : player.pause())}>
              {player.status === 'paused' ? <><Play size={18} fill="currentColor" /> Lanjut</> : <><Pause size={18} fill="currentColor" /> Jeda</>}
            </button>
            <button className="btn" onClick={stop}><Square size={15} fill="currentColor" /> Berhenti</button>
          </div>
        </>
      )}

      {done && (
        <section className="panel done">
          <h2>Alhamdulillah, sholat {prayer.name} selesai!</h2>
          <button className="btn primary wide" onClick={start}><RotateCcw size={18} /> Ulangi</button>
          <button className="btn wide" onClick={() => setItems(null)}>Pilih sholat lain</button>
        </section>
      )}

      {!running && !done && (
        <section className="panel">
          <h2 className="panel-title">Pilih sholat</h2>
          <div className="prayer-grid">
            {PRAYERS.map((p) => (
              <button key={p.name} className={`btn ${p.name === prayer.name ? 'on' : ''}`} onClick={() => setPrayer(p)}>
                {p.name} <span className="hint">{p.rakaat} rakaat</span>
              </button>
            ))}
          </div>
          <button className="switch-row" role="switch" aria-checked={o.withIftitah} onClick={() => setO({ ...o, withIftitah: !o.withIftitah })}>
            <span className="switch-text">Doa iftitah<small>{o.withIftitah ? 'Dibaca sesudah takbiratul ihram' : 'Tidak dibaca (sunnah)'}</small></span>
            <span className={`switch ${o.withIftitah ? 'on' : ''}`} />
          </button>
          {o.withIftitah && <Choice label="Versi iftitah" value={o.iftitah} options={['Versi 1', 'Versi 2']} onChange={(v) => setO({ ...o, iftitah: v })} />}
          <Choice label="Surat rakaat 1" value={o.surat[0]} options={[...SURAT]} onChange={(v) => setO({ ...o, surat: [v, o.surat[1]] })} />
          <Choice label="Surat rakaat 2" value={o.surat[1]} options={[...SURAT]} onChange={(v) => setO({ ...o, surat: [o.surat[0], v] })} />
          <Choice label="Bacaan i'tidal" value={o.itidal} options={['pendek', 'panjang']} onChange={(v) => setO({ ...o, itidal: v })} />
          <Choice label="Kecepatan bacaan" value={o.rate} options={RATES} format={(r) => `${r}×`} onChange={(v) => setO({ ...o, rate: v })} />
          <Choice label="Jeda pindah gerakan" value={o.gap} options={GAPS} format={(g) => `${g} dtk`} onChange={(v) => setO({ ...o, gap: v })} />
          <button className="btn primary wide" onClick={start}><Play size={18} fill="currentColor" /> Mulai sholat {prayer.name}</button>
        </section>
      )}
    </main>
  )
}

function Choice<T extends string | number>({ label, value, options, format = String, onChange }:
  { label: string; value: T; options: T[]; format?: (v: T) => string; onChange: (v: T) => void }) {
  return (
    <div className="setting-row">
      <span>{label}</span>
      <div className="segmented">
        {options.map((v) => <button key={v} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>{format(v)}</button>)}
      </div>
    </div>
  )
}
