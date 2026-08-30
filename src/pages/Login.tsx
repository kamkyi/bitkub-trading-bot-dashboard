import { useState, type FormEvent } from 'react'
import { FlaskConical, Loader2, ShieldAlert, Wallet } from 'lucide-react'
import { Button, Field, Input, Panel } from '@/components/ui/primitives'
import { useAuth } from '@/hooks/useAuth'
import { ApiError } from '@/lib/api'

/**
 * Sign-in / first-account bootstrap.
 *
 * The session is an HttpOnly cookie set by the backend: nothing here ever
 * stores a token, and no Bitkub credential is present in the browser at all.
 */
export function LoginPage() {
  const { signIn, bootstrap, needsBootstrap } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const creating = needsBootstrap

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    if (creating && password !== confirm) {
      setError('The two passwords do not match.')
      return
    }

    setBusy(true)
    try {
      if (creating) await bootstrap(username.trim(), password)
      else await signIn(username.trim(), password)
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Sign-in failed. Please try again.')
    } finally {
      setBusy(false)
      setPassword('')
      setConfirm('')
    }
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-base-950 p-4">
      <div className="w-full max-w-md">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-lg bg-accent/15 p-2.5">
            <Wallet className="h-6 w-6 text-accent" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Bitkub Trading Bot</h1>
            <p className="text-xs text-ink-faint">Operator console</p>
          </div>
        </div>

        <Panel>
          <form onSubmit={onSubmit} className="space-y-4 p-5">
            <div>
              <h2 className="text-sm font-semibold text-ink">
                {creating ? 'Create the first operator account' : 'Sign in'}
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                {creating
                  ? 'No account exists yet. The account you create here becomes the admin, and this form is then permanently closed.'
                  : 'This console controls a trading system. Sign in to continue.'}
              </p>
            </div>

            <Field label="Username">
              <Input
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                autoComplete="username"
                autoFocus
                required
                minLength={3}
                pattern="[A-Za-z0-9_.\-]+"
              />
            </Field>

            <Field
              label="Password"
              hint={creating ? 'At least 10 characters, mixing letters, digits and symbols.' : undefined}
            >
              <Input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={creating ? 'new-password' : 'current-password'}
                required
              />
            </Field>

            {creating && (
              <Field label="Confirm password">
                <Input
                  type="password"
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  autoComplete="new-password"
                  required
                />
              </Field>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-md border border-down/30 bg-down/10 p-2.5 text-xs text-down">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" className="w-full justify-center" disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {creating ? 'Create account and sign in' : 'Sign in'}
            </Button>
          </form>
        </Panel>

        <div className="mt-4 flex items-start gap-2 rounded-md border border-paper/25 bg-paper/10 p-3 text-xs text-paper">
          <FlaskConical className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p>
            The bot starts in <strong>paper trading</strong> mode. Live trading stays impossible until
            it is enabled in the server environment and restarted — it can never be switched on from
            this browser.
          </p>
        </div>
      </div>
    </div>
  )
}
