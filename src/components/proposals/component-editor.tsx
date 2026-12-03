'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { toast } from 'sonner'
import { notifyError } from '@/components/feedback/notify'
import { callAction } from '@/components/registry/call-action'
import { GridActionBar } from '@/components/registry/grid-action-bar'
import { useMarkEditing } from '@/components/registry/registry-editing'
import { useDiscardGuard } from '@/components/registry/unsaved-changes'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { formatAmount, formatBp, formatBRL, parseBRL, parsePercent, type Bp, type Cents } from '@/domain/money'
import { COMPONENT_KIND_LABELS } from '@/lib/labels'
import { DirectCostDialog, DirectCostsTable } from './direct-costs-table'
import { countChanges, draftOf, newId, type DraftComponent, type DraftDirectCost, type DraftItem } from './draft'
import { PricingCascade } from './pricing-cascade'
import { clearPreview, setPreview } from './preview-store'
import { SquadItemDialog, type EditorOptions } from './squad-item-dialog'
import { itemName, SquadItemsTable } from './squad-items-table'
import type { ActionResponse, Component, ComponentKind, Scenario, SquadItem } from './types'

const KINDS: ComponentKind[] = ['squad', 'infra', 'licenses', 'vendors', 'media_other']

const SIM_ERRORS: Record<string, string> = {
  discount_exceeds_value: 'Desconto maior que o valor sem imposto. Reduza o desconto.',
  invalid_tax_rate: 'Informe um imposto menor que 100%.',
  item_outside_period: 'A pessoa termina depois do fim da proposta. Ajuste os meses.',
}

export interface EditorActions {
  saveScenario: (input: { proposalId: string; versionId: string; expectedRev: number; scenarioId: string; components: DraftComponent[] }) => Promise<ActionResponse<{ rev: number }>>
  simulateScenario: (input: { proposalId: string; components: DraftComponent[] }) => Promise<ActionResponse<Scenario>>
}

const pctText = (bp: number) => formatBp(bp as Bp, { suffix: false })
const timeOf = (iso: string) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))

/** Linha da tabela a partir do rascunho + último cálculo (prévia ou salvo) ou só nomes (item novo). */
function displayItem(d: DraftItem, calc: Map<string, SquadItem>, options: EditorOptions | null, period: { year: number; month: number }[]): SquadItem {
  const c = calc.get(d.id)
  if (c && c.dedicationBp === d.dedicationBp && c.startOffset === d.startOffset && c.months === d.months && c.positionId === d.positionId && c.providerId === d.providerId) return c
  const person = options?.people.find((p) => p.id === d.providerId)
  const position = options?.positions.find((p) => p.id === d.positionId)?.label ?? c?.positionLabel ?? person?.positionLabel ?? ''
  const first = period[d.startOffset]
  const last = period[d.startOffset + d.months - 1]
  const lbl = (m?: { year: number; month: number }) => (m ? `${['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][m.month]}/${String(m.year % 100).padStart(2, '0')}` : '')
  return {
    id: d.id,
    kind: d.kind,
    providerId: d.providerId,
    personName: person?.name ?? c?.personName ?? null,
    positionId: d.positionId,
    positionLabel: position,
    dedicationBp: d.dedicationBp,
    startOffset: d.startOffset,
    months: d.months,
    periodLabel: first && last ? `${lbl(first)} a ${lbl(last)}` : '',
    missing: false,
    fallbackYears: [],
    fallbackSourceYear: null,
  }
}

/**
 * Precificação (T6): rascunho local + prévia calculada no servidor (simulação, debounce 300 ms) +
 * GridActionBar. O client nunca calcula com custo por pessoa (regra crítica 4). Versão congelada ou
 * sem `proposal.edit`: tudo em leitura.
 */
