import type { AttendanceRecord } from '../types'

const CSV_HEADERS = [
  'Employee Name',
  'Employee Number',
  'Attendance Type',
  'Date',
  'Time',
  'Timestamp',
] as const

export function escapeCsvValue(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`
  }

  return value
}

export function attendanceHistoryToCsv(records: AttendanceRecord[]): string {
  const rows = records.map((record) =>
    [
      record.employeeName,
      record.employeeNumber,
      record.attendanceType,
      record.date,
      record.time,
      record.timestamp,
    ]
      .map(escapeCsvValue)
      .join(','),
  )

  return [CSV_HEADERS.join(','), ...rows].join('\n')
}

export function downloadAttendanceCsv(
  records: AttendanceRecord[],
  filename = 'attendance-history.csv',
): void {
  const csv = attendanceHistoryToCsv(records)
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
