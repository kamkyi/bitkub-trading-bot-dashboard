/**
 * TanStack Query hooks — one place that knows every API path.
 *
 * Polling intervals are chosen per resource: state that gates trading refreshes
 * quickly, historical data barely at all.
 */
import { useMutation, useQuery, useQueryClient, type UseQueryOptions } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type {
  AllocationAdvice,
  AuditLogEntry,
  Backtest,
  BotStatus,
  CandleResponse,
  DataCoverage,
  FeasibilityResult,
  Insight,
  MarketSummary,
  Order,
  Overview,
  PnlHistory,
  PnlToday,
  Position,
  SettingsResponse,
  Signal,
  SystemStatus,
  Trade,
  WalletInfo,
  WatchlistItem,
} from '@/lib/types'

const FAST = 5_000 // trading-critical state
const NORMAL = 15_000
const SLOW = 60_000

type Options<T> = Omit<UseQueryOptions<T, Error, T, readonly unknown[]>, 'queryKey' | 'queryFn'>

export const keys = {
  botStatus: ['bot', 'status'] as const,
  overview: ['portfolio', 'overview'] as const,
  wallet: ['wallet'] as const,
  signals: (limit: number) => ['signals', limit] as const,
  latestSignals: ['signals', 'latest'] as const,
  positions: (status?: string) => ['positions', status ?? 'all'] as const,
  orders: ['orders'] as const,
  trades: ['trades'] as const,
  pnlToday: ['pnl', 'today'] as const,
  pnlHistory: (days: number) => ['pnl', 'history', days] as const,
  watchlist: ['watchlist'] as const,
  markets: (q: string) => ['markets', q] as const,
  candles: (symbol: string, timeframe: string) => ['candles', symbol, timeframe] as const,
  settings: ['settings'] as const,
  system: ['system', 'status'] as const,
  coverage: ['system', 'coverage'] as const,
  allocation: ['allocation', 'advice'] as const,
  feasibility: ['target', 'feasibility'] as const,
  insight: ['insight'] as const,
  backtests: ['backtests'] as const,
  backtest: (id: number) => ['backtests', id] as const,
  auditLogs: (eventType?: string) => ['audit-logs', eventType ?? 'all'] as const,
}

export const useBotStatus = (options?: Options<BotStatus>) =>
  useQuery({
    queryKey: keys.botStatus,
    queryFn: () => api.get<BotStatus>('/bot/status'),
    refetchInterval: FAST,
    ...options,
  })

export const useOverview = () =>
  useQuery({
    queryKey: keys.overview,
    queryFn: () => api.get<Overview>('/portfolio/overview'),
    refetchInterval: FAST,
  })

export const useWallet = () =>
  useQuery({ queryKey: keys.wallet, queryFn: () => api.get<WalletInfo>('/wallet'), refetchInterval: NORMAL })

export const useLatestSignals = () =>
  useQuery({
    queryKey: keys.latestSignals,
    queryFn: () => api.get<{ signals: Signal[]; generated_at: string }>('/signals/latest'),
    refetchInterval: NORMAL,
  })

export const useSignals = (limit = 100) =>
  useQuery({
    queryKey: keys.signals(limit),
    queryFn: () => api.get<{ signals: Signal[] }>(`/signals?limit=${limit}`),
    refetchInterval: NORMAL,
  })

export const usePositions = (status?: string) =>
  useQuery({
    queryKey: keys.positions(status),
    queryFn: () =>
      api.get<{ positions: Position[]; mode: string }>(
        `/positions${status ? `?status=${status}` : ''}`,
      ),
    refetchInterval: FAST,
  })

export const useOrders = () =>
  useQuery({
    queryKey: keys.orders,
    queryFn: () => api.get<{ orders: Order[]; mode: string }>('/orders?limit=200'),
    refetchInterval: NORMAL,
  })

export const useTrades = () =>
  useQuery({
    queryKey: keys.trades,
    queryFn: () => api.get<{ trades: Trade[]; mode: string }>('/trades?limit=300'),
    refetchInterval: NORMAL,
  })

export const usePnlToday = () =>
  useQuery({ queryKey: keys.pnlToday, queryFn: () => api.get<PnlToday>('/pnl/today'), refetchInterval: FAST })

export const usePnlHistory = (days: number) =>
  useQuery({
    queryKey: keys.pnlHistory(days),
    queryFn: () => api.get<PnlHistory>(`/pnl/history?days=${days}`),
    refetchInterval: SLOW,
  })

export const useWatchlist = () =>
  useQuery({
    queryKey: keys.watchlist,
    queryFn: () =>
      api.get<{ items: WatchlistItem[]; active_count: number; max_items: number }>('/watchlist'),
    refetchInterval: SLOW,
  })

export const useMarkets = (query: string, enabled = true) =>
  useQuery({
    queryKey: keys.markets(query),
    queryFn: () =>
      api.get<{ markets: MarketSummary[] }>(`/markets?q=${encodeURIComponent(query)}&limit=200`),
    enabled,
    refetchInterval: SLOW,
  })

