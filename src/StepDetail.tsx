import { ArrowLeft, Clapperboard, Eye, EyeOff, Layers, Mic, Play, Repeat, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { ayatAt } from './lib/queue'
import { toRecitation, type Step } from './lib/steps'
import type { Player } from './lib/usePlayer'
import { Rosette } from './Rosette'

type Props = { step: Step; index: number; player: Player; onBack: () => void }
const REPEATS = [1, 3, 5, 10]

/** One movement: the video (clip or following the recitation), how to do it, and its recitation lines. */
export function StepDetail({ step, index, player, onBack }: Props) {
  const rec = toRecitation(step)
  const [repeat, setRepeat] = useState(step.defaultRepeat ?? 1)
  const [hideText, setHideText] = useState(false)
  const [revealed, setRevealed] = useState<number[]>([])
  const [videoShown, setVideoShown] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const rows = useRef<Record<number, HTMLDivElement | null>>({})
  const mine = player.surah?.id === step.id && player.status !== 'stopped'
  const mode = mine ? player.mode : null

  // The shared <video> lives in this page's panel while it is open.
  useEffect(() => {
    panel.current?.appendChild(player.media)
    player.load(rec)
    const ctrl = new AbortController()
    if (player.media.readyState >= 1 && !mine) player.media.currentTime = step.clip.start
    else player.media.addEventListener('loadedmetadata', () => { if (!mine) player.media.currentTime = step.clip.start }, { once: true, signal: ctrl.signal })
    return () => ctrl.abort()
  }, [step.id]) // eslint-disable-line react-hooks/exhaustive-deps

  let current: number | null = null
  if (mine && mode?.kind === 'ayat') current = mode.n
  else if (mine && mode && mode.kind !== 'range') current = ayatAt(rec, player.time)

  useEffect(() => {
    if (current !== null && player.status !== 'stopped') rows.current[current]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [current]) // eslint-disable-line react-hooks/exhaustive-deps

  const isOn = (kind: string, n?: number) => mode?.kind === kind && (n === undefined || (mode.kind === 'ayat' && mode.n === n))
  const toggle = (on: boolean, start: () => void) => {
    if (!on) start()
    else if (!player.justStarted()) player.stop()
  }
  const clipOn = isOn('range')
  const fullOn = isOn('full') && !player.loop
  const fullLoopOn = isOn('full') && player.loop
  const blurVideo = hideText && !videoShown

  let n = 0
  return (
    <main className="page detail">
      <header className="detail-head">
        <button className="icon-btn ghost" onClick={onBack} aria-label="Kembali"><ArrowLeft size={22} /></button>
        <div className="detail-title">
          <h1>{step.name}</h1>
          <p className="meta">Bagian {index + 1} dari 14</p>
        </div>
        <span className="arabic-name big" lang="ar">{step.arabic}</span>
      </header>

      <div className="video-wrap">
        <div ref={panel} className={`video-panel ${blurVideo ? 'hidden' : ''}`} onClick={() => blurVideo && setVideoShown(true)} />
        <div className="video-actions">
          <button
            className={`btn ${clipOn && !player.loop ? 'on' : ''}`}
            onClick={() => toggle(clipOn && !player.loop, () => player.play(rec, { kind: 'range', ...step.clip, label: 'Contoh gerakan' }, 1, false))}
          >
            {clipOn && !player.loop ? <Square size={16} fill="currentColor" /> : <Clapperboard size={18} />}
            {clipOn && !player.loop ? 'Berhenti' : 'Contoh gerakan'}
          </button>
          <button
            className={`icon-btn ${clipOn && player.loop ? 'on' : ''}`}
            aria-label="Ulang terus contoh gerakan"
            onClick={() => toggle(clipOn && player.loop, () => player.play(rec, { kind: 'range', ...step.clip, label: 'Contoh gerakan' }, 1, true))}
          >
            <Repeat size={18} />
          </button>
        </div>
      </div>

      <section className="how">
        <h2>Cara</h2>
        <ul>{step.explanation.map((e) => <li key={e}>{e}</li>)}</ul>
      </section>

      <section className="panel">
        <h2 className="panel-title">Bacaan</h2>
        {!step.single && (
        <div className="main-actions">
          <button className={`btn primary ${fullOn ? 'on' : ''}`} onClick={() => toggle(fullOn, () => player.play(rec, { kind: 'full' }, repeat, false))}>
            {fullOn ? <Square size={16} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
            {fullOn ? 'Berhenti' : 'Putar semua'}
          </button>
          <button className={`btn ${fullLoopOn ? 'on' : ''}`} aria-pressed={fullLoopOn} onClick={() => toggle(fullLoopOn, () => player.play(rec, { kind: 'full' }, repeat, true))}>
            <Repeat size={18} /> Ulang terus
          </button>
        </div>
        )}
        {!step.single && rec.ayat.length > 1 && (
          <button className={`btn wide ${isOn('sambung') ? 'on' : ''}`} aria-pressed={isOn('sambung')} onClick={() => toggle(isOn('sambung'), () => player.play(rec, { kind: 'sambung' }, repeat, false))}>
            <Layers size={18} /> {isOn('sambung') ? 'Berhenti' : 'Sambung bertahap'}
            <span className="hint">1 → 1–2 → 1–3 …</span>
          </button>
        )}
        <div className="setting-row">
          <span className="setting-label">Ulang tiap baris</span>
          <div className="segmented" role="radiogroup" aria-label="Ulang tiap baris">
            {REPEATS.map((r) => (
              <button key={r} role="radio" aria-checked={repeat === r} className={repeat === r ? 'on' : ''} onClick={() => setRepeat(r)}>{r}×</button>
            ))}
          </div>
        </div>
        <div className="setting-row">
          <span className="setting-label">Jeda antar baris</span>
          <div className="segmented" role="radiogroup" aria-label="Jeda antar baris">
            <button role="radio" aria-checked={player.short} className={player.short ? 'on' : ''} onClick={() => player.setShort(true)}>Pendek</button>
            <button role="radio" aria-checked={!player.short} className={!player.short ? 'on' : ''} onClick={() => player.setShort(false)}>Asli</button>
          </div>
        </div>
        <button className="switch-row" role="switch" aria-checked={player.turn} onClick={() => player.setTurn(!player.turn)}>
          <Mic size={18} className="switch-icon" />
          <span className="switch-text">Giliranmu<small>Jeda setelah tiap baris untuk menirukan</small></span>
          <span className={`switch ${player.turn ? 'on' : ''}`} />
        </button>
        <button className="switch-row" role="switch" aria-checked={hideText} onClick={() => { setHideText(!hideText); setRevealed([]); setVideoShown(false) }}>
          {hideText ? <EyeOff size={18} className="switch-icon" /> : <Eye size={18} className="switch-icon" />}
          <span className="switch-text">Sembunyikan teks<small>Video ikut disamarkan. Ketuk untuk membuka</small></span>
          <span className={`switch ${hideText ? 'on' : ''}`} />
        </button>
      </section>

      <div className="ayah-list">
        {step.groups.map((g, gi) => (
          <div key={gi} className="group">
            {g.title && <h3 className="group-title">{g.title}</h3>}
            {g.lines.map((l) => {
              const k = ++n
              const hidden = hideText && !revealed.includes(k)
              const playing = isOn('ayat', k) && !player.loop
              const looping = isOn('ayat', k) && player.loop
              const reveal = () => hidden && setRevealed((r) => [...r, k])
              return (
                <div key={k} ref={(el) => { rows.current[k] = el }} className={`ayah ${current === k ? 'now' : ''}`}>
                  <div className="ayah-bar">
                    <span className="line-id">
                      <Rosette n={k} size={34} active={current === k} />
                      {l.label && <span className="line-label">{l.label}</span>}
                    </span>
                    <div className="ayah-actions">
                      <button className={`icon-btn ${playing ? 'on' : ''}`} aria-label={playing ? `Berhenti baris ${k}` : `Putar baris ${k}`}
                        onClick={() => toggle(playing, () => player.play(rec, { kind: 'ayat', n: k }, repeat, false))}>
                        {playing ? <Square size={16} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
                      </button>
                      <button className={`icon-btn ${looping ? 'on' : ''}`} aria-label={`Ulang terus baris ${k}`}
                        onClick={() => toggle(looping, () => player.play(rec, { kind: 'ayat', n: k }, 1, true))}>
                        <Repeat size={17} />
                      </button>
                    </div>
                  </div>
                  <p className={`arab ${hidden ? 'hidden' : ''}`} dir="rtl" lang="ar" onClick={reveal}>{l.arabic}</p>
                  <p className={`latin ${hidden ? 'hidden' : ''}`} onClick={reveal}>{l.latin}</p>
                  <p className={`translation ${hidden ? 'hidden' : ''}`} onClick={reveal}>{l.translation}</p>
                  {l.note && <p className="note">{l.note}</p>}
                </div>
              )
            })}
          </div>
        ))}
      </div>

      <p className="source">
        Gerakan, lafaz bacaan dan terjemahan mengikuti video "Panduan Sholat Anak – Riko The Series". Al-Fatihah dan Al-Ikhlas: teks Kemenag RI.
      </p>
    </main>
  )
}
