import { useState } from 'react'
import { Pencil, UserRound } from 'lucide-react'
import type { EmployeeProfile } from '../types'

interface EmployeeProfileFormProps {
  profile: EmployeeProfile | null
  open: boolean
  onOpen: () => void
  onClose: () => void
  onSave: (profile: EmployeeProfile) => boolean
}

export function EmployeeProfileForm({
  profile,
  open,
  onOpen,
  onClose,
  onSave,
}: EmployeeProfileFormProps) {
  const [fullName, setFullName] = useState(profile?.fullName ?? '')
  const [employeeNumber, setEmployeeNumber] = useState(
    profile?.employeeNumber ?? '',
  )
  const [error, setError] = useState<string | null>(null)
  const [wasOpen, setWasOpen] = useState(open)

  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setFullName(profile?.fullName ?? '')
      setEmployeeNumber(profile?.employeeNumber ?? '')
      setError(null)
    }
  }

  return (
    <section className="bg-white p-1">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
            <UserRound className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Employee Profile</h2>
            <p className="text-sm text-slate-500">
              Used when the NFC card does not contain readable employee details.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={open ? onClose : onOpen}
          className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-sm font-bold text-slate-700"
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
          {open ? 'Close' : profile ? 'Edit' : 'Set Up'}
        </button>
      </div>

      {!open ? (
        <div className="mt-4 rounded-2xl bg-slate-50 px-4 py-3">
          <p className="font-semibold text-slate-900">
            {profile?.fullName ?? 'No profile saved'}
          </p>
          <p className="text-sm text-slate-500">
            {profile?.employeeNumber ?? 'Add your name and employee number'}
          </p>
        </div>
      ) : (
        <form
          className="mt-4 space-y-3"
          onSubmit={(event) => {
            event.preventDefault()
            const saved = onSave({ fullName, employeeNumber })
            if (!saved) {
              setError('Enter both a full name and an employee number.')
            }
          }}
        >
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-slate-700">
              Full Name
            </span>
            <input
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none ring-blue-500 focus:ring-2"
              autoComplete="name"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-slate-700">
              Employee Number
            </span>
            <input
              value={employeeNumber}
              onChange={(event) => setEmployeeNumber(event.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none ring-blue-500 focus:ring-2"
              autoComplete="off"
            />
          </label>
          {error ? (
            <p className="text-sm font-medium text-red-600">{error}</p>
          ) : null}
          <button
            type="submit"
            className="w-full rounded-2xl bg-slate-900 px-4 py-3 text-base font-bold text-white"
          >
            Save Profile
          </button>
        </form>
      )}
    </section>
  )
}
