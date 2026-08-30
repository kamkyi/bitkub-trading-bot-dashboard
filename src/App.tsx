import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { useAuth } from '@/hooks/useAuth'
import { LoginPage } from '@/pages/Login'

// Route-level splitting: the sign-in screen must render fast even on a cold
// cache, and the heavy chart pages are only fetched once you navigate to them.
const Overview = lazy(() => import('@/pages/Overview'))
const Markets = lazy(() => import('@/pages/Markets'))
const MarketDetail = lazy(() => import('@/pages/MarketDetail'))
const Signals = lazy(() => import('@/pages/Signals'))
const Positions = lazy(() => import('@/pages/Positions'))
const Orders = lazy(() => import('@/pages/Orders'))
const Trades = lazy(() => import('@/pages/Trades'))
const Pnl = lazy(() => import('@/pages/Pnl'))
const Backtesting = lazy(() => import('@/pages/Backtesting'))
const TargetCalculator = lazy(() => import('@/pages/TargetCalculator'))
const Settings = lazy(() => import('@/pages/Settings'))
const System = lazy(() => import('@/pages/System'))

function FullScreenLoader({ label }: { label: string }) {
  return (
    <div className="flex h-full items-center justify-center gap-2 text-sm text-ink-muted">
      <Loader2 className="h-4 w-4 animate-spin" />
      {label}
    </div>
  )
}

export function App() {
  const { status } = useAuth()

  if (status === 'loading') return <FullScreenLoader label="Checking session…" />
  if (status === 'anonymous') return <LoginPage />

  return (
    <Suspense fallback={<FullScreenLoader label="Loading…" />}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Overview />} />
          <Route path="markets" element={<Markets />} />
          <Route path="markets/:symbol" element={<MarketDetail />} />
          <Route path="signals" element={<Signals />} />
          <Route path="positions" element={<Positions />} />
          <Route path="orders" element={<Orders />} />
          <Route path="trades" element={<Trades />} />
          <Route path="pnl" element={<Pnl />} />
          <Route path="backtesting" element={<Backtesting />} />
          <Route path="target-calculator" element={<TargetCalculator />} />
          <Route path="settings" element={<Settings />} />
          <Route path="system" element={<System />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
