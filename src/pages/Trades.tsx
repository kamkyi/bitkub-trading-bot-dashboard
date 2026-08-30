import { useMemo } from 'react'
import { Download } from 'lucide-react'
import { Badge, EmptyState, Panel, PanelBody, PanelHeader, Stat } from '@/components/ui/primitives'
import { DataTable, type Column } from '@/components/domain/DataTable'
import { PageHeader } from '@/components/domain/Shared'
import { SymbolPerformanceChart, WinLossChart } from '@/components/charts/PnlCharts'
import { useTrades } from '@/hooks/queries'
import { dateTime, duration, pct, pnlColor, price, qty, thb, toNumber } from '@/lib/format'
import type { Trade } from '@/lib/types'

export default function TradesPage() {
  const { data, isLoading } = useTrades()
  const trades = useMemo(() => data?.trades ?? [], [data])

  const summary = useMemo(() => {
    const wins = trades.filter((trade) => trade.is_win).length
    const net = trades.reduce((sum, trade) => sum + toNumber(trade.net_pnl), 0)
    const gross = trades.reduce((sum, trade) => sum + toNumber(trade.gross_pnl), 0)
    const fees = trades.reduce((sum, trade) => sum + toNumber(trade.entry_fee) + toNumber(trade.exit_fee), 0)
    const slippage = trades.reduce((sum, trade) => sum + toNumber(trade.slippage_cost), 0)
    return { wins, losses: trades.length - wins, net, gross, fees, slippage }
  }, [trades])

  const bySymbol = useMemo(() => {
    const totals = new Map<string, number>()
    for (const trade of trades) {
      totals.set(trade.symbol, (totals.get(trade.symbol) ?? 0) + toNumber(trade.net_pnl))
    }
    return [...totals.entries()]
      .map(([symbol, net]) => ({ symbol, net }))
      .sort((a, b) => b.net - a.net)
  }, [trades])

  const columns: Column<Trade>[] = [
    { key: 'closed', header: 'Closed', render: (row) => <span className="text-ink-muted">{dateTime(row.closed_at)}</span> },
    { key: 'symbol', header: 'Symbol', render: (row) => <span className="font-semibold">{row.symbol}</span> },
    { key: 'qty', header: 'Qty', align: 'right', className: 'tnum', render: (row) => qty(row.base_qty) },
    { key: 'entry', header: 'Entry', align: 'right', className: 'tnum', render: (row) => price(row.entry_price) },
    { key: 'exit', header: 'Exit', align: 'right', className: 'tnum', render: (row) => price(row.exit_price) },
    {
      key: 'gross',
      header: 'Gross',
      align: 'right',
      className: 'tnum',
      render: (row) => <span className={pnlColor(row.gross_pnl)}>{thb(row.gross_pnl, { sign: true, decimals: 2 })}</span>,
    },
    {
      key: 'costs',
      header: 'Fees + slip',
      align: 'right',
      className: 'tnum',
      render: (row) => (
        <span className="text-ink-muted">
          {thb(toNumber(row.entry_fee) + toNumber(row.exit_fee) + toNumber(row.slippage_cost), { decimals: 2 })}
        </span>
      ),
    },
    {
      key: 'net',
      header: 'Net',
      align: 'right',
      className: 'tnum',
      render: (row) => (
        <span className={`font-semibold ${pnlColor(row.net_pnl)}`}>{thb(row.net_pnl, { sign: true, decimals: 2 })}</span>
      ),
    },
    { key: 'return', header: 'Return', align: 'right', className: 'tnum', render: (row) => pct(row.return_pct, { sign: true }) },
    { key: 'held', header: 'Held', align: 'right', render: (row) => duration(row.hold_seconds) },
    { key: 'reason', header: 'Exit reason', render: (row) => <span className="text-xs text-ink-muted">{row.exit_reason ?? '—'}</span> },
    {
      key: 'result',
      header: '',
      render: (row) => <Badge tone={row.is_win ? 'up' : 'down'}>{row.is_win ? 'win' : 'loss'}</Badge>,
    },
  ]

  const csvHref = useMemo(() => {
    if (trades.length === 0) return null
    const header = 'closed_at,symbol,base_qty,entry_price,exit_price,gross_pnl,entry_fee,exit_fee,slippage_cost,net_pnl,return_pct,exit_reason'
    const lines = trades.map((trade) =>
      [
        trade.closed_at,
        trade.symbol,
        trade.base_qty,
        trade.entry_price,
        trade.exit_price,
        trade.gross_pnl,
        trade.entry_fee,
        trade.exit_fee,
        trade.slippage_cost,
        trade.net_pnl,
        trade.return_pct ?? '',
        trade.exit_reason ?? '',
      ].join(','),
    )
    return URL.createObjectURL(new Blob([[header, ...lines].join('\n')], { type: 'text/csv' }))
  }, [trades])

  return (
    <div className="space-y-4 p-4">
      <PageHeader
        title="Trade history"
        description="Completed round trips. Net P&L is always after fees and modelled slippage — gross numbers alone are misleading."
        actions={
          csvHref && (
            <a
              href={csvHref}
              download="trades.csv"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/5 bg-base-750 px-3 text-xs font-medium text-ink hover:bg-base-700"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </a>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Panel>
          <PanelBody>
            <Stat label="Net P&L" value={`${thb(summary.net, { sign: true })} THB`} tone={pnlColor(summary.net)} sub={`Gross ${thb(summary.gross, { sign: true })}`} />
          </PanelBody>
        </Panel>
        <Panel>
          <PanelBody>
            <Stat label="Trades" value={String(trades.length)} sub={`${summary.wins}W / ${summary.losses}L`} />
          </PanelBody>
        </Panel>
        <Panel>
          <PanelBody>
            <Stat
              label="Win rate"
              value={trades.length ? `${((summary.wins / trades.length) * 100).toFixed(1)}%` : '—'}
              sub="Wins ÷ total trades"
            />
          </PanelBody>
        </Panel>
        <Panel>
          <PanelBody>
            <Stat
              label="Total costs"
              value={`${thb(summary.fees + summary.slippage)} THB`}
              sub={`Fees ${thb(summary.fees)} · slippage ${thb(summary.slippage)}`}
              tone="text-warn"
            />
          </PanelBody>
        </Panel>
      </div>

      {trades.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel>
            <PanelHeader title="Win / loss split" />
            <PanelBody>
              <WinLossChart wins={summary.wins} losses={summary.losses} />
            </PanelBody>
          </Panel>
          <Panel className="lg:col-span-2">
            <PanelHeader title="Net contribution by symbol" />
            <PanelBody>
              <SymbolPerformanceChart data={bySymbol} />
            </PanelBody>
          </Panel>
        </div>
      )}

      <Panel>
        <PanelHeader title="All trades" description={`${trades.length} round trips · mode ${data?.mode ?? '—'}`} />
        <DataTable
          columns={columns}
          rows={trades}
          loading={isLoading}
          rowKey={(row) => row.id}
          empty={
            <EmptyState
              title="No completed trades"
              description="A day with zero trades is a valid outcome. The bot does not trade to fill a quota."
            />
          }
        />
      </Panel>
    </div>
  )
}
