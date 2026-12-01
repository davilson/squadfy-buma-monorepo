'use server'

import { cookies } from 'next/headers'
import { z } from 'zod'
import { DomainError } from '@/domain/shared/errors'
import { businessUnitsService } from '@/server/services/business-units'
import { runAction } from './_lib/run-action'
import { BU_COOKIE } from './bu-cookie'

export async function selectBu(buId: string) {
  return runAction(async (actor) => {
    const id = z.string().regex(/^[a-f0-9]{24}$/).parse(buId)
    const allowed = await businessUnitsService.listForActor(actor)
    if (!allowed.some((bu) => bu.id === id)) throw new DomainError('forbidden', 'bu not allowed')
    ;(await cookies()).set(BU_COOKIE, id, {
      httpOnly: true,
      sameSite: 'lax',
      secure: (process.env.BETTER_AUTH_URL ?? '').startsWith('https://'),
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    })
  })
}
