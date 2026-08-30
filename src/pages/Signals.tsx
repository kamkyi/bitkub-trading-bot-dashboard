import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity } from 'lucide-react'
import { Badge, EmptyState, NativeSelect, Panel, PanelBody, PanelHeader } from '@/components/ui/primitives'
import { DataTable, type Column } from '@/components/domain/DataTable'
import { DecisionLabel, ScoreBadge, ScoreBreakdown } from '@/components/domain/ScoreBadge'
import { ReasonList } from '@/components/domain/ReasonList'
import { PageHeader } from '@/components/domain/Shared'
import { useLatestSignals, useSignals } from '@/hooks/queries'
import { pct, price, timeAgo } from '@/lib/format'
import type { Signal } from '@/lib/types'

export default function SignalsPage() {
  const { data: latest } = useLatestSignals()
  const { data: history, isLoading } = useSignals(150)
  const [decision, setDecision] = useState('all')
  const [selected, setSelected] = useState<Signal | null>(null)

  const rows = useMemo(() => {
    const all = history?.signals ?? []
    return decision === 'all' ? all : all.filter((signal) => signal.signal === decision)
  }, [history, decision])

  const columns: Column<Signal>[] = [
    { key: 'time', header: 'When', render: (row) => <span className="text-ink-muted">{timeAgo(row.created_at)}</span> },
    {
      key: 'symbol',
      header: 'Symbol',
      render: (row) => (
        <Link to={`/markets/${row.symbol}`} className="font-semibold text-ink hover:text-accent" onClick={(e) => e.stopPropagation()}>
          {row.symbol}
        </Link>
      ),
    },
    { key: 'score', header: 'Score', align: 'center', render: (row) => <ScoreBadge score={row.score} decision={row.signal} size="sm" /> },
    { key: 'decision', header: 'Decision', render: (row) => <DecisionLabel decision={row.signal} /> },
    { key: 'price', header: 'Price', align: 'right', className: 'tnum', render: (row) => price(row.price) },
    { key: 'stop', header: 'Stop', align: 'right', className: 'tnum', render: (row) => price(row.suggested_stop) },
    { key: 'rr', header: 'R:R', align: 'right', className: 'tnum', render: (row) => row.reward_risk ?? '—' },
    { key: 'spread', header: 'Spread', align: 'right', className: 'tnum', render: (row) => pct(row.spread_pct) },
    {
      key: 'acted',
      header: 'Outcome',
      render: (row) =>
        row.acted_on ? (
          <Badge tone="up">acted on</Badge>
        ) : row.rejection_reason ? (
          <span className="text-xs text-ink-faint" title={row.rejection_reason}>
            {row.rejection_reason.length > 44 ? `${row.rejection_reason.slice(0, 44)}…` : row.rejection_reason}
          </span>
        ) : (
          <span className="text-xs text-ink-faint">—</span>
        ),
    },
  ]

  return (
    <div className="space-y-4 p-4">
      <PageHeader
        title="Signals"
        description="Every evaluation the strategy produced, with the evidence behind it. A signal is a proposal — the Risk Manager decides separately whether it becomes an order."
      />

      <Panel>
        <PanelHeader
          title="Current view per symbol"
          description={latest ? `Generated ${timeAgo(latest.generated_at)}` : undefined}
          icon={<Activity className="h-4 w-4 text-accent" />}
        />
        {latest && latest.signals.length > 0 ? (
          <PanelBody className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {latest.signals.map((signal) => (
              <button
                key={signal.id}
                onClick={() => setSelected(signal)}
                className="rounded-md border border-white/5 bg-base-850 p-3 text-left transition-colors hover:border-accent/30"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-ink">{signal.symbol}</span>
                  <ScoreBadge score={signal.score} decision={signal.signal} size="sm" />
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <DecisionLabel decision={signal.signal} />
                  <span className="text-2xs text-ink-faint">{timeAgo(signal.created_at)}</span>
                </div>
                <div className="mt-2.5">
                  <ScoreBreakdown components={signal.components} />
                </div>
              </button>
            ))}
          </PanelBody>
        ) : (
          <EmptyState
            title="No evaluations yet"
            description="The scanner records a signal for each watchlist symbol on every cycle. Start the bot, or add symbols to the watchlist."
          />
        )}
      </Panel>

      <Panel>
        <PanelHeader
          title="Signal history"
          description={`${rows.length} evaluations`}
          actions={
            <NativeSelect value={decision} onChange={(event) => setDecision(event.target.value)} className="h-8 w-40 text-xs">
              <option value="all">All decisions</option>
              <option value="BUY_CANDIDATE">Buy candidates</option>
              <option value="WATCH">Watch</option>
              <option value="WAIT">Wait</option>
            </NativeSelect>
          }
        />
        <DataTable
          columns={columns}
          rows={rows}
          loading={isLoading}
          rowKey={(row) => row.id}
          onRowClick={setSelected}
          empty={<EmptyState title="No signals matched this filter" />}
        />
      </Panel>

      {selected && (
        <Panel>
          <PanelHeader
            title={`${selected.symbol} · score ${selected.score}`}
            description={`${selected.strategy} · ${timeAgo(selected.created_at)}${
              selected.data_age_seconds !== null ? ` · data age ${selected.data_age_seconds}s` : ''
            }`}
            actions={
              <button className="text-xs text-ink-faint hover:text-ink" onClick={() => setSelected(null)}>
                Close
              </button>
            }
          />
          <PanelBody className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <ScoreBreakdown components={selected.components} />
              <dl className="grid grid-cols-2 gap-2 border-t border-white/5 pt-3 text-xs">
                <div>
                  <dt className="label">Price</dt>
                  <dd className="tnum">{price(selected.price)}</dd>
                </div>
                <div>
                  <dt className="label">ATR</dt>
                  <dd className="tnum">{price(selected.atr)}</dd>
                </div>
                <div>
                  <dt className="label">Suggested stop</dt>
                  <dd className="tnum">{price(selected.suggested_stop)}</dd>
                </div>
                <div>
                  <dt className="label">Suggested target</dt>
                  <dd className="tnum">{price(selected.suggested_take_profit)}</dd>
                </div>
                <div>
                  <dt className="label">Volatility</dt>
                  <dd className="tnum">{pct(selected.volatility_pct)}</dd>
                </div>
                <div>
                  <dt className="label">Spread</dt>
                  <dd className="tnum">{pct(selected.spread_pct)}</dd>
                </div>
              </dl>
            </div>
            <ReasonList reasons={selected.reasons} risks={selected.risks} />
          </PanelBody>
        </Panel>
      )}
    </div>
  )
}
