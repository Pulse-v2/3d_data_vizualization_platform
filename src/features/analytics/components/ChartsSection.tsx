import { memo } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts'
import type {
  CountryPrice,
  DistanceBand,
  ScatterPoint,
  StatusCount,
  WeeklyCount,
} from '@/domain/statistics'
import { STATUS_COLORS } from '@/features/visualization/lib/colors'
import {
  formatAxisNumber,
  formatEuro,
  formatInteger,
  formatKm,
  formatPercent,
  formatShortDate,
} from '@/utils/format'
import { extent } from '@/utils/scale'
import { useAnalytics } from '../hooks/useAnalytics'
import { CanvasDots } from './CanvasDots'
import { AXIS_PROPS, CHART, MAX_BAR_SIZE } from '../lib/chartTheme'
import { SCATTER_SAMPLE_SIZE } from '../lib/computeAnalytics'
import { ChartCard, DataTable } from './ChartCard'
import { ChartTooltip } from './ChartTooltip'

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** The datum behind the first tooltip entry (Recharts types it loosely). */
function datumOf<T>(props: TooltipContentProps): T | null {
  const entry = props.active ? props.payload[0] : undefined
  return (entry?.payload as T | undefined) ?? null
}

/** Powers of ten inside `[min, max]`, for log axes. */
function logTicks([min, max]: readonly [number, number]): number[] {
  const ticks: number[] = []
  for (let t = 10 ** Math.ceil(Math.log10(Math.max(min, 1))); t <= max; t *= 10) ticks.push(t)
  return ticks
}

