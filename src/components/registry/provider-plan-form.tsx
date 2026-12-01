'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { toast } from 'sonner'
import { KpiCard } from '@/components/feedback/kpi-card'
import { StatusBadge } from '@/components/feedback/status-badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { providerYearCost } from '@/domain/cost/provider-cost'
import { grid, toMonthlyGrid } from '@/domain/fiscal/monthly-grid'
import { cents, formatBRL, type Cents } from '@/domain/money'
import { formatDate } from '@/lib/format'
import { POSITION_LEVEL_LABELS, PROVIDER_STATUS_LABELS, PROVIDER_STATUS_TONE } from '@/lib/labels'
import { callAction, reportSaveError } from './call-action'
import { CopyYearDialog } from './copy-year-dialog'
import { GridActionBar } from './grid-action-bar'
import { gridCellId, MonthlyGrid, type GridRow } from './monthly-grid-input'
import { ProviderDialog, type ProviderFormActions } from './provider-dialog'
import { ProviderItemsMatrix } from './provider-items-matrix'
import { useMarkEditing } from './registry-editing'
import { RevisionHistory } from './revision-history'
import { RevisionTag } from './revision-tag'
import type {
  ActionResponse,
  CatalogItem,
  ProviderCost,
  ProviderDetail,
  ProviderFormOptions,
  Revision,
} from './types'
import { useDiscardGuard } from './unsaved-changes'
import { useGridDraft } from './use-grid-draft'

export interface ProviderPlanActions extends ProviderFormActions {
  saveProviderPlan: (input: {
    providerId: string
    fiscalYear: number
    expectedRevision: number
    contract: number[]
    items: string[][]
  }) => Promise<ActionResponse<{ revision: number }>>
  copyProviderYear: (input: {
    id: string
    fiscalYear: number
  }) => Promise<ActionResponse<{ droppedItemMonths: number }>>
  loadProviderHistory: (input: {
    id: string
    fiscalYear: number
  }) => Promise<ActionResponse<Revision<{ contract: number[]; items: string[][] }>[]>>
}

const CONTRACT = 'contract'
const emptyItems = () => Array.from({ length: 12 }, () => [] as string[])

/** Mesma fórmula do servidor (domínio): prévia só para exibir; o servidor recalcula ao salvar. */
function preview(
  contract: (number | null)[],
  items: readonly (readonly string[])[],
  catalog: readonly CatalogItem[],
): ProviderCost | null {
  if (contract.some((v) => v === null)) return null
  const prices = new Map(catalog.map((i) => [i.id, i.monthly]))
  try {
    const c = providerYearCost(
      {
        contract: toMonthlyGrid(contract.map((v) => cents(v ?? 0))),
        items: grid((m) => items[m] ?? []),
      },
      (id, m) => {
        const p = prices.get(id)?.[m]
        return p === null || p === undefined ? null : cents(p)
      },
    )
    return { ...c, contractWithThirteenth: c.contractAnnual + c.thirteenth }
  } catch {
    return null
  }
}

const brl = (v: number | undefined) => (v === undefined ? '—' : formatBRL(v as Cents))

/**
 * T3 · Plano anual do prestador: KPIs de custo, contrato (+13ª nota calculada) e matriz de itens.
 * Sem permissão de salário, contrato e custos nem chegam (B3): só a matriz em leitura.
 * Salvar pede confirmação com o impacto no custo mensal (B2).
 */
