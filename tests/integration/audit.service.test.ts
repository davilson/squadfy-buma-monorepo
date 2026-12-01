import { beforeEach, describe, expect, it } from 'vitest'
import { withTransaction } from '@/server/db/transaction'
import { auditEventsRepo } from '@/server/repositories/audit-events'
import { auditService, PAGE_SIZE } from '@/server/services/audit'
import { usersService } from '@/server/services/users'
import { actorFrom, bu, profile, resetDb } from '../setup/factories'

beforeEach(resetDb)

async function event(overrides: Partial<Parameters<typeof auditEventsRepo.insert>[0]> = {}) {
  await withTransaction((session) =>
    auditEventsRepo.insert(
      {
        at: new Date(),
        actorId: null,
        actorEmail: null,
        origin: 'screen',
        mcpClient: null,
        action: 'test',
        entity: 'x',
        entityId: 'x',
        buIds: [],
        before: null,
        after: null,
        requestId: 'req-test-0001',
        idempotencyKey: null,
        ...overrides,
      },
      { session },
    ),
  )
}

describe('auditService.list', () => {
  it('Diretoria geral vê tudo; Diretor da BU vê as suas BUs e os próprios eventos', async () => {
    const mine = await bu('Minha')
    const other = await bu('Outra')
    const gd = await profile({ role: 'general_director' })
    const bud = await profile({ role: 'bu_director', buIds: [mine] })
    await event({ action: 'mine.bu', buIds: [mine] })
    await event({ action: 'other.bu', buIds: [other] })
    await event({ action: 'own.event', actorId: bud.id })
    await event({ action: 'global' })

    const all = await auditService.list(actorFrom(gd), {})
    expect(all.items.map((e) => e.action).sort()).toEqual(['global', 'mine.bu', 'other.bu', 'own.event'])
    const scoped = await auditService.list(actorFrom(bud), {})
    expect(scoped.items.map((e) => e.action).sort()).toEqual(['mine.bu', 'own.event'])
  })

  it('mudança de BU fica visível para os diretores das duas BUs (antes e depois)', async () => {
    const a = await bu('A')
    const b = await bu('B')
    const gd = await profile({ role: 'general_director' })
    const dirA = await profile({ role: 'bu_director', buIds: [a] })
    const dirB = await profile({ role: 'bu_director', buIds: [b] })
    const moved = await profile({ role: 'bu_director', buIds: [a] })
    await usersService.updateAccess(actorFrom(gd), { id: moved.id, version: moved.version, role: 'bu_director', buIds: [b] })
    for (const viewer of [dirA, dirB]) {
      const { items } = await auditService.list(actorFrom(viewer), {})
      expect(items.map((e) => e.action)).toEqual(['user.update_access'])
    }
  })

  it('perfis sem auditoria recebem forbidden', async () => {
    const viewer = await profile({ role: 'viewer', buIds: [await bu()] })
    await expect(auditService.list(actorFrom(viewer), {})).rejects.toMatchObject({ code: 'forbidden' })
  })

  it('filtra por origem e período (fuso de Brasília)', async () => {
    const gd = await profile({ role: 'general_director' })
    await event({ action: 'screen.day1', at: new Date('2026-11-10T02:30:00Z') }) // 09/11 23:30 BRT
    await event({ action: 'agent.day2', origin: 'agent', mcpClient: 'Claude', at: new Date('2026-11-10T15:00:00Z') })
    const agent = await auditService.list(actorFrom(gd), { origin: 'agent' })
    expect(agent.items.map((e) => e.action)).toEqual(['agent.day2'])
    const day = await auditService.list(actorFrom(gd), { from: '2026-11-10', to: '2026-11-10' })
    expect(day.items.map((e) => e.action)).toEqual(['agent.day2'])
    await expect(auditService.list(actorFrom(gd), { from: '10/11/2026' })).rejects.toMatchObject({ name: 'ZodError' })
  })

  it('pagina por cursor sem repetir nem perder eventos', async () => {
    const gd = await profile({ role: 'general_director' })
    const at = new Date('2026-11-20T12:00:00Z')
    for (let i = 0; i < PAGE_SIZE + 5; i++) await event({ action: `e${i}`, at }) // mesmo instante: desempate por _id
    const p1 = await auditService.list(actorFrom(gd), {})
    expect(p1.items).toHaveLength(PAGE_SIZE)
    expect(p1.nextCursor).not.toBeNull()
    const p2 = await auditService.list(actorFrom(gd), { cursor: p1.nextCursor! })
    expect(p2.items).toHaveLength(5)
    expect(p2.nextCursor).toBeNull()
    const ids = new Set([...p1.items, ...p2.items].map((e) => e.id))
    expect(ids.size).toBe(PAGE_SIZE + 5)
  })
})
