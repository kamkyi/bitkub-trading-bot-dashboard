import { useState } from 'react'
import { Coins, XCircle } from 'lucide-react'
import { Button, EmptyState, NativeSelect, Panel, PanelBody, PanelHeader, Stat } from '@/components/ui/primitives'
import { Dialog } from '@/components/ui/dialog'
import { DataTable, type Column } from '@/components/domain/DataTable'
import { NoticeBox, PageHeader, PositionRow } from '@/components/domain/Shared'
import { useToast } from '@/components/ui/toast'
import { useClosePosition, usePositions } from '@/hooks/queries'
import { ApiError } from '@/lib/api'
import { dateTime, duration, pct, pnlColor, price, qty, thb, toNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Position } from '@/lib/types'

export default function PositionsPage() {
  const { data: open, isLoading } = usePositions('OPEN')
  const { data: closed } = usePositions('CLOSED')
  const [closing, setClosing] = useState<Position | null>(null)
  const [fraction, setFraction] = useState('1')
  const closePosition = useClosePosition()
  const { notify } = useToast()

  const positions = open?.positions ?? []
  const unprotected = positions.filter((position) => !position.stop_price)
  const totalUnrealized = positions.reduce((sum, position) => sum + toNumber(position.unrealized_pnl), 0)
  const totalCost = positions.reduce((sum, position) => sum + toNumber(position.cost_basis), 0)

  const submitClose = async () => {
    if (!closing) return
    const value = Number(fraction)
    try {
      await closePosition.mutateAsync({
        id: closing.id,
        fraction: value >= 1 ? undefined : value,
      })
      notify('success', `Close order submitted for ${closing.symbol}.`)
      setClosing(null)
      setFraction('1')
    } catch (error) {
      notify('error', 'Close failed', error instanceof ApiError ? error.message : String(error))
    }
  }

  const closedColumns: Column<Position>[] = [
    { key: 'symbol', header: 'Symbol', render: (row) => <span className="font-semibold">{row.symbol}</span> },
    { key: 'qty', header: 'Qty', align: 'right', className: 'tnum', render: (row) => qty(row.initial_base_qty) },
    { key: 'entry', header: 'Entry', align: 'right', className: 'tnum', render: (row) => price(row.avg_entry_price) },
    { key: 'cost', header: 'Cost', align: 'right', className: 'tnum', render: (row) => thb(row.cost_basis) },
    {
      key: 'realized',
      header: 'Realized',
      align: 'right',
      className: 'tnum',
      render: (row) => <span className={pnlColor(row.realized_pnl)}>{thb(row.realized_pnl, { sign: true })}</span>,
    },
    { key: 'fees', header: 'Fees', align: 'right', className: 'tnum', render: (row) => thb(toNumber(row.entry_fees) + toNumber(row.exit_fees)) },
    { key: 'reason', header: 'Exit', render: (row) => <span className="text-xs text-ink-muted">{row.exit_reason ?? '—'}</span> },
    { key: 'closed', header: 'Closed', render: (row) => <span className="text-xs text-ink-muted">{dateTime(row.closed_at)}</span> },
    {
      key: 'held',
      header: 'Held',
      align: 'right',
      render: (row) =>
        row.opened_at && row.closed_at
          ? duration(Math.round((new Date(row.closed_at).getTime() - new Date(row.opened_at).getTime()) / 1000))
          : '—',
    },
  ]

  return (
    <div className="space-y-4 p-4">
      <PageHeader
        title="Positions"
        description="Open exposure and its exit conditions. Closing here submits a real exit order through the normal order path."
      />

      {unprotected.length > 0 && (
        <NoticeBox tone="danger" title={`${unprotected.length} position(s) have no stop recorded`}>
          A position without a defined exit is unmanaged risk. Close it, or investigate why the stop
          is missing before starting the bot again.
        </NoticeBox>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Panel>
          <PanelBody>
            <Stat label="Open positions" value={String(positions.length)} sub={`Mode: ${open?.mode ?? '—'}`} />
          </PanelBody>
        </Panel>
        <Panel>
          <PanelBody>
            <Stat label="Deployed cost basis" value={`${thb(totalCost)} THB`} />
          </PanelBody>
        </Panel>
        <Panel>
          <PanelBody>
            <Stat
              label="Total unrealized"
              value={`${thb(totalUnrealized, { sign: true })} THB`}
              tone={pnlColor(totalUnrealized)}
            />
          </PanelBody>
        </Panel>
      </div>

      <Panel>
        <PanelHeader title="Open" icon={<Coins className="h-4 w-4 text-accent" />} />
        {isLoading ? (
          <PanelBody>
            <p className="text-xs text-ink-faint">Loading…</p>
          </PanelBody>
        ) : positions.length === 0 ? (
          <EmptyState
            title="No open positions"
            description="Cash is a position. The bot stays flat unless a setup clears every risk check."
          />
        ) : (
          <div className="divide-y divide-white/5">
            {positions.map((position) => (
              <PositionRow
                key={position.id}
                position={position}
                actions={
                  <Button size="sm" variant="danger" onClick={() => setClosing(position)}>
                    <XCircle className="h-3.5 w-3.5" />
                    Close
                  </Button>
                }
              />
            ))}
          </div>
        )}
      </Panel>

      <Panel>
        <PanelHeader title="Closed" description={`${closed?.positions.length ?? 0} historical positions`} />
        <DataTable
          columns={closedColumns}
          rows={closed?.positions ?? []}
          rowKey={(row) => row.id}
          empty={<EmptyState title="No closed positions yet" />}
        />
      </Panel>

      <Dialog
        open={closing !== null}
        onOpenChange={(next) => !next && setClosing(null)}
        tone="danger"
        title={`Close ${closing?.symbol ?? ''}?`}
        description="This submits a sell order immediately. It is subject to the same risk checks, exchange limits and fees as any other order."
        footer={
          <>
            <Button variant="ghost" onClick={() => setClosing(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={closePosition.isPending} onClick={() => void submitClose()}>
              Submit close order
            </Button>
          </>
        }
      >
        {closing && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="label">Quantity held</p>
                <p className="tnum mt-0.5">{qty(closing.base_qty)}</p>
              </div>
              <div>
                <p className="label">Average entry</p>
                <p className="tnum mt-0.5">{price(closing.avg_entry_price)}</p>
              </div>
              <div>
                <p className="label">Last price</p>
                <p className="tnum mt-0.5">{price(closing.current_price)}</p>
              </div>
              <div>
                <p className="label">Unrealized</p>
                <p className={cn('tnum mt-0.5', pnlColor(closing.unrealized_pnl))}>
                  {thb(closing.unrealized_pnl, { sign: true })} ({pct(closing.unrealized_pct, { sign: true })})
                </p>
              </div>
            </div>

            <label className="block">
              <span className="label">How much to close</span>
              <NativeSelect value={fraction} onChange={(event) => setFraction(event.target.value)} className="mt-1.5">
                <option value="1">Everything (100%)</option>
                <option value="0.75">Three quarters (75%)</option>
                <option value="0.5">Half (50%)</option>
                <option value="0.25">A quarter (25%)</option>
              </NativeSelect>
            </label>

            <p className="text-2xs text-ink-faint">
              Exchange minimum order sizes still apply. If the remaining amount would fall below the
              minimum, the backend rejects the partial close rather than leaving an untradeable dust
              position.
            </p>
          </div>
        )}
      </Dialog>
    </div>
  )
}
