import { useEffect, useRef } from 'react'
import {
  ColorType,
  CrosshairMode,
  LineStyle,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts'
import { CHART } from './theme'
import type { Candle, CandleResponse } from '@/lib/types'

/**
 * TradingView lightweight-charts candlestick view.
 *
 * The chart is created once and then *updated* through the series APIs — never
 * re-created on every render, which would destroy the user's pan/zoom position
 * every time a poll returns.
 */

type Overlay = 'ema20' | 'ema50' | 'ema200'

const OVERLAY_COLOURS: Record<Overlay, string> = {
  ema20: '#38bdf8',
  ema50: '#a78bfa',
  ema200: '#f59e0b',
}

function toUtc(seconds: number): UTCTimestamp {
  return seconds as UTCTimestamp
}

/** Indicator arrays are aligned index-for-index with the candle array. */
function overlayData(candles: Candle[], values: (number | null)[] | undefined) {
  if (!values) return []
  return candles
    .map((candle, index) => ({ time: toUtc(candle.time), value: values[index] }))
    .filter((point): point is { time: UTCTimestamp; value: number } => point.value !== null && point.value !== undefined)
}

export function CandleChart({
  data,
  height = 380,
  showVolume = true,
  overlays = ['ema20', 'ema50', 'ema200'],
}: {
  data: CandleResponse | undefined
  height?: number
  showVolume?: boolean
  overlays?: Overlay[]
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const candleRef = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const volumeRef = useRef<ISeriesApi<'Histogram'> | null>(null)
  const overlayRefs = useRef<Partial<Record<Overlay, ISeriesApi<'Line'>>>>({})
  const fittedRef = useRef(false)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const chart = createChart(container, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: CHART.text,
        fontSize: 11,
      },
      grid: {
        vertLines: { color: CHART.grid },
        horzLines: { color: CHART.grid },
      },
      rightPriceScale: { borderColor: CHART.grid, scaleMargins: { top: 0.08, bottom: showVolume ? 0.26 : 0.08 } },
      timeScale: { borderColor: CHART.grid, timeVisible: true, secondsVisible: false },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: CHART.axis, style: LineStyle.Dashed, labelBackgroundColor: '#242b38' },
        horzLine: { color: CHART.axis, style: LineStyle.Dashed, labelBackgroundColor: '#242b38' },
      },
      handleScale: { axisPressedMouseMove: { time: true, price: false } },
      autoSize: true,
    })

    candleRef.current = chart.addCandlestickSeries({
      upColor: CHART.up,
      downColor: CHART.down,
      borderUpColor: CHART.up,
      borderDownColor: CHART.down,
      wickUpColor: CHART.up,
      wickDownColor: CHART.down,
    })

    if (showVolume) {
      volumeRef.current = chart.addHistogramSeries({
        priceFormat: { type: 'volume' },
        priceScaleId: 'volume',
      })
      chart.priceScale('volume').applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } })
    }

    for (const overlay of overlays) {
      overlayRefs.current[overlay] = chart.addLineSeries({
        color: OVERLAY_COLOURS[overlay],
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      })
    }

    chartRef.current = chart
    return () => {
      chart.remove()
      chartRef.current = null
      candleRef.current = null
      volumeRef.current = null
      overlayRefs.current = {}
      fittedRef.current = false
    }
    // Series composition is fixed for the lifetime of a mounted chart; changing
    // it remounts via the `key` the caller supplies.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const candles = data?.candles
    if (!candleRef.current || !candles || candles.length === 0) return

    candleRef.current.setData(
      candles.map((candle) => ({
        time: toUtc(candle.time),
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
      })),
    )

    volumeRef.current?.setData(
      candles.map((candle) => ({
        time: toUtc(candle.time),
        value: candle.volume,
        color: candle.close >= candle.open ? 'rgba(34,197,94,0.35)' : 'rgba(239,68,68,0.35)',
      })),
    )

    for (const overlay of overlays) {
      overlayRefs.current[overlay]?.setData(overlayData(candles, data?.indicators?.[overlay]))
    }

    // Fit once, on the first load. Later polls must not yank the viewport back.
    if (!fittedRef.current) {
      chartRef.current?.timeScale().fitContent()
      fittedRef.current = true
    }
  }, [data, overlays])

  // Support/resistance are drawn as price lines so they survive data updates.
  useEffect(() => {
    const series = candleRef.current
    if (!series) return
    const lines = [
      data?.levels?.support !== null && data?.levels?.support !== undefined
        ? series.createPriceLine({
            price: data.levels.support,
            color: CHART.up,
            lineWidth: 1,
            lineStyle: LineStyle.Dotted,
            axisLabelVisible: true,
            title: 'support',
          })
        : null,
      data?.levels?.resistance !== null && data?.levels?.resistance !== undefined
        ? series.createPriceLine({
            price: data.levels.resistance,
            color: CHART.down,
            lineWidth: 1,
            lineStyle: LineStyle.Dotted,
            axisLabelVisible: true,
            title: 'resistance',
          })
        : null,
    ]
    return () => {
      for (const line of lines) if (line) series.removePriceLine(line)
    }
  }, [data?.levels?.support, data?.levels?.resistance])

  return (
    <div className="relative">
      <div ref={containerRef} style={{ height }} />
      <div className="pointer-events-none absolute left-2 top-2 flex gap-3 text-2xs">
        {overlays.map((overlay) => (
          <span key={overlay} className="flex items-center gap-1" style={{ color: OVERLAY_COLOURS[overlay] }}>
            <span className="inline-block h-0.5 w-3" style={{ background: OVERLAY_COLOURS[overlay] }} />
            {overlay.toUpperCase()}
          </span>
        ))}
      </div>
      {(!data || data.candles.length === 0) && (
        <div className="absolute inset-0 flex items-center justify-center text-xs text-ink-faint">
          No stored candles for this symbol and timeframe yet.
        </div>
      )}
    </div>
  )
}

/** RSI sub-chart, drawn with the same library so the time axes line up. */
export function RsiChart({ data, height = 110 }: { data: CandleResponse | undefined; height?: number }) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const lineRef = useRef<ISeriesApi<'Line'> | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const chart = createChart(container, {
      layout: { background: { type: ColorType.Solid, color: 'transparent' }, textColor: CHART.text, fontSize: 11 },
      grid: { vertLines: { color: CHART.grid }, horzLines: { color: CHART.grid } },
      rightPriceScale: { borderColor: CHART.grid },
      timeScale: { borderColor: CHART.grid, timeVisible: true, secondsVisible: false },
      crosshair: { mode: CrosshairMode.Normal },
      autoSize: true,
    })
    const line = chart.addLineSeries({ color: CHART.accent, lineWidth: 1, priceLineVisible: false })
    for (const level of [30, 70]) {
      line.createPriceLine({
        price: level,
        color: level === 70 ? CHART.down : CHART.up,
        lineWidth: 1,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
        title: String(level),
      })
    }
    lineRef.current = line
    chartRef.current = chart
    return () => {
      chart.remove()
      chartRef.current = null
      lineRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!lineRef.current || !data?.candles?.length) return
    lineRef.current.setData(overlayData(data.candles, data.indicators?.rsi14))
    chartRef.current?.timeScale().fitContent()
  }, [data])

  return <div ref={containerRef} style={{ height }} />
}
