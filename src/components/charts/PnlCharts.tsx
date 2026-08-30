import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CHART, axisProps, tooltipStyle } from './theme'
import { dateOnly, toNumber } from '@/lib/format'
import type { PnlHistoryPoint } from '@/lib/types'

const compact = (value: number) =>
  Math.abs(value) >= 1000 ? `${(value / 1000).toFixed(1)}k` : value.toFixed(0)

/** Daily NET P&L. Green above zero, red below — no other colour is used. */
export function DailyPnlChart({ series }: { series: PnlHistoryPoint[] }) {
  const data = series.map((point) => ({
    date: dateOnly(point.date),
    net: toNumber(point.realized_net_pnl),
    gross: toNumber(point.realized_gross_pnl),
  }))

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid stroke={CHART.grid} vertical={false} />
        <XAxis dataKey="date" {...axisProps} />
        <YAxis {...axisProps} tickFormatter={compact} />
        <Tooltip
          {...tooltipStyle}
          formatter={(value: number, name: string) => [
            `${value.toLocaleString()} THB`,
            name === 'net' ? 'Net P&L' : 'Gross P&L',
          ]}
        />
        <Bar dataKey="net" radius={[2, 2, 0, 0]}>
          {data.map((entry, index) => (
            <Cell key={index} fill={entry.net >= 0 ? CHART.up : CHART.down} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

/** Cumulative NET equity curve. */
export function CumulativePnlChart({ series }: { series: PnlHistoryPoint[] }) {
  const data = series.map((point) => ({
    date: dateOnly(point.date),
    cumulative: toNumber(point.cumulative_net_pnl),
  }))
  const last = data.at(-1)?.cumulative ?? 0
  const colour = last >= 0 ? CHART.up : CHART.down

  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id="equityFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colour} stopOpacity={0.28} />
            <stop offset="100%" stopColor={colour} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={CHART.grid} vertical={false} />
        <XAxis dataKey="date" {...axisProps} />
        <YAxis {...axisProps} tickFormatter={compact} />
        <Tooltip {...tooltipStyle} formatter={(value: number) => [`${value.toLocaleString()} THB`, 'Cumulative net']} />
        <Area
          type="monotone"
          dataKey="cumulative"
          stroke={colour}
          strokeWidth={2}
          fill="url(#equityFill)"
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

/** Drawdown from the running peak — always negative, always red. */
export function DrawdownChart({ series }: { series: PnlHistoryPoint[] }) {
  let peak = 0
  const data = series.map((point) => {
    const cumulative = toNumber(point.cumulative_net_pnl)
    peak = Math.max(peak, cumulative)
    return { date: dateOnly(point.date), drawdown: cumulative - peak }
  })

  return (
    <ResponsiveContainer width="100%" height={180}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid stroke={CHART.grid} vertical={false} />
        <XAxis dataKey="date" {...axisProps} />
        <YAxis {...axisProps} tickFormatter={compact} />
        <Tooltip {...tooltipStyle} formatter={(value: number) => [`${value.toLocaleString()} THB`, 'Drawdown']} />
        <Area type="monotone" dataKey="drawdown" stroke={CHART.down} strokeWidth={1.5} fill={CHART.down} fillOpacity={0.18} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

/** Equity curve for a backtest result. */
export function EquityCurveChart({
  points,
}: {
  points: { timestamp: string; equity: string }[]
}) {
  const data = points.map((point) => ({
    time: new Date(point.timestamp).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
    equity: toNumber(point.equity),
  }))

  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid stroke={CHART.grid} vertical={false} />
        <XAxis dataKey="time" {...axisProps} minTickGap={40} />
        <YAxis {...axisProps} domain={['auto', 'auto']} tickFormatter={compact} />
        <Tooltip {...tooltipStyle} formatter={(value: number) => [`${value.toLocaleString()} THB`, 'Equity']} />
        <Line type="monotone" dataKey="equity" stroke={CHART.accent} strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  )
}

/** Win/loss split as a simple two-bar comparison. */
export function WinLossChart({ wins, losses }: { wins: number; losses: number }) {
  const data = [
    { name: 'Wins', value: wins, fill: CHART.up },
    { name: 'Losses', value: losses, fill: CHART.down },
  ]
  return (
    <ResponsiveContainer width="100%" height={140}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
        <XAxis type="number" {...axisProps} allowDecimals={false} />
        <YAxis type="category" dataKey="name" {...axisProps} width={52} />
        <Tooltip {...tooltipStyle} />
        <Bar dataKey="value" radius={[0, 3, 3, 0]}>
          {data.map((entry, index) => (
            <Cell key={index} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

/** Per-symbol net contribution. */
export function SymbolPerformanceChart({
  data,
}: {
  data: { symbol: string; net: number }[]
}) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(140, data.length * 34)}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
        <CartesianGrid stroke={CHART.grid} horizontal={false} />
        <XAxis type="number" {...axisProps} tickFormatter={compact} />
        <YAxis type="category" dataKey="symbol" {...axisProps} width={82} />
        <Tooltip {...tooltipStyle} formatter={(value: number) => [`${value.toLocaleString()} THB`, 'Net P&L']} />
        <Bar dataKey="net" radius={[0, 3, 3, 0]}>
          {data.map((entry, index) => (
            <Cell key={index} fill={entry.net >= 0 ? CHART.up : CHART.down} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

/** Capital allocation: deployed vs available vs reserve. */
export function AllocationBar({
  deployed,
  available,
  exposureCap,
}: {
  deployed: number
  available: number
  exposureCap: number
}) {
  const total = deployed + available
  if (total <= 0) return null
  const deployedPct = (deployed / total) * 100
  const capPct = Math.min(100, (exposureCap / total) * 100)

  return (
    <div>
      <div className="relative h-6 overflow-hidden rounded bg-base-800">
        <div className="h-full bg-accent/70" style={{ width: `${deployedPct}%` }} />
        <div
          className="absolute top-0 h-full w-0.5 bg-warn"
          style={{ left: `${capPct}%` }}
          title="Maximum portfolio exposure"
        />
      </div>
      <div className="mt-1.5 flex justify-between text-2xs text-ink-faint">
        <span>
          <span className="mr-1 inline-block h-2 w-2 rounded-sm bg-accent/70 align-middle" />
          Deployed {deployed.toLocaleString()} THB
        </span>
        <span>
          <span className="mr-1 inline-block h-2 w-2 rounded-sm bg-warn align-middle" />
          Exposure cap {exposureCap.toLocaleString()} THB
        </span>
      </div>
    </div>
  )
}
