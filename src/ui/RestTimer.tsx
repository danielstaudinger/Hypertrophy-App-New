import { useEffect, useState } from 'react'
import { useDispatch, useStore } from '../data/store'
import { Icon, ProgressRing } from './components'

let audioCtx: AudioContext | null = null

/** iOS unlocks WebAudio only inside a user gesture — call this from the
 *  set-check tap so the end-of-rest beep is audible later. */
export function primeAudio() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    audioCtx ??= new Ctx()
    if (audioCtx.state === 'suspended') void audioCtx.resume()
  } catch {
    /* audio unavailable */
  }
}

/** Two soft sine blips — no audio asset needed. */
function beep() {
  try {
    primeAudio()
    const ctx = audioCtx
    if (!ctx) return
    const play = (at: number, freq: number) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = freq
      osc.connect(gain)
      gain.connect(ctx.destination)
      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.exponentialRampToValueAtTime(0.22, at + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.5)
      osc.start(at)
      osc.stop(at + 0.55)
    }
    play(ctx.currentTime, 880)
    play(ctx.currentTime + 0.28, 1174.66)
  } catch {
    /* audio unavailable */
  }
}

/** Anchored to wall-clock timestamps, so it stays correct after the phone
 *  locks — the interval only repaints, it never counts. */
export function RestTimerCapsule() {
  const { restTimer, settings } = useStore()
  const dispatch = useDispatch()
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!restTimer) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [restTimer])

  const remaining = restTimer ? Math.ceil((restTimer.endsAt - now) / 1000) : 0
  const over = restTimer !== null && remaining <= 0

  useEffect(() => {
    if (!over) return
    if (settings.sound) beep()
    if (navigator.vibrate) navigator.vibrate([120, 80, 120])
    const t = setTimeout(() => dispatch({ type: 'DISMISS_TIMER' }), 3200)
    return () => clearTimeout(t)
  }, [over, settings.sound, dispatch])

  if (!restTimer) return null

  const mm = Math.floor(Math.max(0, remaining) / 60)
  const ss = Math.max(0, remaining) % 60

  return (
    <div className="timer-wrap">
      <div className="timer glass" data-over={over} role="timer" aria-label="Rest timer">
        <ProgressRing size={36} value={over ? 1 : 1 - remaining / restTimer.total} />
        <div>
          <div className="timer-time">{over ? 'Go' : `${mm}:${String(ss).padStart(2, '0')}`}</div>
          <div className="timer-label">{over ? 'rest done' : 'rest'}</div>
        </div>
        {!over && (
          <button className="icon-btn" style={{ width: 46, fontSize: 13, fontWeight: 700 }} onClick={() => dispatch({ type: 'EXTEND_TIMER', seconds: 30 })}>
            +30
          </button>
        )}
        <button className="icon-btn" aria-label="Dismiss timer" onClick={() => dispatch({ type: 'DISMISS_TIMER' })}>
          <Icon name="close" size={18} />
        </button>
      </div>
    </div>
  )
}
