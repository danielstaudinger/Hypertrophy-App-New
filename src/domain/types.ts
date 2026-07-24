export type Equipment = 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight'
export type Muscle =
  | 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps'
  | 'quads' | 'hamstrings' | 'glutes' | 'calves' | 'abs'
export type SplitId = 'ppl' | 'ul' | 'fb'
export type Gender = 'male' | 'female'
export type Kind = 'compound' | 'isolation'

export interface ExerciseDef {
  id: string
  name: string
  muscle: Muscle
  equipment: Equipment
  kind: Kind
  /** default double-progression rep window [low, high] */
  repRange: [number, number]
  sets: number
  /** kg added on level-up */
  increment: number
  /** suggested starting weight, kg (0 = bodyweight) */
  base: { male: number; female: number }
}

/** Per-plan exercise state. `weight` is the current working weight — the
 *  single moving part of double progression. */
export interface PlanExercise {
  exerciseId: string
  sets: number
  repRange: [number, number]
  weight: number
  increment: number
}

export interface PlanDay {
  name: string
  focus: string
  exercises: PlanExercise[]
}

export interface Plan {
  id: string
  name: string
  owner: string
  gender: Gender
  split: SplitId
  daysPerWeek: number
  days: PlanDay[]
  createdAt: number
  /** completed passes through all days */
  round: number
}

export interface SetLog {
  weight: number
  reps: number
  done: boolean
}

export interface ExerciseLog {
  exerciseId: string
  target: { sets: number; repRange: [number, number]; weight: number }
  sets: SetLog[]
}

export interface Session {
  id: string
  planId: string
  dayIndex: number
  round: number
  startedAt: number
  finishedAt?: number
  exercises: ExerciseLog[]
  /** exerciseIds that leveled up when this session was finished */
  levelUps: string[]
}

export interface RestTimer {
  endsAt: number
  total: number
  label: string
}

export interface Settings {
  theme: 'system' | 'dark' | 'light'
  restCompound: number
  restIsolation: number
  sound: boolean
  strictDayOrder: boolean
}

export interface AppState {
  schemaVersion: number
  plans: Plan[]
  activePlanId: string | null
  sessions: Session[]
  activeSession: Session | null
  restTimer: RestTimer | null
  settings: Settings
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  restCompound: 150,
  restIsolation: 90,
  sound: true,
  strictDayOrder: true,
}

export const uid = (): string =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
