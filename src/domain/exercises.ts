import type { ExerciseDef } from './types'

const ex = (
  id: string, name: string, muscle: ExerciseDef['muscle'], equipment: ExerciseDef['equipment'],
  kind: ExerciseDef['kind'], repRange: [number, number], sets: number, increment: number,
  male: number, female: number,
): ExerciseDef => ({ id, name, muscle, equipment, kind, repRange, sets, increment, base: { male, female } })

export const EXERCISES: ExerciseDef[] = [
  // ── Chest ──────────────────────────────────────────────────────────
  ex('bench', 'Barbell Bench Press', 'chest', 'barbell', 'compound', [6, 10], 3, 2.5, 60, 27.5),
  ex('incline-db', 'Incline Dumbbell Press', 'chest', 'dumbbell', 'compound', [8, 12], 3, 2, 22, 10),
  ex('chest-press', 'Machine Chest Press', 'chest', 'machine', 'compound', [8, 12], 3, 5, 50, 25),
  ex('cable-fly', 'Cable Fly', 'chest', 'cable', 'isolation', [12, 15], 3, 2.5, 15, 7.5),
  ex('pec-deck', 'Pec Deck', 'chest', 'machine', 'isolation', [12, 15], 3, 5, 45, 25),
  ex('dips', 'Dips', 'chest', 'bodyweight', 'compound', [6, 10], 3, 2.5, 0, 0),
  // ── Back ───────────────────────────────────────────────────────────
  ex('deadlift', 'Deadlift', 'back', 'barbell', 'compound', [5, 8], 3, 5, 100, 50),
  ex('bb-row', 'Barbell Row', 'back', 'barbell', 'compound', [6, 10], 3, 2.5, 50, 25),
  ex('pulldown', 'Lat Pulldown', 'back', 'cable', 'compound', [8, 12], 3, 5, 50, 27.5),
  ex('cable-row', 'Seated Cable Row', 'back', 'cable', 'compound', [8, 12], 3, 5, 50, 27.5),
  ex('pullup', 'Pull-Up', 'back', 'bodyweight', 'compound', [5, 10], 3, 2.5, 0, 0),
  ex('reverse-fly', 'Reverse Pec Deck', 'shoulders', 'machine', 'isolation', [12, 15], 3, 5, 35, 20),
  ex('face-pull', 'Face Pull', 'shoulders', 'cable', 'isolation', [12, 15], 3, 2.5, 20, 10),
  // ── Shoulders ──────────────────────────────────────────────────────
  ex('ohp', 'Overhead Press', 'shoulders', 'barbell', 'compound', [6, 10], 3, 2.5, 35, 17.5),
  ex('db-press', 'Dumbbell Shoulder Press', 'shoulders', 'dumbbell', 'compound', [8, 12], 3, 2, 16, 8),
  ex('lateral', 'Dumbbell Lateral Raise', 'shoulders', 'dumbbell', 'isolation', [12, 15], 3, 2, 8, 5),
  ex('cable-lateral', 'Cable Lateral Raise', 'shoulders', 'cable', 'isolation', [12, 15], 3, 2.5, 7.5, 5),
  // ── Biceps ─────────────────────────────────────────────────────────
  ex('ez-curl', 'EZ-Bar Curl', 'biceps', 'barbell', 'isolation', [8, 12], 3, 2.5, 25, 12.5),
  ex('db-curl', 'Dumbbell Curl', 'biceps', 'dumbbell', 'isolation', [8, 12], 3, 2, 10, 5),
  ex('hammer', 'Hammer Curl', 'biceps', 'dumbbell', 'isolation', [8, 12], 3, 2, 10, 6),
  ex('cable-curl', 'Cable Curl', 'biceps', 'cable', 'isolation', [10, 15], 3, 2.5, 20, 10),
  ex('incline-curl', 'Incline Dumbbell Curl', 'biceps', 'dumbbell', 'isolation', [10, 15], 3, 2, 8, 5),
  // ── Triceps ────────────────────────────────────────────────────────
  ex('pushdown', 'Cable Pushdown', 'triceps', 'cable', 'isolation', [10, 15], 3, 2.5, 25, 12.5),
  ex('oh-ext', 'Overhead Cable Extension', 'triceps', 'cable', 'isolation', [10, 15], 3, 2.5, 20, 10),
  ex('skull', 'EZ-Bar Skull Crusher', 'triceps', 'barbell', 'isolation', [8, 12], 3, 2.5, 20, 10),
  // ── Quads ──────────────────────────────────────────────────────────
  ex('squat', 'Barbell Back Squat', 'quads', 'barbell', 'compound', [6, 10], 3, 5, 70, 35),
  ex('leg-press', 'Leg Press', 'quads', 'machine', 'compound', [8, 12], 3, 10, 120, 60),
  ex('hack', 'Hack Squat', 'quads', 'machine', 'compound', [8, 12], 3, 10, 60, 30),
  ex('leg-ext', 'Leg Extension', 'quads', 'machine', 'isolation', [12, 15], 3, 5, 40, 20),
  ex('bulgarian', 'Bulgarian Split Squat', 'quads', 'dumbbell', 'compound', [8, 12], 3, 2, 14, 8),
  // ── Hamstrings / Glutes ────────────────────────────────────────────
  ex('rdl', 'Romanian Deadlift', 'hamstrings', 'barbell', 'compound', [8, 12], 3, 5, 60, 35),
  ex('seated-curl', 'Seated Leg Curl', 'hamstrings', 'machine', 'isolation', [10, 15], 3, 5, 40, 25),
  ex('lying-curl', 'Lying Leg Curl', 'hamstrings', 'machine', 'isolation', [10, 15], 3, 5, 35, 20),
  ex('hip-thrust', 'Barbell Hip Thrust', 'glutes', 'barbell', 'compound', [8, 12], 3, 5, 80, 60),
  ex('kickback', 'Cable Glute Kickback', 'glutes', 'cable', 'isolation', [12, 15], 3, 2.5, 10, 10),
  ex('abduction', 'Hip Abduction Machine', 'glutes', 'machine', 'isolation', [12, 15], 3, 5, 35, 30),
  // ── Calves / Abs ───────────────────────────────────────────────────
  ex('standing-calf', 'Standing Calf Raise', 'calves', 'machine', 'isolation', [10, 15], 3, 5, 60, 40),
  ex('seated-calf', 'Seated Calf Raise', 'calves', 'machine', 'isolation', [12, 15], 3, 5, 40, 25),
  ex('cable-crunch', 'Cable Crunch', 'abs', 'cable', 'isolation', [10, 15], 3, 2.5, 25, 15),
  ex('leg-raise', 'Hanging Leg Raise', 'abs', 'bodyweight', 'isolation', [8, 12], 3, 2.5, 0, 0),
]

export const byId = new Map(EXERCISES.map(e => [e.id, e]))

export function exercise(id: string): ExerciseDef {
  const def = byId.get(id)
  if (!def) throw new Error(`Unknown exercise: ${id}`)
  return def
}

/** Alternatives for the swap sheet: same muscle group, different exercise. */
export function alternatives(id: string): ExerciseDef[] {
  const def = exercise(id)
  return EXERCISES.filter(e => e.muscle === def.muscle && e.id !== id)
}

export const MUSCLE_LABEL: Record<ExerciseDef['muscle'], string> = {
  chest: 'Chest', back: 'Back', shoulders: 'Shoulders', biceps: 'Biceps',
  triceps: 'Triceps', quads: 'Quads', hamstrings: 'Hamstrings',
  glutes: 'Glutes', calves: 'Calves', abs: 'Abs',
}
