'use server'

import { revalidatePath } from 'next/cache'
import {
  pricingDefaultsService,
  type PricingDefaultsRef,
  type SavePricingDefaultsInput,
} from '@/server/services/pricing-defaults'
import { runAction } from '../../_lib/run-action'

const done = <T extends { ok: boolean }>(r: T) => {
  if (r.ok) revalidatePath('/cadastros/precificacao')
  return r
}

export async function savePricingDefaults(input: SavePricingDefaultsInput) {
  return done(
    await runAction(async (actor) => ({
      revision: (await pricingDefaultsService.save(actor, input)).meta.revision,
    })),
  )
}

export async function copyPricingDefaultsYear(input: PricingDefaultsRef) {
  return done(await runAction((actor) => pricingDefaultsService.copyYear(actor, input)))
}

export async function loadPricingDefaultsHistory(input: PricingDefaultsRef) {
  return runAction((actor) => pricingDefaultsService.history(actor, input))
}
