import { useState } from 'react'
import { AlertOctagon, Loader2, Pause, Play, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/primitives'
import { Dialog } from '@/components/ui/dialog'
import { useToast } from '@/components/ui/toast'
import { useBotAction } from '@/hooks/queries'
import { ApiError } from '@/lib/api'
import type { BotStateSnapshot } from '@/lib/types'

/**
 * Bot controls. The dialogs are usability protection only — the backend
 * enforces every one of these states independently of what this UI shows.
 */
export function KillSwitch({ bot }: { bot: BotStateSnapshot }) {
  const [confirmStop, setConfirmStop] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [clearReason, setClearReason] = useState('')
  const action = useBotAction()
  const { notify } = useToast()

  const run = async (name: string, body?: unknown, success?: string) => {
    try {
      await action.mutateAsync({ action: name, body })
      if (success) notify('success', success)
    } catch (error) {
      notify('error', 'Action failed', error instanceof ApiError ? error.message : String(error))
    }
  }

  if (bot.emergency_stop) {
    return (
      <>
        <Button variant="warning" size="sm" onClick={() => setConfirmClear(true)}>
          <ShieldCheck className="h-3.5 w-3.5" />
          Clear stop
        </Button>
        <Dialog
          open={confirmClear}
          onOpenChange={setConfirmClear}
          tone="warning"
          title="Clear the emergency stop?"
          description="The bot will remain PAUSED and will require reconciliation before it can trade again. It does not resume automatically."
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirmClear(false)}>
                Cancel
              </Button>
              <Button
                variant="warning"
                loading={action.isPending}
                disabled={clearReason.trim().length < 5}
                onClick={async () => {
                  await run('clear-emergency-stop', { reason: clearReason }, 'Emergency stop cleared.')
                  setConfirmClear(false)
                  setClearReason('')
                }}
              >
                Clear stop
              </Button>
            </>
          }
        >
          <label className="block">
            <span className="label">Reason (recorded in the audit log)</span>
            <input
              value={clearReason}
              onChange={(event) => setClearReason(event.target.value)}
              placeholder="e.g. Investigated the spread spike; conditions are normal again"
              className="mt-1.5 h-9 w-full rounded-md border border-white/8 bg-base-850 px-3 text-sm"
            />
          </label>
          {bot.emergency_stop_reason && (
            <p className="mt-3 rounded border border-white/5 bg-base-850 p-2.5 text-xs text-ink-muted">
              <span className="font-semibold text-ink">Stopped because:</span> {bot.emergency_stop_reason}
            </p>
          )}
        </Dialog>
      </>
    )
  }

  return (
    <>
      {bot.state === 'RUNNING' ? (
        <Button
          variant="secondary"
          size="sm"
          loading={action.isPending}
          onClick={() => run('pause', undefined, 'Bot paused.')}
        >
          <Pause className="h-3.5 w-3.5" />
          Pause
        </Button>
      ) : (
        <Button
          variant="success"
          size="sm"
          loading={action.isPending}
          onClick={() => run('start', undefined, 'Bot started.')}
        >
          <Play className="h-3.5 w-3.5" />
          Start
        </Button>
      )}

      <Button variant="danger" size="sm" onClick={() => setConfirmStop(true)}>
        <AlertOctagon className="h-3.5 w-3.5" />
        Emergency stop
      </Button>

      <Dialog
        open={confirmStop}
        onOpenChange={setConfirmStop}
        tone="danger"
        title="Engage the emergency stop?"
        description="All new orders are blocked immediately and any open bot orders are cancelled. Existing positions are NOT liquidated — close those deliberately from the Positions page."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmStop(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={action.isPending}
              onClick={async () => {
                await run(
                  'emergency-stop',
                  { reason: 'Operator engaged the emergency stop from the dashboard.', cancel_open_orders: true },
                  'Emergency stop engaged.',
                )
                setConfirmStop(false)
              }}
            >
              {action.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Stop everything
            </Button>
          </>
        }
      />
    </>
  )
}
