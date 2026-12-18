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
  hasRegisteredCard,
  isCompleteProfile,
  loadHistory,
  loadProfile,
  loadStatus,
  saveHistory,
  saveProfile,
  saveStatus,
} from '../utils/storage'
import { normalizeCardId } from '../utils/nfc'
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

      const saved = saveProfile(employee)
      if (saved) {
        setProfile(employee)
      } else {
        setStorageAvailable(false)
        setProfile(employee)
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
        const cardId = normalizeCardId(parsed.serialNumber)
        const savedProfile = profileRef.current

        if (parsed.complete && parsed.fullName && parsed.employeeNumber) {
          applyAttendance(
            {
              fullName: parsed.fullName,
              employeeNumber: parsed.employeeNumber,
              cardId: cardId || savedProfile?.cardId,
            },
            'nfc',
          )
          return
        }

        if (!isCompleteProfile(savedProfile)) {
          setShowIdentity(false)
          setFeedback({
            message: 'Enter your name and employee number, then tap your ID.',
            tone: 'error',
          })
          return
        }

        if (!cardId) {
          setShowIdentity(false)
          setFeedback({
            message: 'Card detected, but the browser did not provide a card ID.',
            tone: 'error',
          })
          return
        }

        if (!savedProfile.cardId) {
          const registered = { ...savedProfile, cardId }
          const saved = saveProfile(registered)
          setProfile(registered)
          profileRef.current = registered
          setActiveEmployee(registered)
          setShowIdentity(false)
          setFeedback({
            message: saved
              ? 'Card registered. Tap again to record attendance.'
              : 'Card registered for this session. Tap again to record attendance.',
            tone: 'success',
          })
          if (!saved) {
            setStorageAvailable(false)
          }
          return
        }

        if (normalizeCardId(savedProfile.cardId) !== cardId) {
          setShowIdentity(false)
          setFeedback({
            message: 'This ID is not registered on this phone.',
            tone: 'error',
          })
          return
        }

        applyAttendance(savedProfile, 'card-id')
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

    applyAttendance(savedProfile, 'card-id')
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
      cardId: profileRef.current?.cardId,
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
    if (identificationSource === 'card-id') {
      return 'Attendance used the registered card ID.'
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
    cardRegistered: hasRegisteredCard(profile),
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
