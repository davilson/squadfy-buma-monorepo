import { cn } from '@/lib/utils'

export type StatusTone = 'ok' | 'warn' | 'crit' | 'info' | 'neutral'

const TONES: Record<StatusTone, string> = {
  ok: 'bg-status-ok text-status-ok-foreground border-status-ok-border',
  warn: 'bg-status-warn text-status-warn-foreground border-status-warn-border',
  crit: 'bg-status-crit text-status-crit-foreground border-status-crit-border',
  info: 'bg-status-info text-status-info-foreground border-status-info-border',
  neutral: 'bg-status-neutral text-status-neutral-foreground border-status-neutral-border',
}

/** Status sempre com texto (cor nunca sozinha — ux-principles). */
export function StatusBadge({
  tone,
  children,
  className,
}: {
  tone: StatusTone
  children: React.ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] leading-4 font-semibold whitespace-nowrap',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
