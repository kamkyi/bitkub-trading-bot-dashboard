import { useEffect, useState } from 'react'
import { Lock, RotateCcw, Save, ShieldAlert } from 'lucide-react'
import { Badge, Button, Field, Input, NativeSelect, Panel, PanelBody, PanelHeader, Skeleton, Toggle } from '@/components/ui/primitives'
import { Dialog } from '@/components/ui/dialog'
import { NoticeBox, PageHeader } from '@/components/domain/Shared'
import { useToast } from '@/components/ui/toast'
import { useResetPaperWallet, useSettings, useUpdateSettings } from '@/hooks/queries'
import { ApiError } from '@/lib/api'
import { dateTime } from '@/lib/format'
import type { TradingSettings } from '@/lib/types'

const RESET_CONFIRMATION = 'RESET PAPER WALLET'

type Draft = Record<string, unknown>

export default function SettingsPage() {
  const { data, isLoading } = useSettings()
  const update = useUpdateSettings()
  const reset = useResetPaperWallet()
  const { notify } = useToast()

  const [draft, setDraft] = useState<Draft>({})
  const [resetOpen, setResetOpen] = useState(false)
  const [resetText, setResetText] = useState('')

  // Discard local edits whenever a newer server version arrives, so the form
  // never silently re-submits values that were already superseded.
  useEffect(() => {
    setDraft({})
  }, [data?.version])

  if (isLoading || !data) {
    return (
      <div className="space-y-4 p-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  const settings = data.settings
  const dirty = Object.keys(draft).length > 0

  const value = <K extends keyof TradingSettings>(key: K): TradingSettings[K] =>
    (key in draft ? (draft[key as string] as TradingSettings[K]) : settings[key])

  const set = (key: string, next: unknown) => setDraft((current) => ({ ...current, [key]: next }))

  const save = () => {
    update.mutate(draft, {
      onSuccess: (result) => {
        notify('success', `Settings saved (version ${result.version}).`)
        setDraft({})
      },
      onError: (error) => {
        const detail = error instanceof ApiError ? error.message : String(error)
        notify('error', 'Settings rejected', detail)
      },
    })
  }

  const numberField = (key: keyof TradingSettings, label: string, hint?: string, step = '1') => (
    <Field label={label} hint={hint}>
      <Input type="number" step={step} value={String(value(key) ?? '')} onChange={(event) => set(key as string, event.target.value)} />
    </Field>
  )

  const nested = (group: keyof TradingSettings, key: string, label: string, step = '0.1', hint?: string) => {
    const groupValue = (draft[group as string] ?? settings[group]) as Record<string, unknown>
    return (
      <Field label={label} hint={hint}>
        <Input
          type="number"
          step={step}
          value={String(groupValue[key] ?? '')}
          onChange={(event) => set(group as string, { ...groupValue, [key]: event.target.value })}
        />
      </Field>
    )
  }

  const nestedToggle = (group: keyof TradingSettings, key: string, label: string) => {
    const groupValue = (draft[group as string] ?? settings[group]) as Record<string, unknown>
    return (
      <div className="flex items-center justify-between gap-3 rounded-md border border-white/5 bg-base-850 px-3 py-2">
        <span className="text-xs text-ink">{label}</span>
        <Toggle
          checked={Boolean(groupValue[key])}
          onChange={(next) => set(group as string, { ...groupValue, [key]: next })}
          label={label}
        />
      </div>
    )
  }

  return (
    <div className="space-y-4 p-4 pb-24">
      <PageHeader
        title="Settings"
        description={`Runtime trading parameters · version ${data.version ?? '—'}${
          data.updated_at ? ` · saved ${dateTime(data.updated_at)} by ${data.updated_by}` : ''
        }`}
      />

      <EnvironmentPanel environment={data.environment} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader title="Capital and position sizing" />
          <PanelBody className="grid gap-3 sm:grid-cols-2">
            {numberField('allocated_capital_thb', 'Allocated capital (THB)', 'The most the bot may ever deploy.')}
            {numberField('max_bot_capital_thb', 'Hard capital ceiling (THB)')}
            <Field label="Sizing mode">
              <NativeSelect
                value={String(value('position_sizing_mode'))}
                onChange={(event) => set('position_sizing_mode', event.target.value)}
              >
                <option value="fixed">Fixed amount</option>
                <option value="percent_of_capital">Percent of capital</option>
                <option value="risk_based">Risk-based (stop distance)</option>
                <option value="signal_weighted">Signal-weighted tiers</option>
              </NativeSelect>
            </Field>
            {numberField('default_position_thb', 'Default position (THB)')}
            {numberField('min_position_thb', 'Minimum position (THB)')}
            {numberField('max_position_thb', 'Maximum position (THB)')}
            {numberField('position_pct_of_capital', 'Percent of capital', undefined, '0.1')}
            {numberField('max_risk_per_trade_pct', 'Max risk per trade (%)', 'Of allocated capital, at the stop.', '0.1')}
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader title="Exposure limits" />
          <PanelBody className="grid gap-3 sm:grid-cols-2">
            {numberField('max_portfolio_exposure_pct', 'Max portfolio exposure (%)', undefined, '1')}
            {numberField('max_simultaneous_positions', 'Max simultaneous positions')}
            {numberField('max_positions_per_symbol', 'Max positions per symbol')}
            {numberField('min_reward_risk', 'Minimum reward:risk', 'Entries below this are rejected.', '0.1')}
            {numberField('max_spread_pct', 'Max spread (%)', undefined, '0.01')}
            {numberField('min_quote_volume_24h_thb', 'Min 24h volume (THB)')}
            {numberField('max_orderbook_participation_pct', 'Max order book participation (%)', undefined, '0.1')}
            {numberField('market_data_max_age_seconds', 'Max market data age (s)', 'Older data blocks trading.')}
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader title="Stop loss" description="Every position must have an exit condition." />
          <PanelBody className="grid gap-3 sm:grid-cols-2">
            <Field label="Mode">
              <NativeSelect
                value={String(((draft.stop_loss ?? settings.stop_loss) as Record<string, unknown>).mode)}
                onChange={(event) =>
                  set('stop_loss', { ...((draft.stop_loss ?? settings.stop_loss) as object), mode: event.target.value })
                }
              >
                <option value="percent">Fixed percent</option>
                <option value="atr">ATR multiple</option>
                <option value="structure">Structure (recent swing low)</option>
              </NativeSelect>
            </Field>
            {nested('stop_loss', 'percent', 'Stop distance (%)')}
            {nested('stop_loss', 'atr_multiplier', 'ATR multiplier')}
            {nested('stop_loss', 'max_stop_distance_pct', 'Max stop distance (%)')}
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader title="Take profit" />
          <PanelBody className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">{nestedToggle('take_profit', 'enabled', 'Take profit enabled')}</div>
            {nested('take_profit', 'target_pct', 'Target (%)')}
            {nested('take_profit', 'reward_risk_target', 'Reward:risk target')}
            <div className="sm:col-span-2">{nestedToggle('take_profit', 'use_reward_risk_target', 'Derive target from reward:risk instead of percent')}</div>
            <div className="sm:col-span-2">{nestedToggle('take_profit', 'partial_enabled', 'Take partial profit')}</div>
            {nested('take_profit', 'partial_trigger_pct', 'Partial trigger (%)')}
            {nested('take_profit', 'partial_close_fraction', 'Fraction to close', '0.05')}
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader title="Trailing stop" />
          <PanelBody className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">{nestedToggle('trailing_stop', 'enabled', 'Trailing stop enabled')}</div>
            <Field label="Mode">
              <NativeSelect
                value={String(((draft.trailing_stop ?? settings.trailing_stop) as Record<string, unknown>).mode)}
                onChange={(event) =>
                  set('trailing_stop', { ...((draft.trailing_stop ?? settings.trailing_stop) as object), mode: event.target.value })
                }
              >
                <option value="percent">Percent</option>
                <option value="atr">ATR multiple</option>
              </NativeSelect>
            </Field>
            {nested('trailing_stop', 'activation_pct', 'Activation (%)')}
            {nested('trailing_stop', 'trail_pct', 'Trail distance (%)')}
            {nested('trailing_stop', 'atr_multiplier', 'ATR multiplier')}
            <div className="sm:col-span-2">{nestedToggle('trailing_stop', 'breakeven_enabled', 'Move stop to breakeven')}</div>
            {nested('trailing_stop', 'breakeven_trigger_pct', 'Breakeven trigger (%)')}
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader title="Daily limits" description="These are hard stops enforced by the Risk Manager." />
          <PanelBody className="grid gap-3 sm:grid-cols-2">
            {numberField('daily_profit_milestone_thb', 'Daily profit milestone (THB)', 'A target, not a quota.')}
            {numberField('daily_max_loss_thb', 'Daily max loss (THB)', 'Entries stop for the day when reached.')}
            {numberField('max_trades_per_day', 'Max trades per day')}
            {numberField('max_consecutive_losses', 'Max consecutive losses')}
            {numberField('cooldown_minutes_after_loss', 'Cooldown after a loss (minutes)')}
            <div className="sm:col-span-2 flex items-center justify-between gap-3 rounded-md border border-white/5 bg-base-850 px-3 py-2">
              <span className="text-xs text-ink">Stop trading once the milestone is reached</span>
              <Toggle
                checked={Boolean(value('stop_trading_after_milestone'))}
                onChange={(next) => set('stop_trading_after_milestone', next)}
                label="Stop trading after milestone"
              />
            </div>
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader title="Profit protection" description="Locks in a floor once the day has run up." />
          <PanelBody className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">{nestedToggle('profit_protection', 'enabled', 'Profit protection enabled')}</div>
            {nested('profit_protection', 'activation_ratio', 'Activation ratio of target', '0.05')}
            {nested('profit_protection', 'lock_in_ratio', 'Fraction of peak locked in', '0.05')}
            <div className="sm:col-span-2">{nestedToggle('profit_protection', 'halt_new_entries_below_floor', 'Halt new entries below the floor')}</div>
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader title="Strategy and scanning" />
          <PanelBody className="grid gap-3 sm:grid-cols-2">
            <Field label="Strategy">
              <NativeSelect value={String(value('selected_strategy'))} onChange={(event) => set('selected_strategy', event.target.value)}>
                {data.strategies.map((strategy) => (
                  <option key={strategy.name} value={strategy.name}>
                    {strategy.display_name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            {numberField('scan_interval_seconds', 'Scan interval (seconds)')}
            {numberField('min_signal_score', 'Minimum entry score', 'Below this, no entry is proposed.')}
            {numberField('watch_score_threshold', 'Watch threshold')}
            {numberField('trading_fee_rate', 'Fee rate', '0.0025 = 0.25%', '0.0001')}
            {numberField('estimated_slippage_rate', 'Slippage rate', undefined, '0.0001')}
            {numberField('server_monthly_cost_thb', 'Server cost per month (THB)')}
            <div className="sm:col-span-2 flex items-center justify-between gap-3 rounded-md border border-white/5 bg-base-850 px-3 py-2">
              <div>
                <p className="text-xs font-medium text-ink">Trading enabled</p>
                <p className="text-2xs text-ink-faint">
                  Turning this off stops new entries. It does not close existing positions.
                </p>
              </div>
              <Toggle checked={Boolean(value('trading_enabled'))} onChange={(next) => set('trading_enabled', next)} label="Trading enabled" />
            </div>
          </PanelBody>
        </Panel>
      </div>

      <Panel>
        <PanelHeader title="Paper wallet" description="Only available while running in paper mode." />
        <PanelBody className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-ink-muted">
            Resetting restores the virtual balance to{' '}
            <span className="tnum text-ink">{settings.paper_initial_balance_thb} THB</span>. Trade
            history, positions and audit logs are kept.
          </p>
          <Button
            variant="warning"
            size="sm"
            disabled={data.environment.effective_mode !== 'paper'}
            onClick={() => setResetOpen(true)}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset paper wallet
          </Button>
        </PanelBody>
      </Panel>

      {dirty && (
        <div className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-lg border border-accent/30 bg-base-850 px-4 py-2.5 shadow-raised">
          <span className="text-xs text-ink-muted">
            {Object.keys(draft).length} unsaved change{Object.keys(draft).length === 1 ? '' : 's'}
          </span>
          <Button variant="ghost" size="sm" onClick={() => setDraft({})}>
            Discard
          </Button>
          <Button variant="primary" size="sm" loading={update.isPending} onClick={save}>
            <Save className="h-3.5 w-3.5" />
            Save settings
          </Button>
        </div>
      )}

      <Dialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        tone="warning"
        title="Reset the paper wallet?"
        description="The simulated balance is restored. This is refused outright if the system is running in live mode."
        footer={
          <>
            <Button variant="ghost" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="warning"
              loading={reset.isPending}
              disabled={resetText !== RESET_CONFIRMATION}
              onClick={() =>
                reset.mutate(
                  { confirmation: resetText },
                  {
                    onSuccess: () => {
                      notify('success', 'Paper wallet reset.')
                      setResetOpen(false)
                      setResetText('')
                    },
                    onError: (error) =>
                      notify('error', 'Reset failed', error instanceof ApiError ? error.message : String(error)),
                  },
                )
              }
            >
              Reset wallet
            </Button>
          </>
        }
      >
        <Field label={`Type ${RESET_CONFIRMATION} to confirm`}>
          <Input value={resetText} onChange={(event) => setResetText(event.target.value)} placeholder={RESET_CONFIRMATION} />
        </Field>
      </Dialog>
    </div>
  )
}

/**
 * Environment switches are read-only here by design: making live trading
 * reachable from a browser form would defeat the entire safety model.
 */
function EnvironmentPanel({ environment }: { environment: NonNullable<ReturnType<typeof useSettings>['data']>['environment'] }) {
  const live = environment.effective_mode === 'live'
  return (
    <Panel className={live ? 'border-live/30' : undefined}>
      <PanelHeader
        title="Environment (read-only)"
        description="Server-level switches. Changing them requires shell access and a restart."
        icon={<Lock className="h-4 w-4 text-ink-faint" />}
        actions={<Badge tone={live ? 'live' : 'paper'}>{environment.effective_mode}</Badge>}
      />
      <PanelBody className="space-y-3">
        <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3 lg:grid-cols-5">
          <Row label="App environment" value={environment.app_env} />
          <Row label="Configured mode" value={environment.trading_mode} />
          <Row label="Effective mode" value={environment.effective_mode} tone={live ? 'text-live' : 'text-paper'} />
          <Row
            label="Live trading enabled"
            value={environment.live_trading_enabled ? 'yes' : 'no'}
            tone={environment.live_trading_enabled ? 'text-live' : 'text-up'}
          />
          <Row
            label="Exchange credentials"
            value={environment.exchange_credentials_configured ? 'configured' : 'not configured'}
          />
        </dl>
        <NoticeBox tone={live ? 'danger' : 'info'} title={live ? 'Live trading is active' : 'Paper trading is active'}>
          {environment.note}
          {!live && (
            <>
              {' '}
              Live mode requires editing <code className="font-mono">TRADING_MODE</code> and{' '}
              <code className="font-mono">LIVE_TRADING_ENABLED</code> in the server environment,
              supplying API credentials, and restarting. It cannot be switched on from this browser.
            </>
          )}
        </NoticeBox>
        {live && (
          <p className="flex items-start gap-2 text-xs text-live">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Real funds are at risk. Every order still passes the live-trading guard, the Risk Manager
            and the emergency stop.
          </p>
        )}
      </PanelBody>
    </Panel>
  )
}

function Row({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div>
      <dt className="label">{label}</dt>
      <dd className={`mt-0.5 font-medium ${tone ?? 'text-ink'}`}>{value}</dd>
    </div>
  )
}
