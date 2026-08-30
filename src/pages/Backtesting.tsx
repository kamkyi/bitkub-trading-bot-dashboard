import { useState } from 'react'
import { Download, FlaskRound, Play } from 'lucide-react'
import { Badge, Button, EmptyState, Field, Input, NativeSelect, Panel, PanelBody, PanelHeader, Stat } from '@/components/ui/primitives'
import { DataTable, type Column } from '@/components/domain/DataTable'
import { EquityCurveChart } from '@/components/charts/PnlCharts'
import { NoticeBox, PageHeader } from '@/components/domain/Shared'
import { useToast } from '@/components/ui/toast'
import { useBacktest, useBacktests, useRunBacktest, useSettings, useWatchlist } from '@/hooks/queries'
import { ApiError, downloadUrl } from '@/lib/api'
import { dateTime, pct, pnlColor, thb } from '@/lib/format'
import type { Backtest } from '@/lib/types'

const TIMEFRAMES = ['5m', '15m', '1h', '4h', '1d']

export default function BacktestingPage() {
  const { data: list, isLoading } = useBacktests()
  const { data: watchlist } = useWatchlist()
  const { data: settings } = useSettings()
  const run = useRunBacktest()
  const { notify } = useToast()

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const { data: detail } = useBacktest(selectedId)

  const [symbols, setSymbols] = useState<string[]>([])
  const [timeframe, setTimeframe] = useState('1h')
  const [days, setDays] = useState(30)
  const [capital, setCapital] = useState('50000')
  const [strategy, setStrategy] = useState('')

  const availableSymbols = watchlist?.items.map((item) => item.symbol) ?? []
  const strategies = settings?.strategies ?? []
  const chosenStrategy = strategy || strategies[0]?.name || 'multi_timeframe_momentum'

  const submit = () => {
    if (symbols.length === 0) {
      notify('error', 'Select at least one symbol.')
      return
    }
    run.mutate(
      { symbols, timeframe, days, initial_capital: capital, strategy: chosenStrategy },
      {
        onSuccess: (result) => {
          notify('success', 'Backtest finished.')
          setSelectedId(result.id)
        },
        onError: (error) =>
          notify('error', 'Backtest failed', error instanceof ApiError ? error.message : String(error)),
      },
    )
  }

  const columns: Column<Backtest>[] = [
    { key: 'name', header: 'Name', render: (row) => <span className="font-medium text-ink">{row.name}</span> },
    { key: 'strategy', header: 'Strategy', render: (row) => <span className="text-xs text-ink-muted">{row.strategy}</span> },
    { key: 'symbols', header: 'Symbols', render: (row) => <span className="text-xs text-ink-muted">{row.symbols.join(', ')}</span> },
    { key: 'tf', header: 'TF', render: (row) => row.timeframe },
    {
      key: 'net',
      header: 'Net profit',
      align: 'right',
      className: 'tnum',
      render: (row) => {
        const net = row.metrics?.net_profit as string | undefined
        return net ? <span className={pnlColor(net)}>{thb(net, { sign: true })}</span> : '—'
      },
    },
    {
      key: 'trades',
      header: 'Trades',
      align: 'right',
      render: (row) => String(row.metrics?.trades ?? '—'),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge tone={row.status === 'completed' ? 'up' : row.status === 'failed' ? 'down' : 'warn'}>{row.status}</Badge>
      ),
    },
    { key: 'created', header: 'Run at', render: (row) => <span className="text-xs text-ink-muted">{dateTime(row.created_at)}</span> },
  ]

  return (
    <div className="space-y-4 p-4">
      <PageHeader
        title="Backtesting"
        description="Replays the same strategy, indicators and fee model against stored candles."
      />

      <NoticeBox tone="warning" title="A backtest is not a prediction">
        Results depend entirely on the stored history, the fee and slippage model, and the assumption
        that your orders would have filled at those prices without moving the market. Past results do
        not indicate future results, and no result here justifies enabling live trading.
      </NoticeBox>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel>
          <PanelHeader title="Run a backtest" icon={<FlaskRound className="h-4 w-4 text-accent" />} />
          <PanelBody className="space-y-3">
            <Field label="Symbols" hint="Only symbols with stored candle history can be tested.">
              <select
                multiple
                size={Math.min(6, Math.max(3, availableSymbols.length))}
                value={symbols}
                onChange={(event) =>
                  setSymbols([...event.target.selectedOptions].map((option) => option.value))
                }
                className="w-full rounded-md border border-white/8 bg-base-850 p-2 text-sm text-ink"
              >
                {availableSymbols.map((symbol) => (
                  <option key={symbol} value={symbol}>
                    {symbol}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Strategy">
              <NativeSelect value={chosenStrategy} onChange={(event) => setStrategy(event.target.value)}>
                {strategies.map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.display_name}
                  </option>
                ))}
              </NativeSelect>
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Timeframe">
                <NativeSelect value={timeframe} onChange={(event) => setTimeframe(event.target.value)}>
                  {TIMEFRAMES.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Days">
                <Input type="number" min={1} max={365} value={days} onChange={(event) => setDays(Number(event.target.value))} />
              </Field>
            </div>

            <Field label="Starting capital (THB)">
              <Input type="number" min={1} value={capital} onChange={(event) => setCapital(event.target.value)} />
            </Field>

            <Button variant="primary" className="w-full justify-center" loading={run.isPending} onClick={submit}>
              <Play className="h-3.5 w-3.5" />
              Run backtest
            </Button>

            {availableSymbols.length === 0 && (
              <p className="text-xs text-warn">
                The watchlist is empty, so there is nothing to test. Add symbols on the Markets page
                first.
              </p>
            )}
          </PanelBody>
        </Panel>

        <Panel className="lg:col-span-2">
          <PanelHeader title="Previous runs" description={`${list?.backtests.length ?? 0} results`} />
          <DataTable
            columns={columns}
            rows={list?.backtests ?? []}
            loading={isLoading}
            rowKey={(row) => row.id}
            onRowClick={(row) => setSelectedId(row.id)}
            empty={<EmptyState title="No backtests yet" description="Run one from the panel on the left." />}
          />
        </Panel>
      </div>

      {detail && <BacktestDetail backtest={detail} />}
    </div>
  )
}

