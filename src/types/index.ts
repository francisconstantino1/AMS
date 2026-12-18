export type AttendanceMode = 'IN' | 'OUT'
export type AttendanceStatus = 'IN' | 'OUT'

export type FeedbackTone = 'idle' | 'success' | 'notice' | 'error'

export type ScanState = 'idle' | 'requesting' | 'scanning' | 'processing' | 'error'

export type IdentificationSource = 'nfc' | 'card-id'

export interface EmployeeProfile {
  fullName: string
  employeeNumber: string
  cardId?: string
}

export interface AttendanceRecord {
  id: string
  employeeName: string
  employeeNumber: string
  attendanceType: AttendanceMode
  date: string
  time: string
  timestamp: string
}

export interface AttendanceFeedback {
  message: string
  tone: FeedbackTone
}

export interface NfcEmployeeParseResult {
  fullName: string | null
  employeeNumber: string | null
  rawTexts: string[]
  serialNumber: string
  complete: boolean
}

export interface NfcSupportInfo {
  supported: boolean
  secureContext: boolean
  reason: string | null
}

export interface PendingFallback {
  serialNumber: string
  rawTexts: string[]
  reason: string
}

export interface StorageReadResult<T> {
  value: T
  available: boolean
}
