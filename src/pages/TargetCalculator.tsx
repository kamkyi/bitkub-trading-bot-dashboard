import { useEffect, useState } from 'react'
import { Calculator, TrendingDown } from 'lucide-react'
import { Badge, Button, Field, Input, Panel, PanelBody, PanelHeader, Stat } from '@/components/ui/primitives'
import { NoticeBox, PageHeader } from '@/components/domain/Shared'
import { useFeasibility, useSettings, useTargetCalculator } from '@/hooks/queries'
import { pct, pnlColor, thb, toNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { FeasibilityResult } from '@/lib/types'

const DIFFICULTY_TONE: Record<string, 'up' | 'accent' | 'warn' | 'down'> = {
  CONSERVATIVE: 'up',
  REALISTIC: 'accent',
  AGGRESSIVE: 'warn',
  VERY_AGGRESSIVE: 'down',
  UNREALISTIC: 'down',
}

export default function TargetCalculatorPage() {
  const { data: settings } = useSettings()
  const { data: live } = useFeasibility()
  const calculate = useTargetCalculator()

  const [form, setForm] = useState({
    capital_thb: '50000',
    daily_target_thb: '500',
    trades_per_day: '3',
    expected_win_move_pct: '1.5',
    stop_loss_pct: '1.0',
    expected_win_rate_pct: '50',
    trading_fee_rate: '0.0025',
    estimated_slippage_rate: '0.001',
    server_monthly_cost_thb: '600',
  })

  // Seed the form from the live configuration once it arrives, so the default
  // scenario is the user's actual setup rather than an invented one.
  useEffect(() => {
    if (!settings) return
    setForm((current) => ({
      ...current,
      capital_thb: settings.settings.allocated_capital_thb,
      daily_target_thb: settings.settings.daily_profit_milestone_thb,
      expected_win_move_pct: settings.settings.take_profit.target_pct,
      stop_loss_pct: settings.settings.stop_loss.percent,
      trading_fee_rate: settings.settings.trading_fee_rate,
      estimated_slippage_rate: settings.settings.estimated_slippage_rate,
      server_monthly_cost_thb: settings.settings.server_monthly_cost_thb,
    }))
  }, [settings])

  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }))

  const scenario = calculate.data?.results
  const shown = scenario ?? live?.feasibility

  return (
    <div className="space-y-4 p-4">
      <PageHeader
        title="Target calculator"
        description="What a daily profit target actually requires once fees, slippage and the server bill are subtracted."
      />

      <NoticeBox tone="warning" title="Simulation only — this changes nothing and trades nothing">
        These numbers are arithmetic on your assumptions, not a forecast. A target being arithmetically
        possible does not make it likely, and no configuration here can guarantee a profit.
      </NoticeBox>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel>
          <PanelHeader title="Scenario inputs" icon={<Calculator className="h-4 w-4 text-accent" />} />
          <PanelBody className="space-y-3">
            <Field label="Capital (THB)">
              <Input type="number" value={form.capital_thb} onChange={set('capital_thb')} />
            </Field>
            <Field label="Daily profit target (THB)">
              <Input type="number" value={form.daily_target_thb} onChange={set('daily_target_thb')} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Trades per day">
                <Input type="number" min={1} max={200} value={form.trades_per_day} onChange={set('trades_per_day')} />
              </Field>
              <Field label="Expected win rate %">
                <Input type="number" min={0} max={100} step="1" value={form.expected_win_rate_pct} onChange={set('expected_win_rate_pct')} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Win move %">
                <Input type="number" step="0.1" value={form.expected_win_move_pct} onChange={set('expected_win_move_pct')} />
              </Field>
              <Field label="Stop loss %">
                <Input type="number" step="0.1" value={form.stop_loss_pct} onChange={set('stop_loss_pct')} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Fee rate" hint="0.0025 = 0.25%">
                <Input type="number" step="0.0001" value={form.trading_fee_rate} onChange={set('trading_fee_rate')} />
              </Field>
              <Field label="Slippage rate">
                <Input type="number" step="0.0001" value={form.estimated_slippage_rate} onChange={set('estimated_slippage_rate')} />
              </Field>
            </div>
            <Field label="Server cost per month (THB)">
              <Input type="number" value={form.server_monthly_cost_thb} onChange={set('server_monthly_cost_thb')} />
            </Field>

            <Button
              variant="primary"
              className="w-full justify-center"
              loading={calculate.isPending}
              onClick={() =>
                calculate.mutate({
                  capital_thb: form.capital_thb,
                  daily_target_thb: form.daily_target_thb,
                  trades_per_day: Number(form.trades_per_day),
                  expected_win_move_pct: form.expected_win_move_pct,
                  stop_loss_pct: form.stop_loss_pct,
                  expected_win_rate_pct: form.expected_win_rate_pct,
                  trading_fee_rate: form.trading_fee_rate,
                  estimated_slippage_rate: form.estimated_slippage_rate,
                  server_monthly_cost_thb: form.server_monthly_cost_thb,
                })
              }
            >
              Analyse this scenario
            </Button>
          </PanelBody>
        </Panel>

        <div className="space-y-4 lg:col-span-2">
          {shown ? (
            <FeasibilityView
              result={shown}
              heading={scenario ? 'Scenario result' : 'Your current configuration'}
            />
          ) : (
            <Panel>
              <PanelBody>
                <p className="text-sm text-ink-muted">Loading the current configuration…</p>
              </PanelBody>
            </Panel>
          )}

          {live && !scenario && (
            <Panel>
              <PanelHeader title="Measured so far" description="Actual results, not assumptions." />
              <PanelBody className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Stat label="Trades (30d)" value={String(live.based_on.historical_trades_30d ?? 0)} />
                <Stat label="Win rate" value={pct(live.based_on.historical_win_rate_pct as string)} />
                <Stat
                  label="Expectancy / trade"
                  value={`${thb(live.based_on.historical_expectancy_thb as string, { sign: true, decimals: 2 })} ฿`}
                  tone={pnlColor(live.based_on.historical_expectancy_thb as string)}
                />
                <Stat label="Allocated capital" value={`${thb(live.based_on.allocated_capital_thb as string)} ฿`} />
              </PanelBody>
            </Panel>
          )}
        </div>
      </div>
    </div>
  )
}

