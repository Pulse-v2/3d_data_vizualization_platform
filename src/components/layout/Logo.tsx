export function Logo({ className = 'size-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" className="fill-secondary" />
      <circle cx="10" cy="20" r="3" fill="#38bdf8" />
      <circle cx="17" cy="12" r="3" fill="#a78bfa" />
      <circle cx="23" cy="19" r="3" fill="#34d399" />
    </svg>
  )
}
