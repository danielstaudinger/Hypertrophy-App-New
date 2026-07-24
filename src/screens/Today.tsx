import { useEffect, useMemo, useState } from 'react'
import type { ExerciseLog, Plan, Session } from '../domain/types'
import { alternatives, exercise, MUSCLE_LABEL } from '../domain/exercises'
import { applySession, isStalled, leveledUp, platesPerSide, warmupScheme } from '../domain/progression'
import { useDispatch, useStore, useActivePlan } from '../data/store'
import { fmtKg, Icon, ProgressRing, Sheet, Stepper, toast, weightLabel } from '../ui/components'
import { primeAudio } from '../ui/RestTimer'

const dayDone = (sessions: Session[], plan: Plan, dayIndex: number): boolean =>
  sessions.some(s => s.planId === plan.id && s.round === plan.round && s.dayIndex === dayIndex && s.finishedAt)

/* ── Weight sheet (stepper + plate math, cascades to following sets) ── */
function WeightSheet({ log, exIndex, setIndex, onClose }: {
  log: ExerciseLog; exIndex: number; setIndex: number; onClose: () => void
}) {
  const dispatch = useDispatch()
  const def = exercise(log.exerciseId)
  const pe = log.target
  const [w, setW] = useState(log.sets[setIndex].weight)
  const plates = def.equipment === 'barbell' ? platesPerSide(w) : null
  const bw = def.equipment === 'bodyweight'
  return (
    <Sheet onClose={onClose} label="Set weight">
      <h2 className="sheet-title">{def.name}</h2>
      <p className="sheet-sub">Set {setIndex + 1} — applies to the following sets too</p>
      <div style={{ display: 'flex', justifyContent: 'center', margin: '8px 0 4px' }}>
        <Stepper
          value={w}
          onChange={setW}
          step={def.increment}
          min={0}
          max={500}
          format={v => weightLabel(v, bw)}
          unit="kg"
        />
      </div>
      {def.equipment === 'barbell' && (
        <p style={{ textAlign: 'center', color: 'var(--text-2)', fontSize: 'var(--fs-foot)', minHeight: 20 }}>
          {w === 20
            ? 'Empty bar'
            : plates
              ? `Per side: ${plates.map(fmtKg).join(' · ')}`
              : 'Not loadable with standard plates'}
        </p>
      )}
      {pe.weight !== w && (
        <p style={{ textAlign: 'center', color: 'var(--text-3)', fontSize: 'var(--fs-cap)' }}>
          Target this session: {weightLabel(pe.weight, bw)} kg
        </p>
      )}
      <button
        className="btn btn-primary btn-block"
        style={{ marginTop: 14 }}
        onClick={() => {
          dispatch({ type: 'SET_WEIGHT_CASCADE', exIndex, setIndex, weight: w })
          onClose()
        }}
      >
        Set weight
      </button>
    </Sheet>
  )
}

/* ── Swap sheet (mid-session or preview) ───────────────────────────── */
function SwapSheet({ exerciseId, onPick, onClose }: {
  exerciseId: string; onPick: (id: string) => void; onClose: () => void
}) {
  const def = exercise(exerciseId)
  return (
    <Sheet onClose={onClose} label="Swap exercise">
      <h2 className="sheet-title">Swap {def.name}</h2>
      <p className="sheet-sub">Same muscle group — {MUSCLE_LABEL[def.muscle]}</p>
      <div>
        {alternatives(exerciseId).map(alt => (
          <button key={alt.id} className="row" onClick={() => { onPick(alt.id); onClose() }}>
            <div className="row-main">
              <div className="row-title">{alt.name}</div>
              <div className="row-sub">{alt.sets} × {alt.repRange[0]}–{alt.repRange[1]} · {alt.equipment}</div>
            </div>
            <div className="row-trail"><Icon name="chevron" size={18} /></div>
          </button>
        ))}
      </div>
    </Sheet>
  )
}

