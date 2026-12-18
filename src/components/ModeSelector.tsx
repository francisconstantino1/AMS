import type { AttendanceMode } from '../types'

interface ModeSelectorProps {
  mode: AttendanceMode
  onChange: (mode: AttendanceMode) => void
}

export function ModeSelector({ mode, onChange }: ModeSelectorProps) {
  return (
    <div className="inline-flex overflow-hidden border border-white/70">
      {(['IN', 'OUT'] as const).map((option) => {
        const selected = mode === option
        return (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            aria-pressed={selected}
            className={`min-w-14 px-3 py-1.5 text-sm font-black tracking-widest ${
              selected ? 'bg-white text-black' : 'bg-transparent text-white'
            }`}
          >
            {option}
          </button>
        )
      })}
    </div>
  )
}
