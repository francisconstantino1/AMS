import type { AttendanceMode, EmployeeProfile } from '../types'

interface HeaderProps {
  mode: AttendanceMode
  employee: EmployeeProfile | null
  showIdentity: boolean
  onToggle: () => void
}

export function Header({ mode, employee, showIdentity, onToggle }: HeaderProps) {
  const nextMode = mode === 'IN' ? 'OUT' : 'IN'

  return (
    <header className="flex min-h-0 flex-1 flex-col justify-start overflow-hidden px-6 pb-4 pt-[max(1.25rem,env(safe-area-inset-top))] text-black sm:px-10">
      <button
        type="button"
        onClick={onToggle}
        aria-label={`Switch attendance mode to ${nextMode}`}
        className="flex h-[5.75rem] w-[5.75rem] items-center justify-center bg-white sm:h-28 sm:w-28"
      >
        <span className="text-4xl font-black tracking-wide sm:text-5xl">{mode}</span>
      </button>

      {showIdentity && employee ? (
        <div className="mt-4">
          <p className="text-[1.35rem] font-black leading-tight sm:text-[2rem]">
            {employee.fullName}
          </p>
          <p className="mt-1 text-[1.25rem] font-black leading-tight sm:text-3xl">
            {employee.employeeNumber}
          </p>
        </div>
      ) : null}
    </header>
  )
}
