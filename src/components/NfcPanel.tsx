import { LoaderCircle, Nfc, Square } from 'lucide-react'
import type { NfcSupportInfo, PendingFallback, ScanState } from '../types'

interface NfcPanelProps {
  support: NfcSupportInfo
  scanState: ScanState
  scanError: string | null
  pendingFallback: PendingFallback | null
  onStart: () => void
  onStop: () => void
  onConfirmFallback: () => void
  onCancelFallback: () => void
}

export function NfcPanel({
  support,
  scanState,
  scanError,
  pendingFallback,
  onStart,
  onStop,
  onConfirmFallback,
  onCancelFallback,
}: NfcPanelProps) {
  const busy = scanState === 'requesting' || scanState === 'processing'
  const scanning = scanState === 'scanning'

  return (
    <section className="flex flex-col justify-center px-5 py-3 text-white">
      <p className="mb-3 text-sm font-bold">
        {scanState === 'requesting' && 'Requesting NFC permission...'}
        {scanState === 'scanning' && 'Scanning for an NDEF employee ID card...'}
        {scanState === 'processing' && 'Reading card data...'}
        {scanState === 'idle' && 'Hold your company ID near the phone.'}
        {scanState === 'error' && 'Scanner stopped because of an error.'}
      </p>

      {!support.supported && support.reason ? (
        <p className="mb-3 text-sm font-semibold text-white/90">{support.reason}</p>
      ) : null}

      {scanError ? (
        <p className="mb-3 text-sm font-semibold text-white">{scanError}</p>
      ) : null}

      {pendingFallback ? (
        <div className="mb-3 border border-white/40 bg-black/20 p-3">
          <p className="text-sm font-semibold">
            Card data was incomplete. Use the saved employee profile as a fallback?
          </p>
          {pendingFallback.serialNumber ? (
            <p className="mt-1 text-xs text-white/80">
              Card identifier: {pendingFallback.serialNumber}
            </p>
          ) : null}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onCancelFallback}
              className="bg-white px-3 py-2 text-sm font-black text-black"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirmFallback}
              className="border border-white px-3 py-2 text-sm font-black text-white"
            >
              Use Profile
            </button>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onStart}
          disabled={busy || scanning}
          className="inline-flex items-center justify-center gap-2 bg-white px-3 py-3 text-sm font-black text-black disabled:opacity-50"
        >
          {busy ? (
            <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Nfc
              className={`h-4 w-4 ${scanning ? 'animate-scan-pulse' : ''}`}
              aria-hidden="true"
            />
          )}
          Start NFC Scan
        </button>
        <button
          type="button"
          onClick={onStop}
          disabled={!scanning && scanState !== 'requesting'}
          className="inline-flex items-center justify-center gap-2 border border-white/70 px-3 py-3 text-sm font-black text-white disabled:opacity-40"
        >
          <Square className="h-4 w-4" aria-hidden="true" />
          Stop Scanning
        </button>
      </div>
    </section>
  )
}
