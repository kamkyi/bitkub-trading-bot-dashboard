import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, ShieldCheck } from 'lucide-react'
import { Badge } from '@/components/ui/primitives'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { pct, pnlColor, price, qty, thb, timeAgo } from '@/lib/format'
import type { Position } from '@/lib/types'

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-lg font-semibold tracking-tight text-ink">{title}</h1>
        {description && <p className="mt-0.5 text-xs text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}

/**
 * Compact position row.
 *
 * A missing stop is rendered as a warning, never as a blank cell: an
 * unprotected position is the single most important thing to notice here.
 */
export function PositionRow({ position, actions }: { position: Position; actions?: ReactNode }) {
  const unprotected = !position.stop_price

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
      <div className="min-w-[7rem]">
        <Link to={`/markets/${position.symbol}`} className="text-sm font-semibold text-ink hover:text-accent">
          {position.symbol}
        </Link>
        <p className="text-2xs text-ink-faint">
          {position.strategy ?? 'manual'} · opened {timeAgo(position.opened_at)}
        </p>
      </div>

      <Cell label="Qty" value={qty(position.base_qty)} />
      <Cell label="Entry" value={price(position.avg_entry_price)} />
      <Cell label="Last" value={price(position.current_price)} />
      <Cell label="Cost" value={`${thb(position.cost_basis)} ฿`} />

      <div className="min-w-[6rem]">
        <p className="label">Stop</p>
        {unprotected ? (
          <Tooltip content="This position has no stop recorded. Close it or set an exit deliberately.">
            <span className="flex items-center gap-1 text-sm font-medium text-down">
              <AlertTriangle className="h-3.5 w-3.5" />
              none
            </span>
          </Tooltip>
        ) : (
          <span className="tnum flex items-center gap-1 text-sm text-ink">
            {price(position.stop_price)}
            {position.trailing_active && (
              <Tooltip content="Trailing stop is active">
                <ShieldCheck className="h-3.5 w-3.5 text-up" />
              </Tooltip>
            )}
          </span>
        )}
      </div>

      <Cell label="Target" value={price(position.take_profit_price)} />

      <div className="min-w-[7rem]">
        <p className="label">Unrealized</p>
        <p className={cn('tnum text-sm font-semibold', pnlColor(position.unrealized_pnl))}>
          {thb(position.unrealized_pnl, { sign: true })}{' '}
          <span className="text-xs font-normal">({pct(position.unrealized_pct, { sign: true })})</span>
        </p>
      </div>

      <div className="ml-auto flex items-center gap-2">
        {position.breakeven_moved && <Badge tone="up">BE</Badge>}
        {position.partial_tp_taken && <Badge tone="accent">Partial TP</Badge>}
        <Badge tone={position.status === 'OPEN' ? 'neutral' : 'warn'}>{position.status}</Badge>
        {actions}
      </div>
    </div>
  )
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-[5.5rem]">
      <p className="label">{label}</p>
      <p className="tnum text-sm text-ink">{value}</p>
    </div>
  )
}

/** A short block of explanatory copy used above risky or easily-misread screens. */
export function NoticeBox({
  tone = 'info',
  title,
  children,
}: {
  tone?: 'info' | 'warning' | 'danger'
  title: string
  children: ReactNode
}) {
  const styles = {
    info: 'border-accent/25 bg-accent/8 text-accent',
    warning: 'border-warn/25 bg-warn/8 text-warn',
    danger: 'border-down/30 bg-down/10 text-down',
  }[tone]

  return (
    <div className={cn('rounded-md border px-3 py-2.5', styles)}>
      <p className="text-xs font-semibold">{title}</p>
      <div className="mt-1 text-xs text-ink-muted">{children}</div>
    </div>
  )
}
