import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  AttendanceFeedback,
  AttendanceMode,
  AttendanceRecord,
  AttendanceStatus,
  EmployeeProfile,
  IdentificationSource,
  NfcEmployeeParseResult,
  PendingFallback,
} from '../types'
import {
  ATTENDANCE_MESSAGES,
  processAttendance,
  shouldIgnoreDuplicateScan,
} from '../utils/attendance'
import { downloadAttendanceCsv } from '../utils/csv'
import {
  clearHistory,
  isCompleteProfile,
  loadHistory,
  loadProfile,
  loadStatus,
  saveHistory,
  saveProfile,
  saveStatus,
} from '../utils/storage'
import { useNfcScanner } from './useNfcScanner'

const IDLE_FEEDBACK: AttendanceFeedback = {
  message: '',
  tone: 'idle',
}

function readStoredState() {
  const storedProfile = loadProfile()
  const storedStatus = loadStatus()
  const storedHistory = loadHistory()

  return {
    profile: storedProfile.value,
    status: storedStatus.value,
    history: storedHistory.value,
    storageAvailable:
      storedProfile.available && storedStatus.available && storedHistory.available,
  }
}

export function useAttendanceSystem() {
  const [boot] = useState(readStoredState)
  const [mode, setMode] = useState<AttendanceMode>('IN')
  const [status, setStatus] = useState<AttendanceStatus>(boot.status)
  const [profile, setProfile] = useState<EmployeeProfile | null>(boot.profile)
  const [history, setHistory] = useState<AttendanceRecord[]>(boot.history)
  const [feedback, setFeedback] = useState<AttendanceFeedback>(IDLE_FEEDBACK)
  const [storageAvailable, setStorageAvailable] = useState(boot.storageAvailable)
  const [activeEmployee, setActiveEmployee] = useState<EmployeeProfile | null>(
    boot.profile,
  )
  const [identificationSource, setIdentificationSource] =
    useState<IdentificationSource | null>(null)
  const [pendingFallback, setPendingFallback] = useState<PendingFallback | null>(
    null,
  )
  const [profileOpen, setProfileOpen] = useState(false)
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false)
  const [statusPulse, setStatusPulse] = useState(0)
  const [showIdentity, setShowIdentity] = useState(false)
  const [recordsOpen, setRecordsOpen] = useState(false)

  const lastScanAtRef = useRef(0)
  const processingRef = useRef(false)
  const modeRef = useRef(mode)
  const statusRef = useRef(status)
  const profileRef = useRef(profile)
  const historyRef = useRef(history)

  useEffect(() => {
    modeRef.current = mode
  }, [mode])

  useEffect(() => {
    statusRef.current = status
  }, [status])

  useEffect(() => {
    profileRef.current = profile
  }, [profile])

  useEffect(() => {
    historyRef.current = history
  }, [history])

  const persistStatus = useCallback((nextStatus: AttendanceStatus) => {
    statusRef.current = nextStatus
    setStatus(nextStatus)
    const saved = saveStatus(nextStatus)
    if (!saved) {
      setStorageAvailable(false)
    }
  }, [])

  const persistHistory = useCallback((records: AttendanceRecord[]) => {
    historyRef.current = records
    setHistory(records)
    const saved = saveHistory(records)
    if (!saved) {
      setStorageAvailable(false)
    }
  }, [])

  const applyAttendance = useCallback(
    (employee: EmployeeProfile, source: IdentificationSource) => {
      const result = processAttendance({
        mode: modeRef.current,
        currentStatus: statusRef.current,
        employee,
      })

      setActiveEmployee(employee)
      setIdentificationSource(source)
      setFeedback(result.feedback)
      setShowIdentity(result.created)
      setStatusPulse((value) => value + 1)
      persistStatus(result.nextStatus)

      if (result.created && result.record) {
        persistHistory([result.record, ...historyRef.current])
      }

      if (source === 'nfc') {
        const saved = saveProfile(employee)
        if (saved) {
          setProfile(employee)
        } else {
          setStorageAvailable(false)
          setProfile(employee)
        }
      }
    },
    [persistHistory, persistStatus],
  )

  const handleReading = useCallback(
    (parsed: NfcEmployeeParseResult) => {
      const now = Date.now()
      if (
        processingRef.current ||
        shouldIgnoreDuplicateScan(lastScanAtRef.current, now)
      ) {
        return
      }

      processingRef.current = true
      lastScanAtRef.current = now
      setPendingFallback(null)

      try {
        if (parsed.complete && parsed.fullName && parsed.employeeNumber) {
          applyAttendance(
            {
              fullName: parsed.fullName,
              employeeNumber: parsed.employeeNumber,
            },
            'nfc',
          )
          return
        }

        const savedProfile = profileRef.current
        if (isCompleteProfile(savedProfile)) {
          applyAttendance(savedProfile, 'profile-fallback')
          return
        }

        setShowIdentity(false)
        setFeedback({
          message: parsed.serialNumber
            ? 'Card detected, but this ID has no readable name or employee number.'
            : 'Card detected, but employee information could not be read.',
          tone: 'error',
        })
      } finally {
        processingRef.current = false
      }
    },
    [applyAttendance],
  )

  const handleReadingError = useCallback(() => {
    const now = Date.now()
    if (shouldIgnoreDuplicateScan(lastScanAtRef.current, now, 1500)) {
      return
    }

    lastScanAtRef.current = now
    setPendingFallback(null)
    setShowIdentity(false)
    setFeedback({
      message: 'Card detected, but this ID could not be read by the browser.',
      tone: 'error',
    })
  }, [])

  const nfc = useNfcScanner({
    onReading: handleReading,
    onReadingError: handleReadingError,
  })

  const confirmFallback = useCallback(() => {
    const savedProfile = profileRef.current
    if (!isCompleteProfile(savedProfile) || !pendingFallback) {
      setFeedback({
        message:
          'Employee information is incomplete. Configure your employee profile before using the fallback.',
        tone: 'error',
      })
      setPendingFallback(null)
      setProfileOpen(true)
      return
    }

    applyAttendance(savedProfile, 'profile-fallback')
    setPendingFallback(null)
  }, [applyAttendance, pendingFallback])

  const cancelFallback = useCallback(() => {
    setPendingFallback(null)
    setShowIdentity(false)
    setFeedback({
      message:
        'Attendance was not recorded because employee information could not be read from the card.',
      tone: 'error',
    })
  }, [])

  const selectMode = useCallback((nextMode: AttendanceMode) => {
    setMode(nextMode)
    setPendingFallback(null)
    setShowIdentity(false)
    setFeedback(IDLE_FEEDBACK)
  }, [])

  const updateProfile = useCallback((nextProfile: EmployeeProfile) => {
    const cleaned = {
      fullName: nextProfile.fullName.trim(),
      employeeNumber: nextProfile.employeeNumber.trim(),
    }

    if (!cleaned.fullName || !cleaned.employeeNumber) {
      return false
    }

    const saved = saveProfile(cleaned)
    setProfile(cleaned)
    setActiveEmployee(cleaned)
    setProfileOpen(false)
    if (!saved) {
      setStorageAvailable(false)
    }
    return true
  }, [])

  const exportHistory = useCallback(() => {
    downloadAttendanceCsv(history)
  }, [history])

  const confirmClearHistory = useCallback(() => {
    const saved = clearHistory()
    setHistory([])
    setClearConfirmOpen(false)
    if (!saved) {
      setStorageAvailable(false)
    }
  }, [])

  const displayedEmployee = activeEmployee ?? profile

  const helperText = useMemo(() => {
    if (identificationSource === 'profile-fallback') {
      return 'Identity used the saved employee profile because the card data was incomplete.'
    }
    if (identificationSource === 'nfc') {
      return 'Employee details were read from the NFC card.'
    }
    return null
  }, [identificationSource])

  return {
    mode,
    status,
    profile,
    history,
    feedback,
    storageAvailable,
    displayedEmployee,
    pendingFallback,
    profileOpen,
    recordsOpen,
    clearConfirmOpen,
    statusPulse,
    showIdentity,
    helperText,
    nfc,
    selectMode,
    setProfileOpen,
    setRecordsOpen,
    setClearConfirmOpen,
    updateProfile,
    exportHistory,
    confirmClearHistory,
    confirmFallback,
    cancelFallback,
    attendanceMessages: ATTENDANCE_MESSAGES,
  }
}