export function ProviderPlanForm({
  detail,
  options,
  actions,
}: {
  detail: ProviderDetail
  options: ProviderFormOptions | null
  actions: ProviderPlanActions
}) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const { provider, fiscalYear: year, plan } = detail
  const [editing, setEditing] = useState(false)
  const [items, setItems] = useState<string[][]>(
    () => plan?.items.map((m) => [...m]) ?? emptyItems(),
  )
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [dataOpen, setDataOpen] = useState(false)
  const [saving, startSave] = useTransition()
  const editButton = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef(false)
  useMarkEditing(editing)

  const initialItems = useMemo(() => plan?.items ?? emptyItems(), [plan])
  const offboarding =
    provider.status === 'offboarded' && provider.endDate
      ? `após o desligamento em ${formatDate(provider.endDate)}`
      : null
  const contractRows: GridRow[] = useMemo(
    () => [
      {
        id: CONTRACT,
        label: 'Contrato',
        values: plan?.contract ?? Array<number>(12).fill(0),
        disabledReason: detail.disabledMonths.map((off) =>
          off ? (offboarding ?? 'mês após o desligamento') : null,
        ),
      },
    ],
    [plan, detail.disabledMonths, offboarding],
  )
  const draft = useGridDraft(contractRows, year)
  const itemsChanged = JSON.stringify(items) !== JSON.stringify(initialItems)
  const itemsChangedCount = items.reduce(
    (acc, m, i) =>
      acc +
      (JSON.stringify([...m].sort()) !== JSON.stringify([...(initialItems[i] ?? [])].sort())
        ? 1
        : 0),
    0,
  )
  const dirty = draft.isDirty || itemsChanged
  const changedCount = draft.changedCount + itemsChangedCount

  useEffect(() => {
    if (editing) document.getElementById(gridCellId('contract', 0, 0))?.focus()
    else if (returnFocus.current) {
      returnFocus.current = false
      editButton.current?.focus()
    }
  }, [editing])

  const stopEditing = () => {
    returnFocus.current = true
    setEditing(false)
  }
  const discard = () => {
    draft.reset()
    setItems(initialItems.map((m) => [...m]))
    stopEditing()
  }
  const guard = useDiscardGuard({ dirty: editing && dirty, changedCount, onDiscard: discard })

  const contractNow = editing ? draft.valuesOf(CONTRACT) : (plan?.contract ?? null)
  const livePreview =
    editing && detail.canSeeContract && contractNow
      ? preview(contractNow, items, detail.catalog)
      : null
  const cost: ProviderCost | null | undefined = editing ? livePreview : detail.cost
  const dec = contractNow ? (contractNow[11] ?? null) : null
  const rows: GridRow[] = [
    ...contractRows,
    {
      id: 'thirteenth',
      label: '13ª nota',
      hint: 'Igual ao contrato de dezembro',
      computed: true,
      values: Array.from({ length: 12 }, (_, m) => (m === 11 ? dec : null)),
    },
  ]

  const save = () =>
    startSave(async () => {
      const contract = draft.toCents()[CONTRACT] ?? []
      const result = await callAction(() =>
        actions.saveProviderPlan({
          providerId: provider.id,
          fiscalYear: year,
          expectedRevision: plan?.meta.revision ?? 0,
          contract,
          items,
        }),
      )
      setConfirmOpen(false)
      if (result.ok) {
        toast.success(`Grade salva · revisão ${result.data.revision}.`)
        stopEditing()
        return
      }
      reportSaveError(result, { reload: () => router.refresh(), retry: save })
    })

  const goToYear = (to: number) => {
    const next = new URLSearchParams(params)
    next.set('ano', String(to))
    router.push(`${pathname}?${next.toString()}` as Route)
  }
  const positionLabel = `${provider.positionName}${provider.level ? ` · ${POSITION_LEVEL_LABELS[provider.level]}` : ''}`
  const hasPrev = detail.years.includes(year - 1)
  // Desligado antes deste ano: nenhum mês editável — sem CTA (anos seguintes não são criados).
  const allMonthsOff = detail.disabledMonths.every(Boolean)
  const nextRevision = (plan?.meta.revision ?? 0) + 1

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/cadastros">Cadastros e metas</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href={`/cadastros/prestadores?ano=${year}` as Route}>Prestadores</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{provider.name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-section break-words">{provider.name}</h2>
            <StatusBadge tone={PROVIDER_STATUS_TONE[provider.status]}>
              {PROVIDER_STATUS_LABELS[provider.status]}
            </StatusBadge>
          </div>
          <p className="text-muted-foreground">
            {positionLabel} · {provider.buName}
          </p>
          {plan && !editing ? <RevisionTag meta={plan.meta} /> : null}
        </div>
        {!editing ? (
          <div className="flex flex-wrap items-center gap-2">
            {detail.canEdit && options ? (
              <Button variant="outline" onClick={() => setDataOpen(true)}>
                Editar dados
              </Button>
            ) : null}
            {plan && detail.canSeeContract ? (
              <RevisionHistory<{ contract: number[]; items: string[][] }>
                title={`Histórico de revisões · Contrato de ${provider.name} · ${year}`}
                year={year}
                firstColumnLabel="Plano"
                unitLabel="Valores em R$"
                load={() => actions.loadProviderHistory({ id: provider.id, fiscalYear: year })}
                toRows={(p) => [{ id: CONTRACT, label: 'Contrato', values: p.contract }]}
              />
            ) : null}
            {plan && detail.canCopy && !detail.years.includes(year + 1) ? (
              <CopyYearDialog
                fromYear={year}
                description={`Ao confirmar, o sistema cria o plano de ${year + 1} de ${provider.name} com o mesmo contrato e os mesmos itens mês a mês de ${year}. ${year} não muda.`}
                onConfirm={() => actions.copyProviderYear({ id: provider.id, fiscalYear: year })}
                onDone={goToYear}
              />
            ) : null}
            {plan && detail.canEdit ? (
              <Button ref={editButton} onClick={() => setEditing(true)}>
                Editar plano
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {provider.status === 'offboarded' && provider.endDate ? (
        <Alert variant="info">
          <AlertDescription className="text-status-info-foreground">
            Desligado em {formatDate(provider.endDate)}. O plano de {year} continua no histórico;
            anos seguintes não são criados.
          </AlertDescription>
        </Alert>
      ) : null}

      {!detail.canSeeContract ? (
        <Alert variant="info">
          <AlertDescription className="text-status-info-foreground">
            Seu perfil não dá acesso a valores de contrato. Mostrando apenas ferramentas e
            benefícios.
          </AlertDescription>
        </Alert>
      ) : null}

      {!plan && !editing ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-3 py-6">
            <p className="text-section">
              {provider.name} não tem plano em {year}
            </p>
            {detail.canEdit && !allMonthsOff ? (
              <p className="text-muted-foreground">
                {hasPrev && detail.canCopy
                  ? `Crie a partir de ${year - 1} ou preencha o contrato.`
                  : 'Preencha o contrato.'}
              </p>
            ) : null}
            {detail.canEdit && !allMonthsOff ? (
              <div className="flex flex-wrap gap-2">
                {hasPrev && detail.canCopy ? (
                  <CopyYearDialog
                    fromYear={year - 1}
                    variant="default"
                    description={`Ao confirmar, o sistema cria o plano de ${year} de ${provider.name} com o mesmo contrato e os mesmos itens mês a mês de ${year - 1}. ${year - 1} não muda.`}
                    onConfirm={() =>
                      actions.copyProviderYear({ id: provider.id, fiscalYear: year - 1 })
                    }
                    onDone={() => router.refresh()}
                  />
                ) : null}
                <Button
                  variant={hasPrev && detail.canCopy ? 'outline' : 'default'}
                  ref={editButton}
                  onClick={() => setEditing(true)}
                >
                  Preencher plano
                </Button>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <>
          {detail.canSeeContract ? (
            <section aria-labelledby="kpi-title" className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <h3 id="kpi-title" className="sr-only">
                  Custo de {year}
                </h3>
                {editing ? <StatusBadge tone="neutral">Prévia, não salva</StatusBadge> : null}
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard
                  label="Custo mensal (diluído)"
                  value={brl(cost?.monthly)}
                  note="(contrato + 13ª nota + itens) ÷ 12"
                />
                <KpiCard label="Custo/hora" value={brl(cost?.hourly)} note="custo mensal ÷ 160 h" />
                <KpiCard label="Custo anual" value={brl(cost?.annual)} note={String(year)} />
                <KpiCard
                  label="Contrato no ano"
                  value={brl(cost?.contractWithThirteenth)}
                  note="12 notas + 13ª de dezembro"
                />
              </div>
            </section>
          ) : null}

          {detail.canSeeContract ? (
            <Card>
              <CardHeader>
                <CardTitle>
                  <h3 className="text-section">Contrato</h3>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <MonthlyGrid
                  year={year}
                  rows={rows}
                  firstColumnLabel="Plano"
                  unitLabel="Valores em R$"
                  ariaName={`Contrato de ${provider.name} em ${year}`}
                  total={{ kind: 'sum', label: `Total ${year}` }}
                  draft={editing ? draft : undefined}
                  actionsId="plan-actions"
                  idPrefix="contract"
                />
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>
                <h3 className="text-section">Ferramentas e benefícios</h3>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ProviderItemsMatrix
                year={year}
                catalog={detail.catalog}
                value={items}
                initial={initialItems}
                editing={editing}
                disabledMonths={detail.disabledMonths}
                offboardingLabel={offboarding ? `Mês ${offboarding}.` : null}
                onChange={setItems}
              />
            </CardContent>
          </Card>
        </>
      )}

      {editing ? (
        <GridActionBar
          id="plan-actions"
          changedCount={changedCount}
          errors={draft.errors.map((e) => ({
            key: `${e.rowId}:${e.month}`,
            message: e.message,
            focus: () => document.getElementById(gridCellId('contract', 0, e.month))?.focus(),
          }))}
          notice={
            draft.pasteIgnored > 0
              ? `${draft.pasteIgnored} ${draft.pasteIgnored === 1 ? 'valor colado além de dezembro foi ignorado' : 'valores colados além de dezembro foram ignorados'}.`
              : null
          }
          saving={saving}
          onSave={() => setConfirmOpen(true)}
          onDiscard={() => (dirty ? guard.requestDiscard() : discard())}
        />
      ) : null}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Salvar o plano de {year}?</AlertDialogTitle>
            <AlertDialogDescription>
              {detail.cost
                ? `Ao confirmar, o custo mensal de ${provider.name} em ${year} passa de ${brl(detail.cost.monthly)} para ${brl(livePreview?.monthly)}.`
                : `Ao confirmar, o custo mensal de ${provider.name} em ${year} passa a ser ${brl(livePreview?.monthly)}.`}{' '}
              Propostas em rascunho que usam {provider.name} serão recalculadas quando existirem;
              propostas enviadas não mudam.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Continuar editando</AlertDialogCancel>
            <Button onClick={save} disabled={saving}>
              {saving ? 'Salvando…' : `Salvar revisão ${nextRevision}`}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {guard.dialog}
      {detail.canEdit && options ? (
        <ProviderDialog
          open={dataOpen}
          onOpenChange={setDataOpen}
          editing={provider}
          options={options}
          defaultBuId={provider.buId}
          year={year}
          actions={actions}
        />
      ) : null}
    </div>
  )
}
