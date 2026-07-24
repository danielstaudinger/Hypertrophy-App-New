import type { ExerciseLog, Plan, PlanExercise, Session } from './types'
import { exercise } from './exercises'
import { uid } from './types'

export const roundTo = (value: number, step: number): number =>
  Math.round(value / step) * step

/* ── Session lifecycle ─────────────────────────────────────────────── */

export function startSession(plan: Plan, dayIndex: number): Session {
  const day = plan.days[dayIndex]
  return {
    id: uid(),
    planId: plan.id,
    dayIndex,
    round: plan.round,
    startedAt: Date.now(),
    levelUps: [],
    exercises: day.exercises.map((pe): ExerciseLog => ({
      exerciseId: pe.exerciseId,
      target: { sets: pe.sets, repRange: [...pe.repRange], weight: pe.weight },
      sets: Array.from({ length: pe.sets }, () => ({
        weight: pe.weight,
        reps: pe.repRange[0],
        done: false,
      })),
    })),
  }
}

/** Double progression: an exercise levels up when every planned set is done
 *  at (or above) the target weight with reps at the top of the range. */
export function leveledUp(log: ExerciseLog): boolean {
  const top = log.target.repRange[1]
  return (
    log.sets.length > 0 &&
    log.sets.every(s => s.done && s.reps >= top && s.weight >= log.target.weight)
  )
}

/** Apply a finished session to the plan: bump weights for leveled-up
 *  exercises, advance the round counter when the last day completes. */
export function applySession(plan: Plan, session: Session): { plan: Plan; levelUps: string[] } {
  const levelUps = session.exercises.filter(leveledUp).map(l => l.exerciseId)
  const days = plan.days.map((day, di) => {
    if (di !== session.dayIndex) return day
    return {
      ...day,
      exercises: day.exercises.map(pe =>
        levelUps.includes(pe.exerciseId)
          ? { ...pe, weight: roundTo(pe.weight + pe.increment, 0.25) }
          : pe,
      ),
    }
  })
  const lastDay = session.dayIndex === plan.days.length - 1
  return { plan: { ...plan, days, round: lastDay ? plan.round + 1 : plan.round }, levelUps }
}

/* ── Stall detection & deload ──────────────────────────────────────── */

const totalReps = (log: ExerciseLog): number =>
  log.sets.filter(s => s.done).reduce((sum, s) => sum + s.reps, 0)

const fullyDone = (log: ExerciseLog): boolean =>
  log.sets.length > 0 && log.sets.every(s => s.done)

/** Stalled = the last two completed sessions of this exercise were both at the
 *  current working weight and total reps did not improve. */
export function isStalled(pe: PlanExercise, history: Session[]): boolean {
  const logs = history
    .filter(s => s.finishedAt)
    .sort((a, b) => a.startedAt - b.startedAt)
    .flatMap(s => s.exercises.filter(l => l.exerciseId === pe.exerciseId))
    .filter(fullyDone)
  if (logs.length < 2) return false
  const [prev, last] = logs.slice(-2)
  return (
    last.target.weight === pe.weight &&
    prev.target.weight === pe.weight &&
    totalReps(last) <= totalReps(prev)
  )
}

/** −10 % reset, rounded to the exercise increment. */
export function deloadWeight(pe: PlanExercise): number {
  const w = roundTo(pe.weight * 0.9, pe.increment)
  return Math.max(pe.increment, Math.min(w, pe.weight - pe.increment))
}

/* ── Gym helpers ───────────────────────────────────────────────────── */

export interface WarmupSet { weight: number; reps: number }

/** Ramping warm-up for the first heavy compound of the day. */
export function warmupScheme(exerciseId: string, workingWeight: number): WarmupSet[] {
  const def = exercise(exerciseId)
  if (def.kind !== 'compound' || def.equipment === 'bodyweight') return []
  if (workingWeight < 30) return []
  const steps: [number, number][] = workingWeight >= 50
    ? [[0.45, 8], [0.65, 5], [0.85, 2]]
    : [[0.5, 8], [0.75, 4]]
  return steps.map(([pct, reps]) => ({
    weight: Math.max(def.equipment === 'barbell' ? 20 : 2, roundTo(workingWeight * pct, 2.5)),
    reps,
  }))
}

const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25]

/** Plates per side for a 20 kg bar; null when the weight can't be loaded. */
export function platesPerSide(weight: number, bar = 20): number[] | null {
  if (weight <= bar) return weight === bar ? [] : null
  let side = (weight - bar) / 2
  const result: number[] = []
  for (const p of PLATES) {
    while (side >= p - 1e-9) {
      result.push(p)
      side -= p
    }
  }
  return side < 1e-9 ? result : null
}

export const epley1RM = (weight: number, reps: number): number =>
  reps <= 1 ? weight : weight * (1 + reps / 30)
