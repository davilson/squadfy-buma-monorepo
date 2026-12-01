/**
 * Cadastros FICTÍCIOS para desenvolvimento (ADR-011 pendente: nunca valor real de contrato).
 * Idempotente: não faz nada se já houver cargo cadastrado. Nunca roda com NODE_ENV=production.
 * Usa os serviços (mesmas validações e auditoria da tela), agindo como a Diretoria geral do seed.
 */
import { randomUUID } from 'node:crypto'
import { fiscalYearOf } from '@/domain/fiscal/fiscal-year'
import type { Actor } from '@/server/auth/actor'
import { positionsRepo } from '@/server/repositories/positions'
import type { BusinessUnit } from '@/server/repositories/business-units'
import type { UserProfile } from '@/domain/access/profile'
import { clientsService } from '@/server/services/clients'
import { costItemsService } from '@/server/services/cost-items'
import { goalsService } from '@/server/services/goals'
import { positionsService } from '@/server/services/positions'
import { providersService } from '@/server/services/providers'
import { referencePricesService } from '@/server/services/reference-prices'

const twelve = (v: number) => Array.from({ length: 12 }, () => v)
const reais = (v: number) => Math.round(v * 100)

export async function seedRegistryDev(admin: UserProfile, bu: BusinessUnit): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    console.log('Cadastros fictícios: ignorado em produção.')
    return
  }
  if ((await positionsRepo.list({ includeArchived: true })).length > 0) {
    console.log('Cadastros fictícios: já existem cargos, nada a fazer.')
    return
  }
  const actor: Actor = {
    userId: (admin.authUserId ?? 'seed') as Actor['userId'],
    profileId: admin.id,
    email: admin.email,
    name: admin.name ?? 'Seed',
    role: 'general_director',
    buIds: [],
    origin: 'screen',
    requestId: `seed-registry-${randomUUID()}`,
  }
  const year = fiscalYearOf(new Date())

  const positions = {
    engMid: (await positionsService.create(actor, { name: 'Eng. de dados', level: 'mid' })).id,
    engSenior: (await positionsService.create(actor, { name: 'Eng. de dados', level: 'senior' }))
      .id,
    devMid: (await positionsService.create(actor, { name: 'Dev', level: 'mid' })).id,
    qaMid: (await positionsService.create(actor, { name: 'QA', level: 'mid' })).id,
  }
  await referencePricesService.save(actor, {
    fiscalYear: year,
    expectedRevision: 0,
    lines: [
      { positionId: positions.engMid, monthly: twelve(reais(26_000)) },
      { positionId: positions.engSenior, monthly: twelve(reais(37_000)) },
      { positionId: positions.devMid, monthly: twelve(reais(24_000)) },
      { positionId: positions.qaMid, monthly: twelve(reais(19_000)) },
    ],
  })

  const items = {
    slack: await costItemsService.create(actor, {
      name: 'Slack',
      type: 'tool',
      vendor: 'Fornecedor Exemplo',
    }),
    workspace: await costItemsService.create(actor, { name: 'Google Workspace', type: 'tool' }),
    figma: await costItemsService.create(actor, { name: 'Figma', type: 'tool' }),
    meal: await costItemsService.create(actor, {
      name: 'Vale alimentação (exemplo)',
      type: 'benefit',
    }),
  }
  await costItemsService.savePrices(actor, {
    fiscalYear: year,
    rows: [
      { costItemId: items.slack, expectedRevision: 0, monthly: twelve(reais(45)) },
      { costItemId: items.workspace, expectedRevision: 0, monthly: twelve(reais(90)) },
      {
        costItemId: items.figma,
        expectedRevision: 0,
        monthly: [15, 16, 15, 20, 15, 16, 15, 20, 15, 16, 15, 20].map(reais),
      },
      { costItemId: items.meal, expectedRevision: 0, monthly: twelve(reais(800)) },
    ],
  })

  const people = [
    {
      name: 'Ana Exemplo',
      positionId: positions.engMid,
      contract: twelve(reais(8_400)),
      items: [items.slack, items.workspace, items.meal],
    },
    {
      name: 'Bruno Exemplo',
      positionId: positions.devMid,
      // Aumento a partir de março (13ª nota = dezembro)
      contract: Array.from({ length: 12 }, (_, m) => reais(m >= 2 ? 9_000 : 8_500)),
      items: [items.slack, items.workspace, items.figma, items.meal],
    },
    {
      name: 'Carla Exemplo',
      positionId: positions.qaMid,
      contract: twelve(reais(7_000)),
      items: [items.slack, items.meal],
      status: 'hiring' as const,
    },
  ]
  for (const p of people) {
    const id = await providersService.create(actor, {
      name: p.name,
      positionId: p.positionId,
      buId: bu.id,
      status: p.status ?? 'active',
    })
    await providersService.savePlan(actor, {
      providerId: id,
      fiscalYear: year,
      expectedRevision: 0,
      contract: p.contract,
      items: twelve(0).map(() => p.items),
    })
  }

  await goalsService.save(actor, {
    buId: bu.id,
    fiscalYear: year,
    expectedRevision: 0,
    revenue: twelve(reais(750_000)),
    marginTargetBp: 3500,
    thresholds: {
      margin: { ok: 3500, warn: 3000 },
      occupancy: { ok: 8000, warn: 7000 },
      revenue: { ok: 9000, warn: 7500 },
      overdue: { ok: reais(50_000), warn: reais(200_000) },
    },
  })

  // CNPJ fictício com dígitos verificadores válidos.
  await clientsService.create(actor, {
    name: 'Cliente Exemplo',
    legalName: 'Cliente Exemplo S.A.',
    cnpj: '11.222.333/0001-81',
  })

  console.log(
    `Cadastros fictícios de ${year}: 4 cargos, tabela de referência, 4 itens, 3 prestadores, metas e 1 cliente.`,
  )
}
