import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

/* ── Icons (SF-Symbols-flavored strokes) ───────────────────────────── */
type IconName =
  | 'dumbbell' | 'plans' | 'chart' | 'gear' | 'plus' | 'check' | 'chevron'
  | 'swap' | 'close' | 'trash' | 'flame' | 'back' | 'timer' | 'up'

const PATHS: Record<IconName, ReactNode> = {
  dumbbell: (
    <>
      <path d="M7.5 8v8M4.5 9.5v5M16.5 8v8M19.5 9.5v5M7.5 12h9" />
    </>
  ),
  plans: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="M8.5 9.5h7M8.5 14.5h4.5" />
    </>
  ),
  chart: <path d="M4 19h16M7 15.5v-4M12 15.5V7M17 15.5v-6.5" />,
  gear: (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 3.8v2.4M12 17.8v2.4M20.2 12h-2.4M6.2 12H3.8M17.8 6.2l-1.7 1.7M7.9 16.1l-1.7 1.7M17.8 17.8l-1.7-1.7M7.9 7.9L6.2 6.2" />
    </>
  ),
  plus: <path d="M12 5.5v13M5.5 12h13" />,
  check: <path d="M5.5 12.5l4.2 4.2 8.8-9.4" />,
  chevron: <path d="M9.5 6.5l5.5 5.5-5.5 5.5" />,
  swap: <path d="M7 8.5h10.5l-3-3M17 15.5H6.5l3 3" />,
  close: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  trash: (
    <>
      <path d="M5.5 7.5h13M9.5 7V5.4A1.4 1.4 0 0 1 10.9 4h2.2a1.4 1.4 0 0 1 1.4 1.4V7" />
      <path d="M7.2 7.5l.7 11a1.6 1.6 0 0 0 1.6 1.5h5a1.6 1.6 0 0 0 1.6-1.5l.7-11" />
    </>
  ),
  flame: <path d="M12 4.5c1 2.6 4.6 4.3 4.6 8.1a4.6 4.6 0 0 1-9.2 0c0-1.6.7-2.7 1.5-3.7.2 1 .8 1.8 1.6 2.1-.4-2.3.3-4.8 1.5-6.5z" />,
  back: <path d="M14.5 6.5L9 12l5.5 5.5" />,
  timer: (
    <>
      <circle cx="12" cy="13" r="7" />
      <path d="M12 10v3.4l2.3 1.4M10 3.5h4" />
    </>
  ),
  up: <path d="M12 18V6.5M6.5 12L12 6.5 17.5 12" />,
}

export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  )
}

/* ── Weight formatting ─────────────────────────────────────────────── */
export const fmtKg = (w: number): string =>
  (Math.round(w * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 })

export const weightLabel = (w: number, bodyweight: boolean): string =>
  bodyweight ? (w > 0 ? `BW +${fmtKg(w)}` : 'BW') : fmtKg(w)

/* ── Sheet ─────────────────────────────────────────────────────────── */
let sheetCount = 0
export function Sheet({ onClose, children, label }: { onClose: () => void; children: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    sheetCount += 1
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      sheetCount -= 1
      if (sheetCount <= 0) document.body.style.overflow = ''
    }
  }, [onClose])
  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label} ref={ref}>
        <div className="grabber" />
        {children}
      </div>
    </div>
  )
}

/* ── Segmented ─────────────────────────────────────────────────────── */
export function Segmented<T extends string | number>({ options, value, onChange }: {
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div className="seg" role="tablist">
      {options.map(o => (
        <button key={String(o.value)} role="tab" aria-selected={o.value === value} data-on={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/* ── Stepper ───────────────────────────────────────────────────────── */
export function Stepper({ value, onChange, step, min = 0, max = 999, format, unit }: {
  value: number
  onChange: (v: number) => void
  step: number
  min?: number
  max?: number
  format?: (v: number) => string
  unit?: string
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v * 100) / 100))
  return (
    <div className="stepper">
      <button className="step-btn" aria-label="Decrease" disabled={value <= min} onClick={() => onChange(clamp(value - step))}>−</button>
      <span className="step-val">
        {format ? format(value) : value}
        {unit && <small>{unit}</small>}
      </span>
      <button className="step-btn" aria-label="Increase" disabled={value >= max} onClick={() => onChange(clamp(value + step))}>+</button>
    </div>
  )
}

/* ── Progress ring ─────────────────────────────────────────────────── */
export function ProgressRing({ value, size = 30 }: { value: number; size?: number }) {
  const r = size / 2 - 3
  const c = 2 * Math.PI * r
  return (
    <svg className="ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle className="track" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="3" />
      <circle
        className="val" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="3"
        strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, value))}
        style={value >= 1 ? { stroke: 'var(--green)' } : undefined}
      />
    </svg>
  )
}

/* ── Switch ────────────────────────────────────────────────────────── */
export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button className="switch" role="switch" aria-checked={on} aria-label={label} data-on={on} onClick={() => onChange(!on)} />
}

/* ── Toast ─────────────────────────────────────────────────────────── */
export function toast(message: string) {
  window.dispatchEvent(new CustomEvent('forge:toast', { detail: message }))
}

export function ToastHost() {
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    const on = (e: Event) => {
      setMsg((e as CustomEvent<string>).detail)
      clearTimeout(t)
      t = setTimeout(() => setMsg(null), 2400)
    }
    window.addEventListener('forge:toast', on)
    return () => {
      window.removeEventListener('forge:toast', on)
      clearTimeout(t)
    }
  }, [])
  if (!msg) return null
  return (
    <div className="toast-wrap" aria-live="polite">
      <div className="toast glass">{msg}</div>
    </div>
  )
}
