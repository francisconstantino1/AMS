import { CardRegistration } from './components/CardRegistration'
import { Header } from './components/Header'
import { StatusDisplay } from './components/StatusDisplay'
import { useAttendanceSystem } from './hooks/useAttendanceSystem'

function App() {
  const ams = useAttendanceSystem()
  const isIn = ams.mode === 'IN'
  const showRegistration =
    !ams.cardRegistered && ams.feedback.tone === 'idle'

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-white">
      <div
        className={`flex h-[42dvh] flex-col ${
          isIn ? 'ams-in-header' : 'ams-out-header'
        }`}
      >
        <Header
          mode={ams.mode}
          employee={ams.displayedEmployee}
          showIdentity={ams.showIdentity}
          onToggle={() => ams.selectMode(isIn ? 'OUT' : 'IN')}
        />
      </div>

      {showRegistration ? (
        <section className="flex min-h-0 flex-1 items-center justify-center bg-white px-5">
          <CardRegistration
            profile={ams.profile}
            waitingForCard={Boolean(ams.profile)}
            onSave={ams.updateProfile}
          />
        </section>
      ) : (
        <StatusDisplay feedback={ams.feedback} pulseKey={ams.statusPulse} />
      )}

      <div
        className={`h-[22dvh] shrink-0 ${
          isIn ? 'bg-[#28279b]' : 'bg-[#8b1c1c]'
        }`}
        aria-hidden="true"
      />
    </div>
  )
}

export default App
