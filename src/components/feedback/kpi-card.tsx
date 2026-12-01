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
    <div className="@container flex min-w-0 flex-col gap-2 rounded-xl border border-border bg-card p-6">
      <div className="flex items-start justify-between gap-2">
        <p className="text-muted-foreground">{label}</p>
        {aside}
      </div>
      {/* Nunca quebra linha (QA de design, rodada 1): mono ≈ 0,6em por caractere, então a fonte
          só reduz quando o valor não cabe na largura do card; 32px é o máximo (text-kpi). */}
      <p
        className="text-kpi whitespace-nowrap"
        style={{ fontSize: `min(32px, ${(160 / Math.max(value.length, 1)).toFixed(2)}cqi)` }}
      >
        {value}
      </p>
      <p className="text-caption text-muted-foreground">{note}</p>
    </div>
  )
}
