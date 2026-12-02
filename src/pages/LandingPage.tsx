import { ArrowRightIcon, GaugeIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import dashboardShot from '../../docs/screenshots/dashboard.webp'
import { Logo } from '@/components/layout/Logo'
import { Button } from '@/components/ui/button'
import { ArchitectureDiagram } from '@/features/landing/ArchitectureDiagram'
import { PerformanceSummary } from '@/features/landing/PerformanceSummary'

const REPOSITORY_URL = 'https://github.com/Pulse-v2/3d_data_vizualization_platform'

const FEATURES = [
  {
    title: 'Four layouts',
    text: 'Scatter, by status, map and timeline. Points fly between them on the GPU.',
  },
  {
    title: 'Filters that drive everything',
    text: 'Status, vehicle, country and log-scale ranges update the 3D view, cards and charts together.',
  },
  {
    title: 'Pick any point',
    text: 'Hover for a tooltip, click for details, and the camera flies to the delivery.',
  },
  {
    title: 'Up to 100,000 records',
    text: 'Clusters replace points far away, and quality adapts when frames get slow.',
  },
  {
    title: 'Every view is a link',
    text: 'Layout, colours, filters and the selection live in the URL. Settings persist.',
  },
  {
    title: 'Keyboard and screen readers',
    text: 'Shortcuts for every view, search to reach any delivery, audited with axe.',
  },
] as const

const HIGHLIGHTS = [
  { title: 'WebGL', text: 'GLSL vertex and fragment shaders, GPU picking, timer queries.' },
  { title: 'Three.js', text: 'BufferGeometry and ShaderMaterial, no per-point objects.' },
  { title: 'React', text: 'React 19 with React Three Fiber; per-frame work skips React.' },
  { title: 'TypeScript', text: 'Strict mode end to end, no any.' },
  { title: 'GPU rendering', text: 'All points in one draw call; transitions run in the shader.' },
  { title: 'Large datasets', text: '10k, 50k or 100k records with clustering and LOD.' },
  { title: 'Web Workers', text: 'The dataset is generated off the main thread.' },
  {
    title: 'Data visualization',
    text: 'Log scales, validated palettes, table views for every chart.',
  },
  {
    title: 'Performance optimization',
    text: 'Profiled at 100k, long tasks removed, benchmark built in.',
  },
] as const

function Section({
  id,
  title,
  intro,
  children,
}: {
  id: string
  title: string
  intro?: ReactNode
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h2 id={id} className="text-2xl font-semibold tracking-tight">
          {title}
        </h2>
        {intro && <p className="max-w-2xl text-pretty text-muted-foreground">{intro}</p>}
      </div>
      {children}
    </section>
  )
}

export default function LandingPage() {
  return (
    <div className="flex min-h-full flex-col">
      <header className="flex h-14 items-center gap-2 px-6 font-semibold tracking-tight">
        <Logo />
        VizSpace
      </header>
      <main
        id="main"
        className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-20 px-6 pt-12 pb-20"
      >
        <title>VizSpace — 3D Data Visualization</title>
        <div className="flex flex-col gap-8">
          <div className="flex max-w-3xl flex-col gap-4">
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              Explore complex logistics datasets through interactive 3D visualization.
            </h1>
            <p className="text-lg text-pretty text-muted-foreground">
              Thousands of deliveries rendered on the GPU — rotate, zoom and inspect distance,
              delivery time and price at once, next to charts that follow the same filters.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/dashboard">
                Open dashboard
                <ArrowRightIcon />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/benchmark">
                <GaugeIcon />
                Performance benchmark
              </Link>
            </Button>
          </div>
          <img
            src={dashboardShot}
            width={1440}
            height={900}
            alt="The dashboard: filters on the left, 10,000 deliveries as a 3D point cloud grouped by status in the middle, and the details panel on the right."
            className="w-full rounded-xl border shadow-2xl shadow-black/40"
          />
        </div>

        <Section id="demo" title="What you can do">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <li key={f.title} className="flex flex-col gap-1 rounded-lg border bg-card p-4">
                <h3 className="font-semibold">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.text}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="highlights" title="Technical highlights">
          <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            {HIGHLIGHTS.map((h) => (
              <li key={h.title} className="flex flex-col gap-0.5 border-l-2 border-primary pl-3">
                <h3 className="text-sm font-semibold">{h.title}</h3>
                <p className="text-sm text-muted-foreground">{h.text}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          id="architecture"
          title="Architecture"
          intro="Data processing and rendering are separate: the scene receives typed arrays, and everything that decides where and how a point is drawn is a plain, unit-tested function."
        >
          <ArchitectureDiagram />
        </Section>

        <Section
          id="performance"
          title="Performance"
          intro={
            <>
              Measured on the production build with the built-in benchmark — no estimates. Run it on
              your own device on the{' '}
              <Link to="/benchmark" className="text-foreground underline underline-offset-4">
                benchmark page
              </Link>
              .
            </>
          }
        >
          <PerformanceSummary />
        </Section>
      </main>
      <footer className="border-t px-6 py-6 text-sm text-muted-foreground">
        <div className="mx-auto flex max-w-5xl flex-wrap justify-between gap-2">
          <p>All deliveries are generated: fictional companies, real city coordinates.</p>
          <a href={REPOSITORY_URL} className="text-foreground underline underline-offset-4">
            Source code on GitHub
          </a>
        </div>
      </footer>
    </div>
  )
}
