import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { businessUnitsRepo } from '@/server/repositories/business-units'
import { proposalsService } from '@/server/services/proposals'
import { seedProposalsDev } from '../../scripts/seed-proposals-dev'
import { seedRegistryDev } from '../../scripts/seed-registry-dev'
import { actorFrom, bu, profile, resetDb } from '../setup/factories'

beforeEach(resetDb)
afterEach(() => vi.unstubAllEnvs())

describe('seed de propostas fictícias (dev)', () => {
  it('cria padrões, 1 rascunho com 2 cenários e 1 em aprovação; é idempotente', async () => {
    const heineken = await businessUnitsRepo.findById(await bu('Heineken'))
    const admin = await profile({ role: 'general_director' })
    if (!heineken) throw new Error('bu')
    vi.spyOn(console, 'log').mockImplementation(() => undefined)
    await seedRegistryDev(admin, heineken)
    await seedProposalsDev(admin, heineken)
    await seedProposalsDev(admin, heineken)
    const list = await proposalsService.list(actorFrom(admin), {})
    expect(list.cards.map((c) => [c.title, c.status]).sort()).toEqual([
      ['Portal B2B (exemplo)', 'in_approval'],
      ['Squad Dados (exemplo)', 'draft'],
    ])
    const draft = list.cards.find((c) => c.status === 'draft')
    const d = await proposalsService.get(actorFrom(admin), draft?.id ?? '')
    expect(d.scenarios.map((s) => s.name)).toEqual(['Completo', 'Enxuto'])
    expect(d.scenarios.every((s) => (s.summary?.totals.grossCents ?? 0) > 0)).toBe(true)
  })

  it('não roda em produção', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    const heineken = await businessUnitsRepo.findById(await bu('Heineken'))
    if (!heineken) throw new Error('bu')
    vi.spyOn(console, 'log').mockImplementation(() => undefined)
    await seedProposalsDev(await profile({ role: 'general_director' }), heineken)
    expect((await proposalsService.list(actorFrom(await profile({ role: 'general_director' })), {})).cards).toEqual([])
  })
})
