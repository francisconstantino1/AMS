import type {
  AttendanceRecord,
  AttendanceStatus,
  EmployeeProfile,
  StorageReadResult,
} from '../types'

export const STORAGE_KEYS = {
  profile: 'ams.profile',
  status: 'ams.status',
  history: 'ams.history',
} as const

const DEFAULT_STATUS: AttendanceStatus = 'OUT'

function canUseStorage(): boolean {
  try {
    const probe = '__ams_storage_probe__'
    window.localStorage.setItem(probe, '1')
    window.localStorage.removeItem(probe)
    return true
  } catch {
    return false
  }
}

export function isLocalStorageAvailable(): boolean {
  return canUseStorage()
}

function readJson<T>(key: string, fallback: T): StorageReadResult<T> {
  if (!canUseStorage()) {
    return { value: fallback, available: false }
  }

  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) {
      return { value: fallback, available: true }
    }

    return { value: JSON.parse(raw) as T, available: true }
  } catch {
    return { value: fallback, available: canUseStorage() }
  }
}

function writeJson(key: string, value: unknown): boolean {
  if (!canUseStorage()) {
    return false
  }

  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

function removeKey(key: string): boolean {
  if (!canUseStorage()) {
    return false
  }

  try {
    window.localStorage.removeItem(key)
    return true
  } catch {
    return false
  }
}

export function isEmployeeProfile(value: unknown): value is EmployeeProfile {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const profile = value as Partial<EmployeeProfile>
  return (
    typeof profile.fullName === 'string' &&
    typeof profile.employeeNumber === 'string'
  )
}

export function isAttendanceRecord(value: unknown): value is AttendanceRecord {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const record = value as Partial<AttendanceRecord>
  return (
    typeof record.id === 'string' &&
    typeof record.employeeName === 'string' &&
    typeof record.employeeNumber === 'string' &&
    (record.attendanceType === 'IN' || record.attendanceType === 'OUT') &&
    typeof record.date === 'string' &&
    typeof record.time === 'string' &&
    typeof record.timestamp === 'string'
  )
}

export function loadProfile(): StorageReadResult<EmployeeProfile | null> {
  const result = readJson<unknown>(STORAGE_KEYS.profile, null)
  if (!isEmployeeProfile(result.value)) {
    return { value: null, available: result.available }
  }

  const fullName = result.value.fullName.trim()
  const employeeNumber = result.value.employeeNumber.trim()
  if (!fullName || !employeeNumber) {
    return { value: null, available: result.available }
  }

  const cardId =
    typeof result.value.cardId === 'string' ? result.value.cardId.trim() : ''

  return {
    value: cardId
      ? { fullName, employeeNumber, cardId }
      : { fullName, employeeNumber },
    available: result.available,
  }
}

export function saveProfile(profile: EmployeeProfile): boolean {
  const cardId = profile.cardId?.trim()
  return writeJson(STORAGE_KEYS.profile, {
    fullName: profile.fullName.trim(),
    employeeNumber: profile.employeeNumber.trim(),
    ...(cardId ? { cardId } : {}),
  })
}

export function loadStatus(): StorageReadResult<AttendanceStatus> {
  const result = readJson<unknown>(STORAGE_KEYS.status, DEFAULT_STATUS)
  if (result.value === 'IN' || result.value === 'OUT') {
    return { value: result.value, available: result.available }
  }

  return { value: DEFAULT_STATUS, available: result.available }
}

export function saveStatus(status: AttendanceStatus): boolean {
  return writeJson(STORAGE_KEYS.status, status)
}

export function loadHistory(): StorageReadResult<AttendanceRecord[]> {
  const result = readJson<unknown>(STORAGE_KEYS.history, [])
  if (!Array.isArray(result.value)) {
    return { value: [], available: result.available }
  }

  return {
    value: result.value.filter(isAttendanceRecord),
    available: result.available,
  }
}

export function saveHistory(records: AttendanceRecord[]): boolean {
  return writeJson(STORAGE_KEYS.history, records)
}

export function clearHistory(): boolean {
  return removeKey(STORAGE_KEYS.history)
}

export function isCompleteProfile(
  profile: EmployeeProfile | null,
): profile is EmployeeProfile {
  return Boolean(profile?.fullName.trim() && profile.employeeNumber.trim())
}

export function hasRegisteredCard(
  profile: EmployeeProfile | null,
): profile is EmployeeProfile & { cardId: string } {
  return Boolean(isCompleteProfile(profile) && profile.cardId?.trim())
}
