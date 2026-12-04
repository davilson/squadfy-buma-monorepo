import 'server-only'
import type { Route } from 'next'
import { cookies } from 'next/headers'
import { fiscalYearOf, isFiscalYear } from '@/domain/fiscal/fiscal-year'
import type { Actor } from '@/server/auth/actor'
import { businessUnitsService } from '@/server/services/business-units'
import { BU_COOKIE, resolveSelectedBu } from '../../bu-cookie'

export interface RegistryTabDef {
  href: Route
  label: string
  yearly: boolean
  scopedByBu: boolean
}

/**
 * Abas implementadas, na ordem do protótipo (Tabela de referência · Prestadores · Cargos ·
 * Itens de custo · Clientes · BUs e metas), mais Precificação (epic-003). Só entram as já entregues
 * (regra 15 do epic-001).
 */
export const REGISTRY_TABS: readonly RegistryTabDef[] = [
  {
    href: '/cadastros/tabela-referencia',
    label: 'Tabela de referência',
    yearly: true,
    scopedByBu: false,
  },
  { href: '/cadastros/prestadores', label: 'Prestadores', yearly: true, scopedByBu: true },
  { href: '/cadastros/cargos', label: 'Cargos', yearly: false, scopedByBu: false },
  { href: '/cadastros/itens', label: 'Itens de custo', yearly: true, scopedByBu: false },
  { href: '/cadastros/clientes', label: 'Clientes', yearly: false, scopedByBu: false },
  { href: '/cadastros/bus', label: 'BUs e metas', yearly: true, scopedByBu: true },
  { href: '/cadastros/precificacao', label: 'Precificação', yearly: true, scopedByBu: false },
]

/** `?ano=` válido ou o ano corrente (ano fiscal = ano civil). */
export function yearFrom(param: string | string[] | undefined): number {
  const n = Number(Array.isArray(param) ? param[0] : param)
  return isFiscalYear(n) ? n : fiscalYearOf(new Date())
}

/** Opções do seletor de ano: do ano anterior ao corrente até dois anos à frente (inclui o escolhido). */
export function yearOptions(selected: number): number[] {
  const now = fiscalYearOf(new Date())
  const set = new Set([now - 1, now, now + 1, now + 2, selected])
  return [...set].sort((a, b) => a - b)
}

/** BU de contexto: `?bu=` permitido, senão a do seletor do shell, senão a primeira. */
export async function contextBu(actor: Actor, param?: string | string[]) {
  const bus = await businessUnitsService.listForActor(actor)
  const wanted = Array.isArray(param) ? param[0] : param
  const jar = await cookies()
  return { bus, selected: resolveSelectedBu(wanted ?? jar.get(BU_COOKIE)?.value, bus) }
}
