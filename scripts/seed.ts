/**
 * Seed idempotente: BU Heineken + primeira Diretoria geral (convite) a partir de BOOTSTRAP_ADMIN_EMAIL.
 * Fora de produção, também cria cadastros e propostas FICTÍCIOS (scripts/seed-registry-dev.ts e
 * scripts/seed-proposals-dev.ts).
 * Rodar: pnpm db:seed (lê .env.local). Pode rodar quantas vezes quiser.
 */
import { randomUUID } from 'node:crypto'
import { assertEmailInDomain } from '@/domain/access/email'
import { createInvite } from '@/domain/access/profile'
import { recordSystem } from '@/server/audit/record'
import { closeDb } from '@/server/db/connection'
import { syncAllIndexes } from '@/server/db/indexes'
import { withTransaction } from '@/server/db/transaction'
import { getEnv } from '@/server/env'
import { businessUnitsRepo } from '@/server/repositories/business-units'
import { userProfilesRepo } from '@/server/repositories/user-profiles'
import { seedProposalsDev } from './seed-proposals-dev'
import { seedRegistryDev } from './seed-registry-dev'

async function main() {
  const env = getEnv()
  if (!env.BOOTSTRAP_ADMIN_EMAIL) {
    throw new Error('Defina BOOTSTRAP_ADMIN_EMAIL no .env.local (e-mail do domínio permitido).')
  }
  const adminEmail = assertEmailInDomain(env.BOOTSTRAP_ADMIN_EMAIL, env.ALLOWED_GOOGLE_DOMAIN)
  const requestId = `seed-${randomUUID()}`

  await syncAllIndexes()
  const bu = await withTransaction(async (session) => {
    const { bu, created } = await businessUnitsRepo.upsertBySlug(
      { name: 'Heineken', slug: 'heineken' },
      { session },
    )
    if (created) {
      await recordSystem(
        {
          action: 'seed.business_unit',
          entity: 'business_unit',
          entityId: bu.id,
          buIds: [bu.id],
          before: null,
          after: { name: bu.name },
          requestId,
        },
        { session },
      )
    }
    console.log(`BU Heineken: ${created ? 'criada' : 'já existia'}`)
    return bu
  })

  await withTransaction(async (session) => {
    const existing = await userProfilesRepo.findByEmail(adminEmail, { session })
    if (existing) {
      console.log(`Diretoria geral ${adminEmail}: já existe (status ${existing.status})`)
      return
    }
    const profile = await userProfilesRepo.insert(
      createInvite({
        email: adminEmail,
        role: 'general_director',
        buIds: [],
        invitedBy: null,
        now: new Date(),
      }),
      { session },
    )
    await recordSystem(
      {
        action: 'seed.user_profile',
        entity: 'user_profile',
        entityId: profile.id,
        before: null,
        after: { email: profile.email, role: profile.role, status: profile.status },
        requestId,
      },
      { session },
    )
    console.log(`Diretoria geral ${adminEmail}: convite criado. Entre com o Google para ativar.`)
  })

  const admin = await userProfilesRepo.findByEmail(adminEmail)
  if (admin) {
    await seedRegistryDev(admin, bu)
    await seedProposalsDev(admin, bu)
  }
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(() => closeDb())
