import { useMemo, useState } from 'react'
import type { Gender, Plan, SplitId } from '../domain/types'
import { exercise, MUSCLE_LABEL, alternatives } from '../domain/exercises'
import { buildPlan, draftExerciseIds, SPLITS, splitInfo } from '../domain/templates'
import { matchToLibrary, scanV1 } from '../data/importV1'
import { useDispatch, useStore } from '../data/store'
import { SettingsSheet } from './Settings'
import { Icon, Segmented, Sheet, Stepper, toast, weightLabel } from '../ui/components'

/* ── Plan detail: edit weights, swap exercises ─────────────────────── */
function PlanDetail({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const dispatch = useDispatch()
  const [di, setDi] = useState(0)
  const [swap, setSwap] = useState<number | null>(null)
  const day = plan.days[di]
  return (
    <Sheet onClose={onClose} label={plan.name}>
      <h2 className="sheet-title">{plan.name}</h2>
      <p className="sheet-sub">{splitInfo(plan.split).name} · {plan.daysPerWeek} days/week · Round {plan.round + 1}</p>
      <Segmented
        options={plan.days.map((_, i) => ({ value: i, label: String(i + 1) }))}
        value={di}
        onChange={setDi}
      />
      <div className="section-label">{day.name} — {day.focus}</div>
      <div>
        {day.exercises.map((pe, i) => {
          const def = exercise(pe.exerciseId)
          const bw = def.equipment === 'bodyweight'
          return (
            <div key={`${pe.exerciseId}-${i}`} className="row">
              <div className="row-main">
                <div className="row-title">{def.name}</div>
                <div className="row-sub num">{pe.sets} × {pe.repRange[0]}–{pe.repRange[1]} · +{pe.increment} kg steps</div>
              </div>
              <div className="row-trail">
                <Stepper
                  value={pe.weight}
                  onChange={weight => dispatch({ type: 'UPDATE_PLAN_EXERCISE', planId: plan.id, dayIndex: di, exIndex: i, patch: { weight } })}
                  step={pe.increment}
                  min={0}
                  max={500}
                  format={v => weightLabel(v, bw)}
                />
                <button className="icon-btn" aria-label={`Swap ${def.name}`} onClick={() => setSwap(i)}>
                  <Icon name="swap" size={18} />
                </button>
              </div>
            </div>
          )
        })}
      </div>
      {swap !== null && (
        <Sheet onClose={() => setSwap(null)} label="Swap exercise">
          <h2 className="sheet-title">Swap {exercise(day.exercises[swap].exerciseId).name}</h2>
          <p className="sheet-sub">Same muscle group — {MUSCLE_LABEL[exercise(day.exercises[swap].exerciseId).muscle]}</p>
          {alternatives(day.exercises[swap].exerciseId).map(alt => (
            <button
              key={alt.id}
              className="row"
              onClick={() => {
                const current = day.exercises[swap]
                const keepWeight = alt.equipment === exercise(current.exerciseId).equipment
                dispatch({
                  type: 'SWAP_EXERCISE',
                  planId: plan.id,
                  dayIndex: di,
                  exIndex: swap,
                  exerciseId: alt.id,
                  weight: keepWeight ? current.weight : alt.base[plan.gender],
                })
                setSwap(null)
                toast(`Swapped to ${alt.name}`)
              }}
            >
              <div className="row-main">
                <div className="row-title">{alt.name}</div>
                <div className="row-sub">{alt.sets} × {alt.repRange[0]}–{alt.repRange[1]} · {alt.equipment}</div>
              </div>
              <div className="row-trail"><Icon name="chevron" size={18} /></div>
            </button>
          ))}
        </Sheet>
      )}
    </Sheet>
  )
}

/* ── New plan wizard ───────────────────────────────────────────────── */
function Wizard({ onClose }: { onClose: () => void }) {
  const dispatch = useDispatch()
  const [step, setStep] = useState(0)
  const [split, setSplit] = useState<SplitId>('ppl')
  const [days, setDays] = useState(6)
  const [owner, setOwner] = useState('')
  const [gender, setGender] = useState<Gender>('male')
  const [name, setName] = useState('')
  const [weights, setWeights] = useState<Record<string, number>>({})

  const ids = useMemo(() => draftExerciseIds(split, days, gender), [split, days, gender])
  const v1 = useMemo(() => scanV1(), [])

  const effWeights = (id: string) => weights[id] ?? exercise(id).base[gender]
  const planName = name.trim() || `${splitInfo(split).name} · ${days} days`

  const next = () => setStep(s => s + 1)
  const importV1 = () => {
    const matched = matchToLibrary(v1)
    const applicable = Object.fromEntries(Object.entries(matched).filter(([id]) => ids.includes(id)))
    setWeights(w => ({ ...w, ...applicable }))
    const n = Object.keys(applicable).length
    toast(n > 0 ? `Imported ${n} weights from FORGE v1` : 'No matching exercises found')
  }

  return (
    <Sheet onClose={onClose} label="New plan">
      {step === 0 && (
        <>
          <h2 className="sheet-title">Pick a split</h2>
          <p className="sheet-sub">How you want to divide the week.</p>
          {SPLITS.map(s => (
            <button key={s.id} className="option-card glass" data-on={split === s.id} onClick={() => { setSplit(s.id); setDays(s.frequencies[s.frequencies.length - 1]) }}>
              <div className="row-main">
                <div className="row-title">{s.name}</div>
                <div className="row-sub">{s.tagline}</div>
              </div>
              {split === s.id && <span style={{ color: 'var(--accent)' }}><Icon name="check" size={20} /></span>}
            </button>
          ))}
          <button className="btn btn-primary btn-block" style={{ marginTop: 16 }} onClick={next}>Continue</button>
        </>
      )}

      {step === 1 && (
        <>
          <h2 className="sheet-title">Days per week</h2>
          <p className="sheet-sub">{splitInfo(split).name}</p>
          <Segmented
            options={splitInfo(split).frequencies.map(f => ({ value: f, label: `${f} days` }))}
            value={days}
            onChange={setDays}
          />
          <button className="btn btn-primary btn-block" style={{ marginTop: 20 }} onClick={next}>Continue</button>
        </>
      )}

      {step === 2 && (
        <>
          <h2 className="sheet-title">Who trains this?</h2>
          <p className="sheet-sub">Exercise selection adapts to the lifter.</p>
          <input
            className="field"
            placeholder="Name (optional — e.g. Daniel)"
            value={owner}
            onChange={e => setOwner(e.target.value)}
            maxLength={24}
          />
          <div style={{ height: 12 }} />
          <Segmented<Gender>
            options={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }]}
            value={gender}
            onChange={setGender}
          />
          <div style={{ height: 12 }} />
          <input
            className="field"
            placeholder={`Plan name — ${splitInfo(split).name} · ${days} days`}
            value={name}
            onChange={e => setName(e.target.value)}
            maxLength={32}
          />
          <button className="btn btn-primary btn-block" style={{ marginTop: 20 }} onClick={next}>Continue</button>
        </>
      )}

      {step === 3 && (
        <>
          <h2 className="sheet-title">Starting weights</h2>
          <p className="sheet-sub">Working weight for the first session — start a touch light, the engine climbs from here.</p>
          {v1.length > 0 && (
            <button className="btn btn-tint btn-block btn-sm" style={{ marginBottom: 8 }} onClick={importV1}>
              Import week-1 weights from FORGE v1
            </button>
          )}
          <div>
            {ids.map(id => {
              const def = exercise(id)
              const bw = def.equipment === 'bodyweight'
              return (
                <div key={id} className="row">
                  <div className="row-main">
                    <div className="row-title" style={{ fontSize: 'var(--fs-sub)' }}>{def.name}</div>
                    <div className="row-sub">{MUSCLE_LABEL[def.muscle]}</div>
                  </div>
                  <div className="row-trail">
                    <Stepper
                      value={effWeights(id)}
                      onChange={v => setWeights(w => ({ ...w, [id]: v }))}
                      step={def.increment}
                      min={0}
                      max={500}
                      format={v => weightLabel(v, bw)}
                    />
                  </div>
                </div>
              )
            })}
          </div>
          <button
            className="btn btn-primary btn-block"
            style={{ marginTop: 16 }}
            onClick={() => {
              const finalWeights = Object.fromEntries(ids.map(id => [id, effWeights(id)]))
              const plan = buildPlan({ name: planName, owner: owner.trim() || 'Me', gender, split, daysPerWeek: days, weights: finalWeights })
              dispatch({ type: 'CREATE_PLAN', plan })
              toast(`${planName} created`)
              onClose()
            }}
          >
            Create plan
          </button>
        </>
      )}

      <div className="dots" aria-hidden="true">
        {[0, 1, 2, 3].map(i => <i key={i} data-on={i === step} />)}
      </div>
    </Sheet>
  )
}