/* ── Confirm ───────────────────────────────────────────────────────── */
function Confirm({ title, sub, action, danger, onConfirm, onClose }: {
  title: string; sub: string; action: string; danger?: boolean; onConfirm: () => void; onClose: () => void
}) {
  return (
    <Sheet onClose={onClose} label={title}>
      <h2 className="sheet-title">{title}</h2>
      <p className="sheet-sub">{sub}</p>
      <button className={`btn btn-block ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={() => { onConfirm(); onClose() }}>
        {action}
      </button>
      <button className="btn btn-glass btn-block" style={{ marginTop: 10 }} onClick={onClose}>Cancel</button>
    </Sheet>
  )
}

/* ── Session summary (previewed before FINISH is dispatched) ───────── */
function SummarySheet({ plan, session, onClose, onConfirm }: {
  plan: Plan; session: Session; onClose: () => void; onConfirm: () => void
}) {
  const preview = applySession(plan, session)
  const doneSets = session.exercises.flatMap(l => l.sets.filter(s => s.done))
  const volume = doneSets.reduce((sum, s) => sum + s.weight * s.reps, 0)
  const mins = Math.max(1, Math.round((Date.now() - session.startedAt) / 60000))
  return (
    <Sheet onClose={onClose} label="Finish workout">
      <h2 className="sheet-title">{plan.days[session.dayIndex].name} done</h2>
      <p className="sheet-sub">Nice work. Here's the damage.</p>
      <div className="stat-grid">
        <div className="stat glass"><div className="v num">{mins}′</div><div className="k">duration</div></div>
        <div className="stat glass"><div className="v num">{doneSets.length}</div><div className="k">sets</div></div>
        <div className="stat glass"><div className="v num">{fmtKg(Math.round(volume))}</div><div className="k">kg volume</div></div>
      </div>
      {preview.levelUps.length > 0 && (
        <>
          <div className="section-label" style={{ marginTop: 4 }}>Level ups — next session</div>
          <div className="glass" style={{ borderRadius: 'var(--r-md)', padding: '2px 14px' }}>
            {preview.levelUps.map(id => {
              const before = plan.days[session.dayIndex].exercises.find(pe => pe.exerciseId === id)
              const after = preview.plan.days[session.dayIndex].exercises.find(pe => pe.exerciseId === id)
              const bw = exercise(id).equipment === 'bodyweight'
              return (
                <div key={id} className="row">
                  <div className="row-main"><div className="row-title">{exercise(id).name}</div></div>
                  <div className="row-trail">
                    <span className="badge badge-up"><Icon name="up" size={12} />{weightLabel(before?.weight ?? 0, bw)} → {weightLabel(after?.weight ?? 0, bw)} kg</span>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
      <button className="btn btn-primary btn-block" style={{ marginTop: 16 }} onClick={onConfirm}>
        Save workout
      </button>
      <button className="btn btn-glass btn-block" style={{ marginTop: 10 }} onClick={onClose}>Keep training</button>
    </Sheet>
  )
}

/* ── Set row ───────────────────────────────────────────────────────── */
function SetRow({ log, exIndex, setIndex, onWeightTap }: {
  log: ExerciseLog; exIndex: number; setIndex: number; onWeightTap: () => void
}) {
  const dispatch = useDispatch()
  const set = log.sets[setIndex]
  const bw = exercise(log.exerciseId).equipment === 'bodyweight'
  return (
    <div className="set-row" data-done={set.done}>
      <div className="set-idx">{setIndex + 1}</div>
      <button className="set-w" onClick={onWeightTap} disabled={set.done} aria-label={`Weight set ${setIndex + 1}`}>
        {weightLabel(set.weight, bw)}<small>kg</small>
      </button>
      <Stepper
        value={set.reps}
        onChange={reps => dispatch({ type: 'UPDATE_SET', exIndex, setIndex, patch: { reps } })}
        step={1}
        min={0}
        max={50}
      />
      <button
        className="check"
        data-on={set.done}
        aria-label={set.done ? 'Undo set' : 'Complete set'}
        onClick={() => { primeAudio(); dispatch({ type: 'TOGGLE_SET', exIndex, setIndex }) }}
      >
        <Icon name="check" size={22} />
      </button>
    </div>
  )
}

/* ── Active session ────────────────────────────────────────────────── */
function ActiveSession({ plan, session }: { plan: Plan; session: Session }) {
  const dispatch = useDispatch()
  const firstOpen = session.exercises.findIndex(l => !l.sets.every(s => s.done))
  const [open, setOpen] = useState(firstOpen === -1 ? 0 : firstOpen)
  const [weightPick, setWeightPick] = useState<{ exIndex: number; setIndex: number } | null>(null)
  const [swapPick, setSwapPick] = useState<number | null>(null)
  const [showSummary, setShowSummary] = useState(false)
  const [showDiscard, setShowDiscard] = useState(false)

  // auto-advance the accordion as exercises complete
  useEffect(() => {
    const next = session.exercises.findIndex(l => !l.sets.every(s => s.done))
    if (next !== -1) setOpen(next)
  }, [session.exercises.map(l => l.sets.every(s => s.done)).join(',')])

  const anyDone = session.exercises.some(l => l.sets.some(s => s.done))
  const allDone = session.exercises.every(l => l.sets.every(s => s.done))

  return (
    <>
      <div>
        {session.exercises.map((log, exIndex) => {
          const def = exercise(log.exerciseId)
          const doneCount = log.sets.filter(s => s.done).length
          const up = leveledUp(log)
          const bw = def.equipment === 'bodyweight'
          const warmup = exIndex === 0 ? warmupScheme(log.exerciseId, log.target.weight) : []
          const isOpen = open === exIndex
          return (
            <section key={`${log.exerciseId}-${exIndex}`} className="ex-card glass card" data-open={isOpen} style={{ padding: 0 }}>
              <button className="ex-head" onClick={() => setOpen(isOpen ? -1 : exIndex)} aria-expanded={isOpen}>
                <ProgressRing value={doneCount / log.sets.length} />
                <div className="ex-titles">
                  <div className="ex-name">{def.name}</div>
                  <div className="ex-meta num">
                    {log.sets.length} × {log.target.repRange[0]}–{log.target.repRange[1]} · {weightLabel(log.target.weight, bw)} kg
                  </div>
                </div>
                <div className="ex-state">
                  {up && <span className="badge badge-up"><Icon name="up" size={12} />Level up</span>}
                  {doneCount === 0 && (
                    <span
                      className="icon-btn"
                      role="button"
                      tabIndex={0}
                      aria-label="Swap exercise"
                      onClick={e => { e.stopPropagation(); setSwapPick(exIndex) }}
                      onKeyDown={e => { if (e.key === 'Enter') { e.stopPropagation(); setSwapPick(exIndex) } }}
                    >
                      <Icon name="swap" size={18} />
                    </span>
                  )}
                </div>
              </button>
              {isOpen && (
                <div className="ex-body">
                  {warmup.length > 0 && (
                    <div className="warmup">
                      <Icon name="flame" size={16} />
                      <span>
                        Warm-up: {warmup.map(w => <span key={w.weight} className="num">{fmtKg(w.weight)}×{w.reps}&ensp;</span>)}
                      </span>
                    </div>
                  )}
                  {log.sets.map((_, setIndex) => (
                    <SetRow
                      key={setIndex}
                      log={log}
                      exIndex={exIndex}
                      setIndex={setIndex}
                      onWeightTap={() => setWeightPick({ exIndex, setIndex })}
                    />
                  ))}
                </div>
              )}
            </section>
          )
        })}
      </div>

      <div style={{ marginTop: 20, display: 'grid', gap: 10 }}>
        <button className={`btn btn-block ${allDone ? 'btn-primary' : 'btn-glass'}`} disabled={!anyDone} onClick={() => setShowSummary(true)}>
          Finish workout
        </button>
        <button className="btn btn-sm" style={{ color: 'var(--red)', justifySelf: 'center' }} onClick={() => setShowDiscard(true)}>
          Discard workout
        </button>
      </div>

      {weightPick && (
        <WeightSheet
          log={session.exercises[weightPick.exIndex]}
          exIndex={weightPick.exIndex}
          setIndex={weightPick.setIndex}
          onClose={() => setWeightPick(null)}
        />
      )}
      {swapPick !== null && (
        <SwapSheet
          exerciseId={session.exercises[swapPick].exerciseId}
          onPick={id => {
            dispatch({ type: 'SWAP_SESSION_EXERCISE', exIndex: swapPick, exerciseId: id })
            toast(`Swapped to ${exercise(id).name}`)
          }}
          onClose={() => setSwapPick(null)}
        />
      )}
      {showSummary && (
        <SummarySheet
          plan={plan}
          session={session}
          onClose={() => setShowSummary(false)}
          onConfirm={() => {
            setShowSummary(false)
            dispatch({ type: 'FINISH_SESSION' })
            toast('Workout saved')
          }}
        />
      )}
      {showDiscard && (
        <Confirm
          title="Discard workout?"
          sub="Logged sets from this session will be lost. Your plan stays untouched."
          action="Discard workout"
          danger
          onConfirm={() => dispatch({ type: 'CANCEL_SESSION' })}
          onClose={() => setShowDiscard(false)}
        />
      )}
    </>
  )
}

/* ── Day preview (before starting) ─────────────────────────────────── */
function DayPreview({ plan, dayIndex }: { plan: Plan; dayIndex: number }) {
  const { sessions, settings } = useStore()
  const dispatch = useDispatch()
  const day = plan.days[dayIndex]
  const done = dayDone(sessions, plan, dayIndex)
  const locked =
    settings.strictDayOrder && dayIndex > 0 && !done && !dayDone(sessions, plan, dayIndex - 1)

  return (
    <>
      <div className="glass card" style={{ padding: '4px 16px' }}>
        {day.exercises.map((pe, i) => {
          const def = exercise(pe.exerciseId)
          const stalled = isStalled(pe, sessions.filter(s => s.planId === plan.id))
          const bw = def.equipment === 'bodyweight'
          return (
            <div key={`${pe.exerciseId}-${i}`} className="row">
              <div className="row-main">
                <div className="row-title">{def.name}</div>
                <div className="row-sub num">
                  {pe.sets} × {pe.repRange[0]}–{pe.repRange[1]} · {weightLabel(pe.weight, bw)} kg
                </div>
              </div>
              <div className="row-trail">
                {stalled && (
                  <button
                    className="badge badge-stall"
                    onClick={() => {
                      dispatch({ type: 'DELOAD_EXERCISE', planId: plan.id, dayIndex, exIndex: i })
                      toast(`${def.name} deloaded −10%`)
                    }}
                  >
                    Stalled · deload −10%
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {done && (
        <div className="glass card" style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--green)' }}>
          <Icon name="check" size={20} />
          <span style={{ fontWeight: 600 }}>Completed this round</span>
        </div>
      )}

      <button
        className="btn btn-primary btn-block"
        style={{ marginTop: 16 }}
        disabled={locked}
        onClick={() => dispatch({ type: 'START_SESSION', dayIndex })}
      >
        {locked ? `Finish ${plan.days[dayIndex - 1].name} first` : done ? `Train ${day.name} again` : `Start ${day.name}`}
      </button>
    </>
  )
}

/* ── Screen ────────────────────────────────────────────────────────── */
export function Today({ goToPlans }: { goToPlans: () => void }) {
  const plan = useActivePlan()
  const { sessions, activeSession } = useStore()
  const [sel, setSel] = useState<number | null>(null)

  useEffect(() => setSel(null), [plan?.id])

  const firstOpenDay = useMemo(() => {
    if (!plan) return 0
    const idx = plan.days.findIndex((_, i) => !dayDone(sessions, plan, i))
    return idx === -1 ? 0 : idx
  }, [plan, sessions])

  if (!plan) {
    return (
      <div className="screen">
        <div className="empty">
          <div className="glyph glass"><Icon name="dumbbell" size={34} /></div>
          <h2>No plan yet</h2>
          <p>Create a training plan and FORGE will handle the progression from there.</p>
          <button className="btn btn-primary" onClick={goToPlans}>Create a plan</button>
        </div>
      </div>
    )
  }

  const di = activeSession ? activeSession.dayIndex : (sel ?? firstOpenDay)
  const day = plan.days[di]
  const sessionCount = sessions.filter(s => s.planId === plan.id).length

  return (
    <div className="screen">
      <header className="screen-head">
        <div className="eyebrow">{plan.name} · Round {plan.round + 1}</div>
        <h1 className="large-title">{activeSession ? day.name : 'Today'}</h1>
        <div className="sub">{activeSession ? 'Session in progress' : `${day.focus} · ${sessionCount} sessions logged`}</div>
      </header>

      <div className="day-row" role="tablist" aria-label="Training days">
        {plan.days.map((d, i) => {
          const done = dayDone(sessions, plan, i)
          const active = i === di
          const partial = activeSession?.dayIndex === i
            ? activeSession.exercises.flatMap(l => l.sets).filter(s => s.done).length /
              Math.max(1, activeSession.exercises.flatMap(l => l.sets).length)
            : done ? 1 : 0
          return (
            <button
              key={d.name}
              role="tab"
              aria-selected={active}
              className="day-chip"
              data-active={active}
              data-done={done}
              disabled={!!activeSession && !active}
              onClick={() => setSel(i)}
            >
              <span className="fill" style={{ height: `${partial * 100}%` }} />
              <span className="d">{i + 1}</span>
              <span className="s">{d.name.split(' ')[0]}</span>
            </button>
          )
        })}
      </div>

      {activeSession ? <ActiveSession plan={plan} session={activeSession} /> : <DayPreview plan={plan} dayIndex={di} />}
    </div>
  )
}
