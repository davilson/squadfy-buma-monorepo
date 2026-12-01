/** Contexto (caption) + título mono CAIXA ALTA + ações à direita; no máximo um CTA laranja. */
export function PageHeader({ context, title, actions }: { context: string; title: string; actions?: React.ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        <p className="text-caption text-muted-foreground">{context}</p>
        <h1 className="text-page-title">{title}</h1>
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </header>
  )
}
