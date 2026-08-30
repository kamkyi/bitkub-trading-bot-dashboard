import { ShieldCheck, Target } from 'lucide-react'
import { cn } from '@/lib/utils'
import { pnlColor, thb, toNumber } from '@/lib/format'

/**
 * Daily milestone progress.
 *
 * Deliberately NOT capped at 100%: a 248% day should read as 248%. The wording
 * everywhere calls this a milestone, never a quota — a zero-trade day is a
 * valid outcome and the UI must not imply otherwise.
 */
export function MilestoneProgress({
  target,
  realized,
  protectedFloor,
  unrealized,
  compact,
}: {
  target: string
  realized: string
  protectedFloor?: string | null
  unrealized?: string
  compact?: boolean
}) {
  const targetValue = toNumber(target)
  const realizedValue = toNumber(realized)
  const percent = targetValue > 0 ? (realizedValue / targetValue) * 100 : 0
  const reached = targetValue > 0 && realizedValue >= targetValue
  // Bar fills to 100% of its own width; overflow is communicated by the number.
  const barWidth = Math.max(0, Math.min(100, percent))
  const floorPercent =
    protectedFloor && targetValue > 0
      ? Math.max(0, Math.min(100, (toNumber(protectedFloor) / targetValue) * 100))
      : null

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <Target className="h-3.5 w-3.5 text-ink-faint" />
          <span className="label">Daily milestone</span>
        </div>
        <span className={cn('tnum text-xs font-semibold', reached ? 'text-up' : 'text-ink-muted')}>
          {percent.toFixed(1)}%
        </span>
      </div>

      <div className="mt-2 flex items-baseline gap-1.5">
        <span className={cn('tnum text-2xl font-semibold', pnlColor(realized))}>
          {thb(realized, { sign: true })}
        </span>
        <span className="tnum text-sm text-ink-faint">/ {thb(target)} THB</span>
      </div>

      <div className="relative mt-2 h-2 overflow-hidden rounded-full bg-base-800">
        <div
          className={cn('h-full rounded-full transition-all', reached ? 'bg-up' : realizedValue < 0 ? 'bg-down' : 'bg-accent')}
          style={{ width: `${Math.abs(barWidth)}%` }}
        />
        {floorPercent !== null && (
          <div
            className="absolute top-0 h-full w-0.5 bg-warn"
            style={{ left: `${floorPercent}%` }}
            title="Protected profit floor"
          />
        )}
      </div>

      {reached && (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-up">
          <ShieldCheck className="h-3.5 w-3.5" />
          Target achieved — {percent.toFixed(0)}% of milestone
        </p>
      )}

      {!compact && (
        <div className="mt-3 grid grid-cols-2 gap-3 border-t border-white/5 pt-3 text-xs">
          <div>
            <p className="label">Protected minimum</p>
            <p className={cn('tnum mt-0.5 font-semibold', protectedFloor ? 'text-warn' : 'text-ink-faint')}>
              {protectedFloor ? `${thb(protectedFloor)} THB` : 'Not active'}
            </p>
          </div>
          <div>
            <p className="label">Open profit</p>
            <p className={cn('tnum mt-0.5 font-semibold', pnlColor(unrealized ?? '0'))}>
              {thb(unrealized ?? '0', { sign: true })} THB
            </p>
          </div>
        </div>
      )}

      {!compact && (
        <p className="mt-3 text-2xs leading-relaxed text-ink-faint">
          The milestone is a target, not an obligation. A day with zero trades and zero profit is a
          valid outcome when no acceptable setup exists.
        </p>
      )}
    </div>
  )
}
