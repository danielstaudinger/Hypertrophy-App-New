/**
 * FORGE v1 stored its plan in localStorage under `forge_*` keys on the same
 * origin (danielstaudinger.github.io). localStorage is scoped per origin, not
 * per path — so v2 can read those keys directly and seed new plans with the
 * old week-1 working weights. The v1 schema drifted across versions, so this
 * walks any JSON it finds and collects { exercise name → weight } pairs,
 * keeping the first (≈ week 1) occurrence per name.
 */
import { EXERCISES } from '../domain/exercises'

export interface V1Weight { name: string; weight: number }

const isWeight = (v: unknown): v is number =>
  typeof v === 'number' && isFinite(v) && v > 0 && v <= 500

function collect(node: unknown, out: Map<string, number>): void {
  if (Array.isArray(node)) {
    for (const item of node) collect(item, out)
    return
  }
  if (!node || typeof node !== 'object') return
  const obj = node as Record<string, unknown>
  const name = [obj.name, obj.exercise, obj.exName, obj.ex]
    .find((v): v is string => typeof v === 'string' && v.length > 2 && v.length < 60)
  const weight = [obj.weight, obj.w, obj.kg, obj.baseWeight, obj.startWeight].find(isWeight)
  if (name && weight !== undefined && !out.has(name)) out.set(name, weight)
  for (const value of Object.values(obj)) collect(value, out)
}

/** All week-1-ish weights found in old FORGE data on this origin. */
export function scanV1(): V1Weight[] {
  const found = new Map<string, number>()
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key || !key.startsWith('forge_')) continue
      const raw = localStorage.getItem(key)
      if (!raw) continue
      try {
        collect(JSON.parse(raw), found)
      } catch {
        /* not JSON — skip */
      }
    }
  } catch {
    /* storage unavailable */
  }
  return [...found.entries()].map(([name, weight]) => ({ name, weight }))
}

const normalize = (s: string): string => s.toLowerCase().replace(/[^a-z]/g, '')

/** Fuzzy-map v1 names onto the v2 library: exact normalized match first,
 *  then containment either way. Returns { exerciseId → weight }. */
export function matchToLibrary(weights: V1Weight[]): Record<string, number> {
  const result: Record<string, number> = {}
  for (const { name, weight } of weights) {
    const n = normalize(name)
    if (!n) continue
    const hit =
      EXERCISES.find(e => normalize(e.name) === n) ??
      EXERCISES.find(e => normalize(e.name).includes(n) || n.includes(normalize(e.name)))
    if (hit && result[hit.id] === undefined) result[hit.id] = weight
  }
  return result
}
