import { Link } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  Ban,
  Coins,
  Layers,
  Lightbulb,
  ShieldCheck,
  TrendingUp,
  Wallet as WalletIcon,
} from 'lucide-react'
import { Badge, Button, EmptyState, Panel, PanelBody, PanelHeader, Skeleton, Stat } from '@/components/ui/primitives'
import { MilestoneProgress } from '@/components/domain/MilestoneProgress'
import { ReasonList } from '@/components/domain/ReasonList'
import { ScoreBadge } from '@/components/domain/ScoreBadge'
import { AllocationBar } from '@/components/charts/PnlCharts'
import { PageHeader, PositionRow } from '@/components/domain/Shared'
import { useAllocationAdvice, useInsight, useOverview, useWallet } from '@/hooks/queries'
import { pct, pnlColor, price, thb, toNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

export default function OverviewPage() {
  const { data: overview, isLoading } = useOverview()
  const { data: wallet } = useWallet()
  const { data: insight } = useInsight()
  const { data: allocation } = useAllocationAdvice()

  if (isLoading || !overview) {
    return (
      <div className="space-y-4 p-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  const { capital, pnl, milestone, limits, positions, bot } = overview
  const lossUsed = toNumber(pnl.realized_net_today) < 0 ? Math.abs(toNumber(pnl.realized_net_today)) : 0
  const lossLimit = toNumber(limits.daily_max_loss)

  return (
    <div className="space-y-4 p-4">
      <PageHeader
        title="Overview"
        description="Everything that decides whether the next trade is allowed to happen."
      />

      {/* Blocking conditions come first — before any profit number. */}
      <BlockerStrip overview={overview} />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <PanelHeader
            title="Capital"
            description="What the bot is permitted to use, and what it currently has at risk."
            icon={<WalletIcon className="h-4 w-4 text-accent" />}
          />
          <PanelBody className="space-y-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Stat label="Allocated" value={thb(capital.allocated_capital)} sub="THB budget for the bot" />
              <Stat label="Deployed" value={thb(capital.deployed_capital)} sub="Cost basis of open positions" />
              <Stat label="Available" value={thb(capital.available_capital)} sub="Headroom for new entries" />
              <Stat
                label="Exposure used"
                value={pct(capital.exposure_utilisation_pct)}
                sub={`Cap ${thb(capital.max_portfolio_exposure)} THB`}
                tone={toNumber(capital.exposure_utilisation_pct) > 85 ? 'text-warn' : undefined}
              />
            </div>
            <AllocationBar
              deployed={toNumber(capital.deployed_capital)}
              available={toNumber(capital.available_capital)}
              exposureCap={toNumber(capital.max_portfolio_exposure)}
            />
            {wallet && (
              <p className="border-t border-white/5 pt-3 text-xs text-ink-faint">
                {wallet.quote_balance_known ? (
                  <>
                    Exchange THB available: <span className="tnum text-ink-muted">{thb(wallet.quote_available)}</span>.{' '}
                  </>
                ) : (
                  <span className="text-warn">Wallet balance is unknown — entries are blocked until it is readable. </span>
                )}
                {wallet.note}
              </p>
            )}
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader title="Today" icon={<TrendingUp className="h-4 w-4 text-accent" />} />
          <PanelBody>
            <MilestoneProgress
              target={milestone.target}
              realized={pnl.realized_net_today}
              protectedFloor={milestone.protected_floor}
              unrealized={pnl.unrealized}
            />
          </PanelBody>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        <Panel>
          <PanelBody>
            <Stat
              label="Net P&L today"
              value={`${thb(pnl.realized_net_today, { sign: true })} THB`}
              tone={pnlColor(pnl.realized_net_today)}
              sub={`Gross ${thb(pnl.realized_gross_today, { sign: true })} · fees ${thb(pnl.fees_today)}`}
            />
          </PanelBody>
        </Panel>
        <Panel>
          <PanelBody>
            <Stat
              label="Unrealized"
              value={`${thb(pnl.unrealized, { sign: true })} THB`}
              tone={pnlColor(pnl.unrealized)}
              sub={`${limits.open_positions} of ${limits.max_simultaneous_positions} positions open`}
            />
          </PanelBody>
        </Panel>
        <Panel>
          <PanelBody>
            <Stat
              label="Trades today"
              value={`${pnl.trades_today} / ${limits.max_trades_per_day}`}
              sub={`${limits.consecutive_losses} consecutive losses (max ${limits.max_consecutive_losses})`}
              tone={limits.consecutive_losses >= limits.max_consecutive_losses ? 'text-down' : undefined}
            />
          </PanelBody>
        </Panel>
        <Panel>
          <PanelBody>
            <p className="label">Daily loss budget</p>
            <p className={cn('stat-value mt-1', limits.daily_loss_hit ? 'text-down' : 'text-ink')}>
              {thb(lossUsed)} / {thb(limits.daily_max_loss)}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-base-800">
              <div
                className={cn('h-full rounded-full', limits.daily_loss_hit ? 'bg-down' : 'bg-warn')}
                style={{ width: `${lossLimit > 0 ? Math.min(100, (lossUsed / lossLimit) * 100) : 0}%` }}
              />
            </div>
            <p className="mt-1.5 text-xs text-ink-faint">
              {limits.daily_loss_hit ? 'Limit reached — new entries are blocked today.' : 'Entries stop automatically at the limit.'}
            </p>
          </PanelBody>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <PanelHeader
            title="Open positions"
            description="Every position carries a stop. Positions with no stop are flagged."
            icon={<Coins className="h-4 w-4 text-accent" />}
            actions={
              <Link to="/positions">
                <Button size="sm" variant="ghost">
                  Manage
                </Button>
              </Link>
            }
          />
          {positions.length === 0 ? (
            <EmptyState
              icon={<Layers className="h-7 w-7" />}
              title="No open positions"
              description="Holding cash is a valid state. The bot only enters when a setup clears every risk check."
            />
          ) : (
            <div className="divide-y divide-white/5">
              {positions.map((position) => (
                <PositionRow key={position.id} position={position} />
              ))}
            </div>
          )}
        </Panel>

        <Panel>
          <PanelHeader
            title="Bot insight"
            description="Assessment, not advice"
            icon={<Lightbulb className="h-4 w-4 text-warn" />}
          />
          <PanelBody className="space-y-3">
            {insight ? (
              <>
                <div>
                  <p className="label">Market regime</p>
                  <p className="mt-0.5 text-sm font-medium text-ink">{insight.market_regime.label}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">{insight.market_regime.detail}</p>
                </div>

                <div className="border-t border-white/5 pt-3">
                  <p className="label">Decision status</p>
                  <p className="mt-0.5 text-xs text-ink-muted">{insight.decision_status}</p>
                </div>

                {insight.best_opportunity ? (
                  <div className="border-t border-white/5 pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        to={`/markets/${insight.best_opportunity.symbol}`}
                        className="text-sm font-semibold text-accent hover:underline"
                      >
                        {insight.best_opportunity.symbol}
                      </Link>
                      <ScoreBadge
                        score={insight.best_opportunity.current_signal_score}
                        decision={insight.best_opportunity.signal as never}
                        size="sm"
                      />
                    </div>
                    <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                      <Detail label="Entry" value={price(insight.best_opportunity.potential_entry)} />
                      <Detail label="Stop" value={price(insight.best_opportunity.potential_stop)} />
                      <Detail label="Target" value={price(insight.best_opportunity.potential_target)} />
                      <Detail label="R:R" value={insight.best_opportunity.reward_risk ?? '—'} />
                      <Detail label="Size" value={`${thb(insight.best_opportunity.suggested_position_thb)} THB`} />
                      <Detail
                        label="Risk"
                        value={`${thb(insight.best_opportunity.estimated_risk_thb)} THB`}
                        tone="text-down"
                      />
                    </dl>
                    <div className="mt-3">
                      <ReasonList
                        reasons={insight.best_opportunity.reasons.slice(0, 4)}
                        risks={insight.best_opportunity.risks.slice(0, 3)}
                        dense
                      />
                    </div>
                  </div>
                ) : (
                  <p className="border-t border-white/5 pt-3 text-xs text-ink-faint">
                    No symbol currently meets the entry criteria.
                  </p>
                )}

                <p className="border-t border-white/5 pt-3 text-2xs leading-relaxed text-ink-faint">
                  {insight.language_note}
                </p>
              </>
            ) : (
              <Skeleton className="h-40 w-full" />
            )}
          </PanelBody>
        </Panel>
      </div>

      {allocation && (
        <Panel>
          <PanelHeader
            title="Allocation advice"
            description="Advisory only — the Risk Manager still authorises every order independently."
            icon={<Activity className="h-4 w-4 text-accent" />}
            actions={<Badge tone={allocation.advice.risk_level === 'HIGH' ? 'down' : allocation.advice.risk_level === 'MEDIUM' ? 'warn' : 'up'}>{allocation.advice.risk_level} risk</Badge>}
          />
          <PanelBody className="grid gap-4 md:grid-cols-3">
            <div className="space-y-3 md:col-span-1">
              <Stat label="Recommended deployable" value={`${thb(allocation.advice.recommended_deployable_capital)} THB`} />
              <Stat label="Suggested cash reserve" value={`${thb(allocation.advice.recommended_cash_reserve)} THB`} />
              <Stat label="Remaining headroom" value={`${thb(allocation.advice.remaining_headroom)} THB`} />
            </div>
            <div className="md:col-span-2">
              <p className="label mb-1.5">Reasoning</p>
              <ul className="space-y-1">
                {allocation.advice.reasoning.map((line) => (
                  <li key={line} className="text-xs text-ink-muted">
                    • {line}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-2xs text-ink-faint">{allocation.note}</p>
            </div>
          </PanelBody>
        </Panel>
      )}

      {bot.last_error && (
        <Panel className="border-warn/25">
          <PanelBody className="flex items-start gap-2 text-xs">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warn" />
            <div>
              <p className="font-semibold text-warn">Last recorded engine error</p>
              <p className="mt-0.5 break-words text-ink-muted">{bot.last_error}</p>
            </div>
          </PanelBody>
        </Panel>
      )}
    </div>
  )
}

function Detail({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div>
      <dt className="text-2xs uppercase tracking-wider text-ink-faint">{label}</dt>
      <dd className={cn('tnum font-medium text-ink', tone)}>{value}</dd>
    </div>
  )
}

/** Conditions that currently prevent trading, stated plainly and up front. */
function BlockerStrip({ overview }: { overview: NonNullable<ReturnType<typeof useOverview>['data']> }) {
  const reasons: string[] = []
  const { bot, limits } = overview

  if (bot.emergency_stop) reasons.push('Emergency stop is engaged.')
  if (bot.state !== 'RUNNING') reasons.push(`Bot state is ${bot.state}, not RUNNING.`)
  if (bot.reconciliation_required) reasons.push('Reconciliation with the exchange is required.')
  if (limits.daily_loss_hit) reasons.push('The daily loss limit has been reached.')
  if (limits.open_positions >= limits.max_simultaneous_positions)
    reasons.push('The maximum number of simultaneous positions is already open.')
  if (limits.consecutive_losses >= limits.max_consecutive_losses)
    reasons.push('The consecutive-loss limit has been reached.')

  if (reasons.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-up/20 bg-up/8 px-3 py-2 text-xs text-up">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
        No blocking conditions. The bot may enter a position if a setup clears every risk check.
      </div>
    )
  }

  return (
    <div className="rounded-md border border-warn/25 bg-warn/8 px-3 py-2.5">
      <p className="flex items-center gap-2 text-xs font-semibold text-warn">
        <Ban className="h-3.5 w-3.5 shrink-0" />
        New entries are currently blocked
      </p>
      <ul className="mt-1.5 space-y-0.5 pl-5">
        {reasons.map((reason) => (
          <li key={reason} className="text-xs text-ink-muted">
            • {reason}
          </li>
        ))}
      </ul>
    </div>
  )
}
