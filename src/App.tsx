import { Play } from 'lucide-react'
import { useState } from 'react'
import built from './data/steps.json'
import { toRecitation, type Step } from './lib/steps'
import { usePlayer } from './lib/usePlayer'
import { PlayerBar } from './PlayerBar'
import { Rosette } from './Rosette'
import { StepDetail } from './StepDetail'
import './app.css'

const STEPS = built as Step[]

export default function App() {
  const player = usePlayer()
  const [open, setOpen] = useState<number | null>(null)

  // Leaving a step page stops the video: it is detached from the page and must not play unseen.
  const close = () => {
    player.stop()
    setOpen(null)
  }

  if (open !== null) return (
    <>
      <StepDetail key={STEPS[open].id} step={STEPS[open]} index={open} player={player} onBack={close} />
      <PlayerBar player={player} onHome={close} />
    </>
  )

  return (
    <>
      <main className="page">
        <header className="home-head">
          <p className="eyebrow">Panduan</p>
          <h1>Belajar Sholat</h1>
        </header>
        <section className="level">
          <div className="level-head"><h2>Urutan sholat</h2></div>
          <div className="surah-list">
            {STEPS.map((s, i) => {
              const lines = s.groups.reduce((t, g) => t + g.lines.length, 0)
              const current = player.surah?.id === s.id && player.status !== 'stopped'
              return (
                <div key={s.id} className={`surah-row ${current ? 'current' : ''}`}>
                  <button className="surah-open" onClick={() => setOpen(i)}>
                    <Rosette n={i + 1} size={38} active={current} />
                    <span className="surah-names">
                      <span className="latin-name">{s.name}</span>
                      <span className="meta">{lines} baris bacaan</span>
                    </span>
                    <span className="arabic-name" lang="ar">{s.arabic}</span>
                  </button>
                  <button className="icon-btn solid" aria-label={`Contoh gerakan ${s.name}`}
                    onClick={() => { player.play(toRecitation(s), { kind: 'range', ...s.clip, label: 'Contoh gerakan' }, 1, false); setOpen(i) }}>
                    <Play size={18} fill="currentColor" />
                  </button>
                </div>
              )
            })}
          </div>
        </section>
      </main>
      <PlayerBar player={player} />
    </>
  )
}
