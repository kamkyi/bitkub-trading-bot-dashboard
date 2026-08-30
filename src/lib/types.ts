/**
 * API contract types.
 *
 * These mirror the FastAPI response models. Monetary and quantity fields are
 * `string` because the backend serialises Decimals as strings to avoid the
 * precision loss of JSON numbers — parse them only for display.
 *
 * The authoritative schema is served at /api/openapi.json.
 */

export type TradingMode = 'paper' | 'live'
export type BotStateName = 'STARTING' | 'RUNNING' | 'PAUSED' | 'EMERGENCY_STOP' | 'ERROR'
export type SignalDecision = 'BUY_CANDIDATE' | 'WATCH' | 'WAIT'
export type PositionStatus = 'OPEN' | 'PARTIALLY_CLOSED' | 'CLOSED' | 'STOPPED_OUT'

export interface BotStateSnapshot {
  state: BotStateName
  accepts_new_orders: boolean
  emergency_stop: boolean
  emergency_stop_reason: string | null
  emergency_stop_at: string | null
  emergency_stop_by: string | null
  live_resume_confirmed: boolean
  live_resume_confirmed_at: string | null
  reconciliation_required: boolean
  last_reconciled_at: string | null
  started_at: string | null
  last_heartbeat_at: string | null
  last_scan_at: string | null
  last_error: string | null
  last_error_at: string | null
}

export interface LiveGuardReport {
  allowed: boolean
  blockers: string[]
  checks: Record<string, boolean>
}

export interface EngineStatus {
  mode: TradingMode
  loop_running: boolean
  last_tick_at: string | null
  consecutive_failures: number
  last_scan: Record<string, unknown>
  websocket: { enabled: boolean; connected?: boolean; reconnects?: number; symbols?: string[] }
  executor: string
}

export interface BotStatus {
  bot: BotStateSnapshot
  mode: TradingMode
  engine: EngineStatus
  live_guard: LiveGuardReport
  settings_summary: {
    trading_enabled: boolean
    strategy: string
    allocated_capital_thb: string
    max_simultaneous_positions: number
    daily_profit_milestone_thb: string
    daily_max_loss_thb: string
    scan_interval_seconds: number
  }
  today: DailyState
  open_positions: number
}

export interface DailyState {
  trade_date: string
  mode: string
  realized_net_pnl: string
  realized_gross_pnl: string
  fees: string
  trades_count: number
  wins: number
  losses: number
  consecutive_losses: number
  peak_net_pnl: string
  protected_floor: string | null
  milestone_reached: boolean
  daily_loss_limit_hit: boolean
}

export interface Signal {
  id: number
  created_at: string
  symbol: string
  strategy: string
  mode: string
  score: number
  signal: SignalDecision
  price: string | null
  atr: string | null
  suggested_stop: string | null
  suggested_take_profit: string | null
  reward_risk: string | null
  spread_pct: string | null
  volatility_pct: string | null
  reasons: string[]
  risks: string[]
  components: Record<string, { score: number; max: number }>
  indicators: Record<string, Record<string, unknown>>
  data_age_seconds: number | null
  acted_on: boolean
  rejection_reason: string | null
}

export interface Position {
  id: number
  symbol: string
  mode: string
  status: PositionStatus
  strategy: string | null
  base_qty: string
  initial_base_qty: string
  avg_entry_price: string
  current_price: string | null
  cost_basis: string
  gross_exposure: string
  entry_fees: string
  exit_fees: string
  realized_pnl: string
  unrealized_pnl: string
  unrealized_pct: string
  stop_price: string | null
  initial_stop_price: string | null
  take_profit_price: string | null
  trailing_active: boolean
  breakeven_moved: boolean
  partial_tp_taken: boolean
  entry_signal_id: number | null
  opened_at: string | null
  closed_at: string | null
  exit_reason: string | null
}

export interface OrderFill {
  price: string
  base_qty: string
  quote_amount: string
  fee: string
  filled_at: string
}

export interface Order {
  id: number
  client_order_id: string
  exchange_order_id: string | null
  symbol: string
  side: 'buy' | 'sell'
  type: string
  status: string
  mode: string
  intent: string
  reason: string | null
  requested_quote_amount: string | null
  requested_base_qty: string | null
  filled_base_qty: string
  filled_quote_amount: string
  avg_fill_price: string | null
  fee_paid: string
  slippage_cost: string
  created_at: string
  closed_at: string | null
  error: string | null
  fills: OrderFill[]
}

export interface Trade {
  id: number
  position_id: number | null
  symbol: string
  mode: string
  strategy: string | null
  base_qty: string
  entry_price: string
  exit_price: string
  gross_pnl: string
  entry_fee: string
  exit_fee: string
  slippage_cost: string
  net_pnl: string
  return_pct: string | null
  opened_at: string
  closed_at: string
  hold_seconds: number | null
  exit_reason: string | null
  is_win: boolean
}

