import { cn } from '@/lib/utils'
import type { SignalDecision } from '@/lib/types'

/** Score dial. Colour follows the decision band, never the score alone. */
export function ScoreBadge({
  score,
  decision,
  size = 'md',
}: {
  score: number
  decision: SignalDecision
  size?: 'sm' | 'md'
}) {
  const tone =
    decision === 'BUY_CANDIDATE'
      ? 'border-up/40 bg-up/15 text-up'
      : decision === 'WATCH'
        ? 'border-warn/40 bg-warn/15 text-warn'
        : 'border-white/8 bg-base-800 text-ink-faint'

  return (
    <span
      className={cn(
        'tnum inline-flex items-center justify-center rounded border font-bold',
        tone,
        size === 'sm' ? 'h-6 w-9 text-xs' : 'h-8 w-12 text-sm',
      )}
    >
      {score}
    </span>
  )
}

export function DecisionLabel({ decision }: { decision: SignalDecision }) {
  const map: Record<SignalDecision, { text: string; className: string }> = {
    BUY_CANDIDATE: { text: 'Buy candidate', className: 'text-up' },
    WATCH: { text: 'Watch', className: 'text-warn' },
    WAIT: { text: 'Wait', className: 'text-ink-faint' },
  }
  const entry = map[decision]
  return <span className={cn('text-xs font-semibold', entry.className)}>{entry.text}</span>
}

/** Horizontal bar showing how a score was built from its component blocks. */
export function ScoreBreakdown({
  components,
}: {
  components: Record<string, { score: number; max: number }>
}) {
  const labels: Record<string, string> = {
    trend_1h: '1h trend',
    confirmation_15m: '15m confirm',
    timing_5m: '5m timing',
    context: 'Context',
  }
  const entries = Object.entries(components).filter(
    ([, value]) => value && typeof value.score === 'number',
  )
  if (entries.length === 0) return null

  return (
    <div className="space-y-1.5">
      {entries.map(([key, value]) => {
        const ratio = value.max > 0 ? (value.score / value.max) * 100 : 0
        return (
          <div key={key} className="flex items-center gap-2">
            <span className="w-24 shrink-0 text-2xs text-ink-faint">{labels[key] ?? key}</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-base-800">
              <div
                className={cn(
                  'h-full rounded-full',
                  ratio >= 75 ? 'bg-up' : ratio >= 40 ? 'bg-warn' : 'bg-base-600',
                )}
                style={{ width: `${Math.max(2, ratio)}%` }}
              />
            </div>
            <span className="tnum w-11 shrink-0 text-right text-2xs text-ink-muted">
              {value.score}/{value.max}
            </span>
          </div>
        )
      })}
    </div>
  )
}
