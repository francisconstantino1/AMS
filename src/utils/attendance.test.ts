import { describe, expect, it } from 'vitest'
import {
  ATTENDANCE_MESSAGES,
  processAttendance,
  shouldIgnoreDuplicateScan,
} from './attendance'

const employee = {
  fullName: 'Juan Dela Cruz',
  employeeNumber: 'EMP-1001',
}

describe('processAttendance', () => {
  it('logs in when IN is selected and the employee is currently OUT', () => {
    const result = processAttendance({
      mode: 'IN',
      currentStatus: 'OUT',
      employee,
      now: new Date('2026-12-19T01:15:30.000Z'),
    })

    expect(result.created).toBe(true)
    expect(result.nextStatus).toBe('IN')
    expect(result.feedback.message).toBe(ATTENDANCE_MESSAGES.loggedIn)
    expect(result.record?.attendanceType).toBe('IN')
    expect(result.record?.employeeName).toBe(employee.fullName)
    expect(result.record?.employeeNumber).toBe(employee.employeeNumber)
    expect(result.record?.timestamp).toBe('2026-12-19T01:15:30.000Z')
  })

  it('prevents a duplicate IN transaction', () => {
    const result = processAttendance({
      mode: 'IN',
      currentStatus: 'IN',
      employee,
    })

    expect(result.created).toBe(false)
    expect(result.record).toBeNull()
    expect(result.nextStatus).toBe('IN')
    expect(result.feedback.message).toBe(ATTENDANCE_MESSAGES.alreadyIn)
  })

  it('logs out when OUT is selected and the employee is currently IN', () => {
    const result = processAttendance({
      mode: 'OUT',
      currentStatus: 'IN',
      employee,
      now: new Date('2026-12-19T09:00:00.000Z'),
    })

    expect(result.created).toBe(true)
    expect(result.nextStatus).toBe('OUT')
    expect(result.feedback.message).toBe(ATTENDANCE_MESSAGES.loggedOut)
    expect(result.record?.attendanceType).toBe('OUT')
  })

  it('prevents a duplicate OUT transaction', () => {
    const result = processAttendance({
      mode: 'OUT',
      currentStatus: 'OUT',
      employee,
    })

    expect(result.created).toBe(false)
    expect(result.record).toBeNull()
    expect(result.nextStatus).toBe('OUT')
    expect(result.feedback.message).toBe(ATTENDANCE_MESSAGES.alreadyOut)
  })
})

describe('shouldIgnoreDuplicateScan', () => {
  it('ignores scans that arrive inside the cooldown window', () => {
    expect(shouldIgnoreDuplicateScan(1000, 2000, 2500)).toBe(true)
    expect(shouldIgnoreDuplicateScan(1000, 4000, 2500)).toBe(false)
    expect(shouldIgnoreDuplicateScan(0, 2000, 2500)).toBe(false)
  })
})