export interface Overview {
  generated_at: string
  mode: TradingMode
  is_paper: boolean
  bot: BotStateSnapshot
  capital: {
    allocated_capital: string
    max_bot_capital: string
    deployed_capital: string
    available_capital: string
    gross_exposure: string
    max_portfolio_exposure: string
    exposure_utilisation_pct: string
  }
  pnl: {
    realized_net_today: string
    realized_gross_today: string
    unrealized: string
    total_net_today: string
    fees_today: string
    trades_today: number
  }
  milestone: {
    target: string
    reached: boolean
    progress_pct: string | null
    protected_floor: string | null
  }
  limits: {
    daily_max_loss: string
    daily_loss_hit: boolean
    max_simultaneous_positions: number
    open_positions: number
    max_trades_per_day: number
    consecutive_losses: number
    max_consecutive_losses: number
  }
  positions: Position[]
  engine: EngineStatus
}

export interface PnlToday {
  date: string
  mode: string
  realized_gross_pnl: string
  realized_net_pnl: string
  unrealized_pnl: string
  total_net_pnl: string
  fees: string
  trades_count: number
  wins: number
  losses: number
  consecutive_losses: number
  milestone: {
    user_desired_target: string
    realized_net: string
    progress_pct: string | null
    reached: boolean
    note: string
  }
  profit_protection: {
    enabled: boolean
    peak_net_pnl: string
    protected_floor: string | null
    activation_ratio: string
    lock_in_ratio: string
    active: boolean
  }
  daily_loss_limit: { limit: string; used: string; hit: boolean; remaining: string }
}

export interface PnlHistoryPoint {
  date: string
  realized_gross_pnl: string
  realized_net_pnl: string
  cumulative_net_pnl: string
  fees: string
  slippage_cost: string
  trades: number
  wins: number
  losses: number
  milestone_reached: boolean
  protected_floor: string | null
}

export interface PerformanceMetrics {
  window_days: number | null
  trades: number
  wins: number
  losses: number
  win_rate_pct: string
  gross_pnl: string
  net_pnl: string
  fees: string
  slippage_cost: string
  average_win: string
  average_loss: string
  profit_factor: string | null
  expectancy: string
  max_drawdown: string
  best_trade: string
  worst_trade: string
  infrastructure_cost: string
  operational_net_pnl: string
}

export interface PnlHistory {
  mode: string
  window_days: number
  series: PnlHistoryPoint[]
  metrics: PerformanceMetrics
  costs: {
    server_monthly_cost_thb: string
    infrastructure_cost_for_period: string
    trading_net_profit: string
    operational_net_profit: string
    note: string
  }
}

export interface WatchlistItem {
  id: number
  symbol: string
  enabled: boolean
  paused: boolean
  paused_until: string | null
  is_active: boolean
  priority: number
  strategy_name: string | null
  min_score_override: number | null
  max_position_thb_override: string | null
  notes: string | null
}

export interface MarketSummary {
  symbol: string
  base_asset: string
  quote_asset: string
  status: string
  last_price: string | null
  percent_change_24h: string | null
  quote_volume_24h: string | null
  on_watchlist: boolean
  tradable: boolean
}

export interface AllocationAdvice {
  allocated_capital: string
  currently_deployed: string
  recommended_deployable_capital: string
  recommended_cash_reserve: string
  remaining_headroom: string
  risk_level: string
  reasoning: string[]
  suggested_position_count: number
}

export interface FeasibilityResult {
  difficulty: string
  target_return_pct: string
  required_gross_return_pct: string
  breakeven_move_pct: string
  round_trip_cost_pct: string
  estimated_fees_per_day_thb: string
  estimated_slippage_per_day_thb: string
  required_move_per_trade_pct: string
  expected_value_per_trade_thb: string
  expected_daily_net_thb: string
  daily_infrastructure_cost_thb: string
  required_daily_net_incl_costs_thb: string
  implied_risk_per_day_thb: string
  position_size_thb: string
  achievable_with_assumptions: boolean
  reasoning: string[]
  warnings: string[]
  disclaimer: string
}

export interface Insight {
  market_regime: { label: string; detail: string }
  best_opportunity: {
    symbol: string
    current_signal_score: number
    signal: string
    potential_entry: string
    potential_stop: string
    potential_target: string | null
    suggested_position_thb: string
    sizing_reasoning: string[]
    estimated_risk_thb: string
    estimated_reward_thb: string | null
    estimated_round_trip_fees_thb: string
    reward_risk: string | null
    reasons: string[]
    risks: string[]
  } | null
  allocation: AllocationAdvice
  decision_status: string
  language_note: string
}

