import { AlertTriangle, FlaskConical, Radio } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { TradingMode } from '@/lib/types'

/**
 * Paper vs live must be unmistakable at a glance, from across a room.
 * Live mode gets a saturated red bar; paper gets a calm blue one.
 */
export function ModeBanner({
  mode,
  emergencyStop,
  className,
}: {
  mode: TradingMode
  emergencyStop?: boolean
  className?: string
}) {
  if (emergencyStop) {
    return (
      <div
        className={cn(
          'flex items-center justify-center gap-2 bg-down px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white',
          className,
        )}
      >
        <AlertTriangle className="h-3.5 w-3.5" />
        Emergency stop active — new orders are blocked
      </div>
    )
  }

  const live = mode === 'live'
  return (
    <div
      className={cn(
        'flex items-center justify-center gap-2 px-4 py-1 text-2xs font-bold uppercase tracking-[0.2em]',
        live ? 'bg-live text-white' : 'bg-paper/15 text-paper',
        className,
      )}
    >
      {live ? <Radio className="h-3 w-3 animate-pulse-slow" /> : <FlaskConical className="h-3 w-3" />}
      {live ? 'Live trading — real money at risk' : 'Paper trading — simulated funds'}
    </div>
  )
}

export function ModePill({ mode }: { mode: TradingMode }) {
  const live = mode === 'live'
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded border px-2 py-1 text-2xs font-bold uppercase tracking-widest',
        live ? 'border-live/50 bg-live/20 text-live' : 'border-paper/40 bg-paper/15 text-paper',
      )}
    >
      {live ? <Radio className="h-3 w-3" /> : <FlaskConical className="h-3 w-3" />}
      {live ? 'Live' : 'Paper'}
    </span>
  )
}
