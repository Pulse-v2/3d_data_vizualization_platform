import { Link } from 'react-router'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DATASET_IDS, type DatasetId } from '@/domain/dataset'
import { DeliverySearch } from '@/features/search/components/DeliverySearch'
import { ShortcutsDialog } from '@/features/shortcuts/components/ShortcutsDialog'
import { DATASET_ADAPTERS } from '@/services/datasetService'
import { useDatasetStore } from '@/store/datasetStore'
import { Logo } from './Logo'

const isDatasetId = (value: string): value is DatasetId =>
  (DATASET_IDS as readonly string[]).includes(value)

export function AppHeader() {
  const datasetId = useDatasetStore((s) => s.datasetId)
  const load = useDatasetStore((s) => s.load)

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3 sm:gap-3 sm:px-4">
      <a
        href="#main"
        className="sr-only rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
      >
        Skip to content
      </a>
      <Link
        to="/"
        className="flex items-center gap-2 rounded-md font-semibold tracking-tight focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <Logo />
        <span className="hidden sm:inline">VizSpace</span>
        <span className="sr-only sm:hidden">VizSpace home</span>
      </Link>

      <Select
        value={datasetId}
        onValueChange={(value) => {
          if (isDatasetId(value)) void load({ datasetId: value })
        }}
      >
        <SelectTrigger size="sm" aria-label="Dataset" className="shrink-0 sm:min-w-32">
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

      <div className="ml-auto flex min-w-0 flex-1 justify-end sm:max-w-xs">
        <DeliverySearch />
      </div>

      <ShortcutsDialog />
    </header>
  )
}