export const useCandles = (symbol: string, timeframe: string) =>
  useQuery({
    queryKey: keys.candles(symbol, timeframe),
    queryFn: () =>
      api.get<CandleResponse>(`/markets/${encodeURIComponent(symbol)}/candles?timeframe=${timeframe}&limit=400`),
    enabled: Boolean(symbol),
    refetchInterval: NORMAL,
  })

export const useSettings = () =>
  useQuery({ queryKey: keys.settings, queryFn: () => api.get<SettingsResponse>('/settings') })

export const useSystemStatus = () =>
  useQuery({
    queryKey: keys.system,
    queryFn: () => api.get<SystemStatus>('/system/status'),
    refetchInterval: NORMAL,
  })

export const useDataCoverage = () =>
  useQuery({
    queryKey: keys.coverage,
    queryFn: () => api.get<DataCoverage>('/system/data-coverage'),
    refetchInterval: SLOW,
  })

export const useAllocationAdvice = () =>
  useQuery({
    queryKey: keys.allocation,
    queryFn: () =>
      api.get<{ advice: AllocationAdvice; regime: { label: string; detail: string }; note: string }>(
        '/allocation/advice',
      ),
    refetchInterval: NORMAL,
  })

export const useFeasibility = () =>
  useQuery({
    queryKey: keys.feasibility,
    queryFn: () =>
      api.get<{ feasibility: FeasibilityResult; based_on: Record<string, unknown> }>(
        '/target/feasibility',
      ),
    refetchInterval: SLOW,
  })

export const useInsight = () =>
  useQuery({ queryKey: keys.insight, queryFn: () => api.get<Insight>('/insight'), refetchInterval: NORMAL })

export const useBacktests = () =>
  useQuery({
    queryKey: keys.backtests,
    queryFn: () => api.get<{ backtests: Backtest[] }>('/backtests'),
  })

export const useBacktest = (id: number | null) =>
  useQuery({
    queryKey: keys.backtest(id ?? 0),
    queryFn: () => api.get<Backtest>(`/backtests/${id}`),
    enabled: id !== null,
  })

export const useAuditLogs = (eventType?: string) =>
  useQuery({
    queryKey: keys.auditLogs(eventType),
    queryFn: () =>
      api.get<{ logs: AuditLogEntry[]; event_types: string[] }>(
        `/audit-logs?limit=200${eventType ? `&event_type=${eventType}` : ''}`,
      ),
    refetchInterval: NORMAL,
  })

/* ------------------------------------------------------------- mutations */

export function useInvalidateTrading() {
  const queryClient = useQueryClient()
  return () => {
    for (const key of [
      keys.botStatus,
      keys.overview,
      keys.positions(),
      keys.orders,
      keys.trades,
      keys.pnlToday,
      keys.wallet,
    ]) {
      void queryClient.invalidateQueries({ queryKey: key })
    }
  }
}

export function useBotAction() {
  const invalidate = useInvalidateTrading()
  return useMutation({
    mutationFn: ({ action, body }: { action: string; body?: unknown }) =>
      api.post<Record<string, unknown>>(`/bot/${action}`, body),
    onSuccess: invalidate,
  })
}

export function useUpdateSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (patch: Record<string, unknown>) => api.put<Record<string, unknown>>('/settings', patch),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: keys.settings })
      void queryClient.invalidateQueries({ queryKey: keys.botStatus })
      void queryClient.invalidateQueries({ queryKey: keys.overview })
    },
  })
}

export function useWatchlistMutation() {
  const queryClient = useQueryClient()
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: keys.watchlist })
    void queryClient.invalidateQueries({ queryKey: ['markets'] })
  }
  return {
    add: useMutation({
      mutationFn: (body: Record<string, unknown>) => api.post<WatchlistItem>('/watchlist', body),
      onSuccess: invalidate,
    }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: number; body: Record<string, unknown> }) =>
        api.put<WatchlistItem>(`/watchlist/${id}`, body),
      onSuccess: invalidate,
    }),
    remove: useMutation({
      mutationFn: (id: number) => api.del<{ removed: string }>(`/watchlist/${id}`),
      onSuccess: invalidate,
    }),
    pause: useMutation({
      mutationFn: ({ id, minutes }: { id: number; minutes: number }) =>
        api.post<WatchlistItem>(`/watchlist/${id}/pause`, { minutes }),
      onSuccess: invalidate,
    }),
  }
}

export function useClosePosition() {
  const invalidate = useInvalidateTrading()
  return useMutation({
    mutationFn: ({ id, fraction }: { id: number; fraction?: number }) =>
      api.post<Record<string, unknown>>(`/positions/${id}/close`, {
        fraction: fraction ?? null,
      }),
    onSuccess: invalidate,
  })
}

export function useRunBacktest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => api.post<{ id: number }>('/backtests', body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.backtests }),
  })
}

export function useTargetCalculator() {
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.post<{ results: FeasibilityResult; inputs: Record<string, unknown> }>(
        '/target/calculator',
        body,
      ),
  })
}

export function useRefreshMarkets() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api.post<{ markets_refreshed: number }>('/markets/refresh'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['markets'] }),
  })
}

export function useResetPaperWallet() {
  const invalidate = useInvalidateTrading()
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.post<Record<string, unknown>>('/settings/paper-wallet/reset', body),
    onSuccess: invalidate,
  })
}
