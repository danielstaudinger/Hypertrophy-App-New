import { describe, expect, it } from 'vitest'
import { buildPlan } from './templates'
import {
  applySession, deloadWeight, epley1RM, isStalled, leveledUp,
  platesPerSide, startSession, warmupScheme,
} from './progression'
import type { Session } from './types'

const plan = () =>
  buildPlan({ name: 'Test', owner: 'Me', gender: 'male', split: 'ppl', daysPerWeek: 3, weights: { bench: 80 } })

const completeAll = (session: Session, reps: number): Session => ({
  ...session,
  exercises: session.exercises.map(log => ({
    ...log,
    sets: log.sets.map(s => ({ ...s, reps, done: true })),
  })),
})

describe('double progression', () => {
  it('seeds sessions from the plan working weight at the bottom of the range', () => {
    const p = plan()
    const s = startSession(p, 0)
    const bench = s.exercises[0]
    expect(bench.exerciseId).toBe('bench')
    expect(bench.target.weight).toBe(80)
    expect(bench.sets).toHaveLength(3)
    expect(bench.sets[0].reps).toBe(6) // low end of 6–10
  })

  it('levels up only when every set hits the top of the range', () => {
    const p = plan()
    const s = startSession(p, 0)
    const atTop = completeAll(s, 10)
    expect(leveledUp(atTop.exercises[0])).toBe(true)

    const oneShort = {
      ...atTop,
      exercises: atTop.exercises.map((log, i) =>
        i === 0 ? { ...log, sets: log.sets.map((st, si) => (si === 2 ? { ...st, reps: 9 } : st)) } : log,
      ),
    }
    expect(leveledUp(oneShort.exercises[0])).toBe(false)
  })

  it('applies the increment on level-up and resets nothing else', () => {
    const p = plan()
    const s = completeAll(startSession(p, 0), 12)
    const { plan: next, levelUps } = applySession(p, s)
    expect(levelUps).toContain('bench')
    expect(next.days[0].exercises[0].weight).toBe(82.5) // 80 + 2.5
    expect(next.round).toBe(0) // day 0 of 3 — round not advanced
  })

  it('advances the round when the last day finishes', () => {
    const p = plan()
    const s = completeAll(startSession(p, p.days.length - 1), 1)
    const { plan: next } = applySession(p, s)
    expect(next.round).toBe(1)
  })

  it('does not level up when a set was done below target weight', () => {
    const p = plan()
    const s = completeAll(startSession(p, 0), 10)
    const lighter = {
      ...s,
      exercises: s.exercises.map((log, i) =>
        i === 0 ? { ...log, sets: log.sets.map((st, si) => (si === 0 ? { ...st, weight: 77.5 } : st)) } : log,
      ),
    }
    expect(leveledUp(lighter.exercises[0])).toBe(false)
  })
})

describe('stall detection & deload', () => {
  it('flags a stall after two completed sessions at the same weight without rep progress', () => {
    const p = plan()
    const pe = p.days[0].exercises[0] // bench @ 80
    const s1 = { ...completeAll(startSession(p, 0), 8), finishedAt: 1, startedAt: 1 }
    const s2 = { ...completeAll(startSession(p, 0), 8), finishedAt: 2, startedAt: 2 }
    expect(isStalled(pe, [s1, s2])).toBe(true)
    const improving = { ...completeAll(startSession(p, 0), 9), finishedAt: 2, startedAt: 2 }
    expect(isStalled(pe, [s1, improving])).toBe(false)
  })

  it('deloads ~10% rounded to the increment, always at least one step down', () => {
    expect(deloadWeight({ exerciseId: 'bench', sets: 3, repRange: [6, 10], weight: 100, increment: 2.5 })).toBe(90)
    expect(deloadWeight({ exerciseId: 'squat', sets: 3, repRange: [6, 10], weight: 85, increment: 5 })).toBe(75)
    expect(deloadWeight({ exerciseId: 'lateral', sets: 3, repRange: [12, 15], weight: 8, increment: 2 })).toBe(6)
  })
})

describe('gym helpers', () => {
  it('computes plates per side for a 20 kg bar', () => {
    expect(platesPerSide(20)).toEqual([])
    expect(platesPerSide(100)).toEqual([25, 15])
    expect(platesPerSide(82.5)).toEqual([25, 5, 1.25])
    expect(platesPerSide(21)).toBeNull()
  })

  it('builds a ramping warm-up for heavy compounds only', () => {
    expect(warmupScheme('bench', 100).length).toBe(3)
    expect(warmupScheme('bench', 100)[0]).toEqual({ weight: 45, reps: 8 })
    expect(warmupScheme('lateral', 8)).toEqual([])
    expect(warmupScheme('pullup', 0)).toEqual([])
  })

  it('estimates 1RM with Epley', () => {
    expect(epley1RM(100, 1)).toBe(100)
    expect(epley1RM(100, 10)).toBeCloseTo(133.33, 1)
  })
})

describe('gender-aware templates', () => {
  it('prefers glute work on lower days for female plans', () => {
    const f = buildPlan({ name: 'F', owner: 'A', gender: 'female', split: 'ppl', daysPerWeek: 6, weights: {} })
    const legsB = f.days[5].exercises.map(pe => pe.exerciseId)
    expect(legsB).toContain('hip-thrust')
  })

  it('respects provided starting weights and falls back to gender base', () => {
    const p = buildPlan({ name: 'T', owner: 'Me', gender: 'female', split: 'fb', daysPerWeek: 2, weights: { squat: 42.5 } })
    const squat = p.days[0].exercises.find(pe => pe.exerciseId === 'squat')!
    const bench = p.days[0].exercises.find(pe => pe.exerciseId === 'bench')!
    expect(squat.weight).toBe(42.5)
    expect(bench.weight).toBe(27.5) // female base
  })
})
