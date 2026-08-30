import { useMemo, useState } from 'react'
import { Badge, EmptyState, NativeSelect, Panel, PanelBody, PanelHeader } from '@/components/ui/primitives'
import { DataTable, type Column } from '@/components/domain/DataTable'
import { PageHeader } from '@/components/domain/Shared'
import { useOrders } from '@/hooks/queries'
import { dateTime, price, qty, thb, timeAgo } from '@/lib/format'
import type { Order } from '@/lib/types'

const STATUS_TONE: Record<string, 'up' | 'down' | 'warn' | 'neutral' | 'accent'> = {
  FILLED: 'up',
  PARTIALLY_FILLED: 'accent',
  SUBMITTED: 'warn',
  PENDING: 'warn',
  CANCELLED: 'neutral',
  REJECTED: 'down',
  FAILED: 'down',
  EXPIRED: 'neutral',
}

export default function OrdersPage() {
  const { data, isLoading } = useOrders()
  const [status, setStatus] = useState('all')
  const [expanded, setExpanded] = useState<number | null>(null)

  // Memoised so the derived lists below don't recompute on every render just
  // because `?? []` produced a fresh array reference.
  const orders = useMemo(() => data?.orders ?? [], [data])
  const rows = useMemo(
    () => (status === 'all' ? orders : orders.filter((order) => order.status === status)),
    [orders, status],
  )
  const statuses = useMemo(() => [...new Set(orders.map((order) => order.status))].sort(), [orders])

  const columns: Column<Order>[] = [
    { key: 'time', header: 'Created', render: (row) => <span className="text-ink-muted">{timeAgo(row.created_at)}</span> },
    { key: 'symbol', header: 'Symbol', render: (row) => <span className="font-semibold">{row.symbol}</span> },
    {
      key: 'side',
      header: 'Side',
      render: (row) => (
        <span className={row.side === 'buy' ? 'font-semibold text-up' : 'font-semibold text-down'}>
          {row.side.toUpperCase()}
        </span>
      ),
    },
    { key: 'type', header: 'Type', render: (row) => <span className="text-xs text-ink-muted">{row.type}</span> },
    { key: 'intent', header: 'Intent', render: (row) => <span className="text-xs text-ink-muted">{row.intent}</span> },
    {
      key: 'requested',
      header: 'Requested',
      align: 'right',
      className: 'tnum',
      render: (row) =>
        row.requested_quote_amount ? `${thb(row.requested_quote_amount)} ฿` : qty(row.requested_base_qty),
    },
    { key: 'filled', header: 'Filled qty', align: 'right', className: 'tnum', render: (row) => qty(row.filled_base_qty) },
    { key: 'avg', header: 'Avg price', align: 'right', className: 'tnum', render: (row) => price(row.avg_fill_price) },
    { key: 'fee', header: 'Fee', align: 'right', className: 'tnum', render: (row) => thb(row.fee_paid, { decimals: 2 }) },
    { key: 'slip', header: 'Slippage', align: 'right', className: 'tnum', render: (row) => thb(row.slippage_cost, { decimals: 2 }) },
    { key: 'status', header: 'Status', render: (row) => <Badge tone={STATUS_TONE[row.status] ?? 'neutral'}>{row.status}</Badge> },
  ]

  const selected = rows.find((order) => order.id === expanded) ?? null

  return (
    <div className="space-y-4 p-4">
      <PageHeader
        title="Orders"
        description="Every order this bot submitted, in both paper and live mode, with its fills and costs."
      />

      <Panel>
        <PanelHeader
          title="Order log"
          description={`${rows.length} orders · mode ${data?.mode ?? '—'}`}
          actions={
            <NativeSelect value={status} onChange={(event) => setStatus(event.target.value)} className="h-8 w-44 text-xs">
              <option value="all">All statuses</option>
              {statuses.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </NativeSelect>
          }
        />
        <DataTable
          columns={columns}
          rows={rows}
          loading={isLoading}
          rowKey={(row) => row.id}
          onRowClick={(row) => setExpanded(expanded === row.id ? null : row.id)}
          empty={
            <EmptyState
              title="No orders recorded"
              description="Zero orders is a valid state — the bot only submits when a signal clears the Risk Manager."
            />
          }
        />
      </Panel>

      {selected && (
        <Panel>
          <PanelHeader
            title={`Order ${selected.id} · ${selected.symbol}`}
            description={selected.reason ?? undefined}
            actions={
              <button className="text-xs text-ink-faint hover:text-ink" onClick={() => setExpanded(null)}>
                Close
              </button>
            }
          />
          <PanelBody className="space-y-4">
            <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              <Item label="Client order id" value={selected.client_order_id} mono />
              <Item label="Exchange order id" value={selected.exchange_order_id ?? '—'} mono />
              <Item label="Created" value={dateTime(selected.created_at)} />
              <Item label="Closed" value={dateTime(selected.closed_at)} />
              <Item label="Filled quote" value={`${thb(selected.filled_quote_amount)} ฿`} />
              <Item label="Fee paid" value={`${thb(selected.fee_paid, { decimals: 4 })} ฿`} />
              <Item label="Slippage cost" value={`${thb(selected.slippage_cost, { decimals: 4 })} ฿`} />
              <Item label="Mode" value={selected.mode} />
            </dl>

            {selected.error && (
              <div className="rounded border border-down/30 bg-down/10 p-2.5 text-xs text-down">
                <span className="font-semibold">Error: </span>
                {selected.error}
              </div>
            )}

            <div>
              <p className="label mb-1.5">Fills ({selected.fills.length})</p>
              {selected.fills.length === 0 ? (
                <p className="text-xs text-ink-faint">This order produced no fills.</p>
              ) : (
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-white/8">
                      <th className="th">Time</th>
                      <th className="th text-right">Price</th>
                      <th className="th text-right">Qty</th>
                      <th className="th text-right">Quote</th>
                      <th className="th text-right">Fee</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selected.fills.map((fill, index) => (
                      <tr key={index} className="border-b border-white/5">
                        <td className="td text-ink-muted">{dateTime(fill.filled_at)}</td>
                        <td className="td tnum text-right">{price(fill.price)}</td>
                        <td className="td tnum text-right">{qty(fill.base_qty)}</td>
                        <td className="td tnum text-right">{thb(fill.quote_amount)}</td>
                        <td className="td tnum text-right">{thb(fill.fee, { decimals: 4 })}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </PanelBody>
        </Panel>
      )}
    </div>
  )
}

function Item({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="label">{label}</dt>
      <dd className={mono ? 'mt-0.5 truncate font-mono text-2xs text-ink' : 'mt-0.5 truncate text-ink'} title={value}>
        {value}
      </dd>
    </div>
  )
}
