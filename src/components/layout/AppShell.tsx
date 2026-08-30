import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  Calculator,
  ClipboardList,
  Coins,
  FlaskRound,
  Gauge,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Menu,
  Radar,
  Settings as SettingsIcon,
  Wallet,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge, Button } from '@/components/ui/primitives'
import { ModeBanner, ModePill } from './ModeBanner'
import { KillSwitch } from './KillSwitch'
import { useBotStatus } from '@/hooks/queries'
import { useAuth } from '@/hooks/useAuth'
import { pnlColor, thb, timeAgo } from '@/lib/format'

const NAV = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/markets', label: 'Markets', icon: Radar },
  { to: '/signals', label: 'Signals', icon: Activity },
  { to: '/positions', label: 'Positions', icon: Coins },
  { to: '/orders', label: 'Orders', icon: ListOrdered },
  { to: '/trades', label: 'Trade History', icon: ClipboardList },
  { to: '/pnl', label: 'P&L', icon: BarChart3 },
  { to: '/backtesting', label: 'Backtesting', icon: FlaskRound },
  { to: '/target-calculator', label: 'Target Calculator', icon: Calculator },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
  { to: '/system', label: 'System', icon: Gauge },
]

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { data: status } = useBotStatus()
  const { user, signOut } = useAuth()

  const bot = status?.bot
  const mode = status?.mode ?? 'paper'

  return (
    <div className="flex h-full flex-col bg-base-950">
      <ModeBanner mode={mode} emergencyStop={bot?.emergency_stop} />

      <div className="flex min-h-0 flex-1">
        {/* Sidebar — desktop */}
        <aside className="hidden w-56 shrink-0 flex-col border-r border-white/5 bg-base-900 lg:flex">
          <SidebarContent />
          <div className="border-t border-white/5 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-ink">{user?.username}</p>
                <p className="text-2xs text-ink-faint">{user?.role}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => void signOut()} title="Sign out">
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </aside>

        {/* Sidebar — mobile drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
            <aside className="absolute left-0 top-0 flex h-full w-64 flex-col border-r border-white/5 bg-base-900">
              <div className="flex items-center justify-between border-b border-white/5 px-4 py-3">
                <span className="text-sm font-semibold">Navigation</span>
                <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <SidebarContent onNavigate={() => setMobileOpen(false)} />
              <div className="border-t border-white/5 p-3">
                <Button variant="ghost" size="sm" className="w-full" onClick={() => void signOut()}>
                  <LogOut className="h-4 w-4" /> Sign out
                </Button>
              </div>
            </aside>
          </div>
        )}

        {/* Main */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/5 bg-base-900/60 px-4 py-2.5 backdrop-blur">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </Button>

            <ModePill mode={mode} />

            {bot && (
              <Badge
                tone={
                  bot.emergency_stop
                    ? 'down'
                    : bot.state === 'RUNNING'
                      ? 'up'
                      : bot.state === 'ERROR'
                        ? 'down'
                        : 'warn'
                }
              >
                {bot.state}
              </Badge>
            )}

            {status && (
              <div className="hidden items-center gap-5 sm:flex">
                <HeaderStat
                  label="Net today"
                  value={thb(status.today.realized_net_pnl, { sign: true })}
                  tone={pnlColor(status.today.realized_net_pnl)}
                />
                <HeaderStat label="Open" value={String(status.open_positions)} />
                <HeaderStat label="Trades" value={String(status.today.trades_count)} />
              </div>
            )}

            <div className="ml-auto flex items-center gap-2">
              {bot?.last_scan_at && (
                <span className="hidden text-2xs text-ink-faint md:inline">
                  scan {timeAgo(bot.last_scan_at)}
                </span>
              )}
              {bot && <KillSwitch bot={bot} />}
            </div>
          </header>

          <main className="min-h-0 flex-1 overflow-y-auto">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}

function HeaderStat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="leading-tight">
      <p className="text-2xs uppercase tracking-wider text-ink-faint">{label}</p>
      <p className={cn('tnum text-sm font-semibold', tone)}>{value}</p>
    </div>
  )
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <>
      <div className="flex items-center gap-2 border-b border-white/5 px-4 py-3.5">
        <Wallet className="h-5 w-5 text-accent" />
        <div className="leading-tight">
          <p className="text-sm font-semibold tracking-tight">Bitkub Bot</p>
          <p className="text-2xs text-ink-faint">Capital protection first</p>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto p-2">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'mb-0.5 flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors',
                isActive
                  ? 'bg-accent/15 font-medium text-accent'
                  : 'text-ink-muted hover:bg-white/5 hover:text-ink',
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>
    </>
  )
}
