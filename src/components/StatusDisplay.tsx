import type { AttendanceFeedback } from '../types'

interface StatusDisplayProps {
  feedback: AttendanceFeedback
  pulseKey: number
}

export function StatusDisplay({ feedback, pulseKey }: StatusDisplayProps) {
  const toneClass =
    feedback.tone === 'error' ? 'text-red-700' : 'text-[#4c7d0a]'

  return (
    <section className="flex min-h-0 flex-1 items-center justify-center bg-white px-5 text-center">
      {feedback.tone !== 'idle' && feedback.message ? (
        <p
          key={pulseKey}
          className={`animate-status-pop max-w-3xl font-black leading-tight ${
            feedback.tone === 'error'
              ? 'text-2xl sm:text-3xl'
              : 'text-[2rem] sm:text-5xl'
          } ${toneClass}`}
        >
          {feedback.message}
        </p>
      ) : null}
    </section>
  )
}
