import { useState } from 'react'
import { Panel, PanelBody, PanelHeader, NativeSelect, Skeleton, Stat } from '@/components/ui/primitives'
import { CumulativePnlChart, DailyPnlChart, DrawdownChart } from '@/components/charts/PnlCharts'
import { MilestoneProgress } from '@/components/domain/MilestoneProgress'
import { NoticeBox, PageHeader } from '@/components/domain/Shared'
import { usePnlHistory, usePnlToday } from '@/hooks/queries'
import { pct, pnlColor, thb, toNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

const WINDOWS = [7, 14, 30, 90, 180]

export default function PnlPage() {
  const [days, setDays] = useState(30)
  const { data: today } = usePnlToday()
  const { data: history, isLoading } = usePnlHistory(days)

  const metrics = history?.metrics

  return (
    <div className="space-y-4 p-4">
      <PageHeader
        title="Profit &amp; loss"
        description="Net figures throughout. Fees, modelled slippage and infrastructure cost are subtracted, never hidden."
        actions={
          <NativeSelect value={String(days)} onChange={(event) => setDays(Number(event.target.value))} className="h-8 w-32 text-xs">
            {WINDOWS.map((window) => (
              <option key={window} value={window}>
                Last {window} days
              </option>
            ))}
          </NativeSelect>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel>
          <PanelHeader title="Today" />
          <PanelBody>
            {today ? (
              <MilestoneProgress
                target={today.milestone.user_desired_target}
                realized={today.milestone.realized_net}
                protectedFloor={today.profit_protection.protected_floor}
                unrealized={today.unrealized_pnl}
              />
            ) : (
              <Skeleton className="h-40 w-full" />
            )}
          </PanelBody>
        </Panel>

        <Panel className="lg:col-span-2">
          <PanelHeader title="Today's detail" description={today?.milestone.note} />
          <PanelBody className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Stat label="Gross realized" value={thb(today?.realized_gross_pnl, { sign: true })} tone={pnlColor(today?.realized_gross_pnl)} />
            <Stat label="Fees paid" value={thb(today?.fees)} tone="text-warn" />
            <Stat label="Net realized" value={thb(today?.realized_net_pnl, { sign: true })} tone={pnlColor(today?.realized_net_pnl)} />
            <Stat label="Unrealized" value={thb(today?.unrealized_pnl, { sign: true })} tone={pnlColor(today?.unrealized_pnl)} />
            <Stat label="Trades" value={String(today?.trades_count ?? 0)} sub={`${today?.wins ?? 0}W / ${today?.losses ?? 0}L`} />
            <Stat label="Consecutive losses" value={String(today?.consecutive_losses ?? 0)} />
            <Stat
              label="Loss budget used"
              value={`${thb(today?.daily_loss_limit.used)} / ${thb(today?.daily_loss_limit.limit)}`}
              tone={today?.daily_loss_limit.hit ? 'text-down' : undefined}
            />
            <Stat
              label="Profit protection"
              value={today?.profit_protection.active ? 'Active' : today?.profit_protection.enabled ? 'Armed' : 'Off'}
              sub={
                today?.profit_protection.protected_floor
                  ? `Floor ${thb(today.profit_protection.protected_floor)} THB`
                  : `Peak ${thb(today?.profit_protection.peak_net_pnl)} THB`
              }
              tone={today?.profit_protection.active ? 'text-warn' : undefined}
            />
          </PanelBody>
        </Panel>
      </div>

      {isLoading || !history ? (
        <Skeleton className="h-64 w-full" />
      ) : history.series.length === 0 ? (
        <Panel>
          <PanelBody>
            <p className="text-sm text-ink-muted">No daily results recorded in this window yet.</p>
          </PanelBody>
        </Panel>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel>
              <PanelHeader title="Daily net P&L" description="Green above zero, red below. Nothing else is colour-coded." />
              <PanelBody>
                <DailyPnlChart series={history.series} />
              </PanelBody>
            </Panel>
            <Panel>
              <PanelHeader title="Cumulative net" />
              <PanelBody>
                <CumulativePnlChart series={history.series} />
              </PanelBody>
            </Panel>
          </div>

          <Panel>
            <PanelHeader title="Drawdown from peak" description="How far below the running high-water mark the account has been." />
            <PanelBody>
              <DrawdownChart series={history.series} />
            </PanelBody>
          </Panel>

          {metrics && (
            <Panel>
              <PanelHeader title={`Performance · last ${history.window_days} days`} />
              <PanelBody className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                <Stat label="Trades" value={String(metrics.trades)} sub={`${metrics.wins}W / ${metrics.losses}L`} />
                <Stat label="Win rate" value={pct(metrics.win_rate_pct)} />
                <Stat label="Net P&L" value={thb(metrics.net_pnl, { sign: true })} tone={pnlColor(metrics.net_pnl)} />
                <Stat label="Expectancy" value={`${thb(metrics.expectancy, { sign: true, decimals: 2 })} ฿`} sub="Per trade" tone={pnlColor(metrics.expectancy)} />
                <Stat label="Profit factor" value={metrics.profit_factor ?? '—'} />
                <Stat label="Max drawdown" value={thb(metrics.max_drawdown)} tone="text-down" />
                <Stat label="Average win" value={thb(metrics.average_win, { decimals: 2 })} tone="text-up" />
                <Stat label="Average loss" value={thb(metrics.average_loss, { decimals: 2 })} tone="text-down" />
                <Stat label="Best trade" value={thb(metrics.best_trade, { sign: true, decimals: 2 })} tone="text-up" />
                <Stat label="Worst trade" value={thb(metrics.worst_trade, { sign: true, decimals: 2 })} tone="text-down" />
                <Stat label="Fees" value={thb(metrics.fees)} tone="text-warn" />
                <Stat label="Slippage" value={thb(metrics.slippage_cost)} tone="text-warn" />
              </PanelBody>
            </Panel>
          )}

          <Panel>
            <PanelHeader
              title="After infrastructure cost"
              description="Trading profit is not the same as operating profit. The server has to be paid for out of it."
            />
            <PanelBody className="space-y-3">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Stat label="Server cost / month" value={`${thb(history.costs.server_monthly_cost_thb)} ฿`} />
                <Stat label="Cost for this window" value={`${thb(history.costs.infrastructure_cost_for_period)} ฿`} tone="text-warn" />
                <Stat
                  label="Trading net profit"
                  value={`${thb(history.costs.trading_net_profit, { sign: true })} ฿`}
                  tone={pnlColor(history.costs.trading_net_profit)}
                />
                <Stat
                  label="Operational net profit"
                  value={`${thb(history.costs.operational_net_profit, { sign: true })} ฿`}
                  tone={pnlColor(history.costs.operational_net_profit)}
                  sub="After the server bill"
                />
              </div>
              {toNumber(history.costs.operational_net_profit) < 0 && (
                <NoticeBox tone="warning" title="Operating at a loss once infrastructure is included">
                  Trading may look profitable before costs and still lose money overall. This figure,
                  not the gross one, is the honest measure of whether running the bot is worth it.
                </NoticeBox>
              )}
              <p className={cn('text-2xs text-ink-faint')}>{history.costs.note}</p>
            </PanelBody>
          </Panel>
        </>
      )}
    </div>
  )
}
