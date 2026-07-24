import { useMemo, useState } from 'react'
import type { Muscle } from '../domain/types'
import { exercise, MUSCLE_LABEL } from '../domain/exercises'
import { epley1RM } from '../domain/progression'
import { useStore, useActivePlan } from '../data/store'
import { fmtKg, Icon, weightLabel } from '../ui/components'

interface Point { date: number; top: number; best1RM: number; leveled: boolean }

function Chart({ points, bodyweight }: { points: Point[]; bodyweight: boolean }) {
  const W = 320
  const H = 132
  const PX = 14
  const PY = 16
  const ys = points.map(p => p.top)
  const min = Math.min(...ys)
  const max = Math.max(...ys)
  const span = Math.max(max - min, 2.5)
  const x = (i: number) => (points.length === 1 ? W / 2 : PX + (i / (points.length - 1)) * (W - PX * 2))
  const y = (v: number) => H - PY - ((v - min) / span) * (H - PY * 2)
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.top).toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', display: 'block' }} role="img" aria-label="Weight over sessions">
      <defs>
        <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--accent)" stopOpacity="0.22" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {points.length > 1 && (
        <path d={`${path} L${x(points.length - 1)},${H - 6} L${x(0)},${H - 6} Z`} fill="url(#area)" />
      )}
      <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {points.map((p, i) => (
        <circle
          key={i}
          cx={x(i)}
          cy={y(p.top)}
          r={p.leveled ? 4.5 : 3}
          fill={p.leveled ? 'var(--green)' : 'var(--accent)'}
          stroke="var(--bg)"
          strokeWidth="1.5"
        />
      ))}
      <text x={PX} y={y(max) - 5} fill="var(--text-3)" fontSize="10" fontWeight="600">{weightLabel(max, bodyweight)}</text>
      {max !== min && (
        <text x={PX} y={y(min) + 12} fill="var(--text-3)" fontSize="10" fontWeight="600">{weightLabel(min, bodyweight)}</text>
      )}
    </svg>
  )
}

