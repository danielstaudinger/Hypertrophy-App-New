import { createContext, useContext, useEffect, useReducer } from 'react'
import type { Dispatch, ReactNode } from 'react'
import type { AppState, Plan, PlanExercise, Session, Settings } from '../domain/types'
import { applySession, deloadWeight, startSession } from '../domain/progression'
import { exercise } from '../domain/exercises'
import { initialState, load, save } from './storage'

export type Action =
  | { type: 'CREATE_PLAN'; plan: Plan }
  | { type: 'DELETE_PLAN'; planId: string }
  | { type: 'SET_ACTIVE_PLAN'; planId: string }
  | { type: 'UPDATE_PLAN_EXERCISE'; planId: string; dayIndex: number; exIndex: number; patch: Partial<PlanExercise> }
  | { type: 'SWAP_EXERCISE'; planId: string; dayIndex: number; exIndex: number; exerciseId: string; weight: number }
  | { type: 'DELOAD_EXERCISE'; planId: string; dayIndex: number; exIndex: number }
  | { type: 'START_SESSION'; dayIndex: number }
  | { type: 'CANCEL_SESSION' }
  | { type: 'SWAP_SESSION_EXERCISE'; exIndex: number; exerciseId: string }
  | { type: 'UPDATE_SET'; exIndex: number; setIndex: number; patch: { weight?: number; reps?: number } }
  | { type: 'SET_WEIGHT_CASCADE'; exIndex: number; setIndex: number; weight: number }
  | { type: 'TOGGLE_SET'; exIndex: number; setIndex: number }
  | { type: 'FINISH_SESSION' }
  | { type: 'DISMISS_TIMER' }
  | { type: 'EXTEND_TIMER'; seconds: number }
  | { type: 'SET_SETTINGS'; patch: Partial<Settings> }
  | { type: 'IMPORT_STATE'; state: AppState }
  | { type: 'RESET' }

const mapPlan = (state: AppState, planId: string, fn: (p: Plan) => Plan): AppState => ({
  ...state,
  plans: state.plans.map(p => (p.id === planId ? fn(p) : p)),
})

const mapPlanExercise = (
  state: AppState, planId: string, dayIndex: number, exIndex: number,
  fn: (pe: PlanExercise) => PlanExercise,
): AppState =>
  mapPlan(state, planId, plan => ({
    ...plan,
    days: plan.days.map((d, di) =>
      di === dayIndex
        ? { ...d, exercises: d.exercises.map((pe, ei) => (ei === exIndex ? fn(pe) : pe)) }
        : d,
    ),
  }))

const mapSession = (state: AppState, fn: (s: Session) => Session): AppState =>
  state.activeSession ? { ...state, activeSession: fn(state.activeSession) } : state

