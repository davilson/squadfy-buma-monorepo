/**
 * KpiCard (custom-components.md): label · valor (text-kpi, mono) · nota de contexto com a base.
 * Números não animam (motion-principles).
 */
export function KpiCard({
  label,
  value,
  note,
  aside,
}: {
  label: string
  value: string
  note: string
  aside?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-6">
      <div className="flex items-start justify-between gap-2">
        <p className="text-muted-foreground">{label}</p>
        {aside}
      </div>
      <p className="text-kpi">{value}</p>
      <p className="text-caption text-muted-foreground">{note}</p>
    </div>
  )
}
