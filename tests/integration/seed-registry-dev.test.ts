import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { businessUnitsRepo } from '@/server/repositories/business-units'
import { positionsRepo } from '@/server/repositories/positions'
import { providersService } from '@/server/services/providers'
import { seedRegistryDev } from '../../scripts/seed-registry-dev'
import { actorFrom, bu, profile, resetDb } from '../setup/factories'

beforeEach(resetDb)
afterEach(() => vi.unstubAllEnvs())

describe('seed de cadastros fictícios (dev)', () => {
  it('cria cargos, itens, prestadores com custo e é idempotente', async () => {
    const id = await bu('Heineken')
    const heineken = await businessUnitsRepo.findById(id)
    const admin = await profile({ role: 'general_director' })
    if (!heineken) throw new Error('bu')
    vi.spyOn(console, 'log').mockImplementation(() => undefined)
    await seedRegistryDev(admin, heineken)
    await seedRegistryDev(admin, heineken)
    expect(await positionsRepo.list()).toHaveLength(4)
    const year = new Date().getFullYear()
    const list = await providersService.list(actorFrom(admin), { fiscalYear: year })
    expect(list.providers.map((p) => p.name)).toEqual(['Ana Exemplo', 'Bruno Exemplo', 'Carla Exemplo'])
    // Ana: 8.400 × 12 + 8.400 + itens (45 + 90 + 800) × 12 = 120.420 → 10.035,00/mês
    expect(list.providers[0]?.cost?.monthly).toBe(1_003_500)
  })

  it('não roda em produção', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    const id = await bu('Heineken')
    const heineken = await businessUnitsRepo.findById(id)
    if (!heineken) throw new Error('bu')
    vi.spyOn(console, 'log').mockImplementation(() => undefined)
    await seedRegistryDev(await profile({ role: 'general_director' }), heineken)
    expect(await positionsRepo.list()).toHaveLength(0)
  })
})
