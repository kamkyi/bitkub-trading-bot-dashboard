/** Shared chart tokens so every visualisation reads as one system. */
export const CHART = {
  grid: '#1d232f',
  axis: '#6b7688',
  up: '#22c55e',
  down: '#ef4444',
  accent: '#4c8dff',
  warn: '#f59e0b',
  surface: '#0b0e14',
  text: '#9aa4b8',
} as const

export const axisProps = {
  stroke: CHART.axis,
  tick: { fill: CHART.axis, fontSize: 11 },
  tickLine: false,
  axisLine: { stroke: CHART.grid },
} as const

export const tooltipStyle = {
  contentStyle: {
    background: '#161b25',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 6,
    fontSize: 12,
    color: '#e6e9ef',
  },
  labelStyle: { color: '#9aa4b8', marginBottom: 4 },
  itemStyle: { color: '#e6e9ef' },
} as const
