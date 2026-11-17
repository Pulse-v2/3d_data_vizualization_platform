import { SearchIcon, SettingsIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DATASET_IDS, type DatasetId } from '@/domain/dataset'
import { DATASET_ADAPTERS } from '@/services/datasetService'
import { useDatasetStore } from '@/store/datasetStore'
import { Logo } from './Logo'

const isDatasetId = (value: string): value is DatasetId =>
  (DATASET_IDS as readonly string[]).includes(value)

export function AppHeader() {
  const datasetId = useDatasetStore((s) => s.datasetId)
  const load = useDatasetStore((s) => s.load)

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
      <Link
        to="/"
        className="flex items-center gap-2 rounded-md font-semibold tracking-tight focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <Logo />
        <span className="hidden sm:inline">VizSpace</span>
      </Link>

      <Select
        value={datasetId}
        onValueChange={(value) => {
          if (isDatasetId(value)) void load({ datasetId: value })
        }}
      >
        <SelectTrigger size="sm" aria-label="Dataset" className="min-w-32">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {DATASET_ADAPTERS.map((adapter) => (
            <SelectItem key={adapter.id} value={adapter.id} disabled={!adapter.available}>
              {adapter.label}
              {!adapter.available && <span className="text-xs text-muted-foreground">Soon</span>}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="relative ml-auto w-full max-w-xs">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search deliveries…"
          aria-label="Search deliveries"
          className="h-8 pl-8"
          disabled
          title="Search is not implemented yet"
        />
      </div>

      <Button variant="ghost" size="icon-sm" aria-label="Settings" disabled>
        <SettingsIcon />
      </Button>
    </header>
  )
}
