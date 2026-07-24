import type { Gender, Plan, PlanDay, PlanExercise, SplitId } from './types'
import { exercise } from './exercises'
import { uid } from './types'

/** A slot names its default pick; `female` overrides where anatomy or common
 *  preference differs (glute emphasis on lower days). Order = session order. */
interface Slot { pick: string; female?: string }
interface DayTemplate { name: string; focus: string; slots: Slot[] }

const s = (pick: string, female?: string): Slot => ({ pick, female })

const PPL_PUSH_A: DayTemplate = { name: 'Push A', focus: 'Chest · Shoulders · Triceps', slots: [
  s('bench'), s('incline-db'), s('db-press'), s('lateral'), s('pushdown'), s('oh-ext'),
] }
const PPL_PULL_A: DayTemplate = { name: 'Pull A', focus: 'Back · Rear Delts · Biceps', slots: [
  s('deadlift'), s('pulldown'), s('cable-row'), s('reverse-fly'), s('ez-curl'), s('hammer'),
] }
const PPL_LEGS_A: DayTemplate = { name: 'Legs A', focus: 'Quads · Hamstrings · Calves', slots: [
  s('squat'), s('rdl', 'hip-thrust'), s('leg-press'), s('seated-curl'), s('standing-calf'), s('cable-crunch'),
] }
const PPL_PUSH_B: DayTemplate = { name: 'Push B', focus: 'Shoulders · Chest · Triceps', slots: [
  s('ohp'), s('chest-press'), s('cable-fly'), s('cable-lateral'), s('skull'), s('dips', 'pushdown'),
] }
const PPL_PULL_B: DayTemplate = { name: 'Pull B', focus: 'Back · Rear Delts · Biceps', slots: [
  s('bb-row'), s('pullup', 'pulldown'), s('cable-row'), s('face-pull'), s('db-curl'), s('cable-curl'),
] }
const PPL_LEGS_B: DayTemplate = { name: 'Legs B', focus: 'Glutes · Quads · Calves', slots: [
  s('hack', 'hip-thrust'), s('hip-thrust', 'bulgarian'), s('bulgarian', 'abduction'), s('lying-curl'), s('leg-ext', 'kickback'), s('seated-calf'),
] }

const UL_UPPER_A: DayTemplate = { name: 'Upper A', focus: 'Chest · Back · Arms', slots: [
  s('bench'), s('bb-row'), s('pulldown'), s('lateral'), s('ez-curl'), s('pushdown'),
] }
const UL_LOWER_A: DayTemplate = { name: 'Lower A', focus: 'Quads · Hamstrings · Calves', slots: [
  s('squat'), s('rdl'), s('leg-ext', 'abduction'), s('seated-curl'), s('standing-calf'), s('cable-crunch'),
] }
const UL_UPPER_B: DayTemplate = { name: 'Upper B', focus: 'Shoulders · Back · Arms', slots: [
  s('ohp'), s('pullup', 'pulldown'), s('incline-db'), s('cable-row'), s('hammer'), s('oh-ext'),
] }
const UL_LOWER_B: DayTemplate = { name: 'Lower B', focus: 'Glutes · Quads · Calves', slots: [
  s('hack', 'hip-thrust'), s('leg-press'), s('lying-curl'), s('bulgarian', 'kickback'), s('seated-calf'), s('leg-raise'),
] }

const FB_A: DayTemplate = { name: 'Full Body A', focus: 'Squat · Press · Pull', slots: [
  s('squat'), s('bench'), s('pulldown'), s('lateral'), s('ez-curl'),
] }
const FB_B: DayTemplate = { name: 'Full Body B', focus: 'Hinge · Press · Row', slots: [
  s('rdl', 'hip-thrust'), s('ohp'), s('bb-row'), s('pushdown'), s('standing-calf'),
] }
const FB_C: DayTemplate = { name: 'Full Body C', focus: 'Legs · Press · Pull', slots: [
  s('leg-press', 'hip-thrust'), s('incline-db'), s('pullup', 'cable-row'), s('reverse-fly'), s('cable-crunch'),
] }
const FB_D: DayTemplate = { name: 'Full Body D', focus: 'Legs · Chest · Back', slots: [
  s('hack', 'bulgarian'), s('chest-press'), s('cable-row'), s('hammer'), s('seated-calf'),
] }

export interface SplitInfo {
  id: SplitId
  name: string
  tagline: string
  frequencies: number[]
  days: (daysPerWeek: number) => DayTemplate[]
}

export const SPLITS: SplitInfo[] = [
  {
    id: 'ppl', name: 'Push · Pull · Legs', tagline: 'Two passes per week at 6 days, one at 3.',
    frequencies: [3, 6],
    days: n => (n === 6
      ? [PPL_PUSH_A, PPL_PULL_A, PPL_LEGS_A, PPL_PUSH_B, PPL_PULL_B, PPL_LEGS_B]
      : [PPL_PUSH_A, PPL_PULL_A, PPL_LEGS_A]),
  },
  {
    id: 'ul', name: 'Upper · Lower', tagline: 'Balanced frequency, big compound focus.',
    frequencies: [2, 4],
    days: n => (n === 4
      ? [UL_UPPER_A, UL_LOWER_A, UL_UPPER_B, UL_LOWER_B]
      : [UL_UPPER_A, UL_LOWER_A]),
  },
  {
    id: 'fb', name: 'Full Body', tagline: 'Every muscle, every session. 2–4 days.',
    frequencies: [2, 3, 4],
    days: n => [FB_A, FB_B, FB_C, FB_D].slice(0, n),
  },
]

export const splitInfo = (id: SplitId): SplitInfo => SPLITS.find(x => x.id === id)!

/** Resolve template slots for a gender into concrete exercise ids. */
export function resolveDays(split: SplitId, daysPerWeek: number, gender: Gender): { name: string; focus: string; exerciseIds: string[] }[] {
  return splitInfo(split).days(daysPerWeek).map(d => ({
    name: d.name,
    focus: d.focus,
    exerciseIds: d.slots.map(slot => (gender === 'female' && slot.female ? slot.female : slot.pick)),
  }))
}

/** Every distinct exercise a plan draft will contain — used by the
 *  starting-weights wizard step. */
export function draftExerciseIds(split: SplitId, daysPerWeek: number, gender: Gender): string[] {
  const seen = new Set<string>()
  for (const day of resolveDays(split, daysPerWeek, gender)) day.exerciseIds.forEach(id => seen.add(id))
  return [...seen]
}

export function buildPlan(opts: {
  name: string; owner: string; gender: Gender; split: SplitId; daysPerWeek: number
  /** starting working weights by exercise id (from wizard / v1 import) */
  weights: Record<string, number>
}): Plan {
  const days: PlanDay[] = resolveDays(opts.split, opts.daysPerWeek, opts.gender).map(d => ({
    name: d.name,
    focus: d.focus,
    exercises: d.exerciseIds.map((id): PlanExercise => {
      const def = exercise(id)
      return {
        exerciseId: id,
        sets: def.sets,
        repRange: [...def.repRange],
        weight: opts.weights[id] ?? def.base[opts.gender],
        increment: def.increment,
      }
    }),
  }))
  return {
    id: uid(), name: opts.name, owner: opts.owner, gender: opts.gender,
    split: opts.split, daysPerWeek: opts.daysPerWeek, days,
    createdAt: Date.now(), round: 0,
  }
}
