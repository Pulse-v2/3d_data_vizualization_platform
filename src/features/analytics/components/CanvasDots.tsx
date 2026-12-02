import { useEffect, useMemo, useRef, useState } from 'react'
import { usePlotArea, useXAxisScale, useYAxisScale } from 'recharts'
import { findNearestPoint } from '../lib/nearestPoint'
import { ChartTooltip } from './ChartTooltip'

type CanvasDotsProps<T> = {
  data: readonly T[]
  x: (d: T) => number
  y: (d: T) => number
  color: string
  /** Dot radius, CSS px. */
  radius: number
  opacity: number
  /** Tooltip content for the dot under the pointer. */
  tooltip: (d: T) => { title: string; rows: Parameters<typeof ChartTooltip>[0]['rows'] }
}

/**
 * Scatter dots drawn on a `<canvas>` inside a Recharts chart, positioned with the chart's
 * own axis scales. One canvas instead of one SVG node per dot: re-rendering 1,500 dots
 * drops from ~270 ms to a few ms. Alpha still accumulates where dots overlap, so dense
 * areas read darker exactly as with SVG.
 */
export function CanvasDots<T>({ data, x, y, color, radius, opacity, tooltip }: CanvasDotsProps<T>) {
  const xScale = useXAxisScale()
  const yScale = useYAxisScale()
  const plot = usePlotArea()
  const canvas = useRef<HTMLCanvasElement>(null)
  const [hovered, setHovered] = useState<number | null>(null)

  // Dot centres relative to the plot area's top-left corner.
  const points = useMemo(() => {
    if (!xScale || !yScale || !plot) return null
    const xy = new Float32Array(data.length * 2)
    data.forEach((d, i) => {
      xy[i * 2] = Number(xScale(x(d))) - plot.x
      xy[i * 2 + 1] = Number(yScale(y(d))) - plot.y
    })
    return xy
  }, [data, x, y, xScale, yScale, plot])

  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx || !points || !plot) return
    const dpr = window.devicePixelRatio || 1
    el.width = Math.round(plot.width * dpr)
    el.height = Math.round(plot.height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, plot.width, plot.height)
    ctx.fillStyle = color
    ctx.globalAlpha = opacity
    for (let i = 0; i < points.length; i += 2) {
      ctx.beginPath()
      ctx.arc(points[i]!, points[i + 1]!, radius, 0, Math.PI * 2)
      ctx.fill()
    }
  }, [points, plot, color, opacity, radius])

  if (!plot || !points) return null
  const hit = hovered !== null && hovered < data.length ? hovered : null
  const content = hit === null ? null : tooltip(data[hit]!)
  const hx = hit === null ? 0 : points[hit * 2]!
  const hy = hit === null ? 0 : points[hit * 2 + 1]!

  return (
    <>
      <foreignObject x={plot.x} y={plot.y} width={plot.width} height={plot.height}>
        <canvas
          ref={canvas}
          aria-hidden="true"
          style={{ width: plot.width, height: plot.height, display: 'block' }}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect()
            const best = findNearestPoint(points, e.clientX - rect.left, e.clientY - rect.top)
            setHovered(best)
          }}
          onPointerLeave={() => setHovered(null)}
        />
      </foreignObject>
      {hit !== null && content && (
        <>
          <circle
            cx={plot.x + hx}
            cy={plot.y + hy}
            r={radius + 2}
            fill="none"
            stroke={color}
            strokeWidth={1.5}
            pointerEvents="none"
          />
          <foreignObject
            // Flip to the other side near the right/bottom edges of the plot.
            x={plot.x + (hx > plot.width / 2 ? hx - 172 : hx + 12)}
            y={plot.y + Math.max(0, Math.min(hy - 30, plot.height - 76))}
            width={160}
            height={80}
            pointerEvents="none"
          >
            <ChartTooltip {...content} />
          </foreignObject>
        </>
      )}
    </>
  )
}