function reduce(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'CREATE_PLAN':
      return { ...state, plans: [...state.plans, action.plan], activePlanId: action.plan.id }

    case 'DELETE_PLAN': {
      const plans = state.plans.filter(p => p.id !== action.planId)
      return {
        ...state,
        plans,
        activePlanId: state.activePlanId === action.planId ? (plans[0]?.id ?? null) : state.activePlanId,
        activeSession: state.activeSession?.planId === action.planId ? null : state.activeSession,
      }
    }

    case 'SET_ACTIVE_PLAN':
      return { ...state, activePlanId: action.planId }

    case 'UPDATE_PLAN_EXERCISE':
      return mapPlanExercise(state, action.planId, action.dayIndex, action.exIndex, pe => ({ ...pe, ...action.patch }))

    case 'SWAP_EXERCISE':
      return mapPlanExercise(state, action.planId, action.dayIndex, action.exIndex, pe => {
        const def = exercise(action.exerciseId)
        return { ...pe, exerciseId: action.exerciseId, weight: action.weight, increment: def.increment, repRange: [...def.repRange] }
      })

    case 'DELOAD_EXERCISE':
      return mapPlanExercise(state, action.planId, action.dayIndex, action.exIndex, pe => ({ ...pe, weight: deloadWeight(pe) }))

    case 'START_SESSION': {
      const plan = state.plans.find(p => p.id === state.activePlanId)
      if (!plan) return state
      return { ...state, activeSession: startSession(plan, action.dayIndex), restTimer: null }
    }

    case 'CANCEL_SESSION':
      return { ...state, activeSession: null, restTimer: null }

    /** Machine taken? Swap mid-session (only while no set of it is logged).
     *  Updates both the running session log and the plan slot. */
    case 'SWAP_SESSION_EXERCISE': {
      const session = state.activeSession
      const plan = state.plans.find(p => p.id === session?.planId)
      if (!session || !plan) return state
      const log = session.exercises[action.exIndex]
      if (!log || log.sets.some(s => s.done)) return state
      const def = exercise(action.exerciseId)
      const existing = plan.days
        .flatMap(d => d.exercises)
        .find(pe => pe.exerciseId === action.exerciseId)
      const weight = existing?.weight ?? def.base[plan.gender]
      const swapped = mapSession(state, s => ({
        ...s,
        exercises: s.exercises.map((l, li) =>
          li === action.exIndex
            ? {
                exerciseId: action.exerciseId,
                target: { sets: def.sets, repRange: [...def.repRange] as [number, number], weight },
                sets: Array.from({ length: def.sets }, () => ({ weight, reps: def.repRange[0], done: false })),
              }
            : l,
        ),
      }))
      return mapPlanExercise(swapped, plan.id, session.dayIndex, action.exIndex, pe => ({
        ...pe,
        exerciseId: action.exerciseId,
        sets: def.sets,
        repRange: [...def.repRange] as [number, number],
        weight,
        increment: def.increment,
      }))
    }

    case 'UPDATE_SET':
      return mapSession(state, s => ({
        ...s,
        exercises: s.exercises.map((log, li) =>
          li === action.exIndex
            ? { ...log, sets: log.sets.map((set, si) => (si === action.setIndex ? { ...set, ...action.patch } : set)) }
            : log,
        ),
      }))

    /** v1 behavior Daniel relied on: changing the weight of a set cascades to
     *  every following (not-yet-done) set of the same exercise. */
    case 'SET_WEIGHT_CASCADE':
      return mapSession(state, s => ({
        ...s,
        exercises: s.exercises.map((log, li) =>
          li === action.exIndex
            ? {
                ...log,
                sets: log.sets.map((set, si) =>
                  si === action.setIndex || (si > action.setIndex && !set.done)
                    ? { ...set, weight: action.weight }
                    : set,
                ),
              }
            : log,
        ),
      }))

    case 'TOGGLE_SET': {
      const session = state.activeSession
      if (!session) return state
      const log = session.exercises[action.exIndex]
      const set = log?.sets[action.setIndex]
      if (!log || !set) return state
      const nowDone = !set.done
      const next = mapSession(state, s => ({
        ...s,
        exercises: s.exercises.map((l, li) =>
          li === action.exIndex
            ? { ...l, sets: l.sets.map((st, si) => (si === action.setIndex ? { ...st, done: nowDone } : st)) }
            : l,
        ),
      }))
      if (!nowDone) return { ...next, restTimer: null }
      const def = exercise(log.exerciseId)
      const isLastSet = log.sets.every((st, si) => (si === action.setIndex ? true : st.done))
      const isLastExercise = action.exIndex === session.exercises.length - 1
      if (isLastSet && isLastExercise) return { ...next, restTimer: null }
      const total = def.kind === 'compound' ? state.settings.restCompound : state.settings.restIsolation
      return { ...next, restTimer: { endsAt: Date.now() + total * 1000, total, label: def.name } }
    }

    case 'FINISH_SESSION': {
      const session = state.activeSession
      const plan = state.plans.find(p => p.id === session?.planId)
      if (!session || !plan) return state
      const { plan: nextPlan, levelUps } = applySession(plan, session)
      const finished: Session = { ...session, finishedAt: Date.now(), levelUps }
      return {
        ...mapPlan(state, plan.id, () => nextPlan),
        sessions: [...state.sessions, finished],
        activeSession: null,
        restTimer: null,
      }
    }

    case 'DISMISS_TIMER':
      return { ...state, restTimer: null }

    case 'EXTEND_TIMER':
      return state.restTimer
        ? {
            ...state,
            restTimer: {
              ...state.restTimer,
              endsAt: Math.max(Date.now(), state.restTimer.endsAt) + action.seconds * 1000,
              total: state.restTimer.total + action.seconds,
            },
          }
        : state

    case 'SET_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.patch } }

    case 'IMPORT_STATE':
      return action.state

    case 'RESET':
      return initialState()

    default:
      return state
  }
}

const StateCtx = createContext<AppState | null>(null)
const DispatchCtx = createContext<Dispatch<Action> | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reduce, undefined, load)
  useEffect(() => save(state), [state])
  useEffect(() => {
    const root = document.documentElement
    if (state.settings.theme === 'system') root.removeAttribute('data-theme')
    else root.setAttribute('data-theme', state.settings.theme)
  }, [state.settings.theme])
  return (
    <StateCtx.Provider value={state}>
      <DispatchCtx.Provider value={dispatch}>{children}</DispatchCtx.Provider>
    </StateCtx.Provider>
  )
}

export function useStore(): AppState {
  const ctx = useContext(StateCtx)
  if (!ctx) throw new Error('useStore outside provider')
  return ctx
}

export function useDispatch(): Dispatch<Action> {
  const ctx = useContext(DispatchCtx)
  if (!ctx) throw new Error('useDispatch outside provider')
  return ctx
}

export function useActivePlan(): Plan | null {
  const state = useStore()
  return state.plans.find(p => p.id === state.activePlanId) ?? null
}
