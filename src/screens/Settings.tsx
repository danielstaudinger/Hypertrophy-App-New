import { useRef, useState } from 'react'
import { exportJSON, parseImport } from '../data/storage'
import { useDispatch, useStore } from '../data/store'
import { Segmented, Sheet, Switch, Stepper, toast } from '../ui/components'

export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const state = useStore()
  const dispatch = useDispatch()
  const { settings } = state
  const fileRef = useRef<HTMLInputElement>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const onImportFile = async (file: File) => {
    const text = await file.text()
    const next = parseImport(text)
    if (!next) {
      toast("Couldn't read that backup file")
      return
    }
    dispatch({ type: 'IMPORT_STATE', state: next })
    toast('Backup restored')
    onClose()
  }

  return (
    <Sheet onClose={onClose} label="Settings">
      <h2 className="sheet-title">Settings</h2>
      <p className="sheet-sub">FORGE 2 — data lives on this device.</p>

      <div className="section-label">Appearance</div>
      <Segmented
        options={[
          { value: 'system', label: 'System' },
          { value: 'dark', label: 'Dark' },
          { value: 'light', label: 'Light' },
        ]}
        value={settings.theme}
        onChange={theme => dispatch({ type: 'SET_SETTINGS', patch: { theme } })}
      />

      <div className="section-label">Rest timer</div>
      <div className="glass" style={{ borderRadius: 'var(--r-md)', padding: '2px 14px' }}>
        <div className="row">
          <div className="row-main"><div className="row-title">Compound lifts</div></div>
          <div className="row-trail">
            <Stepper
              value={settings.restCompound}
              onChange={restCompound => dispatch({ type: 'SET_SETTINGS', patch: { restCompound } })}
              step={15} min={30} max={600} format={v => `${v}s`}
            />
          </div>
        </div>
        <div className="row">
          <div className="row-main"><div className="row-title">Isolation lifts</div></div>
          <div className="row-trail">
            <Stepper
              value={settings.restIsolation}
              onChange={restIsolation => dispatch({ type: 'SET_SETTINGS', patch: { restIsolation } })}
              step={15} min={30} max={600} format={v => `${v}s`}
            />
          </div>
        </div>
        <div className="row">
          <div className="row-main"><div className="row-title">Sound when rest ends</div></div>
          <div className="row-trail">
            <Switch on={settings.sound} label="Timer sound" onChange={sound => dispatch({ type: 'SET_SETTINGS', patch: { sound } })} />
          </div>
        </div>
      </div>

      <div className="section-label">Training</div>
      <div className="glass" style={{ borderRadius: 'var(--r-md)', padding: '2px 14px' }}>
        <div className="row">
          <div className="row-main">
            <div className="row-title">Strict day order</div>
            <div className="row-sub">Day 2 unlocks once Day 1 is done</div>
          </div>
          <div className="row-trail">
            <Switch on={settings.strictDayOrder} label="Strict day order" onChange={strictDayOrder => dispatch({ type: 'SET_SETTINGS', patch: { strictDayOrder } })} />
          </div>
        </div>
      </div>

      <div className="section-label">Data</div>
      <div style={{ display: 'grid', gap: 10 }}>
        <button className="btn btn-glass btn-block" onClick={() => exportJSON(state)}>Export backup (JSON)</button>
        <button className="btn btn-glass btn-block" onClick={() => fileRef.current?.click()}>Restore from backup</button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          hidden
          onChange={e => {
            const f = e.target.files?.[0]
            if (f) void onImportFile(f)
            e.target.value = ''
          }}
        />
        <button className="btn btn-danger btn-block" onClick={() => setConfirmReset(true)}>Erase everything</button>
      </div>

      {confirmReset && (
        <Sheet onClose={() => setConfirmReset(false)} label="Erase everything">
          <h2 className="sheet-title">Erase everything?</h2>
          <p className="sheet-sub">All plans, sessions, and settings on this device are deleted. Export a backup first if in doubt.</p>
          <button
            className="btn btn-danger btn-block"
            onClick={() => {
              dispatch({ type: 'RESET' })
              setConfirmReset(false)
              toast('FORGE reset')
              onClose()
            }}
          >
            Erase everything
          </button>
          <button className="btn btn-glass btn-block" style={{ marginTop: 10 }} onClick={() => setConfirmReset(false)}>Cancel</button>
        </Sheet>
      )}
    </Sheet>
  )
}
