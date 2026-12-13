import { useState } from 'react'
import { DoneView } from './components/DoneView'
import { GardenView } from './components/GardenView'
import { Handheld, type NavView } from './components/Handheld'
import { AboutView, HowToView } from './components/InfoViews'
import { Session } from './components/Session'
import { WeekView } from './components/WeekView'
import { prettyDate } from './lib/date'
import { doneCount } from './lib/session'
import { useSave } from './lib/SaveContext'

type View = NavView | 'session' | 'done'

export default function App() {
  const { today, day } = useSave()
  const [view, setView] = useState<View>('garden')

  const navigate = (v: NavView) => {
    setView(v)
    document.getElementById('screen')?.scrollTo({ top: 0 })
  }

  return (
    <Handheld
      title={`✿ ${prettyDate(today)}`}
      hearts={{ filled: doneCount(day), total: day.order.length }}
      active={view === 'session' || view === 'done' ? null : view}
      onNavigate={navigate}
    >
      {view === 'garden' && <GardenView onStart={() => setView('session')} />}
      {view === 'session' && <Session onComplete={() => setView('done')} />}
      {view === 'done' && <DoneView onBack={() => setView('garden')} />}
      {view === 'week' && <WeekView />}
      {view === 'how' && <HowToView />}
      {view === 'about' && <AboutView />}
    </Handheld>
  )
}
