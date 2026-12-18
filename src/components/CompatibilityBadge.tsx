import type { NfcSupportInfo, ScanState } from '../types'

interface CompatibilityBadgeProps {
  support: NfcSupportInfo
  scanState: ScanState
}

export function CompatibilityBadge({
  support,
  scanState,
}: CompatibilityBadgeProps) {
  const scanning = scanState === 'scanning' || scanState === 'requesting'
  const label = !support.supported
    ? 'NFC unavailable'
    : scanning
      ? 'NFC scanning'
      : 'NFC ready'

  return (
    <div className="border border-white/50 px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
      {label}
    </div>
  )
}