const StatusChart = memo(function StatusChart({ data }: { data: StatusCount[] }) {
  const total = data.reduce((sum, d) => sum + d.count, 0)
  return (
    <ChartCard
      title="Deliveries by status"
      description="Number of filtered deliveries per status."
      height={240}
      empty={total === 0}
      table={
        <DataTable
          columns={['Status', 'Deliveries', 'Share']}
          rows={data.map((d) => [
            capitalize(d.status),
            formatInteger(d.count),
            formatPercent(d.count / total),
          ])}
        />
      }
    >
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 20, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke={CHART.grid} vertical={false} />
          <XAxis dataKey="status" tickFormatter={capitalize} {...AXIS_PROPS} />
          <YAxis tickFormatter={formatAxisNumber} width={48} axisLine={false} {...AXIS_PROPS} />
          <Tooltip
            cursor={{ fill: CHART.grid, fillOpacity: 0.5 }}
            content={(props) => {
              const d = datumOf<StatusCount>(props)
              return d ? (
                <ChartTooltip
                  title={capitalize(d.status)}
                  rows={[
                    {
                      key: 'count',
                      value: formatInteger(d.count),
                      name: `deliveries · ${formatPercent(d.count / total)}`,
                      color: STATUS_COLORS[d.status],
                    },
                  ]}
                />
              ) : null
            }}
          />
          <Bar
            dataKey="count"
            maxBarSize={MAX_BAR_SIZE}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          >
            {data.map((d) => (
              <Cell key={d.status} fill={STATUS_COLORS[d.status]} />
            ))}
            <LabelList
              dataKey="count"
              position="top"
              formatter={(v) => formatInteger(Number(v))}
              fill={CHART.textSecondary}
              fontSize={CHART.tickFontSize}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
})

const CountryPriceChart = memo(function CountryPriceChart({ data }: { data: CountryPrice[] }) {
  return (
    <ChartCard
      title="Average price by country"
      description="Mean delivery price per destination country, highest first."
      height={Math.max(240, data.length * 18 + 40)}
      empty={data.length === 0}
      table={
        <DataTable
          columns={['Country', 'Avg price', 'Deliveries']}
          rows={data.map((d) => [d.country, formatEuro(d.avgPrice), formatInteger(d.count)])}
        />
      }
    >
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid stroke={CHART.grid} horizontal={false} />
          <XAxis type="number" tickFormatter={formatEuro} {...AXIS_PROPS} />
          <YAxis
            type="category"
            dataKey="country"
            width={84}
            interval={0}
            axisLine={false}
            {...AXIS_PROPS}
          />
          <Tooltip
            cursor={{ fill: CHART.grid, fillOpacity: 0.5 }}
            content={(props) => {
              const d = datumOf<CountryPrice>(props)
              return d ? (
                <ChartTooltip
                  title={d.country}
                  rows={[
                    {
                      key: 'price',
                      value: formatEuro(d.avgPrice),
                      name: `avg · ${formatInteger(d.count)} deliveries`,
                      color: CHART.series1,
                    },
                  ]}
                />
              ) : null
            }}
          />
          <Bar
            dataKey="avgPrice"
            fill={CHART.series1}
            maxBarSize={MAX_BAR_SIZE}
            radius={[0, 4, 4, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
})

const TimelineChart = memo(function TimelineChart({ data }: { data: WeeklyCount[] }) {
  const total = data.reduce((sum, d) => sum + d.count, 0)
  return (
    <ChartCard
      title="Deliveries over time"
      description="Filtered deliveries created per week (weeks start on Monday, UTC)."
      height={240}
      empty={total === 0}
      table={
        <DataTable
          columns={['Week of', 'Deliveries']}
          rows={data.map((d) => [formatShortDate(d.weekStart), formatInteger(d.count)])}
        />
      }
    >
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 12, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid stroke={CHART.grid} vertical={false} />
          <XAxis
            dataKey="weekStart"
            type="number"
            scale="time"
            domain={['dataMin', 'dataMax']}
            tickFormatter={formatShortDate}
            minTickGap={24}
            {...AXIS_PROPS}
          />
          <YAxis tickFormatter={formatAxisNumber} width={48} axisLine={false} {...AXIS_PROPS} />
          <Tooltip
            cursor={{ stroke: CHART.textSecondary, strokeWidth: 1 }}
            content={(props) => {
              const d = datumOf<WeeklyCount>(props)
              return d ? (
                <ChartTooltip
                  title={`Week of ${formatShortDate(d.weekStart)}`}
                  rows={[
                    {
                      key: 'count',
                      value: formatInteger(d.count),
                      name: 'deliveries',
                      color: CHART.series1,
                    },
                  ]}
                />
              ) : null
            }}
          />
          <Line
            dataKey="count"
            stroke={CHART.series1}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            dot={false}
            activeDot={{ r: 4, fill: CHART.series1, stroke: CHART.surface, strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
})

const distanceOf = (p: ScatterPoint) => p.distance
const priceOf = (p: ScatterPoint) => p.price
const scatterTooltip = (d: ScatterPoint) => ({
  title: d.id,
  rows: [
    { key: 'price', value: formatEuro(d.price), name: 'price', color: CHART.series1 },
    { key: 'km', value: formatKm(d.distance), name: 'distance', color: CHART.series1 },
  ],
})

const DistancePriceChart = memo(function DistancePriceChart({
  sample,
  bands,
}: {
  sample: ScatterPoint[]
  bands: DistanceBand[]
}) {
  const xDomain = extent(sample, (p) => p.distance)
  const yDomain = extent(sample, (p) => p.price)
  const bandLabel = (from: number, to: number | null) =>
    to === null ? `${formatInteger(from)}+ km` : `${formatInteger(from)}–${formatKm(to)}`

  return (
    <ChartCard
      title="Distance vs price"
      description={`Each dot is a delivery (evenly spaced sample of up to ${formatInteger(SCATTER_SAMPLE_SIZE)}); both axes logarithmic.`}
      height={240}
      empty={sample.length === 0}
      table={
        <DataTable
          columns={['Distance', 'Deliveries', 'Avg price']}
          rows={bands.map((b) => [
            bandLabel(b.from, b.to),
            formatInteger(b.count),
            b.avgPrice === null ? '—' : formatEuro(b.avgPrice),
          ])}
        />
      }
    >
      <ResponsiveContainer>
        <ScatterChart margin={{ top: 12, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid stroke={CHART.grid} />
          <XAxis
            type="number"
            dataKey="distance"
            scale="log"
            domain={xDomain}
            ticks={logTicks(xDomain)}
            tickFormatter={formatKm}
            {...AXIS_PROPS}
          />
          <YAxis
            type="number"
            dataKey="price"
            scale="log"
            domain={yDomain}
            ticks={logTicks(yDomain)}
            tickFormatter={formatEuro}
            width={56}
            axisLine={false}
            {...AXIS_PROPS}
          />
          {/* ~5px dots: dense data, so smaller than the 8px marker spec. */}
          {/* Recharts draws axes only for charts that have a series: an invisible two-point
              series spanning the domain stands in for the dots, which CanvasDots draws. */}
          <Scatter
            data={[
              { distance: xDomain[0], price: yDomain[0] },
              { distance: xDomain[1], price: yDomain[1] },
            ]}
            shape={() => <g />}
            isAnimationActive={false}
            legendType="none"
          />
          <CanvasDots
            data={sample}
            x={distanceOf}
            y={priceOf}
            color={CHART.series1}
            radius={2.5}
            opacity={0.55}
            tooltip={scatterTooltip}
          />
        </ScatterChart>
      </ResponsiveContainer>
    </ChartCard>
  )
})

/** All 2D charts. Lazy-loaded: Recharts stays out of the initial bundle. */
export default function ChartsSection() {
  const { analytics, stale } = useAnalytics()
  // Charts are memoized on their data only. While new data is being aggregated, the
  // `data-stale` flag fades them with CSS, so that urgent render never touches Recharts.
  return (
    <div className="group grid gap-3 md:grid-cols-2" data-testid="charts" data-stale={stale}>
      <StatusChart data={analytics.byStatus} />
      <TimelineChart data={analytics.perWeek} />
      <CountryPriceChart data={analytics.priceByCountry} />
      <DistancePriceChart sample={analytics.scatterSample} bands={analytics.distanceBands} />
    </div>
  )
}
