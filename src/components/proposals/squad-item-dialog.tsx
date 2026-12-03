'use client'

import { useEffect, useState } from 'react'
import { StatusBadge } from '@/components/feedback/status-badge'
import { Combobox } from '@/components/registry/combobox'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatBp, formatBRL, parsePercent, type Bp, type Cents } from '@/domain/money'
import { monthLabel, type MonthIndex } from '@/domain/fiscal/fiscal-year'
import type { DraftComponent, DraftItem } from './draft'
import type { ActionResponse, Scenario, SquadItem } from './types'

export interface EditorOptions {
  people: { id: string; name: string; positionId: string; positionLabel: string; status: 'active' | 'hiring' }[]
  positions: { id: string; label: string }[]
  defaults: { fiscalYear: number | null; taxRateBp: number; markupBp: Record<string, number> }
}

const TITLES: Record<DraftItem['kind'], { add: string; edit: string; button: string }> = {
  provider: { add: 'Adicionar pessoa', edit: 'Editar pessoa', button: 'Adicionar pessoa' },
  profile: { add: 'Adicionar perfil genérico', edit: 'Editar perfil genérico', button: 'Adicionar perfil' },
  hire: { add: 'Adicionar vaga', edit: 'Editar vaga', button: 'Adicionar vaga' },
}

