import {
  VISUALIZATION_MODES,
  type VisualizationMode,
} from '@/features/visualization/lib/viewOptions'

export type ShortcutAction =
  | { type: 'mode'; mode: VisualizationMode }
  | { type: 'nextColorMode' }
  | { type: 'resetView' }
  | { type: 'focusSelection' }
  | { type: 'clearSelection' }
  | { type: 'help' }

/** Shown in the shortcuts dialog. `/` (search) is handled by the search box itself. */
export const SHORTCUT_GROUPS: { title: string; items: { keys: string[]; label: string }[] }[] = [
  {
    title: 'View',
    items: [
      { keys: ['1', '2', '3', '4'], label: 'Scatter · By status · Map · Timeline' },
      { keys: ['C'], label: 'Next colour mode' },
      { keys: ['R'], label: 'Reset camera' },
    ],
  },
  {
    title: 'Selection',
    items: [
      { keys: ['/'], label: 'Search deliveries' },
      { keys: ['F'], label: 'Fly to the selected delivery' },
      { keys: ['Esc'], label: 'Clear the selection' },
    ],
  },
  {
    title: '3D view (mouse)',
    items: [
      { keys: ['Drag'], label: 'Rotate' },
      { keys: ['Right-drag'], label: 'Pan' },
      { keys: ['Scroll'], label: 'Zoom' },
      { keys: ['Click'], label: 'Select a delivery or zoom into a cluster' },
    ],
  },
  {
    title: 'Help',
    items: [{ keys: ['?'], label: 'Show this list' }],
  },
]

/** Elements whose own keyboard handling must win over page shortcuts. */
const OWNS_KEYS =
  'input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="listbox"], [role="menu"], [role="dialog"], [role="combobox"]'

/**
 * Maps a key press to a page shortcut, or `null` when the key belongs to someone else: a
 * text field, an open popup or dialog, a key combination with Ctrl/Alt/Meta, or a key
 * already handled further down the tree.
 */
export function matchShortcut(event: KeyboardEvent): ShortcutAction | null {
  if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return null
  const target = event.target
  if (target instanceof Element && (target as HTMLElement).isContentEditable) return null
  if (target instanceof Element && target.closest(OWNS_KEYS)) return null

  if (event.key === 'Escape') return { type: 'clearSelection' }
  if (event.key === '?') return { type: 'help' }
  if (event.repeat) return null

  const digit = Number(event.key)
  if (Number.isInteger(digit) && digit >= 1 && digit <= VISUALIZATION_MODES.length) {
    return { type: 'mode', mode: VISUALIZATION_MODES[digit - 1]! }
  }
  switch (event.key.toLowerCase()) {
    case 'c':
      return { type: 'nextColorMode' }
    case 'r':
      return { type: 'resetView' }
    case 'f':
      return { type: 'focusSelection' }
    default:
      return null
  }
}
