import { useState } from 'react'
import { StoreProvider } from './data/store'
import { Today } from './screens/Today'
import { Plans } from './screens/Plans'
import { Progress } from './screens/Progress'
import { Icon, ToastHost } from './ui/components'
import { RestTimerCapsule } from './ui/RestTimer'

type Tab = 'today' | 'plans' | 'progress'

const TABS: { id: Tab; label: string; icon: 'dumbbell' | 'plans' | 'chart' }[] = [
  { id: 'today', label: 'Today', icon: 'dumbbell' },
  { id: 'plans', label: 'Plans', icon: 'plans' },
  { id: 'progress', label: 'Progress', icon: 'chart' },
]

export default function App() {
  const [tab, setTab] = useState<Tab>('today')
  return (
    <StoreProvider>
      <div className="app">
        <main>
          {tab === 'today' && <Today goToPlans={() => setTab('plans')} />}
          {tab === 'plans' && <Plans />}
          {tab === 'progress' && <Progress />}
        </main>
        <RestTimerCapsule />
        <nav className="tabbar-wrap" aria-label="Main">
          <div className="tabbar glass">
            {TABS.map(t => (
              <button key={t.id} className="tab" data-active={tab === t.id} aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)}>
                <Icon name={t.icon} size={23} />
                {t.label}
              </button>
            ))}
          </div>
        </nav>
        <ToastHost />
      </div>
    </StoreProvider>
  )
}