/** D6 · Pessoa, perfil genérico ou vaga. Altera o rascunho local; grava pelo "Salvar" da barra. */
export function SquadItemDialog({
  open,
  kind,
  initial,
  options,
  period,
  canSeeCosts,
  simulate,
  onApply,
  onClose,
}: {
  open: boolean
  kind: DraftItem['kind']
  initial: DraftItem | null
  options: EditorOptions
  period: { year: number; month: number }[]
  canSeeCosts: boolean
  simulate: (components: DraftComponent[]) => Promise<ActionResponse<Scenario>>
  onApply: (item: Omit<DraftItem, 'id'>) => void
  onClose: () => void
}) {
  const [personId, setPersonId] = useState<string | null>(initial?.providerId ?? null)
  const [positionId, setPositionId] = useState<string | null>(initial && initial.kind !== 'provider' ? initial.positionId : null)
  const [dedication, setDedication] = useState(initial ? formatBp(initial.dedicationBp as Bp, { suffix: false, decimals: 0 }) : '100')
  const [start, setStart] = useState(String(initial?.startOffset ?? 0))
  const [months, setMonths] = useState(String(initial?.months ?? period.length))
  const [tried, setTried] = useState(false)
  const [previewState, setPreview] = useState<{ key: string; item: SquadItem | null } | null>(null)

  const person = options.people.find((p) => p.id === personId)
  const dedicationBp = parsePercent(dedication)
  const startN = Number(start)
  const monthsN = Number(months)
  const errors = {
    who: kind === 'provider' ? (personId ? null : 'Escolha a pessoa.') : positionId ? null : 'Escolha o cargo e o nível.',
    dedication: dedicationBp === null || dedicationBp < 100 || dedicationBp > 10_000 ? 'Informe a atuação entre 1% e 100%.' : null,
    months: !/^\d+$/.test(months) || monthsN < 1 || startN + monthsN > period.length ? 'Ajuste os meses para caber na proposta.' : null,
  }
  const valid = !errors.who && !errors.dedication && !errors.months
  const resolvedPosition = kind === 'provider' ? (person?.positionId ?? null) : positionId

  // Prévia do custo do item (servidor; só com person.salary.view vem o valor). Vale só para as
  // entradas atuais (chave), então não há setState síncrono no efeito.
  const key = `${kind}|${personId}|${resolvedPosition}|${dedicationBp}|${startN}|${monthsN}`
  const preview = valid && previewState?.key === key ? previewState.item : null
  useEffect(() => {
    // Sem person.salary.view não simula: a resposta de um item isolado equivale ao custo da pessoa.
    if (!open || !valid || !resolvedPosition || !canSeeCosts) return
    const item: DraftItem = { id: 'preview', kind, providerId: kind === 'provider' ? personId : null, positionId: resolvedPosition, dedicationBp: dedicationBp ?? 0, startOffset: startN, months: monthsN }
    let alive = true
    const t = setTimeout(() => {
      void simulate([{ kind: 'squad', markupBp: 0, taxRateBp: 0, discount: { kind: 'bp', value: 0 }, squadItems: [item], directCosts: [] }]).then((r) => {
        if (alive) setPreview({ key, item: r.ok ? (r.data.components[0]?.items[0] ?? null) : null })
      })
    }, 300)
    return () => {
      alive = false
      clearTimeout(t)
    }
  }, [open, valid, kind, personId, resolvedPosition, dedicationBp, startN, monthsN, simulate, key, canSeeCosts])

  const apply = () => {
    setTried(true)
    if (!valid || !resolvedPosition) return
    onApply({ kind, providerId: kind === 'provider' ? personId : null, positionId: resolvedPosition, dedicationBp: dedicationBp ?? 0, startOffset: startN, months: monthsN })
  }
  const show = (k: keyof typeof errors) => (tried ? errors[k] : null)
  const t = TITLES[kind]
  const monthly = preview?.monthlyByYear?.[0]?.monthlyCents ?? null
  const fallback = preview?.fallbackSourceYear ?? null

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{initial ? t.edit : t.add}</DialogTitle>
          <DialogDescription>O cálculo atualiza a prévia; salve o cenário para gravar.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          {kind === 'provider' ? (
            <Field data-invalid={!!show('who') || undefined}>
              <FieldLabel htmlFor="item-person">Pessoa</FieldLabel>
              <Combobox
                id="item-person"
                options={options.people.map((p) => ({ id: p.id, name: `${p.name} · ${p.positionLabel}` }))}
                value={personId}
                onChange={setPersonId}
                placeholder="Buscar pessoa"
                searchPlaceholder="Buscar pessoa"
                emptyText="Nenhuma pessoa ativa ou em contratação nesta BU."
                invalid={!!show('who')}
                describedBy="item-person-help"
              />
              {show('who') ? <FieldError id="item-person-help">{show('who')}</FieldError> : null}
            </Field>
          ) : (
            <Field data-invalid={!!show('who') || undefined}>
              <FieldLabel htmlFor="item-position">Cargo e nível</FieldLabel>
              <Combobox
                id="item-position"
                options={options.positions.map((p) => ({ id: p.id, name: p.label }))}
                value={positionId}
                onChange={setPositionId}
                placeholder="Buscar cargo"
                searchPlaceholder="Buscar cargo"
                emptyText="Nenhum cargo encontrado."
                invalid={!!show('who')}
                describedBy="item-position-help"
              />
              {show('who') ? <FieldError id="item-position-help">{show('who')}</FieldError> : null}
            </Field>
          )}
          <div className="grid gap-4 sm:grid-cols-3">
            <Field data-invalid={!!show('dedication') || undefined}>
              <FieldLabel htmlFor="item-dedication">% de atuação</FieldLabel>
              <Input id="item-dedication" inputMode="decimal" className="text-right tabular-nums" value={dedication} onChange={(e) => setDedication(e.target.value)} aria-invalid={!!show('dedication') || undefined} aria-describedby="item-dedication-help" />
              {show('dedication') ? <FieldError id="item-dedication-help">{show('dedication')}</FieldError> : null}
            </Field>
            <Field>
              <FieldLabel htmlFor="item-start">Início no mês</FieldLabel>
              <Select value={start} onValueChange={setStart}>
                <SelectTrigger id="item-start" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {period.map((m, i) => (
                    <SelectItem key={i} value={String(i)}>
                      {monthLabel(m.month as MonthIndex, m.year)} (mês {i + 1})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field data-invalid={!!show('months') || undefined}>
              <FieldLabel htmlFor="item-months">Meses</FieldLabel>
              <Input id="item-months" inputMode="numeric" className="text-right tabular-nums" value={months} onChange={(e) => setMonths(e.target.value)} aria-invalid={!!show('months') || undefined} aria-describedby="item-months-help" />
              {show('months') ? <FieldError id="item-months-help">{show('months')}</FieldError> : null}
            </Field>
          </div>
          {preview ? (
            <div role="status" className="flex flex-col gap-1 rounded-lg border border-border bg-muted p-3 text-sm">
              {canSeeCosts && preview.costCents !== undefined ? (
                <p>
                  Custo mensal {monthly === null ? '—' : formatBRL(monthly as Cents)} · custo no período {formatBRL(preview.costCents as Cents)}
                </p>
              ) : null}
              {fallback !== null ? (
                <FieldDescription>
                  Usa o custo de {fallback} nos meses de {preview.fallbackYears.join(', ')}
                </FieldDescription>
              ) : null}
              {preview.missing ? <p className="text-status-crit-foreground">Sem custo cadastrado para este cargo na BU.</p> : null}
              {preview.referenceAlert ? (
                <p className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone="warn">Abaixo da referência</StatusBadge>
                  <span>
                    Preço implícito {formatBRL(preview.referenceAlert.impliedCents as Cents)} por mês, {formatBp(preview.referenceAlert.deviationBp as Bp, { decimals: 0 })} abaixo da referência de {formatBRL(preview.referenceAlert.referenceCents as Cents)}.
                  </span>
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={apply}>{initial ? 'Aplicar alterações' : t.button}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