export function ComponentEditor({
  proposalId,
  versionId,
  rev,
  scenario,
  editable,
  canSeeCosts,
  period,
  options,
  actions,
}: {
  proposalId: string
  versionId: string
  rev: number
  scenario: Scenario
  editable: boolean
  canSeeCosts: boolean
  period: { year: number; month: number }[]
  options: EditorOptions | null
  actions: EditorActions
}) {
  const router = useRouter()
  const base = useMemo(() => draftOf(scenario.components), [scenario.components])
  const [draft, setDraft] = useState<DraftComponent[]>(base)
  const [active, setActive] = useState<ComponentKind>(scenario.components[0]?.kind ?? 'squad')
  const [preview, setPreviewState] = useState<Scenario | null>(null)
  const [simError, setSimError] = useState<{ code: string; message: string } | null>(null)
  const [rateText, setRateText] = useState<Record<string, string>>({})
  const [itemDialog, setItemDialog] = useState<{ kind: DraftItem['kind']; editing: DraftItem | null } | null>(null)
  const [costDialog, setCostDialog] = useState<{ component: ComponentKind; editing: DraftDirectCost | null } | null>(null)
  const [conflict, setConflict] = useState<{ savedBy: string | null; savedAt: string } | null>(null)
  const [saving, startSave] = useTransition()
  const reqId = useRef(0)

  const changed = countChanges(base, draft)
  const dirty = changed > 0
  useMarkEditing(dirty)
  const discard = useCallback(() => {
    setDraft(base)
    setRateText({})
    setPreviewState(null)
    setSimError(null)
    clearPreview()
  }, [base])
  const guard = useDiscardGuard({ dirty, changedCount: changed, onDiscard: discard, unit: 'change' })

  const simulate = useCallback((components: DraftComponent[]) => callAction(() => actions.simulateScenario({ proposalId, components })), [actions, proposalId])

  // Prévia: recalcula no servidor 300 ms depois da última edição (região aria-live dos KPIs).
  useEffect(() => {
    if (!dirty) {
      clearPreview()
      return
    }
    const id = ++reqId.current
    setPreview({ scenarioId: scenario.id, updating: true })
    const t = setTimeout(async () => {
      const r = await simulate(draft)
      if (id !== reqId.current) return
      if (r.ok) {
        setPreviewState(r.data)
        setSimError(null)
        setPreview({ scenarioId: scenario.id, summary: r.data.summary, updating: false, unavailable: false })
      } else {
        const message = SIM_ERRORS[r.code]
        if (message) {
          // Erro de validação do cálculo: entra na barra e bloqueia o salvamento.
          setSimError({ code: r.code, message })
          setPreview({ scenarioId: scenario.id, updating: false, unavailable: false })
        } else {
          // Rede ou outra falha: "Prévia indisponível"; os KPIs mantêm o último valor e salvar continua possível.
          setSimError(null)
          setPreview({ scenarioId: scenario.id, updating: false, unavailable: true })
        }
      }
    }, 300)
    return () => clearTimeout(t)
  }, [draft, dirty, scenario.id, simulate])

  useEffect(() => () => clearPreview(), [])

  const view = dirty && preview ? preview : scenario
  const calcComponents = new Map(view.components.map((c) => [c.kind, c]))
  const calcItems = new Map(view.components.flatMap((c) => c.items).map((i) => [i.id, i]))

  const update = (kind: ComponentKind, fn: (c: DraftComponent) => DraftComponent) => setDraft((d) => d.map((c) => (c.kind === kind ? fn(c) : c)))

  const rateErrors: { key: string; message: string; focus: () => void }[] = []
  const rateInput = (c: DraftComponent, field: 'markup' | 'tax' | 'discount') => {
    const key = `${c.kind}.${field}`
    const value = field === 'markup' ? c.markupBp : field === 'tax' ? c.taxRateBp : c.discount.value
    const text = rateText[key] ?? (field === 'discount' && c.discount.kind === 'cents' ? formatAmount(value as Cents) : pctText(value))
    const isMoney = field === 'discount' && c.discount.kind === 'cents'
    const parsed = isMoney ? parseBRL(text) : parsePercent(text)
    let error: string | null = null
    if (parsed === null || parsed < 0) error = field === 'markup' ? 'Informe um markup maior ou igual a zero.' : field === 'tax' ? 'Informe um percentual como 20 ou 20,5.' : 'Informe um desconto válido.'
    else if (field === 'tax' && parsed >= 10_000) error = 'Informe um imposto menor que 100%.'
    else if (field === 'discount' && !isMoney && parsed > 10_000) error = 'Informe um desconto de até 100%.'
    const id = `rate-${key}`
    if (error) rateErrors.push({ key, message: `${COMPONENT_KIND_LABELS[c.kind]}: ${error}`, focus: () => document.getElementById(id)?.focus() })
    return { id, text, error, isMoney }
  }
  const setRate = (c: DraftComponent, field: 'markup' | 'tax' | 'discount', text: string, isMoney: boolean) => {
    setRateText((r) => ({ ...r, [`${c.kind}.${field}`]: text }))
    const parsed = isMoney ? parseBRL(text) : parsePercent(text)
    if (parsed === null || parsed < 0) return
    if (field === 'markup') update(c.kind, (x) => ({ ...x, markupBp: parsed }))
    if (field === 'tax' && parsed < 10_000) update(c.kind, (x) => ({ ...x, taxRateBp: parsed }))
    if (field === 'discount') update(c.kind, (x) => ({ ...x, discount: { kind: x.discount.kind, value: parsed } }))
  }

  const save = () =>
    startSave(async () => {
      const r = await callAction(() => actions.saveScenario({ proposalId, versionId, expectedRev: rev, scenarioId: scenario.id, components: draft }))
      if (r.ok) {
        toast.success('Cenário salvo.')
        clearPreview()
        router.refresh()
        return
      }
      if (r.code === 'conflict') {
        const d = r.details
        setConflict(d && 'savedAt' in d ? d : { savedBy: null, savedAt: new Date().toISOString() })
        return
      }
      const message = SIM_ERRORS[r.code]
      if (message) {
        setSimError({ code: r.code, message })
        return
      }
      notifyError('Não foi possível salvar o cenário. Suas alterações continuam na tela; tente novamente.', { action: { label: 'Tentar novamente', onClick: save } })
    })

  const missingKinds = KINDS.filter((k) => !draft.some((c) => c.kind === k))
  const addComponent = (kind: ComponentKind) => {
    if (!options) return
    setDraft((d) => [...d, { kind, markupBp: options.defaults.markupBp[kind] ?? 0, taxRateBp: options.defaults.taxRateBp, discount: { kind: 'bp', value: 0 }, squadItems: [], directCosts: [] }])
    setActive(kind)
  }

  const alerts = view.summary?.alerts ?? []
  const fallback = alerts.find((a) => a.code === 'cost_fallback')
  const missing = alerts.find((a) => a.code === 'cost_not_available')
  const focusSim = (code: string) => {
    if (code === 'item_outside_period') return (document.querySelector('[aria-label^="Ações de "]') as HTMLElement | null)?.focus()
    const field = code === 'invalid_tax_rate' ? 'tax' : 'discount'
    const kind = draft.find((c) => (field === 'discount' ? c.discount.value > 0 : c.taxRateBp >= 10_000))?.kind ?? active
    setActive(kind)
    window.setTimeout(() => document.getElementById(`rate-${kind}.${field}`)?.focus(), 0)
  }
  const errors = [...rateErrors, ...(simError ? [{ key: 'sim', message: simError.message, focus: () => focusSim(simError.code) }] : [])]
  const discountOver = simError?.code === 'discount_exceeds_value'

  return (
    <div className="flex flex-col gap-6">
      {fallback && fallback.code === 'cost_fallback' ? (
        <Alert variant="warn">
          <AlertTitle>Custo de {fallback.years.join(', ')} ainda não cadastrado.</AlertTitle>
          <AlertDescription>
            {fallback.itemIds.length} {fallback.itemIds.length === 1 ? 'pessoa usa' : 'pessoas usam'} o custo de{' '}
            {[...new Set(fallback.itemIds.map((id) => calcItems.get(id)?.fallbackSourceYear).filter((y): y is number => typeof y === 'number'))].join(', ') || 'um ano anterior'} nos meses de {fallback.years.join(', ')}. Cadastre os planos de {fallback.years.join(', ')} em Cadastros › Prestadores para o valor refletir o ano.{' '}
            <Link href={'/cadastros/prestadores' as Route} className="underline underline-offset-4">
              Ir para Prestadores
            </Link>
          </AlertDescription>
        </Alert>
      ) : null}
      {missing && missing.code === 'cost_not_available' ? (
        <Alert variant="crit">
          <AlertTitle>Pessoa sem custo.</AlertTitle>
          <AlertDescription>
            {missing.itemIds
              .map((id) => calcItems.get(id))
              .filter(Boolean)
              .map((i) => i?.positionLabel)
              .join(', ')}{' '}
            não tem pessoa ativa para calcular o custo médio. Escolha outro perfil ou uma pessoa.
          </AlertDescription>
        </Alert>
      ) : null}
      {scenario.pricingError && !dirty ? (
        <Alert variant="crit">
          <AlertTitle>Este cenário não fecha com os custos atuais.</AlertTitle>
          <AlertDescription>{SIM_ERRORS[scenario.pricingError] ?? 'Revise os valores do cenário.'}</AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>
            <h2 className="text-section">Componentes da proposta</h2>
          </CardTitle>
          <p className="text-caption text-muted-foreground">Cada componente tem markup, desconto e imposto próprios, como as abas da planilha</p>
          {editable && missingKinds.length > 0 ? (
            <CardAction>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">Adicionar componente</Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {missingKinds.map((k) => (
                    <DropdownMenuItem key={k} onSelect={() => addComponent(k)}>
                      {COMPONENT_KIND_LABELS[k]}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </CardAction>
          ) : null}
        </CardHeader>
        <CardContent>
          <Tabs value={active} onValueChange={(v) => setActive(v as ComponentKind)}>
            <TabsList variant="line" aria-label="Componentes">
              {draft.map((c) => (
                <TabsTrigger key={c.kind} value={c.kind}>
                  {COMPONENT_KIND_LABELS[c.kind]} · {formatBRL((calcComponents.get(c.kind)?.grossCents ?? 0) as Cents, { whole: true })}
                </TabsTrigger>
              ))}
            </TabsList>
            {draft.map((c) => {
              const calc: Component | undefined = calcComponents.get(c.kind)
              const items = c.squadItems.map((i) => displayItem(i, calcItems, options, period))
              const markup = rateInput(c, 'markup')
              const tax = rateInput(c, 'tax')
              const discount = rateInput(c, 'discount')
              const defaultMarkup = options?.defaults.markupBp[c.kind]
              return (
                <TabsContent key={c.kind} value={c.kind} className="mt-6 flex flex-col gap-6">
                  {c.kind === 'squad' ? (
                    <section className="flex flex-col gap-3" aria-label="Pessoas do componente Squad">
                      {items.length === 0 ? (
                        <p className="text-muted-foreground">Nenhuma pessoa neste componente. Adicione uma pessoa, um perfil genérico ou uma vaga.</p>
                      ) : (
                        <SquadItemsTable
                          items={items}
                          canSeeCosts={canSeeCosts}
                          editable={editable}
                          period={period}
                          totalCents={calc?.squadCostCents ?? 0}
                          onEdit={(i) => setItemDialog({ kind: i.kind, editing: c.squadItems.find((x) => x.id === i.id) ?? null })}
                          onRemove={(i) => update('squad', (x) => ({ ...x, squadItems: x.squadItems.filter((y) => y.id !== i.id) }))}
                        />
                      )}
                      {editable && options ? (
                        <div className="flex flex-wrap gap-2">
                          <Button variant="outline" onClick={() => setItemDialog({ kind: 'provider', editing: null })}>
                            Adicionar pessoa
                          </Button>
                          <Button variant="ghost" onClick={() => setItemDialog({ kind: 'profile', editing: null })}>
                            Adicionar perfil genérico
                          </Button>
                          <Button variant="ghost" onClick={() => setItemDialog({ kind: 'hire', editing: null })}>
                            Adicionar vaga
                          </Button>
                        </div>
                      ) : null}
                      <p className="text-caption text-muted-foreground">
                        Custo mensal = custo anual da pessoa ÷ 12, do cadastro em Cadastros › Prestadores. Perfil genérico e vaga = média das pessoas ativas do cargo e nível. O rascunho recalcula quando o cadastro muda.
                      </p>
                    </section>
                  ) : null}

                  <section className="flex flex-col gap-3" aria-labelledby={`dc-title-${c.kind}`}>
                    {c.kind === 'squad' ? (
                      <h3 id={`dc-title-${c.kind}`} className="text-sm font-semibold">
                        Custos diretos
                      </h3>
                    ) : (
                      <h3 id={`dc-title-${c.kind}`} className="sr-only">
                        Custos diretos de {COMPONENT_KIND_LABELS[c.kind]}
                      </h3>
                    )}
                    {c.directCosts.length === 0 ? (
                      <p className="text-muted-foreground">Nenhum custo neste componente. Adicione servidores, licenças ou outro custo.</p>
                    ) : (
                      <DirectCostsTable
                        costs={c.directCosts}
                        durationMonths={period.length}
                        editable={editable}
                        onEdit={(x) => setCostDialog({ component: c.kind, editing: x })}
                        onRemove={(x) => update(c.kind, (y) => ({ ...y, directCosts: y.directCosts.filter((z) => z.id !== x.id) }))}
                      />
                    )}
                    {editable ? (
                      <Button variant="ghost" className="self-start" onClick={() => setCostDialog({ component: c.kind, editing: null })}>
                        Adicionar custo
                      </Button>
                    ) : null}
                  </section>

                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                    <div className="flex flex-col gap-1 rounded-lg bg-muted p-4">
                      <p className="text-label text-muted-foreground">Custo</p>
                      <p className="font-mono text-lg font-bold tabular-nums">{formatBRL((calc?.costCents ?? 0) as Cents, { whole: true })}</p>
                      <p className="text-caption text-muted-foreground">time + custos diretos</p>
                    </div>
                    <div className="flex flex-col gap-1 rounded-lg bg-muted p-4">
                      <label htmlFor={markup.id} className="text-label text-muted-foreground">
                        Markup
                      </label>
                      {editable ? (
                        <span className="flex items-center gap-2">
                          <Input id={markup.id} inputMode="decimal" className="h-8 w-24 text-right tabular-nums" value={markup.text} onChange={(e) => setRate(c, 'markup', e.target.value, false)} aria-label={`Markup do componente ${COMPONENT_KIND_LABELS[c.kind]}, em porcentagem`} aria-invalid={!!markup.error || undefined} aria-describedby={`${markup.id}-help`} />
                          <span aria-hidden>%</span>
                        </span>
                      ) : (
                        <p id={markup.id} className="font-mono text-lg font-bold tabular-nums">
                          {formatBp(c.markupBp as Bp)}
                        </p>
                      )}
                      <p id={`${markup.id}-help`} className={markup.error ? 'text-caption text-status-crit-foreground' : 'text-caption text-muted-foreground'}>
                        {markup.error ?? `+ ${formatBRL((calc?.markupCents ?? 0) as Cents, { whole: true })}`}
                        {!markup.error && editable && defaultMarkup !== undefined && defaultMarkup !== c.markupBp ? ` · ${options?.defaults.fiscalYear ? `Padrão ${options.defaults.fiscalYear}` : 'Valor inicial'}: ${formatBp(defaultMarkup as Bp, { decimals: 0 })}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1 rounded-lg bg-muted p-4">
                      <span className="flex items-center gap-1">
                        <label htmlFor={discount.id} className="text-label text-muted-foreground">
                          Desconto
                        </label>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button type="button" aria-label="Sobre o desconto" className="text-caption text-muted-foreground underline decoration-dotted underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                              ?
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>Aplicado sobre o valor sem imposto, antes do imposto.</TooltipContent>
                        </Tooltip>
                      </span>
                      {editable ? (
                        <span className="flex items-center gap-2">
                          <Select
                            value={c.discount.kind}
                            onValueChange={(v) => {
                              setRateText((r) => ({ ...r, [`${c.kind}.discount`]: v === 'cents' ? '0,00' : '0' }))
                              update(c.kind, (x) => ({ ...x, discount: { kind: v as 'bp' | 'cents', value: 0 } }))
                            }}
                          >
                            <SelectTrigger aria-label={`Unidade do desconto de ${COMPONENT_KIND_LABELS[c.kind]}`} className="h-8 w-16">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="bp">%</SelectItem>
                              <SelectItem value="cents">R$</SelectItem>
                            </SelectContent>
                          </Select>
                          <Input id={discount.id} inputMode="decimal" className="h-8 w-28 text-right tabular-nums" value={discount.text} onChange={(e) => setRate(c, 'discount', e.target.value, discount.isMoney)} aria-label={`Desconto do componente ${COMPONENT_KIND_LABELS[c.kind]}, ${discount.isMoney ? 'em reais' : 'em porcentagem'}`} aria-invalid={!!discount.error || (discountOver && c.discount.value > 0) || undefined} aria-describedby={`${discount.id}-help`} />
                        </span>
                      ) : (
                        <p id={discount.id} className="font-mono text-lg font-bold tabular-nums">
                          {c.discount.kind === 'bp' ? formatBp(c.discount.value as Bp) : formatBRL(c.discount.value as Cents)}
                        </p>
                      )}
                      <p id={`${discount.id}-help`} className={discount.error || (discountOver && c.discount.value > 0) ? 'text-caption text-status-crit-foreground' : 'text-caption text-muted-foreground'}>
                        {discount.error ?? (discountOver && c.discount.value > 0 ? (SIM_ERRORS.discount_exceeds_value ?? '') : `− ${formatBRL((calc?.discountCents ?? 0) as Cents, { whole: true })} · sobre o valor sem imposto, antes do imposto`)}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1 rounded-lg bg-muted p-4">
                      <span className="flex items-center gap-1">
                        <label htmlFor={tax.id} className="text-label text-muted-foreground">
                          Imposto
                        </label>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button type="button" aria-label="Sobre o imposto" className="text-caption text-muted-foreground underline decoration-dotted underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                              ?
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>Gross-up: o valor do contrato é o valor sem imposto ÷ (1 − alíquota).</TooltipContent>
                        </Tooltip>
                      </span>
                      {editable ? (
                        <span className="flex items-center gap-2">
                          <Input id={tax.id} inputMode="decimal" className="h-8 w-24 text-right tabular-nums" value={tax.text} onChange={(e) => setRate(c, 'tax', e.target.value, false)} aria-label={`Imposto do componente ${COMPONENT_KIND_LABELS[c.kind]}, em porcentagem`} aria-invalid={!!tax.error || undefined} aria-describedby={`${tax.id}-help`} />
                          <span aria-hidden>%</span>
                        </span>
                      ) : (
                        <p id={tax.id} className="font-mono text-lg font-bold tabular-nums">
                          {formatBp(c.taxRateBp as Bp)}
                        </p>
                      )}
                      <p id={`${tax.id}-help`} className={tax.error ? 'text-caption text-status-crit-foreground' : 'text-caption text-muted-foreground'}>
                        {tax.error ?? `+ ${formatBRL((calc?.taxCents ?? 0) as Cents, { whole: true })} · gross-up`}
                      </p>
                    </div>
                  </div>
                </TabsContent>
              )
            })}
          </Tabs>
        </CardContent>
      </Card>

      <PricingCascade components={view.components} summary={view.summary} />

      {dirty && editable ? (
        <GridActionBar
          id="scenario-actions"
          unit="change"
          changedCount={changed}
          errors={errors}
          saving={saving}
          onSave={save}
          onDiscard={() => guard.requestDiscard()}
        />
      ) : null}
      {guard.dialog}

      {itemDialog && options ? (
        <SquadItemDialog
          open
          kind={itemDialog.kind}
          initial={itemDialog.editing}
          options={options}
          period={period}
          canSeeCosts={canSeeCosts}
          simulate={simulate}
          onClose={() => setItemDialog(null)}
          onApply={(item) => {
            const editing = itemDialog.editing
            update('squad', (x) => ({
              ...x,
              squadItems: editing ? x.squadItems.map((y) => (y.id === editing.id ? { ...item, id: editing.id } : y)) : [...x.squadItems, { ...item, id: newId() }],
            }))
            setItemDialog(null)
          }}
        />
      ) : null}
      {costDialog ? (
        <DirectCostDialog
          open
          initial={costDialog.editing}
          durationMonths={period.length}
          onClose={() => setCostDialog(null)}
          onApply={(cost) => {
            const editing = costDialog.editing
            update(costDialog.component, (x) => ({
              ...x,
              directCosts: editing ? x.directCosts.map((y) => (y.id === editing.id ? { ...cost, id: editing.id } : y)) : [...x.directCosts, { ...cost, id: newId() }],
            }))
            setCostDialog(null)
          }}
        />
      ) : null}

      <AlertDialog open={conflict !== null} onOpenChange={(o) => !o && setConflict(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Este cenário foi alterado por outra pessoa</AlertDialogTitle>
            <AlertDialogDescription>
              {conflict?.savedBy
                ? `${conflict.savedBy} salvou o cenário ${scenario.name} às ${timeOf(conflict.savedAt)}. Recarregue para ver a versão atual; suas alterações não salvas serão descartadas.`
                : `Outra pessoa salvou o cenário ${scenario.name}. Recarregue para ver a versão atual; suas alterações não salvas serão descartadas.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Manter minhas alterações na tela</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConflict(null)
                discard()
                router.refresh()
              }}
            >
              Recarregar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export { itemName }
