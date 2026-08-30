import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Star, StarOff } from 'lucide-react'
import { Badge, Button, NativeSelect, Panel, PanelBody, PanelHeader, Skeleton, Stat } from '@/components/ui/primitives'
import { CandleChart, RsiChart } from '@/components/charts/CandleChart'
import { ScoreBadge, ScoreBreakdown } from '@/components/domain/ScoreBadge'
import { ReasonList } from '@/components/domain/ReasonList'
import { PageHeader } from '@/components/domain/Shared'
import { useToast } from '@/components/ui/toast'
import { useCandles, useLatestSignals, usePositions, useWatchlist, useWatchlistMutation } from '@/hooks/queries'
import { ApiError } from '@/lib/api'
import { dateTime, pct, price, thb, timeAgo } from '@/lib/format'

const TIMEFRAMES = ['5m', '15m', '1h', '4h', '1d'] as const

export default function MarketDetailPage() {
  const { symbol = '' } = useParams()
  const [timeframe, setTimeframe] = useState<string>('1h')
  const { data: candles, isLoading } = useCandles(symbol, timeframe)
  const { data: signals } = useLatestSignals()
  const { data: positions } = usePositions('OPEN')
  const { data: watchlist } = useWatchlist()
  const mutations = useWatchlistMutation()
  const { notify } = useToast()

  const signal = signals?.signals.find((item) => item.symbol === symbol)
  const position = positions?.positions.find((item) => item.symbol === symbol)
  const watched = watchlist?.items.find((item) => item.symbol === symbol)
  const snapshot = (candles?.snapshot ?? {}) as Record<string, number | string | null>

  const toggleWatch = async () => {
    try {
      if (watched) {
        await mutations.remove.mutateAsync(watched.id)
        notify('info', `${symbol} removed from the watchlist.`)
      } else {
        await mutations.add.mutateAsync({ symbol })
        notify('success', `${symbol} added to the watchlist.`)
      }
    } catch (error) {
      notify('error', 'Watchlist update failed', error instanceof ApiError ? error.message : String(error))
    }
  }

  return (
    <div className="space-y-4 p-4">
      <PageHeader
        title={symbol}
        description={
          <span className="flex items-center gap-2">
            <Link to="/markets" className="inline-flex items-center gap-1 text-accent hover:underline">
              <ArrowLeft className="h-3 w-3" /> All markets
            </Link>
            {watched && <Badge tone="accent">on watchlist</Badge>}
            {position && <Badge tone="up">position open</Badge>}
          </span>
        }
        actions={
          <>
            <NativeSelect
              value={timeframe}
              onChange={(event) => setTimeframe(event.target.value)}
              className="h-8 w-24 text-xs"
            >
              {TIMEFRAMES.map((tf) => (
                <option key={tf} value={tf}>
                  {tf}
                </option>
              ))}
            </NativeSelect>
            <Button size="sm" variant="secondary" onClick={() => void toggleWatch()}>
              {watched ? <StarOff className="h-3.5 w-3.5" /> : <Star className="h-3.5 w-3.5" />}
              {watched ? 'Unwatch' : 'Watch'}
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <PanelHeader
            title={`${symbol} · ${timeframe}`}
            description={
              candles?.candles.length
                ? `${candles.candles.length} stored candles · last ${dateTime(
                    new Date((candles.candles.at(-1)?.time ?? 0) * 1000).toISOString(),
                  )}`
                : 'Waiting for stored candle history'
            }
          />
          <PanelBody className="pt-0">
            {isLoading ? (
              <Skeleton className="h-[380px] w-full" />
            ) : (
              <>
                {/* Remounting on timeframe change is intentional: a new series
                    scale should start fitted rather than inheriting the old zoom. */}
                <CandleChart key={`${symbol}-${timeframe}`} data={candles} />
                <div className="mt-3 border-t border-white/5 pt-3">
                  <p className="label mb-1">RSI (14)</p>
                  <RsiChart key={`rsi-${symbol}-${timeframe}`} data={candles} />
                </div>
              </>
            )}
          </PanelBody>
        </Panel>

        <div className="space-y-4">
          <Panel>
            <PanelHeader title="Latest evaluation" />
            <PanelBody>
              {signal ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="label">Decision</p>
                      <p className="mt-0.5 text-sm font-semibold text-ink">{signal.signal.replace('_', ' ')}</p>
                      <p className="text-2xs text-ink-faint">{timeAgo(signal.created_at)}</p>
                    </div>
                    <ScoreBadge score={signal.score} decision={signal.signal} />
                  </div>

                  <ScoreBreakdown components={signal.components} />

                  <dl className="grid grid-cols-2 gap-2 border-t border-white/5 pt-3 text-xs">
                    <Field label="Price" value={price(signal.price)} />
                    <Field label="ATR" value={price(signal.atr)} />
                    <Field label="Suggested stop" value={price(signal.suggested_stop)} />
                    <Field label="Suggested target" value={price(signal.suggested_take_profit)} />
                    <Field label="Reward:risk" value={signal.reward_risk ?? '—'} />
                    <Field label="Spread" value={pct(signal.spread_pct)} />
                  </dl>

                  <div className="border-t border-white/5 pt-3">
                    <ReasonList reasons={signal.reasons} risks={signal.risks} dense />
                  </div>

                  {signal.rejection_reason && (
                    <p className="rounded border border-warn/25 bg-warn/8 p-2 text-xs text-warn">
                      Not acted on: {signal.rejection_reason}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-ink-faint">
                  No evaluation recorded for {symbol}. Add it to the watchlist for the scanner to
                  start assessing it.
                </p>
              )}
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader title="Indicator snapshot" description={`Computed on the ${timeframe} series`} />
            <PanelBody className="grid grid-cols-2 gap-3">
              {Object.entries(snapshot)
                .filter(([, value]) => typeof value === 'number' || typeof value === 'string')
                .slice(0, 12)
                .map(([key, value]) => (
                  <Field
                    key={key}
                    label={key.replace(/_/g, ' ')}
                    value={typeof value === 'number' ? value.toLocaleString('en-US', { maximumFractionDigits: 6 }) : String(value)}
                  />
                ))}
              {Object.keys(snapshot).length === 0 && (
                <p className="col-span-2 text-xs text-ink-faint">Not enough candle history yet.</p>
              )}
            </PanelBody>
          </Panel>

          {position && (
            <Panel>
              <PanelHeader title="Your position" />
              <PanelBody className="grid grid-cols-2 gap-3">
                <Stat label="Entry" value={price(position.avg_entry_price)} />
                <Stat label="Stop" value={price(position.stop_price)} />
                <Stat label="Cost basis" value={`${thb(position.cost_basis)} ฿`} />
                <Stat label="Unrealized" value={thb(position.unrealized_pnl, { sign: true })} />
              </PanelBody>
            </Panel>
          )}
        </div>
      </div>
    </div>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="label">{label}</dt>
      <dd className="tnum mt-0.5 text-sm text-ink">{value}</dd>
    </div>
  )
}
