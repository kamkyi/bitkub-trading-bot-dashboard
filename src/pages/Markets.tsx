import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, Pause, Play, RefreshCw, Search, Star, StarOff, Trash2 } from 'lucide-react'
import { Badge, Button, EmptyState, Input, Panel, PanelBody, PanelHeader } from '@/components/ui/primitives'
import { DataTable, type Column } from '@/components/domain/DataTable'
import { PageHeader } from '@/components/domain/Shared'
import { useToast } from '@/components/ui/toast'
import { useMarkets, useRefreshMarkets, useWatchlist, useWatchlistMutation } from '@/hooks/queries'
import { ApiError } from '@/lib/api'
import { pct, price, thb, timeAgo } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { MarketSummary, WatchlistItem } from '@/lib/types'

export default function MarketsPage() {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const { data: markets, isLoading } = useMarkets(query)
  const { data: watchlist } = useWatchlist()
  const refresh = useRefreshMarkets()
  const mutations = useWatchlistMutation()
  const { notify } = useToast()

  const onWatchlist = useMemo(
    () => new Set((watchlist?.items ?? []).map((item) => item.symbol)),
    [watchlist],
  )

  const full = (watchlist?.active_count ?? 0) >= (watchlist?.max_items ?? 0)

  const toggleWatch = async (market: MarketSummary) => {
    const existing = watchlist?.items.find((item) => item.symbol === market.symbol)
    try {
      if (existing) {
        await mutations.remove.mutateAsync(existing.id)
        notify('info', `${market.symbol} removed from the watchlist.`)
      } else {
        await mutations.add.mutateAsync({ symbol: market.symbol })
        notify('success', `${market.symbol} added to the watchlist.`)
      }
    } catch (error) {
      notify('error', 'Watchlist update failed', error instanceof ApiError ? error.message : String(error))
    }
  }

  const columns: Column<MarketSummary>[] = [
    {
      key: 'symbol',
      header: 'Symbol',
      render: (row) => (
        <div className="flex items-center gap-2">
          <span className="font-semibold text-ink">{row.symbol}</span>
          {onWatchlist.has(row.symbol) && <Badge tone="accent">watching</Badge>}
          {!row.tradable && <Badge tone="warn">not tradable</Badge>}
        </div>
      ),
    },
    { key: 'last', header: 'Last', align: 'right', className: 'tnum', render: (row) => price(row.last_price) },
    {
      key: 'change',
      header: '24h',
      align: 'right',
      className: 'tnum',
      render: (row) => (
        <span
          className={cn(
            Number(row.percent_change_24h ?? 0) > 0 ? 'text-up' : Number(row.percent_change_24h ?? 0) < 0 ? 'text-down' : 'text-ink-muted',
          )}
        >
          {pct(row.percent_change_24h, { sign: true })}
        </span>
      ),
    },
    {
      key: 'volume',
      header: '24h volume (THB)',
      align: 'right',
      className: 'tnum',
      render: (row) => thb(row.quote_volume_24h, { decimals: 0, compact: true }),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <div className="flex justify-end gap-1">
          <Button size="icon" variant="ghost" title="Open chart" onClick={(event) => { event.stopPropagation(); navigate(`/markets/${row.symbol}`) }}>
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            title={onWatchlist.has(row.symbol) ? 'Remove from watchlist' : 'Add to watchlist'}
            disabled={!onWatchlist.has(row.symbol) && (full || !row.tradable)}
            onClick={(event) => {
              event.stopPropagation()
              void toggleWatch(row)
            }}
          >
            {onWatchlist.has(row.symbol) ? (
              <StarOff className="h-4 w-4 text-warn" />
            ) : (
              <Star className="h-4 w-4" />
            )}
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-4 p-4">
      <PageHeader
        title="Markets"
        description="Bitkub's THB markets. Only symbols on the watchlist are ever scanned or traded."
        actions={
          <Button
            variant="secondary"
            size="sm"
            loading={refresh.isPending}
            onClick={() =>
              refresh.mutate(undefined, {
                onSuccess: (result) => notify('success', `${result.markets_refreshed} markets refreshed.`),
                onError: (error) => notify('error', 'Refresh failed', error.message),
              })
            }
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh catalogue
          </Button>
        }
      />

      <WatchlistPanel items={watchlist?.items ?? []} activeCount={watchlist?.active_count ?? 0} maxItems={watchlist?.max_items ?? 0} />

      <Panel>
        <PanelHeader
          title="All markets"
          description={`${markets?.markets.length ?? 0} shown`}
          actions={
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-faint" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search symbol"
                className="h-8 w-48 pl-8 text-xs"
              />
            </div>
          }
        />
        <DataTable
          columns={columns}
          rows={markets?.markets ?? []}
          loading={isLoading}
          rowKey={(row) => row.symbol}
          onRowClick={(row) => navigate(`/markets/${row.symbol}`)}
          empty={<EmptyState title="No markets matched" description="Try a different search, or refresh the catalogue." />}
        />
      </Panel>
    </div>
  )
}

function WatchlistPanel({
  items,
  activeCount,
  maxItems,
}: {
  items: WatchlistItem[]
  activeCount: number
  maxItems: number
}) {
  const mutations = useWatchlistMutation()
  const { notify } = useToast()

  const act = async (promise: Promise<unknown>, message: string) => {
    try {
      await promise
      notify('success', message)
    } catch (error) {
      notify('error', 'Watchlist update failed', error instanceof ApiError ? error.message : String(error))
    }
  }

  return (
    <Panel>
      <PanelHeader
        title="Watchlist"
        description={`${activeCount} active of a maximum of ${maxItems}. Paused symbols are skipped by the scanner.`}
      />
      {items.length === 0 ? (
        <EmptyState
          title="The watchlist is empty"
          description="Add symbols below. With an empty watchlist the scanner has nothing to evaluate and the bot will not trade."
        />
      ) : (
        <PanelBody className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div key={item.id} className="rounded-md border border-white/5 bg-base-850 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-ink">{item.symbol}</span>
                <Badge tone={item.is_active ? 'up' : item.paused ? 'warn' : 'neutral'}>
                  {item.is_active ? 'active' : item.paused ? 'paused' : 'disabled'}
                </Badge>
              </div>
              <p className="mt-1 text-2xs text-ink-faint">
                priority {item.priority}
                {item.min_score_override !== null && ` · min score ${item.min_score_override}`}
                {item.paused_until && ` · resumes ${timeAgo(item.paused_until)}`}
              </p>
              <div className="mt-2 flex gap-1">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    act(
                      mutations.update.mutateAsync({ id: item.id, body: { enabled: !item.enabled } }),
                      `${item.symbol} ${item.enabled ? 'disabled' : 'enabled'}.`,
                    )
                  }
                >
                  {item.enabled ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {item.enabled ? 'Disable' : 'Enable'}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    act(
                      mutations.pause.mutateAsync({ id: item.id, minutes: item.paused ? 0 : 60 }),
                      `${item.symbol} ${item.paused ? 'resumed' : 'paused for 60 minutes'}.`,
                    )
                  }
                >
                  {item.paused ? 'Resume' : 'Pause 1h'}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="ml-auto text-down hover:text-down"
                  onClick={() => act(mutations.remove.mutateAsync(item.id), `${item.symbol} removed.`)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </PanelBody>
      )}
    </Panel>
  )
}
