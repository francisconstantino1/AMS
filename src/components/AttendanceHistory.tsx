import { Download, Trash2 } from 'lucide-react'
import type { AttendanceRecord } from '../types'

interface AttendanceHistoryProps {
  records: AttendanceRecord[]
  onExport: () => void
  onClear: () => void
}

export function AttendanceHistory({
  records,
  onExport,
  onClear,
}: AttendanceHistoryProps) {
  return (
    <section className="bg-white p-1">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Attendance History</h2>
          <p className="text-sm text-slate-500">
            Records stay on this device only and are not synced.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onExport}
            disabled={records.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-sm font-bold text-white disabled:opacity-40"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onClear}
            disabled={records.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-700 disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Clear
          </button>
        </div>
      </div>

      {records.length === 0 ? (
        <p className="rounded-2xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          No attendance transactions yet.
        </p>
      ) : (
        <ul className="space-y-2">
          {records.map((record) => (
            <li
              key={record.id}
              className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3"
            >
              <div>
                <p className="font-semibold text-slate-900">{record.employeeName}</p>
                <p className="text-xs text-slate-500">
                  {record.employeeNumber} · {record.date} {record.time}
                </p>
              </div>
              <span
                className={`rounded-lg px-2.5 py-1 text-xs font-black tracking-widest ${
                  record.attendanceType === 'IN'
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-red-100 text-red-700'
                }`}
              >
                {record.attendanceType}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