export interface Candle {
  time: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export interface CandleResponse {
  symbol: string
  timeframe: string
  candles: Candle[]
  indicators: Record<string, (number | null)[]>
  snapshot: Record<string, unknown>
  levels: { support: number | null; resistance: number | null }
}

export interface Backtest {
  id: number
  name: string
  status: string
  strategy: string
  symbols: string[]
  timeframe: string
  start_at: string
  end_at: string
  initial_capital: string
  metrics: Record<string, unknown> | null
  trades?: Record<string, unknown>[] | null
  equity_curve?: { timestamp: string; equity: string; cash: string; open_positions: number }[] | null
  error: string | null
  created_at: string
  finished_at: string | null
}

export interface AuditLogEntry {
  id: number
  ts: string
  event_type: string
  severity: 'INFO' | 'WARNING' | 'CRITICAL'
  actor: string
  mode: string | null
  symbol: string | null
  message: string
  data: Record<string, unknown> | null
}

export interface TradingSettings {
  allocated_capital_thb: string
  max_bot_capital_thb: string
  paper_initial_balance_thb: string
  position_sizing_mode: string
  default_position_thb: string
  min_position_thb: string
  max_position_thb: string
  position_pct_of_capital: string
  signal_weighted_tiers: { min_score: number; fraction_of_max_position: string }[]
  max_portfolio_exposure_pct: string
  max_simultaneous_positions: number
  max_positions_per_symbol: number
  max_risk_per_trade_pct: string
  min_reward_risk: string
  stop_loss: { mode: string; percent: string; atr_multiplier: string; max_stop_distance_pct: string }
  take_profit: {
    enabled: boolean
    target_pct: string
    use_reward_risk_target: boolean
    reward_risk_target: string
    partial_enabled: boolean
    partial_trigger_pct: string
    partial_close_fraction: string
  }
  trailing_stop: {
    enabled: boolean
    mode: string
    activation_pct: string
    trail_pct: string
    atr_multiplier: string
    breakeven_enabled: boolean
    breakeven_trigger_pct: string
  }
  profit_protection: {
    enabled: boolean
    activation_ratio: string
    lock_in_ratio: string
    halt_new_entries_below_floor: boolean
  }
  daily_profit_milestone_thb: string
  daily_max_loss_thb: string
  max_trades_per_day: number
  max_consecutive_losses: number
  cooldown_minutes_after_loss: number
  stop_trading_after_milestone: boolean
  min_signal_score: number
  watch_score_threshold: number
  selected_strategy: string
  max_spread_pct: string
  min_quote_volume_24h_thb: string
  max_orderbook_participation_pct: string
  market_data_max_age_seconds: number
  trading_fee_rate: string
  estimated_slippage_rate: string
  server_monthly_cost_thb: string
  trading_enabled: boolean
  scan_interval_seconds: number
  trading_hours: {
    enabled: boolean
    start_hour: number
    end_hour: number
    timezone: string
    trade_on_weekends: boolean
  }
}

export interface SettingsResponse {
  settings: TradingSettings
  version: number | null
  updated_at: string | null
  updated_by: string | null
  environment: {
    app_env: string
    trading_mode: string
    effective_mode: string
    live_trading_enabled: boolean
    require_live_resume_confirmation: boolean
    exchange_credentials_configured: boolean
    market_data_staleness_seconds: number
    note: string
  }
  strategies: { name: string; display_name: string; description: string; required_timeframes: string[] }[]
}

export interface SystemStatus {
  app: { env: string; version: string; log_level: string }
  trading: {
    configured_mode: string
    effective_mode: string
    live_trading_enabled: boolean
    exchange_credentials_configured: boolean
  }
  exchange: {
    exchange_reachable: boolean
    exchange_detail: string
    exchange_server_time: string | null
    clock_offset_ms: number
    tickers_cached: number
    tickers_fetched_at: string | null
    last_error: string | null
  }
  redis: { connected: boolean; url_scheme: string }
  engine: EngineStatus
  live_guard: LiveGuardReport
  rate_limits: Record<
    string,
    { requests: number; effective_rate_per_sec: number; documented_limit_per_sec: number; tokens_available: number }
  >
  strategies: { name: string; display_name: string; description: string }[]
}

export interface DataCoverage {
  coverage: {
    symbol: string
    timeframes: Record<
      string,
      { candles: number; latest_open_time: string | null; sufficient_for_ema200: boolean }
    >
  }[]
  required_for_full_indicators: number
  timeframes_scanned: string[]
}

export interface CurrentUser {
  username: string
  role: string
  mfa_enabled: boolean
  last_login_at: string | null
}

export interface WalletInfo {
  mode: TradingMode
  quote_available: string | null
  quote_balance_known: boolean
  balances: Record<string, string>
  bot_allocated_capital: string
  bot_deployed_capital: string
  bot_remaining_allocation: string
  unallocated_wallet_funds: string | null
  note: string
}