/* ── Screen ────────────────────────────────────────────────────────── */
export function Plans() {
  const { plans, activePlanId, sessions } = useStore()
  const dispatch = useDispatch()
  const [wizard, setWizard] = useState(false)
  const [detail, setDetail] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [showSettings, setShowSettings] = useState(false)

  const detailPlan = plans.find(p => p.id === detail)
  const deletePlan = plans.find(p => p.id === confirmDelete)

  return (
    <div className="screen">
      <header className="screen-head head-row">
        <div>
          <div className="eyebrow">Training</div>
          <h1 className="large-title">Plans</h1>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="icon-btn" style={{ width: 46, height: 46 }} aria-label="Settings" onClick={() => setShowSettings(true)}>
            <Icon name="gear" />
          </button>
          <button className="icon-btn" style={{ width: 46, height: 46 }} aria-label="New plan" onClick={() => setWizard(true)}>
            <Icon name="plus" />
          </button>
        </div>
      </header>

      {plans.length === 0 ? (
        <div className="empty">
          <div className="glyph glass"><Icon name="plans" size={32} /></div>
          <h2>Nothing here yet</h2>
          <p>Pick a split, set your starting weights, and FORGE builds the plan.</p>
          <button className="btn btn-primary" onClick={() => setWizard(true)}>New plan</button>
        </div>
      ) : (
        plans.map(plan => {
          const active = plan.id === activePlanId
          const count = sessions.filter(s => s.planId === plan.id).length
          return (
            <div
              key={plan.id}
              className="glass card"
              style={active ? { borderColor: 'var(--accent)', boxShadow: '0 0 0 1px var(--accent), var(--shadow-card)' } : undefined}
            >
              <button className="row" style={{ padding: '2px 0' }} onClick={() => setDetail(plan.id)}>
                <div className="row-main">
                  <div className="row-title" style={{ fontSize: 'var(--fs-head)' }}>{plan.name}</div>
                  <div className="row-sub">
                    {plan.owner !== 'Me' ? `${plan.owner} · ` : ''}
                    {splitInfo(plan.split).name} · Round {plan.round + 1} · {count} sessions
                  </div>
                </div>
                <div className="row-trail"><Icon name="chevron" size={18} /></div>
              </button>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                {active ? (
                  <span className="badge badge-up" style={{ alignSelf: 'center' }}>Active</span>
                ) : (
                  <button className="btn btn-tint btn-sm" onClick={() => dispatch({ type: 'SET_ACTIVE_PLAN', planId: plan.id })}>
                    Make active
                  </button>
                )}
                <button
                  className="icon-btn"
                  style={{ marginLeft: 'auto', color: 'var(--red)' }}
                  aria-label={`Delete ${plan.name}`}
                  onClick={() => setConfirmDelete(plan.id)}
                >
                  <Icon name="trash" size={18} />
                </button>
              </div>
            </div>
          )
        })
      )}

      {wizard && <Wizard onClose={() => setWizard(false)} />}
      {showSettings && <SettingsSheet onClose={() => setShowSettings(false)} />}
      {detailPlan && <PlanDetail plan={detailPlan} onClose={() => setDetail(null)} />}
      {deletePlan && (
        <Sheet onClose={() => setConfirmDelete(null)} label="Delete plan">
          <h2 className="sheet-title">Delete {deletePlan.name}?</h2>
          <p className="sheet-sub">The plan and its progression state go away. Logged sessions stay in your history.</p>
          <button
            className="btn btn-danger btn-block"
            onClick={() => {
              dispatch({ type: 'DELETE_PLAN', planId: deletePlan.id })
              setConfirmDelete(null)
              toast('Plan deleted')
            }}
          >
            Delete plan
          </button>
          <button className="btn btn-glass btn-block" style={{ marginTop: 10 }} onClick={() => setConfirmDelete(null)}>Cancel</button>
        </Sheet>
      )}
    </div>
  )
}
