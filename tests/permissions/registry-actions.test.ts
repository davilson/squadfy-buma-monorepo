import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ROLES, type Role } from '@/domain/access/roles'
import { DomainError } from '@/domain/shared/errors'
import type { Actor } from '@/server/auth/actor'
import { auditEventsRepo } from '@/server/repositories/audit-events'
import { actorFrom, bu, goalInput, profile, resetDb } from '../setup/factories'

let current: Actor | null = null
vi.mock('@/server/auth/get-actor', () => ({
  requireActorForAction: async () => {
    if (!current) throw new DomainError('unauthenticated', 'no actor')
    return current
  },
}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

const bus = await import('@/app/(app)/cadastros/bus/actions')
const cargos = await import('@/app/(app)/cadastros/cargos/actions')
const ref = await import('@/app/(app)/cadastros/tabela-referencia/actions')

beforeEach(async () => {
  await resetDb()
  current = null
})

async function world(role: Role) {
  const mine = await bu('Minha')
  const me = await profile({ role, buIds: role === 'general_director' ? [] : [mine] })
  current = actorFrom(me)
  return { mine }
}

/** Escritas de BUs e metas: só a Diretoria geral (pricing.edit). */
const WRITES = {
  createBusinessUnit: () => bus.createBusinessUnit({ name: 'Varejo', slug: 'varejo' }),
  updateBusinessUnit: ({ mine }: { mine: string }) => bus.updateBusinessUnit({ id: mine, version: 0, name: 'Outro nome' }),
  archiveBusinessUnit: ({ mine }: { mine: string }) => bus.archiveBusinessUnit({ id: mine, version: 0 }),
  saveGoalPlan: ({ mine }: { mine: string }) => bus.saveGoalPlan(goalInput(mine, 2027)),
}

describe('Server Actions de BUs e metas × perfil', () => {
  for (const role of ROLES) {
    for (const [name, attempt] of Object.entries(WRITES)) {
      const allowed = role === 'general_director'
      it(`${role} · ${name} → ${allowed ? 'permitido' : 'forbidden'}`, async () => {
        const w = await world(role)
        const result = await attempt(w)
        if (allowed) {
          expect(result).toMatchObject({ ok: true })
        } else {
          expect(result).toEqual({ ok: false, code: 'forbidden', message: 'Você não tem permissão para fazer isso.' })
          expect((await auditEventsRepo.list({ limit: 5 })).items).toHaveLength(0)
        }
      })
    }
  }

  it.each([
    ['general_director', true],
    ['bu_director', true],
    ['manager', true],
    ['viewer', false],
  ] as const)('%s · loadGoalHistory da própria BU → %s', async (role, allowed) => {
    const { mine } = await world(role)
    const result = await bus.loadGoalHistory({ buId: mine, fiscalYear: 2027 })
    expect(result.ok).toBe(allowed)
  })

  it('Diretor da BU: histórico de outra BU → forbidden idêntico ao de BU inexistente', async () => {
    await world('bu_director')
    const other = await bu('Outra')
    const real = await bus.loadGoalHistory({ buId: other, fiscalYear: 2027 })
    const ghost = await bus.loadGoalHistory({ buId: '0000000000000000000000ff', fiscalYear: 2027 })
    expect(real).toEqual(ghost)
    expect(real).toMatchObject({ ok: false, code: 'forbidden' })
  })

  it('meta com valor em float → validation_error com campo', async () => {
    const { mine } = await world('general_director')
    const input = goalInput(mine, 2027)
    input.revenue[2] = 0.5
    expect(await bus.saveGoalPlan(input)).toMatchObject({ ok: false, code: 'validation_error', fieldErrors: { 'revenue.2': expect.any(String) } })
  })
})

/** Tabela de referência: só Diretoria geral (pricing.edit). Cargos: Diretoria geral e Diretor da BU (registry.edit). */
describe('Server Actions de cargos e tabela de referência × perfil', () => {
  const EXPECT: Record<Role, { cargo: boolean; ref: boolean }> = {
    general_director: { cargo: true, ref: true },
    bu_director: { cargo: true, ref: false },
    manager: { cargo: false, ref: false },
    viewer: { cargo: false, ref: false },
  }
  for (const role of ROLES) {
    it(`${role} · createPosition → ${EXPECT[role].cargo ? 'permitido' : 'forbidden'}; saveReferenceTable → ${EXPECT[role].ref ? 'permitido' : 'forbidden'}`, async () => {
      await world(role)
      const created = await cargos.createPosition({ name: 'Dev', level: 'mid' })
      expect(created.ok).toBe(EXPECT[role].cargo)
      if (!created.ok) expect(created.code).toBe('forbidden')
      const saved = await ref.saveReferenceTable({ fiscalYear: 2027, expectedRevision: 0, lines: [] })
      expect(saved.ok).toBe(EXPECT[role].ref)
      if (!saved.ok) expect(saved.code).toBe('forbidden')
    })
  }
})

const itens = await import('@/app/(app)/cadastros/itens/actions')
const prestadores = await import('@/app/(app)/cadastros/prestadores/actions')
const clientes = await import('@/app/(app)/cadastros/clientes/actions')

/** Itens, prestadores e clientes: registry.edit (Diretoria geral e Diretor da BU na própria BU). */
describe('Server Actions de itens, prestadores e clientes × perfil', () => {
  for (const role of ROLES) {
    const allowed = role === 'general_director' || role === 'bu_director'
    it(`${role} · createCostItem/createProvider/createClient → ${allowed ? 'permitido' : 'forbidden'}`, async () => {
      const { mine } = await world(role)
      const pos = await cargos.createPosition({ name: 'Dev', level: 'mid' })
      const positionId = pos.ok ? pos.data : '0000000000000000000000ff'
      for (const r of [
        await itens.createCostItem({ name: 'Slack', type: 'tool' }),
        await prestadores.createProvider({ name: 'Ana', positionId, buId: mine, status: 'active' }),
        await clientes.createClient({ name: 'Heineken', legalName: 'Heineken Brasil', cnpj: '11.222.333/0001-81' }),
      ]) {
        expect(r.ok).toBe(allowed)
        if (!r.ok) expect(r.code).toBe('forbidden')
      }
    })
  }

  it('Diretor da BU não cadastra prestador em OUTRA BU', async () => {
    await world('bu_director')
    const other = await bu('Outra')
    const pos = await cargos.createPosition({ name: 'Dev', level: 'mid' })
    const r = await prestadores.createProvider({ name: 'Ana', positionId: pos.ok ? pos.data : '', buId: other, status: 'active' })
    expect(r).toMatchObject({ ok: false, code: 'forbidden' })
  })

  it('CNPJ duplicado devolve o nome do cliente que já usa', async () => {
    await world('general_director')
    await clientes.createClient({ name: 'Heineken Brasil', legalName: 'Heineken Brasil Ltda.', cnpj: '11.222.333/0001-81' })
    const r = await clientes.createClient({ name: 'Outro', legalName: 'Outro', cnpj: '11222333000181' })
    expect(r).toMatchObject({ ok: false, code: 'duplicate_cnpj', details: { clientName: 'Heineken Brasil' } })
  })
})
