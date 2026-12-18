import { useState } from 'react'
import type { EmployeeProfile } from '../types'

interface CardRegistrationProps {
  profile: EmployeeProfile | null
  waitingForCard: boolean
  onSave: (profile: EmployeeProfile) => boolean
}

export function CardRegistration({
  profile,
  waitingForCard,
  onSave,
}: CardRegistrationProps) {
  const [fullName, setFullName] = useState(profile?.fullName ?? '')
  const [employeeNumber, setEmployeeNumber] = useState(
    profile?.employeeNumber ?? '',
  )
  const [error, setError] = useState<string | null>(null)

  if (waitingForCard) {
    return (
      <div className="w-full max-w-sm text-center">
        <p className="text-2xl font-black text-slate-900">Tap your ID to register</p>
        <p className="mt-2 text-sm font-semibold text-slate-600">
          {profile?.fullName} · {profile?.employeeNumber}
        </p>
      </div>
    )
  }

  return (
    <form
      className="w-full max-w-sm space-y-3"
      onSubmit={(event) => {
        event.preventDefault()
        const saved = onSave({ fullName, employeeNumber })
        if (!saved) {
          setError('Enter both a full name and an employee number.')
        }
      }}
    >
      <p className="text-center text-xl font-black text-slate-900">
        Register your ID
      </p>
      <input
        value={fullName}
        onChange={(event) => setFullName(event.target.value)}
        placeholder="Full Name"
        className="w-full border border-slate-300 px-3 py-3 text-base outline-none"
        autoComplete="name"
      />
      <input
        value={employeeNumber}
        onChange={(event) => setEmployeeNumber(event.target.value)}
        placeholder="Employee Number"
        className="w-full border border-slate-300 px-3 py-3 text-base outline-none"
      />
      {error ? <p className="text-sm font-semibold text-red-700">{error}</p> : null}
      <button
        type="submit"
        className="w-full bg-slate-900 px-4 py-3 text-base font-black text-white"
      >
        Save and Tap ID
      </button>
    </form>
  )
}
