import { describe, expect, it } from 'vitest'
import { attendanceHistoryToCsv, escapeCsvValue } from './csv'

describe('CSV export', () => {
  it('escapes commas and quotes', () => {
    expect(escapeCsvValue('Dela Cruz, Juan')).toBe('"Dela Cruz, Juan"')
    expect(escapeCsvValue('Juan "JD" Cruz')).toBe('"Juan ""JD"" Cruz"')
  })

  it('exports attendance history with the required columns', () => {
    const csv = attendanceHistoryToCsv([
      {
        id: '1',
        employeeName: 'Juan Dela Cruz',
        employeeNumber: 'EMP-1001',
        attendanceType: 'IN',
        date: '2026-12-19',
        time: '08:00:00',
        timestamp: '2026-12-19T00:00:00.000Z',
      },
    ])

    expect(csv.split('\n')[0]).toBe(
      'Employee Name,Employee Number,Attendance Type,Date,Time,Timestamp',
    )
    expect(csv).toContain(
      'Juan Dela Cruz,EMP-1001,IN,2026-12-19,08:00:00,2026-12-19T00:00:00.000Z',
    )
  })
})