function FeasibilityView({ result, heading }: { result: FeasibilityResult; heading: string }) {
  const negative = toNumber(result.expected_daily_net_thb) < 0

  return (
    <Panel>
      <PanelHeader
        title={heading}
        actions={
          <Badge tone={DIFFICULTY_TONE[result.difficulty] ?? 'neutral'}>
            {result.difficulty.replace(/_/g, ' ')}
          </Badge>
        }
      />
      <PanelBody className="space-y-4">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat label="Target return" value={pct(result.target_return_pct)} sub="Per day, on capital" />
          <Stat label="Required gross return" value={pct(result.required_gross_return_pct)} sub="Before costs" tone="text-warn" />
          <Stat label="Round-trip cost" value={pct(result.round_trip_cost_pct)} sub="Fees + slippage" tone="text-warn" />
          <Stat label="Breakeven move" value={pct(result.breakeven_move_pct)} sub="Just to break even" tone="text-warn" />
          <Stat label="Move needed per trade" value={pct(result.required_move_per_trade_pct)} />
          <Stat
            label="Expected value per trade"
            value={`${thb(result.expected_value_per_trade_thb, { sign: true, decimals: 2 })} ฿`}
            tone={pnlColor(result.expected_value_per_trade_thb)}
          />
          <Stat
            label="Expected daily net"
            value={`${thb(result.expected_daily_net_thb, { sign: true, decimals: 2 })} ฿`}
            tone={pnlColor(result.expected_daily_net_thb)}
          />
          <Stat
            label="Daily server cost"
            value={`${thb(result.daily_infrastructure_cost_thb, { decimals: 2 })} ฿`}
            tone="text-warn"
          />
        </div>

        <div
          className={cn(
            'rounded-md border px-3 py-2.5 text-xs',
            result.achievable_with_assumptions
              ? 'border-up/25 bg-up/8 text-up'
              : 'border-down/30 bg-down/10 text-down',
          )}
        >
          <p className="flex items-center gap-1.5 font-semibold">
            {!result.achievable_with_assumptions && <TrendingDown className="h-3.5 w-3.5" />}
            {result.achievable_with_assumptions
              ? 'Arithmetically consistent with the assumptions above.'
              : 'Not achievable under these assumptions.'}
          </p>
          {negative && (
            <p className="mt-1 text-ink-muted">
              Expected value per trade is negative: on these numbers, trading more would lose money
              faster. The honest response is to change the assumptions or the target, not the trade
              count.
            </p>
          )}
        </div>

        {result.reasoning.length > 0 && (
          <div>
            <p className="label mb-1.5">How this was derived</p>
            <ul className="space-y-1">
              {result.reasoning.map((line) => (
                <li key={line} className="text-xs text-ink-muted">
                  • {line}
                </li>
              ))}
            </ul>
          </div>
        )}

        {result.warnings.length > 0 && (
          <div>
            <p className="label mb-1.5 text-warn">Warnings</p>
            <ul className="space-y-1">
              {result.warnings.map((line) => (
                <li key={line} className="text-xs text-warn">
                  • {line}
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="border-t border-white/5 pt-3 text-2xs leading-relaxed text-ink-faint">
          {result.disclaimer}
        </p>
      </PanelBody>
    </Panel>
  )
}