export function Progress() {
  const { sessions } = useStore()
  const plan = useActivePlan()
  const finished = useMemo(() => sessions.filter(s => s.finishedAt).sort((a, b) => a.startedAt - b.startedAt), [sessions])

  /** exerciseId → chart points, ordered by recency of last occurrence */
  const byExercise = useMemo(() => {
    const map = new Map<string, Point[]>()
    for (const s of finished) {
      for (const log of s.exercises) {
        const done = log.sets.filter(x => x.done)
        if (done.length === 0) continue
        const top = Math.max(...done.map(x => x.weight))
        const best1RM = Math.max(...done.map(x => epley1RM(x.weight, x.reps)))
        const arr = map.get(log.exerciseId) ?? []
        arr.push({ date: s.startedAt, top, best1RM, leveled: s.levelUps.includes(log.exerciseId) })
        map.set(log.exerciseId, arr)
      }
    }
    return map
  }, [finished])

  const ids = useMemo(
    () => [...byExercise.keys()].sort((a, b) => byExercise.get(b)!.at(-1)!.date - byExercise.get(a)!.at(-1)!.date),
    [byExercise],
  )
  const [selId, setSelId] = useState<string | null>(null)
  const id = selId && byExercise.has(selId) ? selId : ids[0]

  /** sets per muscle, last 7 days */
  const weekVolume = useMemo(() => {
    const cutoff = Date.now() - 7 * 24 * 3600 * 1000
    const acc = new Map<Muscle, number>()
    for (const s of finished.filter(x => x.startedAt >= cutoff)) {
      for (const log of s.exercises) {
        const def = exercise(log.exerciseId)
        acc.set(def.muscle, (acc.get(def.muscle) ?? 0) + log.sets.filter(x => x.done).length)
      }
    }
    return [...acc.entries()].sort((a, b) => b[1] - a[1])
  }, [finished])

  const recentUps = useMemo(
    () =>
      [...finished]
        .reverse()
        .flatMap(s =>
          s.levelUps.map(exId => ({
            exId,
            date: s.finishedAt!,
            weight: s.exercises.find(l => l.exerciseId === exId)?.target.weight ?? 0,
          })),
        )
        .slice(0, 6),
    [finished],
  )

  if (finished.length === 0) {
    return (
      <div className="screen">
        <header className="screen-head">
          <div className="eyebrow">FORGE</div>
          <h1 className="large-title">Progress</h1>
        </header>
        <div className="empty">
          <div className="glyph glass"><Icon name="chart" size={32} /></div>
          <h2>No sessions yet</h2>
          <p>Finish your first workout and the charts start here.</p>
        </div>
      </div>
    )
  }

  const points = id ? byExercise.get(id)! : []
  const def = id ? exercise(id) : null
  const bw = def?.equipment === 'bodyweight'
  const current = plan?.days.flatMap(d => d.exercises).find(pe => pe.exerciseId === id)?.weight
  const best = points.length ? Math.max(...points.map(p => p.best1RM)) : 0

  return (
    <div className="screen">
      <header className="screen-head">
        <div className="eyebrow">FORGE</div>
        <h1 className="large-title">Progress</h1>
        <div className="sub">{finished.length} sessions logged</div>
      </header>

      <div className="chip-scroll" role="tablist" aria-label="Exercise">
        {ids.map(exId => (
          <button key={exId} role="tab" aria-selected={exId === id} className="chip" data-on={exId === id} onClick={() => setSelId(exId)}>
            {exercise(exId).name}
          </button>
        ))}
      </div>

      {def && (
        <div className="glass card">
          <div className="row-title" style={{ marginBottom: 8 }}>{def.name}</div>
          <Chart points={points} bodyweight={bw} />
          <div className="stat-grid" style={{ marginBottom: 0 }}>
            <div className="stat glass">
              <div className="v num">{current !== undefined ? weightLabel(current, bw) : '—'}</div>
              <div className="k">current kg</div>
            </div>
            <div className="stat glass">
              <div className="v num">{bw ? '—' : fmtKg(Math.round(best * 2) / 2)}</div>
              <div className="k">best e1RM</div>
            </div>
            <div className="stat glass">
              <div className="v num">{points.length}</div>
              <div className="k">sessions</div>
            </div>
          </div>
        </div>
      )}

      <div className="section-label">Sets per muscle · last 7 days</div>
      <div className="glass card">
        {weekVolume.length === 0 && <p style={{ color: 'var(--text-2)', fontSize: 'var(--fs-sub)' }}>No sets in the last week.</p>}
        {weekVolume.map(([muscle, sets]) => {
          const band = sets < 10 ? 'low' : sets > 20 ? 'high' : 'ok'
          return (
            <div key={muscle} className="vol-row">
              <span style={{ color: 'var(--text-2)' }}>{MUSCLE_LABEL[muscle]}</span>
              <div className="vol-track">
                <span className="vol-band" style={{ left: `${(10 / 24) * 100}%`, width: `${(10 / 24) * 100}%` }} />
                <span className="vol-fill" data-band={band} style={{ width: `${Math.min(100, (sets / 24) * 100)}%` }} />
              </div>
              <span className="num" style={{ textAlign: 'right', fontWeight: 700 }}>{sets}</span>
            </div>
          )
        })}
        <p style={{ color: 'var(--text-3)', fontSize: 'var(--fs-cap)', marginTop: 8 }}>
          Shaded band = 10–20 hard sets, the usual hypertrophy sweet spot.
        </p>
      </div>

      {recentUps.length > 0 && (
        <>
          <div className="section-label">Recent level ups</div>
          <div className="glass card" style={{ padding: '2px 16px' }}>
            {recentUps.map((u, i) => (
              <div key={`${u.exId}-${i}`} className="row">
                <div className="row-main">
                  <div className="row-title">{exercise(u.exId).name}</div>
                  <div className="row-sub">{new Date(u.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</div>
                </div>
                <div className="row-trail">
                  <span className="badge badge-up"><Icon name="up" size={12} />{weightLabel(u.weight, exercise(u.exId).equipment === 'bodyweight')} kg cleared</span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
