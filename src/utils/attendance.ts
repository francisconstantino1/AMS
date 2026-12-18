import type {
  AttendanceFeedback,
  AttendanceMode,
  AttendanceRecord,
  AttendanceStatus,
  EmployeeProfile,
} from '../types'
import { createRecordId, formatDate, formatTime } from './datetime'

export const READY_MESSAGE = 'Ready to Scan Your Company ID'

export const ATTENDANCE_MESSAGES = {
  loggedIn: 'Successfully Logged In',
  alreadyIn: 'Already Logged In',
  loggedOut: 'Successfully Logged Out',
  alreadyOut: 'Already Logged Out',
} as const

export interface ProcessAttendanceInput {
  mode: AttendanceMode
  currentStatus: AttendanceStatus
  employee: EmployeeProfile
  now?: Date
}

export interface ProcessAttendanceResult {
  nextStatus: AttendanceStatus
  record: AttendanceRecord | null
  created: boolean
  feedback: AttendanceFeedback
}

export function processAttendance(
  input: ProcessAttendanceInput,
): ProcessAttendanceResult {
  const now = input.now ?? new Date()
  const { mode, currentStatus, employee } = input

  if (mode === 'IN') {
    if (currentStatus === 'OUT') {
      return {
        nextStatus: 'IN',
        created: true,
        record: buildRecord(employee, 'IN', now),
        feedback: { message: ATTENDANCE_MESSAGES.loggedIn, tone: 'success' },
      }
    }

    return {
      nextStatus: 'IN',
      created: false,
      record: null,
      feedback: { message: ATTENDANCE_MESSAGES.alreadyIn, tone: 'notice' },
    }
  }

  if (currentStatus === 'IN') {
    return {
      nextStatus: 'OUT',
      created: true,
      record: buildRecord(employee, 'OUT', now),
      feedback: { message: ATTENDANCE_MESSAGES.loggedOut, tone: 'success' },
    }
  }

  return {
    nextStatus: 'OUT',
    created: false,
    record: null,
    feedback: { message: ATTENDANCE_MESSAGES.alreadyOut, tone: 'notice' },
  }
}

function buildRecord(
  employee: EmployeeProfile,
  attendanceType: AttendanceMode,
  now: Date,
): AttendanceRecord {
  const timestamp = now.toISOString()

  return {
    id: createRecordId(timestamp, employee.employeeNumber),
    employeeName: employee.fullName,
    employeeNumber: employee.employeeNumber,
    attendanceType,
    date: formatDate(now),
    time: formatTime(now),
    timestamp,
  }
}

export function shouldIgnoreDuplicateScan(
  lastScanAt: number,
  now: number,
  cooldownMs = 2500,
): boolean {
  return lastScanAt > 0 && now - lastScanAt < cooldownMs
}
