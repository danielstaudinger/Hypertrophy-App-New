import type { AppState } from '../domain/types'
import { DEFAULT_SETTINGS } from '../domain/types'

const KEY = 'forge2.state'
export const SCHEMA_VERSION = 1

export const initialState = (): AppState => ({
  schemaVersion: SCHEMA_VERSION,
  plans: [],
  activePlanId: null,
  sessions: [],
  activeSession: null,
  restTimer: null,
  settings: { ...DEFAULT_SETTINGS },
})

/** Forward-only migrations. Add a step per schema bump — existing data is
 *  never wiped, only transformed. */
const MIGRATIONS: Record<number, (s: AppState) => AppState> = {
  // 1 → 2 would live here.
}

function migrate(raw: AppState): AppState {
  let state = raw
  let v = state.schemaVersion ?? 1
  while (v < SCHEMA_VERSION) {
    const step = MIGRATIONS[v]
    state = step ? step(state) : state
    v += 1
    state.schemaVersion = v
  }
  return {
    ...initialState(),
    ...state,
    settings: { ...DEFAULT_SETTINGS, ...state.settings },
    schemaVersion: SCHEMA_VERSION,
  }
}

export function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return initialState()
    return migrate(JSON.parse(raw) as AppState)
  } catch {
    return initialState()
  }
}

let saveTimer: ReturnType<typeof setTimeout> | undefined
export function save(state: AppState): void {
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* storage full or unavailable — keep running in memory */
    }
  }, 150)
}

/* ── Backup ────────────────────────────────────────────────────────── */

export function exportJSON(state: AppState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `forge-backup-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function parseImport(text: string): AppState | null {
  try {
    const data = JSON.parse(text)
    if (!data || !Array.isArray(data.plans)) return null
    return migrate(data as AppState)
  } catch {
    return null
  }
}
