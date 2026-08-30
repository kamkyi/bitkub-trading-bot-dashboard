import { useState } from 'react'
import {
  Activity,
  CheckCircle2,
  Database,
  Gauge,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Wifi,
  XCircle,
} from 'lucide-react'
import { Badge, Button, EmptyState, Field, Input, NativeSelect, Panel, PanelBody, PanelHeader, Skeleton } from '@/components/ui/primitives'
import { Dialog } from '@/components/ui/dialog'
import { DataTable, type Column } from '@/components/domain/DataTable'
import { NoticeBox, PageHeader } from '@/components/domain/Shared'
import { useToast } from '@/components/ui/toast'
import { useAuditLogs, useBotAction, useBotStatus, useDataCoverage, useSystemStatus } from '@/hooks/queries'
import { ApiError } from '@/lib/api'
import { dateTime, timeAgo } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { AuditLogEntry } from '@/lib/types'

const LIVE_CONFIRMATION = 'ENABLE LIVE TRADING'

export default function SystemPage() {
  const { data: system, isLoading } = useSystemStatus()
  const { data: status } = useBotStatus()
  const { data: coverage } = useDataCoverage()
  const [eventType, setEventType] = useState<string>('')
  const { data: logs } = useAuditLogs(eventType || undefined)
  const action = useBotAction()
  const { notify } = useToast()

  const [confirmLive, setConfirmLive] = useState(false)
  const [confirmText, setConfirmText] = useState('')

  if (isLoading || !system) {
    return (
      <div className="space-y-4 p-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  const guard = system.live_guard
  const bot = status?.bot
  const live = system.trading.effective_mode === 'live'

  const logColumns: Column<AuditLogEntry>[] = [
    { key: 'ts', header: 'When', render: (row) => <span className="text-ink-muted">{dateTime(row.ts)}</span> },
    {
      key: 'severity',
      header: 'Severity',
      render: (row) => (
        <Badge tone={row.severity === 'CRITICAL' ? 'down' : row.severity === 'WARNING' ? 'warn' : 'neutral'}>
          {row.severity}
        </Badge>
      ),
    },
    { key: 'event', header: 'Event', render: (row) => <span className="font-mono text-2xs text-ink">{row.event_type}</span> },
    { key: 'actor', header: 'Actor', render: (row) => <span className="text-xs text-ink-muted">{row.actor}</span> },
    { key: 'symbol', header: 'Symbol', render: (row) => <span className="text-xs">{row.symbol ?? '—'}</span> },
    {
      key: 'message',
      header: 'Message',
      className: 'whitespace-normal',
      render: (row) => <span className="text-xs text-ink-muted">{row.message}</span>,
    },
  ]

  return (
    <div className="space-y-4 p-4">
      <PageHeader
        title="System"
        description="Connectivity, the live-trading guard, data coverage and the audit trail."
        actions={
          <Button
            size="sm"
            variant="secondary"
            loading={action.isPending}
            onClick={() =>
              action.mutate(
                { action: 'reconcile' },
                {
                  onSuccess: () => notify('success', 'Reconciliation complete.'),
                  onError: (error) => notify('error', 'Reconciliation failed', error.message),
                },
              )
            }
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reconcile with exchange
          </Button>
        }
      />

      <Panel className={guard.allowed ? 'border-live/30' : undefined}>
        <PanelHeader
          title="Live trading guard"
          description="Every condition that must hold before a real-money order may be sent."
          icon={guard.allowed ? <ShieldAlert className="h-4 w-4 text-live" /> : <ShieldCheck className="h-4 w-4 text-up" />}
          actions={<Badge tone={guard.allowed ? 'live' : 'paper'}>{guard.allowed ? 'live orders permitted' : 'live orders blocked'}</Badge>}
        />
        <PanelBody className="space-y-3">
          <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(guard.checks).map(([name, passed]) => (
              <div key={name} className="flex items-center gap-2 rounded border border-white/5 bg-base-850 px-2.5 py-1.5">
                {passed ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-up" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 shrink-0 text-ink-faint" />
                )}
                <span className={cn('text-xs', passed ? 'text-ink' : 'text-ink-muted')}>
                  {name.replace(/_/g, ' ')}
                </span>
              </div>
            ))}
          </div>

          {guard.blockers.length > 0 && (
            <div>
              <p className="label mb-1.5">Currently blocking live orders</p>
              <ul className="space-y-1">
                {guard.blockers.map((blocker) => (
                  <li key={blocker} className="text-xs text-ink-muted">
                    • {blocker}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!live && (
            <NoticeBox tone="info" title="Running in paper mode">
              No real order can be placed. Every blocker above must be cleared at the server level —
              this page reports the guard's state, it cannot override it.
            </NoticeBox>
          )}

          {live && bot && !bot.live_resume_confirmed && (
            <div className="rounded-md border border-live/30 bg-live/10 p-3">
              <p className="text-xs font-semibold text-live">Live resume confirmation required</p>
              <p className="mt-1 text-xs text-ink-muted">
                The backend requires a human to acknowledge that live trading should resume after this
                restart. Until then, live orders stay blocked.
              </p>
              <Button variant="danger" size="sm" className="mt-2" onClick={() => setConfirmLive(true)}>
                Confirm live resume
              </Button>
            </div>
          )}
        </PanelBody>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel>
          <PanelHeader title="Exchange" icon={<Wifi className="h-4 w-4 text-accent" />} />
          <PanelBody className="space-y-2 text-xs">
            <StatusRow ok={system.exchange.exchange_reachable} label="Reachable" detail={system.exchange.exchange_detail} />
            <Row label="Server time" value={system.exchange.exchange_server_time ? dateTime(system.exchange.exchange_server_time) : '—'} />
            <Row
              label="Clock offset"
              value={`${system.exchange.clock_offset_ms} ms`}
              tone={Math.abs(system.exchange.clock_offset_ms) > 5000 ? 'text-down' : undefined}
            />
            <Row label="Tickers cached" value={String(system.exchange.tickers_cached)} />
            <Row label="Last ticker fetch" value={timeAgo(system.exchange.tickers_fetched_at)} />
            {system.exchange.last_error && (
              <p className="rounded border border-down/25 bg-down/10 p-2 text-2xs text-down">{system.exchange.last_error}</p>
            )}
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader title="Engine" icon={<Activity className="h-4 w-4 text-accent" />} />
          <PanelBody className="space-y-2 text-xs">
            <StatusRow ok={system.engine.loop_running} label="Scan loop running" />
            <Row label="Last tick" value={timeAgo(system.engine.last_tick_at)} />
            <Row
              label="Consecutive failures"
              value={String(system.engine.consecutive_failures)}
              tone={system.engine.consecutive_failures > 0 ? 'text-warn' : undefined}
            />
            <Row label="Executor" value={system.engine.executor} />
            <StatusRow
              ok={Boolean(system.engine.websocket.connected)}
              label="WebSocket"
              detail={
                system.engine.websocket.enabled
                  ? `${system.engine.websocket.symbols?.length ?? 0} symbols · ${system.engine.websocket.reconnects ?? 0} reconnects`
                  : 'disabled'
              }
            />
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader title="Infrastructure" icon={<Database className="h-4 w-4 text-accent" />} />
          <PanelBody className="space-y-2 text-xs">
            <StatusRow
              ok={system.redis.connected}
              label="Redis"
              detail={
                system.redis.connected
                  ? `${system.redis.url_scheme} · locks and idempotency available`
                  : 'unavailable — trading stops rather than risking a duplicate order'
              }
            />
            <Row label="App version" value={system.app.version} />
            <Row label="Environment" value={system.app.env} />
            <Row label="Log level" value={system.app.log_level} />
            {bot && (
              <>
                <Row label="Bot state" value={bot.state} />
                <Row label="Last reconciled" value={timeAgo(bot.last_reconciled_at)} />
                <Row
                  label="Reconciliation required"
                  value={bot.reconciliation_required ? 'yes' : 'no'}
                  tone={bot.reconciliation_required ? 'text-warn' : undefined}
                />
              </>
            )}
          </PanelBody>
        </Panel>
      </div>

      <Panel>
        <PanelHeader
          title="Rate limits"
          description="Token-bucket state per endpoint group. The bot throttles itself below the documented limits."
          icon={<Gauge className="h-4 w-4 text-accent" />}
        />
        <PanelBody className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(system.rate_limits).map(([group, limit]) => (
            <div key={group} className="rounded-md border border-white/5 bg-base-850 p-3">
              <p className="text-xs font-medium text-ink">{group}</p>
              <p className="tnum mt-1 text-lg font-semibold">{limit.tokens_available.toFixed(1)}</p>
              <p className="text-2xs text-ink-faint">
                {limit.effective_rate_per_sec}/s used of {limit.documented_limit_per_sec}/s documented ·{' '}
                {limit.requests} requests
              </p>
            </div>
          ))}
        </PanelBody>
      </Panel>

      <Panel>
        <PanelHeader
          title="Candle data coverage"
          description={`${coverage?.required_for_full_indicators ?? 200} candles are needed before the 200-period indicators are meaningful.`}
        />
        {coverage && coverage.coverage.length > 0 ? (
          <PanelBody className="space-y-3">
            {coverage.coverage.map((entry) => (
              <div key={entry.symbol}>
                <p className="text-xs font-semibold text-ink">{entry.symbol}</p>
                <div className="mt-1 grid gap-1.5 sm:grid-cols-3 lg:grid-cols-5">
                  {Object.entries(entry.timeframes).map(([timeframe, info]) => (
                    <div
                      key={timeframe}
                      className={cn(
                        'rounded border px-2 py-1.5 text-2xs',
                        info.sufficient_for_ema200
                          ? 'border-up/20 bg-up/8 text-up'
                          : 'border-warn/20 bg-warn/8 text-warn',
                      )}
                    >
                      <span className="font-semibold">{timeframe}</span> · {info.candles} candles
                      <span className="block text-ink-faint">{timeAgo(info.latest_open_time)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </PanelBody>
        ) : (
          <EmptyState title="No stored candles yet" description="Coverage appears once the engine has run a scan." />
        )}
      </Panel>

      <Panel>
        <PanelHeader
          title="Audit log"
          description="Secrets, passwords and tokens are never written here."
          actions={
            <NativeSelect value={eventType} onChange={(event) => setEventType(event.target.value)} className="h-8 w-52 text-xs">
              <option value="">All events</option>
              {(logs?.event_types ?? []).map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </NativeSelect>
          }
        />
        <DataTable
          columns={logColumns}
          rows={logs?.logs ?? []}
          rowKey={(row) => row.id}
          empty={<EmptyState title="No audit entries" />}
        />
      </Panel>

      <Dialog
        open={confirmLive}
        onOpenChange={setConfirmLive}
        tone="danger"
        title="Confirm that live trading should resume"
        description="This acknowledges that real money is at risk. It does not enable live mode — that is an environment switch — it only clears the post-restart confirmation the backend requires."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmLive(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={action.isPending}
              disabled={confirmText !== LIVE_CONFIRMATION}
              onClick={() =>
                action.mutate(
                  { action: 'confirm-live-resume', body: { confirmation: confirmText } },
                  {
                    onSuccess: () => {
                      notify('success', 'Live resume confirmed.')
                      setConfirmLive(false)
                      setConfirmText('')
                    },
                    onError: (error) =>
                      notify('error', 'Confirmation rejected', error instanceof ApiError ? error.message : String(error)),
                  },
                )
              }
            >
              Confirm
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <NoticeBox tone="danger" title="Before you confirm">
            Check that open positions match the exchange, that stops are in place, and that the daily
            limits above are the ones you intend. The backend re-validates all of this independently —
            typing the phrase below is an acknowledgement, not an authorisation.
          </NoticeBox>
          <Field label={`Type ${LIVE_CONFIRMATION} to continue`}>
            <Input value={confirmText} onChange={(event) => setConfirmText(event.target.value)} placeholder={LIVE_CONFIRMATION} />
          </Field>
        </div>
      </Dialog>
    </div>
  )
}

function StatusRow({ ok, label, detail }: { ok: boolean; label: string; detail?: string }) {
  return (
    <div className="flex items-start gap-2">
      {ok ? (
        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-up" />
      ) : (
        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-down" />
      )}
      <div className="min-w-0">
        <p className="font-medium text-ink">{label}</p>
        {detail && <p className="break-words text-2xs text-ink-faint">{detail}</p>}
      </div>
    </div>
  )
}

function Row({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-ink-faint">{label}</span>
      <span className={cn('tnum text-right', tone ?? 'text-ink')}>{value}</span>
    </div>
  )
}
