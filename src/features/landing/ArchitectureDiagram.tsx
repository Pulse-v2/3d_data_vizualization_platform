import { ArrowDownIcon, ArrowRightIcon, CornerDownLeftIcon } from 'lucide-react'
import { Fragment } from 'react'

interface Stage {
  title: string
  where: string
  items: readonly string[]
}

const PIPELINE: readonly Stage[] = [
  {
    title: 'Generate',
    where: 'Web Worker',
    items: ['Seeded generator (same seed, same data)', 'Timestamps sent as a Float64Array'],
  },
  {
    title: 'State',
    where: 'Zustand stores',
    items: ['Dataset, filters, view, selection', 'Mirrored to the URL and localStorage'],
  },
  {
    title: 'Prepare',
    where: 'Pure functions, cached',
    items: [
      'Layouts → Float32Array positions',
      'Colour schemes → Float32Array colours',
      'Filters → Uint8Array visibility mask',
    ],
  },
  {
    title: 'Render',
    where: 'React Three Fiber',
    items: ['One THREE.Points, one draw call', 'Custom GLSL: morph, fade, spotlight'],
  },
]

const BRANCHES = [
  {
    title: '2D analytics',
    text: 'The same visibility mask feeds one aggregation pass → metric cards and Recharts.',
    icon: ArrowDownIcon,
  },
  {
    title: 'Level of detail',
    text: 'Camera distance picks points or grid clusters (8³ / 16³ / 32³), built in one O(n) pass.',
    icon: ArrowDownIcon,
  },
  {
    title: 'GPU picking',
    text: 'Point index encoded as colour, read back asynchronously → selection store → details.',
    icon: CornerDownLeftIcon,
  },
] as const

/** The data → GPU pipeline as an ordered list, so it reads the same without the boxes. */
export function ArchitectureDiagram() {
  return (
    <figure className="flex flex-col gap-4">
      <ol
        aria-label="Data pipeline"
        className="grid gap-2 md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] md:items-stretch"
      >
        {PIPELINE.map((stage, i) => (
          <Fragment key={stage.title}>
            <li className="flex flex-col gap-2 rounded-lg border bg-card p-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  <span className="sr-only">Step {i + 1}: </span>
                  {stage.where}
                </p>
                <h3 className="font-semibold">{stage.title}</h3>
              </div>
              <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
                {stage.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </li>
            {i < PIPELINE.length - 1 && (
              <li aria-hidden className="flex items-center justify-center text-muted-foreground">
                <ArrowDownIcon className="size-4 md:hidden" />
                <ArrowRightIcon className="hidden size-4 md:block" />
              </li>
            )}
          </Fragment>
        ))}
      </ol>
      <ul aria-label="Side paths" className="grid gap-2 md:grid-cols-3">
        {BRANCHES.map(({ title, text, icon: Icon }) => (
          <li key={title} className="flex gap-3 rounded-lg border border-dashed p-4">
            <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="flex flex-col gap-1">
              <h3 className="text-sm font-semibold">{title}</h3>
              <p className="text-sm text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ul>
      <figcaption className="text-sm text-muted-foreground">
        Data flows one way. The renderer only sees typed arrays, never deliveries, and changing a
        filter, colour or layout uploads a buffer once — each animation frame then updates a single
        uniform.
      </figcaption>
    </figure>
  )
}
