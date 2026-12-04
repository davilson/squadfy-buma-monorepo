/** Rascunho local de um cenário em edição (T6). Só entradas: o cálculo vem do servidor. */

import type { Component, ComponentKind } from './types'

export interface DraftItem {
  id: string
  kind: 'provider' | 'profile' | 'hire'
  providerId: string | null
  positionId: string
  dedicationBp: number
  startOffset: number
  months: number
}

export interface DraftDirectCost {
  id: string
  description: string
  amountCents: number
  recurrence: 'monthly' | 'one_time'
}

export interface DraftComponent {
  kind: ComponentKind
  markupBp: number
  taxRateBp: number
  discount: { kind: 'bp' | 'cents'; value: number }
  squadItems: DraftItem[]
  directCosts: DraftDirectCost[]
}

export function draftOf(components: Component[]): DraftComponent[] {
  return components.map((c) => ({
    kind: c.kind,
    markupBp: c.markupBp,
    taxRateBp: c.taxRateBp,
    discount: { ...c.discount },
    squadItems: c.items.map((i) => ({ id: i.id, kind: i.kind, providerId: i.providerId, positionId: i.positionId, dedicationBp: i.dedicationBp, startOffset: i.startOffset, months: i.months })),
    directCosts: c.directCosts.map((d) => ({ id: d.id, description: d.description, amountCents: d.amountCents, recurrence: d.recurrence })),
  }))
}

/** Quantas alterações o rascunho tem em relação ao salvo (rótulo "N alterações" da barra). */
export function countChanges(base: DraftComponent[], draft: DraftComponent[]): number {
  let n = 0
  const byKind = new Map(base.map((c) => [c.kind, c]))
  for (const c of draft) {
    const b = byKind.get(c.kind)
    if (!b) {
      n += 1
      continue
    }
    if (b.markupBp !== c.markupBp) n += 1
    if (b.taxRateBp !== c.taxRateBp) n += 1
    if (b.discount.kind !== c.discount.kind || b.discount.value !== c.discount.value) n += 1
    const diff = <T extends { id: string }>(xs: T[], ys: T[]) => {
      const old = new Map(xs.map((x) => [x.id, JSON.stringify(x)]))
      let k = 0
      for (const y of ys) if (old.get(y.id) !== JSON.stringify(y)) k += 1
      for (const x of xs) if (!ys.some((y) => y.id === x.id)) k += 1
      return k
    }
    n += diff(b.squadItems, c.squadItems) + diff(b.directCosts, c.directCosts)
  }
  for (const b of base) if (!draft.some((c) => c.kind === b.kind)) n += 1
  return n
}

export const newId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`)