function BacktestDetail({ backtest }: { backtest: Backtest }) {
  const metrics = (backtest.metrics ?? {}) as Record<string, string | number | null>
  const curve = backtest.equity_curve ?? []

  if (backtest.status === 'failed') {
    return (
      <Panel className="border-down/25">
        <PanelHeader title={`${backtest.name} — failed`} />
        <PanelBody>
          <p className="text-xs text-down">{backtest.error ?? 'No error detail was recorded.'}</p>
        </PanelBody>
      </Panel>
    )
  }

  return (
    <Panel>
      <PanelHeader
        title={backtest.name}
        description={`${backtest.strategy} · ${backtest.symbols.join(', ')} · ${backtest.timeframe} · ${dateTime(
          backtest.start_at,
        )} → ${dateTime(backtest.end_at)}`}
        actions={
          <div className="flex gap-2">
            <a
              href={downloadUrl(`/backtests/${backtest.id}/export.csv`)}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-white/5 bg-base-750 px-2.5 text-xs hover:bg-base-700"
            >
              <Download className="h-3 w-3" /> CSV
            </a>
            <a
              href={downloadUrl(`/backtests/${backtest.id}/export.json`)}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-white/5 bg-base-750 px-2.5 text-xs hover:bg-base-700"
            >
              <Download className="h-3 w-3" /> JSON
            </a>
          </div>
        }
      />
      <PanelBody className="space-y-4">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <Stat label="Net profit" value={thb(metrics.net_profit as string, { sign: true })} tone={pnlColor(metrics.net_profit as string)} />
          <Stat label="Return" value={pct(metrics.return_pct as string, { sign: true })} tone={pnlColor(metrics.return_pct as string)} />
          <Stat label="Trades" value={String(metrics.trades ?? 0)} sub={`${metrics.wins ?? 0}W / ${metrics.losses ?? 0}L`} />
          <Stat label="Win rate" value={pct(metrics.win_rate_pct as string)} />
          <Stat label="Profit factor" value={(metrics.profit_factor as string) ?? '—'} />
          <Stat label="Max drawdown" value={thb(metrics.max_drawdown as string)} tone="text-down" />
          <Stat label="Expectancy" value={`${thb(metrics.expectancy as string, { sign: true, decimals: 2 })} ฿`} />
          <Stat label="Average win" value={thb(metrics.average_win as string, { decimals: 2 })} tone="text-up" />
          <Stat label="Average loss" value={thb(metrics.average_loss as string, { decimals: 2 })} tone="text-down" />
          <Stat label="Largest win" value={thb(metrics.largest_win as string, { sign: true, decimals: 2 })} tone="text-up" />
          <Stat label="Largest loss" value={thb(metrics.largest_loss as string, { sign: true, decimals: 2 })} tone="text-down" />
          <Stat label="Fees modelled" value={thb(metrics.fees as string)} tone="text-warn" />
        </div>

        {curve.length > 0 && (
          <div className="border-t border-white/5 pt-4">
            <p className="label mb-2">Equity curve</p>
            <EquityCurveChart points={curve} />
          </div>
        )}

        <p className="text-2xs leading-relaxed text-ink-faint">
          Fees and slippage are modelled, not measured. Real fills differ. Treat every figure above as
          an upper bound on what the same rules would have achieved.
        </p>
      </PanelBody>
    </Panel>
  )
}
