import { useCallback, useEffect, useRef, useState } from 'react'
import type { ScanState } from '../types'
import {
  extractNdefTexts,
  getNfcSupportInfo,
  mapNfcError,
  parseEmployeeFromTexts,
} from '../utils/nfc'
import type { NfcEmployeeParseResult } from '../types'

interface UseNfcScannerOptions {
  onReading: (result: NfcEmployeeParseResult) => void
  onReadingError: () => void
}

export function useNfcScanner({ onReading, onReadingError }: UseNfcScannerOptions) {
  const support = getNfcSupportInfo()
  const [scanState, setScanState] = useState<ScanState>('idle')
  const [scanError, setScanError] = useState<string | null>(null)
  const readerRef = useRef<NDEFReader | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const activeRef = useRef(false)
  const onReadingRef = useRef(onReading)
  const onReadingErrorRef = useRef(onReadingError)

  useEffect(() => {
    onReadingRef.current = onReading
    onReadingErrorRef.current = onReadingError
  }, [onReading, onReadingError])

  const stopScanning = useCallback(() => {
    activeRef.current = false
    abortRef.current?.abort()
    abortRef.current = null
    readerRef.current = null
    setScanState('idle')
  }, [])

  const startScanning = useCallback(async () => {
    if (activeRef.current) {
      return
    }

    const currentSupport = getNfcSupportInfo()
    if (!currentSupport.supported) {
      return
    }

    activeRef.current = true
    const controller = new AbortController()
    abortRef.current = controller
    setScanError(null)
    setScanState('requesting')

    try {
      const reader = new NDEFReader()
      readerRef.current = reader

      reader.onreading = (event) => {
        const texts = extractNdefTexts(event.message)
        const parsed = parseEmployeeFromTexts(texts, event.serialNumber ?? '')
        onReadingRef.current(parsed)
      }

      reader.onreadingerror = () => {
        onReadingErrorRef.current()
      }

      await reader.scan({ signal: controller.signal })

      if (!controller.signal.aborted) {
        setScanState('scanning')
      }
    } catch (error) {
      activeRef.current = false
      if (controller.signal.aborted) {
        setScanState('idle')
        return
      }

      readerRef.current = null
      abortRef.current = null
      setScanState('error')
      setScanError(mapNfcError(error))
    }
  }, [])

  useEffect(() => {
    const armScanner = () => {
      void startScanning()
    }

    window.addEventListener('pointerdown', armScanner)
    return () => {
      window.removeEventListener('pointerdown', armScanner)
      activeRef.current = false
      abortRef.current?.abort()
    }
  }, [startScanning])

  return {
    support,
    scanState,
    scanError,
    startScanning,
    stopScanning,
    setScanState,
    setScanError,
  }
}
