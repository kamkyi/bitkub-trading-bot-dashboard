import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { cn } from '@/lib/utils'

type ToastTone = 'success' | 'error' | 'info'
interface Toast {
  id: number
  tone: ToastTone
  title: string
  detail?: string
}

const ToastContext = createContext<{
  notify: (tone: ToastTone, title: string, detail?: string) => void
} | null>(null)

const ICONS: Record<ToastTone, ReactNode> = {
  success: <CheckCircle2 className="h-4 w-4 text-up" />,
  error: <AlertTriangle className="h-4 w-4 text-down" />,
  info: <Info className="h-4 w-4 text-accent" />,
}

const BORDERS: Record<ToastTone, string> = {
  success: 'border-l-up',
  error: 'border-l-down',
  info: 'border-l-accent',
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((t) => t.id !== id))
  }, [])

  const notify = useCallback(
    (tone: ToastTone, title: string, detail?: string) => {
      const id = Date.now() + Math.random()
      setToasts((current) => [...current, { id, tone, title, detail }])
      // Errors stay longer: they usually need reading, not glancing at.
      window.setTimeout(() => dismiss(id), tone === 'error' ? 9000 : 4500)
    },
    [dismiss],
  )

  const value = useMemo(() => ({ notify }), [notify])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={cn(
              'pointer-events-auto flex items-start gap-2.5 rounded-md border border-white/8 border-l-2 bg-base-850 p-3 shadow-raised',
              BORDERS[toast.tone],
            )}
          >
            <div className="mt-0.5">{ICONS[toast.tone]}</div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-ink">{toast.title}</p>
              {toast.detail && <p className="mt-0.5 break-words text-xs text-ink-muted">{toast.detail}</p>}
            </div>
            <button
              onClick={() => dismiss(toast.id)}
              className="rounded p-0.5 text-ink-faint hover:text-ink"
              aria-label="Dismiss"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

// The provider and its companion hook belong together: splitting them would
// let a component import the hook without the provider in scope. Fast refresh
// falls back to a full reload for this file, which is an acceptable trade.
// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider')
  return context
}
