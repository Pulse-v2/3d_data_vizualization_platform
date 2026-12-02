import { KeyboardIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { useUiStore } from '@/store/uiStore'
import { SHORTCUT_GROUPS } from '../lib/shortcuts'

/** Header button (and `?`) opening the list of keyboard shortcuts. */
export function ShortcutsDialog() {
  const open = useUiStore((s) => s.shortcutsOpen)
  const setOpen = useUiStore((s) => s.setShortcutsOpen)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Keyboard shortcuts"
          aria-keyshortcuts="Shift+?"
          className="hidden shrink-0 sm:inline-flex"
        >
          <KeyboardIcon />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <div className="flex flex-col gap-1 pr-8">
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>
            Work when the focus is not in a text field. Search is the keyboard way to select a
            delivery.
          </DialogDescription>
        </div>
        {SHORTCUT_GROUPS.map((group) => (
          <section key={group.title} aria-label={group.title} className="flex flex-col gap-1.5">
            <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              {group.title}
            </h3>
            <dl className="flex flex-col">
              {group.items.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-4 border-b border-border/60 py-1.5 last:border-0"
                >
                  <dt className="text-foreground/90">{item.label}</dt>
                  <dd className="flex shrink-0 gap-1">
                    {item.keys.map((key) => (
                      <kbd
                        key={key}
                        className="min-w-6 rounded border bg-muted px-1.5 py-0.5 text-center font-mono text-xs text-foreground"
                      >
                        {key}
                      </kbd>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </DialogContent>
    </Dialog>
  )
}
