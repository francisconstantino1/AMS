import { formatDisplayDate, formatDisplayTime } from '../utils/datetime'

interface ClockProps {
  now: Date
}

export function Clock({ now }: ClockProps) {
  return (
    <div className="text-xs font-semibold leading-tight text-white/90">
      <p>{formatDisplayTime(now)}</p>
      <p className="text-white/75">{formatDisplayDate(now)}</p>
    </div>
  )
}
