import { useState } from 'react'
import { BreakView } from './components/BreakView'
import { DoneView } from './components/DoneView'
import { GardenView } from './components/GardenView'
import { Handheld, type NavView } from './components/Handheld'
import { HowToView } from './components/InfoViews'
import { MoreView } from './components/MoreView'
import { RestView } from './components/RestView'
import { WeekView } from './components/WeekView'
import { BREAKS_PER_DAY, breaksLeft } from './lib/breaks'
import { prettyDate } from './lib/date'
import { useSave } from './lib/SaveContext'

type View = NavView | 'break' | 'done' | 'rest'

export default function App() {
  const { save, today, status } = useSave()
  const [view, setView] = useState<View>(() => (status.kind === 'active' ? 'break' : 'garden'))
  const [doneBreak, setDoneBreak] = useState<string | null>(null)

  const go = (v: View) => {
    setView(v)
    document.getElementById('screen')?.scrollTo({ top: 0 })
  }

  const inFlow = view === 'break' || view === 'done' || view === 'rest'
  return (
    <Handheld
      title={`✿ ${prettyDate(today)}`}
      hearts={{ filled: breaksLeft(save, today), total: BREAKS_PER_DAY }}
      active={inFlow ? null : view}
      onNavigate={go}
    >
      {view === 'garden' && <GardenView onBreak={() => go('break')} onRest={() => go('rest')} />}
      {view === 'break' && (
        <BreakView
          onEnded={(id) => {
            setDoneBreak(id)
            go('done')
          }}
          onLeave={() => go('garden')}
        />
      )}
      {view === 'done' && <DoneView breakId={doneBreak} onBack={() => go('garden')} />}
      {view === 'rest' && <RestView onBack={() => go('garden')} />}
      {view === 'week' && <WeekView />}
      {view === 'how' && <HowToView />}
      {view === 'more' && <MoreView />}
    </Handheld>
  )
}
