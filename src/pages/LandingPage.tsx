import { ArrowRightIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Logo } from '@/components/layout/Logo'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

const HIGHLIGHTS = [
  'WebGL',
  'Three.js',
  'React',
  'TypeScript',
  'GPU rendering',
  'Large datasets',
  'Data visualization',
  'Performance optimization',
] as const

export default function LandingPage() {
  return (
    <div className="flex min-h-full flex-col">
      <header className="flex h-14 items-center gap-2 px-6 font-semibold tracking-tight">
        <Logo />
        VizSpace
      </header>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-8 px-6 py-16">
        <div className="flex flex-col gap-4">
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Explore complex logistics datasets through interactive 3D visualization.
          </h1>
          <p className="max-w-2xl text-lg text-pretty text-muted-foreground">
            Thousands of deliveries rendered on the GPU — rotate, zoom and inspect distance,
            delivery time and price at once.
          </p>
        </div>
        <div>
          <Button asChild size="lg">
            <Link to="/dashboard">
              Open dashboard
              <ArrowRightIcon />
            </Link>
          </Button>
        </div>
        <ul className="flex flex-wrap gap-2" aria-label="Technical highlights">
          {HIGHLIGHTS.map((h) => (
            <li key={h}>
              <Badge variant="secondary">{h}</Badge>
            </li>
          ))}
        </ul>
      </main>
    </div>
  )
}
